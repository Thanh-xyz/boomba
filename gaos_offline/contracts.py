"""Pure planning, contract validation and resource scheduling for the offline run."""
from dataclasses import asdict, dataclass
from datetime import date
from graphlib import CycleError, TopologicalSorter
import hashlib
import json
from pathlib import PurePosixPath
import re


class Refused(ValueError):
    """A contract or gate refused the operation. No state transition is committed."""


def require(condition, reason):
    if not condition:
        raise Refused(reason)


def encode(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':'), allow_nan=False)


def digest(value):
    return hashlib.sha256(encode(value).encode()).hexdigest()


def identifier(value):
    require(isinstance(value, str) and re.fullmatch(r'[A-Za-z][A-Za-z0-9_-]{0,63}', value), 'invalid ID')
    return value


def intake(request, *, mode='offline-A'):
    require(isinstance(request, dict) and request.get('phase') == mode, 'decision required: phase')
    identifier(request.get('id'))
    objective = request.get('objective')
    require(isinstance(objective, str) and objective.strip() and len(objective) <= 700, 'invalid objective')
    cards = request.get('cards')
    require(isinstance(cards, list) and len(cards) == 2, 'expected two fixture cards')
    for card in cards:
        require(isinstance(card, dict) and set(card) == {'id', 'source', 'published', 'captured'}, 'card schema')
        identifier(card['id'])
        identifier(card['source'])
        for key in ('published', 'captured'):
            if key == 'captured' and card[key] is None:
                continue
            try:
                date.fromisoformat(card[key])
            except (TypeError, ValueError) as exc:
                raise Refused('invalid date') from exc
    require(cards[0]['id'] != cards[1]['id'], 'duplicate card')
    return {'request_id': request['id'], 'objective': objective,
            'input_manifest': {c['id']: digest(c) for c in cards}, 'access': 'PROPOSE'}


ROLES = {'intake': 'chief', 'observation': 'analyst', 'summary': 'writer'}
AC = {'intake': ('manifest',), 'observation': ('source', 'date'), 'summary': ('sources', 'citations', 'date')}
SLOTS = 2


@dataclass(frozen=True)
class Task:
    id: str
    kind: str
    owner: str
    objective: str
    deps: tuple
    inputs: tuple
    output: str
    acceptance: tuple
    resources: tuple = ()
    priority: int = 10
    deadline: float | None = None
    access: str = 'PROPOSE'
    model: str = 'fixture-only'

    @classmethod
    def load(cls, text):
        obj = json.loads(text)
        for key in ('deps', 'inputs', 'acceptance', 'resources'):
            obj[key] = tuple(obj[key])
        return cls(**obj)


def plan(request, *, mode='offline-A'):
    brief = intake(request, mode=mode)
    first, left, right, last = [f"{brief['request_id']}-{i:02}" for i in range(1, 5)]
    inputs = tuple(brief['input_manifest'])
    tasks = [Task(first, 'intake', 'chief', 'Kiểm kê hai thẻ', (), inputs,
                  'staging/brief.json', AC['intake'])]
    for key, card in zip((left, right), inputs):
        tasks.append(Task(key, 'observation', f'analyst-{card}', f'Đối chiếu thẻ {card}',
                          (first,), (card,), f'staging/card-{card}.json', AC['observation']))
    tasks.append(Task(last, 'summary', 'writer', brief['objective'], (left, right), inputs,
                      'staging/summary.json', AC['summary'], ('contract:evidence-v1',)))
    return tasks


def overlaps(a, b):
    x, y = PurePosixPath(a), PurePosixPath(b)
    return x == y or x in y.parents or y in x.parents


def validate_plan(tasks, request, *, mode='offline-A', routes=None):
    allowed = intake(request, mode=mode)['input_manifest']
    ids = {identifier(t.id) for t in tasks}
    require(tasks and len(ids) == len(tasks), 'duplicate or empty task IDs')
    outputs = []
    for t in tasks:
        require(t.kind in ROLES and t.objective.strip(), 'unknown role or empty objective')
        expected = f'analyst-{t.inputs[0]}' if t.kind == 'observation' and t.inputs else ROLES[t.kind]
        target = 'fixture-only' if mode == 'offline-A' else (routes or {}).get(expected)
        require(t.owner == expected and t.access == 'PROPOSE' and target and t.model == target, 'role or access denied')
        require(t.inputs and set(t.inputs) <= set(allowed), 'unknown input')
        require(len(t.inputs) == (1 if t.kind == 'observation' else 2) and len(set(t.inputs)) == len(t.inputs), 'input count')
        require(t.acceptance == AC[t.kind], 'missing acceptance or check')
        require(set(t.deps) <= ids and len(set(t.deps)) == len(t.deps), 'invalid dependencies')
        require(re.fullmatch(r'staging/(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_-]+\.json', t.output), 'scope denied')
        require(not any(overlaps(t.output, p) for p in outputs), 'overlapping output')
        outputs.append(t.output)
        require(all(re.fullmatch(r'contract:[A-Za-z0-9_-]+', r) for r in t.resources), 'invalid contract lock')
        require(isinstance(t.priority, int) and (t.deadline is None or isinstance(t.deadline, (int, float))), 'priority/deadline')
        require(len(encode(asdict(t))) < 2500, 'brief budget')
    try:
        return tuple(TopologicalSorter({t.id: t.deps for t in tasks}).static_order())
    except CycleError as exc:
        raise Refused('dependency cycle') from exc


def select(tasks, states, now, deferred):
    """Reserve a slot across work, review and QA, not one slot per role."""
    busy = [t for t in tasks if states[t.id] in {'ASSIGNED', 'IN_PROGRESS', 'IMPLEMENTED', 'REVIEW', 'TESTING', 'INTEGRATION'}]
    chosen = []
    def order(t):
        return (-sum(t.id in u.deps for u in tasks), t.priority,
                t.deadline if t.deadline is not None else float('inf'), t.id)
    for t in sorted(tasks, key=order):
        if len(busy) >= SLOTS:
            break
        if states[t.id] != 'READY' or deferred.get(t.id, 0) > now:
            continue
        if not all(states[d] == 'DONE' for d in t.deps):
            continue
        if any(t.owner == u.owner or set(t.resources).intersection(u.resources)
               or overlaps(t.output, u.output) for u in busy):
            continue
        busy.append(t)
        chosen.append(t)
    return chosen


def check_decision(d, *, mode='offline-A'):
    fields = ('id', 'context', 'alternatives', 'choice', 'rationale', 'consequences', 'author', 'date', 'scope', 'revision')
    require(all(d.get(k) for k in fields) and d['choice'] in d['alternatives'], 'decision incomplete')
    require(d['author'] == 'owner' and d['scope'] == mode and d['revision'] == 1
            and d['choice'] == {'offline-A': 'A', 'live-B': 'B'}.get(mode), 'approval denied')


def check_handoff(h, task, artifact):
    require(isinstance(artifact, dict), 'invalid artifact')
    require(isinstance(h, dict) and isinstance(h.get('summary'), str) and 0 < len(h['summary'].strip()) <= 700,
            'invalid summary')
    require(h.get('files') == [task.output] and h.get('digest') == digest(artifact), 'manifest mismatch')
    require(h.get('inputs') == list(task.inputs) and h.get('dependencies') == list(task.deps), 'handoff context')
    require(all(isinstance(h.get(k), list) for k in ('risks', 'known_issues', 'decisions', 'next_steps'))
            and h['next_steps'] and h.get('resume_from'), 'missing continuation')
    evidence = h.get('verification')
    require(isinstance(evidence, dict) and set(evidence) == set(task.acceptance), 'missing evidence')
    for criterion, check in evidence.items():
        require(isinstance(check, dict) and check.get('result') == 'pass' and check.get('method')
                and check.get('ref') == h['digest'] and artifact.get(criterion), 'unresolved evidence')
