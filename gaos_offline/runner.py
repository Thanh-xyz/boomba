"""Fixed local QA command; no commands, paths or environment supplied by workers."""
import json
from pathlib import Path
import subprocess
import sys
import time

from .contracts import encode, require


def run_check(stage, payload):
    require(stage in ('qa', 'integration'), 'check not allowed')
    checker = Path(__file__).resolve().with_name('verify_fixture.py')
    require(not checker.is_symlink(), 'invalid checker path')
    started = time.monotonic()
    try:
        process = subprocess.run([sys.executable, '-I', '-B', str(checker), stage],
                                 input=encode(payload), text=True, cwd=checker.parent, env={},
                                 timeout=5, capture_output=True, check=False)
        result = json.loads(process.stdout)
        ok = process.returncode == 0 and result.get('ok') is True
        reason = str(result['reason'])[:300]
    except subprocess.TimeoutExpired:
        ok, reason = False, 'check timed out'
    except (OSError, ValueError, KeyError, AttributeError):
        ok, reason = False, 'checker unavailable or invalid output'
    return {'ok': ok, 'reason': reason, 'elapsed_ms': round((time.monotonic() - started) * 1000, 3)}
