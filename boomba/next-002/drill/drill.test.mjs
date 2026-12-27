import assert from 'node:assert/strict';
import test, { suite } from 'node:test';
import { replay } from '../../next-001c/core/replay.mjs';
import { drill } from './drill.mjs';

function check(seed, seat, moves, survived, firstSafeStop) {
  const before = moves.slice();
  const result = drill(seed, seat, Object.freeze(moves));
  assert.deepEqual(moves, before);
  assert.deepEqual(drill(seed, seat, before), result);
  const { trace } = result;
  assert.equal(trace.length, 18);
  assert.equal(result.survived, survived);
  assert.equal(result.firstSafeStop, firstSafeStop);
  assert.equal(trace[17].players[seat].alive, survived);
  const { x, y } = trace[0].players[seat];
  for (const [tick, state] of trace.entries()) {
    assert.equal(state.tick, tick);
    assert.deepEqual(state.players[1 - seat], trace[0].players[1 - seat]);
    assert.deepEqual(state.bombs, tick > 0 && tick < 17
      ? [{ x, y, owner: seat, fuse: 17 - tick }] : []);
    if (tick < 17) assert.deepEqual(state.blasts, []);
  }
  assert.ok(trace[17].blasts.length > 0);
  return trace;
}

for (const [seat, direction] of [[0, 'right'], [1, 'left']]) {
  suite(`seat ${seat}`, () => {
    test('no moves, caught at the origin', () => {
      const trace = check(1, seat, [], false, null);
      assert.equal(trace[17].phase, 'over');
      assert.equal(trace[17].winner, 1 - seat);
    });

    test('two straight steps still in range', () => {
      check(1, seat, [direction, direction], false, null);
    });

    test('three straight steps escape', () => {
      const trace = check(1, seat, [direction, direction, direction], true, 3);
      assert.equal(trace[17].phase, 'play');
    });
  });
}

suite('prefixes and timing', () => {
  test('returning into range does not erase the earliest safe prefix', () => {
    const trace = check(37, 0, ['right', 'right', 'right', 'left'], false, 3);
    assert.equal(trace[4].players[0].x, 4);
    assert.equal(trace[5].players[0].x, 3);
  });

  test('a blocked move counts, and safe prefixes can be separated by danger', () => {
    check(21, 1, ['right', 'up', 'up', 'up', 'down', 'up'], true, 4);
  });

  test('move 16 takes effect before detonation; full trace matches direct replay', () => {
    const moves = [...Array(13).fill('idle'), 'up', 'up', 'up'];
    const trace = check(8, 1, moves, true, 16);
    const frames = [['idle', 'bomb'], ...moves.map(move => ['idle', move])];
    assert.deepEqual(trace, replay(8, frames));
    assert.equal(trace[16].players[1].y, 5);
    assert.equal(trace[17].players[1].y, 4);
  });
});

suite('input validation', () => {
  test('invalid seat is not coerced', () => {
    for (const seat of [-1, 2, 0.5, NaN, '0', '1', null, undefined, false]) {
      assert.throws(() => drill(1, seat, []), TypeError);
    }
  });

  test('reject non-arrays, oversized arrays and holes, even with inherited moves', () => {
    const inherited = Object.setPrototypeOf(Array(1), ['idle']);
    for (const moves of [undefined, null, 'idle', { length: 0 }, Array(17).fill('idle'),
      ['right', , 'down'], inherited]) {
      assert.throws(() => drill(1, 0, moves), TypeError);
    }
  });

  test('reject invalid actions even after a safe prefix', () => {
    for (const move of ['bomb', 'UP', '', undefined, null, 1, ['idle'], 'toString']) {
      const moves = Object.freeze(['left', 'left', 'left', move]);
      assert.throws(() => drill(1, 1, moves), TypeError);
    }
  });
});
