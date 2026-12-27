import test from 'node:test';
import assert from 'node:assert/strict';
import { replay } from './replay.mjs';

const positions = state => state.players.map(({ x, y }) => [x, y]);
const wait = count => Array.from({ length: count }, () => ['idle', 'idle']);

function replayTwice(seed, frames) {
  const json = JSON.stringify({ seed, frames });
  function run() {
    const input = JSON.parse(json);
    return replay(input.seed, input.frames);
  }
  const trace = run();
  assert.deepEqual(run(), trace);
  assert.deepEqual(JSON.parse(JSON.stringify(trace)), trace);
  return trace;
}

test('R01 empty input returns just the initial play state', () => {
  const trace = replayTwice(1, []);
  assert.equal(trace.length, 1);
  assert.equal(trace[0].tick, 0);
  assert.equal(trace[0].phase, 'play');
  assert.equal(trace[0].winner, null);
  assert.deepEqual(positions(trace[0]), [[1, 1], [11, 7]]);
});

test('R02 frozen pairs move both seats in order; idle does not repeat a move', () => {
  const frames = Object.freeze([
    Object.freeze(['right', 'idle']),
    Object.freeze(['idle', 'left']),
    Object.freeze(['left', 'right']),
    Object.freeze(['down', 'up']),
  ]);
  const trace = replay(37, frames);
  assert.deepEqual(trace, replayTwice(37, frames));
  assert.deepEqual(trace.map(state => state.tick), [0, 1, 2, 3, 4]);
  assert.deepEqual(trace.map(positions), [
    [[1, 1], [11, 7]],
    [[2, 1], [11, 7]],
    [[2, 1], [10, 7]],
    [[1, 1], [11, 7]],
    [[1, 2], [11, 6]],
  ]);
});

test('R03 walls block moves but still consume a frame', () => {
  const trace = replayTwice(8, [['up', 'right']]);
  assert.equal(trace.length, 2);
  assert.equal(trace[1].tick, 1);
  assert.deepEqual(positions(trace[1]), [[1, 1], [11, 7]]);
});

test('R04 seat 1 bomb ends play at tick 17, leaving commands unread', () => {
  const frames = [['idle', 'bomb'], ...wait(16), ['right', 'left']];
  const trace = replayTwice(21, frames);
  assert.equal(trace.length, 18);
  assert.deepEqual(trace[0].bombs, []);
  assert.deepEqual(trace[1].bombs, [{ x: 11, y: 7, owner: 1, fuse: 16 }]);
  assert.equal(trace[16].bombs[0].fuse, 1);
  assert.equal(trace[16].phase, 'play');
  const end = trace[17];
  assert.equal(end.tick, 17);
  assert.equal(end.phase, 'over');
  assert.equal(end.winner, 0);
  assert.deepEqual(end.players.map(player => player.alive), [true, false]);
  assert.deepEqual(end.bombs, []);
  assert.ok(end.blasts.some(({ x, y }) => x === 11 && y === 7));

  Object.defineProperty(frames, 17, { get() { assert.fail('read after over'); } });
  assert.deepEqual(replay(21, frames), trace);
});

test('R05 simultaneous bombs give a draw; a new replay starts clean', () => {
  const end = replayTwice(12, [['bomb', 'bomb'], ...wait(16)]).at(-1);
  assert.equal(end.tick, 17);
  assert.equal(end.phase, 'over');
  assert.equal(end.winner, null);
  assert.deepEqual(end.players.map(player => player.alive), [false, false]);
  const [fresh] = replay(12, []);
  assert.equal(fresh.tick, 0);
  assert.equal(fresh.phase, 'play');
  assert.deepEqual(fresh.players.map(player => player.alive), [true, true]);
  assert.deepEqual(fresh.blasts, []);
});

test('R06 reject non-array frames and malformed pairs', () => {
  for (const frames of [null, undefined, 'idle', {}]) {
    assert.throws(() => replay(1, frames), TypeError);
  }
  for (const pair of [null, 'up', {}, [], ['idle'], ['up', 'down', 'idle']]) {
    assert.throws(() => replay(1, [pair]), { name: 'TypeError', message: /frames\[0\]/ });
  }
});

test('R07 reject unknown, missing or non-string actions in either seat', () => {
  for (const pair of [['jump', 'idle'], ['idle', 'UP'], ['constructor', 'idle'],
    [null, 'idle'], ['idle', ['bomb']], Array(2)]) {
    assert.throws(() => replay(1, [['right', 'idle'], pair]), {
      name: 'TypeError', message: /frames\[1\]/,
    });
  }
});
