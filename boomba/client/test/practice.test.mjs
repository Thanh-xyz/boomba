import test from 'node:test';
import assert from 'node:assert/strict';
import { getEventListeners } from 'node:events';
import { drill } from '../../next-002/drill/drill.mjs';
import { mountPractice } from '../practice.mjs';

// Only the menu subtree exists. No window, document listeners or real renderer.
class Element extends EventTarget {
  children = [];
  attributes = new Map();
  hidden = false;
  disabled = false;

  constructor(ownerDocument, tag) {
    super();
    this.ownerDocument = ownerDocument;
    this.tag = tag;
  }

  appendChild(child) { this.children.push(child); }
  setAttribute(name, value) { this.attributes.set(name, value); }
  focus() { this.ownerDocument.activeElement = this; }
  tree() { return [this, ...this.children.flatMap(child => child.tree())]; }
}

function setup() {
  const doc = { hidden: false, createElement: tag => new Element(doc, tag) };
  const root = doc.createElement('div');
  const calls = [];
  const { reset } = mountPractice(root, (target, state) => {
    target.width = 832;
    calls.push({ target, state: structuredClone(state) });
  });
  const find = tag => root.tree().filter(node => node.tag === tag);
  const [panel] = find('details');
  const [seat] = find('select');
  const [canvas] = find('canvas');
  const [sequence, outcome, caption] = find('p').filter(p => p.attributes.get('role') === 'status');
  const button = name => {
    const matches = find('button').filter(b => b.textContent === name);
    assert.equal(matches.length, 1, name);
    return matches[0];
  };
  function click(name) {
    const control = button(name);
    assert.ok(panel.open && !control.disabled, name);
    assert.ok(panel.children.some(group => !group.hidden && group.children.includes(control)), name);
    control.focus();
    control.dispatchEvent(new Event('click'));
  }
  assert.equal(panel.open, false);
  panel.open = true;
  return { doc, root, reset, calls, find, panel, seat, canvas, sequence, outcome, caption, button, click };
}

function compareFrames(ui, moves) {
  const { trace } = drill(1, Number(ui.seat.value), moves);
  const start = ui.calls.length;
  ui.click('Chạy thử');
  assert.equal(ui.doc.activeElement, ui.button('Khung sau'));
  for (let i = 0; i < trace.length; i++) {
    if (i) ui.click('Khung sau');
    assert.equal(ui.calls.length, start + i + 1);
    assert.equal(ui.calls.at(-1).target, ui.canvas);
    assert.deepEqual(ui.calls.at(-1).state, trace[i]);
    assert.match(ui.caption.textContent, new RegExp(`^Tick ${i}/17 `));
    assert.equal(ui.button('Khung trước').disabled, i === 0);
    assert.equal(ui.button('Khung sau').disabled, i === 17);
  }
  assert.equal(ui.doc.activeElement, ui.button('Khung trước'));
  return trace;
}

test('Menu gọn, hai ghế riêng, không vẽ hoặc chạy trước khi yêu cầu', () => {
  const ui = setup();
  assert.equal(ui.find('summary')[0].textContent, 'Luyện né bom');
  assert.match(ui.find('p')[0].textContent, /seed 1.*đặt bom ở tick 1.*tick 2/);
  assert.deepEqual(ui.find('option').map(o => o.value), ['0', '1']);
  assert.equal(ui.seat.value, '0');
  assert.equal(ui.find('canvas').length, 1);
  assert.ok(ui.canvas.attributes.get('aria-label'));
  assert.ok(ui.find('button').every(b => b.type === 'button'));
  assert.equal(ui.button('Hoàn tác').disabled, true);
  assert.equal(ui.button('Xóa hết').disabled, true);
  assert.equal(ui.calls.length, 0);
});

for (const [seat, name, move] of [['0', 'Phải', 'right'], ['1', 'Trái', 'left']]) {
  test(`Ghế ${seat}: 0 bước, không sống sót, null không phải mốc 0`, () => {
    const ui = setup();
    ui.seat.value = seat;
    const trace = compareFrames(ui, []);
    assert.equal(trace[1].bombs[0].owner, Number(seat));
    assert.equal(trace[17].players[seat].alive, false);
    assert.ok(ui.outcome.textContent.startsWith(`Ghế ${seat} sau cả chuỗi: không sống sót.`));
    assert.match(ui.outcome.textContent, /không có mốc an toàn/);
    assert.doesNotMatch(ui.outcome.textContent, /k = 0|thắng|hòa|tối ưu/i);
    assert.match(ui.caption.textContent, /Đã kết thúc; chưa xác định kết quả/);
  });

  test(`Ghế ${seat}: sống sau 3 bước, xem xuôi và ngược đúng từng state`, () => {
    const ui = setup();
    ui.seat.value = seat;
    for (let i = 0; i < 3; i++) ui.click(name);
    const trace = compareFrames(ui, [move, move, move]);
    assert.equal(trace[17].players[seat].alive, true);
    assert.match(ui.outcome.textContent, /chuỗi: sống sót.*k bước đầu rồi đứng yên.*k = 3/);
    assert.doesNotMatch(ui.caption.textContent, /kết thúc/);
    for (let i = 16; i >= 0; i--) {
      ui.click('Khung trước');
      assert.deepEqual(ui.calls.at(-1).state, trace[i]);
    }
    assert.equal(ui.calls.length, 35);
    assert.equal(ui.doc.activeElement, ui.button('Khung sau'));
  });
}

test('Đã có tiền tố an toàn nhưng quay lại thì trúng; sửa chuỗi rồi thử lại', () => {
  const ui = setup();
  ['Phải', 'Phải', 'Phải', 'Trái'].forEach(ui.click);
  compareFrames(ui, ['right', 'right', 'right', 'left']);
  assert.match(ui.outcome.textContent, /không sống sót.*k = 3/);
  ui.click('Sửa và thử lại');
  assert.equal(ui.doc.activeElement, ui.seat);
  assert.equal(ui.outcome.textContent, '');
  assert.equal(ui.canvas.width, 0);
  ui.click('Hoàn tác');
  assert.equal(ui.sequence.textContent, '3/16 bước: Phải · Phải · Phải');
  compareFrames(ui, ['right', 'right', 'right']);
  assert.match(ui.outcome.textContent, /chuỗi: sống sót.*k = 3/);
  ui.click('Sửa và thử lại');
  ui.click('Xóa hết');
  assert.match(ui.sequence.textContent, /^0\/16/);
  assert.equal(ui.button('Hoàn tác').disabled, true);
});

test('Hướng bị chặn và đứng yên cùng tính vào k, phân biệt trên từng khung', () => {
  const ui = setup();
  ['Lên', 'Đứng', 'Xuống', 'Xuống', 'Xuống'].forEach(ui.click);
  compareFrames(ui, ['up', 'idle', 'down', 'down', 'down']);
  assert.match(ui.outcome.textContent, /chuỗi: sống sót.*k = 5/);
  for (let i = 17; i > 3; i--) ui.click('Khung trước');
  assert.match(ui.caption.textContent, /Đứng/);
  assert.doesNotMatch(ui.caption.textContent, /bị chặn/);
  ui.click('Khung trước');
  assert.match(ui.caption.textContent, /Lên \(bị chặn\)/);
  ui.click('Khung trước');
  assert.match(ui.caption.textContent, /Tự đặt bom/);
});

test('Bước 16 có hiệu lực; khóa cả 5 nút ở giới hạn và không nhận bước 17', () => {
  const ui = setup();
  ui.seat.value = '1';
  for (let i = 0; i < 13; i++) ui.click('Đứng');
  for (let i = 0; i < 3; i++) ui.click('Lên');
  assert.equal(ui.doc.activeElement, ui.button('Chạy thử'));
  for (const name of ['Lên', 'Xuống', 'Trái', 'Phải', 'Đứng']) {
    assert.equal(ui.button(name).disabled, true);
    ui.button(name).dispatchEvent(new Event('click'));
  }
  assert.match(ui.sequence.textContent, /^16\/16/);
  ui.click('Hoàn tác');
  assert.match(ui.sequence.textContent, /^15\/16/);
  ui.click('Lên');
  compareFrames(ui, [...Array(13).fill('idle'), 'up', 'up', 'up']);
  assert.match(ui.outcome.textContent, /chuỗi: sống sót.*k = 16/);
});

test('Một lần kích hoạt cho một bước; bỏ phím lặp và click khi tab ẩn', () => {
  const ui = setup();
  const control = ui.button('Phải');
  control.focus();
  for (const [key, repeat, allowed] of [['Enter', false, true], ['Enter', true, false], [' ', true, false], ['Tab', true, true]]) {
    const event = Object.assign(new Event('keydown', { cancelable: true }), { key, repeat });
    assert.equal(control.dispatchEvent(event), allowed);
    if (allowed && key === 'Enter') ui.click('Phải');
  }
  ui.doc.hidden = true;
  control.dispatchEvent(new Event('click'));
  ui.button('Chạy thử').dispatchEvent(new Event('click'));
  ui.doc.hidden = false;
  assert.equal(ui.sequence.textContent, '1/16 bước: Phải');
  assert.equal(ui.calls.length, 0);
  compareFrames(ui, ['right']);
});

test('reset và chạy lặp: bỏ trace, ghế, bước cũ; không nhân DOM hoặc listener', () => {
  const ui = setup();
  const nodes = ui.root.tree();
  for (let cycle = 0; cycle < 3; cycle++) {
    ui.seat.value = '1';
    ui.click('Trái');
    assert.equal(ui.sequence.textContent, '1/16 bước: Trái');
    ui.click('Chạy thử');
    ui.click('Khung sau');
    assert.equal(ui.calls.length, (cycle + 1) * 2);
    ui.reset();
    ui.reset();
    assert.equal(ui.panel.open, false);
    assert.equal(ui.canvas.width, 0);
    assert.equal(ui.outcome.textContent, '');
    assert.equal(ui.caption.textContent, '');
    assert.equal(ui.seat.value, '0');
    assert.equal(ui.sequence.textContent, '0/16 bước: Chưa có lệnh');
    ui.button('Khung sau').dispatchEvent(new Event('click'));
    ui.button('Trái').dispatchEvent(new Event('click'));
    assert.equal(ui.calls.length, (cycle + 1) * 2);
    ui.panel.open = true;
  }
  assert.equal(ui.root.tree().length, nodes.length);
  ui.root.tree().forEach((node, i) => assert.equal(node, nodes[i]));
  for (const control of ui.find('button')) {
    assert.equal(getEventListeners(control, 'click').length, 1);
    assert.equal(getEventListeners(control, 'keydown').length, 1);
  }
  compareFrames(ui, []);
  ui.click('Sửa và thử lại');
  ui.click('Lên');
  ui.reset();
  assert.equal(ui.sequence.textContent, '0/16 bước: Chưa có lệnh');
});
