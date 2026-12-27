PASS 057ee3c5163858064a483a388c4bf1d396fb37bff3b17fb03cd24a878b61b9e0

## Review B độc lập · 001c/r2 · worker9

Không có BR/BQ cần đóng, không phát hiện lỗi mới. Chỉ ghi `boomba/gates/001c/r2/b-review.md`.

### Đối chiếu nguồn và hash

- Dưới `boomba/gates/001c/`: `r1/b-review.md:1–5` và `r1/b-qa.md:1–5` cùng CLEAN, cùng B dòng đầu; BR = 0, BQ = 0. B r1 = B trước = B sau. Cả hai NOOP giữ nguyên B, kể cả nội dung test; không nới kiểm tra.
- `fix/rooms.md:1–8` NOOP, D ghi trước/sau = D đo trước/sau = `09732fb8f53fc2a63fe428999af55772e293681bfcd3f3d34fc7a509e06984d9`.
- `fix/harness.md:1–7` NOOP, D ghi trước/sau = D đo trước/sau = `7618cb0a052782eaa2fc9bc886915426d374fc9ffdbd01430e4308c6d9e85112`.
- Dưới `boomba/next-001c/`: `rooms/HANDOFF.md:1,7–20` và `harness/HANDOFF.md:1,5–10` đều READY. Chỉ dùng nguồn nội bộ nêu tại đây và mã B bên dưới.

### Kiểm tra từ gốc repo · Node v24.22.1

```sh
# Chạy lại cả B và hai D sau các phép thử.
find boomba/next-001c/rooms boomba/next-001c/harness -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum
for d in rooms harness; do
  find boomba/next-001c/"$d" -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum
done
timeout 60s node --test boomba/next-001c/{rooms,harness}/*.test.mjs
```

Lệnh test chạy hai lần, mỗi lần exit 0, **47/47** (rooms 45/45, harness 2/2), fail/skipped/todo/cancelled đều 0. Thời gian 595.317 và 476.882 ms.

- `rooms/transition.mjs:7–30`, `rooms/transition.test.mjs:19–68`: kiểm cấu trúc hai đầu trước so trùng sâu, xét pha trước tick. Chỉ play → play lùi mới stale; cùng tick khác dữ liệu hoặc play → over không tăng đều resync. Không sửa kết quả over hay mở lại closed. `timeout 60s node --input-type=module` qua stdin: 90/90 đúng (64 cặp waiting, play/over tick 0/1/19, closed; 8 xung đột trường thêm; 18 ca sai phase).
- `harness/resync.test.mjs:42–65,73–120`: R01, 19 POST, seq `[1,2]`. Giữ ACK 1 khỏi logic ghế sau HTTP 200, khóa lệnh khi pending/unknown; t0 chưa đổi, chỉ đọc state đồng bộ t1 đi phải, t2 đứng yên. ACK 2 chưa đổi t2, t3 mới về vị trí đầu. `:122–135`: R02 riêng, 13 POST, `[1,1]`, lặp sau t1 nhận 409, t2 không đi thêm. Hai ghế cùng tick và bằng sâu, sau leave đều closed/null.
- `harness/resync.test.mjs:5–17,52–59`: `t.after` đợi đóng app, `finally` reset clock. Phép đo phụ qua stdin ban đầu lỗi 2/2 tại assertion của bộ quan sát vì `afterEach` chạy trước `t.after`. Ghi thứ tự `afterEach` → `close` bằng `node:diagnostics_channel` và kiểm ở `beforeEach` ca kế tiếp/`after` cuối bằng cùng lệnh Node stdin: 2/2 đạt, cả hai server đã đóng, không lắng nghe, hai hàm interval về nguyên trạng. Không sửa test B.

### Giới hạn và bước tiếp

Oracle giả định cùng lượt, không kiểm toàn schema. Harness mô phỏng giữ ACK, chưa kiểm lỗi mạng, ACK muộn hay timeout trên client thật. Orchestrator đối chiếu hash với QA độc lập để tổng hợp gate; kiểm riêng client khi tích hợp.
