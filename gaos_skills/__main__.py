"""Local operator CLI. Workers receive a brief, never shell access through this module."""
import argparse
import json
from pathlib import Path
import sys

from gaos_offline.contracts import Task, digest, encode
from .router import Router, TOOLS, catalog, fingerprint


def main():
    parser = argparse.ArgumentParser(description='GAOS local research tools')
    parser.add_argument('kind', choices=['list', *TOOLS])
    parser.add_argument('files', nargs='*', type=Path, help='relative to --root; IDs A1, A2, ...')
    parser.add_argument('--root', type=Path, default=Path.cwd())
    parser.add_argument('--params', default='{}', help='JSON object; use - for stdin')
    parser.add_argument('--execute', choices=[tool for tool, *_, program in TOOLS.values() if program])
    parser.add_argument('--plan', action='store_true')
    args = parser.parse_args()
    if args.kind == 'list':
        for d in catalog(args.root):
            print(encode({'id': d.id, 'version': d.version, 'kind': d.capability, 'available': d.available,
                          'access': d.permission.name, 'input': d.input_schema, 'output': d.output_schema}))
        return
    root = args.root.absolute()
    manifest = {}
    for i, f in enumerate(args.files, 1):
        path = root / f
        if f.is_absolute() or '..' in f.parts or path.resolve() != path or not path.is_file():
            parser.error('expected a regular file inside root, without symlinks')
        manifest[f'A{i}'] = (f, fingerprint(path))
    router = Router(root, manifest, executables=[args.execute] if args.execute else [])
    task = Task('S-local', args.kind, 'analyst', args.kind, (), tuple(manifest), 'staging/proposal.json',
                ('source-hashes', 'tool-result', 'independent-review'))
    params = json.load(sys.stdin) if args.params == '-' else json.loads(args.params)
    plan = router.plan(task, params)
    print(encode(plan if args.plan else router.run(task, params, digest(plan))))


if __name__ == '__main__':
    try:
        main()
    except (ValueError, TypeError, OSError, OverflowError) as exc:
        sys.exit(f'GAOS: {exc}')
