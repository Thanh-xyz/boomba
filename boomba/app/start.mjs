import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const assets = new Map([
  ['/', ['../client/index.html', 'text/html']],
  ['/client/style.css', ['../client/style.css', 'text/css']],
  ['/client/main.mjs', ['../client/main.mjs', 'text/javascript']],
  ['/core/index.mjs', ['../core/index.mjs', 'text/javascript']],
  ['/client/sync.mjs', ['../client/sync.mjs', 'text/javascript']],
  ['/client/hud.mjs', ['../client/hud.mjs', 'text/javascript']],
  ['/client/practice.mjs', ['../client/practice.mjs', 'text/javascript']],
  ['/next-001c/client/result.mjs', ['../next-001c/client/result.mjs', 'text/javascript']],
  ['/next-001c/core/replay.mjs', ['../next-001c/core/replay.mjs', 'text/javascript']],
  ['/next-002/intent/intent.mjs', ['../next-002/intent/intent.mjs', 'text/javascript']],
  ['/next-002/drill/drill.mjs', ['../next-002/drill/drill.mjs', 'text/javascript']],
]);

function fail(res, code, error) {
  if (res.headersSent) return res.destroy();
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify({ error }));
}

export async function start({ port = 0, core, server, readAsset = readFile } = {}) {
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new RangeError('Expected a numeric TCP port');
  }
  const { create, step } = core ?? await import('../core/index.mjs');
  const { createRooms } = server ?? await import('../server/index.mjs');
  const rooms = createRooms({ create, step });
  const http = createServer(async (req, res) => {
    try {
      const path = req.url.split('?', 1)[0];
      if (path.startsWith('/api/')) {
        await rooms.handle(req, res);
        return;
      }
      const asset = assets.get(path);
      if (req.method !== 'GET' || !asset) return fail(res, 404, 'Not found');
      const [file, mime] = asset;
      const body = await readAsset(new URL(file, import.meta.url));
      res.writeHead(200, { 'Content-Type': `${mime}; charset=utf-8` });
      res.end(body);
    } catch {
      fail(res, 500, 'Internal server error');
    }
  });

  try {
    http.listen(port, '127.0.0.1');
    await once(http, 'listening');
  } catch (error) {
    await rooms.close();
    throw error;
  }
  const timer = setInterval(() => rooms.tick(), 100);
  let closing;
  async function stop() {
    clearInterval(timer);
    const stopped = new Promise(resolve => http.close(resolve));
    http.closeAllConnections();
    await stopped;
    await rooms.close();
  }
  return {
    url: `http://127.0.0.1:${http.address().port}`,
    close: () => closing ??= stop(),
  };
}

if (import.meta.main) {
  const { url, close } = await start();
  process.once('SIGINT', close);
  process.once('SIGTERM', close);
  console.log(url);
}
