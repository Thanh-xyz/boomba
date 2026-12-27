import assert from 'node:assert/strict';
import test from 'node:test';
import { start } from '../../app/start.mjs';

async function openRoom(t) {
  const clock = t.mock.timers;
  clock.enable({ apis: ['setInterval'] });
  let app;
  t.after(async () => {
    try {
      await app?.close();
    } finally {
      clock.reset();
    }
  });
  app = await start({ port: 0 });
  assert.match(app.url, /^http:\/\/127\.0\.0\.1:\d+$/);

  const posts = { create: 0, join: 0, input: 0, state: 0, leave: 0 };
  const sequences = [];
  async function post(path, body, expected = 200) {
    posts[path]++;
    if (path === 'input') sequences.push(body.seq);
    const response = await fetch(`${app.url}/api/${path}`, {
      method: 'POST',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    assert.equal(response.status, expected, path);
    return data;
  }

  const a = await post('create', {});
  assert.equal(a.seat, 0);
  assert.ok(typeof a.room === 'string' && a.room.length > 0);
  const b = await post('join', { room: a.room });
  assert.equal(b.seat, 1);
  assert.ok(b.room === a.room);

  async function snapshot(tick) {
    const [own, peer] = await Promise.all([post('state', a), post('state', b)]);
    assert.equal(own.status, 'play');
    assert.equal(own.state.phase, 'play');
    assert.equal(own.state.tick, tick);
    assert.equal(peer.state.tick, tick);
    assert.deepEqual(own, peer);
    return own.state;
  }

  async function finish(expectedStates) {
    assert.deepEqual(await post('leave', b), { ok: true });
    for (const seat of [a, b]) {
      assert.deepEqual(await post('state', seat), { status: 'closed', state: null });
    }
    assert.deepEqual(posts, { create: 1, join: 1, input: 2, state: expectedStates, leave: 1 });
    t.diagnostic(`POST ${Object.values(posts).reduce((n, count) => n + count)}: ${JSON.stringify(posts)}; seq=${sequences}`);
  }

  return {
    input: (seq, action, status) => post('input', { ...a, seq, action }, status),
    tick: () => clock.tick(100),
    snapshot, sequences, finish,
  };
}

function movedRight(initial) {
  const [a, b] = initial.players;
  return [{ ...a, x: a.x + 1 }, b];
}

test('R01 | withheld ACK, state-only resync, idle, fresh seq 2', async t => {
  const room = await openRoom(t);
  const initial = await room.snapshot(0);

  // Transport consumes and checks the real response. Seat logic never sees ACK 1.
  async function transport(seq, action) {
    const ack = await room.input(seq, action);
    assert.deepEqual(ack, { ok: true });
    if (seq !== 1) return ack;
  }

  let lastSent = 0;
  let mode = 'ready';
  async function command(action) {
    if (mode !== 'ready') return 'locked';
    mode = 'pending';
    const ack = await transport(++lastSent, action);
    mode = ack?.ok ? 'ready' : 'unknown';
    return mode;
  }
  async function resync(tick) {
    assert.equal(mode, 'unknown');
    const state = await room.snapshot(tick);
    mode = 'ready';
    return state;
  }

  const first = command('right');
  assert.equal(await command('left'), 'locked');
  assert.equal(await first, 'unknown');
  assert.equal(await command('left'), 'locked');
  assert.deepEqual(await room.snapshot(0), initial); // Observer only; no clock advance.

  room.tick();
  const synced = await resync(1);
  assert.deepEqual(synced.players, movedRight(initial));
  room.tick();
  const idle = await room.snapshot(2);
  assert.deepEqual(idle.players, synced.players);
  assert.deepEqual(room.sequences, [1]);

  assert.equal(await command('left'), 'ready');
  assert.deepEqual(await room.snapshot(2), idle);
  room.tick();
  assert.deepEqual((await room.snapshot(3)).players, initial.players);
  assert.deepEqual(room.sequences, [1, 2]);
  await room.finish(14);
});

test('R02 | duplicate seq 1 after a tick returns 409 and adds no move', async t => {
  const room = await openRoom(t);
  const initial = await room.snapshot(0);
  assert.deepEqual(await room.input(1, 'right'), { ok: true });
  room.tick();
  const moved = await room.snapshot(1);
  assert.deepEqual(moved.players, movedRight(initial));

  assert.deepEqual(await room.input(1, 'right', 409), { error: 'invalid sequence' });
  room.tick();
  assert.deepEqual((await room.snapshot(2)).players, moved.players);
  assert.deepEqual(room.sequences, [1, 1]);
  await room.finish(8);
});
