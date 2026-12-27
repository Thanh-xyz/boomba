PASS 057ee3c5163858064a483a388c4bf1d396fb37bff3b17fb03cd24a878b61b9e0

## 001c/r2 · QA B độc lập · worker10

Hai HANDOFF đều READY. `r1/b-review.md` và `r1/b-qa.md` cùng CLEAN trên B dòng đầu; không có ID BR/BQ cần đóng, không phát hiện lỗi mới. Chỉ ghi `boomba/gates/001c/r2/b-qa.md`.

### Đối chiếu và chạy lại từ gốc repo

```sh
find boomba/next-001c/rooms boomba/next-001c/harness -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum
for d in rooms harness; do
  find boomba/next-001c/"$d" -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum
done
```

Chạy trước và sau toàn bộ kiểm tra: B trước = B sau = B r1. Cả hai NOOP giữ D: từng giá trị dưới đây khớp dòng đầu và D trước/sau trong biên bản fix tương ứng, cũng là D đo độc lập cả hai lần.

- `fix/rooms.md` NOOP `09732fb8f53fc2a63fe428999af55772e293681bfcd3f3d34fc7a509e06984d9`
- `fix/harness.md` NOOP `7618cb0a052782eaa2fc9bc886915426d374fc9ffdbd01430e4308c6d9e85112`

`node --version` → v24.22.1. `timeout 60s node --test boomba/next-001c/{rooms,harness}/*.test.mjs` → exit 0, **47/47** (rooms 45/45, harness 2/2), fail/skipped/todo/cancelled đều 0, 401.374525 ms.

### Probe độc lập · `timeout 60s node --input-type=module` qua stdin, hai lượt exit 0

**Rooms 19/19** — import `classify` từ `rooms/transition.mjs`, so kết quả và kiểm hai đầu vào không đổi bằng `node:assert/strict`. Chạy lại 8 ca mỗi biên bản r1 và thêm 3 ca:

- Tick 17, đảo khóa sâu `play` → duplicate; đổi `players[1].coords.y` → resync **cả hai chiều**; đảo thứ tự mảng → resync. `play → over` cùng tick và `over` cùng tick đổi winner từ null sang 1 → resync.
- `play` 17 → 13 stale; waiting → over 21 winner null accept; closed → play resync. Sai phase ở đầu trước, sau hoặc cả hai giống sai đều resync.
- Đảo khóa over hoặc closed → duplicate. Over 3 → over 2 hoặc play 3, thêm trường lúc lặp waiting hoặc closed, waiting → over có state null đều resync.

**Harness 2/2** — import `harness/resync.test.mjs`, fail/skipped/todo/cancelled đều 0. Bọc `fetch` chuyển nguyên POST tới `127.0.0.1`, so bản sao phản hồi. Mỗi mốc dưới đây là hai ghế khác nhau có toàn bộ state bằng nhau; x của ghế 0.

- R01 (19 POST, 14 state): t0 x1 → `1/right` 200, giữ ACK khỏi logic ghế → t0 x1 → chỉ đọc state phục hồi t1 x2 → t2 idle x2 → chủ động `2/left` 200 → t2 x2 → t3 x1. Chỉ input `[1,2]`, không tự gửi lại.
- R02 (13 POST, 8 state): t0 x1 → `1/right` 200 → t1 x2 → lặp `1/right` nhận **409 `invalid sequence`** → t2 x2. Toàn bộ `players` t2 bằng t1, không có lần di chuyển thứ hai.
- Mỗi ca tạo và join một lần, ghế 1 leave, hai ghế đều đọc `closed/null`. Qua `beforeEach` bọc hàm interval sau khi bật mock, chuyển tiếp lời gọi và so ID: mỗi ca tạo đúng một interval 100 ms và clear đúng ID một lần. Trước ca kế và cuối lượt, hai hàm interval đã phục hồi; theo `node:diagnostics_channel` và sự kiện `close`, 2/2 server đã đóng, không còn lắng nghe.

### Nguồn, rủi ro, bước tiếp

Chỉ dùng `boomba/gates/001c/{r1/b-review.md,r1/b-qa.md,fix/rooms.md,fix/harness.md}` và `boomba/next-001c/{rooms/{HANDOFF.md,transition.mjs,transition.test.mjs},harness/{HANDOFF.md,resync.test.mjs}}`. Không cần Muse tra cứu ngoài.

Oracle giả định cùng phòng/lượt. HTTP loopback dùng clock điều khiển và mô phỏng giữ ACK, chưa chứng minh xử lý mất mạng thật hay bảo đảm áp dụng đúng một lần nói chung. Orchestrator đối chiếu hash khi tổng hợp gate; kiểm riêng timeout, ACK muộn và đổi tab trên client khi tích hợp.
