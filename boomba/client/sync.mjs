import { resultView } from '../next-001c/client/result.mjs';

function record(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// Decoded JSON only: array order matters, object key order does not.
function equal(a, b) {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a)) {
    return Array.isArray(b) && a.length === b.length && a.every((v, i) => equal(v, b[i]));
  }
  if (!record(a) || !record(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length
    && keys.every(key => Object.hasOwn(b, key) && equal(a[key], b[key]));
}

function pair(values) {
  return Array.isArray(values) && values.length === 2
    && typeof values[0] === 'boolean' && typeof values[1] === 'boolean';
}

function valid(snapshot, seat) {
  if (!record(snapshot) || !Object.hasOwn(snapshot, 'status') || !Object.hasOwn(snapshot, 'state')) return false;
  const { status, state, lobby } = snapshot;
  if (Object.hasOwn(snapshot, 'lobby')) {
    if (status !== 'waiting' || state !== null || !record(lobby)) return false;
    const { occupied, ready } = lobby;
    return (seat === 0 || seat === 1) && pair(occupied) && pair(ready) && occupied[seat]
      && ready.every((flag, i) => !flag || occupied[i]);
  }
  if (status === 'waiting' || status === 'closed') return state === null;
  return (status === 'play' || status === 'over') && record(state)
    && Object.hasOwn(state, 'phase') && state.phase === status
    && Object.hasOwn(state, 'tick') && Number.isInteger(state.tick) && state.tick >= 0;
}

function withoutRoster({ lobby: { occupied, ready, ...extra }, ...snapshot }) {
  return { ...snapshot, lobby: extra };
}

function transition(previous, next) {
  if (previous === null) return 'accept';
  if (equal(previous, next)) return 'duplicate';
  if (previous.status === 'closed') return 'resync';
  if (next.status === 'waiting') {
    return previous.lobby && next.lobby && equal(withoutRoster(previous), withoutRoster(next))
      ? 'accept' : 'resync';
  }
  if (next.status === 'closed' || previous.status === 'waiting') return 'accept';
  if (previous.status === 'over') return 'resync';
  if (next.state.tick > previous.state.tick) return 'accept';
  if (next.state.tick < previous.state.tick && next.status === 'play') return 'stale';
  return 'resync';
}

// The caller filters requests by round and membership before projection.
export function projectRoom(previous, next, seat) {
  const hasBase = valid(previous, seat);
  const decision = (seat === 0 || seat === 1) && (previous === null || hasBase) && valid(next, seat)
    ? transition(previous, next) : 'resync';
  if (decision === 'resync') {
    const view = resultView({ mode: 'room', seat });
    return { decision, snapshot: hasBase ? previous : null, view, announce: true, inputLocked: true };
  }
  const snapshot = decision === 'accept' ? next : previous;
  const { status, state } = snapshot;
  const view = resultView({ mode: 'room', status, state, seat, k03Approved: false });
  const announce = decision === 'accept' && (previous?.status !== status || status === 'waiting');
  return { decision, snapshot, view, announce, inputLocked: view.inputLocked };
}
