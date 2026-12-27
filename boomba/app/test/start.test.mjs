import assert from 'node:assert/strict';
import { Server } from 'node:http';
import test from 'node:test';
import { start } from '../start.mjs';

const files = [
  ['/', 'client/index.html', 'text/html'],
  ['/client/style.css', 'client/style.css', 'text/css'],
  ['/client/main.mjs', 'client/main.mjs', 'text/javascript'],
  ['/core/index.mjs', 'core/index.mjs', 'text/javascript'],
];

function fixture(t, handle = t.mock.fn()) {
  const core = { create: t.mock.fn(), step: t.mock.fn() };
  const rooms = { handle, tick: t.mock.fn(), close: t.mock.fn() };
  const server = { createRooms: t.mock.fn(() => rooms) };
  const readAsset = t.mock.fn(async url => url.href);
  async function open(port = 0) {
    const app = await start({ port, core, server, readAsset });
    t.after(app.close);
    return app;
  }
  return { open, core, server, rooms, readAsset };
}

test('fresh import does not listen, start a clock or register signal handlers', async t => {
  const listen = t.mock.method(Server.prototype, 'listen', () => assert.fail('listen'));
  const clock = t.mock.method(globalThis, 'setInterval', () => assert.fail('timer'));
  const signals = () => ['SIGINT', 'SIGTERM'].map(name => process.listenerCount(name));
  const before = signals();
  const mod = await import('../start.mjs?import-only');
  assert.equal(typeof mod.start, 'function');
  assert.equal(listen.mock.callCount(), 0);
  assert.equal(clock.mock.callCount(), 0);
  assert.deepEqual(signals(), before);
});

test('port 0 gives a loopback origin; GET uses only the four mapped files and MIME types', async t => {
  const { open, readAsset } = fixture(t);
  const { url } = await open();
  assert.match(url, /^http:\/\/127\.0\.0\.1:[1-9]\d*$/);
  for (const [path, file, mime] of files) {
    const res = await fetch(url + path);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), `${mime}; charset=utf-8`);
    assert.equal(await res.text(), new URL(`../../${file}`, import.meta.url).href);
  }
  assert.equal(readAsset.mock.callCount(), files.length);
});

test('other paths and non-GET static requests return 404 without reading anything', async t => {
  const { open, rooms, readAsset } = fixture(t);
  const { url } = await open();
  for (const [path, method] of [
    ['/client/index.html', 'GET'], ['/server/index.mjs', 'GET'], ['/api', 'GET'],
    ['/app/start.mjs', 'GET'], ['/client/', 'GET'], ['/core/index.mjs/', 'GET'],
    ['/', 'POST'], ['/client/main.mjs', 'HEAD'],
  ]) {
    const res = await fetch(url + path, { method });
    assert.equal(res.status, 404, `${method} ${path}`);
    if (method !== 'HEAD') assert.deepEqual(await res.json(), { error: 'Not found' });
  }
  assert.equal(readAsset.mock.callCount(), 0);
  assert.equal(rooms.handle.mock.callCount(), 0);
});

test('injects core functions and forwards API requests and async responses intact', async t => {
  const { open, core, server, readAsset } = fixture(t, async (req, res) => {
    let json = '';
    for await (const chunk of req) json += chunk;
    res.writeHead(202, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify([req.method, req.url, JSON.parse(json)]));
  });
  const { url } = await open();
  assert.equal(server.createRooms.mock.callCount(), 1);
  assert.deepEqual(server.createRooms.mock.calls[0].arguments, [core]);
  const seat = { room: 'A', seat: 1 };
  for (const [endpoint, body] of [
    ['create', {}], ['join', { room: 'A' }], ['input', { ...seat, seq: 1, action: 'up' }],
    ['state', seat], ['leave', seat],
  ]) {
    const path = `/api/${endpoint}`;
    const res = await fetch(url + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    assert.equal(res.status, 202);
    assert.deepEqual(await res.json(), ['POST', path, body]);
  }
  assert.equal(readAsset.mock.callCount(), 0);
});

test('async API failure becomes a JSON error', async t => {
  const { open } = fixture(t, async () => { throw new Error('fixture failure'); });
  const { url } = await open();
  const res = await fetch(`${url}/api/state`, { method: 'POST', body: '{}' });
  assert.equal(res.status, 500);
  assert.deepEqual(await res.json(), { error: 'Internal server error' });
});

test('100 ms clock, concurrent close, room cleanup and port reuse', async t => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const { open, rooms } = fixture(t);
  const { url, close } = await open();
  t.mock.timers.tick(99);
  assert.equal(rooms.tick.mock.callCount(), 0);
  t.mock.timers.tick(1);
  assert.equal(rooms.tick.mock.callCount(), 1);
  t.mock.timers.tick(200);
  assert.equal(rooms.tick.mock.callCount(), 3);
  await Promise.all([close(), close()]);
  t.mock.timers.tick(500);
  assert.equal(rooms.tick.mock.callCount(), 3);
  assert.equal(rooms.close.mock.callCount(), 1);
  const next = await fixture(t).open(Number(new URL(url).port));
  assert.equal(next.url, url);
});

test('failed listen cleans up the new rooms without closing the first server', async t => {
  const { url } = await fixture(t).open();
  const other = fixture(t);
  await assert.rejects(other.open(Number(new URL(url).port)), { code: 'EADDRINUSE' });
  assert.equal(other.rooms.close.mock.callCount(), 1);
  assert.equal((await fetch(url)).status, 200);
});
