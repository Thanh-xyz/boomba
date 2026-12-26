"""Operator commands for GAOS Auto."""
import argparse
import json
import os
from pathlib import Path
import shutil
import signal
import subprocess
import sys
import threading

from gaos_live.host import ROOT
from gaos_offline.contracts import digest, require
from gaos_skills.router import catalog
from . import workers
from .plan import prepare
from .queue import Queue, atomic
from .report import summary


def environment():
    # Prefer installed programs. A local Phase S OCR runtime is optional.
    ocr = ROOT / '.agent-state/phase-S/ocr/usr'
    if not shutil.which('tesseract') and (ocr/'bin/tesseract').is_file():
        os.environ['PATH'] = str(ocr/'bin') + os.pathsep + os.environ['PATH']
        os.environ['LD_LIBRARY_PATH'] = os.pathsep.join(filter(None, (
            str(ocr/'lib/x86_64-linux-gnu'), os.environ.get('LD_LIBRARY_PATH'))))
        os.environ['TESSDATA_PREFIX'] = str(ocr/'share/tesseract-ocr/4.00/tessdata')


def install():
    target = Path(os.environ.get('XDG_CONFIG_HOME') or Path.home()/'.config') / 'systemd/user/gaos-auto.service'
    target.parent.mkdir(parents=True, exist_ok=True)
    binary = shutil.which('opencode')
    paths = [str(Path(binary).parent)] if binary else []
    paths += ['/usr/local/bin','/usr/bin','/bin']
    path = ':'.join(paths)
    require(not any(c in str(ROOT)+sys.executable+path for c in '\n\r"%$\\'), 'unsupported systemd path')
    text = f'''[Unit]
Description=GAOS Auto research queue

[Service]
Type=simple
WorkingDirectory={ROOT}
ExecStart="{sys.executable}" -B -u -m gaos_auto watch
Environment="PATH={path}"
UMask=0077
Restart=on-failure
RestartSec=10s
KillMode=mixed
TimeoutStopSec=180s

[Install]
WantedBy=default.target
'''
    require(not target.is_symlink(), 'redirected systemd unit')
    if target.exists():
        require(target.read_text()==text, 'existing service differs: '+str(target))
    else:
        with target.open('x') as stream:
            stream.write(text)
    subprocess.run(['systemd-analyze','--user','verify',str(target)], check=True)
    for args in (['daemon-reload'], ['enable','--now',target.name]):
        subprocess.run(['systemctl','--user',*args], check=True)
    print(target)


def serve(queue, watch):
    stop = threading.Event()
    for sig in (signal.SIGINT, signal.SIGTERM):
        signal.signal(sig, lambda *_:stop.set())
    with queue.dispatch_lock():
        try:
            queue.setting('pid', os.getpid())
            next_scan = 0
            while not stop.is_set():
                if queue.clock() >= next_scan:
                    queue.setting('heartbeat', queue.clock())
                    if watch and queue.setting('paused')!='1':
                        queue.scan()
                    next_scan = queue.clock()+3
                if not queue.tick():
                    if not watch:
                        break
                    stop.wait(3)
        finally:
            queue.setting('pid', 0)


def command(q, args):
    action = args.action
    if action in ('watch','drain'):
        return serve(q, action=='watch')
    if action == 'install':
        return install()
    if action == 'doctor':
        result = {d.id:d.available for d in catalog(q.inbox)}
        result['sqlite'] = q.db.execute('pragma integrity_check').fetchone()[0]
        if args.live:
            workers.preflight()
            result['active_providers'] = sorted(workers.busy())
        if result['ocr']:
            result['languages'] = subprocess.check_output(['tesseract','--list-langs'],text=True,timeout=10).splitlines()[1:]
        return result
    if action == 'submit':
        return {'id':q.submit(args.source, args.live)}
    if action == 'plan':
        return prepare(args.source, args.live)
    if action in ('pause','resume'):
        q.setting('paused', int(action=='pause'))
        return {'paused':action=='pause'}
    if action == 'status':
        pid = int(q.setting('pid') or 0)
        beat = float(q.setting('heartbeat') or 0)
        return dict(pid=pid, heartbeat_age_s=round(q.clock()-beat,1) if beat else None,
                    paused=q.setting('paused')=='1', inbox=str(q.inbox), live_inbox=str(q.live_inbox), results=str(q.out),
                    scan_errors=dict(q.db.execute("SELECT key,value FROM service WHERE key LIKE 'scan:%' AND value!=''")),
                    counts=dict(q.db.execute('SELECT status,count(*) FROM jobs GROUP BY status')),
                    reservations=[dict(r) for r in q.db.execute('SELECT job,model,session,nonce FROM calls WHERE receipt IS NULL')],
                    recent=[dict(r) for r in q.db.execute('SELECT id,source,status,reason,updated FROM jobs ORDER BY updated DESC LIMIT 10')],
                    intake_errors=[json.loads(r[0]) for r in q.db.execute("SELECT detail FROM events WHERE kind='INTAKE_ERROR' ORDER BY seq DESC LIMIT 5")])
    key = args.id
    if action in ('retry','cancel'):
        if action=='retry':
            q.retry(key)
        else:
            q.cancel(key)
        return {action:key}
    job = q.get(key)
    if action == 'show':
        return dict(id=key, status=job['status'], reason=job['reason'], progress=json.loads(job['progress']),
                    events=[dict(r,detail=json.loads(r['detail'])) for r in q.db.execute('SELECT * FROM events WHERE job=? ORDER BY seq',(key,))])
    if action in ('verify','export'):
        require(job['status'] in ('CHECKED','DONE'), 'job is not complete')
        plan = json.loads(job['plan'])
        require(digest(plan)==key, 'plan mismatch')
        report = q.report(key, plan, json.loads(job['progress']))
        stored = json.loads((q.out/(key+'.json')).read_text())
        require(stored=={'report':report,'sha256':digest(report)} and job['status']==report['status'], 'export mismatch')
        if action=='export':
            atomic(q.out/(key+'.txt'), summary(report))
        require((q.out/(key+'.txt')).read_text(encoding='utf-8')==summary(report), 'text report mismatch')
        if action=='verify' and args.live:
            require(plan['live'], 'not a live job')
            for row in q.db.execute('SELECT * FROM calls WHERE job=?', (key,)):
                require(workers.collect(json.loads(row['assignment']), row['session'])==json.loads(row['receipt']), 'host mismatch')
        return {'verified':key, 'status':report['status'], 'sha256':stored['sha256'], 'sessions':len(report['calls'])}


def main():
    parser = argparse.ArgumentParser(description='GAOS Auto — nghiên cứu tư liệu cục bộ')
    commands = parser.add_subparsers(dest='action', required=True)
    for name in ('doctor','plan','submit','status','show','verify','retry','cancel','export','watch','drain','pause','resume','install'):
        p = commands.add_parser(name)
        if name in ('submit','plan'):
            p.add_argument('source', type=Path)
        if name in ('show','verify','retry','cancel','export'):
            p.add_argument('id')
        if name in ('doctor','plan','submit','verify'):
            p.add_argument('--live', action='store_true', help='use OpenCode workers (submit consumes quota)')
    args = parser.parse_args()
    os.umask(0o077)
    environment()
    queue = Queue()
    try:
        result = command(queue, args)
        if result is not None:
            print(json.dumps(result, ensure_ascii=False, indent=2))
    finally:
        queue.db.close()


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, RuntimeError, subprocess.SubprocessError) as exc:
        sys.exit(f'GAOS: {exc}')
