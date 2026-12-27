import test from 'node:test';
import assert from 'node:assert/strict';
import { classify } from './transition.mjs';

function freeze(value) {
  if (value !== null && typeof value === 'object') {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}

const waiting = { status: 'waiting', state: null };
const closed = { status: 'closed', state: null };
const play = tick => ({ status: 'play', state: { phase: 'play', tick } });
const over = tick => ({ status: 'over', state: { phase: 'over', tick } });
const board = { status: 'play', state: { phase: 'play', tick: 10, cells: [{ x: 1, y: 2 }, 3] } };

for (const [name, previous, next, expected] of [
  ['waiting repeats', waiting, { ...waiting }, 'duplicate'],
  ['waiting → play', waiting, play(0), 'accept'],
  ['waiting → over without play', waiting, over(0), 'accept'],
  ['waiting → closed', waiting, closed, 'accept'],
  ['play → waiting', play(10), waiting, 'resync'],
  ['play skips polls', play(10), play(12), 'accept'],
  ['play rolls back', play(12), play(9), 'stale'],
  ['play repeats with reordered keys', board,
    { state: { cells: [{ y: 2, x: 1 }, 3], tick: 10, phase: 'play' }, status: 'play' }, 'duplicate'],
  ['play nested conflict', board, { ...play(10), state: { ...board.state, cells: [{ x: 1, y: 4 }, 3] } }, 'resync'],
  ['play → over without winner', play(10), over(14), 'accept'],
  ['play → over equal tick', play(10), over(10), 'resync'],
  ['play → over lower tick', play(10), over(9), 'resync'],
  ['play → closed', play(10), closed, 'accept'],
  ['over → waiting', over(10), waiting, 'resync'],
  ['over → older play', over(10), play(9), 'resync'],
  ['over → newer play', over(10), play(11), 'resync'],
  ['over repeats', over(10), over(10), 'duplicate'],
  ['over changes tick', over(10), over(11), 'resync'],
  ['over changes payload', over(10), { status: 'over', state: { ...over(10).state, winner: null } }, 'resync'],
  ['over → closed', over(10), closed, 'accept'],
  ['closed → waiting', closed, waiting, 'resync'],
  ['closed → play', closed, play(1), 'resync'],
  ['closed → over', closed, over(1), 'resync'],
  ['closed repeats', closed, { ...closed }, 'duplicate'],
]) {
  test(name, () => assert.equal(classify(freeze(previous), freeze(next)), expected));
}

for (const [name, bad] of [
  ['null', null], ['missing', undefined], ['primitive', 5], ['array', []],
  ['missing status', { state: null }], ['unknown status', { status: 'idle', state: null }],
  ['missing state', { status: 'waiting' }], ['waiting with state', { ...waiting, state: {} }],
  ['closed with state', { ...closed, state: play(1).state }],
  ['play with null', { status: 'play', state: null }], ['over with array', { status: 'over', state: [] }],
  ['missing phase', { status: 'play', state: { tick: 1 } }],
  ['wrong play phase', { status: 'play', state: over(1).state }],
  ['wrong over phase', { status: 'over', state: play(1).state }],
  ['missing tick', { status: 'over', state: { phase: 'over' } }],
  ['negative tick', play(-1)], ['fractional tick', over(1.5)], ['string tick', play('1')],
  ['null tick', over(null)], ['NaN tick', play(NaN)], ['infinite tick', over(Infinity)],
]) {
  test(`invalid ${name} takes precedence`, () => {
    freeze(bad);
    assert.equal(classify(bad, bad), 'resync');
    assert.equal(classify(bad, freeze(closed)), 'resync');
    assert.equal(classify(freeze(play(10)), bad), 'resync');
  });
}
