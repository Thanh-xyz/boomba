import test from 'node:test';
import assert from 'node:assert/strict';
import { create, step } from '../../core/index.mjs';
import { classify } from '../../next-001c/rooms/transition.mjs';
import { project } from '../../next-002/projection/project.mjs';
import { projectRoom } from '../sync.mjs';

const waiting = { status: 'waiting', state: null };
const closed = { status: 'closed', state: null };
const lobby = (occupied = [true, true], ready = [false, false]) => ({ ...waiting, lobby: { occupied, ready } });
const play = tick => ({ status: 'play', state: { phase: 'play', tick } });
const over = (tick, winner = 1) => ({ status: 'over', state: { phase: 'over', tick, winner } });

function resync(previous, next, seat, base = previous) {
  const result = projectRoom(previous, next, seat);
  assert.equal(result.decision, 'resync');
  assert.equal(result.snapshot, base);
  assert.equal(result.view.kind, 'inconsistent');
  assert.equal(result.announce, true);
  assert.equal(result.inputLocked, true);
}

for (const seat of [0, 1]) {
  test(`seat ${seat}: 001 transitions agree with classify and project`, () => {
    const polls = [waiting, play(0), play(3), over(0), over(3), over(4, null), closed];
    for (const previous of polls) {
      for (const next of structuredClone(polls)) {
        const actual = projectRoom(previous, next, seat);
        assert.equal(actual.decision, classify(previous, next));
        assert.deepEqual(actual, project(previous, next, seat, false));
        assert.equal(actual.snapshot, actual.decision === 'accept' ? next : previous);
      }
    }
  });

  test(`seat ${seat}: first poll can skip waiting, play or over`, () => {
    for (const next of [waiting, lobby(), play(8), over(10), closed]) {
      const result = projectRoom(null, next, seat);
      assert.equal(result.decision, 'accept');
      assert.equal(result.snapshot, next);
      assert.equal(result.announce, true);
      assert.equal(result.inputLocked, next.status !== 'play');
      assert.equal(result.view.kind, next.status === 'over' ? 'unknown' : next.status);
    }
  });

  test(`seat ${seat}: occupied, ready and cancellation announce only changes`, () => {
    const alone = [seat === 0, seat === 1];
    let previous = null;
    for (const next of [lobby(alone), lobby(alone, alone), lobby(), lobby(undefined, alone), lobby()]) {
      const result = projectRoom(previous, next, seat);
      assert.equal(result.decision, 'accept');
      assert.equal(result.snapshot, next);
      assert.equal(result.view.kind, 'waiting');
      assert.equal(result.announce, true);
      assert.equal(result.inputLocked, true);
      const repeat = projectRoom(next, structuredClone(next), seat);
      assert.equal(repeat.decision, 'duplicate');
      assert.equal(repeat.announce, false);
      assert.equal(repeat.inputLocked, true);
      previous = next;
    }
  });

  test(`seat ${seat}: own seat missing or empty seat ready`, () => {
    const bad = [lobby([seat !== 0, seat !== 1]), lobby([seat === 0, seat === 1], [true, true])];
    for (const next of bad) {
      resync(null, next, seat);
      resync(lobby(), next, seat);
      resync(next, next, seat, null);
    }
  });
}

test('malformed pairs, misplaced lobby and inconsistent phases lock input', () => {
  const bad = [null, [], {}, { ...waiting, lobby: null }, { ...closed, lobby: lobby().lobby },
    { ...play(0), lobby: lobby().lobby }, { ...waiting, state: {} }, { ...play(2), status: 'over' },
    play(-1), play(0.5), play('1'), { status: 'closed' }];
  for (const value of [null, {}, [true], [true, false, true], [true, 0], ['true', false]]) {
    bad.push(lobby(value), lobby(undefined, value));
  }
  for (const next of bad) resync(lobby(), next, 0);
  resync(undefined, play(1), 0, null);
  for (const seat of [null, '1', false, 2]) resync(play(1), closed, seat);
});

test('waiting cannot change type or unrelated metadata', () => {
  resync(waiting, lobby(), 0);
  resync(lobby(), waiting, 0);
  resync(lobby(), { ...lobby(), extra: true }, 0);
  resync(lobby(), { ...waiting, lobby: { ...lobby().lobby, extra: 1 } }, 0);
});

test('lobby can advance directly to play, over or closed; no return', () => {
  for (const next of [play(0), over(15), closed]) {
    const result = projectRoom(lobby(), next, 1);
    assert.equal(result.decision, 'accept');
    assert.equal(result.inputLocked, next.status !== 'play');
    resync(next, lobby(), 1);
  }
});

test('same tick checks nested objects independently of key order but preserves arrays', () => {
  const previous = { ...play(4), data: [{ a: 1, b: null }, 0] };
  const next = { data: [{ b: null, a: 1 }, 0], state: { tick: 4, phase: 'play' }, status: 'play' };
  assert.equal(projectRoom(previous, next, 0).decision, 'duplicate');
  resync(previous, { ...next, data: next.data.toReversed() }, 0);
  resync(previous, { ...next, data: [{ b: false, a: 1 }, 0] }, 0);
});

test('late over cannot revise a tick or a terminal result; K03 stays off', () => {
  for (const winner of [0, 1, null]) {
    const end = over(9, winner);
    resync(play(10), end, 0);
    resync(play(9), end, 0);
    resync(end, over(11), 0);
    resync(closed, end, 0);
    const result = projectRoom(play(8), end, 0);
    assert.deepEqual(result, project(play(8), end, 0, false));
    assert.equal(result.view.kind, 'unknown');
    assert.equal(project(play(8), end, 0, true).view.kind, winner === null ? 'draw' : 'decided');
  }
});

test('real core ticks: immutable inputs, quiet advance and stale, locked end', () => {
  const first = { status: 'play', state: create(1) };
  const next = { status: 'play', state: step(first.state, ['bomb', 'idle']) };
  const before = structuredClone([first, next]);
  const advance = projectRoom(first, next, 1);
  assert.equal(advance.decision, 'accept');
  assert.equal(advance.announce, false);
  assert.equal(advance.inputLocked, false);
  const stale = projectRoom(next, first, 1);
  assert.equal(stale.decision, 'stale');
  assert.equal(stale.snapshot, next);
  assert.equal(stale.announce, false);
  let state = next.state;
  for (let i = 0; i < next.state.limit && state.phase === 'play'; i++) state = step(state, ['idle', 'idle']);
  assert.equal(state.phase, 'over');
  const end = projectRoom(next, { status: 'over', state }, 1);
  assert.equal(end.view.kind, 'unknown');
  assert.equal(end.inputLocked, true);
  assert.deepEqual([first, next], before);
});
