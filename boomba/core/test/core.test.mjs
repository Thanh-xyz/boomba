import test from 'node:test';
import assert from 'node:assert/strict';
import { create, step } from '../index.mjs';

const idle = ['idle', 'idle'];
const roundTrip = value => JSON.parse(JSON.stringify(value));
const coords = items => items.map(({ x, y }) => [x, y]);
const wait = (state, ticks) => {
  for (let i = 0; i < ticks; i++) state = step(state, idle);
  return state;
};

function reachable(grid, start) {
  const seen = new Set([`${start.x},${start.y}`]);
  const queue = [start];
  for (const { x, y } of queue) {
    for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      const key = `${a},${b}`;
      if (seen.has(key) || !['.', '*'].includes(grid[b]?.[a])) continue;
      seen.add(key);
      queue.push({ x: a, y: b });
    }
  }
  return seen;
}

test('seeded arenas have two connected starts, cover and a reachable upgrade', () => {
  assert.deepEqual(create(), create(1));
  const layouts = new Set();
  for (let seed = 0; seed < 256; seed++) {
    const state = create(seed);
    const { grid, players: [a, b] } = state;
    assert.deepEqual(state, create(seed));
    assert.equal(state.phase, 'play');
    assert.equal(state.winner, null);
    assert.equal(state.tick, 0);
    assert.notDeepEqual([a.x, a.y], [b.x, b.y]);
    for (const p of [a, b]) {
      assert.equal(grid[p.y][p.x], '.');
      assert.equal(p.alive, true);
      assert.ok(Number.isInteger(p.range) && p.range > 0);
    }
    for (const row of grid) {
      assert.equal(row.length, grid[0].length);
      assert.match(row, /^#[#.+*]+#$/);
    }
    assert.match(grid[0], /^#+$/);
    assert.match(grid.at(-1), /^#+$/);
    const interior = grid.slice(1, -1).map(row => row.slice(1, -1)).join('');
    assert.match(interior, /#/);
    assert.match(interior, /\+/);
    const seen = reachable(grid, a);
    assert.ok(seen.has(`${b.x},${b.y}`), `seed ${seed}`);
    assert.ok(grid.some((row, y) => [...row].some((cell, x) => cell === '*' && seen.has(`${x},${y}`))));
    layouts.add(grid.join('\n'));
  }
  assert.ok(layouts.size > 1);
});

function freeze(value) {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}

test('JSON checkpoints replay exactly without writing to the state or actions', () => {
  const inputs = [
    ['bomb', 'left'], ['right', 'up'], ['right', 'left'], ['bomb', 'down'],
    ...Array(3).fill(['right', 'idle']), ...Array(10).fill(idle),
    ...Array(3).fill(['left', 'idle']), ['down', 'idle'], ['bomb', 'idle'],
    ...Array(18).fill(idle),
  ];
  let live = create(1023);
  let restored = roundTrip(create(1023));
  for (const actions of inputs) {
    const before = freeze(live);
    live = step(before, freeze(actions));
    restored = step(roundTrip(restored), roundTrip(actions));
    assert.notEqual(live, before);
    assert.deepEqual(live, roundTrip(restored));
  }
  assert.equal(live.winner, 1);
});

// Small open fixture for isolating contact and propagation rules.
function fixture(a, b) {
  const state = create();
  state.grid = [
    '#########',
    '#.......#',
    '#.......#',
    '#.......#',
    '#.......#',
    '#.......#',
    '#########',
  ];
  state.players = [a, b].map(([x, y]) => ({ x, y, range: 2, alive: true }));
  return state;
}

test('simultaneous moves reject a contested pickup, swaps and occupied cells, but allow following', () => {
  const apart = fixture([2, 1], [4, 1]);
  apart.grid[1] = '#..*....#';
  const contested = step(apart, ['right', 'left']);
  assert.deepEqual(contested.players, apart.players);
  assert.deepEqual(contested.grid, apart.grid);
  const near = fixture([2, 1], [3, 1]);
  for (const actions of [['right', 'left'], ['right', 'idle'], ['up', 'left']]) {
    assert.deepEqual(step(near, actions).players, near.players);
  }
  assert.deepEqual(coords(step(near, ['right', 'right']).players), [[3, 1], [4, 1]]);
  assert.deepEqual(coords(step(near, ['left', 'left']).players), [[1, 1], [2, 1]]);
});

test('walls and blocks stop movement; a bomb permits exit but not stacking or re-entry', () => {
  const start = fixture([2, 1], [3, 1]);
  start.grid[2] = '#.+.....#';
  assert.deepEqual(step(start, ['down', 'up']).players, start.players);
  const placed = step(start, ['bomb', 'idle']);
  assert.equal(placed.bombs.length, 1);
  assert.equal(placed.bombs[0].owner, 0);
  const again = step(placed, ['bomb', 'idle']);
  assert.equal(again.bombs.length, 1);
  assert.equal(again.bombs[0].fuse, placed.bombs[0].fuse - 1);
  const escaped = step(again, ['left', 'left']);
  assert.deepEqual(coords(escaped.players), [[1, 1], [3, 1]]);
  assert.deepEqual(step(escaped, ['right', 'idle']).players, escaped.players);
});

test('fuse reaches zero after placement; a cross lasts one tick and misses diagonals', () => {
  const placed = step(fixture([4, 3], [7, 5]), ['bomb', 'idle']);
  const fuse = placed.bombs[0].fuse;
  const escaped = step(step(placed, ['right', 'idle']), ['down', 'idle']);
  const last = wait(escaped, fuse - 3);
  assert.equal(last.bombs[0].fuse, 1);
  assert.deepEqual(last.blasts, []);
  const hit = step(last, idle);
  assert.equal(hit.phase, 'play');
  assert.deepEqual(hit.bombs, []);
  assert.deepEqual(coords(hit.blasts).sort(), [
    [2, 3], [3, 3], [4, 1], [4, 2], [4, 3], [4, 4], [4, 5], [5, 3], [6, 3],
  ]);
  const after = step(hit, ['left', 'idle']);
  assert.deepEqual(after.blasts, []);
  assert.equal(after.players[0].alive, true);
});

test('walls stop rays; all simultaneous rays stop at the same block before its drop', () => {
  const state = fixture([5, 3], [7, 5]);
  state.grid[3] = '##..+...#';
  state.players[0].range = 5;
  state.bombs = [
    { x: 4, y: 1, fuse: 1, owner: 0 },
    { x: 2, y: 3, fuse: 1, owner: 0 },
    { x: 4, y: 4, fuse: 8, owner: 1 },
  ];
  const hit = step(state, idle);
  const reversed = step({ ...state, bombs: [...state.bombs].reverse() }, idle);
  assert.deepEqual(coords(hit.blasts).sort(), coords(reversed.blasts).sort());
  assert.deepEqual(hit.grid, reversed.grid);
  assert.equal(hit.grid[3], '##..*...#');
  assert.equal(hit.phase, 'play');
  assert.ok(!hit.blasts.some(({ x, y }) => state.grid[y][x] === '#'));
  assert.equal(hit.blasts.filter(({ x, y }) => x === 4 && y === 3).length, 1);
  assert.deepEqual(hit.bombs, [{ x: 4, y: 4, fuse: 7, owner: 1 }]);
});

test('a chain crosses owners and turns corners, triggering each bomb only once', () => {
  const state = fixture([1, 5], [7, 1]);
  state.bombs = [
    { x: 2, y: 2, fuse: 1, owner: 0 },
    { x: 4, y: 2, fuse: 9, owner: 1 },
    { x: 4, y: 4, fuse: 7, owner: 0 },
    { x: 7, y: 5, fuse: 4, owner: 1 },
  ];
  const hit = step(state, idle);
  assert.deepEqual(hit.bombs, [{ x: 7, y: 5, fuse: 3, owner: 1 }]);
  assert.ok(hit.blasts.some(({ x, y }) => x === 6 && y === 4));
  assert.equal(new Set(coords(hit.blasts).map(String)).size, hit.blasts.length);
});

test('pickup and placement take effect before a fuse expires on the same tick', () => {
  const state = fixture([3, 1], [5, 3]);
  state.grid[1] = '#...*...#';
  state.bombs = [{ x: 2, y: 3, fuse: 1, owner: 0 }];
  const hit = step(state, ['right', 'bomb']);
  assert.equal(hit.players[0].range, 3);
  assert.deepEqual(hit.bombs, []);
  assert.ok(hit.blasts.some(({ x, y }) => x === 5 && y === 5));
  checkOver(hit, 0);
});

test('from spawn: chain breaks a block, pickup is consumed once and extends the next ray', () => {
  let state = step(create(), ['bomb', 'idle']);
  const fuse = state.bombs[0].fuse;
  const act = action => { state = step(state, [action, 'idle']); };
  for (const action of ['right', 'right', 'bomb', 'right', 'right', 'right']) act(action);
  assert.equal(state.grid[2][3], '+');
  state = wait(state, fuse - 6);
  assert.deepEqual(state.bombs, []);
  assert.equal(state.grid[2][3], '*');
  const range = state.players[0].range;
  for (const action of ['left', 'left', 'left', 'down', 'up', 'down', 'up']) act(action);
  assert.equal(state.grid[2][3], '.');
  assert.equal(state.players[0].range, range + 1);
  act('bomb');
  for (let i = 0; i < 4; i++) act('right');
  state = wait(state, fuse - 4);
  assert.ok(state.blasts.some(({ x, y }) => x === 6 && y === 1));
  assert.equal(state.phase, 'play');
});

function checkOver(state, winner) {
  assert.equal(state.phase, 'over');
  assert.equal(state.winner, winner);
  const after = step(freeze(state), ['bomb', 'left']);
  assert.notEqual(after, state);
  assert.deepEqual(after, state);
}

test('each seat can win; simultaneous elimination draws and preserves the final blasts', () => {
  for (const [actions, winner] of [
    [['idle', 'bomb'], 0], [['bomb', 'idle'], 1], [['bomb', 'bomb'], null],
  ]) {
    const placed = step(create(7), actions);
    const end = wait(placed, placed.bombs[0].fuse);
    assert.ok(end.blasts.length > 0);
    assert.deepEqual(end.players.map(p => p.alive), [winner === 0, winner === 1]);
    checkOver(end, winner);
  }
});

test('timeout draws exactly at limit; elimination on the last tick takes priority', () => {
  const start = create();
  const last = wait(start, start.limit - 1);
  assert.equal(last.phase, 'play');
  const end = step(last, ['bomb', 'idle']);
  assert.equal(end.tick, start.limit);
  assert.equal(end.bombs.length, 1);
  checkOver(end, null);
  const placed = step(start, ['idle', 'bomb']);
  const fuse = placed.bombs[0].fuse;
  checkOver(wait({ ...placed, limit: placed.tick + fuse }, fuse), 0);
});
