import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as flush } from 'node:timers/promises';
import { isDeepStrictEqual } from 'node:util';
import { create, step } from '../../core/index.mjs';
import { draw, mount } from '../main.mjs';

const ids = 'menu match code status hint error identity clock arena back replay local create join seat hostLobby joinLobby ready roster retry hud practice';
const unknown = 'Đã kết thúc; chưa xác định kết quả';
// Keep membership fields in the strict comparison, not in a failure diff.
function sameRequests(actual, expected) {
  assert.ok(isDeepStrictEqual(actual, expected), 'Sai thứ tự, route hoặc nội dung POST');
}
const ok = { ok: true };
const waiting = { status: 'waiting', state: null };
const closed = { status: 'closed', state: null };
const play = (tick = 0) => ({ status: 'play', state: { ...create(1), tick } });
const over = winner => ({ status: 'over', state: { ...create(1), tick: 17, phase: 'over', winner } });
const host = { room: 'test-room', seat: 0 };
const guest = { ...host, seat: 1 };

function target() {
  const handlers = new Map();
  return {
    hidden: false, value: '', textContent: '',
    addEventListener(type, fn) { handlers.set(type, fn); },
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    setAttribute(name, value) { this[name] = String(value); },
    removeAttribute(name) { delete this[name]; },
    getAttribute(name) { return this[name] ?? null; },
    append(...nodes) { this.children.push(...nodes); },
    appendChild(node) { this.append(node); return node; },
    replaceChildren(...nodes) { this.children = nodes; },
    focus() {
      if (this.ownerDocument.activeElement === this) return;
      this.ownerDocument.activeElement?.fire('blur');
      this.ownerDocument.activeElement = this;
      this.fire('focus');
    },
    fire(type, props = {}) {
      const event = { type, target: this, preventDefault() { this.prevented = true; }, ...props };
      handlers.get(type)?.(event);
      return !!event.prevented;
    },
  };
}

function canvas() {
  const marks = [];
  const ctx = {
    fillRect(...args) { marks.push(['rect', this.fillStyle, ...args]); },
    beginPath() {}, fill() {},
    arc(x, y, radius) { marks.push(['arc', this.fillStyle, x, y, radius]); },
    fillText(...args) { marks.push(['text', this.fillStyle, ...args]); },
  };
  return { ...target(), marks, getContext: type => type === '2d' ? ctx : null };
}

// Synthetic DOM, clock and transport. A flush drains pending async handlers, not ticks.
function setup(replies = [], loadCore = async () => ({ create, step })) {
  const doc = {
    ...target(), getElementById: id => ui[id],
    createElement(tag) {
      const node = tag === 'canvas' ? canvas() : target();
      return Object.assign(node, { ownerDocument: doc, tagName: tag.toUpperCase() });
    },
    createTextNode: textContent => ({ textContent }),
    createDocumentFragment: () => doc.createElement('fragment'),
  };
  const ui = Object.fromEntries(ids.split(' ').map(id => [id, doc.createElement('div')]));
  ui.arena = doc.createElement('canvas');
  const calls = [], timers = new Map();
  let now = 0, id = 0, imports = 0;
  const win = {
    ...target(),
    setInterval(fn, ms) {
      timers.set(++id, { fn, ms, due: now + ms });
      return id;
    },
    clearInterval(key) { timers.delete(key); },
    setTimeout(fn, ms) {
      const key = this.setInterval(() => { timers.delete(key); fn(); }, ms);
      return key;
    },
    clearTimeout(key) { timers.delete(key); },
    async fetch(url, options) {
      calls.push({ url, ...options, body: JSON.parse(options.body) });
      const reply = await replies.shift();
      if (reply instanceof Error) throw reply;
      if (!reply) throw new Error('Unexpected request');
      const status = reply.http ?? 200;
      return { status, ok: status === 200, json: async () => reply };
    },
  };
  mount(doc, win, () => { imports++; return loadCore(); });
  return {
    win, ui, timers, calls, get imports() { return imports; },
    requests: () => calls.map(({ url, body }) => [url, body]),
    key: (code, type = 'keydown', props) => win.fire(type, { code, target: doc.activeElement, ...props }),
    click(name) { ui[name].fire('click'); return flush(); },
    join() {
      ui.code.value = `  ${guest.room}  `;
      assert.ok(ui.join.fire('submit'));
      return flush();
    },
    async advance(ms = 100) {
      const end = now + ms;
      while (timers.size && Math.min(...[...timers.values()].map(t => t.due)) <= end) {
        now = Math.min(...[...timers.values()].map(t => t.due));
        for (const timer of timers.values()) {
          if (timer.due !== now) continue;
          timer.due += timer.ms;
          timer.fn();
        }
        await flush();
      }
      now = end;
    },
  };
}

test('HTML tiếng Việt trỏ tới CSS và module thật, có hướng dẫn hai ghế', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /lang="vi"/);
  assert.match(html, /href="\/client\/style.css"/);
  assert.match(html, /type="module" src="\/client\/main.mjs"/);
  assert.match(html, /Space/);
  assert.match(html, /Enter/);
  assert.doesNotMatch(html, /https?:|<img|<audio|<video/);
  assert.ok(readFileSync(new URL('../style.css', import.meta.url), 'utf8').trim());
});

test('Canvas phân biệt tường, nền, khối, đồ, ghế, bom cùng ô và tia', () => {
  const c = canvas();
  draw(c, { grid: ['#.+*'], players: [], bombs: [], blasts: [] });
  assert.equal(c.width, 256);
  assert.equal(c.height, 64);
  assert.ok(c.marks.some(([, color, x]) => color === '#505d83' && x === 3));
  assert.ok(c.marks.some(([shape, , x]) => shape === 'arc' && x === 96));
  assert.ok(c.marks.some(([, color, x]) => color === '#aa6e53' && x === 134));
  assert.ok(c.marks.some(([, , label, x]) => label === '◆' && x === 224));
  c.marks.length = 0;
  const first = step(create(1), ['bomb', 'idle']);
  draw(c, first);
  const labels = () => c.marks.filter(([kind]) => kind === 'text').map(m => m.slice(2));
  assert.ok(labels().some(([text, x, y]) => text === '0' && x === 96 && y === 96));
  assert.ok(labels().some(([text, x]) => text === '16' && x !== 96));
  assert.ok(labels().some(([text, x]) => text === '1' && x === 736));
  let last = first;
  for (let i = 0; i < 16; i++) last = step(last, ['idle', 'idle']);
  c.marks.length = 0;
  draw(c, last);
  assert.equal(c.marks.filter(([, color]) => color === '#f76554').length, last.blasts.length);
  assert.ok(labels().some(([text]) => text === '×'));
});

test('local: seed, nhịp 100 ms, state trả về, hướng, nhả, nhấn nhanh, repeat và blur', async () => {
  const actions = [], seeds = [];
  const g = setup([], async () => ({
    create(seed) { seeds.push(seed); return create(seed); },
    step(state, pair) { actions.push([state.tick, ...pair]); return step(state, pair); },
  }));
  assert.equal(g.key('Space'), false);
  await g.click('local');
  assert.deepEqual(seeds, [1]);
  assert.match(g.ui.clock.textContent, /60\.0 s · Nhịp 0\/600/);
  assert.equal(g.key('KeyD'), true);
  assert.equal(g.key('ArrowLeft'), true);
  await g.advance(99);
  assert.equal(actions.length, 0);
  await g.advance(1);
  g.key('KeyW');
  g.key('ArrowUp');
  await g.advance();
  g.key('KeyW', 'keyup');
  g.key('ArrowUp', 'keyup');
  await g.advance();
  g.key('KeyD', 'keyup');
  g.key('ArrowLeft', 'keyup');
  g.key('KeyA'); g.key('KeyA', 'keyup');
  g.key('ArrowRight'); g.key('ArrowRight', 'keyup');
  await g.advance();
  g.key('KeyS'); g.key('ArrowDown');
  await g.advance();
  g.key('Space'); g.key('Enter');
  await g.advance();
  g.key('Space', 'keydown', { repeat: true });
  await g.advance();
  g.key('Enter');
  g.win.fire('blur');
  await g.advance();
  assert.deepEqual(actions, [
    [0, 'right', 'left'], [1, 'up', 'up'], [2, 'idle', 'idle'], [3, 'left', 'right'],
    [4, 'down', 'down'], [5, 'bomb', 'bomb'], [6, 'idle', 'idle'], [7, 'idle', 'idle'],
  ]);
  sameRequests(g.calls, []);
  await g.click('back');
  assert.equal(g.timers.size, 0);
  assert.equal(g.key('KeyD'), false);
});

test('local với core thật: thắng ghế 0, ghế 1, hòa, giữ khung và chơi lại sạch', async () => {
  const outcomes = [];
  const g = setup([], async () => ({
    create,
    step(state, pair) {
      const next = step(state, pair);
      if (next.phase === 'over') outcomes.push(next.winner);
      return next;
    },
  }));
  for (const keys of [['Enter'], ['Space'], ['Space', 'Enter']]) {
    await g.click(g.imports ? 'replay' : 'local');
    assert.equal(g.ui.status.textContent, 'Đang đấu');
    for (const key of keys) g.key(key);
    await g.advance(1700);
    assert.equal(g.ui.status.textContent, unknown);
    assert.match(g.ui.clock.textContent, /17\/600/);
    assert.equal(g.ui.arena.hidden, false);
    assert.equal(g.ui.replay.hidden, false);
    assert.equal(g.timers.size, 0);
    const n = g.ui.arena.marks.length;
    assert.equal(g.key('Space'), false);
    await g.advance(200);
    assert.equal(g.ui.arena.marks.length, n);
  }
  assert.deepEqual(outcomes, [0, 1, null]);
});

test('tạo phòng: chờ, ghế 0, seq, bỏ phím ghế khác, blur, rời giữa trận', async () => {
  const g = setup([host, waiting, play(), play(1), ok, play(2), ok, play(3), ok]);
  await g.click('create');
  assert.equal(g.ui.status.textContent, 'Chờ ghế 1');
  assert.ok(/ghế 0/.test(g.ui.identity.textContent));
  assert.equal(g.key('Space'), false);
  await g.advance();
  assert.equal(g.key('ArrowLeft'), false);
  g.key('KeyD');
  await g.advance();
  g.key('KeyD', 'keyup');
  g.key('KeyD');
  await g.advance();
  g.win.fire('blur');
  await g.advance();
  await g.click('back');
  await g.advance(300);
  assert.equal(g.imports, 0);
  assert.equal(g.timers.size, 0);
  assert.ok(g.ui.identity.textContent === '');
  const state = ['/api/state', host];
  sameRequests(g.requests(), [
    ['/api/create', {}], state, state, state, ['/api/input', { ...host, seq: 1, action: 'right' }],
    state, ['/api/input', { ...host, seq: 2, action: 'right' }], state, ['/api/leave', host],
  ]);
  for (const call of g.calls) {
    assert.equal(call.method, 'POST');
    assert.deepEqual(call.headers, { 'Content-Type': 'application/json' });
  }
});

test('vào ghế 1, kết thúc, chơi lại qua menu, tạo phòng mới ghế 0 và đặt lại seq, closed', async () => {
  const next = { room: 'new-room', seat: 0 };
  const g = setup([guest, play(), play(1), ok, over(0), next, play(), play(1), ok, closed]);
  await g.join();
  assert.ok(g.ui.code.value === '');
  assert.ok(/ghế 1/.test(g.ui.identity.textContent));
  assert.equal(g.key('KeyW'), false);
  g.key('Enter'); g.key('Enter', 'keyup');
  await g.advance(200);
  assert.equal(g.ui.status.textContent, unknown);
  assert.equal(g.timers.size, 0);
  assert.equal(g.key('ArrowUp'), false);
  await g.click('replay');
  assert.equal(g.ui.menu.hidden, false);
  assert.equal(g.calls.length, 5);
  await g.click('create');
  g.key('KeyS');
  await g.advance(200);
  assert.equal(g.imports, 0);
  assert.equal(g.ui.status.textContent, 'Phòng đã đóng');
  assert.equal(g.timers.size, 0);
  assert.equal(g.ui.arena.hidden, true);
  const a = ['/api/state', guest], b = ['/api/state', next];
  sameRequests(g.requests(), [
    ['/api/join', { room: guest.room }], a, a, ['/api/input', { ...guest, seq: 1, action: 'bomb' }], a,
    ['/api/create', {}], b, b, ['/api/input', { ...next, seq: 1, action: 'down' }], b,
  ]);
});

test('không chồng poll hay input cùng loại, không gửi hai lệnh cùng tick, đọc kết quả sau 409 cuối trận', async () => {
  const state = Promise.withResolvers(), input = Promise.withResolvers(), during = Promise.withResolvers();
  const g = setup([guest, play(), state.promise, input.promise, during.promise, play(1), play(2),
    { http: 409, error: 'not playing' }, over(null)]);
  await g.join();
  g.key('ArrowUp');
  await g.advance(400);
  assert.equal(g.calls.length, 3);
  state.resolve(play(1));
  await flush();
  assert.equal(g.calls.length, 4);
  g.key('ArrowDown');
  await g.advance(300);
  assert.equal(g.calls.length, 5);
  sameRequests(g.requests().at(-1), ['/api/state', guest]);
  input.resolve(ok);
  during.resolve(play(1));
  await flush();
  g.key('ArrowLeft');
  await g.advance();
  assert.equal(g.calls.length, 6);
  g.key('ArrowUp', 'keyup');
  g.key('ArrowUp');
  await g.advance(300);
  assert.equal(g.ui.status.textContent, unknown);
  assert.equal(g.timers.size, 0);
  assert.deepEqual(g.calls.filter(c => c.url === '/api/input').map(c => c.body.seq), [1, 2]);
});

test('mã rỗng, lỗi HTTP, lỗi mạng và lỗi tải core đều có đường về', async () => {
  const g = setup([{ http: 404, error: 'unknown room' }, { http: 409, error: 'not available' },
    host, play(), new Error('network'), ok], async () => { throw new Error(); });
  g.ui.join.fire('submit');
  assert.equal(g.calls.length, 0);
  assert.match(g.ui.error.textContent, /nhập mã/);
  await g.join();
  assert.match(g.ui.error.textContent, /Không tìm/);
  await g.join();
  assert.match(g.ui.error.textContent, /không còn trống/);
  await g.click('create');
  g.key('KeyD');
  await g.advance(500);
  assert.equal(g.ui.retry.hidden, false);
  assert.equal(g.key('KeyD'), false);
  assert.equal(g.timers.size, 0);
  await g.click('back');
  assert.match(g.ui.error.textContent, /Lỗi kết nối/);
  assert.equal(g.ui.menu.hidden, false);
  assert.ok(g.ui.identity.textContent === '');
  assert.equal(g.timers.size, 0);
  assert.equal(g.key('KeyD'), false);
  assert.equal(g.calls.at(-1).url, '/api/leave');
  await g.click('local');
  assert.match(g.ui.error.textContent, /Không thể chạy/);
  assert.equal(g.timers.size, 0);
});

test('lỗi input khóa trận; lượt sau hiển thị hết giờ, không suy hòa từ server', async () => {
  const end = over(null);
  end.state.tick = end.state.limit;
  const g = setup([guest, play(), play(1), { http: 409, error: 'invalid sequence' }, ok,
    host, play(599), end]);
  await g.join();
  g.key('ArrowDown');
  await g.advance(300);
  assert.equal(g.ui.retry.hidden, false);
  assert.equal(g.key('ArrowDown'), false);
  assert.equal(g.timers.size, 0);
  await g.click('back');
  assert.equal(g.timers.size, 0);
  assert.equal(g.ui.menu.hidden, false);
  assert.match(g.ui.error.textContent, /không nhận lệnh/);
  sameRequests(g.requests().at(-1), ['/api/leave', guest]);
  await g.click('create');
  assert.match(g.ui.clock.textContent, /0\.1 s · Nhịp 599\/600/);
  await g.advance(300);
  assert.match(g.ui.clock.textContent, /0\.0 s · Nhịp 600\/600/);
  assert.equal(g.ui.status.textContent, unknown);
  assert.equal(g.ui.error.textContent, '');
  assert.equal(g.timers.size, 0);
  assert.equal(g.calls.length, 8);
});

test('CRB-1: rời sau khi cấp ghế nhưng trước khi nhận join 200 đóng phòng cho chủ', async () => {
  const release = Promise.withResolvers(), leave = Promise.withResolvers();
  const g = setup([guest, leave.promise]);
  let peer = waiting;
  const fetch = g.win.fetch;
  g.win.fetch = async (url, options) => {
    const response = await fetch(url, options);
    if (url === '/api/join' && response.ok) {
      peer = play(); // Máy chủ đã bắt đầu trận trước khi khách nhận được phản hồi.
      await release.promise;
      options.signal?.throwIfAborted();
    }
    if (url === '/api/leave' && response.ok) peer = closed;
    return response;
  };
  await g.join();
  assert.equal(peer.status, 'play');
  await g.click('back');
  assert.equal(g.ui.menu.hidden, false);
  assert.equal(g.calls.length, 1);
  release.resolve();
  await flush();
  sameRequests(g.requests(), [['/api/join', { room: guest.room }], ['/api/leave', guest]]);
  assert.match(g.ui.error.textContent, /xác nhận/);
  leave.resolve(ok);
  await flush();
  await g.advance(300);
  assert.deepEqual(peer, { status: 'closed', state: null });
  assert.equal(g.ui.error.textContent, '');
  assert.equal(g.timers.size, 0);
  assert.equal(g.calls.length, 2);
});

test('CRB-1: join trễ bị từ chối không rời đoán ghế, mất xác nhận phải cảnh báo', async () => {
  for (const [reply, ack, warning] of [
    [{ http: 409, error: 'not available' }, null, false],
    [new Error('network'), null, true],
    [{ ...guest, seat: 0 }, null, true],
    [guest, new Error('network'), true],
    [guest, { http: 409, error: 'conflict' }, true],
    [guest, { ok: false }, true],
  ]) {
    const late = Promise.withResolvers();
    const g = setup([late.promise, ack]);
    await g.join();
    await g.click('back');
    assert.match(g.ui.error.textContent, /xác nhận/);
    late.resolve(reply);
    await flush();
    sameRequests(g.requests().slice(1), ack ? [['/api/leave', guest]] : []);
    if (warning) assert.match(g.ui.error.textContent, /chưa xác nhận/);
    else assert.equal(g.ui.error.textContent, '');
    assert.equal(g.timers.size, 0);
  }
});

test('CRB-1: join cũ được dọn riêng, không khởi động poll hoặc làm lỗi lượt mới', async () => {
  const late = Promise.withResolvers();
  const next = { room: 'new-room', seat: 0 };
  const g = setup([late.promise, next, waiting, new Error('network'), play(), ok]);
  await g.join();
  await g.click('back');
  await g.click('create');
  late.resolve(guest);
  await flush();
  sameRequests(g.requests().at(-1), ['/api/leave', guest]);
  assert.equal(g.ui.status.textContent, 'Chờ ghế 1');
  assert.equal(g.ui.error.textContent, '');
  assert.equal(g.timers.size, 1);
  await g.advance();
  assert.equal(g.ui.status.textContent, 'Đang đấu');
  await g.click('back');
  sameRequests(g.requests(), [
    ['/api/join', { room: guest.room }], ['/api/create', {}], ['/api/state', next],
    ['/api/leave', guest], ['/api/state', next], ['/api/leave', next],
  ]);
  assert.equal(g.timers.size, 0);
});

test('rời khi state chậm: hủy poll, không vẽ hoặc gửi lệnh cũ sau khi chuyển local', async () => {
  const late = Promise.withResolvers();
  const g = setup([host, play(), late.promise, ok]);
  await g.click('create');
  g.key('KeyD');
  await g.advance();
  await g.click('back');
  assert.equal(g.calls[2].signal.aborted, true);
  await g.click('local');
  late.resolve(over(1));
  await flush();
  await g.advance();
  assert.equal(g.ui.status.textContent, 'Đang đấu');
  assert.match(g.ui.clock.textContent, /Nhịp 1\/600/);
  assert.equal(g.timers.size, 1);
  assert.equal(g.calls.length, 4);
  g.win.fire('pagehide');
  assert.equal(g.timers.size, 0);
});

test('phản hồi muộn từ import, create, input và leave không tác động lượt mới', async () => {
  const core = Promise.withResolvers(), late = Promise.withResolvers();
  const input = Promise.withResolvers(), leave = Promise.withResolvers();
  const g = setup([late.promise, guest, play(), play(1), input.promise, leave.promise, host, waiting, ok],
    () => core.promise);
  await g.click('local');
  await g.click('back');
  await g.click('create');
  await g.click('back');
  await g.join();
  g.key('ArrowLeft');
  await g.advance();
  await g.click('back');
  await g.click('create');
  core.resolve({ create, step });
  late.resolve(host);
  input.reject(new Error());
  leave.reject(new Error());
  await flush();
  assert.equal(g.ui.status.textContent, 'Chờ ghế 1');
  assert.equal(g.ui.error.textContent, '');
  assert.equal(g.timers.size, 1);
  assert.equal(g.calls.length, 8);
  g.win.fire('pagehide');
  await flush();
  assert.equal(g.timers.size, 0);
  assert.equal(g.calls.at(-1).url, '/api/leave');
});
