import { replay } from '../../next-001c/core/replay.mjs';

const MAX_MOVES = 16;
const allowed = new Set(['idle', 'up', 'down', 'left', 'right']);

export function drill(seed, seat, moves) {
  if (seat !== 0 && seat !== 1) throw new TypeError('Invalid seat');
  if (!Array.isArray(moves) || moves.length > MAX_MOVES) {
    throw new TypeError('Expected an array of at most 16 moves');
  }

  const count = moves.length;
  const actions = ['bomb'];
  for (let i = 0; i < count; i++) {
    const move = Object.hasOwn(moves, i) ? moves[i] : undefined;
    if (!allowed.has(move)) throw new TypeError(`Invalid move at index ${i}`);
    actions.push(move);
  }

  // Frame 0 places the bomb. Each prefix still runs through the blast tick.
  function run(k) {
    const frames = Array.from({ length: MAX_MOVES + 1 }, (_, i) => {
      const action = i <= k ? actions[i] : 'idle';
      return seat === 0 ? [action, 'idle'] : ['idle', action];
    });
    return replay(seed, frames);
  }

  const alive = trace => trace.at(-1).players[seat].alive;
  const trace = run(count);
  const survived = alive(trace);
  let firstSafeStop = survived ? count : null;
  for (let k = 0; k < count; k++) {
    if (alive(run(k))) {
      firstSafeStop = k;
      break;
    }
  }
  return { trace, survived, firstSafeStop };
}
