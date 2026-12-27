import test from 'node:test';
import assert from 'node:assert/strict';
import { resultView } from './result.mjs';

function local(winner) {
  return { mode: 'local', state: { phase: 'over', winner }, k03Approved: true };
}

function room(winner, seat) {
  return { ...local(winner), mode: 'room', status: 'over', seat };
}

function checkEnd(input, kind, message) {
  const model = resultView(input);
  assert.equal(model.kind, kind);
  assert.equal(model.message, message);
  assert.equal(model.inputLocked, true);
  assert.deepEqual(model.choices, input.mode === 'local' ? [
    { id: 'replay', label: 'Chơi lại' },
    { id: 'menu', label: 'Về menu' },
  ] : [
    { id: 'leave', label: 'Rời phòng' },
    { id: 'leaveToMenu', label: 'Rời phòng để chơi lượt mới qua menu' },
  ]);
}

test('T03: local nêu rõ cả hai ghế, kể cả khi ghế thắng là 0', () => {
  checkEnd(local(0), 'decided', 'Ghế 0 thắng. Ghế 1 thua.');
  checkEnd(local(1), 'decided', 'Ghế 1 thắng. Ghế 0 thua.');
});

test('T04: local hòa không nêu người thắng', () => {
  checkEnd(local(null), 'draw', 'Hai ghế hòa nhau.');
});

test('T05, D01: play của lượt mới không còn kết quả hoặc lựa chọn cũ', () => {
  const previous = resultView(local(1));
  for (const input of [local(null), { ...room(null, 0), status: 'play' }]) {
    const next = resultView({ ...input, state: { phase: 'play', winner: null } });
    assert.deepEqual(next, { kind: 'play', message: '', inputLocked: false, choices: [] });
  }
  assert.equal(previous.kind, 'decided');
});

test('T11: winner sai kiểu, ngoài tập hoặc thiếu không phải hòa', () => {
  for (const winner of [2, -1, '0', '1', false, true, undefined]) {
    for (const input of [local(winner), room(winner, 0)]) {
      checkEnd(input, 'unknown', 'Đã kết thúc; chưa xác định kết quả');
    }
  }
});

test('T38: cùng ghế thắng, kết quả phụ thuộc ghế mình; không có rematch', () => {
  checkEnd(room(0, 1), 'decided', 'Ghế 0 thắng. Bạn thua ở ghế 1.');
  checkEnd(room(0, 0), 'decided', 'Ghế 0 thắng. Bạn thắng ở ghế 0.');
  checkEnd(room(1, 0), 'decided', 'Ghế 1 thắng. Bạn thua ở ghế 0.');
  checkEnd(room(1, 1), 'decided', 'Ghế 1 thắng. Bạn thắng ở ghế 1.');
});

test('T39: hòa trong phòng khóa nhập; đọc lại cùng dữ liệu cho cùng kết quả', () => {
  const input = room(null, 1);
  Object.freeze(input.state);
  Object.freeze(input);
  checkEnd(input, 'draw', 'Hai ghế hòa nhau.');
  const first = resultView(input);
  const second = resultView(input);
  assert.deepEqual(first, second);
  assert.notStrictEqual(first.choices, second.choices);
});

test('T40, K03: chỉ boolean true mới cho phép giải mã thắng hoặc hòa', () => {
  for (const input of [local(0), local(null), room(1, 0), room(null, 1)]) {
    for (const k03Approved of [undefined, false, 1, 'true']) {
      checkEnd({ ...input, k03Approved }, 'unknown', 'Đã kết thúc; chưa xác định kết quả');
    }
  }
});

test('T41: closed không phán xử, chỉ cho về menu', () => {
  const model = resultView({ ...room(1, 0), status: 'closed', state: null });
  assert.deepEqual(model, {
    kind: 'closed', message: 'Phòng đã đóng.', inputLocked: true,
    choices: [{ id: 'menu', label: 'Về menu' }],
  });
});

test('T42: dữ liệu mâu thuẫn hoặc thiếu không được mở nhập hay chốt kết quả', () => {
  const online = room(0, 1);
  for (const input of [
    { ...online, status: 'play' },
    { ...online, state: { phase: 'play', winner: null } },
    { ...online, status: 'closed' },
    { ...online, status: 'waiting' },
    { ...online, status: undefined },
    { ...online, state: null },
    { ...online, seat: '1' },
    { ...online, seat: undefined, status: 'play', state: { phase: 'play' } },
    { ...local(0), status: 'play' },
    { ...local(1), state: { phase: 'closed' } },
    { mode: 'other', state: { phase: 'play' } },
    {},
  ]) {
    assert.deepEqual(resultView(input), {
      kind: 'inconsistent', message: 'Dữ liệu không nhất quán. Hãy kiểm tra lại.',
      inputLocked: true, choices: [{ id: 'retry', label: 'Kiểm tra lại' }],
    });
  }
});

test('Hợp đồng phòng: waiting với state null không là hòa và vẫn khóa nhập', () => {
  assert.deepEqual(resultView({ mode: 'room', status: 'waiting', state: null, seat: 0 }), {
    kind: 'waiting', message: 'Đang chờ người chơi khác.', inputLocked: true,
    choices: [{ id: 'leave', label: 'Rời phòng' }],
  });
});
