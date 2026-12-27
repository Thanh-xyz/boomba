import test from 'node:test';
import assert from 'node:assert/strict';
import { replay } from '../../next-001c/core/replay.mjs';

// [seat 0, seat 1, repetitions=1]. Only expand inputs; all checkpoints are literals.
const meet = [['down', 'up', 3], ['right', 'left', 4]];
const wait = count => ['idle', 'idle', count];
const bomb = (x, y, owner, fuse) => ({ x, y, owner, fuse });

function check(seed, lastTick, segments, end) {
  const frames = segments.flatMap(([a, b, count = 1]) =>
    Array.from({ length: count }, () => [a, b]));
  const original = { seed, frames };
  const json = JSON.stringify(original);
  function run() {
    const input = JSON.parse(json);
    const trace = replay(input.seed, input.frames);
    assert.deepEqual(input, original, 'replay changed its input');
    return trace;
  }

  const first = run();
  const second = run();
  assert.deepEqual(second, first, 'full traces differ');
  assert.equal(first.length, lastTick + 1);
  for (const [tick, state] of first.entries()) {
    const over = end !== undefined && tick === lastTick;
    assert.equal(state.tick, tick);
    assert.equal(state.limit, 600);
    assert.equal(state.phase, over ? 'over' : 'play', `phase @${tick}`);
    assert.equal(state.winner, over ? end.winner : null, `winner @${tick}`);
    assert.deepEqual(state.players.map(p => p.alive), over ? end.alive : [true, true], `alive @${tick}`);
  }
  return first;
}

function positions(state, a, b) {
  assert.deepEqual(state.players.map(p => [p.x, p.y]), [a, b], `positions @${state.tick}`);
}

function blasts(state, cells) {
  // Check exact membership including multiplicity, without prescribing ray order.
  assert.deepEqual(state.blasts.map(b => [b.x, b.y]).sort(), cells.toSorted(), `blasts @${state.tick}`);
}

// Di chuyển / biên
test('R01 lượt mới, right không lặp qua hai bước idle rồi đảo chiều', () => {
  const t = check(1, 4, [['right', 'idle'], wait(2), ['left', 'idle']]);
  positions(t[0], [1, 1], [11, 7]);
  assert.deepEqual(t[0].bombs, []);
  blasts(t[0], []);
  for (const tick of [1, 2, 3]) positions(t[tick], [2, 1], [11, 7]);
  positions(t[4], [1, 1], [11, 7]);
});

test('R02 đi hết cột, chạm biên dưới/trên rồi rẽ vào hàng ngang', () => {
  const t = check(2, 8, [['down', 'up', 7], ['right', 'left']]);
  positions(t[6], [1, 7], [11, 1]);
  positions(t[7], [1, 7], [11, 1]);
  positions(t[8], [2, 7], [10, 1]);
});

test('R03 đi hết hàng, không vòng qua biên phải/trái rồi rẽ dọc', () => {
  const t = check(3, 12, [['right', 'left', 11], ['down', 'up']]);
  positions(t[10], [11, 1], [1, 7]);
  positions(t[11], [11, 1], [1, 7]);
  positions(t[12], [11, 2], [1, 6]);
});

test('R04 một ghế vướng biên không hủy bước hợp lệ của ghế kia', () => {
  const t = check(4, 3, [['left', 'up'], ['down', 'right'], ['up', 'down']]);
  positions(t[1], [1, 1], [11, 6]);
  positions(t[2], [1, 2], [11, 6]);
  positions(t[3], [1, 1], [11, 7]);
});

test('R05 qua ô giữa hai lần chỉ nhận tăng tầm một lần', () => {
  const t = check(5, 10, [['down', 'idle', 3], ['right', 'idle', 6], ['left', 'idle']]);
  assert.equal(t[7].grid[4][6], '*');
  assert.equal(t[7].players[0].range, 2);
  positions(t[8], [6, 4], [11, 7]);
  assert.equal(t[8].grid[4][6], '.');
  assert.equal(t[8].players[0].range, 3);
  positions(t[9], [7, 4], [11, 7]);
  positions(t[10], [6, 4], [11, 7]);
  assert.equal(t[10].players[0].range, 3);
});

// Va chạm / vật cản
test('R06 khối phá được và tường trong đều cản, vẫn đi ngang được', () => {
  const t = check(6, 5, [['right', 'left', 2], ['idle', 'left'], ['down', 'up'], ['right', 'left']]);
  positions(t[3], [3, 1], [8, 7]);
  assert.equal(t[3].grid[2][3], '+');
  assert.equal(t[3].grid[6][8], '#');
  positions(t[4], [3, 1], [8, 7]);
  positions(t[5], [4, 1], [7, 7]);
});

test('R07 tranh cùng đích không ai được ưu tiên hay lấy vật', () => {
  const t = check(7, 9, [...meet, ['right', 'left'], ['idle', 'left']]);
  positions(t[7], [5, 4], [7, 4]);
  positions(t[8], [5, 4], [7, 4]);
  assert.equal(t[8].grid[4][6], '*');
  assert.deepEqual(t[8].players.map(p => p.range), [2, 2]);
  positions(t[9], [5, 4], [6, 4]);
  assert.deepEqual(t[9].players.map(p => p.range), [2, 3]);
});

test('R08 hai ghế kề nhau không đổi chỗ trực tiếp', () => {
  const t = check(8, 9, [...meet, ['right', 'idle'], ['right', 'left']]);
  positions(t[8], [6, 4], [7, 4]);
  positions(t[9], [6, 4], [7, 4]);
});

test('R09 đi theo vào ô vừa rời được phép theo cả hai chiều', () => {
  const t = check(9, 10, [...meet, ['right', 'idle'], ['right', 'right'], ['left', 'left']]);
  positions(t[8], [6, 4], [7, 4]);
  positions(t[9], [7, 4], [8, 4]);
  positions(t[10], [6, 4], [7, 4]);
});

test('R10 chủ rời ô bom được, cả đối thủ và chủ đều không vào lại được', () => {
  const t = check(10, 12, [...meet, ['right', 'idle'], ['bomb', 'idle'],
    ['left', 'idle'], ['idle', 'left'], ['right', 'idle']]);
  assert.deepEqual(t[9].bombs, [bomb(6, 4, 0, 16)]);
  for (const tick of [10, 11, 12]) positions(t[tick], [5, 4], [7, 4]);
  assert.deepEqual(t[12].bombs, [bomb(6, 4, 0, 13)]);
});

// Đặt – né – nổ
test('R11 đặt trùng không chồng hay làm mới ngòi, ô khác có ngòi riêng', () => {
  const t = check(11, 4, [['bomb', 'idle', 2], ['right', 'idle'], ['bomb', 'idle']]);
  assert.deepEqual(t[1].bombs, [bomb(1, 1, 0, 16)]);
  assert.deepEqual(t[2].bombs, [bomb(1, 1, 0, 15)]);
  assert.deepEqual(t[4].bombs, [bomb(1, 1, 0, 13), bomb(2, 1, 0, 16)]);
});

test('R12 bước ra ngoài tầm ngay tick nổ, tia biến mất ở tick sau', () => {
  const t = check(12, 18, [['bomb', 'idle'], ['right', 'idle', 2], wait(13), ['right', 'idle'], wait(1)]);
  positions(t[16], [3, 1], [11, 7]);
  assert.deepEqual(t[16].bombs, [bomb(1, 1, 0, 1)]);
  blasts(t[16], []);
  positions(t[17], [4, 1], [11, 7]);
  assert.deepEqual(t[17].bombs, []);
  blasts(t[17], [[1, 1], [1, 2], [1, 3], [2, 1], [3, 1]]);
  blasts(t[18], []);
});

test('R13 rẽ vào khối bị chặn đúng tick nổ, không thoát khỏi đầu tia', () => {
  const t = check(13, 17, [['bomb', 'idle'], ['right', 'idle', 2], wait(13), ['down', 'idle']],
    { winner: 1, alive: [false, true] });
  positions(t[16], [3, 1], [11, 7]);
  assert.equal(t[16].grid[2][3], '+');
  positions(t[17], [3, 1], [11, 7]);
  assert.deepEqual(t[17].bombs, []);
  blasts(t[17], [[1, 1], [1, 2], [1, 3], [2, 1], [3, 1]]);
});

test('R14 tia dừng ở khối, vật sinh ra có thể nhặt sau nổ', () => {
  const t = check(14, 23, [['right', 'idle', 2], ['bomb', 'idle'], ['right', 'idle', 3],
    wait(13), ['left', 'idle', 3], ['down', 'idle']]);
  assert.equal(t[18].grid[2][3], '+');
  blasts(t[19], [[1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [3, 2]]);
  assert.equal(t[19].grid[2][3], '*');
  positions(t[23], [3, 2], [11, 7]);
  assert.equal(t[23].grid[2][3], '.');
  assert.equal(t[23].players[0].range, 3);
});

test('R15 nổ dây chuyền trước hạn bom thứ hai, không lặp ô trúng', () => {
  const t = check(15, 17, [['bomb', 'idle'], ['right', 'idle', 2], ['bomb', 'idle'],
    ['right', 'idle', 3], wait(10)]);
  assert.deepEqual(t[16].bombs, [bomb(1, 1, 0, 1), bomb(3, 1, 0, 4)]);
  assert.deepEqual(t[17].bombs, []);
  blasts(t[17], [[1, 1], [1, 2], [1, 3], [2, 1], [3, 1], [3, 2], [4, 1], [5, 1]]);
  positions(t[17], [6, 1], [11, 7]);
});

// Kết thúc
test('R16 ghế 0 rời vùng nổ, loại ghế 1 ở khoảng cách hai', () => {
  const t = check(16, 24, [...meet, ['bomb', 'idle'], ['left', 'idle', 3], wait(13)],
    { winner: 0, alive: [true, false] });
  assert.deepEqual(t[23].bombs, [bomb(5, 4, 0, 1)]);
  positions(t[24], [2, 4], [7, 4]);
  assert.ok(t[24].blasts.some(b => b.x === 7 && b.y === 4));
});

test('R17 ghế 1 dùng tầm ba loại ghế 0, bỏ lệnh sau over, lượt mới sạch', () => {
  const t = check(17, 25, [...meet, ['idle', 'left'], ['left', 'bomb'], ['left', 'right'],
    ['idle', 'right', 3], wait(12), ['bomb', 'bomb']], { winner: 1, alive: [false, true] });
  positions(t[0], [1, 1], [11, 7]);
  assert.deepEqual(t[0].bombs, []);
  blasts(t[0], []);
  assert.equal(t[0].grid[4][6], '*');
  assert.equal(t[0].players[1].range, 2);
  assert.equal(t[8].players[1].range, 3);
  assert.deepEqual(t[24].bombs, [bomb(6, 4, 1, 1)]);
  positions(t[25], [3, 4], [10, 4]);
  assert.ok(t[25].blasts.some(b => b.x === 3 && b.y === 4));
  assert.deepEqual(t[25].bombs, []);
});

test('R18 một bom loại đồng thời hai ghế ở hai đầu tia', () => {
  const t = check(18, 24, [...meet, ['bomb', 'idle'], ['left', 'idle', 2], wait(14)],
    { winner: null, alive: [false, false] });
  assert.deepEqual(t[23].bombs, [bomb(5, 4, 0, 1)]);
  positions(t[24], [3, 4], [7, 4]);
  assert.ok(t[24].blasts.some(b => b.x === 3 && b.y === 4));
  assert.ok(t[24].blasts.some(b => b.x === 7 && b.y === 4));
});

test('R19 hết hạn khi cả hai sống, nhận bước 600 nhưng không nhận bước 601', () => {
  const t = check(19, 600, [wait(599), ['right', 'left'], ['bomb', 'bomb']],
    { winner: null, alive: [true, true] });
  positions(t[599], [1, 1], [11, 7]);
  positions(t[600], [2, 1], [10, 7]);
  assert.deepEqual(t[600].bombs, []);
  blasts(t[600], []);
});

test('R20 loại đơn đúng hạn 600 vẫn có người thắng', () => {
  const t = check(20, 600, [wait(583), ['idle', 'bomb'], wait(15), ['idle', 'up']],
    { winner: 0, alive: [true, false] });
  assert.deepEqual(t[584].bombs, [bomb(11, 7, 1, 16)]);
  assert.deepEqual(t[599].bombs, [bomb(11, 7, 1, 1)]);
  positions(t[600], [1, 1], [11, 6]);
  assert.deepEqual(t[600].bombs, []);
  blasts(t[600], [[11, 7], [11, 6], [11, 5], [10, 7], [9, 7]]);
});
