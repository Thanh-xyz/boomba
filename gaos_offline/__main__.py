import argparse
from pathlib import Path
from uuid import uuid4

from .board import Board
from .contracts import encode, identifier, require
from .pilot import run
from .report import dashboard, export, snapshot
from .store import safe_folder


def main():
    parser = argparse.ArgumentParser(description='GAOS offline-A • local fixtures only')
    parser.add_argument('action', choices=['pilot', 'status', 'export'])
    parser.add_argument('run', nargs='?', type=identifier)
    args = parser.parse_args()
    create = args.action == 'pilot'
    if not create and not args.run:
        parser.error('specify the run ID')
    base = safe_folder(Path(__file__).resolve().parent, '.agent-state')
    folder = base / (args.run or 'pilot-' + uuid4().hex[:12])
    if create:
        folder.mkdir(mode=0o700)
    board = Board(folder, create=create)
    try:
        if create:
            run(board)
        view = snapshot(board)
        print(dashboard(view))
        print(encode(view['project-state']['metrics']))
        require(not view['project-state']['errors'], 'reconciliation required')
        if args.action != 'status':
            print('Snapshot:', export(board, view))
    finally:
        board.close()


if __name__ == '__main__':
    main()
