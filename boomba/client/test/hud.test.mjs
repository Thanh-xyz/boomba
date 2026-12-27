import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { create, step } from '../../core/index.mjs';
import { renderHud } from '../hud.mjs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('HTML giữ ID cũ và mới duy nhất, chỉ nạp module chính', () => {
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of [
    'menu', 'local', 'create', 'join', 'code', 'match', 'identity', 'clock', 'status',
    'hint', 'arena', 'back', 'replay', 'error', 'seat', 'hostLobby', 'joinLobby',
    'ready', 'roster', 'retry', 'hud', 'practice',
  ]) assert.ok(ids.includes(id), id);
  assert.match(html, /<html lang="vi">/);
  assert.deepEqual(html.match(/<script\b[^>]*>/g), ['<script type="module" src="/client/main.mjs">']);
  assert.doesNotMatch(html, /https?:|giữ phím|thì hòa/i);
  assert.match(html, /<div id="menu">[\s\S]*<div id="practice"><\/div>\s*<\/div>\s*<div id="match"/);
});

test('mã chung, hai ghế có nhãn, chỉ nút vào nhanh gửi form', () => {
  assert.equal(html.match(/<form\b/g).length, 1);
  assert.equal(html.match(/<\/form>/g).length, 1);
  assert.match(html, /<form id="join"[^>]*>[\s\S]*<input id="code"[^>]*>[\s\S]*<button type="submit">Vào phòng nhanh<\/button>\s*<\/div>\s*<\/fieldset>\s*<\/form>/);
  for (const id of ['code', 'seat']) assert.match(html, new RegExp(`<label for="${id}">[^<]+</label>`));
  const options = html.match(/<select id="seat"[^>]*>([\s\S]*?)<\/select>/)[1];
  assert.deepEqual([...options.matchAll(/<option value="([^"]+)">([^<]+)/g)].map(m => m.slice(1)), [
    ['0', 'Ghế 0 · Tròn'], ['1', 'Ghế 1 · Vuông'],
  ]);
  for (const id of ['local', 'create', 'hostLobby', 'joinLobby', 'back', 'ready', 'retry', 'replay']) {
    const button = html.match(new RegExp(`<button id="${id}"[^>]*>[^<]+</button>`))[0];
    assert.match(button, /type="button"/);
    assert.equal(/\shidden\b/.test(button), ['ready', 'retry', 'replay'].includes(id));
  }
});

test('sân có thể nhận focus, HUD không nằm trong vùng thông báo trực tiếp', () => {
  assert.match(html, /<canvas id="arena"[^>]*tabindex="0"[^>]*aria-label="[^"]+"/);
  assert.match(html, /<h2 id="status" role="status"[^>]*><\/h2>/);
  assert.match(html, /<p id="roster"><\/p>\s*<p id="hud"><\/p>/);
  assert.doesNotMatch(html, /aria-live/);
  assert.match(html, /Mỗi bước cần một lần nhấn mới/);
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /:focus-visible,[^{]*#arena:focus[^{]*\{[^}]*outline: 3px solid/);
});

function fixture() {
  const writes = { roster: 0, hud: 0 };
  const text = { roster: '', hud: '' };
  const doc = {
    getElementById(id) {
      assert.ok(id === 'roster' || id === 'hud', `Ngoài HUD: ${id}`);
      return Object.freeze({
        get textContent() { return text[id]; },
        set textContent(value) {
          assert.equal(typeof value, 'string');
          text[id] = value;
          writes[id]++;
        },
      });
    },
  };
  return { text, writes, render: (snapshot, seat) => renderHud(doc, snapshot, seat) };
}

const waiting = (occupied, ready) => ({ status: 'waiting', state: null, lobby: { occupied, ready } });
const frame = state => ({ status: state.phase, state });

function idle(state, ticks) {
  for (let i = 0; i < ticks; i++) state = step(state, ['idle', 'idle']);
  return state;
}

test('null → chờ → sẵn sàng → hủy; ghế mình không phụ thuộc người tạo', () => {
  const { render, text, writes } = fixture();
  render(null, null);
  assert.deepEqual(text, { roster: '', hud: '' });
  render(waiting([false, true], [false, false]), 1);
  assert.equal(text.roster, 'Ghế 0 · Tròn: Trống\nGhế 1 · Vuông (bạn): Chưa sẵn sàng');
  const ready = waiting([true, true], [false, true]);
  render(ready, 1);
  assert.equal(text.roster, 'Ghế 0 · Tròn: Chưa sẵn sàng\nGhế 1 · Vuông (bạn): Sẵn sàng');
  render(structuredClone(ready), 1);
  assert.deepEqual(writes, { roster: 2, hud: 0 });
  render(waiting([true, true], [false, false]), 1);
  assert.match(text.roster, /Vuông \(bạn\): Chưa sẵn sàng$/);
  assert.equal(text.hud, '');
});

test('phòng nhanh không giả định trạng thái ready, khi chơi đánh dấu đúng ghế số 0', () => {
  const { render, text } = fixture();
  render({ status: 'waiting', state: null }, 0);
  assert.equal(text.roster, 'Ghế 0 · Tròn (bạn): Đang chờ\nGhế 1 · Vuông: Chưa rõ');
  render(frame(create(1)), 0);
  assert.equal(text.roster, 'Ghế 0 · Tròn (bạn): Còn sống · Tầm nổ 2 ô\nGhế 1 · Vuông: Còn sống · Tầm nổ 2 ô');
});

test('chung bàn phím: số bom và từng ngòi theo bước thật, không ghi lại danh sách mỗi nhịp', () => {
  const { render, text, writes } = fixture();
  const first = step(create(1), ['bomb', 'idle']);
  render(frame(first), null);
  assert.doesNotMatch(text.roster, /bạn/);
  assert.equal(text.hud, 'Bom: 1 · Ngòi (nhịp): 16 · Tia: 0 ô · Đồ ◆: 1');
  render(frame(step(first, ['right', 'bomb'])), null);
  assert.equal(text.hud, 'Bom: 2 · Ngòi (nhịp): 15, 16 · Tia: 0 ô · Đồ ◆: 1');
  assert.deepEqual(writes, { roster: 1, hud: 2 });
});

test('phá + bằng bom tại (3,1), né xuống hàng 2 rồi nhặt * tăng tầm', () => {
  const { render, text } = fixture();
  let state = create(1);
  assert.equal(state.grid[2][3], '+');
  for (const action of ['right', 'right', 'bomb', 'left', 'left', 'down']) {
    state = step(state, [action, 'idle']);
  }
  state = idle(state, 13);
  assert.equal(state.phase, 'play');
  assert.equal(state.grid[2][3], '*');
  render(frame(state), 0);
  assert.equal(text.hud, 'Bom: 0 · Ngòi (nhịp): — · Tia: 6 ô · Đồ ◆: 2');
  assert.match(text.roster, /Tròn \(bạn\): Còn sống · Tầm nổ 2 ô/);
  for (const action of ['up', 'right', 'right', 'down']) state = step(state, [action, 'idle']);
  assert.equal(state.grid[2][3], '.');
  assert.equal(state.players[0].range, 3);
  render(frame(state), 0);
  assert.match(text.roster, /Tròn \(bạn\): Còn sống · Tầm nổ 3 ô/);
  assert.equal(text.hud, 'Bom: 0 · Ngòi (nhịp): — · Tia: 0 ô · Đồ ◆: 1');
});

test('over giữ khung cuối, không giải mã winner kể cả null', () => {
  const { render, text } = fixture();
  const end = idle(step(create(1), ['bomb', 'idle']), 16);
  assert.equal(end.phase, 'over');
  assert.equal(end.winner, 1);
  render(frame(end), 1);
  assert.equal(text.roster, 'Ghế 0 · Tròn: Đã bị loại · Tầm nổ 2 ô\nGhế 1 · Vuông (bạn): Còn sống · Tầm nổ 2 ô');
  assert.match(text.hud, /Tia: 5 ô/);
  const both = idle(step(create(1), ['bomb', 'bomb']), 16);
  assert.equal(both.phase, 'over');
  assert.equal(both.winner, null);
  render(frame(both), null);
  assert.equal(text.roster.match(/Đã bị loại/g).length, 2);
  assert.doesNotMatch(text.roster + text.hud, /thắng|thua|hòa/i);
});

test('chuyển lượt, closed và reset xóa dữ liệu cũ; không sửa snapshot', () => {
  const { render, text } = fixture();
  const snapshots = [frame(step(create(1), ['bomb', 'bomb'])), waiting([true, false], [true, false])];
  const original = structuredClone(snapshots);
  render(snapshots[0], 0);
  assert.match(text.hud, /Bom: 2/);
  render(snapshots[1], 0);
  assert.equal(text.hud, '');
  assert.doesNotMatch(text.roster, /Tầm nổ/);
  render({ status: 'closed', state: null }, 0);
  assert.deepEqual(text, { roster: '', hud: '' });
  render(snapshots[0], 0);
  render(null, null);
  assert.deepEqual(text, { roster: '', hud: '' });
  assert.deepEqual(snapshots, original);
});
