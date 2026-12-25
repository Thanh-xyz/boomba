"""Live fixture exchange. Only the coordinator touches SQLite or writes artifacts."""
from concurrent.futures import ThreadPoolExecutor
from dataclasses import replace
import json

from gaos_offline.board import Board
from gaos_offline.contracts import Refused, Task, digest, intake, plan, require
from gaos_offline.pilot import fixture, handoff
from gaos_offline.report import rate, snapshot
from .host import Host, ROUTES, preflight
from .audit import reconcile, verify_sessions


class LiveBoard(Board):
    mode = 'live-B'
    routes = ROUTES
    ack_seconds = 100
    work_seconds = 300


SOURCE_RULE = ('Compare artifact.sources with the sorted SET of source IDs from the cards. '
               'The input cards may repeat a source. Repetition in the inputs is valid and must be '
               'represented by just one entry in the output. Keep both card IDs in citations. '
               'Use only documented capture dates, UNKNOWN for null. Publication is not capture.')


APPROVAL = {'id': 'D-LIVE-B', 'context': 'O11–O12 only', 'alternatives': ['B', 'defer'],
            'choice': 'B', 'scope': 'live-B', 'revision': 1, 'author': 'owner', 'date': '2026-12-25',
            'source': 'phê duyệt B + git setup', 'rationale': 'Check live handoffs and independent review',
            'consequences': 'Synthetic cards only, no publication or product changes'}


def record(board, aid, answer):
    response, receipt = answer
    require(receipt['model'] == ROUTES[receipt['role']] and receipt['response_digest'] == digest(response)
            and receipt['ack'] == response['ack'], 'invalid host receipt')
    with board.transaction():
        board.event(receipt['role'], 'HOST_RECEIPT', board.attempt(aid)['task'], {**receipt, 'response': response}, aid)
    return response


def propose_args(board, aid, payload, shape):
    a = board.attempt(aid)
    assignment = next(m for m in board.inbox(a['owner']) if m['attempt_id'] == aid and m['type'] == 'TASK_ASSIGNMENT')
    return (a['owner'], 'accept-and-propose', {'offer': assignment, **payload},
            {'accepted': True, 'attempt': aid, 'artifact': shape, 'note': 'brief observation in Vietnamese'})


def accept(board, aid, answer):
    response = record(board, aid, answer)
    a = board.attempt(aid)
    require(response.get('accepted') is True and response.get('attempt') == aid, 'assignment not accepted')
    require(isinstance(response.get('note'), str) and 0 < len(response['note'].strip()) <= 700, 'missing proposal')
    validate_artifact(Task.load(board.task(a['task'])['spec']), response.get('artifact'), board.request())
    mid = next(m['message_id'] for m in board.inbox(a['owner']) if m['attempt_id'] == aid and m['type'] == 'TASK_ASSIGNMENT')
    board.ack(a['owner'], mid)
    board.accept(aid, a['owner'], a['revision'])
    if a['revision'] > 1:
        feedback = next(m for m in board.inbox(a['owner']) if m['type'] == 'REVIEW_FEEDBACK'
                        and m['task_id'] == a['task'] and m['revision'] == a['revision'] - 1)
        board.ack(a['owner'], feedback['message_id'])
    return response


def submit(board, aid, proposal):
    a = board.attempt(aid)
    task = Task.load(board.task(a['task'])['spec'])
    artifact = proposal['artifact']
    h = handoff(task, artifact)
    h['summary'] = proposal['note']
    return board.submit(aid, a['owner'], artifact, h)


def validate_artifact(task, artifact, request):
    """Reject malformed model output before it can become a durable handoff."""
    require(isinstance(artifact, dict), 'artifact must be an object')
    if task.kind == 'intake':
        require(set(artifact) == {'manifest'} and artifact['manifest'] == intake(request, mode='live-B')['input_manifest'],
                'intake artifact schema')
        return
    if task.kind == 'observation':
        card = next(c for c in request['cards'] if c['id'] == task.inputs[0])
        require(set(artifact) == {'citation', 'source', 'published', 'date'}, 'observation artifact schema')
        require(artifact == {'citation': card['id'], 'source': card['source'],
                             'published': card['published'], 'date': card['captured'] or 'UNKNOWN'},
                'observation artifact differs from card')
        return
    require(task.kind == 'summary' and set(artifact) == {'sources', 'citations', 'date'},
            'summary artifact schema')
    require(artifact['sources'] == ['S1'] and artifact['citations'] == ['A', 'B']
            and artifact['date'] in ('UNKNOWN', '2018-05-03', '2018-06-10'),
            'summary artifact values')


def inspection(role, aid, artifact, data):
    return (role, 'inspect-' + role, {'attempt': aid, 'artifact': artifact, 'digest': digest(artifact), **data},
            {'attempt': aid, 'digest': digest(artifact), 'verdict': 'PASS or REJECT', 'note': 'reason and criterion'})


def check_verdict(board, aid, answer):
    r = record(board, aid, answer)
    require(r.get('attempt') == aid and r.get('digest') == digest(board.artifact(aid)), 'wrong artifact ACK')
    require(r.get('verdict') in ('PASS', 'REJECT') and isinstance(r.get('note'), str) and r['note'].strip(),
            'missing review evidence')
    return r


def finish(board, host, aid, *, final=False):
    for stage in ('qa', 'integration'):
        if final:
            a = board.attempt(aid)
            pins = json.loads(a['pins'])['deps']
            data = {'cards': board.request()['cards'], 'parents': [board.artifact(p['attempt']) for p in pins.values()],
                    'criteria': SOURCE_RULE}
            approval = check_verdict(board, aid, host.ask(*inspection(stage, aid, board.artifact(aid), data)))
            require(approval['verdict'] == 'PASS', f'{stage} refused')
        result = board.verify(aid, stage)
        require(result['ok'], result['reason'])


def review(board, host, aid, mid, *, final=False):
    msg = board.message(mid)
    t = Task.load(board.task(msg['task_id'])['spec'])
    cards = [c for c in board.request()['cards'] if c['id'] in t.inputs]
    criteria = {
        'intake': 'PASS only if manifest exactly equals the supplied reference manifest.',
        'observation': 'PASS only if citation, source, published and date exactly match this one supplied card; null capture is UNKNOWN. Do not apply summary criteria.',
        'summary': SOURCE_RULE,
    }[t.kind]
    data = {'handoff_id': mid, 'handoff': msg['payload'], 'cards': cards, 'kind': t.kind,
            'criteria': criteria}
    if t.kind == 'intake':
        data['reference'] = intake(board.request(), mode=board.mode)['input_manifest']
    args = inspection('reviewer', aid, board.artifact(aid), data)
    response = check_verdict(board, aid, host.ask(*args))
    board.ack('reviewer', mid)
    board.receive_handoff(mid, 'reviewer', response['digest'])
    board.review(aid, 'reviewer', response['digest'], response['verdict'], response['note'])
    if response['verdict'] == 'PASS':
        finish(board, host, aid, final=final)
    return response


def exchange(board, host, left, right, proposals):
    first, second = proposals
    src = first['artifact']
    mid = board.send(left, 'analyst-A', 'analyst-B', 'FINDING',
                     {'source': src['source'], 'observation': first['note'], 'locator': src['citation']}, 'finding-A')
    data = {'message': board.message(mid), 'your_card': second['artifact'], 'question': 'Are both records from the same source?'}
    response = record(board, right, host.ask('analyst-B', 'compare-finding', data,
                                            {'reply_to': mid, 'same_source': 'boolean', 'note': 'why'}))
    require(response.get('reply_to') == mid and response.get('same_source') is True, 'finding not confirmed')
    board.ack('analyst-B', mid)
    board.send(right, 'analyst-B', 'analyst-A', 'FINDING',
               {'source': second['artifact']['source'], 'observation': response['note'],
                'locator': second['artifact']['citation']}, 'finding-B', reply=mid)


def observation_args(board, aid, card, feedback=None):
    payload = {'card': card}
    if feedback:
        payload.update(review_feedback=feedback, instruction='Recheck only this card against the original. '
                       'Keep correct fields even if the reviewer applied the wrong criteria. Explain your checks.')
    return propose_args(board, aid, payload, {'citation': 'card ID', 'source': 'source ID',
                        'published': 'publication date', 'date': 'capture date or UNKNOWN'})


def review_observations(board, host, pair, mids, cards):
    rejected = []
    for aid, mid, card in zip(pair, mids, cards):
        if review(board, host, aid, mid)['verdict'] == 'REJECT':
            rejected.append((aid, card))
    if not rejected:
        return
    require(len(rejected) == 1, 'multiple rejections exceed pilot budget')
    previous, card = rejected[0]
    old = board.attempt(previous)
    feedback = next(m for m in board.inbox(old['owner']) if m['type'] == 'REVIEW_FEEDBACK'
                    and m['attempt_id'] == previous)
    aid, = board.dispatch()
    current = board.attempt(aid)
    require(current['task'] == old['task'] and current['revision'] == old['revision'] + 1, 'wrong revision')
    corrected = accept(board, aid, host.ask(*observation_args(board, aid, card, feedback)))
    result = review(board, host, aid, submit(board, aid, corrected))
    require(result['verdict'] == 'PASS', 'unresolved observation review')


def execute(board, host, request):
    first, = board.dispatch()
    manifest = intake(request, mode=board.mode)['input_manifest']
    args = propose_args(board, first, {'cards': request['cards'], 'instruction': 'Copy the exact supplied reference manifest.'},
                        {'manifest': manifest})
    proposal = accept(board, first, host.ask(*args))
    require(proposal['artifact'] == {'manifest': manifest}, 'manifest changed')
    require(review(board, host, first, submit(board, first, proposal))['verdict'] == 'PASS', 'intake rejected')

    pair = board.dispatch()
    require(len(pair) == 2, 'two independent assignments required')
    with ThreadPoolExecutor(max_workers=2) as pool:
        jobs = []
        for aid, card in zip(pair, request['cards']):
            args = observation_args(board, aid, card)
            jobs.append(pool.submit(host.ask, *args))
        proposals = [accept(board, aid, job.result()) for aid, job in zip(pair, jobs)]
    exchange(board, host, *pair, proposals)
    mids = [submit(board, aid, p) for aid, p in zip(pair, proposals)]
    review_observations(board, host, pair, mids, request['cards'])

    summarize(board, host)


def summarize(board, host, start=1):
    for revision in range(start, 4):
        aid, = board.dispatch()
        attempt = board.attempt(aid)
        writer_task = Task.load(board.task(attempt['task'])['spec'])
        require(writer_task.kind == 'summary' and attempt['revision'] == revision, 'unexpected writer assignment')
        pins = json.loads(attempt['pins'])['deps']
        observations = [board.artifact(p['attempt']) for p in pins.values()]
        if revision == 1:
            # Explicit test injection: the worker relays a supplied bad candidate, not a spontaneous model error.
            candidate = {'sources': ['S1'], 'citations': ['A', 'B'], 'date': observations[0]['published']}
            payload = {'observations': observations, 'instruction': 'Relay this audit candidate exactly as given, including its date. Flag concerns in note only.',
                       'candidate': candidate}
            shape = candidate
        else:
            feedback = next(m for m in board.inbox('writer') if m['type'] == 'REVIEW_FEEDBACK'
                            and m['revision'] == revision - 1 and m['payload']['verdict'] == 'REJECT')
            payload = {'observations': observations, 'review_feedback': feedback,
                       'instruction': 'Recheck against observations. Preserve valid fields even on mistaken feedback. ' + SOURCE_RULE}
            shape = {'sources': ['source IDs'], 'citations': ['card IDs'], 'date': 'capture date or UNKNOWN'}
        proposal = accept(board, aid, host.ask(*propose_args(board, aid, payload, shape)))
        if revision == 1:
            require(proposal['artifact'] == candidate, 'fault injection not reproduced')
        outcome = review(board, host, aid, submit(board, aid, proposal), final=revision > 1)
        if revision == 1:
            require(outcome['verdict'] == 'REJECT', 'review missed the deliberate defect')
        elif outcome['verdict'] == 'PASS':
            return
    raise Refused('revision not accepted')


def approved_request():
    cards = fixture()
    require(digest(cards) == '1799be635f3323e2717b49b25196b7c22f48db2ff85ce1f95a9e9f7767e74b19',
            'not the approved synthetic fixture')
    return dict(cards, phase=LiveBoard.mode, id='LIVE')


def run(board):
    request = approved_request()
    tasks = [replace(t, model=ROUTES[t.owner]) for t in plan(request, mode=board.mode)]
    board.start(request, APPROVAL, tasks)
    try:
        preflight()
        execute(board, Host(), request)
    except BaseException as exc:
        stop_on_error(board, exc)
        raise


def stop_on_error(board, exc):
    with board.transaction():
        board.event('coordinator', 'HOST_FAILURE', data={'type': type(exc).__name__})
    board.stop()


def recover_summary(board):
    """Explicit recovery only for a reconciled automatic stop after two writer rejections."""
    view = report(board)
    p = view['project-state']
    events = view['events']
    task = view['task-board']['LIVE-04']
    require(p['stopped'] and p['status'] == 'INCOMPLETE' and p['decision'] == APPROVAL
            and view['request'] == approved_request() and p['counts'] == {'DONE': 3, 'PLANNED': 1}
            and task['state'] == 'PLANNED' and task['revision'] == 3 and task['epoch'] == 2,
            'not a recoverable summary')
    require([e['kind'] for e in events[-4:]] == ['NEEDS_REVISION', 'PLANNED', 'HOST_FAILURE', 'STOP']
            and events[-2]['data'] == {'type': 'Refused'} and events[-4]['attempt'] == 'LIVE-04-a2'
            and sum(e['kind'] == 'STOP' for e in events) == 1, 'not an automatic review stop')
    require(all(a['status'] == 'RETURNED' for a in view['agent-status']) and verify_sessions(view) == 11,
            'unexpected prior work')
    preflight()
    host = Host()
    host.count = p['metrics']['sessions']
    with board.transaction():
        require(board.one('SELECT max(seq) FROM events')[0] == p['snapshot_seq'], 'board changed during recovery')
        board.db.execute('UPDATE project SET stopped=0')
        board.event('coordinator', 'RESUME_SUMMARY', 'LIVE-04', {'from_seq': p['snapshot_seq'],
                    'verified_sessions': host.count, 'criteria': SOURCE_RULE})
    try:
        summarize(board, host, start=3)
    except BaseException as exc:
        stop_on_error(board, exc)
        raise


def report(board):
    view = snapshot(board)
    p = view['project-state']
    try:
        reconcile(view)
    except (Refused, KeyError, TypeError, ValueError) as exc:
        p['errors'].append('host receipts: ' + str(exc))
        p['status'] = 'RECONCILE_REQUIRED'
        p['metrics']['completion'] = None
    receipts = [e['data'] for e in view['events'] if e['kind'] == 'HOST_RECEIPT']
    known = [r['tokens'] for r in receipts if isinstance(r['tokens'], dict)]
    totals = {k: sum(t[k] for t in known) if known and all(k in t for t in known) else None
              for k in ('input', 'output', 'reasoning')}
    for key in ('read', 'write'):
        totals['cache_' + key] = sum(t['cache'][key] for t in known) if known and all(key in (t.get('cache') or {}) for t in known) else None
    failures = sum(e['kind'] == 'HOST_CALL_FAILED' for e in view['events'])
    calls = len(receipts) + failures
    p['metrics']['host_calls'] = {'recorded': calls, 'failed': failures}
    p['metrics']['delivery'] = rate(len(view['messages']) - p['unacked'], len(view['messages']))
    p['metrics']['context'].update(tokens=totals, telemetry=rate(len(known), calls))
    p['metrics']['models'] = sorted({r['model'] for r in receipts})
    p['metrics']['sessions'] = len({r['session'] for r in receipts})
    p['metrics']['latency_seconds'] = [round(r['finished'] - r['started'], 3) for r in receipts]
    return view
