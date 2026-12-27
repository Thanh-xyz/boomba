import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import { isDeepStrictEqual } from 'node:util';
import { start } from '../../app/start.mjs';
import { replay } from '../../next-001c/core/replay.mjs';

// Never include a response body (even a malformed one) in assertion output.
function check(actual, expected, label) {
  assert.ok(isDeepStrictEqual(actual, expected), label);
}

async function parity(t, opening, owners, final, expectedPosts) {
  const frames = Array.from({ length: 17 }, (_, i) => opening[i] ?? ['idle', 'idle']);
  const trace = replay(1, frames);
  assert.equal(trace.length, 18);

  const clock = t.mock.timers;
  const posts = { create: 0, join: 0, input: 0, state: 0, leave: 0 };
  let app;
  let ticks = 0;
  async function post(path, body, status = 200) {
    const response = await fetch(`${app.url}/api/${path}`, {
      method: 'POST', redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    posts[path]++;
    assert.equal(response.status, status, path);
    return response.json().catch(() => assert.fail(`${path}: invalid JSON`));
  }

  clock.enable({ apis: ['setInterval'] });
  try {
    app = await start({ port: 0 });
    assert.match(app.url, /^http:\/\/127\.0\.0\.1:\d+$/);
    const a = await post('create', {});
    assert.ok(typeof a?.room === 'string' && a.room.trim().length > 0, 'create: room');
    check(a, { room: a.room, seat: 0 }, 'create: membership');
    const b = await post('join', { room: a.room });
    check(b, { room: a.room, seat: 1 }, 'join: membership');
    const members = [a, b];
    const seq = [0, 0];

    async function snapshot(tick) {
      const expected = trace[tick];
      assert.equal(expected.tick, tick);
      let state;
      for (const member of members) {
        const label = `seat ${member.seat}, tick ${tick}`;
        const reply = await post('state', member);
        check(reply?.state?.tick, tick, `${label}: HTTP tick`);
        check(reply, { status: expected.phase, state: expected }, `${label}: replay parity`);
        state = reply.state;
      }
      return state;
    }

    await snapshot(0);
    let last;
    for (const frame of frames) {
      for (const member of members) {
        const { seat } = member;
        const action = frame[seat];
        if (action === 'idle') continue;
        const ack = await post('input', { ...member, seq: ++seq[seat], action });
        check(ack, { ok: true }, `input ACK seat ${seat}, seq ${seq[seat]}`);
      }
      clock.tick(100);
      ticks++;
      last = await snapshot(ticks);
      if (ticks < 17) {
        check(last.phase, 'play', `play through tick ${ticks}`);
        check(last.players.map(p => p.alive), [true, true], `both alive at tick ${ticks}`);
        check(last.bombs.map(b => b.owner), owners, `bomb owners at tick ${ticks}`);
        check(last.blasts, [], `no early blast at tick ${ticks}`);
      }
    }

    assert.equal(ticks, 17);
    check(last.bombs, [], 'bombs consumed');
    assert.ok(last.blasts.length > 0, 'blast at tick 17');
    check({
      phase: last.phase,
      players: last.players.map(({ x, y, alive }) => [x, y, alive]),
    }, final, 'manual oracle: phase and players in seat order');

    if (last.phase === 'over') {
      const rejected = await post('input', { ...a, seq: ++seq[a.seat], action: 'right' }, 409);
      check(rejected, { error: 'not playing' }, 'fresh input after over');
      check(await snapshot(ticks), last, 'unchanged after rejection');
    }

    check(await post('leave', b), { ok: true }, 'leave ACK');
    for (const member of members) {
      check(await post('state', member), { status: 'closed', state: null }, `closed seat ${member.seat}`);
    }
    assert.deepEqual(posts, { create: 1, join: 1, ...expectedPosts, leave: 1 });
    const total = Object.values(posts).reduce((sum, n) => sum + n, 0);
    t.diagnostic(`POST ${total}: ${JSON.stringify(posts)}; ticks=${ticks}; last seq=${seq}`);
  } finally {
    try {
      await app?.close();
    } finally {
      clock.reset();
    }
  }
}

describe('Local replay / HTTP parity', { concurrency: false }, () => {
  test('P01 | A escapes its bomb, B moves, both still play after detonation', async t => {
    await parity(t, [
      ['bomb', 'idle'],
      ['right', 'left'],
      ['right', 'idle'],
      ['right', 'left'],
    ], [0], {
      phase: 'play', players: [[4, 1, true], [9, 7, true]],
    }, { input: 6, state: 38 });
  });

  test('P02 | both place bombs and stand still, over together at tick 17', async t => {
    await parity(t, [['bomb', 'bomb']], [0, 1], {
      phase: 'over', players: [[1, 1, false], [11, 7, false]],
    }, { input: 3, state: 40 });
  });
});
