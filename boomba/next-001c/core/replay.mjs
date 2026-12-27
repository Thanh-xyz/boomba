import { create, step } from '../../core/index.mjs';

const actions = new Set(['idle', 'up', 'down', 'left', 'right', 'bomb']);

// Return the initial state and each subsequent state, including the first over.
export function replay(seed, frames) {
  if (!Array.isArray(frames)) throw new TypeError('frames must be an array');

  let state = create(seed);
  const trace = [state];
  for (let i = 0; state.phase !== 'over' && i < frames.length; i++) {
    const pair = frames[i];
    if (!Array.isArray(pair) || pair.length !== 2) {
      throw new TypeError(`frames[${i}] must be a pair of actions`);
    }
    const a = pair[0];
    const b = pair[1];
    if (!actions.has(a) || !actions.has(b)) {
      throw new TypeError(`frames[${i}] contains an invalid action`);
    }
    state = step(state, [a, b]);
    trace.push(state);
  }
  return trace;
}
