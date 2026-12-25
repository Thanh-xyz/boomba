"""One local SQLite database per run. Artifact contents commit alongside their receipt."""
from contextlib import contextmanager
from dataclasses import asdict
from datetime import datetime, timezone
import json
from pathlib import Path
import sqlite3
import time
from uuid import uuid4

from .contracts import Task, check_decision, digest, encode, identifier, require, validate_plan


SCHEMA = '''
CREATE TABLE project(run TEXT PRIMARY KEY, request TEXT NOT NULL, decision TEXT NOT NULL,
                     started REAL NOT NULL, stopped INTEGER NOT NULL DEFAULT 0);
CREATE TABLE tasks(id TEXT PRIMARY KEY, spec TEXT NOT NULL, state TEXT NOT NULL,
                   revision INTEGER DEFAULT 1, epoch INTEGER DEFAULT 0, reason TEXT,
                   failures INTEGER DEFAULT 0, not_before REAL DEFAULT 0);
CREATE TABLE attempts(id TEXT PRIMARY KEY, task TEXT REFERENCES tasks, revision INTEGER,
                      epoch INTEGER, owner TEXT, status TEXT, expires REAL, pins TEXT,
                      UNIQUE(task,epoch));
CREATE TABLE artifacts(attempt TEXT PRIMARY KEY REFERENCES attempts, content TEXT NOT NULL,
                       digest TEXT NOT NULL, handoff TEXT NOT NULL);
CREATE TABLE events(seq INTEGER PRIMARY KEY, at REAL, actor TEXT, task TEXT REFERENCES tasks,
                    kind TEXT, data TEXT, attempt TEXT REFERENCES attempts);
CREATE TABLE outbox(id TEXT PRIMARY KEY, seq INTEGER UNIQUE REFERENCES events,
                    recipient TEXT NOT NULL, envelope TEXT NOT NULL, acked INTEGER DEFAULT 0);
CREATE TABLE checks(attempt TEXT REFERENCES attempts, stage TEXT, digest TEXT, passed INTEGER,
                    details TEXT, PRIMARY KEY(attempt,stage));
'''


def utc(timestamp):
    return datetime.fromtimestamp(timestamp, timezone.utc).isoformat()


def safe_folder(base, name):
    folder = base / name
    require(not folder.is_symlink() and folder.parent == base and name not in ('.', '..'), 'invalid sandbox')
    folder.mkdir(exist_ok=True, mode=0o700)
    return folder


class Store:
    mode = 'offline-A'
    routes = None
    ack_seconds = 30
    work_seconds = 120

    def __init__(self, folder, *, create=False, clock=time.time):
        self.folder = Path(folder)
        self.clock = clock
        self.run = identifier(self.folder.name)
        path = self.folder / 'board.sqlite'
        require(not self.folder.is_symlink() and not path.is_symlink(), 'invalid board path')
        if create:
            path.touch(mode=0o600, exist_ok=False)
        self.db = sqlite3.connect(path.absolute().as_uri() + '?mode=rw', uri=True, isolation_level=None)
        self.db.row_factory = sqlite3.Row
        self.db.execute('PRAGMA foreign_keys=ON')
        if create:
            self.db.executescript(SCHEMA)
        else:
            require(self.one('SELECT run FROM project')['run'] == self.run, 'wrong run')

    def close(self):
        self.db.close()

    def one(self, sql, *params):
        row = self.db.execute(sql, params).fetchone()
        require(row is not None, 'missing record')
        return row

    @contextmanager
    def transaction(self, *, read=False):
        self.db.execute('BEGIN' if read else 'BEGIN IMMEDIATE')
        try:
            yield
            self.db.commit()
        except BaseException:
            self.db.rollback()
            raise

    def event(self, actor, kind, task=None, data=None, attempt=None):
        return self.db.execute('INSERT INTO events(at,actor,task,kind,data,attempt) VALUES(?,?,?,?,?,?)',
                               (self.clock(), actor, task, kind, encode(data or {}), attempt)).lastrowid

    def start(self, request, decision, tasks):
        check_decision(decision, mode=self.mode)
        validate_plan(tasks, request, mode=self.mode, routes=self.routes)
        with self.transaction():
            self.db.execute('INSERT INTO project(run,request,decision,started) VALUES(?,?,?,?)',
                            (self.run, encode(request), encode(decision), self.clock()))
            self.event('owner', 'APPROVED', data=decision)
            self.event('chief', 'REQUEST', data={'digest': digest(request), 'cohort': [t.id for t in tasks]})
            for t in tasks:
                self.db.execute("INSERT INTO tasks(id,spec,state) VALUES(?,?,'BACKLOG')", (t.id, encode(asdict(t))))
                self.event('chief', 'BACKLOG', t.id, {'spec': digest(asdict(t))})
                self.transition(t.id, 'ANALYSIS')
                self.transition(t.id, 'PLANNED')

    def task(self, key):
        return self.one('SELECT * FROM tasks WHERE id=?', key)

    def request(self):
        return json.loads(self.one('SELECT request FROM project')['request'])

    def artifact(self, attempt):
        row = self.one('SELECT * FROM artifacts WHERE attempt=?', attempt)
        content = json.loads(row['content'])
        require(digest(content) == row['digest'], 'artifact digest changed')
        return content

    def transition(self, key, state, reason=None, attempt=None):
        old = self.task(key)
        edges = {
            'BACKLOG': ('ANALYSIS',), 'ANALYSIS': ('PLANNED',), 'PLANNED': ('READY',),
            'READY': ('ASSIGNED',), 'ASSIGNED': ('IN_PROGRESS', 'REJECTED', 'PLANNED'),
            'IN_PROGRESS': ('IMPLEMENTED', 'PLANNED'), 'IMPLEMENTED': ('REVIEW',),
            'REVIEW': ('TESTING', 'NEEDS_REVISION'), 'TESTING': ('INTEGRATION', 'NEEDS_REVISION'),
            'INTEGRATION': ('DONE', 'NEEDS_REVISION'), 'NEEDS_REVISION': ('PLANNED',),
            'BLOCKED': ('PLANNED',), 'REJECTED': ('ANALYSIS',), 'FAILED': ('PLANNED',),
        }
        require(old['state'] in edges and (state in edges[old['state']] or state in ('BLOCKED', 'CANCELLED', 'FAILED')),
                f"invalid transition {old['state']} -> {state}")
        if state == 'DONE':
            a = self.attempt(attempt)
            require(a['task'] == key and a['epoch'] == old['epoch'] and a['revision'] == old['revision']
                    and a['status'] == 'RETURNED' and digest(self.artifact(attempt)) == reason, 'wrong DONE receipt')
            stages = {r[0] for r in self.db.execute('SELECT stage FROM checks WHERE attempt=? AND passed=1 AND digest=?',
                                                   (attempt, reason))}
            require(stages == {'review', 'qa', 'integration'}, 'incomplete DONE receipts')
        self.db.execute('UPDATE tasks SET state=?,reason=? WHERE id=?', (state, reason, key))
        self.event('coordinator', state, key, {'previous': old['state'], 'revision': old['revision'], 'reason': reason}, attempt)

    def emit(self, a, actor, to, kind, payload, *, mid=None, reply=None):
        """Insert a durable envelope in the same transaction as its effect."""
        mid = mid or uuid4().hex
        correlation = a['id']
        if reply:
            parent = self.message(reply)
            require(parent['to'] == actor and parent['from'] == to, 'wrong conversation')
            correlation = parent['correlation_id']
        msg = {'schema_version': 1, 'message_id': mid, 'project_id': self.mode, 'run_id': self.run,
               'task_id': a['task'], 'revision': a['revision'], 'attempt_id': a['id'], 'lease_epoch': a['epoch'],
               'from': actor, 'to': to, 'type': kind, 'at_utc': utc(self.clock()), 'correlation_id': correlation,
               'in_reply_to': reply, 'payload': payload, 'artifact_refs': [payload['digest']] if 'digest' in payload else []}
        seq = self.event(actor, kind, a['task'], {'message_id': mid, 'to': to}, a['id'])
        self.db.execute('INSERT INTO outbox(id,seq,recipient,envelope) VALUES(?,?,?,?)', (mid, seq, to, encode(msg)))
        return mid

    def message(self, mid):
        return json.loads(self.one('SELECT envelope FROM outbox WHERE id=?', mid)['envelope'])

    def inbox(self, actor):
        return [json.loads(row[0]) for row in self.db.execute(
            'SELECT envelope FROM outbox WHERE recipient=? AND acked=0 ORDER BY seq', (actor,))]

    def ack(self, actor, mid):
        with self.transaction():
            msg = self.message(mid)
            require(msg['to'] == actor, 'wrong recipient')
            changed = self.db.execute('UPDATE outbox SET acked=1 WHERE id=? AND acked=0', (mid,)).rowcount
            if changed:
                self.event(actor, 'DELIVERED', msg['task_id'], {'message_id': mid}, msg['attempt_id'])
            return bool(changed)

    def attempt(self, aid):
        return self.one('SELECT * FROM attempts WHERE id=?', aid)
