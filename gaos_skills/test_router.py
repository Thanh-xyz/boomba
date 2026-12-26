from dataclasses import asdict, replace
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from gaos_offline.board import Board
from gaos_offline.contracts import Task, digest, encode
from .router import Router, fingerprint


class ResearchTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        (self.root / 'card').write_bytes(b'fixture')
        self.manifest = {'A': ('card', fingerprint(self.root / 'card'))}
        self.router = Router(self.root, self.manifest)
        self.task = Task('S1', 'storyboard-analysis', 'analyst-A', 'Verify time', (), ('A',),
                         'staging/sample.json', ('time',))
        self.params = dict(index=10, step_seconds=2, duration_seconds=240)

    def test_read_only_and_stale_brief(self):
        task = replace(self.task, access='READ')
        brief = self.router.plan(task, self.params)
        self.assertEqual(set(brief['skills']), {'gaos-visual', 'gaos-evidence'})
        receipt = self.router.run(task, self.params, digest(brief))
        self.assertEqual(receipt['result'], {'nominal_seconds': 20})
        self.assertEqual(receipt['status'], 'READ')
        with self.assertRaises(ValueError):
            self.router.run(task, dict(self.params, index=12), digest(brief))
        (self.root / 'card').write_bytes(b'changed')
        with self.assertRaises(ValueError):
            self.router.run(task, self.params, digest(brief))

    def test_external_tool_requires_separate_grant_and_valid_result(self):
        task = replace(self.task, kind='video-analysis')
        with patch('gaos_skills.router.which', return_value='/usr/bin/ffprobe'), \
                patch('gaos_skills.media.ffprobe_metadata', return_value={'available': True, 'ok': False}) as probe:
            for denied in (task, replace(task, access='EXECUTE')):
                with self.assertRaises(ValueError):
                    Router(self.root, self.manifest).plan(denied, {})
            probe.assert_not_called()
            router = Router(self.root, self.manifest, executables=['video-info'])
            with self.assertRaises(ValueError):
                router.plan(task, {'command': 'extra'})
            with self.assertRaises(ValueError):
                router.run(task, {}, digest(router.plan(task, {})))
            self.assertEqual(probe.call_count, 1)

    def test_conflicts_dates_duplicates_and_rights(self):
        task = replace(self.task, kind='evidence-validation')
        row = dict(id='O1', input='A', origin='Source1', published='2018-03-23T11:07:21-07:00',
                   locator='page 2', observation='visible', inference='UNKNOWN', limitations='still',
                   confidence='high', rights='UNKNOWN', conflicts=['O2'])
        rows = [row, dict(row, id='O2', origin='Repost', conflicts=['O1'], published='2018-03-23')]
        def check():
            params = {'rows': rows}
            return self.router.run(task, params, digest(self.router.plan(task, params)))['result']
        result = check()
        self.assertEqual(result['groups_with_origin'], 1)
        self.assertEqual(result['unresolved'], ['O1', 'O2'])
        first, last = result['records']
        self.assertEqual(first['publication']['vietnam_date'], '2018-03-24')
        self.assertEqual(first['rights'], 'UNKNOWN')
        self.assertIsNone(last['publication']['utc'])
        for change in ({'published': '2018-02-30'}, {'published': '2018-03-23T11:07:21'},
                       {'conflicts': ['missing']}, {'input': 'Other'}, {'rights': 'high'}):
            rows[0] = dict(row, **change)
            with self.subTest(change=change), self.assertRaises(ValueError):
                check()

    def test_attempt_bound_receipt_and_expiry(self):
        folder = self.root / 'research'
        folder.mkdir()
        board = Board(folder, create=True, clock=lambda: 100)
        self.addCleanup(board.close)
        task = self.task
        with board.transaction():
            board.db.execute("INSERT INTO project VALUES('research','{}','{}',0,0)")
            board.db.execute("INSERT INTO tasks(id,spec,state,epoch) VALUES('S1',?,'IN_PROGRESS',1)", (encode(asdict(task)),))
            board.db.execute("INSERT INTO attempts VALUES('S1-a1','S1',1,1,'analyst-A','RUNNING',120,?)",
                             (encode(board._pins(task)),))
        plan = self.router.plan(task, self.params)
        self.router.for_attempt(board, 'S1-a1', self.params, digest(plan))
        self.assertEqual(board.task('S1')['state'], 'IN_PROGRESS')
        board.clock = lambda: 125
        with self.assertRaises(ValueError):
            self.router.for_attempt(board, 'S1-a1', self.params, digest(plan))
        self.assertEqual(board.one("SELECT count(*) FROM events WHERE kind='TOOL_RECEIPT'")[0], 1)
