"""Acceptance and fault-injection tests. Temporary boards, local subprocesses only."""
from dataclasses import replace
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

from .board import Board
from .contracts import Refused, digest, intake, overlaps, plan, select
from .pilot import APPROVAL, complete, fixture, handoff, reviewer, run, take
from .report import export, snapshot
from .runner import run_check
from .store import safe_folder


class Offline(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory(dir=Path(__file__).parent / '.agent-state')
        self.addCleanup(folder.cleanup)
        self.folder = safe_folder(Path(folder.name), 'test')
        self.now = 1000
        self.b = Board(self.folder, create=True, clock=lambda: self.now)
        self.addCleanup(lambda: self.b.close())
        self.req = fixture()
        self.tasks = plan(self.req)
        self.first = self.tasks[0]
        self.result = {'manifest': intake(self.req)['input_manifest']}

    def reopen(self):
        self.b.close()
        self.b = Board(self.folder, clock=lambda: self.now)

    def start(self, tasks=None):
        self.b.start(self.req, APPROVAL, tasks or self.tasks)
        aid, = self.b.dispatch()
        take(self.b, aid)
        return aid

    def submitted(self):
        aid = self.start()
        mid = self.b.submit(aid, 'chief', self.result, handoff(self.first, self.result))
        return aid, mid

    def reviewed(self):
        aid, mid = self.submitted()
        d = digest(self.result)
        self.b.receive_handoff(mid, 'reviewer', d)
        self.b.review(aid, 'reviewer', d, 'PASS', 'manifest verified')
        return aid

    def test_requirement_scope_and_decision(self):
        for invalid in [dict(self.req, phase='live-B'), dict(self.req, objective=''),
                        dict(self.req, cards=[self.req['cards'][0]] * 2)]:
            with self.assertRaises(Refused):
                intake(invalid)
        for change in ({'author': 'analyst-A'}, {'choice': 'B'}, {'revision': 2}, {'rationale': ''}):
            with self.assertRaises(Refused):
                self.b.start(self.req, dict(APPROVAL, **change), self.tasks)
        self.assertEqual(self.b.one('SELECT count(*) FROM project')[0], 0)

    def test_bad_dag_or_rights_rejected_before_assignment(self):
        changes = [dict(deps=('PILOT-04',)), dict(deps=('missing',)), dict(id='PILOT-02'),
                   dict(access='EXECUTE'), dict(acceptance=()), dict(owner='reviewer'),
                   dict(output='../other.json'), dict(output='report/offline_demo_runbook.md'),
                   dict(output=self.tasks[1].output), dict(model='live')]
        for change in changes:
            with self.subTest(change=change), self.assertRaises(Refused):
                self.b.start(self.req, APPROVAL, [replace(self.first, **change), *self.tasks[1:]])
        self.assertEqual(self.b.one('SELECT count(*) FROM events')[0], 0)
        self.assertTrue(overlaps('staging/dir', 'staging/dir/item.json'))
        self.assertFalse(overlaps('staging/a', 'staging/ab'))

    def test_parallel_resource_lock_and_max_slots(self):
        left, right = [replace(t, resources=('contract:shared',)) for t in self.tasks[1:3]]
        aid = self.start([self.first, left, right, self.tasks[-1]])
        complete(self.b, aid, self.result)
        one, = self.b.dispatch()
        self.assertEqual(self.b.dispatch(), [])
        self.assertEqual(self.b.task('PILOT-04')['state'], 'PLANNED')
        self.assertEqual(self.b.attempt(one)['status'], 'OFFERED')
        independent = [replace(t, deps=()) for t in self.tasks]
        self.assertEqual(len(select(independent, {t.id: 'READY' for t in independent}, self.now, {})), 2)

    def test_cancel_cascades(self):
        aid = self.start()
        self.b.cancel(self.first.id)
        self.assertEqual(self.b.dispatch(), [])
        self.assertEqual(self.b.task('PILOT-04')['state'], 'BLOCKED')
        with self.assertRaises(Refused):
            self.b.submit(aid, 'chief', self.result, handoff(self.first, self.result))

    def test_modified_request_blocks_dispatch(self):
        self.b.start(self.req, APPROVAL, self.tasks)
        self.b.db.execute('UPDATE project SET request=?', (json.dumps(dict(self.req, objective='changed')),))
        with self.assertRaisesRegex(Refused, 'request changed'):
            self.b.dispatch()
        self.assertEqual(self.b.one('SELECT count(*) FROM attempts')[0], 0)

    def test_rejected_assignment_blocks_children(self):
        self.b.start(self.req, APPROVAL, self.tasks)
        aid, = self.b.dispatch()
        self.b.accept(aid, 'chief', 1, reject='no input')
        self.assertFalse(self.b.dispatch())
        self.assertEqual(self.b.task('PILOT-02')['state'], 'BLOCKED')

    def test_escalation_and_blocker(self):
        aid = self.start()
        for n in range(2):
            self.b.send(aid, 'chief', 'coordinator', 'QUESTION', {'question': 'source?'}, f'q{n}')
        with self.assertRaises(Refused):
            self.b.send(aid, 'chief', 'coordinator', 'QUESTION', {'question': 'source?'}, 'q3')
        self.b.send(aid, 'chief', 'coordinator', 'BLOCKER', {'reason': 'source?', 'resolution': 'owner'}, 'blocked')
        self.assertEqual(self.b.task(self.first.id)['state'], 'BLOCKED')

    def test_decision_request_has_no_implicit_approval(self):
        aid = self.start()
        self.b.send(aid, 'chief', 'coordinator', 'DECISION_REQUEST', {'question': 'phase?', 'options': ['wait']}, 'decision')
        self.assertFalse(self.b.dispatch())
        self.assertEqual(self.b.task(self.first.id)['state'], 'BLOCKED')

    def test_stop_survives_restart(self):
        aid = self.start()
        self.b.stop()
        self.reopen()
        self.assertEqual(self.b.dispatch(), [])
        self.assertEqual(self.b.attempt(aid)['status'], 'CANCELLED')
        self.assertTrue(snapshot(self.b)['project-state']['stopped'])

    def test_provider_retry_limit(self):
        aid = self.start()
        for reason in ('503', '429', 'lost-session'):
            self.b.fail(aid, 'chief', reason)
            self.assertFalse(self.b.dispatch())
            self.now += 4
            if reason != 'lost-session':
                aid, = self.b.dispatch()
                self.assertEqual(take(self.b, aid).model, 'fixture-only')
        self.assertEqual(self.b.task('PILOT-01')['state'], 'FAILED')
        self.assertEqual(self.b.one('SELECT count(*) FROM attempts')[0], 3)

    def test_no_retry_when_model_missing(self):
        self.b.fail(self.start(), 'chief', 'model_not_found')
        self.now += 86400
        self.assertFalse(self.b.dispatch())
        self.assertEqual(self.b.task('PILOT-01')['state'], 'BLOCKED')

    def test_quota_pauses_work(self):
        self.b.fail(self.start(), 'chief', 'quota')
        self.assertEqual(self.b.task('PILOT-01')['reason'], 'quota')
        self.assertFalse(self.b.dispatch())

    def test_stale_result_cannot_replace_new_attempt(self):
        aid = self.start()
        self.now += 121
        self.b.expire()
        self.now += 2
        new, = self.b.dispatch()
        take(self.b, new)
        complete(self.b, new, self.result)
        with self.assertRaisesRegex(Refused, 'stale'):
            self.b.submit(aid, 'chief', self.result, handoff(self.first, self.result))
        self.assertEqual(self.b.artifact(new), self.result)
        self.assertEqual(self.b.attempt(aid)['status'], 'EXPIRED')

    def test_offer_deadline_and_wrong_revision(self):
        self.b.start(self.req, APPROVAL, self.tasks)
        aid, = self.b.dispatch()
        with self.assertRaises(Refused):
            self.b.accept(aid, 'chief', 2)
        self.now += 30
        with self.assertRaises(Refused):
            self.b.accept(aid, 'chief', 1)
        self.b.expire()
        self.assertEqual(self.b.attempt(aid)['status'], 'EXPIRED')

    def test_delivery_idempotence_and_recipient(self):
        aid = self.start()
        args = (aid, 'chief', 'coordinator', 'PROGRESS_UPDATE')
        payload = {'milestone': 'read', 'evidence': 'fixture:A'}
        mid = self.b.send(*args, payload, 'progress-one')
        self.reopen()
        self.assertEqual(mid, self.b.send(*args, payload, mid))
        with self.assertRaisesRegex(Refused, 'collision'):
            self.b.send(*args, dict(payload, milestone='changed'), mid)
        with self.assertRaises(Refused):
            self.b.ack('writer', mid)
        self.assertTrue(self.b.ack('coordinator', mid))
        self.assertFalse(self.b.ack('coordinator', mid))
        self.assertEqual(self.b.one("SELECT count(*) FROM events WHERE kind='PROGRESS_UPDATE'")[0], 1)
        with self.assertRaises(Refused):
            self.b.send(*args, {}, 'missing-fields')
        with self.assertRaises(Refused):
            self.b.send(aid, 'chief', 'coordinator', 'TASK_COMPLETED', payload, 'bad')

    def test_interrupt_before_and_after_ack_commit(self):
        self.b.start(self.req, APPROVAL, self.tasks)
        aid, = self.b.dispatch()
        with patch.object(self.b, 'transition', side_effect=KeyboardInterrupt), self.assertRaises(KeyboardInterrupt):
            self.b.accept(aid, 'chief', 1)
        self.reopen()
        self.assertFalse(self.b.inbox('coordinator'))
        self.assertEqual(self.b.attempt(aid)['status'], 'OFFERED')
        self.b.accept(aid, 'chief', 1)
        self.reopen()
        self.assertEqual(len(self.b.inbox('coordinator')), 1)
        self.assertFalse(self.b.dispatch())
        with self.assertRaises(Refused):
            self.b.accept(aid, 'chief', 1)

    def test_interrupt_during_artifact_commit(self):
        aid = self.start()
        args = (aid, 'chief', self.result, handoff(self.first, self.result))
        with patch.object(self.b, 'emit', side_effect=KeyboardInterrupt), self.assertRaises(KeyboardInterrupt):
            self.b.submit(*args)
        self.reopen()
        self.assertEqual(self.b.one('SELECT count(*) FROM artifacts')[0], 0)
        mid = self.b.submit(*args)
        self.reopen()
        self.assertEqual(self.b.message(mid)['payload']['digest'], digest(self.result))
        self.assertEqual(self.b.task('PILOT-01')['state'], 'IMPLEMENTED')
        with self.assertRaises(Refused):
            self.b.submit(*args)
        self.assertEqual(self.b.one('SELECT count(*) FROM artifacts')[0], 1)

    def test_permissions_and_missing_evidence(self):
        aid = self.start()
        h = handoff(self.first, self.result)
        with self.assertRaises(Refused):
            self.b.submit(aid, 'reviewer', self.result, h)
        for change in ({'verification': {}}, {'files': ['elsewhere']}, {'digest': 'wrong'}, {'next_steps': []}):
            with self.assertRaises(Refused):
                self.b.submit(aid, 'chief', self.result, dict(h, **change))
        self.assertEqual(self.b.task('PILOT-01')['state'], 'IN_PROGRESS')

    def test_handoff_self_review_and_warn(self):
        aid, mid = self.submitted()
        d = digest(self.result)
        for actor, expected in [('chief', d), ('reviewer', 'bad')]:
            with self.assertRaises(Refused):
                self.b.receive_handoff(mid, actor, expected)
        with self.assertRaises(Refused):
            self.b.review(aid, 'reviewer', d, 'PASS', 'missing handoff ACK')
        self.b.receive_handoff(mid, 'reviewer', d)
        for who, value, verdict in [('chief', d, 'PASS'), ('reviewer', 'bad', 'PASS'), ('reviewer', d, 'OK')]:
            with self.assertRaises(Refused):
                self.b.review(aid, who, value, verdict, 'details')
        self.b.review(aid, 'reviewer', d, 'WARN', 'missing source')
        self.assertEqual(self.b.task('PILOT-01')['state'], 'BLOCKED')

    def test_cannot_skip_qa_or_change_reviewed_result(self):
        aid = self.reviewed()
        with self.assertRaises(Refused):
            self.b.verify(aid, 'integration')
        self.b.db.execute("UPDATE artifacts SET content='{}' WHERE attempt=?", (aid,))
        with self.assertRaises(Refused):
            self.b.verify(aid, 'qa')
        self.assertEqual(snapshot(self.b)['project-state']['status'], 'RECONCILE_REQUIRED')

    def test_integration_failure_needs_rework(self):
        aid = self.reviewed()
        self.b.verify(aid, 'qa')
        with self.assertRaisesRegex(Refused, 'incomplete DONE'):
            self.b.transition(self.first.id, 'DONE', digest(self.result), aid)
        with patch('gaos_offline.runner.run_check', return_value={'ok': False, 'reason': 'assembly failed'}):
            self.assertFalse(self.b.verify(aid, 'integration')['ok'])
        self.assertEqual(self.b.task(self.first.id)['revision'], 2)
        new, = self.b.dispatch()
        take(self.b, new)
        complete(self.b, new, self.result)
        self.assertEqual(snapshot(self.b)['project-state']['metrics']['integration_failure']['rate'], .5)

    def test_revision_limit_prevents_infinite_rework(self):
        aid = self.start()
        for revision in range(1, 4):
            if revision > 1:
                aid, = self.b.dispatch()
                take(self.b, aid)
            mid = self.b.submit(aid, 'chief', self.result, handoff(self.first, self.result))
            self.b.receive_handoff(mid, 'reviewer', digest(self.result))
            self.b.review(aid, 'reviewer', digest(self.result), 'REJECT', 'unresolved')
        self.assertFalse(self.b.dispatch())
        self.assertEqual(self.b.task(self.first.id)['reason'], 'revision limit')

    def test_checker_timeout_and_bad_assembly(self):
        with patch('subprocess.run', side_effect=subprocess.TimeoutExpired('fixture', 5)):
            self.assertFalse(run_check('qa', {})['ok'])
        with self.assertRaises(Refused):
            run_check('custom', {})
        data = {'request': self.req, 'task': vars(self.tasks[-1]), 'deps': [],
                'artifact': {'sources': ['S1'], 'citations': ['A', 'B'], 'date': 'UNKNOWN'}}
        self.assertTrue(run_check('qa', data)['ok'])
        self.assertFalse(run_check('integration', data)['ok'])

    def test_reviewer_uses_reference_not_revision(self):
        t = self.tasks[-1]
        artifact = {'sources': ['S1'], 'date': '2018-05-03'}
        self.assertEqual(reviewer(t, artifact, self.req['cards'])[0], 'REJECT')
        dated = [dict(c, captured=artifact['date']) for c in self.req['cards']]
        self.assertEqual(reviewer(t, artifact, dated)[0], 'PASS')

    def test_snapshot_refuses_drift(self):
        self.start()
        self.b.db.execute('DELETE FROM outbox WHERE seq=(SELECT min(seq) FROM outbox)')
        view = snapshot(self.b)
        self.assertEqual(view['project-state']['status'], 'RECONCILE_REQUIRED')
        with self.assertRaises(Refused):
            export(self.b, view)

    def test_sandbox_symlink(self):
        (self.folder / 'outside').symlink_to(self.folder.parent, target_is_directory=True)
        with self.assertRaises(Refused):
            safe_folder(self.folder, 'outside')

    def test_full_pilot_restart_trace_and_manifest(self):
        run(self.b)
        before = snapshot(self.b)
        self.reopen()
        self.assertEqual(snapshot(self.b), before)
        self.assertEqual(self.b.dispatch(), [])
        p = before['project-state']
        self.assertEqual((p['status'], p['counts'], p['unacked']), ('DONE', {'DONE': 4}, 0))
        self.assertEqual(p['metrics']['review_rejection']['rate'], .2)
        self.assertEqual(p['metrics']['rework']['rate'], .25)
        self.assertIsNone(p['metrics']['context']['tokens'])
        findings = [r['envelope'] for r in before['messages'] if r['envelope']['type'] == 'FINDING']
        self.assertEqual(findings[1]['in_reply_to'], findings[0]['message_id'])
        self.assertEqual(findings[1]['payload']['observation'], 'Dẫn lại')
        folder = export(self.b, before)
        for path, d in json.loads((folder / 'manifest.json').read_text()).items():
            self.assertEqual(hashlib.sha256((folder / path).read_bytes()).hexdigest(), d)
        self.assertEqual(json.loads((folder / 'staging/summary.json').read_text()),
                         {'sources': ['S1'], 'citations': ['A', 'B'], 'date': 'UNKNOWN'})


def setUpModule():
    safe_folder(Path(__file__).resolve().parent, '.agent-state')
