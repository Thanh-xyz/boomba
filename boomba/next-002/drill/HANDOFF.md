READY

worker9 · Bài luyện né nguyên bản, offline, không UI. Chỉ tạo `boomba/next-002/drill/{drill.mjs,drill.test.mjs,HANDOFF.md}`. Chờ review và QA độc lập, chưa nghiệm thu.

## Hợp đồng

`drill(seed, seat, moves)` thuần, đồng bộ, không sửa đầu vào. Chuyển nguyên `seed` cho `replay` 001c. `seat` chỉ nhận số 0 hoặc 1. `moves` là mảng 0–16 bước, mỗi chỉ số có giá trị riêng thuộc `idle/up/down/left/right`. Sai ghế, sai kiểu, quá dài, có lỗ hoặc lệnh khác (kể cả `bomb`) → `TypeError`.

Ghế chọn đặt đúng một bom ở tick 1, đi từ tick 2 rồi đệm `idle` đến hết tick 17; ghế kia luôn `idle`. Trả `{trace, survived, firstSafeStop}`: `trace` là toàn bộ replay của chuỗi đầy đủ, `survived` là `alive` cuối của ghế chọn. `firstSafeStop` là k nhỏ nhất trong 0..`moves.length` mà chạy k bước đầu rồi đứng yên đến hết vụ nổ vẫn sống, hoặc `null` nếu không có. Tính cả lệnh bị chặn và `idle`.

## Ví dụ đã chạy từ gốc boombaonline

```sh
node --input-type=module <<'NODE'
import { drill } from './boomba/next-002/drill/drill.mjs';
const { trace, survived, firstSafeStop } = drill(37, 0, ['right', 'right', 'right', 'left']);
console.log({ states: trace.length, tick: trace.at(-1).tick, survived, firstSafeStop });
NODE
```

Quan sát: `{ states: 18, tick: 17, survived: false, firstSafeStop: 3 }`. Dừng sau bước 3 thì sống, quay lại một ô thì bị trúng.

## Kiểm tra tác giả · Node v24.22.1

- `node --check boomba/next-002/drill/drill.mjs` → exit 0.
- `node --check boomba/next-002/drill/drill.test.mjs` → exit 0.
- `timeout 60s node --test boomba/next-002/drill/drill.test.mjs` → exit 0, 4 suite × 3 ca, 12/12 đạt; fail/cancelled/skipped/todo đều 0. Thời lượng bộ thử 134.207416 ms.

9 ca hợp lệ so toàn bộ kết quả gồm trace giữa hai lần chạy. Hai ghế seed 1: đứng hoặc đi thẳng 2 ô → `false/null`, đi 3 ô → `true/3`. Seed 8 ghế 1, chờ 13 bước rồi đi lên 3 ô → `true/16`, trace khớp replay trực tiếp. 3 ca còn lại kiểm lỗi đầu vào.

## Nguồn và giới hạn

- API: `boomba/app/CONTRACT.md:3–9`; luật thử và mốc: `boomba/core/index.mjs:1–31,42–65,68–102,107–129`; phát lại: `boomba/next-001c/core/replay.mjs:1–25`.
- Giới hạn: `boomba/app/ROADMAP.md:16–21` (§002), `boomba/spec-001b/flows.md:41,85–87` (K01/T02–04), `gaps.md:17,38,55` (G03), `boomba/evidence-play/rows.json:43–53` (O04), `research_notes/Giải mã diễn biến trận Boom Bá/A-bombs.md:24,30–33`. SHA-256 CT/JP/A khớp `flows.md:184` và `gaps.md:76,90`. Truy vết không duyệt luật; không suy chủ bom, ngòi hay thời điểm nhập từ tư liệu. Không cần Muse cho phạm vi nội bộ này.
- Rủi ro: đổi ngòi, tầm hoặc thứ tự xử lý trong core có thể làm sai các kỳ vọng. Không đo phản hồi giao diện hay kết luận mốc 002. Tiếp theo: orchestrator giao review và QA độc lập chạy lại ba lệnh và ví dụ trên.
