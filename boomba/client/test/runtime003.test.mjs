import test from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { setImmediate as flush } from 'node:timers/promises';
import { create, step } from '../../core/index.mjs';
import { resultView } from '../../next-001c/client/result.mjs';
import { mount } from '../main.mjs';

const ids = 'menu match code status hint error identity clock arena back replay local create join seat hostLobby joinLobby ready roster retry hud practice';
const ok = { ok: true };
const member = seat => ({ room: 'fixture', seat });
const waiting = (ready = [false, false], occupied = [true, true]) => ({
  status: 'waiting', state: null, lobby: { occupied, ready },
});
const play = tick => ({ status: 'play', state: { ...create(1), tick } });
const over = winner => ({ status: 'over', state: { ...create(1), phase: 'over', tick: 17, winner } });
const unknown = 'Đã kết thúc; chưa xác định kết quả';

// Fixture only: no HTML, actual clocks, sockets or game state injection into a server.
class Element {
  listeners = new Map();
  children = [];
  dataset = {};
  style = {};
  classList = { add() {}, remove() {}, toggle() {} };
  textContent = '';
  value = '';
  hidden = false;
  paints = 0;
  constructor(doc, tag) {
    this.ownerDocument = doc;
    this.tagName = tag.toUpperCase();
  }
  addEventListener(type, fn) {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(fn);
    this.listeners.set(type, listeners);
  }
  fire(type, props) {
    const event = { type, target: this, preventDefault() { this.defaultPrevented = true; }, ...props };
    for (const fn of this.listeners.get(type) ?? []) fn(event);
    return !!event.defaultPrevented;
  }
  focus() {
    const doc = this.ownerDocument;
    if (doc.activeElement === this) return;
    doc.activeElement?.fire('blur');
    doc.activeElement = this;
    this.fire('focus');
  }
  setAttribute(name, value) { this[name] = String(value); }
  removeAttribute(name) { delete this[name]; }
  getAttribute(name) { return this[name] ?? null; }
  append(...nodes) { this.children.push(...nodes); }
  appendChild(node) { this.append(node); return node; }
  replaceChildren(...nodes) { this.children = nodes; }
  getContext() {
    return { fillRect: () => this.paints++, fillText() {}, beginPath() {}, arc() {}, fill() {} };
  }
}

function fixture(t, replies, core = { create, step }) {
  const doc = new Element(null, 'document'), win = new Element(doc, 'window');
  doc.createElement = tag => new Element(doc, tag);
  doc.createDocumentFragment = () => doc.createElement('fragment');
  doc.createTextNode = textContent => ({ textContent });
  const ui = Object.fromEntries(ids.split(' ').map(id => [id, doc.createElement('div')]));
  ui.arena = doc.createElement('canvas');
  doc.getElementById = id => ui[id];
  const calls = [], intervals = new Map(), deadlines = new Map();
  let id = 0, now = 0, clock, lastSignal;
  win.setInterval = (fn, ms) => { intervals.set(++id, { fn, ms }); return id; };
  win.clearInterval = key => intervals.delete(key);
  win.setTimeout = (fn, ms) => { deadlines.set(++id, { fn, ms }); return id; };
  win.clearTimeout = key => deadlines.delete(key);
  win.fetch = async (url, options) => {
    calls.push([url, JSON.parse(options.body)]);
    lastSignal = options.signal;
    const reply = await replies.shift();
    if (reply instanceof Error) throw reply;
    if (!reply) throw new Error('POST ngoài kịch bản');
    return { ok: !reply.http, status: reply.http ?? 200, json: async () => reply };
  };
  t.after(async () => {
    try {
      win.fire('pagehide');
      await flush();
      assert.equal(intervals.size + deadlines.size, 0);
    } finally {
      clock?.mock.restore();
      intervals.clear();
      deadlines.clear();
    }
  });
  mount(doc, win, typeof core === 'function' ? core : async () => core);
  return {
    ui, doc, win, intervals, deadlines,
    get lastSignal() { return lastSignal; },
    // Drive the monotonic clock separately from timer callbacks to test both orderings.
    time(ms) {
      assert.ok(ms >= now);
      now = ms;
      clock ??= t.mock.method(performance, 'now', () => now);
    },
    click(name) { ui[name].fire('click'); return flush(); },
    key(code, props) { return win.fire('keydown', { target: doc.activeElement, code, ...props }); },
    hide(hidden) { doc.hidden = hidden; doc.fire('visibilitychange'); return flush(); },
    async tick(count = 1) {
      for (let i = 0; i < count; i++) {
        for (const { fn, ms } of [...intervals.values()]) {
          assert.equal(ms, 100);
          fn();
        }
        await flush();
      }
    },
    trace(expected) {
      // Never include membership or raw errors in a test diagnostic.
      assert.equal(calls.length, expected.length);
      expected.forEach((call, i) => assert.ok(isDeepStrictEqual(calls[i], call), `Sai POST #${i + 1}`));
    },
  };
}

test('lobby ghế 1: khóa gửi trùng, bật/hủy theo snapshot, play → over dù ACK chưa về', async t => {
  const m = member(1), state = ['/api/state', m];
  const joined = Promise.withResolvers(), toggled = Promise.withResolvers(), input = Promise.withResolvers();
  const g = fixture(t, [joined.promise, waiting(), toggled.promise, waiting([false, true]),
    ok, waiting(), ok, play(0), play(1), input.promise, over(0)]);
  g.ui.seat.value = '1';
  await g.click('hostLobby');
  await g.click('hostLobby');
  const host = ['/api/lobby/create', { seat: 1 }];
  g.trace([host]);
  joined.resolve(m);
  await flush();
  assert.ok(g.ui.roster.textContent.trim());
  assert.equal(g.ui.ready.getAttribute('aria-pressed'), 'false');
  assert.equal(g.key('Enter'), false);
  const set = ready => ['/api/ready', { ...m, ready }];
  await g.click('ready');
  await g.click('ready');
  await g.tick(2);
  g.trace([host, state, set(true)]);
  toggled.resolve(ok);
  await flush();
  assert.equal(g.ui.ready.getAttribute('aria-pressed'), 'true');
  await g.click('ready');
  assert.equal(g.ui.ready.getAttribute('aria-pressed'), 'false');
  await g.click('ready');
  assert.ok(g.ui.ready.hidden);
  assert.ok(g.doc.activeElement === g.ui.arena);
  assert.ok(g.ui.hud.textContent.trim());
  assert.equal(g.key('Space'), false);
  assert.ok(g.key('Enter'));
  await g.tick();
  g.key('ArrowLeft');
  await g.tick();
  assert.equal(g.ui.status.textContent, unknown);
  assert.equal(g.key('Enter'), false);
  assert.equal(g.intervals.size, 0);
  const frame = g.ui.arena.paints;
  assert.ok(frame > 0 && !g.ui.arena.hidden);
  input.reject(new Error());
  await flush();
  assert.equal(g.ui.status.textContent, unknown);
  assert.equal(g.ui.arena.paints, frame);
  await g.click('replay');
  assert.equal(g.ui.menu.hidden, false);
  assert.equal(g.ui.hud.textContent + g.ui.roster.textContent, '');
  g.trace([host, state, set(true), state, set(false), state, set(true), state, state,
    ['/api/input', { ...m, seq: 1, action: 'bomb' }], state]);
});

test('local D01: một lần nhấn mỗi ghế, bỏ repeat, phím UI, blur và ẩn', async t => {
  const pairs = [];
  const g = fixture(t, [], { create, step(s, pair) { pairs.push(pair); return step(s, pair); } });
  await g.click('local');
  assert.ok(g.doc.activeElement === g.ui.arena);
  g.key('KeyD'); g.key('KeyW'); g.key('ArrowLeft');
  await g.tick();
  g.key('KeyD', { repeat: true });
  await g.tick();
  g.key('Space'); g.ui.back.focus();
  assert.equal(g.key('Enter'), false);
  g.ui.arena.focus();
  assert.equal(g.key('Space', { target: g.ui.ready }), false);
  await g.tick();
  g.key('Enter'); g.win.fire('blur');
  assert.equal(g.key('KeyD'), false);
  g.win.fire('focus');
  await g.tick();
  g.key('Space'); await g.hide(true);
  assert.equal(g.key('Enter'), false);
  await g.hide(false);
  await g.tick();
  assert.deepEqual(pairs, [['right', 'left'], ...Array(4).fill(['idle', 'idle'])]);
  g.trace([]);
});

test('ẩn phòng: chỉ một poll, bỏ poll cũ, phải chờ poll mới và lần nhấn mới', async t => {
  const old = Promise.withResolvers(), fresh = Promise.withResolvers();
  const m = member(0), state = ['/api/state', m];
  const g = fixture(t, [m, play(0), old.promise, fresh.promise, play(2), play(3), ok, ok]);
  await g.click('create');
  g.key('Space');
  await g.tick(4);
  await g.hide(true);
  await g.tick(3);
  await g.hide(false);
  assert.equal(g.key('KeyD'), false);
  old.resolve(over(1));
  await flush();
  await g.tick(2);
  assert.equal(g.key('KeyD'), false);
  g.trace([['/api/create', {}], state, state, state]);
  fresh.resolve(play(1));
  await flush();
  await g.tick();
  assert.ok(g.key('KeyD'));
  await g.tick();
  await g.click('back');
  g.trace([['/api/create', {}], state, state, state, state, state,
    ['/api/input', { ...m, seq: 1, action: 'right' }], ['/api/leave', m]]);
});

test('lobby join ghế 0 muộn: chỉ leave đúng membership, lỗi cũ không đổi lượt sau', async t => {
  const late = Promise.withResolvers(), m = member(0);
  const g = fixture(t, [late.promise, new Error()]);
  g.ui.seat.value = '0';
  g.ui.code.value = ` ${m.room} `;
  await g.click('joinLobby');
  await g.click('back');
  assert.match(g.ui.error.textContent, /xác nhận/);
  await g.click('local');
  late.resolve(m);
  await flush();
  await g.tick();
  g.trace([['/api/lobby/join', m], ['/api/leave', m]]);
  assert.equal(g.ui.status.textContent, 'Đang đấu');
  assert.equal(g.ui.error.textContent, '');
  assert.match(g.ui.clock.textContent, /Nhịp 1\/600/);
});

test('stale giữ mốc, cùng tick mâu thuẫn khóa, retry chỉ state, không phát lại seq', async t => {
  const m = member(0), state = ['/api/state', m], conflict = play(3);
  conflict.state.players[0].x++;
  const g = fixture(t, [m, play(2), play(3), ok, play(2), conflict, play(3), play(3),
    play(4), new Error(), play(5), play(6), ok, ok]);
  await g.click('create');
  g.key('KeyD');
  await g.tick(2);
  assert.match(g.ui.clock.textContent, /Nhịp 3\/600/);
  g.key('Space');
  await g.tick();
  assert.equal(g.ui.retry.hidden, false);
  assert.equal(g.key('Space'), false);
  await g.click('retry');
  g.key('Space');
  await g.tick();
  g.key('KeyS');
  await g.tick();
  assert.equal(g.ui.retry.hidden, false);
  await g.click('retry');
  g.key('Space');
  await g.tick();
  await g.click('back');
  const input = (seq, action) => ['/api/input', { ...m, seq, action }];
  g.trace([['/api/create', {}], state, state, input(1, 'right'), state, state, state, state,
    state, input(2, 'down'), state, state, input(3, 'bomb'), ['/api/leave', m]]);
});

test('ready lỗi, retry chỉ đọc; bỏ snapshot waiting cũ sau khi đã chơi', async t => {
  const m = member(0), state = ['/api/state', m];
  const g = fixture(t, [m, waiting([false, false], [true, false]), new Error(), play(0), waiting(), ok]);
  g.ui.seat.value = '0';
  g.ui.code.value = m.room;
  await g.click('joinLobby');
  await g.click('ready');
  assert.equal(g.ui.retry.hidden, false);
  await g.click('retry');
  assert.equal(g.ui.status.textContent, 'Đang đấu');
  await g.tick();
  assert.equal(g.ui.retry.hidden, false);
  assert.equal(g.ui.ready.hidden, true);
  assert.equal(g.key('KeyD'), false);
  await g.click('back');
  g.trace([['/api/lobby/join', m], state, ['/api/ready', { ...m, ready: true }], state, state, ['/api/leave', m]]);
});

test('poll hết hạn: vô hiệu kết quả muộn kể cả khi retry đã mở input', async t => {
  const late = Promise.withResolvers(), m = member(0), state = ['/api/state', m];
  const g = fixture(t, [m, late.promise, play(0), ok]);
  await g.click('create');
  assert.equal(g.deadlines.size, 1);
  const deadline = [...g.deadlines.values()][0];
  assert.equal(deadline.ms, 5000);
  deadline.fn(); await flush();
  assert.equal(g.ui.retry.hidden, false);
  await g.click('retry');
  late.resolve(over(null)); await flush();
  assert.equal(g.ui.status.textContent, 'Đang đấu');
  await g.click('back');
  g.trace([['/api/create', {}], state, state, ['/api/leave', m]]);
});

test('local chơi lại sạch; kết quả core 0/1/null, K03 true chỉ trong phép thử thuần', async t => {
  const results = [], starts = [];
  const g = fixture(t, [], {
    create(seed) { starts.push(seed); return create(seed); },
    step(s, pair) {
      const next = step(s, pair);
      if (next.phase === 'over') results.push(next);
      return next;
    },
  });
  for (const keys of [['Enter'], ['Space'], ['Space', 'Enter']]) {
    await g.click(starts.length ? 'replay' : 'local');
    assert.match(g.ui.clock.textContent, /Nhịp 0\/600/);
    assert.ok(g.doc.activeElement === g.ui.arena);
    for (const key of keys) g.key(key);
    await g.tick(17);
    assert.equal(g.ui.status.textContent, unknown);
    assert.equal(g.key('Space'), false);
    assert.equal(g.intervals.size, 0);
  }
  assert.deepEqual(starts, [1, 1, 1]);
  assert.deepEqual(results.map(s => s.winner), [0, 1, null]);
  const views = k03Approved => results.map(state => resultView({ mode: 'local', state, k03Approved }).kind);
  assert.deepEqual(views(false), ['unknown', 'unknown', 'unknown']);
  assert.deepEqual(views(true), ['decided', 'decided', 'draw']);
  g.trace([]);
});

test('B-REVIEW-003-02 T37/T42: 49 tick lùi, poll 5000 ms treo đến 8000 ms không mở nhập', async t => {
  const m = member(0), state = ['/api/state', m], late = Promise.withResolvers();
  const g = fixture(t, [m, play(12), ...Array(49).fill(play(9)), late.promise,
    play(11), play(12), play(13), play(14), ok, ok]);
  const polls = [['/api/create', {}], ...Array(51).fill(state)];
  g.time(0);
  await g.click('create');
  const frame = g.ui.arena.paints;
  for (let i = 1; i <= 49; i++) {
    g.time(i * 100);
    await g.tick();
    assert.equal(g.ui.retry.hidden, true);
    assert.match(g.ui.clock.textContent, /Nhịp 12\/600/);
    assert.equal(g.ui.arena.paints, frame);
  }
  g.time(4999);
  assert.ok(g.key('Space'));
  g.time(5000);
  await g.tick();
  g.trace(polls);
  assert.ok(g.lastSignal.aborted);
  assert.equal(g.intervals.size + g.deadlines.size, 0);
  assert.equal(g.ui.retry.hidden, false);
  assert.match(g.ui.status.textContent, /dữ liệu phòng đã cũ/i);
  g.time(6000);
  assert.equal(g.key('KeyD'), false);
  g.time(8000);
  late.resolve(play(13));
  await flush();
  assert.equal(g.ui.retry.hidden, false);
  assert.equal(g.ui.arena.paints, frame);
  g.trace(polls);

  await g.click('retry'); // 11 vẫn thấp hơn mốc 12.
  g.trace([...polls, state]);
  assert.equal(g.ui.arena.hidden, true);
  assert.equal(g.key('KeyD'), false);
  g.time(8100);
  await g.tick();
  assert.match(g.ui.clock.textContent, /Nhịp 12\/600/);
  g.key('KeyD', { repeat: true });
  g.time(8200);
  await g.tick();
  g.trace([...polls, state, state, state]);
  assert.ok(g.key('KeyD'));
  g.time(8300);
  await g.tick();
  await g.click('back');
  g.trace([...polls, state, state, state, state,
    ['/api/input', { ...m, seq: 1, action: 'right' }], ['/api/leave', m]]);
});

test('B-REVIEW-003-02 D03: hạn chuỗi lùi khi poll đang chờ, retry giữ tick đã gửi và seq', async t => {
  const m = member(0), state = ['/api/state', m], late = Promise.withResolvers();
  const g = fixture(t, [m, play(11), play(12), ok, play(9), late.promise,
    play(12), play(12), play(13), ok, ok]);
  g.time(0);
  await g.click('create');
  assert.ok(g.key('Space'));
  g.time(100);
  await g.tick();
  g.time(200);
  await g.tick();
  const [deadline] = g.deadlines.values();
  assert.equal(deadline.ms, 4900);
  g.time(300);
  await g.tick();
  assert.equal(g.lastSignal.aborted, false);
  g.time(5100);
  deadline.fn(); // Không cần thêm poll hay chờ hạn riêng của POST ở 5300 ms.
  await flush();
  assert.ok(g.lastSignal.aborted);
  assert.equal(g.ui.retry.hidden, false);
  await g.click('retry');
  late.resolve(play(15));
  await flush();
  assert.match(g.ui.clock.textContent, /Nhịp 12\/600/);
  assert.ok(g.key('KeyD'));
  g.time(5200);
  await g.tick(); // Không gửi lần hai cho tick 12.
  assert.ok(g.key('KeyA'));
  g.time(5300);
  await g.tick();
  await g.click('back');
  g.trace([['/api/create', {}], state, state, ['/api/input', { ...m, seq: 1, action: 'bomb' }],
    state, state, state, state, state, ['/api/input', { ...m, seq: 2, action: 'left' }], ['/api/leave', m]]);
});

test('B-REVIEW-003-02 D02: waiting hợp lệ lặp hơn 5 s không khóa phòng', async t => {
  const m = member(0), state = ['/api/state', m];
  const g = fixture(t, [m, ...Array(61).fill(waiting()), play(0), ok]);
  g.ui.seat.value = '0';
  g.time(0);
  await g.click('hostLobby');
  for (let i = 1; i <= 60; i++) {
    g.time(i * 100);
    await g.tick();
    assert.equal(g.ui.ready.hidden, false);
    assert.equal(g.ui.retry.hidden, true);
    assert.equal(g.deadlines.size, 0);
  }
  g.time(6100);
  await g.tick();
  assert.match(g.ui.clock.textContent, /Nhịp 0\/600/);
  await g.click('back');
  g.trace([['/api/lobby/create', { seat: 0 }], ...Array(62).fill(state), ['/api/leave', m]]);
});

test('B-REVIEW-003-03 T44: ẩn sân và HUD nhịp 10 đến khi đồng bộ lại, bỏ lệnh cũ', async t => {
  const m = member(0), state = ['/api/state', m];
  const old = Promise.withResolvers(), fresh = Promise.withResolvers();
  const g = fixture(t, [m, play(10), old.promise, fresh.promise, play(10), play(11), play(12), ok, ok]);
  const { arena, clock, roster, hud, status, identity } = g.ui;
  const visibleFrame = () => {
    assert.ok(!identity.hidden && identity.textContent);
    assert.ok(!arena.hidden && roster.textContent && hud.textContent);
    assert.match(clock.textContent, /Nhịp 10\/600/);
  };
  const syncing = () => {
    assert.match(status.textContent, /đang đồng bộ/i);
    assert.ok(arena.hidden && identity.hidden);
    assert.equal(clock.textContent + roster.textContent + hud.textContent, '');
    assert.equal(g.key('KeyD'), false);
  };
  await g.click('create');
  visibleFrame();
  assert.ok(g.key('Space'));
  await g.tick();
  await g.hide(true);
  await g.hide(false);
  syncing();
  old.resolve(play(15));
  await flush();
  syncing();
  fresh.resolve(play(9));
  await flush();
  syncing();
  await g.tick();
  visibleFrame();
  await g.tick();
  g.trace([['/api/create', {}], state, state, state, state, state]);
  assert.ok(g.key('KeyD'));
  await g.tick();
  await g.click('back');
  g.trace([['/api/create', {}], state, state, state, state, state, state,
    ['/api/input', { ...m, seq: 1, action: 'right' }], ['/api/leave', m]]);
});

for (const lobby of [false, true]) {
  const mode = lobby ? 'lobby' : 'nhanh';

  test(`B-REVIEW-003-04 T20 ${mode}: join 409 giữ mã để sửa, không lộ lỗi thô`, async t => {
    const m = member(lobby ? 0 : 1), draft = ` ${m.room}-x `;
    const g = fixture(t, [{ http: 409, error: draft.trim() }, m, play(0), ok]);
    const { code, menu, match, error, join } = g.ui;
    let writes = 0;
    const record = () => writes++;
    g.win.console = { log: record, warn: record, error: record, info: record, debug: record };
    g.win.localStorage = g.win.sessionStorage = { setItem: record };
    g.ui.seat.value = String(m.seat);
    const submit = async () => {
      if (lobby) await g.click('joinLobby');
      else {
        assert.ok(join.fire('submit'));
        await flush();
      }
    };
    const post = room => lobby ? ['/api/lobby/join', { room, seat: m.seat }] : ['/api/join', { room }];
    code.value = draft;
    await submit();
    assert.ok(!menu.hidden && match.hidden && g.doc.activeElement === code);
    assert.ok(code.value === draft);
    assert.ok(code.getAttribute('aria-describedby').split(' ').includes('error'));
    assert.ok(error.textContent.includes('không còn trống') && !error.textContent.includes(m.room));
    await g.tick(2);
    g.trace([post(draft.trim())]);
    code.value = m.room;
    await submit();
    assert.ok(code.value === '' && error.textContent === '');
    assert.ok(g.doc.activeElement === g.ui.arena);
    await g.click('back');
    assert.ok(code.value === '');
    assert.equal(writes, 0);
    g.trace([post(draft.trim()), post(m.room), ['/api/state', m], ['/api/leave', m]]);
  });

  test(`B-REVIEW-003-04 T22 ${mode}: bỏ chờ create chỉ tại máy, bỏ cả 200 và lỗi muộn`, async t => {
    const late = Promise.withResolvers(), stale = Promise.withResolvers();
    const g = fixture(t, [late.promise, stale.promise]);
    const origin = lobby ? 'hostLobby' : 'create';
    const post = lobby ? ['/api/lobby/create', { seat: 1 }] : ['/api/create', {}];
    const { error, status, menu, match } = g.ui;
    g.ui.seat.value = '1';
    await g.click(origin);
    await g.click('back');
    assert.ok(!menu.hidden && match.hidden && g.doc.activeElement === g.ui[origin]);
    const warning = error.textContent;
    assert.match(warning, /chỉ dừng chờ trên máy này/i);
    assert.match(warning, /chưa xác nhận.*cấp phòng/i);
    late.resolve(member(lobby ? 1 : 0));
    await flush();
    await g.tick(3);
    assert.equal(error.textContent, warning);
    assert.equal(g.intervals.size + g.deadlines.size, 0);
    g.trace([post]);

    await g.click(origin);
    await g.click('back');
    await g.click('local');
    stale.reject(new Error());
    await flush();
    await g.tick();
    assert.equal(error.textContent, '');
    assert.equal(status.textContent, 'Đang đấu');
    assert.ok(g.doc.activeElement === g.ui.arena);
    assert.match(g.ui.clock.textContent, /Nhịp 1\/600/);
    g.trace([post, post]);
  });
}

test('B-REVIEW-003-05 T10: tải lại lỗi giữ khung cuối; chơi lại sạch hoặc về menu', async t => {
  const pairs = [];
  let loads = 0;
  const g = fixture(t, [], async () => {
    if (++loads === 2 || loads === 4) throw new Error();
    return { create, step(s, pair) { pairs.push(pair); return step(s, pair); } };
  });
  const { arena, clock, hud, status, error, menu, match, replay, back } = g.ui;
  await g.click('local');
  for (const [attempt, lastTick] of [[2, 17], [4, 18]]) {
    assert.ok(g.key('Space'));
    await g.tick(17);
    assert.equal(status.textContent, unknown);
    const frame = arena.paints, finalHud = hud.textContent, finalClock = clock.textContent;
    assert.ok(finalClock.endsWith(`Nhịp ${lastTick}/600`));
    assert.ok(frame > 0 && finalHud);
    replay.focus();
    await g.click('replay');
    assert.equal(loads, attempt);
    assert.ok(menu.hidden && !match.hidden && !arena.hidden && !replay.hidden && !back.hidden);
    assert.ok(g.doc.activeElement === replay);
    assert.match(error.textContent, /không thể chơi lại/i);
    arena.focus();
    assert.equal(g.key('KeyD'), false);
    await g.tick();
    assert.equal(g.intervals.size, 0);
    assert.equal(arena.paints, frame);
    assert.equal(hud.textContent, finalHud);
    assert.equal(status.textContent, unknown);
    assert.equal(clock.textContent, finalClock);
    if (attempt === 2) {
      await g.click('replay');
      assert.equal(error.textContent, '');
      assert.ok(g.doc.activeElement === arena && replay.hidden);
      assert.match(clock.textContent, /Nhịp 0\/600/);
      g.key('Space', { repeat: true });
      await g.tick();
      assert.deepEqual(pairs.at(-1), ['idle', 'idle']);
      assert.match(clock.textContent, /Nhịp 1\/600/);
    }
  }
  await g.click('back');
  assert.ok(!menu.hidden && match.hidden && g.doc.activeElement === g.ui.local);
  assert.equal(error.textContent + status.textContent, '');
  g.trace([]);
});

// Simulate the native default after the target and window handlers both ran.
async function enter(g, repeat = false) {
  const target = g.doc.activeElement;
  assert.ok(target && !target.hidden && !target.disabled);
  const event = { target, code: 'Enter', key: 'Enter', repeat };
  const defaultPrevented = target.fire('keydown', event);
  const blocked = g.win.fire('keydown', { ...event, defaultPrevented });
  if (!blocked) {
    if (target === g.ui.code) g.ui.join.fire('submit');
    else target.fire('click');
  }
  await flush();
  return blocked;
}

async function backToMenu(g, control, origin) {
  g.time(0);
  g.ui[control].focus();
  assert.equal(await enter(g), false);
  assert.ok(g.doc.activeElement === g.ui[origin]);
  for (const ms of [410, 820]) {
    g.time(ms);
    assert.ok(await enter(g, true));
    assert.ok(!g.ui.menu.hidden && g.ui.match.hidden && g.doc.activeElement === g.ui[origin]);
    assert.equal(g.intervals.size + g.deadlines.size, 0);
  }
  assert.equal(g.key('Tab'), false);
}

test('B-REVIEW-003-01 B06: Enter qua replay nhanh không kích hoạt create dưới focus mới', async t => {
  const m = member(0), start = [['/api/create', {}], ['/api/state', m]];
  const g = fixture(t, [m, over(null), m, play(0), ok]);
  await g.click('create');
  assert.equal(g.ui.status.textContent, unknown);
  await backToMenu(g, 'replay', 'create');
  g.trace(start); // No leave on over, no second create or join.
  assert.equal(await enter(g), false);
  assert.ok(g.doc.activeElement === g.ui.arena);
  await g.click('back');
  g.trace([...start, ...start, ['/api/leave', m]]);
});

test('B-QA-003-2 T47/T52: Enter qua back lobby, repeat sau 410 ms, chỉ click mới tạo', async t => {
  const m = member(1), alone = waiting(undefined, [false, true]);
  const round = [['/api/lobby/create', { seat: 1 }], ['/api/state', m], ['/api/leave', m]];
  const g = fixture(t, [m, alone, ok, m, alone, ok]);
  g.ui.seat.value = '1';
  await g.click('hostLobby');
  assert.ok(!g.ui.ready.hidden);
  await backToMenu(g, 'back', 'hostLobby');
  g.trace(round);
  await g.click('hostLobby');
  assert.ok(g.ui.menu.hidden && !g.ui.ready.hidden);
  await g.click('back');
  g.trace([...round, ...round]);
});

for (const lobby of [false, true]) {
  test(`B-REVIEW-003-01: giữ Enter không join ${lobby ? 'lobby' : 'nhanh'} kể cả khi đã nhập mã`, async t => {
    const m = member(lobby ? 0 : 1), origin = lobby ? 'joinLobby' : 'code';
    const post = lobby ? ['/api/lobby/join', m] : ['/api/join', { room: m.room }];
    const round = [post, ['/api/state', m]];
    const g = fixture(t, [m, over(1), m, play(0), ok]);
    g.ui.seat.value = String(m.seat);
    g.ui.code.value = m.room;
    g.ui[origin].focus();
    assert.equal(await enter(g), false);
    await backToMenu(g, 'replay', origin);
    g.ui.code.value = m.room;
    assert.ok(await enter(g, true));
    assert.ok(!g.ui.menu.hidden && g.ui.match.hidden);
    g.trace(round);
    assert.equal(await enter(g), false);
    await g.click('back');
    g.trace([...round, ...round, ['/api/leave', m]]);
  });
}

test('B-QA-003-2: không khởi động lại local; Enter trận, Tab và luyện vẫn dùng được', async t => {
  const pairs = [];
  let starts = 0;
  const g = fixture(t, [], {
    create(seed) { starts++; return create(seed); },
    step(state, pair) { pairs.push(pair); return step(state, pair); },
  });
  await g.click('local');
  await backToMenu(g, 'back', 'local');
  assert.equal(starts, 1);
  assert.equal(await enter(g), false);
  assert.equal(starts, 2);
  assert.equal(g.key('Tab'), false);
  assert.ok(g.key('Enter'));
  await g.tick();
  g.key('Enter', { repeat: true });
  await g.tick();
  assert.deepEqual(pairs, [['idle', 'bomb'], ['idle', 'idle']]);
  await g.click('back');
  const [panel] = g.ui.practice.children;
  panel.open = true;
  const [, , sequence, editor] = panel.children;
  editor.children.find(node => node.textContent === 'Phải').focus();
  assert.equal(await enter(g), false);
  assert.ok(await enter(g, true));
  assert.equal(sequence.textContent, '1/16 bước: Phải');
  assert.equal(starts, 2);
  g.trace([]);
});

for (const host of [1, 0]) {
  test(`B-REVIEW-003-06 / B-QA-003-1: chủ ${host}, khách ${1 - host}, công bố từng đổi ở cả hai tab`, async t => {
    const guest = 1 - host;
    const tabs = [0, 1].map(seat => {
      const m = member(seat), replies = [m], g = fixture(t, replies);
      const writes = [];
      let text = '';
      Object.defineProperty(g.ui.status, 'textContent', {
        get: () => text,
        set(value) { writes.push(value); text = value; },
      });
      g.ui.seat.value = String(seat);
      const calls = [seat === host ? ['/api/lobby/create', { seat }] : ['/api/lobby/join', m]];
      function queue(snapshot) {
        replies.push(snapshot);
        calls.push(['/api/state', m]);
      }
      return { g, m, writes, queue, calls, replies };
    });
    const a = tabs[host], b = tabs[guest];
    a.queue(waiting(undefined, [host === 0, host === 1]));
    await a.g.click('hostLobby');
    assert.equal(a.g.ui.status.textContent, `Đang chờ · Ghế ${host} đã vào phòng`);
    a.writes.length = 0;
    a.g.ui.back.focus();
    b.g.ui.code.value = b.m.room;
    b.queue(waiting());
    await b.g.click('joinLobby');
    assert.equal(b.g.ui.status.textContent, 'Đang chờ · Ghế 0 đã vào phòng. Ghế 1 đã vào phòng');
    b.writes.length = 0;
    a.queue(waiting());
    await a.g.tick();
    assert.deepEqual(a.writes.splice(0), [`Đang chờ · Ghế ${guest} đã vào phòng`]);
    assert.ok(a.g.doc.activeElement === a.g.ui.back);

    for (const seat of [host, guest]) {
      const actor = tabs[seat], peer = tabs[1 - seat];
      actor.g.ui.ready.focus();
      peer.g.ui.back.focus();
      for (const value of [true, false]) {
        const snapshot = waiting([seat === 0 && value, seat === 1 && value]);
        const ack = Promise.withResolvers();
        actor.replies.push(ack.promise);
        actor.calls.push(['/api/ready', { ...actor.m, ready: value }]);
        actor.queue(snapshot);
        assert.equal(await enter(actor.g), false);
        assert.ok(!actor.g.ui.ready.hidden && !actor.g.ui.ready.disabled);
        assert.equal(actor.g.ui.ready.getAttribute('aria-disabled'), 'true');
        assert.deepEqual(actor.writes, []);
        ack.resolve(ok);
        await flush();
        assert.ok(await enter(actor.g, true));
        peer.queue(snapshot);
        await peer.g.tick();
        for (const tab of tabs) {
          const { g, writes } = tab;
          assert.deepEqual(writes.splice(0), [`Đang chờ · Ghế ${seat} đã ${value ? '' : 'hủy '}sẵn sàng`]);
          assert.equal(g.ui.ready.getAttribute('aria-disabled'), 'false');
          assert.equal(g.ui.ready.getAttribute('aria-pressed'), String(tab === actor && value));
          tab.queue(structuredClone(snapshot));
          await g.tick();
          assert.deepEqual(writes, []);
          assert.ok(g.doc.activeElement === (tab === actor ? g.ui.ready : g.ui.back));
        }
      }
    }
    for (const { g, writes, queue, calls } of tabs) {
      for (const tick of [0, 0, 1, 2]) queue(play(tick));
      await g.tick(4);
      assert.deepEqual(writes, ['Đang đấu']);
      for (const node of [g.ui.roster, g.ui.clock, g.ui.hud]) {
        assert.equal(node.getAttribute('aria-live'), null);
        assert.equal(node.getAttribute('role'), null);
      }
      g.trace(calls);
      queue(over(null));
      await g.tick();
      await g.click('back');
      g.trace(calls);
    }
  });
}
