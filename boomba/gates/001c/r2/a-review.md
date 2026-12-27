PASS 1aeacb62e6dc71b22464986a0468fde23e23e16677a7dfa3d36797cf49486a90

Review A độc lập · worker11. Chỉ ghi `boomba/gates/001c/r2/a-review.md`. Không có lỗi AR/AQ mở hay phát hiện mới.

### Nguồn và đối chiếu

- `boomba/gates/001c/r1/a-review.md:1–13` và `r1/a-qa.md:1–29` cùng CLEAN, A cũ = A dòng đầu. Không có AR-n; AQ-1–7 là ca đạt, không phải lỗi cần sửa.
- `fix/core.md:1–6` NOOP, D trước = sau = đo lại `62ed5b4960621c9e578eaf303d5726777880d257000dbff42e1549a01c773c55`.
- `fix/client.md:1–5` NOOP, D trước = sau = đo lại `56f2dfc92ade89526feeb2148bdba313a72d280d9eb2f37d1cdabdb7c0392af0`.
- `boomba/next-001c/{core,client}/HANDOFF.md:1` đều READY. A và D giữ nguyên trước/sau; không nới test. Core kiểm trực tiếp tick, vị trí, lỗi từng khung và getter báo đọc dư; client kiểm câu chữ, khóa và lựa chọn.

### Đối chiếu code/test trong boomba/next-001c

- AQ-1, AQ-3: `core/replay.mjs:9–24`, `core/replay.test.mjs:55–80`, `client/result.mjs:46–55`, `client/result.test.mjs:27–34,53–69`. Giữ over đầu tiên, không đọc thêm. Seed 731 hòa null tick 19; 733 thắng ghế 0 tick 17. Phân biệt số 0 với null ở cả local và phòng khi bật cờ thử.
- AQ-2: `core/replay.test.mjs:75–86`, `client/result.mjs:32–35`, `client/result.test.mjs:36–43`. Lượt mới trở về play, mở khóa, không giữ kết quả.
- AQ-4, AQ-5: `client/result.mjs:11–13,46–50`, `client/result.test.mjs:45–51,71–77`. Cờ khác true hoặc winner sai trả unknown.
- AQ-6, AQ-7: `client/result.mjs:1–9,18–35`, `client/result.test.mjs:79–108`. closed/null khóa, chỉ menu; mâu thuẫn khóa, chỉ retry.

### Lệnh từ gốc dự án

- `find boomba/next-001c/core boomba/next-001c/client -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum` trước/sau, bật pipefail; chạy cùng pipeline với từng thư mục riêng cho D.
- `node -v` → v24.22.1. `node --test boomba/next-001c/{core,client}/*.test.mjs` → 17/17; chạy riêng từng thư mục core 7/7, client 10/10; mỗi lần fail/skipped/todo/cancelled đều 0.
- `node --input-type=module -` qua stdin với assert/strict: đạt các kiểm tra bổ sung AQ-1–7. Seed 731: right/idle, chờ, bomb/bomb; 733: idle/bomb; thêm 16 cặp chờ và getter báo lỗi nếu đọc dư. Kiểm lượt mới, hai mode, cờ tắt, winner 2/`"0"`/−3, closed/null và bốn cặp mâu thuẫn của r1.

Giới hạn: core nền ngoài A; chưa kiểm trình duyệt, focus hay ACK/poll cũ. Orchestrator đối chiếu QA độc lập, xác nhận K03 trước khi bật và kiểm runtime khi tích hợp. Đủ nguồn nội bộ, không cần Muse.
