import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { replay } from '../../next-001c/core/replay.mjs';
import { createIntent, reduceIntent, takeTick } from './intent.mjs';

const idle = ['idle', 'idle'];
const gates = ['focus', 'visible', 'play', 'active'];
const set = (type, value) => ({ type, value });
const press = (seat, action, repeat = false) => ({ type: 'press', seat, action, repeat });
const apply = (state, ...events) => events.reduce(reduceIntent, state);
const opened = () => apply(createIntent(), ...gates.map(type => set(type, true)));
const both = [press(1, 'left'), press(0, 'right')];

describe('local intent', () => {
  test('locked by default; exactly one of the 16 gate combinations accepts input', () => {
    const initial = createIntent();
    for (const gate of gates) assert.equal(initial[gate], false);
    for (let mask = 0; mask < 16; mask++) {
      const flags = gates.map((gate, i) => set(gate, Boolean(mask & (1 << i))));
      const result = takeTick(apply(initial, ...flags, ...both));
      assert.deepEqual(result.actions, mask === 15 ? ['right', 'left'] : idle);
    }
  });

  test('T02: a single direction is consumed and the other seat stays idle', () => {
    const first = takeTick(reduceIntent(opened(), press(0, 'right')));
    assert.deepEqual(first.actions, ['right', 'idle']);
    assert.deepEqual(takeTick(first.state).actions, idle);
  });

  test('both seats in one tick: first valid press wins per seat; no backlog', () => {
    const pending = apply(opened(), ...both, press(1, 'bomb'), press(0, 'down'));
    const first = takeTick(pending);
    assert.deepEqual(first.actions, ['right', 'left']);
    assert.deepEqual(takeTick(first.state).actions, idle);
    const next = apply(first.state, press(0, 'down'), press(1, 'up'));
    assert.deepEqual(takeTick(next).actions, ['down', 'up']);
  });

  test('bomb fires once, including when repeats span ticks', () => {
    const held = press(1, 'bomb', true);
    const first = takeTick(apply(opened(), held, press(1, 'bomb'), held));
    assert.deepEqual(first.actions, ['idle', 'bomb']);
    assert.deepEqual(takeTick(reduceIntent(first.state, held)).actions, idle);
  });

  test('UI navigation, unknown events and malformed presses do not reserve a seat', () => {
    const ignored = [
      null, {}, { ...press(0, 'left'), type: 'navigate' },
      { type: 'press', seat: 1, action: 'bomb' }, press(1, 'bomb', 0),
      press(0, 'down', true), press(1, 'left', true),
      ...[-1, 2, 0.5, '0', '1', false, null].map(seat => press(seat, 'bomb')),
      ...['idle', 'menu', 'UP', 'constructor', null, ['bomb']].map(a => press(0, a)),
    ];
    const state = apply(opened(), ...ignored);
    assert.deepEqual(takeTick(state).actions, idle);
    assert.deepEqual(takeTick(apply(state, ...both)).actions, ['right', 'left']);
  });

  for (const gate of gates) {
    test(`${gate} lost then restored: discard both seats and require fresh input`, () => {
      const locked = apply(opened(), ...both, set(gate, false), ...both);
      const restored = apply(locked, set(gate, true), press(0, 'right', true));
      assert.deepEqual(takeTick(locked).actions, idle);
      assert.deepEqual(takeTick(restored).actions, idle);
      assert.deepEqual(takeTick(reduceIntent(restored, press(1, 'up'))).actions, ['idle', 'up']);
    });
  }

  test('redundant true signals do not evict pending presses', () => {
    const state = apply(opened(), ...both, ...gates.map(type => set(type, true)));
    assert.deepEqual(takeTick(state).actions, ['right', 'left']);
  });

  test('truthy non-boolean values cannot maintain control', () => {
    const state = apply(opened(), ...both, set('focus', 'true'), ...both);
    assert.deepEqual(takeTick(state).actions, idle);
  });

  test('T03–05: over blocks both seats; restart requires explicit activation', () => {
    const over = apply(opened(), ...both, set('play', false), ...both);
    assert.deepEqual(takeTick(over).actions, idle);
    const next = apply(over, { type: 'restart' }, set('play', true),
      set('focus', true), set('visible', true), ...both);
    assert.deepEqual(takeTick(next).actions, idle);
    const active = apply(next, set('active', true), press(0, 'bomb', true));
    assert.deepEqual(takeTick(active).actions, idle);
    assert.deepEqual(takeTick(reduceIntent(active, press(0, 'bomb'))).actions, ['bomb', 'idle']);
  });

  test('changing rounds during play clears both seats even without over', () => {
    const next = apply(opened(), ...both, { type: 'restart' });
    assert.deepEqual(next, createIntent());
    assert.deepEqual(takeTick(apply(next, ...both)).actions, idle);
  });

  test('frozen inputs are reusable; ticks and presses do not mutate prior state', () => {
    const state = reduceIntent(opened(), press(0, 'down'));
    Object.freeze(state.pending);
    Object.freeze(state);
    const event = Object.freeze(press(1, 'bomb'));
    const next = reduceIntent(state, event);
    assert.deepEqual(next, reduceIntent(state, event));
    assert.deepEqual(takeTick(state).actions, ['down', 'idle']);
    assert.deepEqual(takeTick(reduceIntent(state, set('focus', false))).actions, idle);
    const tick = takeTick(next);
    tick.actions[0] = 'left';
    assert.deepEqual(takeTick(next).actions, ['down', 'bomb']);
    assert.deepEqual(takeTick(tick.state).actions, idle);
  });

  test('001c replay consumes actual pairs: move both, place one bomb, then idle', () => {
    const move = takeTick(apply(opened(), ...both));
    const bomb = takeTick(reduceIntent(move.state, press(1, 'bomb')));
    const rest = takeTick(reduceIntent(bomb.state, press(1, 'bomb', true)));
    const frames = [move.actions, bomb.actions, rest.actions];
    const trace = replay(1, frames);
    assert.deepEqual(trace.map(s => s.tick), [0, 1, 2, 3]);
    const [start, moved, placed, after] = trace;
    assert.equal(moved.players[0].x, start.players[0].x + 1);
    assert.equal(moved.players[1].x, start.players[1].x - 1);
    assert.deepEqual(placed.bombs.map(b => b.owner), [1]);
    assert.deepEqual(after.players, moved.players);
    assert.deepEqual(after.bombs.map(b => b.owner), [1]);
    assert.deepEqual(replay(1, frames), trace);
  });
});
