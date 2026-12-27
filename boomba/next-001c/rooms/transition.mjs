import { isDeepStrictEqual } from 'node:util';

function record(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function valid(snapshot) {
  if (!record(snapshot) || !Object.hasOwn(snapshot, 'status') || !Object.hasOwn(snapshot, 'state')) {
    return false;
  }
  const { status, state } = snapshot;
  if (status === 'waiting' || status === 'closed') return state === null;
  return (status === 'play' || status === 'over') && record(state)
    && Object.hasOwn(state, 'phase') && state.phase === status
    && Object.hasOwn(state, 'tick') && Number.isInteger(state.tick) && state.tick >= 0;
}

// Two decoded /api/state responses, already scoped to the same room and round.
export function classify(previous, next) {
  if (!valid(previous) || !valid(next)) return 'resync';
  if (isDeepStrictEqual(previous, next)) return 'duplicate';

  if (previous.status === 'closed' || next.status === 'waiting') return 'resync';
  if (next.status === 'closed' || previous.status === 'waiting') return 'accept';

  // Only play advances. A different over snapshot cannot revise the result.
  if (previous.status === 'over') return 'resync';
  if (next.state.tick > previous.state.tick) return 'accept';
  if (next.state.tick < previous.state.tick && next.status === 'play') return 'stale';
  return 'resync';
}
