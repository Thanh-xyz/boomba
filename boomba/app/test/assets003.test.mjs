import assert from 'node:assert/strict';
import test from 'node:test';
import { start } from '../start.mjs';

const assets = [
  ['/', 'client/index.html', 'text/html'],
  ['/client/style.css', 'client/style.css', 'text/css'],
  ...[
    'client/main.mjs', 'core/index.mjs', 'client/sync.mjs', 'client/hud.mjs',
    'client/practice.mjs', 'next-001c/client/result.mjs', 'next-001c/core/replay.mjs',
    'next-002/intent/intent.mjs', 'next-002/drill/drill.mjs',
  ].map(file => [`/${file}`, file, 'text/javascript']),
];

async function withApp(t, check, handle = (_req, res) => res.writeHead(404).end()) {
  const core = { create: t.mock.fn(), step: t.mock.fn() };
  const rooms = { handle: t.mock.fn(handle), tick: t.mock.fn(), close: t.mock.fn() };
  const server = { createRooms: () => rooms };
  const readAsset = t.mock.fn(async file => file.href);
  const app = await start({ port: 0, core, server, readAsset });
  try {
    await check(app.url, readAsset, rooms.handle);
  } finally {
    await app.close();
  }
  assert.equal(rooms.close.mock.callCount(), 1);
}

test('003: GET maps all eleven URLs to the expected files and UTF-8 MIME types', async t => {
  await withApp(t, async (url, readAsset, handle) => {
    assert.equal(new Set(assets.map(([path]) => path)).size, 11);
    for (const [path, file, mime] of assets) {
      const res = await fetch(url + path);
      assert.equal(res.status, 200, path);
      assert.equal(res.headers.get('content-type'), `${mime}; charset=utf-8`, path);
      assert.equal(await res.text(), new URL(`../../${file}`, import.meta.url).href, path);
    }
    assert.equal(readAsset.mock.callCount(), 11);
    assert.equal(handle.mock.callCount(), 0);
  });
});

test('003: unlisted paths and HEAD return 404 without reading files or calling rooms', async t => {
  await withApp(t, async (url, readAsset, handle) => {
    const denied = [
      '/client/', '/client/other.mjs', '/client/hud.mjs/', '/next-001c/client/',
      '/next-001c/client/transition.mjs', '/next-001c/core/', '/next-002/projection/project.mjs',
      '/next-002/intent/', '/next-002/drill/drill.test.mjs', '/app/CONTRACT.md',
    ];
    for (const path of denied) {
      const res = await fetch(url + path);
      assert.equal(res.status, 404, path);
      assert.deepEqual(await res.json(), { error: 'Not found' });
    }
    for (const [path] of assets) {
      const res = await fetch(url + path, { method: 'HEAD' });
      assert.equal(res.status, 404, path);
    }
    assert.equal(readAsset.mock.callCount(), 0);
    assert.equal(handle.mock.callCount(), 0);
  });
});

test('003: three lobby POSTs reach the handler with unchanged JSON bytes', async t => {
  const room = 'fixture';
  const calls = [
    ['/api/lobby/create', { seat: 1 }, { room, seat: 1 }],
    ['/api/lobby/join', { room, seat: 0 }, { room, seat: 0 }],
    ['/api/ready', { room, seat: 0, ready: false }, { ok: true }],
  ];
  const headers = { 'Content-Type': 'application/json' };
  const encode = value => JSON.stringify(value, null, 2);
  async function handle(req, res) {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const call = calls.find(([path]) => path === req.url);
    if (!call || req.method !== 'POST' || req.headers['content-type'] !== 'application/json'
        || !Buffer.concat(chunks).equals(Buffer.from(encode(call[1])))) {
      res.writeHead(400).end();
      return;
    }
    res.writeHead(200, headers).end(encode(call[2]));
  }
  await withApp(t, async (url, readAsset, handler) => {
    for (const [path, body, expected] of calls) {
      const res = await fetch(url + path, { method: 'POST', headers, body: encode(body) });
      assert.equal(res.status, 200, path);
      assert.equal(res.headers.get('content-type'), 'application/json', path);
      const matches = await res.text() === encode(expected);
      assert.equal(matches, true, `Response changed: ${path}`);
    }
    assert.equal(handler.mock.callCount(), 3);
    assert.equal(readAsset.mock.callCount(), 0);
  }, handle);
});
