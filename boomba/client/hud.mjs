const shapes = ['Tròn', 'Vuông'];

function seatLine(snapshot, seat, index) {
  const mine = index === seat;
  const label = `Ghế ${index} · ${shapes[index]}${mine ? ' (bạn)' : ''}`;
  if (snapshot.status === 'waiting') {
    const { lobby } = snapshot;
    // Phòng nhanh không có bảng ghế hoặc thao tác sẵn sàng.
    if (!lobby) return `${label}: ${mine ? 'Đang chờ' : 'Chưa rõ'}`;
    if (!lobby.occupied[index]) return `${label}: Trống`;
    return `${label}: ${lobby.ready[index] ? 'Sẵn sàng' : 'Chưa sẵn sàng'}`;
  }
  const player = snapshot.state.players[index];
  return `${label}: ${player.alive ? 'Còn sống' : 'Đã bị loại'} · Tầm nổ ${player.range} ô`;
}

function fieldLine({ bombs, blasts, grid }) {
  const fuses = bombs.map(bomb => bomb.fuse).join(', ');
  const items = grid.join('').match(/\*/g)?.length ?? 0;
  return `Bom: ${bombs.length} · Ngòi (nhịp): ${fuses || '—'} · Tia: ${blasts.length} ô · Đồ ◆: ${items}`;
}

export function renderHud(doc, snapshot, seat) {
  const roster = doc.getElementById('roster');
  const hud = doc.getElementById('hud');
  const playing = snapshot?.status === 'play' || snapshot?.status === 'over';
  const lines = playing || snapshot?.status === 'waiting'
    ? shapes.map((_, index) => seatLine(snapshot, seat, index)).join('\n')
    : '';
  const field = playing ? fieldLine(snapshot.state) : '';
  if (roster.textContent !== lines) roster.textContent = lines;
  if (hud.textContent !== field) hud.textContent = field;
}
