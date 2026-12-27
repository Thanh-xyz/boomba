import { createServer } from 'node:http';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRooms } from '../index.mjs';

async function loopback(run, endAt = Infinity) {
  const seeds = [];
  const steps = [];
  const { handle, tick, close } = createRooms({
    create(seed) {
      seeds.push(seed);
      return Object.freeze({ phase: 'play', n: 0 });
    },
    step(state, pair) {
      steps.push(pair);
      const n = state.n + 1;
      return Object.freeze({ phase: n === endAt ? 'over' : 'play', n, pair: Object.freeze(pair) });
    },
  });
  const server = createServer(handle);
  try {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    const base = `http://127.0.0.1:${server.address().port}/api/`;
    function client() {
      return async (route, data, expected = 200, options = {}) => {
        const res = await fetch(base + route, {
          method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
          body: JSON.stringify(data), ...options,
        });
        const result = await res.json();
        assert.ok([expected].flat().includes(res.status), `${route}: ${res.status} ${JSON.stringify(result)}`);
        if (!res.ok) assert.equal(typeof result.error, 'string');
        return result;
      };
    }
    await run({ a: client(), b: client(), tick, close, seeds, steps });
  } finally {
    close();
    await new Promise(resolve => server.close(resolve));
  }
}

test('waiting, one concurrent join wins, rooms stay independent', () => loopback(async ({ a, b, tick, seeds, steps }) => {
  const host = await a('create', {});
  const { room } = host;
  assert.equal(typeof room, 'string');
  assert.equal(host.seat, 0);
  assert.deepEqual(await a('state', host), { status: 'waiting', state: null });
  await b('state', { room, seat: 1 }, 409);
  await a('input', { ...host, seq: 1, action: 'up' }, 409);
  tick();
  assert.deepEqual([seeds, steps], [[], []]);
  const results = await Promise.all([a, b].map(post => post('join', { room }, [200, 409])));
  assert.deepEqual(results.filter(x => !x.error), [{ room, seat: 1 }]);
  const other = await b('create', {});
  assert.notEqual(other.room, room);
  await a('join', { room: other.room });
  assert.deepEqual(seeds, [1, 1]);
  await a('input', { ...host, seq: 1, action: 'left' });
  tick();
  assert.deepEqual(steps, [['left', 'idle'], ['idle', 'idle']]);
  assert.deepEqual((await b('state', other)).state.pair, ['idle', 'idle']);
}));

test('per-seat sequence, latest action, idle reset, synchronized snapshots and frozen over', () => loopback(async ({ a, b, tick, steps }) => {
  const host = await a('create', {});
  const guest = await b('join', { room: host.room });
  const input = (seq, action, code) => a('input', { ...host, seq, action }, code);
  await input(2, 'up', 409);
  assert.deepEqual(await input(1, 'down'), { ok: true });
  await input(3, 'right');
  await input(3, 'idle', 409);
  await input(2, 'up', 409);
  await b('input', { ...guest, seq: 1, action: 'bomb' });
  assert.deepEqual(steps, []);
  tick();
  const snap = await a('state', host);
  assert.deepEqual(snap, { status: 'play', state: { phase: 'play', n: 1, pair: ['right', 'bomb'] } });
  assert.deepEqual(await b('state', guest), snap);
  await input(1, 'idle', 409);
  tick();
  await input(4, 'up', 409);
  tick();
  assert.deepEqual(steps, [['right', 'bomb'], ['idle', 'idle']]);
  assert.deepEqual(await b('state', guest), { status: 'over', state: { phase: 'over', n: 2, pair: ['idle', 'idle'] } });
}, 2));

test('JSON, exact schemas, request limits and routing errors', () => loopback(async ({ a }) => {
  await a('missing', {}, 404);
  await a('create', undefined, 405, { method: 'GET' });
  await a('create', {}, 415, { headers: {} });
  await a('create', {}, 400, { body: '{' });
  await a('create', {}, 413, { body: ' '.repeat(1023) + '{}' });
  async function* chunks() { yield ' '.repeat(1024); yield '{}'; }
  await a('create', {}, 413, { body: chunks(), duplex: 'half' });
  for (const value of [null, [], 1, { seat: 0 }]) await a('create', value, 400);
  await a('join', { room: 1 }, 400);
  await a('join', { room: 'unknown' }, 404);
  const host = await a('create', {});
  await a('join', { room: host.room });
  for (const invalid of [{ seat: 2 }, { seat: '0' }, { seq: 0 }, { seq: 1.5 }, { seq: 2 ** 53 },
    { action: 'jump' }, { action: undefined }, { state: {} }]) {
    await a('input', { ...host, seq: 1, action: 'idle', ...invalid }, 400);
  }
  await a('input', { ...host, seq: 1, action: 'idle' });
}));

test('core activity alone does not keep an abandoned match alive', () => loopback(async ({ a, b, tick, steps }) => {
  const host = await a('create', {});
  await b('join', { room: host.room });
  for (let i = 0; i < 600; i++) tick();
  await a('state', host, 404);
  tick();
  assert.equal(steps.length, 599);
}));

test('leave notifies peer, expiry uses ticks, shutdown is terminal', () => loopback(async ({ a, b, tick, close, steps }) => {
  const host = await a('create', {});
  const guest = await b('join', { room: host.room });
  assert.deepEqual(await b('leave', guest), { ok: true });
  assert.deepEqual(await a('state', host), { status: 'closed', state: null });
  await a('join', { room: host.room }, 409);
  const waiting = await a('create', {});
  const live = await b('create', {});
  await a('join', { room: live.room });
  for (let i = 0; i < 599; i++) tick();
  assert.equal(steps.length, 599);
  await a('state', host);
  await b('state', live);
  tick();
  await a('state', host, 404);
  await a('state', waiting, 404);
  assert.equal((await b('state', live)).state.n, 600);
  close();
  tick();
  assert.equal(steps.length, 600);
  await a('create', {}, 503);
}));
