import { drill } from '../next-002/drill/drill.mjs';

const labels = { up: 'Lên', down: 'Xuống', left: 'Trái', right: 'Phải', idle: 'Đứng' };
const limit = 16;

export function mountPractice(root, draw) {
  const doc = root.ownerDocument;
  const moves = [];
  let trace = null;
  let frame = 0;

  function add(parent, tag, text = '') {
    const node = doc.createElement(tag);
    node.textContent = text;
    parent.appendChild(node);
    return node;
  }

  const panel = add(root, 'details');
  add(panel, 'summary', 'Luyện né bom');
  add(panel, 'p', 'Sân thử · seed 1. Tự đặt bom ở tick 1, đi từ tick 2. Hết lệnh thì đứng yên. Ghế kia luôn đứng yên.');
  const sequence = add(panel, 'p');
  sequence.setAttribute('role', 'status');
  const editor = add(panel, 'div');
  const seat = add(add(editor, 'label', 'Ghế luyện '), 'select');
  for (const id of ['0', '1']) add(seat, 'option', id).value = id;

  function button(group, title, action) {
    const control = add(group, 'button', title);
    control.type = 'button';
    // Native activation handles pointer and keyboard. Holding Enter must not
    // activate a second control after focus moves into the replay.
    control.addEventListener('keydown', event => {
      if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
    });
    control.addEventListener('click', () => {
      if (!doc.hidden && !root.hidden && panel.open && !group.hidden && !control.disabled) action();
    });
    return control;
  }

  const directions = Object.entries(labels).map(([move, title]) => button(editor, title, () => {
    moves.push(move);
    update();
  }));
  const undo = button(editor, 'Hoàn tác', () => {
    moves.pop();
    update();
  });
  const clear = button(editor, 'Xóa hết', () => {
    moves.length = 0;
    update();
  });
  const run = button(editor, 'Chạy thử', () => {
    const result = drill(1, Number(seat.value), moves);
    trace = result.trace;
    editor.hidden = true;
    viewer.hidden = false;
    const stop = result.firstSafeStop;
    outcome.textContent = `Ghế ${seat.value} sau cả chuỗi: ${result.survived ? 'sống sót' : 'không sống sót'}. ` +
      'Nếu chỉ làm k bước đầu rồi đứng yên đến hết vụ nổ (tính cả bước đứng và bị chặn): ' +
      (stop === null ? 'không có mốc an toàn.' : `mốc an toàn sớm nhất là k = ${stop}.`);
    show(0);
    next.focus();
  });

  const viewer = add(panel, 'div');
  const outcome = add(viewer, 'p');
  outcome.setAttribute('role', 'status');
  const canvas = add(viewer, 'canvas');
  canvas.setAttribute('aria-label', 'Sân luyện né bom');
  canvas.setAttribute('style', 'max-width: 100%; height: auto');
  const caption = add(viewer, 'p');
  caption.setAttribute('role', 'status');
  const previous = button(viewer, 'Khung trước', () => show(frame - 1));
  const next = button(viewer, 'Khung sau', () => show(frame + 1));
  button(viewer, 'Sửa và thử lại', () => {
    edit();
    seat.focus();
  });

  function update() {
    sequence.textContent = `${moves.length}/${limit} bước: ${moves.map(move => labels[move]).join(' · ') || 'Chưa có lệnh'}`;
    const focused = doc.activeElement;
    for (const control of directions) control.disabled = moves.length === limit;
    undo.disabled = clear.disabled = moves.length === 0;
    if (!panel.open || doc.hidden) return;
    if (moves.length === limit && directions.includes(focused)) run.focus();
    if (!moves.length && (focused === undo || focused === clear)) directions[0].focus();
  }

  function show(index) {
    frame = index;
    const state = trace[index];
    const player = state.players[seat.value];
    const before = trace[index - 1]?.players[seat.value];
    const move = moves[index - 2] ?? 'idle';
    let action = index === 0 ? 'Ban đầu' : index === 1 ? 'Tự đặt bom' : labels[move];
    if (move !== 'idle' && player.x === before.x && player.y === before.y) action += ' (bị chặn)';
    caption.textContent = `Tick ${state.tick}/${trace.at(-1).tick} · ${action} · Ô (${player.x}, ${player.y})` +
      (state.phase === 'over' ? '. Đã kết thúc; chưa xác định kết quả.' : '');
    draw(canvas, state);
    const focused = doc.activeElement;
    previous.disabled = index === 0;
    next.disabled = index === trace.length - 1;
    if (previous.disabled && focused === previous) next.focus();
    if (next.disabled && focused === next) previous.focus();
  }

  function edit() {
    trace = null;
    frame = 0;
    viewer.hidden = true;
    canvas.width = 0;
    outcome.textContent = caption.textContent = '';
    previous.disabled = next.disabled = true;
    editor.hidden = false;
    update();
  }

  function reset() {
    panel.open = false;
    seat.value = '0';
    moves.length = 0;
    edit();
  }

  reset();
  return { reset };
}
