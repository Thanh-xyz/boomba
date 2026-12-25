"""Read a consistent board snapshot, reconcile evidence and publish immutable exports."""
from collections import Counter
import json
from uuid import uuid4

from .contracts import Refused, Task, check_handoff, digest, encode, require, validate_plan
from .store import safe_folder, utc


def rate(n, total):
    return {'count': n, 'total': total, 'rate': n / total if total else None}


def snapshot(board):
    with board.transaction(read=True):
        project = dict(board.one('SELECT * FROM project'))
        request = json.loads(project['request'])
        events = [dict(e, data=json.loads(e['data'])) for e in board.db.execute('SELECT * FROM events ORDER BY seq')]
        tasks = {r['id']: dict(r, spec=json.loads(r['spec'])) for r in board.db.execute('SELECT * FROM tasks ORDER BY id')}
        attempts = [dict(a, pins=json.loads(a['pins'])) for a in board.db.execute('SELECT * FROM attempts ORDER BY rowid')]
        checks = [dict(c, details=json.loads(c['details'])) for c in board.db.execute('SELECT * FROM checks ORDER BY rowid')]
        outbox = [dict(m, envelope=json.loads(m['envelope'])) for m in board.db.execute('SELECT * FROM outbox ORDER BY seq')]
        artifacts = {r['attempt']: dict(r, content=json.loads(r['content']), handoff=json.loads(r['handoff']))
                     for r in board.db.execute('SELECT * FROM artifacts')}
        errors = []
        initial = next(e['data'] for e in events if e['kind'] == 'REQUEST')
        if sorted(initial['cohort']) != sorted(tasks) or initial['digest'] != digest(request):
            errors.append('cohort/request mismatch')
        sent = {e['data']['message_id'] for e in events if 'message_id' in e['data'] and e['kind'] != 'DELIVERED'}
        if sent != {m['id'] for m in outbox}:
            errors.append('outbox/event mismatch')
        delivered = set()
        for event in events:
            if event['kind'] == 'DELIVERED':
                delivered.add(event['data']['message_id'])
            elif event['kind'] == 'DELIVERY_CORRECTION':
                revoked = set(event['data']['unconfirmed_ids'])
                if event['actor'] != 'coordinator' or not revoked <= delivered:
                    errors.append('invalid delivery correction')
                delivered.difference_update(revoked)
        if delivered != {m['id'] for m in outbox if m['acked']}:
            errors.append('delivery receipt mismatch')
        if {a['id'] for a in attempts if a['status'] == 'RETURNED'} != set(artifacts):
            errors.append('result/attempt mismatch')
        for aid, record in artifacts.items():
            if digest(record['content']) != record['digest']:
                errors.append(f'{aid}: content changed')
        for key, t in tasks.items():
            base_spec = next((e['data']['spec'] for e in events if e['task'] == key and e['kind'] == 'BACKLOG'), None)
            if base_spec != digest(t['spec']):
                errors.append(f'{key}: contract changed')
            trail = [e for e in events if e['task'] == key and 'previous' in e['data']]
            if not trail or trail[-1]['kind'] != t['state']:
                errors.append(f'{key}: event mismatch')
            if t['state'] != 'DONE':
                continue
            aid = f"{key}-a{t['epoch']}"
            try:
                a = board._current(aid, 'RETURNED')
                spec = Task.load(encode(t['spec']))
                require(json.loads(a['pins']) == board._pins(spec), 'dependency mismatch')
                record = artifacts[aid]
                check_handoff(record['handoff'], spec, record['content'])
                require(any(m['envelope']['attempt_id'] == aid and m['envelope']['type'] == 'HANDOFF'
                            and m['envelope']['from'] == 'reviewer' and m['envelope']['payload'].get('ack') is True
                            and m['envelope']['payload']['digest'] == record['digest'] for m in outbox), 'missing handoff ACK')
                stages = {c['stage'] for c in checks if c['attempt'] == aid and c['passed'] and c['digest'] == record['digest']}
                require(stages == {'review', 'qa', 'integration'}, 'gate receipts missing')
                require(trail[-1]['attempt'] == aid and trail[-1]['data']['reason'] == record['digest'], 'wrong receipt')
            except (KeyError, Refused) as exc:
                errors.append(f'{key}: {exc}')

    seq = events[-1]['seq']
    counts = Counter(t['state'] for t in tasks.values())
    reviews = [c['details']['verdict'] for c in checks if c['stage'] == 'review']
    integrations = [c for c in checks if c['stage'] == 'integration']
    rework = {e['task'] for e in events if e['kind'] == 'NEEDS_REVISION'}
    submitted = {e['task'] for e in events if e['kind'] == 'IMPLEMENTED'}
    brief_bytes = {m['envelope']['attempt_id']: len(encode(m['envelope']['payload']).encode()) for m in outbox
                   if m['envelope']['type'] == 'TASK_ASSIGNMENT'}
    done = counts['DONE'] == len(initial['cohort']) and not errors
    finish = max((e['at'] for e in events if e['kind'] == 'DONE'), default=None) if done else None
    durations = {}
    for key in tasks:
        transitions = [e for e in events if e['task'] == key and 'previous' in e['data']]
        elapsed = Counter()
        for start, end in zip(transitions, transitions[1:]):
            elapsed[start['kind']] += end['at'] - start['at']
        durations[key] = {state: round(seconds, 6) for state, seconds in elapsed.items()}
    metrics = {'completion': rate(counts['DONE'], len(initial['cohort'])) if not errors else None,
               'review_rejection': rate(reviews.count('REJECT'), len(reviews)), 'warnings': reviews.count('WARN'),
               'rework': rate(len(rework), len(submitted)),
               'integration_failure': rate(sum(not c['passed'] for c in integrations), len(integrations)),
               'context': {'tokens': None, 'cost': None, 'telemetry': rate(0, len(attempts)), 'brief_bytes': brief_bytes},
               'time_seconds': round(finish - project['started'], 6) if finish is not None else None,
               'task_seconds_by_state': durations}
    project_view = {'run': board.run, 'snapshot_seq': seq, 'mode': board.mode, 'started': utc(project['started']),
                    'decision': json.loads(project['decision']), 'stopped': bool(project['stopped']),
                    'status': 'RECONCILE_REQUIRED' if errors else ('DONE' if done else 'INCOMPLETE'),
                    'errors': errors, 'counts': dict(counts), 'metrics': metrics,
                    'unacked': sum(not m['acked'] for m in outbox)}
    return {'project-state': project_view, 'task-board': tasks, 'agent-status': attempts,
            'dependency-graph': {k: t['spec']['deps'] for k, t in tasks.items()}, 'events': events,
            'messages': outbox, 'artifacts': artifacts, 'checks': checks, 'request': request}


def dashboard(view):
    p = view['project-state']
    lines = [f"{p['run']} | {p['status']} | seq {p['snapshot_seq']} | {p['mode']}", 'TASK       OWNER          REV  ATTEMPTS  STATUS / BLOCKER']
    for t in view['task-board'].values():
        reason = t['reason'] if t['state'] != 'DONE' else ''
        lines.append(f"{t['id']:<11}{t['spec']['owner']:<15}{t['revision']:<5}{t['epoch']:<10}{t['state']} {reason or ''}".rstrip())
    lines.extend(p['errors'])
    return '\n'.join(lines)


def export(board, view):
    """No worker-controlled output paths. Publish only after all files are written."""
    p = view['project-state']
    require(not p['errors'], 'reconciliation required')
    validate_plan([Task.load(encode(t['spec'])) for t in view['task-board'].values()], view['request'],
                  mode=board.mode, routes=board.routes)
    directory = safe_folder(board.folder, 'snapshot-' + str(p['snapshot_seq']) + '-' + uuid4().hex[:8])
    manifest = {}
    for name, data in view.items():
        value = {'snapshot_seq': p['snapshot_seq'], 'data': data}
        filename = name + '.json'
        with (directory / filename).open('x', encoding='utf-8') as f:
            f.write(encode(value))
        manifest[filename] = digest(value)
    for task in view['task-board'].values():
        if task['state'] != 'DONE':
            continue
        record = view['artifacts'][f"{task['id']}-a{task['epoch']}"]
        spec = Task.load(encode(task['spec']))
        destination = directory
        for part in spec.output.split('/')[:-1]:
            destination = safe_folder(destination, part)
        with (directory / spec.output).open('x', encoding='utf-8') as f:
            f.write(encode(record['content']))
        manifest[spec.output] = record['digest']
    with (directory / 'manifest.json').open('x', encoding='utf-8') as f:
        f.write(encode(manifest))
    return directory
