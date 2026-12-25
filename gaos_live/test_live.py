"""Host boundary and replay tests. Never start a model session in unittest."""
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from uuid import uuid4

from gaos_offline.contracts import Refused, digest, encode
from gaos_offline.pilot import fixture
from gaos_offline.report import export
from .host import CHECKER, PROPOSER, ROUTES, Host, LIMIT, check_profiles, decode_call
from .pilot import LiveBoard, recover_summary, report, run


class Boundary(unittest.TestCase):
    def test_last_matching_rule_must_deny_edits(self):
        agents = [{'id': name, 'steps': 2, 'mode': 'primary', 'permissions': [
            {'action': '*', 'resource': '*', 'effect': 'deny'}]} for name in (CHECKER, PROPOSER)]
        check_profiles(agents)
        agents[0]['permissions'].append({'action': 'edit', 'resource': 'fixture.json', 'effect': 'allow'})
        with self.assertRaises(Refused):
            check_profiles(agents)

    def test_wrong_nonce_model_transcript_or_tool_rejected(self):
        text = encode({'ack': 'test'})
        message = {'agent': CHECKER, 'type': 'assistant', 'id': 'msg_1', 'finish': 'stop', 'time': {},
                   'model': {'providerID': 'worker10', 'id': 'gpt-6.3-astra'},
                   'content': [{'type': 'text', 'text': text}]}
        transcript = {'info': {'id': 'ses_test'}, 'messages': [message]}
        stream = '\n'.join(encode({'sessionID': 'ses_test', 'type': stage, 'part': part}) for stage, part in
                           [('step_start', {}), ('text', {'messageID': 'msg_1', 'text': text}),
                            ('step_finish', {'reason': 'stop'})])
        model = ROUTES['reviewer']
        with patch('gaos_live.host.cli', return_value=encode(transcript)):
            self.assertIsNone(decode_call(stream, model, CHECKER, 'test')[1]['tokens'])
            for args in [(stream, model, CHECKER, 'old'), (stream, ROUTES['writer'], CHECKER, 'test'),
                         (stream, model, PROPOSER, 'test'), (stream.replace('msg_1', 'msg_2'), model, CHECKER, 'test'),
                         (stream.replace('step_start', 'tool_use'), model, CHECKER, 'test')]:
                with self.assertRaises(Refused):
                    decode_call(*args)

    def test_call_limit_before_host(self):
        host = Host()
        host.count = LIMIT
        with patch('gaos_live.host.cli') as cli, self.assertRaises(Refused):
            host.ask('chief', 'accept-and-propose', {}, {})
        cli.assert_not_called()


def scripted(role, stage, data, schema):
    # Reproduce the original live failure: A was correct but rejected once.
    nonce = uuid4().hex
    response = dict(schema, ack=nonce, note='fixture')
    if stage == 'accept-and-propose':
        if 'card' in data:
            c = data['card']
            response['artifact'] = {'citation': c['id'], 'source': c['source'], 'published': c['published'], 'date': 'UNKNOWN'}
        elif 'review_feedback' in data:
            response['artifact'] = {'sources': ['S1'], 'citations': ['A', 'B'], 'date': 'UNKNOWN'}
    elif stage == 'compare-finding':
        response['same_source'] = True
    else:
        response['verdict'] = 'REJECT' if data['attempt'] in ('LIVE-02-a1', 'LIVE-04-a1') else 'PASS'
    return response, {'role': role, 'model': ROUTES[role], 'stage': stage, 'ack': nonce,
                      'response_digest': digest(response), 'session': 'mock-' + nonce,
                      'profile': CHECKER if stage.startswith('inspect-') else PROPOSER,
                      'tokens': None, 'started': 0, 'finished': 1}


class Replay(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        folder = Path(tmp.name) / 'mock'
        folder.mkdir()
        self.b = LiveBoard(folder, create=True)
        self.addCleanup(self.b.close)
        for target in ('gaos_live.pilot.preflight', 'gaos_live.host.cli'):
            mock = patch(target)
            self.addCleanup(mock.stop)
            mock.start()

    def test_changed_fixture_never_dispatched(self):
        with patch('gaos_live.pilot.fixture', return_value=dict(fixture(), objective='different')), \
                patch.object(Host, 'ask') as ask, self.assertRaises(Refused):
            run(self.b)
        ask.assert_not_called()

    def test_invalid_card_never_acknowledged(self):
        def broken(*args):
            response, receipt = scripted(*args)
            if args[0] == 'analyst-A':
                del response['artifact']['published']
                receipt['response_digest'] = digest(response)
            return response, receipt
        with patch.object(Host, 'ask', side_effect=broken), self.assertRaisesRegex(Refused, 'observation artifact'):
            run(self.b)
        self.assertEqual(self.b.task('LIVE-04')['epoch'], 0)
        self.assertEqual(self.b.task('LIVE-02')['state'], 'BLOCKED')
        self.assertEqual(self.b.inbox('analyst-A')[0]['type'], 'TASK_ASSIGNMENT')

    def test_summary_recovery_requires_reconciliation_and_cannot_repeat(self):
        def mistaken_review(role, stage, data, schema):
            response, receipt = scripted(role, stage, data, schema)
            if role == 'reviewer':
                response['verdict'] = 'REJECT' if data['attempt'].startswith('LIVE-04-') else 'PASS'
                receipt['response_digest'] = digest(response)
            return response, receipt

        # Simulate the earlier adapter stopping just before assigning the third revision.
        real_dispatch = self.b.dispatch
        def dispatch():
            if self.b.task('LIVE-04')['revision'] == 3:
                raise Refused('revision not accepted')
            return real_dispatch()
        with patch.object(Host, 'ask', side_effect=mistaken_review), patch.object(self.b, 'dispatch', dispatch), \
                self.assertRaisesRegex(Refused, 'revision not accepted'):
            run(self.b)
        with patch('gaos_live.pilot.verify_sessions', return_value=10), self.assertRaises(Refused):
            recover_summary(self.b)
        self.assertTrue(report(self.b)['project-state']['stopped'])
        with patch('gaos_live.pilot.verify_sessions', return_value=11), patch.object(Host, 'ask', side_effect=scripted) as ask:
            recover_summary(self.b)
            self.assertEqual(ask.call_count, 4)
            with self.assertRaises(Refused):
                recover_summary(self.b)
        p = report(self.b)['project-state']
        self.assertEqual((p['status'], p['metrics']['sessions'], p['unacked']), ('DONE', 15, 29))
        mid = self.b.inbox('analyst-A')[0]['message_id']
        self.b.ack('analyst-A', mid)
        self.assertEqual(report(self.b)['project-state']['status'], 'RECONCILE_REQUIRED')
        with self.b.transaction():
            self.b.db.execute('UPDATE outbox SET acked=0 WHERE id=?', (mid,))
            self.b.event('coordinator', 'DELIVERY_CORRECTION', data={'unconfirmed_ids': [mid]})
        self.assertEqual(report(self.b)['project-state']['status'], 'DONE')

    def test_observation_retry_and_live_receipt_reconciliation(self):
        with patch.object(Host, 'ask', side_effect=scripted) as ask:
            run(self.b)
        self.assertLessEqual(ask.call_count, LIMIT)
        view = report(self.b)
        self.assertEqual(view['project-state']['status'], 'DONE')
        self.assertEqual(view['agent-status'][-1]['pins']['deps']['LIVE-02']['attempt'], 'LIVE-02-a2')
        self.assertEqual(view['artifacts']['LIVE-04-a2']['content']['date'], 'UNKNOWN')
        receipt = next(e for e in view['events'] if e['kind'] == 'HOST_RECEIPT' and e['actor'] == 'qa')
        receipt['data']['response']['verdict'] = 'REJECT'
        self.b.db.execute('UPDATE events SET data=? WHERE seq=?', (json.dumps(receipt['data']), receipt['seq']))
        bad = report(self.b)
        self.assertEqual(bad['project-state']['status'], 'RECONCILE_REQUIRED')
        with self.assertRaises(Refused):
            export(self.b, bad)
