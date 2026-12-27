import assert from 'node:assert/strict';
import test from 'node:test';
import { create, step } from '../../core/index.mjs';
import { start } from '../start.mjs';

async function post(url, path, body) {
  const response = await fetch(`${url}/api/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  assert.equal(response.status, 200, `${path}: ${JSON.stringify(data)}`);
  return data;
}

async function readState(url, room, seat) {
  return post(url, 'state', { room, seat });
}

async function input(url, room, seat, seq, action) {
  return post(url, 'input', { room, seat, seq, action });
}

test('real loopback API: create, join, replay both seats, over and closed', async t => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const app = await start({ port: 0 });
  t.after(async () => {
    await app.close();
    t.mock.timers.reset();
  });

  const room0 = await post(app.url, 'create', {});
  assert.equal(room0.seat, 0);
  assert.deepEqual(await post(app.url, 'state', room0), { status: 'waiting', state: null });
  const room1 = await post(app.url, 'join', { room: room0.room });
  assert.deepEqual(room1, { room: room0.room, seat: 1 });
  assert.deepEqual(await readState(app.url, room0.room, 0), { status: 'play', state: create(1) });

  let expected = create(1);
  let seq = [0, 0];
  async function advance(actions) {
    for (let seat = 0; seat < 2; seat++) {
      seq[seat]++;
      await input(app.url, room0.room, seat, seq[seat], actions[seat]);
    }
    t.mock.timers.tick(100);
    expected = step(expected, actions);
    const [a, b] = await Promise.all([
      readState(app.url, room0.room, 0),
      readState(app.url, room0.room, 1),
    ]);
    assert.equal(a.status, expected.phase);
    assert.equal(b.status, expected.phase);
    assert.deepEqual(a.state, expected);
    assert.deepEqual(b.state, expected);
  }

  await advance(['right', 'left']);
  await advance(['bomb', 'idle']);
  for (let tick = 0; tick < 16; tick++) await advance(['idle', 'idle']);
  assert.equal(expected.phase, 'over');
  assert.equal(expected.winner, 1);

  const rejected = await fetch(`${app.url}/api/input`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ room: room0.room, seat: 0, seq: ++seq[0], action: 'up' }),
  });
  assert.equal(rejected.status, 409);
  assert.deepEqual(await rejected.json(), { error: 'not playing' });
  await post(app.url, 'leave', { room: room0.room, seat: 1 });
  for (const seat of [0, 1]) {
    assert.deepEqual(await readState(app.url, room0.room, seat), { status: 'closed', state: null });
  }
  await app.close();
});
