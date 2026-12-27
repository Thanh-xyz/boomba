import { createIntent, reduceIntent, takeTick } from '../next-002/intent/intent.mjs';
import { resultView } from '../next-001c/client/result.mjs';
import { projectRoom } from './sync.mjs';
import { renderHud } from './hud.mjs';
import { mountPractice } from './practice.mjs';

const period = 100;
const timeout = 5000;
const bindings = [
  { KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', Space: 'bomb' },
  { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'bomb' },
];

const colors = ['#64f3cc', '#ff977d'];
const ink = '#101324';
const gold = '#ffe289';

// Draw on a 64-unit tile. The board size follows the snapshot, not a second map.
export function draw(canvas, { grid, players, bombs, blasts }) {
  const width = grid[0].length * 64, height = grid.length * 64;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext('2d');
  function rect(color, x, y, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  function circle(color, x, y, radius) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fill();
  }
  function label(text, x, y, size, color) {
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px system-ui`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  }
  rect(ink, 0, 0, width, height);
  grid.forEach((row, j) => [...row].forEach((cell, i) => {
    const x = i * 64, y = j * 64;
    rect('#252e4b', x + 1, y + 1, 62, 62);
    if (cell === '#') {
      rect('#505d83', x + 3, y + 3, 58, 58);
      rect('#7887ad', x + 3, y + 3, 58, 6);
      rect('#404c70', x + 3, y + 51, 58, 10);
    } else if (cell === '+') {
      rect('#aa6e53', x + 6, y + 6, 52, 52);
      for (let k = 12; k < 54; k += 16) rect('#ffc492', x + 10, y + k, 44, 7);
    } else if (cell === '*') {
      label('◆', x + 32, y + 32, 38, gold);
    } else {
      circle('#435075', x + 32, y + 32, 3);
    }
  }));
  for (const { x, y } of blasts) {
    rect('#f76554', x * 64 + 2, y * 64 + 2, 60, 60);
    rect(gold, x * 64, y * 64 + 22, 64, 20);
    rect(gold, x * 64 + 22, y * 64, 20, 64);
  }
  players.forEach(({ x, y, alive }, seat) => {
    const cx = x * 64 + 32, cy = y * 64 + 32;
    if (seat === 0) circle(colors[seat], cx, cy, 23);
    else rect(colors[seat], cx - 21, cy - 21, 42, 42);
    label(alive ? String(seat) : '×', cx, cy, 30, ink);
  });
  for (const { x, y, fuse, owner } of bombs) {
    // Offset a new charge so the player standing on it stays identifiable.
    const shared = players.some(p => p.x === x && p.y === y);
    const cx = x * 64 + (shared ? 48 : 32), cy = y * 64 + (shared ? 48 : 32);
    const r = shared ? 16 : 24;
    circle(colors[owner], cx, cy, r);
    circle(ink, cx, cy, r - 3);
    label(String(fuse), cx, cy, shared ? 15 : 23, gold);
  }
}

export function mount(doc, win, loadCore = () => import('../core/index.mjs')) {
  const byId = id => doc.getElementById(id);
  const menu = byId('menu'), match = byId('match'), code = byId('code');
  const status = byId('status'), hint = byId('hint'), error = byId('error');
  const identity = byId('identity'), clock = byId('clock'), arena = byId('arena');
  const back = byId('back'), replay = byId('replay');
  const ready = byId('ready'), retry = byId('retry'), seat = byId('seat');
  const singlePress = new Set([code, byId('local'), byId('create'), byId('hostLobby'), byId('joinLobby'), ready]);
  const practice = mountPractice(byId('practice'), draw);
  const unconfirmed = 'Đã rời trên máy này nhưng chưa xác nhận được việc đóng phòng.';
  const visible = () => !doc.hidden && doc.visibilityState !== 'hidden';
  let current, revision = 0, focused = true;

  async function request(route, body, signal) {
    const response = await win.fetch(`/api/${route}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body), signal, keepalive: route === 'leave',
    });
    const data = await response.json();
    if (!response.ok) {
      const failure = new Error();
      failure.status = response.status;
      failure.reason = data.error;
      throw failure;
    }
    return data;
  }

  async function post(route, body, parent) {
    const controller = new AbortController();
    const { signal } = controller;
    const abort = () => controller.abort();
    parent?.addEventListener('abort', abort, { once: true });
    const timer = win.setTimeout(abort, timeout);
    const deadline = performance.now() + timeout;
    try {
      const data = await Promise.race([
        request(route, body, signal),
        new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error()))),
      ]);
      if (performance.now() >= deadline) throw new Error();
      return data;
    } finally {
      win.clearTimeout(timer);
      parent?.removeEventListener('abort', abort);
    }
  }

  function conditions(game) {
    for (const [type, value] of [
      ['play', game.playing], ['visible', visible()],
      ['focus', doc.activeElement === arena], ['active', focused],
    ]) game.intent = reduceIntent(game.intent, { type, value });
  }

  function actions(game) {
    conditions(game);
    const tick = takeTick(game.intent);
    game.intent = tick.state;
    return tick.actions;
  }

  function clearStale(game) {
    if (game.staleTimer !== undefined) win.clearTimeout(game.staleTimer);
    game.staleTimer = game.staleDeadline = undefined;
  }

  function stop(game, confirmingReady = false) {
    game.playing = false;
    game.focusPending = false;
    game.intent = createIntent();
    clearStale(game);
    win.clearInterval(game.timer);
    game.controller.abort();
    retry.hidden = true;
    if (!confirmingReady) ready.hidden = true;
  }

  async function leaveAfterJoin(game, atMenu) {
    const pending = 'Đang xác nhận rời phòng…';
    error.textContent = pending;
    let member, message = game.failure ?? '';
    try {
      member = game.member ?? await game.joining;
      // Never close the room underneath a newer membership.
      if (current?.member?.room === member.room) return;
      const ack = await post('leave', member);
      if (ack?.ok !== true) throw new Error();
    } catch (e) {
      // A rejected join gave us no seat. A failed leave is not confirmation.
      if (member || ![404, 409].includes(e.status)) message = unconfirmed;
    }
    if (atMenu === revision && !current && error.textContent === pending) error.textContent = message;
  }

  function reset(message = '', draft = '') {
    const atMenu = ++revision;
    const old = current;
    current = undefined;
    if (old) stop(old);
    match.hidden = arena.hidden = replay.hidden = true;
    identity.hidden = false;
    menu.hidden = false;
    renderHud(doc, null, null);
    identity.textContent = clock.textContent = status.textContent = hint.textContent = '';
    code.value = draft;
    code.setAttribute('aria-describedby', draft ? 'codeHelp error' : 'codeHelp');
    error.textContent = message;
    // A new round must never wait for, or inherit an error from, an old leave.
    if (old?.joining || old?.member) leaveAfterJoin(old, atMenu);
    if (old && visible() && focused) (draft ? code : old.origin).focus();
  }

  function fail(game, cause, draft = '') {
    if (current !== game) return;
    if (game.local) return reset('Không thể chạy trận trên máy này. Hãy tải lại trang.');
    const message = cause.status === 404 ? 'Không tìm thấy phòng hoặc phòng đã hết hạn.'
      : cause.status === 409 ? 'Phòng không còn trống hoặc không nhận lệnh.'
      : 'Lỗi kết nối hoặc dữ liệu phòng. Hãy kiểm tra máy chủ và thử lại.';
    reset(message, cause.status ? draft : '');
  }

  function focusArena(game) {
    if (!game.focusPending || !focused || !visible()) return;
    game.focusPending = false;
    if (doc.activeElement !== back) arena.focus();
  }

  function render(game, snapshot, view) {
    const { state } = snapshot;
    const { tick, limit, phase } = state;
    if (view.kind === 'inconsistent' || !Number.isInteger(tick) || !Number.isInteger(limit)) throw new Error();
    draw(arena, state);
    renderHud(doc, snapshot, game.member?.seat ?? null);
    arena.hidden = false;
    ready.hidden = true;
    clock.textContent = `Còn ${((limit - tick) * period / 1000).toFixed(1)} s · Nhịp ${tick}/${limit}`;
    if (phase === 'over') {
      stop(game);
      // Leave the result available to a slower tab until server expiry.
      game.member = null;
      hint.textContent = '';
      back.textContent = 'Về menu';
      status.textContent = view.message;
      replay.hidden = false;
      if (visible() && focused && doc.activeElement !== back) status.focus();
    } else if (!game.playing) {
      hint.textContent = '';
      status.textContent = 'Đang đấu';
      game.playing = true;
      game.focusPending = true;
      focusArena(game);
      conditions(game);
    }
  }

  async function local(game) {
    const { create, step } = await loadCore();
    if (current !== game) return;
    let state = create(1);
    function show() {
      const view = resultView({ mode: 'local', state, k03Approved: false });
      render(game, { status: state.phase, state }, view);
    }
    show();
    if (!game.playing) return;
    game.timer = win.setInterval(() => {
      if (current !== game || !game.playing) return;
      try {
        state = step(state, actions(game));
        show();
      } catch (e) { fail(game, e); }
    }, period);
  }

  async function connect(game, room, choice) {
    // Aborting the response cannot undo a join already accepted by the server.
    const route = (game.lobby ? 'lobby/' : '') + (room ? 'join' : 'create');
    const body = room ? { room } : {};
    if (game.lobby) body.seat = choice;
    const data = await post(route, body, room ? undefined : game.controller.signal);
    if (typeof data.room !== 'string' || !data.room.trim() || (room && room !== data.room)
        || data.seat !== (game.lobby ? choice : room ? 1 : 0)) throw new Error();
    return { room: data.room, seat: data.seat };
  }

  async function online(game, room, choice) {
    const connection = connect(game, room, choice);
    if (room) game.joining = connection;
    else game.creating = true;
    let member;
    try { member = await connection; } finally {
      game.joining = null;
      game.creating = false;
    }
    if (current !== game) return;
    game.member = member;
    back.textContent = 'Rời phòng';
    identity.textContent = `Phòng ${member.room} · Bạn: ghế ${member.seat}`;
    if (visible()) sync(game);
  }

  function hideSnapshot() {
    arena.hidden = true;
    clock.textContent = '';
    renderHud(doc, null, null);
  }

  function lock(game, message) {
    stop(game);
    game.failure = message;
    status.textContent = message;
    hint.textContent = 'Chưa rõ kết quả lệnh cuối. Kiểm tra lại hoặc rời phòng.';
    hideSnapshot();
    retry.hidden = false;
    if (visible() && focused && doc.activeElement !== back) retry.focus();
  }

  // A run of regressing ticks expires independently of the current POST.
  function expireStale(game) {
    if (game.staleDeadline === undefined || performance.now() < game.staleDeadline) return false;
    lock(game, 'Dữ liệu phòng đã cũ.');
    return true;
  }

  function lobbyChanges(previous, lobby) {
    const changes = [];
    lobby.occupied.forEach((occupied, index) => {
      const label = `Ghế ${index}`;
      if (!occupied) {
        if (previous?.occupied[index]) changes.push(`${label} đang trống`);
        return;
      }
      if (!previous?.occupied[index]) changes.push(`${label} đã vào phòng`);
      if (lobby.ready[index] !== (previous?.ready[index] ?? false)) {
        changes.push(`${label} đã ${lobby.ready[index] ? '' : 'hủy '}sẵn sàng`);
      }
    });
    return changes.join('. ');
  }

  function waiting(game, snapshot, announce) {
    const mine = game.member.seat;
    const lobby = snapshot.lobby;
    if (game.lobby !== !!lobby || (lobby && !lobby.occupied[mine])) throw new Error();
    renderHud(doc, snapshot, mine);
    if (!lobby) {
      status.textContent = 'Chờ ghế 1';
      hint.textContent = 'Ở tab thứ hai, nhập mã phòng bên trên rồi chọn Vào phòng.';
      return;
    }
    if (announce) status.textContent = `Đang chờ · ${lobbyChanges(game.snapshot?.lobby, lobby)}`;
    else if (ready.hidden) status.textContent = 'Chờ hai ghế sẵn sàng';
    hint.textContent = 'Cả hai ghế cùng sẵn sàng để bắt đầu.';
    if (game.snapshot?.lobby?.ready[mine] !== lobby.ready[mine]) {
      ready.textContent = lobby.ready[mine] ? 'Hủy sẵn sàng' : 'Sẵn sàng';
      ready.setAttribute('aria-pressed', String(lobby.ready[mine]));
    }
    if (ready.hidden || game.updatingReady) ready.setAttribute('aria-disabled', 'false');
    game.updatingReady = false;
    ready.hidden = false;
  }

  // A new sync invalidates both reads and ACKs, but not the tick or seq watermark.
  function sync(game, confirmingReady = false) {
    stop(game, confirmingReady);
    game.controller = new AbortController();
    const { signal } = game.controller;
    const { member } = game;
    const active = () => current === game && !signal.aborted;
    let busy = false, syncing = true, lastGood = performance.now();
    game.sending = false;
    game.failure = null;
    if (!confirmingReady) status.textContent = 'Đang đồng bộ…';

    async function send(action, tick) {
      game.sentTick = tick;
      game.sending = true;
      hint.textContent = 'Đang gửi lệnh…';
      try {
        const ack = await post('input', { ...member, seq: ++game.seq, action }, signal);
        if (!active() || expireStale(game)) return;
        if (ack?.ok !== true) throw new Error();
        game.sending = false;
        hint.textContent = 'Máy chủ đã nhận lệnh.';
      } catch (e) {
        if (!active() || expireStale(game)) return;
        // The match can end between a poll and a write. Read, never replay.
        if (e.status === 409 && ['closed', 'not playing'].includes(e.reason)) sync(game);
        else lock(game, 'Phòng không nhận lệnh hoặc mất kết nối.');
      }
    }

    async function poll() {
      if (busy || !active() || !visible()) return;
      busy = true;
      try {
        const next = await post('state', member, signal);
        if (!active() || expireStale(game)) return;
        const { decision, snapshot, view, inputLocked, announce } = projectRoom(game.snapshot, next, member.seat);
        if (decision === 'resync') return lock(game, view.message);
        if (decision === 'stale') {
          actions(game);
          if (game.staleDeadline === undefined) {
            game.staleDeadline = lastGood + timeout;
            if (expireStale(game)) return;
            const remaining = Math.ceil(game.staleDeadline - performance.now());
            game.staleTimer = win.setTimeout(() => {
              if (active()) expireStale(game);
            }, remaining);
          }
          return;
        }
        clearStale(game);
        lastGood = performance.now();
        const update = syncing || decision === 'accept';
        syncing = false;
        if (snapshot.status === 'closed') {
          game.member = null;
          stop(game);
          renderHud(doc, snapshot, member.seat);
          identity.textContent = clock.textContent = hint.textContent = '';
          status.textContent = 'Phòng đã đóng';
          arena.hidden = true;
          replay.hidden = false;
          back.textContent = 'Về menu';
          if (focused && visible()) back.focus();
          return;
        }
        if (update) {
          identity.hidden = false;
          if (snapshot.status === 'waiting') waiting(game, snapshot, announce);
          else render(game, snapshot, view);
          game.snapshot = snapshot;
        }
        if (inputLocked || !game.playing || game.sending) return;
        const action = actions(game)[member.seat];
        if (action !== 'idle' && game.sentTick !== snapshot.state.tick) send(action, snapshot.state.tick);
      } catch {
        if (active()) lock(game, 'Lỗi kết nối hoặc dữ liệu phòng.');
      } finally { busy = false; }
    }
    game.timer = win.setInterval(() => {
      poll();
      // The interval can run before the deadline timer, even with a poll in flight.
      if (active()) expireStale(game);
    }, period);
    poll();
  }

  async function toggleReady() {
    const game = current;
    if (!game?.lobby || ready.hidden || game.updatingReady || !visible() || game.snapshot?.status !== 'waiting') return;
    const { member } = game;
    const value = !game.snapshot.lobby.ready[member.seat];
    // Keep keyboard focus while the ACK and the confirming snapshot are pending.
    game.updatingReady = true;
    ready.setAttribute('aria-disabled', 'true');
    stop(game, true);
    game.controller = new AbortController();
    const { signal } = game.controller;
    hint.textContent = 'Đang cập nhật sẵn sàng…';
    try {
      const ack = await post('ready', { ...member, ready: value }, signal);
      if (signal.aborted || current !== game) return;
      if (ack?.ok !== true) throw new Error();
      sync(game, true);
    } catch {
      if (current === game && !signal.aborted) lock(game, 'Chưa xác nhận sẵn sàng.');
    }
  }

  function newGame(origin, lobby = false) {
    return {
      origin, local: origin === byId('local'), lobby, intent: createIntent(),
      controller: new AbortController(), snapshot: null, seq: 0, sentTick: -1,
    };
  }

  function start(origin, room, choice) {
    if (current) return;
    if (choice !== undefined && choice !== '0' && choice !== '1') {
      error.textContent = 'Hãy chọn ghế 0 hoặc 1.';
      seat.focus();
      return;
    }
    const draft = room ? code.value : '';
    practice.reset();
    reset();
    const game = newGame(origin, choice !== undefined);
    const isLocal = game.local;
    current = game;
    match.hidden = false;
    menu.hidden = true;
    identity.textContent = isLocal ? 'Chung bàn phím · Ghế 0 và 1' : 'Hai tab';
    back.textContent = isLocal ? 'Về menu' : 'Bỏ chờ';
    ready.hidden = retry.hidden = true;
    replay.textContent = isLocal ? 'Chơi lại' : 'Chơi lượt mới qua menu';
    status.textContent = isLocal ? 'Đang tải sân…' : 'Đang kết nối…';
    if (visible() && focused) status.focus();
    const task = isLocal ? local(game) : online(game, room, Number(choice));
    task.catch(e => fail(game, e, draft));
  }

  function key(event) {
    const game = current;
    // Holding Enter must not toggle ready again or activate the newly focused menu choice.
    if (event.repeat && !event.isComposing
        && (event.key === 'Enter' || event.code === 'Enter' || event.code === 'NumpadEnter')
        && (singlePress.has(event.target) || event.target?.form === byId('join'))) {
      event.preventDefault();
      return;
    }
    if (!game?.playing || expireStale(game) || !visible() || !focused || event.target !== arena || doc.activeElement !== arena
        || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || event.isComposing) return;
    bindings.forEach((map, seat) => {
      if (!game.local && seat !== game.member.seat) return;
      const action = map[event.code];
      if (!action) return;
      event.preventDefault();
      if (game.sending) {
        hint.textContent = 'Lệnh trước đang gửi. Hãy nhấn lại sau.';
        return;
      }
      conditions(game);
      game.intent = reduceIntent(game.intent, { type: 'press', seat, action, repeat: !!event.repeat });
    });
  }
  win.addEventListener('keydown', key);
  arena.addEventListener('blur', () => {
    if (current) current.intent = reduceIntent(current.intent, { type: 'focus', value: false });
  });
  win.addEventListener('blur', () => {
    focused = false;
    if (current) conditions(current);
  });
  win.addEventListener('focus', () => {
    focused = true;
    if (current) focusArena(current);
  });
  doc.addEventListener('visibilitychange', () => {
    const game = current;
    if (!game) return;
    conditions(game);
    if (game.local) focusArena(game);
    if (!game.member) return;
    if (visible()) sync(game);
    else {
      stop(game);
      hideSnapshot();
      identity.hidden = true;
      hint.textContent = game.sending ? 'Chưa rõ kết quả lệnh cuối.' : '';
    }
  });
  win.addEventListener('pagehide', () => reset());
  byId('local').addEventListener('click', () => start(byId('local')));
  byId('create').addEventListener('click', () => start(byId('create')));
  byId('hostLobby').addEventListener('click', () => start(byId('hostLobby'), undefined, seat.value));
  function join(lobby) {
    if (current) return;
    const room = code.value.trim();
    if (!room) {
      error.textContent = 'Hãy nhập mã phòng.';
      code.focus();
      return;
    }
    start(lobby ? byId('joinLobby') : code, room, lobby ? seat.value : undefined);
  }
  byId('join').addEventListener('submit', event => {
    event.preventDefault();
    join(false);
  });
  byId('joinLobby').addEventListener('click', () => join(true));
  ready.addEventListener('click', toggleReady);
  retry.addEventListener('click', () => {
    if (current?.member && !retry.hidden && visible()) sync(current);
  });
  back.addEventListener('click', () => {
    if (current) reset(current.creating
      ? 'Chỉ dừng chờ trên máy này; chưa xác nhận việc cấp phòng từ máy chủ.' : '');
  });
  replay.addEventListener('click', async () => {
    if (!current || replay.hidden) return;
    if (!current.local) return reset();
    // The old round is stopped. Keep its final frame until the new one can render.
    const game = newGame(current.origin);
    current = game;
    replay.hidden = true;
    error.textContent = '';
    hint.textContent = 'Đang tải sân…';
    try { await local(game); } catch {
      if (current !== game) return;
      stop(game);
      hint.textContent = '';
      error.textContent = 'Không thể chơi lại. Hãy thử lại hoặc về menu.';
      replay.hidden = false;
      if (visible() && focused && doc.activeElement !== back) replay.focus();
    }
  });
}

if (typeof document !== 'undefined') mount(document, window);
