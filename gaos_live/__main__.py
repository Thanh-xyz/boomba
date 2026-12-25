import argparse
from uuid import uuid4

from gaos_offline.contracts import encode, identifier, require
from gaos_offline.report import dashboard, export
from gaos_offline.store import safe_folder
from .audit import verify_sessions
from .host import ROOT, preflight
from .pilot import LiveBoard, recover_summary, report, run


def main():
    parser = argparse.ArgumentParser(description='GAOS live-B fixture only')
    parser.add_argument('action', choices=['check', 'pilot', 'status', 'verify', 'export', 'recover-summary'])
    parser.add_argument('run', nargs='?', type=identifier)
    args = parser.parse_args()
    if args.action == 'check':
        preflight()
        print('OpenCode: tool access denied for both profiles; 6 pinned models listed')
        return
    create = args.action == 'pilot'
    if not create and not args.run:
        parser.error('specify a run ID')
    base = safe_folder(ROOT, '.agent-state')
    folder = base / (args.run or 'live-' + uuid4().hex[:12])
    if create:
        folder.mkdir(mode=0o700)
    board = LiveBoard(folder, create=create)
    print('Run:', board.run, flush=True)
    try:
        if create:
            run(board)
        elif args.action == 'recover-summary':
            recover_summary(board)
        view = report(board)
        print(dashboard(view))
        p = view['project-state']
        print(encode(p['metrics']))
        if args.action == 'verify':
            print('Verified host transcripts:', verify_sessions(view))
        if args.action in ('pilot', 'export', 'recover-summary'):
            require(p['status'] == 'DONE', 'live run incomplete')
            print('Snapshot:', export(board, view))
    finally:
        board.close()


if __name__ == '__main__':
    main()
