PASS 1aeacb62e6dc71b22464986a0468fde23e23e16677a7dfa3d36797cf49486a90

## QA A độc lập · 001c/r2 · worker12

Hai HANDOFF `READY`. Hai báo cáo r1 cùng `CLEAN` trên A dòng đầu. Không có ID lỗi AR/AQ mở, không phát hiện lỗi mới. AQ-1–7 là ca kiểm tra. Chỉ ghi `boomba/gates/001c/r2/a-qa.md`.

### Đối chiếu phiên bản và lệnh từ gốc dự án

- A trước = sau = A r1; cả hai fix `NOOP`. Mỗi D đo trước và sau đều bằng D trước/sau và dòng đầu của fix tương ứng:
  - core: `62ed5b4960621c9e578eaf303d5726777880d257000dbff42e1549a01c773c55`
  - client: `56f2dfc92ade89526feeb2148bdba313a72d280d9eb2f37d1cdabdb7c0392af0`
- Shell `set -eo pipefail`: `find boomba/next-001c/core boomba/next-001c/client -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum`. Với D, chạy riêng cùng pipeline cho từng đường dẫn.
- `node --version` → `v24.22.1`; `node --test boomba/next-001c/{core,client}/*.test.mjs` → 17/17. Chạy riêng `node --test boomba/next-001c/core/*.test.mjs` → 7/7 và `node --test boomba/next-001c/client/*.test.mjs` → 10/10. Cả ba lần fail/skipped/todo/cancelled = 0/0/0/0.

### Tái kiểm `node --input-type=module -` qua stdin, `node:assert/strict`

- Review r1 (không có AR-n): seed 1, `bomb/idle`, 16×`idle/idle`, `null` dư → tick 0–16 play, 17 over/1; mặc định = 1, khác 2; `idle/false` ném TypeError. Đúng `kind/inputLocked` 80/80 tổ hợp phòng (2 ghế × 4 status × 5 state × 2 cờ).
- AQ-1–3 đạt: seed 731 `right/idle`, `idle/idle`, `bomb/bomb`, 16×`idle/idle` → tick 19 hòa; lượt mới cùng seed sạch ở tick 0–1. Seed 733 `idle/bomb`, 16×`idle/idle` → tick 17 ghế 0 thắng, góc nhìn phòng ghế 1 thua. Hai trace chạy đôi từ JSON, đóng băng input, không đọc lệnh dư `right/bomb`, không sửa trace; trace và view khớp qua vòng JSON.
- AQ-4–7 đạt: K03 tắt hoặc winner `2`, `"0"`, `-3` → `unknown`; `closed/null` → `closed`, chỉ menu; bốn cặp lệch/thiếu → `inconsistent`, chỉ retry. Tất cả khóa nhập. Tổng AQ 7/7 nhóm, không cộng vào 17 test.
- Trace bổ sung `replay` → `resultView`, seed 1202, `bomb/bomb` rồi 16×`idle/idle`, giả định K03 bật: tick 17 `over/null`, cả hai bị loại. Local và phòng ghế 1 đều `draw`, “Hai ghế hòa nhau.”, khóa nhập; lần lượt chỉ `replay/menu` và `leave/leaveToMenu`. Gọi lại cùng seed với một `idle/idle`: tick 0–1 cả hai sống, không bom/vụ nổ; hai view `play`, thông báo rỗng, `choices: []`, mở khóa, không sửa view cũ.

### Nguồn, rủi ro và bước tiếp

Nguồn dưới `boomba/`: `gates/001c/r1/a-{review,qa}.md`, `gates/001c/fix/{core,client}.md` và sáu file A (`next-001c/core/{HANDOFF.md,replay.mjs,replay.test.mjs}`, `next-001c/client/{HANDOFF.md,result.mjs,result.test.mjs}`). Không cần Muse.

A không băm core nền; chạy lại nếu nền đổi. Hàm thuần không xác nhận focus, khóa phím thực tế hay lọc ACK/poll cũ. Orchestrator đối chiếu review độc lập cùng A, quyết định K03 trước khi bật và kiểm riêng runtime trên trình duyệt khi tích hợp.
