"""Separate QA oracle, reading only the JSON supplied via stdin."""
import hashlib
import json
import sys


def verify(stage, data):
    task, result = data['task'], data['artifact']
    cards = {c['id']: c for c in data['request']['cards']}
    selected = [cards[k] for k in task['inputs']]
    if task['kind'] == 'intake':
        expected = {'manifest': {k: hashlib.sha256(json.dumps(c, sort_keys=True, separators=(',', ':'),
                    ensure_ascii=False).encode()).hexdigest() for k, c in cards.items()}}
    elif task['kind'] == 'observation':
        card = selected[0]
        expected = {'citation': card['id'], 'source': card['source'], 'date': card['captured'] or 'UNKNOWN',
                    'published': card['published']}
    else:
        dates = {card['captured'] for card in selected}
        date = next(iter(dates)) if len(dates) == 1 else None
        expected = {'sources': sorted({c['source'] for c in selected}), 'citations': sorted(cards), 'date': date or 'UNKNOWN'}
    if result != expected:
        return 'fixture discrepancy: ' + ','.join(k for k in expected if result.get(k) != expected[k])
    if stage == 'integration':
        deps = data['deps']
        if task['kind'] == 'observation':
            if len(deps) != 1 or result['citation'] not in deps[0]['manifest']:
                return 'missing parent manifest'
        if task['kind'] == 'summary':
            if sorted(row['citation'] for row in deps) != result['citations']:
                return 'citation mismatch after assembly'
            if sorted({row['source'] for row in deps}) != result['sources']:
                return 'source mismatch after assembly'
    return ''


if __name__ == '__main__':
    problem = verify(sys.argv[1], json.load(sys.stdin))
    print(json.dumps({'ok': not problem, 'reason': problem or 'verified against fixture'}))
    sys.exit(int(bool(problem)))
