"""Bounded CLI adapter. Trust the resolved agent rules and the host's session metadata,
not the model's assertion about its identity, permissions or token consumption.
"""
import json
from pathlib import Path
import re
import subprocess
import threading
import time
from uuid import uuid4

from gaos_offline.contracts import digest, encode, require


ROOT = Path(__file__).resolve().parents[1]
ROUTES = {role: f'worker{n}/gpt-6.3-astra' for role, n in {
    'analyst-A': 7, 'analyst-B': 8, 'chief': 9, 'writer': 9,
    'reviewer': 10, 'qa': 11, 'integration': 12}.items()}
PROPOSER, CHECKER = 'gaos-proposer', 'gaos-checker'
LIMIT = 16


def cli(*args, timeout=20):
    completed = subprocess.run(['opencode', *args], cwd=ROOT, stdin=subprocess.DEVNULL,
                               capture_output=True, text=True, timeout=timeout, check=False)
    require(completed.returncode == 0, f'OpenCode {args[0]} failed (exit {completed.returncode})')
    return completed.stdout


def check_profiles(agents, names=(PROPOSER, CHECKER)):
    found = {a['id']: a for a in agents}
    for name in names:
        agent = found.get(name, {})
        require(agent.get('mode') == 'primary' and agent.get('steps') == 2, 'profile unavailable: ' + name)
        closed = False
        for rule in agent['permissions']:
            if rule.get('action') == rule.get('resource') == '*' and rule.get('effect') == 'deny':
                closed = True
            elif rule.get('effect') != 'deny':
                closed = False
        require(closed, 'tool permissions not locked: ' + name)


def preflight():
    check_profiles(json.loads(cli('debug', 'agents')))
    require(set(ROUTES.values()) <= set(cli('models').splitlines()), 'missing pinned model')


def transcript(session, model, profile):
    require(re.fullmatch(r'ses_[A-Za-z0-9]+', session), 'invalid session ID')
    export = json.loads(cli('session', 'export', session))
    require(export['info']['id'] == session, 'wrong session export')
    assistants = [msg for msg in export['messages'] if msg['type'] == 'assistant']
    require(len(assistants) == 1 and assistants[0]['agent'] == profile, 'host substituted profile')
    assistant = assistants[0]
    identity = assistant['model']
    require(f"{identity['providerID']}/{identity['id']}" == model, 'host substituted model')
    require(assistant['finish'] == 'stop' and all(c['type'] in ('text', 'reasoning') for c in assistant['content']),
            'unexpected host action')
    return export['messages'], assistant


def decode_call(stream, model, profile, nonce):
    events = [json.loads(line) for line in stream.splitlines() if line.strip()]
    require([e['type'] for e in events] == ['step_start', 'text', 'step_finish'], 'unexpected step, tool, or error')
    session = events[0]['sessionID']
    require(all(e['sessionID'] == session for e in events), 'session mismatch')
    last = events[-1]['part']
    require(last.get('reason') == 'stop', 'unfinished step')
    _, assistant = transcript(session, model, profile)
    text = events[1]['part']['text']
    require(assistant['id'] == events[1]['part']['messageID']
            and [c.get('text') for c in assistant['content'] if c['type'] == 'text'] == [text],
            'response not found in host transcript')
    require(len(text) <= 3000, 'reply too large')
    response = json.loads(text)
    require(isinstance(response, dict) and response.get('ack') == nonce, 'missing delivery ACK')
    return response, {'session': session, 'model': model, 'profile': profile, 'tokens': last.get('tokens'),
                      'price': None, 'response_digest': digest(response), 'host_time_ms': assistant['time']}


class Host:
    def __init__(self):
        self.count = 0
        self.lock = threading.Lock()
        self.slots = threading.BoundedSemaphore(2)
        self.started = time.monotonic()

    def ask(self, role, stage, data, schema):
        profile = CHECKER if role in ('qa', 'integration', 'reviewer') else PROPOSER
        model = ROUTES[role]
        nonce = uuid4().hex[:16]
        body = {'stage': stage, 'assignment': data, 'reply_exact_keys': {'ack': nonce, **schema},
                'instruction': 'Respond only in JSON. Echo ack exactly. Replace descriptive placeholders with your answer.'}
        prompt = encode(body)
        require(len(prompt) <= 4000, 'context limit')
        with self.slots:
            with self.lock:
                require(self.count < LIMIT and time.monotonic() - self.started < 600, 'run budget exhausted')
                self.count += 1
            start = time.time()
            raw = cli('run', '--agent', profile, '--model', model, '--format', 'json',
                      '--title', f'GAOS B {stage} {nonce}', prompt, timeout=75)
            response, receipt = decode_call(raw, model, profile, nonce)
            require(response.keys() == body['reply_exact_keys'].keys(), 'unexpected response fields')
            receipt.update(role=role, stage=stage, started=start, finished=time.time(), ack=nonce,
                           input_bytes=len(prompt.encode()), prompt_digest=digest(body))
            return response, receipt
