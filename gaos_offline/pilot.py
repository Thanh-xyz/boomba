"""The scripted A adapter: no provider calls, no writes by simulated workers."""
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
from threading import Barrier

from .contracts import Task, digest, intake, plan, require


APPROVAL = {'id': 'D-OFFLINE-A', 'context': 'O03–O10', 'alternatives': ['A', 'defer'], 'choice': 'A',
            'rationale': 'Kiểm tra lõi bằng dữ liệu mẫu trước khi tích hợp host',
            'consequences': 'Chỉ chạy offline, chưa mở B, GIT hoặc R', 'author': 'owner',
            'date': '2026-12-25', 'scope': 'offline-A', 'revision': 1, 'source': 'Phê duyệt A'}


def fixture():
    return json.loads(Path(__file__).with_name('fixtures').joinpath('request.json').read_text(encoding='utf-8'))


def handoff(t, result):
    d = digest(result)
    return {'summary': t.objective, 'files': [t.output], 'digest': d, 'inputs': list(t.inputs),
            'dependencies': list(t.deps), 'risks': ['Ngày đăng không phải ngày chụp'], 'decisions': [],
            'known_issues': ['Thiếu ngày chụp'] if result.get('date') == 'UNKNOWN' else [],
            'next_steps': ['Kiểm tra trường ngày và nguồn độc lập'], 'resume_from': t.output,
            'verification': {k: {'result': 'pass', 'ref': d, 'method': f'Inspect {k} in proposed artifact'}
                             for k in t.acceptance if result.get(k)}}


def observe(card, barrier):
    # Forces both independent jobs to have started before either one returns.
    barrier.wait(timeout=5)
    return {'citation': card['id'], 'source': card['source'], 'published': card['published'],
            'date': card['captured'] or 'UNKNOWN'}


def summarize(observations):
    dates = {item['date'] for item in observations}
    return {'sources': sorted({item['source'] for item in observations}),
            'citations': sorted(item['citation'] for item in observations),
            'date': next(iter(dates)) if len(dates) == 1 else 'UNKNOWN'}


def reviewer(task, artifact, cards):
    """The fixture reviewer has no board handle. QA additionally checks the full output."""
    if task.kind != 'intake' and artifact['date'] != 'UNKNOWN':
        if any(c['captured'] != artifact['date'] for c in cards if c['id'] in task.inputs):
            return 'REJECT', 'AC date: ngày đăng không chứng minh ngày chụp; cần UNKNOWN.'
    if task.kind == 'summary' and len(set(artifact['sources'])) != len(artifact['sources']):
        return 'REJECT', 'AC sources: nguồn bị đếm trùng.'
    return 'PASS', 'Nguồn và nhãn ngày phù hợp với thẻ tham chiếu.'


def take(board, aid):
    a = board.attempt(aid)
    offer = next(m for m in board.inbox(a['owner']) if m['attempt_id'] == aid and m['type'] == 'TASK_ASSIGNMENT')
    board.ack(a['owner'], offer['message_id'])
    board.accept(aid, a['owner'], offer['revision'])
    return Task.load(board.task(a['task'])['spec'])


def complete(board, aid, result):
    a = board.attempt(aid)
    t = Task.load(board.task(a['task'])['spec'])
    mid = board.submit(aid, a['owner'], result, handoff(t, result))
    # Resume from the durable envelope, never from the producer's local result.
    msg = board.message(mid)
    board.ack('reviewer', mid)
    received = board.receive_handoff(mid, 'reviewer', msg['payload']['digest'])
    verdict, details = reviewer(t, received, board.request()['cards'])
    board.review(aid, 'reviewer', digest(received), verdict, details)
    if verdict == 'PASS':
        for stage in ('qa', 'integration'):
            check = board.verify(aid, stage)
            require(check['ok'], check['reason'])
    return verdict


def run(board):
    request = fixture()
    tasks = plan(request)
    board.start(request, APPROVAL, tasks)
    first, = board.dispatch()
    take(board, first)
    complete(board, first, {'manifest': intake(request)['input_manifest']})

    left, right = board.dispatch()
    workers = [take(board, aid) for aid in (left, right)]
    require(not board.dispatch(), 'summary assigned prematurely')
    barrier = Barrier(2)
    with ThreadPoolExecutor(max_workers=2) as pool:
        jobs = [pool.submit(observe, c, barrier) for c in request['cards']]
        observations = [j.result() for j in jobs]
    a, b = (t.owner for t in workers)
    finding = {'source': observations[0]['source'], 'observation': 'Nguồn thẻ đầu', 'locator': observations[0]['citation']}
    mid = board.send(left, a, b, 'FINDING', finding, 'source-first')
    incoming = next(m for m in board.inbox(b) if m['message_id'] == mid)
    board.ack(b, mid)
    duplicate = incoming['payload']['source'] == observations[1]['source']
    reply = {'source': observations[1]['source'], 'observation': 'Dẫn lại' if duplicate else 'Nguồn khác',
             'locator': observations[1]['citation']}
    board.send(right, b, a, 'FINDING', reply, 'source-second', reply=mid)
    for aid, result in zip((left, right), observations):
        complete(board, aid, result)

    for revision in (1, 2):
        aid, = board.dispatch()
        take(board, aid)
        pins = json.loads(board.attempt(aid)['pins'])['deps']
        inputs = [board.artifact(p['attempt']) for p in pins.values()]
        merged = summarize(inputs)
        if revision == 1:
            merged['date'] = inputs[0]['published']  # intentional fault for review
        else:
            feedback = next(m for m in board.inbox('writer') if m['type'] == 'REVIEW_FEEDBACK')
            require(feedback['payload']['verdict'] == 'REJECT' and 'AC date' in feedback['payload']['details'], 'no rework evidence')
        status = complete(board, aid, merged)
        require(status == ('REJECT' if revision == 1 else 'PASS'), 'unexpected review')

    # Transport ACKs, distinct from the business acknowledgements above.
    for actor in ('coordinator', 'reviewer', *(t.owner for t in tasks)):
        for m in board.inbox(actor):
            board.ack(actor, m['message_id'])
