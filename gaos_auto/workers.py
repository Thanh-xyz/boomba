"""One new, tool-free OpenCode session per stage. Recover by nonce, never continue a session."""
import json
import re
from uuid import uuid4

from gaos_live.host import ROUTES, check_profiles, cli
from gaos_offline.contracts import digest, encode, require
from gaos_skills.router import SKILLS, fingerprint

PROFILE = 'gaos-research'
ROLES = ('analyst-A', 'analyst-B', 'writer', 'reviewer', 'qa', 'integration')
CHECKS = ROLES[3:]
INSTRUCTIONS = {
    'analyst-A': 'Đọc số đo và quan sát được cung cấp, nêu chính xác điều có thể kết luận, dẫn ID bước.',
    'analyst-B': 'Độc lập kiểm tra provenance, trùng nguồn, thời gian, giới hạn và quyền. Dẫn ID bước.',
    'writer': 'Tổng hợp hai bàn giao thành đề xuất ngắn. Dẫn ID bước, phân biệt dữ kiện, suy luận và UNKNOWN. Sửa theo feedback nếu có.',
    'reviewer': 'Đối chiếu phát biểu với số đo và nguồn. Bác khẳng định thiếu chứng cứ.',
    'qa': 'Tái kiểm độc lập số liệu, biên thời gian, nhóm nguồn và điểm bất định. Bác sai lệch.',
    'integration': 'Kiểm bản tổng hợp cuối khớp phạm vi, ID bước, giới hạn và quyền; không công bố.',
}


def preflight():
    check_profiles(json.loads(cli('debug', 'agents')), (PROFILE,))
    routes = {ROUTES[k] for k in ROLES}
    require(routes == {f'worker{i}/gpt-6.3-astra' for i in range(7, 13)} and
            routes <= set(cli('models').splitlines()), 'missing or overlapping worker routes')


def busy():
    active = json.loads(cli('api', 'get', '/api/session/active'))['data']
    workers = set()
    for sid in active:
        require(re.fullmatch('ses_[a-zA-Z0-9]+', sid), 'invalid session ID')
        info = json.loads(cli('api', 'get', '/api/session/' + sid))['data']
        require(info['id'] == sid, 'session mismatch')
        workers.add(info['model']['providerID'])
    return workers


def assignment(plan, progress, role, nonce):
    results = progress['tools']
    guides = {}
    for entry in results.values():
        for name, sha in entry['brief']['skills'].items():
            require(name in ('gaos-visual', 'gaos-evidence'), 'unexpected skill')
            path = SKILLS / name / 'SKILL.md'
            require(fingerprint(path) == sha, 'skill version changed')
            guides[name] = path.read_text(encoding='utf-8').split('## Workflow\n', 1)[1].split('\n## ', 1)[0]
    evidence = {key: {'kind': e['task']['kind'], 'inputs': e['brief']['inputs'],
                      'params': {} if e['task']['kind']=='evidence-validation' else e['params'],
                      'result': results[key]['result']} for key, e in plan['plans'].items()}
    body = dict(role=role, objective=plan['objective'], revision=progress['revision'],
                workflow=guides, evidence=evidence, instruction=INSTRUCTIONS[role],
                format='Only JSON. Copy ack and digest exactly. Replace other placeholders. Max 900 characters per text field.')
    target = digest(results)
    schema = {'note':'nhận xét chính xác có dẫn ID bước', 'limitations':'điều chưa biết hoặc giới hạn'}
    if role == 'writer':
        body['analyses'] = {r: progress['answers'][r] for r in ROLES[:2]}
        body['feedback'] = progress.get('feedback')
    if role in CHECKS:
        body['candidate'] = progress['answers']['writer']
        target = digest(body['candidate'])
        schema = {'verdict':'PASS or REJECT', 'note':'lý do cụ thể'}
    body['reply_exact_keys'] = dict(ack=nonce, digest=target, **schema)
    require(len(encode(body).encode()) <= 48000, 'live context >48KB; split this recipe')
    return body


def reserve(plan, progress, role):
    nonce = uuid4().hex
    body = assignment(plan, progress, role, nonce)
    return dict(role=role, model=ROUTES[role], nonce=nonce, prompt=digest(body), revision=progress['revision'])


def launch(call, body):
    require(call['prompt'] == digest(body), 'prompt changed')
    stream = cli('run', '--agent', PROFILE, '--model', call['model'], '--title', 'GAOS Auto ' + call['nonce'],
                 '--format', 'json', encode(body).replace('@', r'\u0040'), timeout=120)
    ids = {json.loads(line)['sessionID'] for line in stream.splitlines() if line.strip()}
    require(len(ids) == 1, 'missing or inconsistent session')
    return ids.pop()


def locate(nonce):
    rows = json.loads(cli('api', 'get', '/api/session?search=' + nonce))['data']
    matches = [r['id'] for r in rows if r['title'] == 'GAOS Auto ' + nonce]
    require(len(matches) == 1, 'cannot identify one session for pending assignment')
    return matches[0]


def collect(call, sid):
    require(re.fullmatch('ses_[a-zA-Z0-9]+', sid), 'invalid session ID')
    export = json.loads(cli('session', 'export', sid))
    info, messages = export['info'], export['messages']
    require(info['id'] == sid and info['title'] == 'GAOS Auto ' + call['nonce'], 'wrong host session')
    require((info['time'].get('idle') or 0) >= info['time']['busy'] and messages and messages[-1]['type']=='idle', 'session not closed')
    receipt = dict(call, session=sid, time=info['time'], tokens=info.get('tokens'), cost=None)
    # A terminal, malformed response is a recorded stop; ambiguous session state stays reserved.
    try:
        require(info['outcome'] == 'succeeded', 'host did not complete')
        user, = [m for m in messages if m['type']=='user']
        msg, = [m for m in messages if m['type']=='assistant']
        for item in (info, msg):
            m = item['model']
            require(item['agent'] == PROFILE and m['providerID']+'/'+m['id'] == call['model'], 'wrong profile/model')
        body = json.loads(user['text'])
        require(not user.get('files') and digest(body)==call['prompt'], 'wrong prompt')
        require(msg['finish']=='stop' and all(c['type'] in ('text','reasoning') for c in msg['content']), 'unexpected action')
        text, = [p['text'] for p in msg['content'] if p['type']=='text']
        reply = json.loads(text)
        check_reply(call, body, reply)
        receipt.update(reply=reply, response_digest=digest(reply))
    except (ValueError, TypeError, KeyError, AttributeError) as exc:
        receipt.update(error=str(exc)[:250])
    return receipt


def check_reply(call, body, reply):
    expected = body['reply_exact_keys']
    require(isinstance(reply, dict) and reply.keys()==expected.keys() and
            reply['ack']==call['nonce']==expected['ack'] and reply['digest']==expected['digest'], 'invalid ACK or digest')
    require(all(isinstance(v, str) and 0 < len(v.strip()) <= 900 for v in reply.values()), 'reply field bounds')
    if call['role'] in CHECKS:
        require(reply['verdict'] in ('PASS','REJECT'), 'invalid verdict')


def apply(progress, receipt):
    role = receipt['role']
    require(role == ROLES[progress['stage']] and receipt['revision']==progress['revision'] and
            receipt['model']==ROUTES[role], 'wrong worker or revision')
    reply = receipt['reply']
    if reply.get('verdict') == 'REJECT':
        progress['feedback'] = {'checker':role, 'candidate':progress['answers']['writer'], 'reason':reply['note']}
        progress['revision'] += 1
        progress['stage'] = 2
        progress['answers'] = {r:progress['answers'][r] for r in ROLES[:2]}
    else:
        progress['answers'][role] = reply
        progress['stage'] += 1
