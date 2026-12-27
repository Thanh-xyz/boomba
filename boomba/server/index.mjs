// Trusted loopback demo only. A seat is an index, not an identity.
const BODY_LIMIT = 1024;
const IDLE_TICKS = 600;
const actions = new Set(['idle', 'up', 'down', 'left', 'right', 'bomb']);
const schemas = new Map([
  ['/api/create', []],
  ['/api/join', ['room']],
  ['/api/lobby/create', ['seat']],
  ['/api/lobby/join', ['room', 'seat']],
  ['/api/ready', ['room', 'seat', 'ready']],
  ['/api/input', ['room', 'seat', 'seq', 'action']],
  ['/api/leave', ['room', 'seat']],
  ['/api/state', ['room', 'seat']],
]);

function valid(body, keys) {
  return body !== null && typeof body === 'object' && !Array.isArray(body)
    && Object.keys(body).length === keys.length && keys.every(k => Object.hasOwn(body, k))
    && (!keys.includes('room') || (typeof body.room === 'string' && body.room.trim() !== ''))
    && (!keys.includes('seat') || body.seat === 0 || body.seat === 1)
    && (!keys.includes('ready') || typeof body.ready === 'boolean')
    && (!keys.includes('seq') || (Number.isSafeInteger(body.seq) && body.seq >= 1 && actions.has(body.action)));
}

function send(res, code, data) {
  const json = JSON.stringify(data);
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(json);
}

export function createRooms({ create, step }) {
  const rooms = new Map();
  let next = 1;
  let stopped = false;

  function start(r) {
    // Publish the transition only after synchronous core creation succeeds.
    let state;
    try {
      state = create(1);
    } catch {
      return false;
    }
    r.status = state.phase === 'over' ? 'over' : 'play';
    r.state = state;
    r.idle = 0;
    delete r.lobby;
    return true;
  }

  async function handle(req, res) {
    function fail(code, error) {
      req.resume();
      send(res, code, { error });
    }
    const keys = schemas.get(req.url);
    if (!keys) return fail(404, 'unknown route');
    if (req.method !== 'POST') return fail(405, 'POST required');
    if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return fail(415, 'JSON required');
    }
    if (Number(req.headers['content-length']) > BODY_LIMIT) return fail(413, 'body too large');
    let body;
    try {
      const chunks = [];
      let bytes = 0;
      for await (const chunk of req.iterator({ destroyOnReturn: false })) {
        bytes += chunk.length;
        if (bytes > BODY_LIMIT) return fail(413, 'body too large');
        chunks.push(chunk);
      }
      body = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)));
    } catch {
      return fail(400, 'invalid JSON');
    }
    if (stopped) return fail(503, 'stopped');
    if (!valid(body, keys)) return fail(400, 'invalid fields');

    const { room, seat, ready, seq, action } = body;
    if (req.url === '/api/create' || req.url === '/api/lobby/create') {
      const id = String(next++);
      const entry = { status: 'waiting', state: null, idle: 0, seq: [0, 0], pending: ['idle', 'idle'] };
      if (req.url === '/api/lobby/create') {
        entry.lobby = { occupied: [seat === 0, seat === 1], ready: [false, false] };
      }
      rooms.set(id, entry);
      return send(res, 200, { room: id, seat: entry.lobby ? seat : 0 });
    }
    const r = rooms.get(room);
    if (!r) return fail(404, 'unknown room');
    const { lobby } = r;
    if (req.url === '/api/join') {
      if (r.status !== 'waiting' || lobby) return fail(409, 'not available');
      if (!start(r)) return fail(500, 'core unavailable');
      return send(res, 200, { room, seat: 1 });
    }
    if (req.url === '/api/lobby/join') {
      if (!lobby || lobby.occupied[seat]) return fail(409, 'not available');
      lobby.occupied[seat] = true;
      r.idle = 0;
      return send(res, 200, { room, seat });
    }
    if (r.status === 'waiting' && (lobby ? !lobby.occupied[seat] : seat === 1)) {
      return fail(409, 'empty seat');
    }
    if (req.url === '/api/state') {
      if (r.status !== 'closed') r.idle = 0;
      return send(res, 200, { status: r.status, state: r.state, lobby });
    }
    if (r.status === 'closed') return fail(409, 'closed');
    if (req.url === '/api/ready') {
      if (!lobby) return fail(409, 'not waiting in lobby');
      // Only occupied seats can set ready. Leave both flags intact on failure.
      if (ready && lobby.ready[1 - seat]) {
        if (!start(r)) return fail(500, 'core unavailable');
      } else {
        lobby.ready[seat] = ready;
        r.idle = 0;
      }
    } else if (req.url === '/api/leave') {
      rooms.set(room, { status: 'closed', state: null, idle: 0 });
    } else {
      if (r.status !== 'play') return fail(409, 'not playing');
      if (seq <= r.seq[seat] || (!r.seq[seat] && seq !== 1)) return fail(409, 'invalid sequence');
      r.seq[seat] = seq;
      r.pending[seat] = action;
      r.idle = 0;
    }
    send(res, 200, { ok: true });
  }

  function tick() {
    for (const [id, r] of rooms) {
      if (++r.idle >= IDLE_TICKS) {
        rooms.delete(id);
      } else if (r.status === 'play') {
        r.state = step(r.state, r.pending);
        r.pending = ['idle', 'idle'];
        if (r.state.phase === 'over') r.status = 'over';
      }
    }
  }

  function close() {
    stopped = true;
    rooms.clear();
  }

  return { handle, tick, close };
}
