import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
from unittest.mock import patch

from gaos_offline.contracts import digest, encode
from . import workers
from .plan import prepare
from .queue import Queue


EXAMPLE = Path(__file__).with_name('example.gaos.json')


class FakeHost:
    def __init__(self):
        self.sessions = {}
        self.active = set()
        self.reject = False
        self.interrupt = False

    def launch(self, call, body):
        sid = 'ses_' + str(len(self.sessions)+1)
        reply = dict(body['reply_exact_keys'], note='sample: 20 s')
        if 'verdict' in reply:
            reply['verdict'] = 'REJECT' if self.reject and call['role']=='qa' else 'PASS'
            if reply['verdict']=='REJECT':
                self.reject = False
        else:
            reply['limitations'] = 'UNKNOWN'
        self.sessions[sid] = dict(call, session=sid, reply=reply, response_digest=digest(reply))
        if self.interrupt:
            raise KeyboardInterrupt
        return sid

    def locate(self, nonce):
        return next(k for k,v in self.sessions.items() if v['nonce']==nonce)

    def collect(self, call, sid):
        return self.sessions[sid]


class AutoTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.now = 100
        self.q = self.open_queue()
        self.recipe = self.q.inbox/EXAMPLE.name
        shutil.copyfile(EXAMPLE, self.recipe)
        self.file = self.q.inbox/'example-source.txt'
        shutil.copyfile(EXAMPLE.with_name(self.file.name), self.file)
        self.host = FakeHost()
        host = patch.multiple(workers, preflight=lambda:None, busy=lambda:self.host.active,
                              launch=self.host.launch, locate=self.host.locate, collect=self.host.collect)
        host.start()
        self.addCleanup(host.stop)

    def open_queue(self):
        q = Queue(self.root, lambda:self.now)
        self.addCleanup(q.db.close)
        return q

    def drain(self):
        for _ in range(40):
            if not self.q.tick():
                return
        self.fail('queue did not settle')

    def test_scan_dedup_change_and_paused_restart(self):
        self.q.scan()
        self.assertFalse(self.q.tick())
        self.q.scan()
        key = self.q.submit(self.recipe)
        self.q.tick()
        self.q.setting('paused',1)
        self.q = self.open_queue()
        self.assertFalse(self.q.tick())
        self.q.setting('paused',0)
        self.drain()
        self.assertEqual(self.q.get(key)['status'],'CHECKED')
        self.assertEqual(self.q.db.execute("SELECT count(*) FROM events WHERE kind='TOOL_RECEIPT'").fetchone()[0],2)
        self.file.write_text('changed')
        self.q.scan()
        self.q.scan()
        self.drain()
        self.assertEqual(len(list(self.q.out.glob('*.json'))),2)
        self.assertFalse(self.host.sessions)

    def test_bad_intake_isolated_changed_source_never_published(self):
        (self.q.inbox/'bad.gaos.json').write_text('{')
        self.q.scan()
        self.q.scan()
        key = self.q.submit(self.recipe)
        self.q.tick()
        self.file.write_text('changed')
        self.drain()
        self.assertEqual(self.q.get(key)['status'],'BLOCKED')
        self.assertEqual(self.q.db.execute("SELECT count(*) FROM events WHERE kind='INTAKE_ERROR'").fetchone()[0],1)
        self.assertFalse(list(self.q.out.iterdir()))

    def test_scope_cycle_and_untrusted_live_flag(self):
        spec = json.loads(self.recipe.read_text())
        for bad in (dict(spec, live=True),dict(spec,files={'A1':'../example-source.txt'}),
                    dict(spec, steps=[dict(spec['steps'][0], deps=['sample'])]),
                    dict(spec, steps=[dict(spec['steps'][0], deps=['missing'])])):
            self.recipe.write_text(encode(bad))
            with self.assertRaises(ValueError):
                prepare(self.recipe)
        link = self.q.inbox/'file.png'
        link.symlink_to(self.file)
        with self.assertRaises(ValueError):
            self.q.submit(link)

    def test_dispatch_lock(self):
        other = self.open_queue()
        with self.q.dispatch_lock():
            with self.assertRaises(ValueError), other.dispatch_lock():
                self.fail('second dispatcher')

    def test_live_drop_is_explicit_and_isolated(self):
        shutil.copyfile(self.file, self.q.live_inbox/self.file.name)
        shutil.copyfile(self.recipe, self.q.live_inbox/self.recipe.name)
        self.q.scan()
        self.q.scan()
        self.drain()
        self.assertEqual(len(self.host.sessions),6)
        self.assertEqual(self.q.get(self.q.submit(self.recipe))['status'],'CHECKED')
        self.assertEqual(self.q.get(self.q.submit(self.q.live_inbox/self.recipe.name,True))['status'],'DONE')

    def test_busy_then_reject_new_revision_and_replay(self):
        self.host.active.add('worker7')
        key = self.q.submit(self.recipe, True)
        self.drain()
        self.assertEqual(self.q.get(key)['status'],'WAIT')
        self.assertFalse(self.host.sessions)
        self.host.active.clear()
        self.now += 31
        self.host.reject = True
        self.drain()
        self.assertEqual(self.q.get(key)['status'],'DONE')
        report = json.loads((self.q.out/(key+'.json')).read_text())['report']
        self.assertEqual(report['revision'],2)
        self.assertEqual(len({c['session'] for c in report['calls']}),9)
        self.assertEqual([c['role'] for c in report['calls']][-4:],list(workers.ROLES[2:]))
        with self.q.db:
            self.q.db.execute("DELETE FROM calls WHERE session='ses_9'")
        row = self.q.get(key)
        with self.assertRaises(ValueError):
            self.q.report(key,json.loads(row['plan']),json.loads(row['progress']))

    def test_recover_after_launch_without_second_assignment(self):
        self.host.interrupt = True
        key = self.q.submit(self.recipe, True)
        with self.assertRaises(KeyboardInterrupt):
            self.drain()
        self.host.interrupt = False
        self.q = self.open_queue()
        self.drain()
        self.assertEqual(self.q.get(key)['status'],'DONE')
        self.assertEqual(len(self.host.sessions),6)

    def test_timeout_does_not_free_worker_and_local_queue_advances(self):
        key = self.q.submit(self.recipe,True)
        with patch.object(workers,'launch',side_effect=subprocess.TimeoutExpired('opencode',120)), \
                patch.object(workers,'locate',side_effect=ValueError('pending assignment')):
            for _ in range(5):
                self.drain()
                self.now += 150
        self.assertEqual(self.q.get(key)['status'],'BLOCKED')
        self.assertEqual(self.q.db.execute('SELECT count(*) FROM calls WHERE receipt IS NULL').fetchone()[0],1)
        local = self.q.submit(self.recipe)
        self.drain()
        self.assertEqual(self.q.get(local)['status'],'CHECKED')

    def test_cancellation_after_crash_records_idle_without_new_call(self):
        key = self.q.submit(self.recipe,True)
        self.host.interrupt = True
        with self.assertRaises(KeyboardInterrupt):
            self.drain()
        self.q.cancel(key)
        self.drain()
        self.assertEqual(self.q.get(key)['status'],'CANCELLED')
        self.assertEqual(len(self.q.receipts(key)),1)
        self.assertEqual(len(self.host.sessions),1)
        self.assertFalse(list(self.q.out.iterdir()))


class HostTest(unittest.TestCase):
    def test_host_substitution_and_wrong_ack(self):
        body = {'reply_exact_keys':dict(ack='nonce', digest='d', note='a', limitations='b')}
        call = dict(role='analyst-A',nonce='nonce',prompt=digest(body),model=workers.ROUTES['analyst-A'])
        info = dict(id='ses_1',agent=workers.PROFILE,model={'providerID':'worker7','id':'gpt-6.3-astra'},
                    time={'busy':1,'idle':2},title='GAOS Auto nonce',outcome='succeeded')
        msg = dict(type='assistant', agent=workers.PROFILE, model=info['model'], finish='stop',
                   content=[dict(type='text',text=encode(body['reply_exact_keys']))])
        export = dict(info=info,messages=[dict(type='user',text=encode(body)),msg,dict(type='idle')])
        with patch.object(workers,'cli',side_effect=lambda *args:encode(export)):
            self.assertNotIn('error',workers.collect(call,'ses_1'))
            msg['model'] = dict(info['model'],providerID='worker9')
            self.assertIn('error',workers.collect(call,'ses_1'))
            msg['model'] = info['model']
            msg['content'][0]['text'] = encode(dict(body['reply_exact_keys'],ack='other'))
            self.assertIn('error',workers.collect(call,'ses_1'))
