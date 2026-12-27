// Boomba v1: the caller supplies one action per seat per 100 ms tick.
const LIMIT = 600;
const FUSE = 16;
const INITIAL_RANGE = 2;
const directions = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

function arena(seed) {
  // Rotate the upper half to give both starts the same cover. The inner
  // perimeter and middle lane stay connected regardless of the optional blocks.
  let word = seed >>> 0;
  const top = [
    '#############',
    '#...........#',
    '#.?+#?#?#??.#',
    '#.??#???#??.#',
  ].map(row => row.replace(/\?/g, () => {
    word = (Math.imul(word, 1664525) + 1013904223) >>> 0;
    return word >>> 31 ? '+' : '.';
  }));
  const bottom = top.slice().reverse().map(row => [...row].reverse().join(''));
  return [...top, '#.....*.....#', ...bottom];
}

export function create(seed = 1) {
  const grid = arena(seed);
  const player = (x, y) => ({ x, y, alive: true, range: INITIAL_RANGE });
  return {
    tick: 0, limit: LIMIT, grid,
    players: [player(1, 1), player(grid[0].length - 2, grid.length - 2)],
    bombs: [], blasts: [], phase: 'play', winner: null,
  };
}

const same = (a, b) => a.x === b.x && a.y === b.y;
const key = (x, y) => `${x},${y}`;

function setCell(grid, x, y, cell) {
  const row = grid[y];
  grid[y] = row.slice(0, x) + cell + row.slice(x + 1);
}

function move({ players, grid, bombs }, actions) {
  const targets = players.map((player, seat) => {
    const delta = directions[actions[seat]];
    if (!delta || !player.alive) return player;
    const x = player.x + delta[0];
    const y = player.y + delta[1];
    const cell = grid[y]?.[x];
    if (cell !== '.' && cell !== '*') return player;
    if (bombs.some(b => b.x === x && b.y === y)) return player;
    return { x, y };
  });

  // No seat priority: deny a shared destination or a swap, allow following.
  const [a, b] = targets;
  if (same(a, b) || (same(a, players[1]) && same(b, players[0]))) return;
  players.forEach((player, seat) => {
    const { x, y } = targets[seat];
    player.x = x;
    player.y = y;
    if (grid[y][x] === '*') {
      player.range++;
      setCell(grid, x, y, '.');
    }
  });
}

function detonate(state) {
  const { grid, players, bombs } = state;
  const exploding = new Set(bombs.filter(b => b.fuse <= 0));
  if (!exploding.size) return;
  const at = new Map(bombs.map(b => [key(b.x, b.y), b]));
  const hits = new Map();

  // Set iteration visits newly triggered bombs exactly once. All rays use
  // the same blockers, even when another ray has already hit a block.
  for (const bomb of exploding) {
    hits.set(key(bomb.x, bomb.y), { x: bomb.x, y: bomb.y });
    for (const [dx, dy] of Object.values(directions)) {
      for (let d = 1; d <= players[bomb.owner].range; d++) {
        const x = bomb.x + dx * d;
        const y = bomb.y + dy * d;
        const cell = grid[y]?.[x];
        if (!cell || cell === '#') break;
        const id = key(x, y);
        hits.set(id, { x, y });
        if (cell === '+') break;
        if (at.has(id)) {
          exploding.add(at.get(id));
          break;
        }
      }
    }
  }
  state.bombs = bombs.filter(b => !exploding.has(b));
  state.blasts = [...hits.values()];
  for (const { x, y } of state.blasts) {
    if (grid[y][x] === '+') setCell(grid, x, y, '*');
  }
  for (const player of players) {
    if (hits.has(key(player.x, player.y))) player.alive = false;
  }
}

const copy = item => ({ ...item });

export function step(state, actions) {
  const next = {
    ...state, grid: state.grid.slice(), players: state.players.map(copy),
    bombs: state.bombs.map(copy), blasts: state.phase === 'over' ? state.blasts.map(copy) : [],
  };
  if (state.phase === 'over') return next;
  next.tick++;
  move(next, actions);
  for (const bomb of next.bombs) bomb.fuse--;
  next.players.forEach((player, owner) => {
    if (player.alive && actions[owner] === 'bomb' && !next.bombs.some(b => same(b, player))) {
      next.bombs.push({ x: player.x, y: player.y, fuse: FUSE, owner });
    }
  });
  detonate(next);

  const [a, b] = next.players;
  if (!a.alive || !b.alive || next.tick >= next.limit) {
    next.phase = 'over';
    if (a.alive !== b.alive) next.winner = a.alive ? 0 : 1;
  }
  return next;
}
