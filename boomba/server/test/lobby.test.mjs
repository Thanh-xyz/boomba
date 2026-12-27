import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';
import { isDeepStrictEqual } from 'node:util';
import { createRooms } from '../index.mjs';

const waiting = (occupied, ready) => ({ status: 'waiting', state: null, lobby: { occupied, ready } });
const initial = { status: 'play', state: { phase: 'play', tick: 0 } };
const closed = { status: 'closed', state: null };

async function loopback(run, { failFirst = false, endAt = Infinity } = {}) {
  const seeds = [];
  const steps = [];
  const rooms = createRooms({
    create(seed) {
      seeds.push(seed);
      if (failFirst && seeds.length === 1) throw new Error('fixture failure');
      return { phase: 'play', tick: 0 };
    },
    step(state, pair) {
      steps.push([...pair]);
      const tick = state.tick + 1;
      return { phase: tick === endAt ? 'over' : 'play', tick, pair };
    },
  });
  const server = createServer(rooms.handle);
  try {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    const base = `http://127.0.0.1:${server.address().port}/api/`;
    async function post(route, data, expected = 200, options = {}) {
      const res = await fetch(base + route, {
        method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify(data), redirect: 'error', ...options,
      });
      const result = await res.json().catch(() => assert.fail('invalid JSON response'));
      // Keep membership values out of assertion diagnostics, including failures.
      assert.ok([expected].flat().includes(res.status), `${route}: HTTP ${res.status}`);
      assert.equal(res.headers.get('content-type'), 'application/json');
      assert.equal(res.headers.get('cache-control'), 'no-store');
      if (!res.ok) {
        assert.ok(typeof result.error === 'string' && isDeepStrictEqual(result, { error: result.error }));
      } else if (route.endsWith('create') || route.endsWith('join')) {
        const seat = route === 'create' ? 0 : route === 'join' ? 1 : data.seat;
        const room = route.endsWith('join') ? data.room : result.room;
        assert.ok(typeof room === 'string' && room.trim() && isDeepStrictEqual(result, { room, seat }));
      } else if (route !== 'state') {
        assert.ok(isDeepStrictEqual(result, { ok: true }));
      }
      return result;
    }
    async function snapshot(member, expected) {
      assert.ok(isDeepStrictEqual(await post('state', member), expected), 'unexpected state snapshot');
    }
    async function pair(seat) {
      const host = await post('lobby/create', { seat });
      const peer = await post('lobby/join', { room: host.room, seat: 1 - seat });
      return [host, peer];
    }
    const ready = (member, value = true, code) => post('ready', { ...member, ready: value }, code);
    function tick(count = 1) {
      for (let i = 0; i < count; i++) rooms.tick();
    }
    await run({ post, snapshot, pair, ready, tick, seeds, steps, close: rooms.close });
  } finally {
    rooms.close();
    await new Promise(resolve => server.close(resolve));
  }
}

test('seat 1 can wait ready alone; empty seat cannot act or read', () => loopback(async ctx => {
  const { post, ready, snapshot, tick, seeds, steps } = ctx;
  const host = await post('lobby/create', { seat: 1 });
  const empty = { room: host.room, seat: 0 };
  await snapshot(host, waiting([false, true], [false, false]));
  await ready(host);
  await ready(host);
  await ready(empty, true, 409);
  await post('state', empty, 409);
  await post('leave', empty, 409);
  await post('input', { ...host, seq: 1, action: 'bomb' }, 409);
  tick(599);
  await snapshot(host, waiting([false, true], [false, true]));
  await post('lobby/join', empty);
  tick();
  await snapshot(empty, waiting([true, true], [false, true]));
  assert.deepEqual([seeds, steps], [[], []]);
  await ready(empty);
  await snapshot(host, initial);
  assert.deepEqual(seeds, [1]);
}));

test('one concurrent join wins; ready can be cancelled without toggling', () => loopback(async ctx => {
  const { post, snapshot, ready, seeds, tick, steps } = ctx;
  const host = await post('lobby/create', { seat: 0 });
  await snapshot(host, waiting([true, false], [false, false]));
  await post('lobby/join', host, 409);
  const peer = { room: host.room, seat: 1 };
  const compete = () => post('lobby/join', peer, [200, 409]);
  const results = await Promise.all([compete(), compete()]);
  assert.equal(results.filter(result => !Object.hasOwn(result, 'error')).length, 1);
  await ready(host);
  await snapshot(peer, waiting([true, true], [true, false]));
  await ready(host, false);
  await ready(host, false);
  await ready(peer);
  tick();
  await snapshot(host, waiting([true, true], [false, true]));
  assert.deepEqual([seeds, steps], [[], []]);
  await ready(host);
  await snapshot(peer, initial);
  assert.deepEqual(seeds, [1]);
}));

test('concurrent ready on opposite seats starts exactly once at tick zero', () => loopback(async ctx => {
  const { pair, post, ready, snapshot, seeds, steps } = ctx;
  const [a, b] = await pair(1);
  await Promise.all([ready(a), ready(b)]);
  await ready(a, false, 409);
  await ready(b, true, 409);
  await post('lobby/join', b, 409);
  await snapshot(a, initial);
  await snapshot(b, initial);
  assert.deepEqual([seeds, steps], [[1], []]);
}));

test('concurrent duplicates for the final seat cannot restart play', () => loopback(async ctx => {
  const { pair, ready, snapshot, seeds } = ctx;
  const [a, b] = await pair(0);
  await ready(b);
  const finish = () => ready(a, true, [200, 409]);
  const results = await Promise.all([finish(), finish()]);
  assert.equal(results.filter(result => result.ok).length, 1);
  await snapshot(a, initial);
  assert.deepEqual(seeds, [1]);
}));

test('core creation failure preserves occupancy and the first ready flag only', () => loopback(async ctx => {
  const { pair, ready, snapshot, seeds, steps, tick, post } = ctx;
  const [a, b] = await pair(0);
  await ready(a);
  const error = await ready(b, true, 500);
  assert.ok(isDeepStrictEqual(error, { error: 'core unavailable' }));
  await post('input', { ...b, seq: 1, action: 'up' }, 409);
  tick();
  await snapshot(b, waiting([true, true], [true, false]));
  await ready(a);
  assert.deepEqual([seeds, steps], [[1], []]);
  await ready(b);
  await snapshot(a, initial);
  assert.deepEqual(seeds, [1, 1]);
}, { failFirst: true }));

test('quick and lobby share identifiers but never admissions or ready state', () => loopback(async ctx => {
  const { post, snapshot, ready, seeds, tick } = ctx;
  const quick = await post('create', {});
  const host = await post('lobby/create', { seat: 0 });
  assert.ok(quick.room !== host.room);
  await post('join', { room: host.room }, 409);
  await post('lobby/join', { room: quick.room, seat: 1 }, 409);
  await ready(quick, true, 409);
  await ready(host);
  await snapshot(quick, { status: 'waiting', state: null });
  const peer = await post('join', { room: quick.room });
  await snapshot(peer, initial);
  tick();
  await snapshot(host, waiting([true, false], [true, false]));
  assert.deepEqual(seeds, [1]);
}));

test('exact schemas, MIME, UTF-8, byte limit and unknown room handling', () => loopback(async ({ post }) => {
  for (const seat of [undefined, null, false, 2, -1, 0.5, '1']) {
    await post('lobby/create', { seat }, 400);
  }
  await post('lobby/create', { seat: 1, ready: true }, 400);
  await post('lobby/create', { seat: 1 }, 415, { headers: { 'Content-Type': 'text/plain' } });
  await post('lobby/create', {}, 400, { body: Buffer.of(0xff) });
  const body = JSON.stringify({ seat: 1 }).padEnd(1024);
  await post('lobby/create', { seat: 1 }, 413, { body: body + ' ' });
  const host = await post('lobby/create', { seat: 1 }, 200, { body });
  await post('lobby/join', { room: host.room }, 400);
  await post('lobby/join', { ...host, seat: '0' }, 400);
  await post('lobby/join', { ...host, extra: false }, 400);
  await post('lobby/join', { seat: 0, room: ' ' }, 400);
  await post('lobby/join', { seat: 0, room: 'unknown' }, 404);
  await post('ready', { ...host, room: 'unknown', ready: true }, 404);
  for (const ready of [undefined, null, 0, 1, 'false', [], {}]) {
    await post('ready', { ...host, ready }, 400);
  }
  await post('ready', { ...host, ready: true, extra: 0 }, 400);
  await post('ready', { ...host, ready: false }, 415, { headers: {} });
  await post('ready', { ...host, ready: true }, 405, { method: 'PUT' });
}));

test('input starts at one per seat and room, applies once in seat order', () => loopback(async ctx => {
  const { pair, ready, post, tick, snapshot, seeds } = ctx;
  const [a, b] = await pair(1);
  const [c, d] = await pair(0);
  assert.ok(a.room !== c.room);
  const input = (member, seq, action, code) => post('input', { ...member, seq, action }, code);
  await ready(a);
  await input(a, 1, 'up', 409);
  await snapshot(c, waiting([true, true], [false, false]));
  await ready(b);
  await ready(d);
  await ready(c);
  assert.deepEqual(seeds, [1, 1]);
  await input(a, 2, 'right', 409);
  await input(a, 1, 'left');
  await input(a, 1, 'idle', 409);
  await input(b, 1, 'down');
  await input(b, 3, 'bomb');
  await input(b, 2, 'up', 409);
  await input(c, 1, 'up');
  tick();
  await snapshot(a, { status: 'play', state: { phase: 'play', tick: 1, pair: ['bomb', 'left'] } });
  await snapshot(d, { status: 'play', state: { phase: 'play', tick: 1, pair: ['up', 'idle'] } });
  tick();
  await snapshot(b, { status: 'play', state: { phase: 'play', tick: 2, pair: ['idle', 'idle'] } });
}));

test('over stays readable by a slow peer until explicit leave', () => loopback(async ctx => {
  const { pair, ready, post, tick, snapshot, steps } = ctx;
  const [a, b] = await pair(1);
  await ready(b);
  await ready(a);
  tick();
  const final = { status: 'over', state: { phase: 'over', tick: 1, pair: ['idle', 'idle'] } };
  await snapshot(a, final);
  await post('input', { ...b, seq: 1, action: 'bomb' }, 409);
  await ready(b, true, 409);
  tick(599);
  await snapshot(b, final);
  assert.equal(steps.length, 1);
  await post('leave', a);
  await snapshot(b, closed);
}, { endAt: 1 }));

test('leave clears waiting and playing rooms, including pending input; closed expires', () => loopback(async ctx => {
  const { pair, ready, post, tick, snapshot, steps } = ctx;
  const [a, b] = await pair(1);
  await ready(a);
  await post('leave', a);
  await snapshot(b, closed);
  await ready(b, true, 409);
  await post('lobby/join', a, 409);
  const [c, d] = await pair(0);
  await ready(c);
  await ready(d);
  await post('input', { ...c, seq: 1, action: 'left' });
  await post('leave', d);
  tick(599);
  await snapshot(c, closed);
  assert.deepEqual(steps, []);
  tick();
  await post('state', b, 404);
  await post('state', c, 404);
}));

test('ready refreshes waiting age; idle play expires before step 600; close is terminal', () => loopback(async ctx => {
  const { pair, ready, post, tick, steps, close } = ctx;
  const host = await post('lobby/create', { seat: 1 });
  tick(599);
  await ready(host);
  const [a, b] = await pair(0);
  await ready(a);
  await ready(b);
  tick(599);
  await post('lobby/join', host, 409);
  tick();
  await post('state', host, 404);
  await post('state', a, 404);
  assert.equal(steps.length, 599);
  const [c, d] = await pair(1);
  await ready(c);
  await ready(d);
  close();
  tick();
  assert.equal(steps.length, 599);
  await post('state', c, 503);
  await post('lobby/create', { seat: 0 }, 503);
}));
