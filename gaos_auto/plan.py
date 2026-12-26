"""Turn one authorized input or a bounded research recipe into pinned S tasks."""
from dataclasses import asdict
from graphlib import TopologicalSorter
import json
from pathlib import Path
from shutil import which

from gaos_offline.contracts import Task, digest, encode, identifier, require
from gaos_skills.router import Router, TOOLS, fingerprint

IMAGES = {'.png', '.jpg', '.jpeg', '.webp', '.gif'}
VIDEOS = {'.mp4', '.mov', '.mkv', '.webm'}
EXTERNAL = ('video-info', 'frame-hash', 'ocr')


def regular(path):
    require(path == path.resolve(strict=True) and path.is_file() and path.stat().st_nlink == 1,
            'expected a local regular file without links')
    return path


def automatic(path):
    ext = path.suffix.lower()
    require(ext in IMAGES | VIDEOS, 'expected image, video or *.gaos.json')
    steps = []

    def add(key, kind, **params):
        deps = [steps[-1]['id']] if steps else []
        steps.append(dict(id=key, kind=kind, inputs=['A1'], deps=deps, params=params))

    notes = []
    if ext in IMAGES:
        add('image', 'screenshot-analysis')
        if ext in {'.png', '.jpg', '.jpeg'}:
            if which('tesseract'):
                add('text', 'text-recognition', language='vie+eng')
            else:
                notes.append('Thiếu Tesseract; chỉ kiểm tra ảnh.')
    else:
        add('video', 'video-analysis')
        add('frame', 'frame-analysis', seconds=0)
    return {'objective': 'Kiểm tra tư liệu cục bộ, phân biệt số đo và điều chưa biết.',
            'files': {'A1': path.name}, 'steps': steps}, notes


def prepare(source, live=False):
    path = regular(Path(source).absolute())
    root = path.parent
    if path.name.endswith('.gaos.json'):
        require(path.stat().st_size <= 256_000, 'recipe too large')
        spec, notes = json.loads(path.read_text(encoding='utf-8')), []
    else:
        spec, notes = automatic(path)
    require(isinstance(spec, dict) and spec.keys() == {'objective', 'files', 'steps'}, 'recipe schema')
    objective, files, steps = spec['objective'], spec['files'], spec['steps']
    require(isinstance(objective, str) and 0 < len(objective.strip()) <= 700, 'objective')
    require(isinstance(files, dict) and 1 <= len(files) <= 32, 'file count')
    require(isinstance(steps, list) and 1 <= len(steps) <= 64, 'step count')
    manifest = {}
    for key, name in files.items():
        require(isinstance(name, str) and Path(name).name == name and not name.startswith('.'), 'file scope')
        manifest[identifier(key)] = [name, fingerprint(regular(root / name))]
    router = Router(root, manifest, executables=EXTERNAL)
    plans, graph = {}, {}
    for step in steps:
        require(isinstance(step, dict) and step.keys() == {'id', 'kind', 'inputs', 'deps', 'params'}, 'step schema')
        key, kind = identifier(step['id']), step['kind']
        require(key not in plans and isinstance(kind, str) and kind in TOOLS, 'duplicate ID or unknown tool')
        for field in ('deps', 'inputs'):
            values = step[field]
            require(isinstance(values, list) and len({identifier(v) for v in values}) == len(values), field)
        graph[key] = step['deps']
        task = Task(key, kind, 'coordinator', objective, tuple(step['deps']), tuple(step['inputs']),
                    f'staging/{key}.json', ('input-sha256', 'result-schema', 'receipt-digest'), access='READ')
        plans[key] = dict(task=asdict(task), params=step['params'], brief=router.plan(task, step['params']))
    order = list(TopologicalSorter(graph).static_order())
    require(set(order) == plans.keys(), 'missing dependency')
    require({v for s in steps for v in s['inputs']} == manifest.keys(), 'unused input')
    return json.loads(encode(dict(root=str(root), manifest=manifest, objective=objective, plans=plans,
                                  order=order, live=live, notes=notes)))


def execute(plan, key, receipts):
    entry = plan['plans'][key]
    task = Task.load(encode(entry['task']))
    deps = {dep: receipts[dep]['digest'] for dep in task.deps}
    router = Router(plan['root'], plan['manifest'], executables=EXTERNAL)
    result = router.run(task, entry['params'], digest(entry['brief']))
    return dict(result, dependencies=deps)


def reconcile(plan, receipts):
    require(set(receipts) == set(plan['order']), 'incomplete task set')
    for name, sha in plan['manifest'].values():
        require(fingerprint(regular(Path(plan['root']) / name)) == sha, 'changed input')
    router = Router(plan['root'], plan['manifest'], executables=EXTERNAL)
    for key in plan['order']:
        entry, receipt = plan['plans'][key], receipts[key]
        task = Task.load(encode(entry['task']))
        require(router.plan(task, entry['params']) == entry['brief'] == receipt['brief'], 'stale tool brief')
        require(receipt['dependencies'] == {d: receipts[d]['digest'] for d in task.deps}, 'stale dependency')
        require(receipt['digest'] == digest({'brief': receipt['brief'], 'result': receipt['result']}), 'tool digest')
    return digest(receipts)
