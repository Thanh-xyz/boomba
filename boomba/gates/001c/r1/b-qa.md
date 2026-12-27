CLEAN 057ee3c5163858064a483a388c4bf1d396fb37bff3b17fb03cd24a878b61b9e0

## QA B độc lập · 001c/r1 · worker10

Không phát hiện lỗi trong phạm vi B. Không có BQ-n mở hoặc test đóng lỗi còn thiếu. Chỉ ghi `boomba/gates/001c/r1/b-qa.md`.

### Kiểm tra từ gốc repo · Node v24.22.1

- `find boomba/next-001c/rooms boomba/next-001c/harness -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum` trước và sau mọi phép thử: cùng B ở dòng đầu.
- `node --test boomba/next-001c/rooms/*.test.mjs` × 2: 45/45, 45/45.
- `timeout 45s node --test boomba/next-001c/harness/*.test.mjs` × 2: 2/2, 2/2 (320.308148 và 292.394889 ms). Cả bốn lượt exit 0, mỗi lượt fail/skipped/todo/cancelled đều 0.

### rooms11 — không lỗi

`node --input-type=module` qua stdin, import `classify` từ `./boomba/next-001c/rooms/transition.mjs`, so kết quả và đối số trước/sau bằng `node:assert/strict`: 8/8 đúng, không đổi đầu vào. Tái hiện với `play` tick 17 có `players` là mảng hai object chứa `coords:{x,y}`:

| Thay đổi hoặc cặp snapshot | Kỳ vọng = thực tế |
| --- | --- |
| Đảo thứ tự khóa từ ngoài đến `coords`, giữ thứ tự mảng | `duplicate` |
| Tăng `players[1].coords.y` tại tick 17 | `resync` |
| `play` 17 → 13 | `stale` |
| `waiting/null` → `over` tick 21, `winner:null` | `accept` |
| `closed/null` → `play` 17 | `resync` |
| `status:play` nhưng `phase:over` ở đầu sau, đầu trước, cả hai giống sai (3 ca) | `resync` cả 3 |

### harness12 — không lỗi

Lượt quan sát bổ sung `timeout 45s node --input-type=module` qua stdin: 2/2, exit 0, không fail/skip/todo/cancel. Trước khi import `./boomba/next-001c/harness/resync.test.mjs`, bọc `fetch` chuyển nguyên yêu cầu tới fetch thật và đọc bản sao phản hồi, đếm `clearInterval` có gọi hàm gốc, theo dõi server qua `node:diagnostics_channel` (`http.server.request.start`, sự kiện `close`). Kiểm trong `node:test` hook `after`. Không in mã phòng.

Mỗi ca một server HTTP `127.0.0.1`, create/join một lần. Mỗi mốc t dưới đây là hai POST state khác ghế, cùng tick, toàn phản hồi bằng nhau khi so sâu; x là tọa độ ghế 0. Kỳ vọng và trace khớp:

- R01 (19 POST, 14 state): t0 x1 → `1/right` 200, giữ ACK khỏi logic ghế → t0 x1 → chỉ đọc state để đồng bộ t1 x2 → t2 idle x2 → chủ động `2/left` 200 → t2 x2 → t3 x1. Chỉ hai input `[1,2]`; ý định khi bận/khóa không gửi. Không có bước phải thứ hai, không join lại, không 409.
- R02 riêng (13 POST, 8 state): t0 x1 → `1/right` 200 → t1 x2 → cố ý lặp `1/right` nhận 409 `invalid sequence` → t2 x2. Input `[1,1]` không tạo lần di chuyển thứ hai.
- Cả hai kết thúc bằng leave ghế 1 rồi hai ghế đọc `closed/null`. Trong `t.after`, `try` đợi app đóng và `finally` reset clock. Quan sát 2/2 server phát `close`, không còn lắng nghe; mỗi ca gọi `clearInterval` một lần, `setInterval` và `clearInterval` trở về hàm gốc. Diagnostic chỉ có số POST, loại và seq, không có mã phòng.

### Nguồn, giới hạn và bước tiếp

Nguồn nội bộ: `boomba/next-001c/{rooms,harness}/HANDOFF.md` (cả hai READY), API và bảng `classify` trong bàn giao rooms, `rooms/transition.mjs`, `rooms/transition.test.mjs`, `harness/resync.test.mjs` dưới `boomba/next-001c/`; `boomba/app/CONTRACT.md` (core, API phòng, start/close); `boomba/spec-001b/flows.md` D02–03, T23–45. Không cần Muse tra cứu ngoài.

HTTP thật nhưng interval điều khiển 100 ms và ghế mô phỏng giữ ACK sau HTTP 200, **không phải lỗi mạng thật**. Trace chỉ chứng minh hiệu ứng quan sát trong hai ca, không bảo đảm áp dụng đúng một lần nói chung. Oracle giả định cùng phòng/lượt và yêu cầu còn hiệu lực, không xác minh toàn schema core. Chưa kiểm client thật, timeout 5 s, ACK muộn hay ẩn/hiện tab. Orchestrator đối chiếu B và tổng hợp gate; kiểm riêng các tình huống đó khi tích hợp client.
