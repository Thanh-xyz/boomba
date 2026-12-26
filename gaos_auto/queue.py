"""Single dispatcher, transactional checkpoints, replayable live handoffs."""
from contextlib import contextmanager
import fcntl
import json
import os
import sqlite3
import subprocess
import time
from uuid import uuid4

from gaos_offline.contracts import digest, encode, require
from gaos_live.host import ROOT, ROUTES
from . import workers
from .plan import IMAGES, VIDEOS, execute, prepare, reconcile
from .report import summary

SCHEMA = '''
CREATE TABLE IF NOT EXISTS jobs(
 id TEXT PRIMARY KEY, source TEXT, plan TEXT, progress TEXT, status TEXT,
 updated REAL, due REAL DEFAULT 0, failures INTEGER DEFAULT 0, reason TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS events(
 seq INTEGER PRIMARY KEY, job TEXT REFERENCES jobs, at REAL, kind TEXT, detail TEXT);
CREATE TABLE IF NOT EXISTS calls(
 nonce TEXT PRIMARY KEY, job TEXT REFERENCES jobs, model TEXT, started REAL,
 assignment TEXT, session TEXT UNIQUE, receipt TEXT);
CREATE UNIQUE INDEX IF NOT EXISTS reservation ON calls(model) WHERE receipt IS NULL;
CREATE TABLE IF NOT EXISTS service(key TEXT PRIMARY KEY, value TEXT);
CREATE INDEX IF NOT EXISTS ready ON jobs(status,due,updated);
'''


def initial():
    return dict(tools={}, revision=1, stage=0, answers={})


def atomic(path, content):
    tmp = path.with_name('.' + uuid4().hex)
    try:
        with tmp.open('x', encoding='utf-8') as stream:
            stream.write(content)
            stream.flush()
            os.fsync(stream.fileno())
        tmp.replace(path)
    finally:
        tmp.unlink(missing_ok=True)


class Queue:
    def __init__(self, root=ROOT, clock=time.time):
        self.clock = clock
        self.base = root / '.agent-state' / 'auto'
        self.inbox, self.out = root / 'gaos_inbox', root / 'gaos_results'
        self.live_inbox = self.inbox / 'live'
        for path in (self.base, self.inbox, self.live_inbox, self.out):
            require(path == path.resolve(), 'redirected service path')
            path.mkdir(mode=0o700, parents=True, exist_ok=True)
        path = self.base / 'queue.sqlite'
        require(not path.is_symlink(), 'redirected queue')
        self.db = sqlite3.connect(path, timeout=10)
        self.db.row_factory = sqlite3.Row
        self.db.execute('PRAGMA foreign_keys=ON')
        self.db.execute('PRAGMA journal_mode=WAL')
        self.db.executescript(SCHEMA)
        self.seen = {self.inbox:{}, self.live_inbox:{}}

    @contextmanager
    def dispatch_lock(self):
        with (self.base / 'dispatcher.lock').open('a') as lock:
            try:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError as exc:
                raise ValueError('dispatcher already running') from exc
            yield

    def setting(self, key, value=None):
        if value is not None:
            with self.db:
                self.db.execute('INSERT OR REPLACE INTO service VALUES(?,?)', (key, str(value)))
        row = self.db.execute('SELECT value FROM service WHERE key=?', (key,)).fetchone()
        return row[0] if row else None

    def event(self, job, kind, detail):
        self.db.execute('INSERT INTO events(job,at,kind,detail) VALUES(?,?,?,?)',
                        (job, self.clock(), kind, encode(detail)))

    def submit(self, source, live=False):
        plan = prepare(source, live)
        key = digest(plan)
        with self.db:
            added = self.db.execute('INSERT OR IGNORE INTO jobs(id,source,plan,progress,status,updated) VALUES(?,?,?,?,?,?)',
                                    (key, str(source), encode(plan), encode(initial()), 'READY', self.clock()))
            if added.rowcount:
                self.event(key, 'QUEUED', {'live':live, 'order':plan['order']})
        return key

    def scan(self):
        for folder in self.seen:
            try:
                require(folder == folder.resolve() and folder.is_dir(), 'missing or redirected inbox')
                self._scan(folder)
            except (ValueError, OSError, RuntimeError) as exc:
                reason = str(exc)[:300]
                if self.setting('scan:'+str(folder)) != reason:
                    self.setting('scan:'+str(folder), reason)
                    with self.db:
                        self.event(None, 'INTAKE_ERROR', {'file':str(folder), 'reason':reason})
            else:
                if self.setting('scan:'+str(folder)):
                    self.setting('scan:'+str(folder), '')

    def _scan(self, folder):
        # Wait for two stable scans. Watch recipes as well as their sibling inputs.
        stats = {}
        for path in folder.iterdir():
            if path.name.startswith('.') or path == self.live_inbox:
                continue
            try:
                st = path.lstat()
                stats[path] = (st.st_ino, st.st_size, st.st_mtime_ns, st.st_ctime_ns)
            except FileNotFoundError:
                continue
        batch = tuple(sorted(stats.items()))
        seen = self.seen[folder] = {p:v for p,v in self.seen[folder].items() if p in stats}
        for path, stamp in stats.items():
            if path.name.endswith('.gaos.json'):
                stamp = batch
            elif path.suffix.lower() not in IMAGES | VIDEOS:
                continue
            if seen.get(path) != (stamp, False):
                if seen.get(path) != (stamp, True):
                    seen[path] = (stamp, False)
                continue
            try:
                self.submit(path, live=folder==self.live_inbox)
            except (ValueError, OSError, RuntimeError, TypeError, OverflowError) as exc:
                with self.db:
                    self.event(None, 'INTAKE_ERROR', {'file':str(path.relative_to(self.inbox)), 'reason':str(exc)[:300]})
            seen[path] = (stamp, True)

    def get(self, key):
        row = self.db.execute('SELECT * FROM jobs WHERE id=?', (key,)).fetchone()
        require(row is not None, 'unknown job')
        return row

    def save(self, key, progress, kind, detail, status='READY', reason='', delay=0, failures=0):
        now = self.clock()
        # Serialize cancellation against in-flight tool/checkpoint commits.
        if not self.db.in_transaction:
            self.db.execute('BEGIN IMMEDIATE')
        if status in ('READY','WAIT') and self.get(key)['status']=='STOPPING':
            status, delay = 'STOPPING', 0
        self.db.execute('UPDATE jobs SET progress=?,status=?,reason=?,updated=?,due=?,failures=? WHERE id=?',
                        (encode(progress), status, reason, now, now+delay, failures, key))
        self.event(key, kind, detail)

    def retry(self, key):
        with self.db:
            changed = self.db.execute("UPDATE jobs SET status='READY',failures=0,due=0,reason='' WHERE id=? AND status='BLOCKED'", (key,))
            require(changed.rowcount, 'only BLOCKED jobs may retry')
            self.event(key, 'RETRY', {})

    def cancel(self, key):
        # A running host call still needs its terminal receipt before we can stop the job.
        with self.db:
            changed = self.db.execute("UPDATE jobs SET status='STOPPING',due=0 WHERE id=? AND status IN ('READY','WAIT','BLOCKED')", (key,))
            require(changed.rowcount, 'job cannot be cancelled')
            self.event(key, 'CANCEL_REQUEST', {})

    def receipts(self, key):
        return [json.loads(r[0]) for r in self.db.execute('SELECT receipt FROM calls WHERE job=? AND receipt IS NOT NULL ORDER BY rowid', (key,))]

    def live_step(self, key, plan, p):
        pending = self.db.execute('SELECT * FROM calls WHERE job=? AND receipt IS NULL', (key,)).fetchone()
        if pending:
            call = json.loads(pending['assignment'])
            sid = pending['session'] or workers.locate(call['nonce'])
        else:
            reconcile(plan, p['tools'])
            role = workers.ROLES[p['stage']]
            model = ROUTES[role]
            if self.db.execute('SELECT 1 FROM calls WHERE model=? AND receipt IS NULL', (model,)).fetchone():
                return self.wait(key, p, 'worker reserved: '+model)
            workers.preflight()
            if model.split('/')[0] in workers.busy():
                return self.wait(key, p, 'worker busy: '+model)
            require(len(self.receipts(key)) < 16, 'job call budget exhausted')
            daily = self.db.execute('SELECT count(*) FROM calls WHERE started>?', (self.clock()-86400,)).fetchone()[0]
            if daily >= 48:
                return self.wait(key, p, '48 calls/24h', 600)
            call = workers.reserve(plan, p, role)
            body = workers.assignment(plan, p, role, call['nonce'])
            with self.db:
                self.db.execute('BEGIN IMMEDIATE')
                if self.get(key)['status']=='STOPPING' or self.setting('paused')=='1':
                    return
                self.db.execute('INSERT INTO calls(nonce,job,model,started,assignment) VALUES(?,?,?,?,?)',
                                (call['nonce'], key, model, self.clock(), encode(call)))
                self.event(key, 'DISPATCH', call)
            sid = workers.launch(call, body)
        with self.db:
            self.db.execute('UPDATE calls SET session=? WHERE nonce=?', (sid, call['nonce']))
        receipt = workers.collect(call, sid)
        require(receipt['session']==sid and all(receipt[k]==v for k,v in call.items()), 'wrong handoff')
        with self.db:
            self.db.execute('UPDATE calls SET receipt=? WHERE nonce=?', (encode(receipt), call['nonce']))
            if 'error' in receipt:
                self.save(key, p, 'STOP', receipt, 'BLOCKED', receipt['error'])
                return
            workers.apply(p, receipt)
            self.save(key, p, 'HANDOFF', receipt)

    def wait(self, key, p, reason, delay=30):
        with self.db:
            row = self.get(key)
            if row['status']=='WAIT' and row['reason']==reason:
                self.db.execute('UPDATE jobs SET due=? WHERE id=?', (self.clock()+delay, key))
            else:
                self.save(key, p, 'WAIT', reason, 'WAIT', reason, delay)

    def report(self, key, plan, p):
        bundle = reconcile(plan, p['tools'])
        calls = self.receipts(key)
        if plan['live']:
            require(not self.db.execute('SELECT 1 FROM calls WHERE job=? AND receipt IS NULL', (key,)).fetchone(), 'open assignment')
            replay = dict(initial(), tools=p['tools'])
            used = set()
            for record in calls:
                require(record['session'] not in used, 'session replay')
                used.add(record['session'])
                if 'error' in record:
                    continue
                body = workers.assignment(plan, replay, record['role'], record['nonce'])
                require(digest(body)==record['prompt'] and digest(record['reply'])==record['response_digest'], 'altered receipt')
                workers.check_reply(record, body, record['reply'])
                workers.apply(replay, record)
            require(replay==p and p['stage']==len(workers.ROLES) and p['revision']<=3, 'missing independent gates')
        else:
            require(not calls and not p['answers'], 'unexpected live activity')
        return dict(id=key, status='DONE' if plan['live'] else 'CHECKED', scope='PROPOSE',
                    objective=plan['objective'], inputs=plan['manifest'], notes=plan['notes'],
                    tools=p['tools'], bundle=bundle, revision=p['revision'], answers=p['answers'], calls=calls)

    def publish(self, key, plan, p):
        report = self.report(key, plan, p)
        payload = dict(report=report, sha256=digest(report))
        target = self.out / (key+'.json')
        require(self.out.resolve()==self.out, 'redirected results')
        with self.db:
            self.db.execute('BEGIN IMMEDIATE')
            if self.get(key)['status']=='STOPPING':
                return
            atomic(target.with_suffix('.txt'), summary(report))
            atomic(target, json.dumps(payload, ensure_ascii=False, indent=2, allow_nan=False)+'\n')
            require(json.loads(target.read_text(encoding='utf-8'))==payload, 'export mismatch')
            self.save(key, p, report['status'], {'sha256':payload['sha256']}, report['status'])

    def tick(self):
        if self.setting('paused')=='1':
            return False
        job = self.db.execute("SELECT * FROM jobs WHERE status IN ('READY','WAIT','STOPPING') AND due<=? ORDER BY updated,rowid LIMIT 1",
                              (self.clock(),)).fetchone()
        if not job:
            return False
        key, plan, p = job['id'], json.loads(job['plan']), json.loads(job['progress'])
        try:
            require(digest(plan)==key, 'plan altered')
            if job['status']=='STOPPING':
                pending = self.db.execute('SELECT * FROM calls WHERE job=? AND receipt IS NULL', (key,)).fetchone()
                receipt = None
                if pending:
                    call = json.loads(pending['assignment'])
                    sid = pending['session'] or workers.locate(call['nonce'])
                    receipt = workers.collect(call, sid)
                with self.db:
                    if receipt:
                        self.db.execute('UPDATE calls SET session=?,receipt=? WHERE nonce=?', (sid,encode(receipt),call['nonce']))
                    self.save(key,p,'CANCELLED',receipt or {},'CANCELLED')
                return True
            require(p['revision']<=3, 'revision limit reached')
            remaining = [k for k in plan['order'] if k not in p['tools']]
            if remaining:
                step = remaining[0]
                p['tools'][step] = execute(plan, step, p['tools'])
                with self.db:
                    self.save(key, p, 'TOOL_RECEIPT', {'step':step, 'digest':p['tools'][step]['digest']})
            elif plan['live'] and p['stage'] < len(workers.ROLES):
                self.live_step(key, plan, p)
            else:
                self.publish(key, plan, p)
        except sqlite3.IntegrityError as exc:
            self.failed(job, exc)
        except sqlite3.DatabaseError:
            raise
        except Exception as exc:
            # Isolate a malformed input/adapter failure without stopping unrelated jobs.
            self.failed(job, exc)
        return True

    def failed(self, job, exc):
        count = job['failures'] + 1
        reason = f'{type(exc).__name__}: ' + ('host timeout' if isinstance(exc, subprocess.TimeoutExpired) else str(exc)[:300])
        retry = count <= 3 and (isinstance(exc, (OSError, subprocess.TimeoutExpired)) or
                                'OpenCode ' in reason or 'session not closed' in reason or 'pending assignment' in reason)
        state = ('STOPPING' if job['status']=='STOPPING' else 'WAIT') if retry else 'BLOCKED'
        with self.db:
            self.save(job['id'], json.loads(job['progress']), state, reason, state, reason, 5**count if retry else 0, count)
