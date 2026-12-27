import test from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { create, step } from '../index.mjs';

const json = value => JSON.parse(JSON.stringify(value));
const player = (x, y, alive = true) => ({ x, y, alive, range: 2 });
const bomb = fuse => ({ x: 1, y: 1, owner: 0, fuse });
// From (1,1) only down and right are open, each for two cells.
const rays = [{ x: 1, y: 1 }, { x: 1, y: 2 }, { x: 1, y: 3 }, { x: 2, y: 1 }, { x: 3, y: 1 }];

function freeze(value) {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}

function compare(actual, expected, label) {
  try {
    assert.deepEqual(actual, expected);
  } catch (error) {
    const keys = Object.keys({ ...expected, ...actual });
    const field = keys.find(key => !Object.hasOwn(actual ?? {}, key) || !Object.hasOwn(expected, key)
      || !isDeepStrictEqual(actual[key], expected[key]));
    error.message = `${label} field=${field ?? 'state shape'}\n${error.message}`;
    throw error;
  }
}

function advance(state, actions, label) {
  try {
    return step(freeze(state), freeze(actions));
  } catch (error) {
    error.message = `${label} step: ${error.message}`;
    throw error;
  }
}

// 001: place on 584, then 16 decrements. B can reach (4,1) via the
// perimeter and step into the last cell of the ray only on tick 600.
const cases = [
  {
    id: '001-timeout', plant: false, escape: false, enter: false,
    before: [player(1, 1), player(11, 7)], bombs: [],
    after: [player(1, 1), player(11, 7)], blasts: [], winner: null,
  },
  {
    id: '001-win-1', plant: true, escape: false, enter: false,
    before: [player(1, 1), player(11, 7)], bombs: [bomb(1)],
    after: [player(1, 1, false), player(11, 7)], blasts: rays, winner: 1,
  },
  {
    id: '001-win-0', plant: true, escape: true, enter: true,
    before: [player(1, 4), player(4, 1)], bombs: [bomb(1)],
    after: [player(1, 4), player(3, 1, false)], blasts: rays, winner: 0,
  },
  {
    id: '001-double-ko', plant: true, escape: false, enter: true,
    before: [player(1, 1), player(4, 1)], bombs: [bomb(1)],
    after: [player(1, 1, false), player(3, 1, false)], blasts: rays, winner: null,
  },
];

function inputs({ plant, escape, enter }) {
  const pairs = Array.from({ length: 600 }, () => ['idle', 'idle']);
  if (plant) pairs[583][0] = 'bomb';
  if (escape) {
    for (let t = 585; t <= 587; t++) pairs[t - 1][0] = 'down';
  }
  if (enter) {
    for (let t = 585; t <= 590; t++) pairs[t - 1][1] = 'up';
    for (let t = 591; t <= 597; t++) pairs[t - 1][1] = 'left';
    pairs[599][1] = 'left';
  }
  pairs.push(['bomb', 'bomb'], ['right', 'left']);
  return pairs;
}

// Hand-counted positions for B at ticks 585..598, including one wait.
const approach = [
  [11, 6], [11, 5], [11, 4], [11, 3], [11, 2], [11, 1],
  [10, 1], [9, 1], [8, 1], [7, 1], [6, 1], [5, 1], [4, 1], [4, 1],
];

function inPlay(start, { plant, escape, enter }, tick) {
  if (!plant || tick < 584) return { ...start, tick };
  const elapsed = tick - 584;
  const a = player(1, escape ? Math.min(1 + elapsed, 4) : 1);
  const b = enter && elapsed > 0 ? player(...approach[elapsed - 1]) : player(11, 7);
  return { ...start, tick, players: [a, b], bombs: [bomb(16 - elapsed)] };
}

for (const scenario of cases) {
  test(`${scenario.id}: replay through the real deadline and late inputs`, () => {
    const { id, before, bombs, after, blasts, winner } = scenario;
    let live = create(202);
    let replay = json(create(202));
    // No movement or blast leaves the clear perimeter: the grid must not change.
    const start = {
      tick: 0, limit: 600, grid: freeze(live.grid), players: [player(1, 1), player(11, 7)],
      bombs: [], blasts: [], phase: 'play', winner: null,
    };
    const last = { ...start, tick: 599, players: before, bombs };
    const end = { ...start, tick: 600, players: after, blasts, phase: 'over', winner };
    compare(live, start, `${id} tick=0 live`);
    compare(replay, start, `${id} tick=0 JSON`);
    compare(replay, live, `${id} tick=0 JSON/live`);

    for (const [i, actions] of inputs(scenario).entries()) {
      const tick = Math.min(i + 1, 600);
      const label = `${id} step=${i + 1} tick=${tick} input=${actions}`;
      live = advance(live, actions, `${label} live`);
      replay = advance(replay, json(actions), `${label} JSON`);
      if ([584, 599, 600].includes(tick)) replay = json(replay);

      const expected = tick === 600 ? end : tick === 599 ? last : inPlay(start, scenario, tick);
      compare(live, expected, `${label} live`);
      compare(replay, expected, `${label} JSON`);
      compare(replay, live, `${label} JSON/live`);
    }
  });
}
