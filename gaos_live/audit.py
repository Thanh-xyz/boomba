"""Reconcile live evidence after a restart without contacting the provider."""
import json

from gaos_offline.contracts import digest, require
from .host import CHECKER, PROPOSER, ROUTES, transcript


def verify_sessions(view):
    """Optional read-only host cross-check. Never persist complete session exports."""
    require(not view['project-state']['errors'], 'reconcile board first')
    count = 0
    confirmed = set()
    envelopes = {m['id']: m['envelope'] for m in view['messages']}
    for event in view['events']:
        if event['kind'] != 'HOST_RECEIPT':
            continue
        r = event['data']
        messages, assistant = transcript(r['session'], r['model'], r['profile'])
        prompt, = [json.loads(m['text']) for m in messages if m['type'] == 'user']
        reply, = [json.loads(c['text']) for c in assistant['content'] if c['type'] == 'text']
        require(digest(prompt) == r['prompt_digest'] and prompt['reply_exact_keys']['ack'] == r['ack']
                and digest(reply) == r['response_digest'], 'host transcript mismatch')
        data = prompt['assignment']
        for key in ('offer', 'message', 'review_feedback'):
            if key in data:
                msg = data[key]
                require(envelopes[msg['message_id']] == msg and msg['to'] == r['role'], 'wrong delivered message')
                confirmed.add(msg['message_id'])
        if 'handoff_id' in data:
            mid = data['handoff_id']
            require(envelopes[mid]['to'] == r['role'] and envelopes[mid]['payload'] == data['handoff']
                    and envelopes[mid]['attempt_id'] == event['attempt'], 'wrong delivered handoff')
            confirmed.add(mid)
        count += 1
    require(count, 'no host receipts')
    require({m['id'] for m in view['messages'] if m['acked']} <= confirmed, 'ACK without delivered prompt')
    return count


def reconcile(view):
    attempts = {a['id']: a for a in view['agent-status']}
    sessions, nonces, responses = set(), set(), {}
    for event in view['events']:
        if event['kind'] != 'HOST_RECEIPT':
            continue
        aid, r = event['attempt'], event['data']
        a = attempts[aid]
        stage, role, response = r['stage'], r['role'], r['response']
        require(r['session'] not in sessions and r['ack'] not in nonces and (aid, stage) not in responses,
                'reused session, nonce or receipt')
        sessions.add(r['session'])
        nonces.add(r['ack'])
        require(r['response_digest'] == digest(response) and response['ack'] == r['ack'], 'altered response')
        require(event['actor'] == role and event['task'] == a['task'] and ROUTES[role] == r['model'], 'wrong route')
        if stage == 'compare-finding':
            require(role == a['owner'] == 'analyst-B' and r['profile'] == PROPOSER and
                    response['same_source'] is True and response['reply_to'] == 'finding-A', 'wrong comparison')
        elif stage == 'accept-and-propose':
            require(role == a['owner'] and r['profile'] == PROPOSER and response['attempt'] == aid and
                    response['accepted'] is True, 'wrong assignment ACK')
            if aid in view['artifacts']:
                require(response['artifact'] == view['artifacts'][aid]['content'], 'proposal mismatch')
        else:
            require(role in ('reviewer', 'qa', 'integration') and stage == 'inspect-' + role and
                    r['profile'] == CHECKER and r['model'] != ROUTES[a['owner']], 'wrong checker')
            require(response['attempt'] == aid and response['digest'] == view['artifacts'][aid]['digest'],
                    'inspection mismatch')
        responses[aid, stage] = response

    for aid in view['artifacts']:
        require((aid, 'accept-and-propose') in responses, f'{aid}: missing live proposal')
    for row in view['messages']:
        if not row['acked']:
            continue
        msg = row['envelope']
        aid = msg['attempt_id']
        if msg['type'] == 'TASK_ASSIGNMENT':
            valid = (aid, 'accept-and-propose') in responses
        elif msg['type'] == 'HANDOFF' and msg['to'] == 'reviewer':
            valid = (aid, 'inspect-reviewer') in responses
        elif msg['type'] == 'REVIEW_FEEDBACK' and msg['payload']['verdict'] == 'REJECT':
            valid = any(a['task'] == msg['task_id'] and a['revision'] == msg['revision'] + 1
                        and (a['id'], 'accept-and-propose') in responses for a in attempts.values())
        else:
            valid = msg['type'] == 'FINDING' and any(stage == 'compare-finding' and r['reply_to'] == row['id']
                                                     for (_, stage), r in responses.items())
        require(valid, 'ACK without recipient evidence')
    for check in view['checks']:
        aid = check['attempt']
        if check['stage'] == 'review':
            result = responses[aid, 'inspect-reviewer']
            require(result['verdict'] == check['details']['verdict'] and result['note'] == check['details']['details']
                    and bool(check['passed']) == (result['verdict'] == 'PASS'), 'review mismatch')
        elif attempts[aid]['owner'] == 'writer' and check['passed']:
            require(responses[aid, 'inspect-' + check['stage']]['verdict'] == 'PASS', 'missing final approval')
    if view['project-state']['status'] == 'DONE':
        require(any(stage == 'compare-finding' for _, stage in responses), 'missing finding confirmation')
        require(any(stage == 'inspect-reviewer' and attempts[aid]['owner'] == 'writer'
                    and response['verdict'] == 'REJECT' for (aid, stage), response in responses.items()),
                'missing rejection of injected fault')
