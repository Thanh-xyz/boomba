"""Coordinator-side routing for GAOS Task contracts. No commands supplied by workers."""
from dataclasses import asdict
from hashlib import sha256
from importlib.util import find_spec
from pathlib import Path
from shutil import which

from gaos_offline.contracts import Task, digest, encode, identifier, require
from . import evidence, media
from .registry import Definition, Registry, Requirement


SKILLS = Path(__file__).resolve().parents[1] / '.agents/skills/research'
VERSION = '1'
# kind -> tool, file count (None = variable), parameters, required result fields, executable
TOOLS = {
    'screenshot-analysis': ('image-info', 1, (), ('width', 'height', 'sha256'), None),
    'visual-comparison': ('image-diff', 2, (), ('same', 'dimensions_match'), None),
    'storyboard-analysis': ('sample-time', 1, ('index', 'step_seconds', 'duration_seconds'), ('nominal_seconds',), None),
    'video-analysis': ('video-info', 1, (), ('metadata',), 'ffprobe'),
    'frame-analysis': ('frame-hash', 1, ('seconds',), ('width', 'height', 'rgb_sha256'), 'ffmpeg'),
    'text-recognition': ('ocr', 1, ('language',), ('text',), 'tesseract'),
    'evidence-validation': ('evidence-check', None, ('rows',), ('records', 'unresolved'), None),
}


def fingerprint(path):
    h = sha256()
    with path.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()


def catalog(root):
    """A fresh local inventory. Selection never imports a worker-supplied module."""
    for skill in ('gaos-evidence', 'gaos-visual'):
        yield Definition(skill, VERSION, 'workflow', 'PROPOSE', allowed_roots=(SKILLS,),
                         available=(SKILLS / skill / 'SKILL.md').is_file())
    for kind, (tool, count, params, fields, program) in TOOLS.items():
        available = not program or bool(which(program))
        if tool in ('image-info', 'image-diff', 'ocr'):
            available = available and find_spec('PIL') is not None
        if tool == 'frame-hash':
            available = available and bool(which('ffprobe'))
        yield Definition(tool, VERSION, kind, 'EXECUTE' if program else 'READ',
                         {'files': count, 'parameters': params}, {'required': fields}, (root,), 10, available)


class Router:
    """Construct only from trusted coordinator grants, never from proposed worker JSON."""

    def __init__(self, root, manifest, *, executables=()):
        self.root = Path(root).absolute()
        require(self.root.is_dir() and self.root.resolve() == self.root, 'invalid input root')
        self.manifest = {identifier(k): (self.root / path, sha) for k, (path, sha) in manifest.items()}
        self.executables = frozenset(executables)
        require(self.executables <= {tool for tool, *_, program in TOOLS.values() if program}, 'unknown grant')
        self.registry = Registry(catalog(self.root))

    def _resolve(self, task, params):
        require(isinstance(task, Task) and task.kind in TOOLS and task.access in ('READ', 'PROPOSE'), 'task denied')
        identifier(task.id)
        require(task.objective.strip() and task.acceptance and task.owner.strip(), 'incomplete contract')
        tool, count, keys, fields, program = TOOLS[task.kind]
        require(not program or tool in self.executables, 'missing coordinator EXECUTE grant')
        require(isinstance(params, dict) and params.keys() == set(keys), 'unexpected parameters')
        require(0 < len(task.inputs) <= 256 and len(set(task.inputs)) == len(task.inputs)
                and (count is None or count == len(task.inputs)) and set(task.inputs) <= self.manifest.keys(), 'input scope')
        paths = tuple(self.manifest[k][0] for k in task.inputs)
        skills = ['gaos-evidence'] if tool == 'evidence-check' else ['gaos-visual', 'gaos-evidence']
        reqs = [Requirement(s, VERSION, task.access, (SKILLS / s / 'SKILL.md',)) for s in skills]
        reqs.append(Requirement(tool, VERSION, 'EXECUTE' if program else 'READ', paths))
        *guides, selected = self.registry.resolve(reqs)
        for request, resolved in zip(reqs, [*guides, selected]):
            require(request.paths == resolved.paths and all(p.is_file() for p in resolved.paths), 'redirected input')
        pins = {k: fingerprint(p) for k, p in zip(task.inputs, paths)}
        require(all(self.manifest[k][1] == v for k, v in pins.items()), 'input digest changed')
        brief = {'task': task.id, 'contract': digest(asdict(task)), 'access': task.access,
                 'skills': {s.definition.id: fingerprint(s.paths[0]) for s in guides},
                 'inputs': pins, 'parameters_digest': digest(params), 'tool': tool, 'version': VERSION,
                 'coordinator_access': selected.permission.name, 'timeout': selected.timeout if program else None,
                 'checks': list(task.acceptance), 'fields': list(fields)}
        return brief, paths

    def plan(self, task, params):
        return self._resolve(task, params)[0]

    def run(self, task, params, expected_digest):
        plan, paths = self._resolve(task, params)
        require(digest(plan) == expected_digest, 'stale brief')
        tool, timeout = plan['tool'], plan['timeout']
        if tool == 'image-info':
            data = media.image_metadata(*paths)
            data.pop('path', None)
            require(data['image_available'] and data['sha256'] == plan['inputs'][task.inputs[0]], 'no image evidence')
        elif tool == 'image-diff':
            data = media.frame_difference(*paths)
        elif tool == 'sample-time':
            data = {'nominal_seconds': media.storyboard_timestamp(**params)}
        elif tool == 'video-info':
            data = media.ffprobe_metadata(*paths, timeout_seconds=timeout)
        elif tool == 'frame-hash':
            data = media.video_frame(*paths, timeout_seconds=timeout, **params)
        elif tool == 'ocr':
            data = media.ocr_text(*paths, timeout_seconds=timeout, **params)
        elif tool == 'evidence-check':
            data = evidence.validate(params['rows'], plan['inputs'])
        else:
            raise ValueError('unknown tool')
        require(isinstance(data, dict) and all(f in data for f in plan['fields']), 'missing tool result')
        if timeout:
            require(data.get('ok') is True and data.get('available') is True, 'tool failed')
        require(self.plan(task, params) == plan, 'changed during analysis')
        require(len(encode(data).encode()) <= 1_000_000, 'result too large')
        return {'brief': plan, 'status': 'PROPOSE' if task.access == 'PROPOSE' else 'READ',
                'result': data, 'digest': digest({'brief': plan, 'result': data})}

    def for_attempt(self, board, aid, params, expected_digest):
        """Bind the result to an active GAOS lease; never advance review or mark DONE."""
        def contract():
            require(not board.one('SELECT stopped FROM project')[0], 'stopped')
            a = board._current(aid, 'RUNNING')
            task = Task.load(board.task(a['task'])['spec'])
            require(a['owner'] == task.owner and encode(board._pins(task)) == a['pins'], 'stale task')
            return task

        with board.transaction(read=True):
            task = contract()
        receipt = self.run(task, params, expected_digest)
        with board.transaction():
            require(contract() == task, 'contract changed')
            board.event('coordinator', 'TOOL_RECEIPT', task.id, receipt, aid)
        return receipt
