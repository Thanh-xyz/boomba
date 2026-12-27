import { createServer } from 'node:http';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRooms } from '../index.mjs';

async function withRooms(run, phase = 'play') {
  const { handle, tick, close } = createRooms({
    create() {
      return Object.freeze({ phase, n: 0 });
    },
    step(state, pair) {
      return Object.freeze({ phase: state.phase, n: state.n + 1, pair: Object.freeze([...pair]) });
    },
  });
  const server = createServer(handle);
  try {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    const base = `http://127.0.0.1:${server.address().port}/api/`;
    async function post(route, body, expected = 200) {
      const response = await fetch(base + route, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      assert.equal(response.status, expected, `${route}: ${JSON.stringify(result)}`);
      if (!response.ok) assert.equal(typeof result.error, 'string');
      return result;
    }
    await run({ post, tick, close });
  } finally {
    close();
    await new Promise(resolve => server.close(resolve));
  }
}

test('rooms expire at tick 600 according to their own age', () => withRooms(async ({ post, tick }) => {
  const older = await post('create', {});
  tick();
  const younger = await post('create', {});

  for (let i = 0; i < 598; i++) tick();
  assert.deepEqual(await post('state', older), { status: 'waiting', state: null });
  tick();
  assert.deepEqual(await post('state', younger), { status: 'waiting', state: null });

  for (let i = 0; i < 599; i++) tick();
  await post('state', older, 404);
  assert.deepEqual(await post('state', younger), { status: 'waiting', state: null });
  for (let i = 0; i < 600; i++) tick();
  await post('state', younger, 404);
}));

test('state reads renew waiting and over rooms but never renew closed rooms', () => withRooms(async ({ post, tick }) => {
  const waiting = await post('create', {});
  const overHost = await post('create', {});
  const overGuest = await post('join', { room: overHost.room });
  const closedHost = await post('create', {});
  await post('leave', closedHost);

  assert.deepEqual(await post('state', overGuest), {
    status: 'over', state: { phase: 'over', n: 0 },
  });
  for (let i = 0; i < 599; i++) tick();
  assert.deepEqual(await post('state', waiting), { status: 'waiting', state: null });
  assert.deepEqual((await post('state', overGuest)).status, 'over');
  assert.deepEqual(await post('state', closedHost), { status: 'closed', state: null });
  tick();
  await post('state', closedHost, 404);

  for (let i = 0; i < 598; i++) tick();
  assert.deepEqual((await post('state', waiting)).status, 'waiting');
  assert.deepEqual((await post('state', overGuest)).status, 'over');
  for (let i = 0; i < 599; i++) tick();
  assert.deepEqual((await post('state', waiting)).status, 'waiting');
  assert.deepEqual((await post('state', overGuest)).status, 'over');
  for (let i = 0; i < 600; i++) tick();
  await post('state', waiting, 404);
  await post('state', overGuest, 404);
}, 'over'));

test('leave discards pending input before another room is stepped', () => withRooms(async ({ post, tick }) => {
  const oldHost = await post('create', {});
  const oldGuest = await post('join', { room: oldHost.room });
  await post('input', { ...oldHost, seq: 1, action: 'right' });
  assert.deepEqual(await post('leave', oldGuest), { ok: true });
  assert.deepEqual(await post('state', oldHost), { status: 'closed', state: null });

  const newHost = await post('create', {});
  await post('join', { room: newHost.room });
  tick();
  assert.deepEqual((await post('state', newHost)).state.pair, ['idle', 'idle']);
  await post('input', { ...oldHost, seq: 2, action: 'left' }, 409);
}));
