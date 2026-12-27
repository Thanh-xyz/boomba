function view(kind, message, choices = []) {
  return { kind, message, inputLocked: kind !== 'play', choices };
}

function inconsistent() {
  return view('inconsistent', 'Dữ liệu không nhất quán. Hãy kiểm tra lại.', [
    { id: 'retry', label: 'Kiểm tra lại' },
  ]);
}

function isSeat(value) {
  return value === 0 || value === 1;
}

// Chỉ chiếu lượt hiện hành. Nơi gọi kiểm tra hiệu lực phản hồi và focus.
export function resultView({ mode, status, state, seat, k03Approved } = {}) {
  const room = mode === 'room';
  if (room) {
    if (status === 'closed' && state === null) {
      return view('closed', 'Phòng đã đóng.', [{ id: 'menu', label: 'Về menu' }]);
    }
    if (!isSeat(seat)) return inconsistent();
    if (status === 'waiting' && state === null) {
      return view('waiting', 'Đang chờ người chơi khác.', [
        { id: 'leave', label: 'Rời phòng' },
      ]);
    }
  } else if (mode !== 'local') {
    return inconsistent();
  }

  const phase = state?.phase;
  if ((room || status !== undefined) && status !== phase) return inconsistent();
  if (phase === 'play') return view('play', '');
  if (phase !== 'over') return inconsistent();

  const choices = room
    ? [
        { id: 'leave', label: 'Rời phòng' },
        { id: 'leaveToMenu', label: 'Rời phòng để chơi lượt mới qua menu' },
      ]
    : [
        { id: 'replay', label: 'Chơi lại' },
        { id: 'menu', label: 'Về menu' },
      ];
  const { winner } = state;
  if (k03Approved !== true || (winner !== null && !isSeat(winner))) {
    return view('unknown', 'Đã kết thúc; chưa xác định kết quả', choices);
  }
  if (winner === null) return view('draw', 'Hai ghế hòa nhau.', choices);

  const perspective = room
    ? `Bạn ${seat === winner ? 'thắng' : 'thua'} ở ghế ${seat}.`
    : `Ghế ${1 - winner} thua.`;
  return view('decided', `Ghế ${winner} thắng. ${perspective}`, choices);
}
