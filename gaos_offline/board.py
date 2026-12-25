"""Coordinator operations. Workers receive data only; the coordinator owns this object."""
from dataclasses import asdict
import json

from .contracts import Task, check_handoff, digest, encode, require, select, validate_plan
from .store import Store


class Board(Store):
    def _current(self, aid, status):
        a = self.attempt(aid)
        row = self.task(a['task'])
        require((a['epoch'], a['revision']) == (row['epoch'], row['revision']), 'stale attempt')
        require(a['status'] == status, 'attempt state')
        if status != 'RETURNED':
            require(a['expires'] > self.clock(), 'lease expired')
        return a

    def _pins(self, task):
        deps = {}
        for key in task.deps:
            row = self.task(key)
            require(row['state'] == 'DONE', 'dependency incomplete')
            aid = f"{key}-a{row['epoch']}"
            d = digest(self.artifact(aid))
            self.one("SELECT 1 FROM checks WHERE attempt=? AND stage='integration' AND passed=1 AND digest=?", aid, d)
            deps[key] = {'attempt': aid, 'revision': row['revision'], 'digest': d}
        return {'spec': digest(asdict(task)), 'request': digest(self.request()), 'deps': deps}

    def dispatch(self):
        with self.transaction():
            if self.one('SELECT stopped FROM project')[0]:
                return []
            now = self.clock()
            request_event = self.one("SELECT data FROM events WHERE kind='REQUEST'")
            initial_request = json.loads(request_event[0])
            require(digest(self.request()) == initial_request['digest'], 'request changed')
            rows = list(self.db.execute('SELECT * FROM tasks ORDER BY id'))
            require(sorted(initial_request['cohort']) == [r['id'] for r in rows], 'cohort changed')
            tasks = [Task.load(row['spec']) for row in rows]
            for t in tasks:
                initial = self.one("SELECT data FROM events WHERE task=? AND kind='BACKLOG'", t.id)
                require(json.loads(initial['data'])['spec'] == digest(asdict(t)), 'contract changed')
            by_id = {t.id: t for t in tasks}
            order = validate_plan(tasks, self.request(), mode=self.mode, routes=self.routes)
            for key in order:
                t = by_id[key]
                state = self.task(key)['state']
                if state not in ('PLANNED', 'READY'):
                    continue
                deps = {d: self.task(d)['state'] for d in t.deps}
                bad = [d for d, s in deps.items() if s in ('CANCELLED', 'FAILED', 'BLOCKED', 'REJECTED')]
                if bad:
                    self.transition(key, 'BLOCKED', 'dependency: ' + ','.join(bad))
                elif t.deadline is not None and now >= t.deadline:
                    self.transition(key, 'BLOCKED', 'deadline')
                elif state == 'PLANNED' and all(s == 'DONE' for s in deps.values()):
                    self.transition(key, 'READY')
            states = {r['id']: r['state'] for r in self.db.execute('SELECT id,state FROM tasks')}
            chosen = select(tasks, states, now, {r['id']: r['not_before'] for r in rows})
            offers = []
            for t in chosen:
                row = self.task(t.id)
                epoch = row['epoch'] + 1
                aid = f'{t.id}-a{epoch}'
                pins = self._pins(t)
                self.db.execute('UPDATE tasks SET epoch=? WHERE id=?', (epoch, t.id))
                self.db.execute('INSERT INTO attempts VALUES(?,?,?,?,?,?,?,?)',
                                (aid, t.id, row['revision'], epoch, t.owner, 'OFFERED', now + self.ack_seconds, encode(pins)))
                self.transition(t.id, 'ASSIGNED', attempt=aid)
                brief = {**asdict(t), 'context_refs': pins, 'scope': [t.output], 'forbidden': ['direct-write', 'network'],
                         'expected_outputs': [t.output], 'checks': list(t.acceptance), 'tools': ['fixture-read'],
                         'budget': {'seconds': self.work_seconds, 'max_retries': 2},
                         'ack_by': now + self.ack_seconds, 'reviewer': 'reviewer'}
                self.emit(self.attempt(aid), 'dispatcher', t.owner, 'TASK_ASSIGNMENT', brief)
                offers.append(aid)
            return offers

    def accept(self, aid, actor, revision, *, reject=None):
        with self.transaction():
            a = self._current(aid, 'OFFERED')
            require(actor == a['owner'] and revision == a['revision'], 'invalid ACK')
            if reject:
                self.emit(a, actor, 'coordinator', 'TASK_REJECTED', {'reason': reject})
                self._end(a, 'CANCELLED', 'REJECTED', reject)
            else:
                self.emit(a, actor, 'coordinator', 'TASK_ACCEPTED', {'revision': revision})
                self.db.execute("UPDATE attempts SET status='RUNNING',expires=? WHERE id=?", (self.clock() + self.work_seconds, aid))
                self.transition(a['task'], 'IN_PROGRESS', attempt=aid)

    def _end(self, a, status, state, reason):
        self.db.execute('UPDATE attempts SET status=? WHERE id=?', (status, a['id']))
        self.transition(a['task'], state, reason, a['id'])

    def fail(self, aid, actor, reason):
        with self.transaction():
            a = self._current(aid, 'RUNNING')
            require(actor == a['owner'], 'wrong owner')
            self.emit(a, actor, 'coordinator', 'TASK_FAILED', {'reason': reason, 'stage': 'work'})
            self._retry(a, reason, 'ERROR')

    def _retry(self, a, reason, status):
        count = self.task(a['task'])['failures'] + 1
        retry = reason in ('429', '503', 'lost-session', 'timeout') and count <= 2
        when = self.clock() + 2 ** (count - 1) if retry else 0
        self.db.execute('UPDATE tasks SET failures=?,not_before=? WHERE id=?', (count, when, a['task']))
        state = 'PLANNED' if retry else ('BLOCKED' if reason in ('quota', 'model_not_found') else 'FAILED')
        self._end(a, status, state, reason)
        if retry:
            self.event('coordinator', 'RETRY_WAIT', a['task'], {'until': when}, a['id'])

    def expire(self):
        with self.transaction():
            for a in list(self.db.execute("SELECT * FROM attempts WHERE status IN ('OFFERED','RUNNING') AND expires<=?",
                                          (self.clock(),))):
                self._retry(a, 'timeout', 'EXPIRED')

    def stop(self):
        with self.transaction():
            self.db.execute('UPDATE project SET stopped=1')
            self.event('coordinator', 'STOP')
            for a in list(self.db.execute("SELECT * FROM attempts WHERE status IN ('OFFERED','RUNNING')")):
                self._end(a, 'CANCELLED', 'BLOCKED', 'STOP')

    def cancel(self, key):
        with self.transaction():
            self.db.execute("UPDATE attempts SET status='CANCELLED' WHERE task=? AND status IN ('OFFERED','RUNNING')", (key,))
            self.transition(key, 'CANCELLED', 'request withdrawn')

    def send(self, aid, actor, to, kind, payload, mid, *, reply=None):
        fields = {'FINDING': ('source', 'observation', 'locator'), 'QUESTION': ('question',),
                  'PROGRESS_UPDATE': ('milestone', 'evidence'), 'BLOCKER': ('reason', 'resolution'),
                  'DECISION_REQUEST': ('question', 'options')}
        require(kind in fields and isinstance(payload, dict) and all(payload.get(k) for k in fields[kind]),
                'invalid message')
        require(isinstance(mid, str) and 0 < len(mid) <= 128, 'invalid message ID')
        with self.transaction():
            if self.db.execute('SELECT 1 FROM outbox WHERE id=?', (mid,)).fetchone():
                msg = self.message(mid)
                require(encode([msg[k] for k in ('attempt_id', 'from', 'to', 'type', 'payload', 'in_reply_to')])
                        == encode([aid, actor, to, kind, payload, reply]), 'message ID collision')
                return mid
            a = self._current(aid, 'RUNNING')
            require(actor == a['owner'] and to != actor, 'invalid sender')
            if to != 'coordinator':
                require(kind in ('FINDING', 'QUESTION'), 'invalid recipient')
                self.one("SELECT 1 FROM attempts WHERE owner=? AND status='RUNNING' AND expires>?", to, self.clock())
            if kind == 'QUESTION':
                n = self.one("SELECT count(*) FROM events WHERE attempt=? AND kind='QUESTION'", aid)[0]
                require(n < 2, 'escalate to coordinator')
            self.emit(a, actor, to, kind, payload, mid=mid, reply=reply)
            if kind in ('BLOCKER', 'DECISION_REQUEST'):
                self._end(a, 'CANCELLED', 'BLOCKED', payload.get('reason', payload.get('question')))
            return mid

    def submit(self, aid, actor, artifact, handoff):
        with self.transaction():
            a = self._current(aid, 'RUNNING')
            require(a['owner'] == actor, 'submit denied')
            t = Task.load(self.task(a['task'])['spec'])
            require(self._pins(t) == json.loads(a['pins']), 'input changed')
            check_handoff(handoff, t, artifact)
            d = digest(artifact)
            self.db.execute('INSERT INTO artifacts VALUES(?,?,?,?)', (aid, encode(artifact), d, encode(handoff)))
            self._end(a, 'RETURNED', 'IMPLEMENTED', 'handoff validated')
            mid = self.emit(a, actor, 'reviewer', 'HANDOFF', handoff)
            self.emit(a, actor, 'coordinator', 'TASK_COMPLETED', {**handoff, 'handoff': mid})
            return mid

    def receive_handoff(self, mid, actor, expected):
        with self.transaction():
            msg = self.message(mid)
            a = self._current(msg['attempt_id'], 'RETURNED')
            require(actor == 'reviewer' == msg['to'] and msg['type'] == 'HANDOFF' and actor != a['owner'],
                    'wrong reviewer')
            artifact = self.artifact(a['id'])
            require(expected == digest(artifact) == msg['payload']['digest'], 'handoff digest')
            self.transition(a['task'], 'REVIEW', attempt=a['id'])
            self.emit(a, actor, a['owner'], 'HANDOFF', {'ack': True, 'digest': expected}, reply=mid)
            self.emit(a, 'coordinator', actor, 'REVIEW_REQUEST', {'digest': expected, 'author': a['owner'],
                      'criteria': list(msg['payload']['verification'])})
            return artifact

    def _revise(self, a, reason):
        key = a['task']
        self.transition(key, 'NEEDS_REVISION', reason, a['id'])
        if a['revision'] >= 3:
            self.transition(key, 'BLOCKED', 'revision limit', a['id'])
        else:
            self.db.execute('UPDATE tasks SET revision=revision+1 WHERE id=?', (key,))
            self.transition(key, 'PLANNED', reason)

    def review(self, aid, actor, expected, verdict, details):
        with self.transaction():
            a = self._current(aid, 'RETURNED')
            require(actor == 'reviewer' and actor != a['owner'], 'self or unknown reviewer')
            require(self.task(a['task'])['state'] == 'REVIEW', 'missing handoff ACK')
            require(digest(self.artifact(aid)) == expected, 'review digest mismatch')
            require(verdict in ('PASS', 'WARN', 'REJECT') and isinstance(details, str) and details.strip(), 'invalid verdict')
            data = {'digest': expected, 'verdict': verdict, 'details': details}
            self.emit(a, actor, a['owner'], 'REVIEW_FEEDBACK', data)
            self.db.execute('INSERT INTO checks VALUES(?,?,?,?,?)', (aid, 'review', expected, verdict == 'PASS', encode(data)))
            if verdict == 'PASS':
                self.transition(a['task'], 'TESTING', attempt=aid)
            elif verdict == 'WARN':
                self.transition(a['task'], 'BLOCKED', details, aid)
            else:
                self._revise(a, details)

    def verify(self, aid, stage):
        """Run fixed checks outside the transaction; commit only against unchanged pins."""
        from .runner import run_check
        require(stage in ('qa', 'integration'), 'unknown check')
        state = 'TESTING' if stage == 'qa' else 'INTEGRATION'
        a = self._current(aid, 'RETURNED')
        row = self.task(a['task'])
        require(row['state'] == state, 'gate order')
        t = Task.load(row['spec'])
        content = self.artifact(aid)
        d = digest(content)
        pins = json.loads(a['pins'])
        require(pins == self._pins(t), 'base changed')
        deps = [self.artifact(p['attempt']) for p in pins['deps'].values()]
        result = run_check(stage, {'task': asdict(t), 'request': self.request(), 'artifact': content, 'deps': deps})
        with self.transaction():
            self._current(aid, 'RETURNED')
            require(self.task(t.id)['state'] == state and digest(self.artifact(aid)) == d, 'stale check')
            require(pins == self._pins(Task.load(self.task(t.id)['spec'])), 'input changed')
            for prior in (['review'] if stage == 'qa' else ['review', 'qa']):
                self.one('SELECT 1 FROM checks WHERE attempt=? AND stage=? AND digest=? AND passed=1', aid, prior, d)
            self.db.execute('INSERT INTO checks VALUES(?,?,?,?,?)', (aid, stage, d, result['ok'], encode(result)))
            self.event(stage, 'CHECK', t.id, {**result, 'digest': d}, aid)
            if not result['ok']:
                self._revise(a, result['reason'])
            else:
                self.transition(t.id, 'INTEGRATION' if stage == 'qa' else 'DONE', d, aid)
            return result
