import test, { suite } from 'node:test';
import assert from 'node:assert/strict';
import { create } from '../../core/index.mjs';
import { project } from './project.mjs';

const waiting = { status: 'waiting', state: null };
const closed = { status: 'closed', state: null };
const play = tick => ({ status: 'play', state: { ...create(), tick } });
const over = winner => ({ status: 'over', state: { ...create(), phase: 'over', tick: 15, winner } });

function check(output, decision, snapshot, kind, announce) {
  assert.equal(output.decision, decision);
  assert.ok(output.snapshot === snapshot);
  assert.equal(output.view.kind, kind);
  assert.equal(output.announce, announce);
  assert.equal(output.inputLocked, kind !== 'play');
  assert.equal(output.view.inputLocked, output.inputLocked);
}

function retry(output, baseline) {
  check(output, 'resync', baseline, 'inconsistent', true);
  assert.match(output.view.message, /kiểm tra lại/i);
  assert.deepEqual(output.view.choices.map(choice => choice.id), ['retry']);
}

suite('projection', registerTests);

function registerTests() {
  test('T28 waiting repeats silently', () => {
    check(project(waiting, { ...waiting }, 1), 'duplicate', waiting, 'waiting', false);
  });

  test('T29 waiting to play announces start', () => {
    const next = play(0);
    check(project(waiting, next, 0), 'accept', next, 'play', true);
  });

  test('T36 skipped ticks advance without announcing', () => {
    const next = play(12);
    check(project(play(10), next, 1, true), 'accept', next, 'play', false);
  });

  test('T37 stale play retains the current snapshot', () => {
    const previous = play(12);
    check(project(previous, play(9), 0), 'stale', previous, 'play', false);
  });

  test('D02 deep duplicate retains the original', () => {
    const previous = play(10);
    check(project(previous, structuredClone(previous), 0), 'duplicate', previous, 'play', false);
  });

  test('D02 same tick with changed data hides old play behind retry', () => {
    const previous = play(10);
    const next = play(10);
    next.state.players[0].x++;
    retry(project(previous, next, 0), previous);
  });

  test('T40 K03 defaults to unknown for both null and numeric winners', () => {
    for (const next of [over(null), over(1)]) {
      check(project(play(12), next, 1), 'accept', next, 'unknown', true);
    }
  });

  test('T38 explicit K03 gives the seat perspective', () => {
    const next = over(0);
    const output = project(play(12), next, 1, true);
    check(output, 'accept', next, 'decided', true);
    assert.match(output.view.message, /Bạn thua ở ghế 1/);
  });

  test('T30/T39 draw announced once even if play was missed', () => {
    const next = over(null);
    check(project(waiting, next, 0, true), 'accept', next, 'draw', true);
    check(project(next, over(null), 0, true), 'duplicate', next, 'draw', false);
  });

  test('T41/T56 closed with null replaces play or over without adjudication', () => {
    for (const previous of [play(12), over(1)]) {
      check(project(previous, closed, 0, true), 'accept', closed, 'closed', true);
    }
  });

  test('T57 later play or conflicting result cannot replace over', () => {
    const previous = over(1);
    for (const next of [play(16), waiting, over(0)]) retry(project(previous, next, 1, true), previous);
  });

  test('closed never reopens', () => {
    for (const next of [waiting, play(20), over(null)]) retry(project(closed, next, 0), closed);
    check(project(closed, { ...closed }, 0), 'duplicate', closed, 'closed', false);
  });

  test('T42 broken pairs and errors do not imply closure', () => {
    const previous = play(12);
    for (const next of [null, { error: 'offline' }, { status: 'closed', state: {} },
      { status: 'play', state: over(0).state }, waiting]) {
      retry(project(previous, next, 0), previous);
    }
  });

  test('invalid baseline is never retained or replaced by an unverified poll', () => {
    retry(project(play(-1), play(10), 0), null);
  });

  test('invalid seat requires retry even for closed or duplicate', () => {
    for (const seat of ['0', 2, null, undefined]) {
      for (const next of [waiting, play(1), closed]) retry(project(waiting, next, seat), waiting);
    }
  });

  test('deterministic with deeply frozen inputs', () => {
    function freeze(value) {
      if (value && typeof value === 'object') {
        Object.values(value).forEach(freeze);
        Object.freeze(value);
      }
      return value;
    }
    const previous = freeze(play(10));
    for (const next of [play(12), play(10), play(9), waiting, over(null)].map(freeze)) {
      assert.deepEqual(project(previous, next, 1, true), project(previous, next, 1, true));
    }
  });
}
