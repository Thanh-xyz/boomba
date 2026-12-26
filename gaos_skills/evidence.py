"""Validate a local research proposal without promoting it to an accepted claim."""
from datetime import date, datetime, timezone
import re
from zoneinfo import ZoneInfo

from gaos_offline.contracts import digest, identifier, require


def publication(literal):
    result = {'literal': literal, 'utc': None, 'vietnam_date': None}
    if literal is None:
        return result
    require(isinstance(literal, str), 'publication must be a date or zoned instant')
    if re.fullmatch(r'\d{4}-\d\d-\d\d', literal):
        date.fromisoformat(literal)
        return result  # A calendar date is not a midnight instant.
    require(re.fullmatch(r'\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)', literal)
            and not literal.endswith('-00:00'), 'missing or invalid time zone')
    stamp = datetime.fromisoformat(literal.replace('Z', '+00:00'))
    result.update(utc=stamp.astimezone(timezone.utc).isoformat(),
                  vietnam_date=stamp.astimezone(ZoneInfo('Asia/Ho_Chi_Minh')).date().isoformat())
    return result


def validate(rows, inputs):
    """Rows refer to supplied file IDs. Reposts and byte duplicates merge transitively."""
    require(isinstance(rows, list) and 0 < len(rows) <= 256, 'expected 1–256 observations')
    fields = {'id', 'input', 'origin', 'locator', 'published', 'observation', 'inference',
              'confidence', 'rights', 'limitations', 'conflicts'}
    seen, groups, records = set(), [], []
    for row in rows:
        require(isinstance(row, dict) and set(row) == fields, 'observation schema')
        key = identifier(row['id'])
        require(key not in seen and identifier(row['input']) in inputs, 'duplicate ID or unknown input')
        seen.add(key)
        for name in ('locator', 'observation', 'inference', 'limitations'):
            require(isinstance(row[name], str) and 0 < len(row[name].strip()) <= 1000, 'missing or long '+name)
        require(row['confidence'] in ('high', 'medium', 'low', 'UNKNOWN'), 'invalid confidence')
        require(row['rights'] in ('known-permitted', 'known-restricted', 'permission-needed', 'UNKNOWN'), 'invalid rights')
        require(isinstance(row['conflicts'], list) and all(identifier(c) != key for c in row['conflicts']), 'invalid conflict')
        sha = inputs[row['input']]
        origin = identifier(row['origin'])
        group = {('bytes', sha)}
        if origin != 'UNKNOWN':
            group.add(('origin', origin))
        for existing in groups.copy():
            if group & existing:
                group.update(existing)
                groups.remove(existing)
        groups.append(group)
        records.append({**row, 'sha256': sha, 'publication': publication(row['published'])})
    require(all(set(r['conflicts']) <= seen for r in records), 'unknown conflict reference')
    return {'records': records, 'groups_with_origin': sum(any(k == 'origin' for k, _ in g) for g in groups),
            'unresolved': [r['id'] for r in records if r['origin'] == 'UNKNOWN' or r['conflicts']
                           or r['confidence'] == 'UNKNOWN'], 'proposal_digest': digest(records)}
