CLEAN 3804c42c8b9c162fdf41bb1b45a8fd0263edb304c38a611755b68c9e421fe74a

worker7 · r1 Y · review độc lập mã và oracle, không nghiệm thu. Không phát hiện lỗi trong phạm vi thử nghiệm nguyên bản. Chỉ ghi `boomba/gates/002/r1/y-review.md`.

## Phiên bản từ gốc boombaonline

`set -eo pipefail; find <paths> -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum` chạy tuần tự Y rồi từng D, trước và sau kiểm. Y gồm `boomba/next-002/intent boomba/next-002/projection boomba/next-002/parity`; D là từng đường dẫn đó. Không drift.

| Nhóm | SHA-256 trước | SHA-256 sau |
|---|---|---|
| Y | `3804c42c8b9c162fdf41bb1b45a8fd0263edb304c38a611755b68c9e421fe74a` | `3804c42c8b9c162fdf41bb1b45a8fd0263edb304c38a611755b68c9e421fe74a` |
| D intent | `80b30361e61e9e35851e3e35d893bd80964daa91f0e3f6ac2dadaecae3eb4562` | `80b30361e61e9e35851e3e35d893bd80964daa91f0e3f6ac2dadaecae3eb4562` |
| D projection | `cd74d891789a6e696e2a6be7981bab98d9520ac357c64eee5580c23abf620254` | `cd74d891789a6e696e2a6be7981bab98d9520ac357c64eee5580c23abf620254` |
| D parity | `703d0a04962c72fe85494c52a803e598f8863cd6114c697c8f51f03ec45cffc0` | `703d0a04962c72fe85494c52a803e598f8863cd6114c697c8f51f03ec45cffc0` |

`find` + `sha256sum`: 8 file, đúng 3 HANDOFF.md và 5 `.mjs`, hash mã khớp cả 5. READY: intent/worker10 `HANDOFF.md:1–5,46–51`, projection/worker11 `:1–3,18`, parity/worker12 `:1–3`. Không nối thêm runtime, DOM hoặc dịch vụ ngoài.

## Lệnh và kết quả · Node v24.22.1

`for f in boomba/next-002/{intent,projection,parity}/*.mjs; do node --check "$f"; done` → 5/5. Từng lệnh dưới exit 0, 1 suite, fail/skipped/cancelled/todo đều 0; tổng 33/33.

| Lệnh | Đạt |
|---|---:|
| `timeout 60s node --test boomba/next-002/intent/intent.test.mjs` | 15/15 |
| `timeout 60s node --test boomba/next-002/projection/project.test.mjs` | 16/16 |
| `timeout 60s node --test boomba/next-002/parity/parity.test.mjs` | 2/2 |

## Đối chiếu độc lập

Nguồn dưới `boomba/`: `app/CONTRACT.md:3,7–9,13–30,41`; `spec-001b/flows.md:41–55` K01–03/D01–04, `:84–88,121–135,154–157` T01–05/T28–42/T56–57. Hash CT khớp `:184`. Kiểm thêm bằng `timeout 60s node --input-type=module -e '…'` trong bộ nhớ, exit 0; kỳ vọng cố định trước khi so, không lấy đầu ra hàm cần kiểm làm oracle.

- **Intent** `intent.mjs:4–45`, `intent.test.mjs:15–126`: lần hợp lệ đầu mỗi ghế, bỏ repeat/điều hướng, tick sau idle. Mất focus/visible/play/active xóa cả hai; over do bên gọi gửi `play:false`, đổi lượt qua `restart` phải bật lại active và nhấn mới. Ba cặp thật vào `next-001c/core/replay.mjs:5–24`. Kiểm thêm 24 thứ tự bật × 25 cặp, 2.400 nhánh mất cờ/đổi lượt, không hồi lệnh.
- **Projection** `project.mjs:1–19`, `project.test.mjs:6–125`: gọi thật `next-001c/rooms/transition.mjs:7–30` và `client/result.mjs:15–55`. Ma trận tay theo `rooms/HANDOFF.md:7–20`: waiting/play16/play17/over17/closed × hai ghế, 50 chuyển tiếp; 25 cặp sai ghế khóa cả khi closed. Duplicate/stale giữ mốc, tăng tick play không báo, resync khóa, over/closed không mở lại. Fixture over tick 15 chỉ thử cấu trúc poll, không phải diễn tiến core. Kiểm lại trên over thật tick 17 với cả hai ghế thắng riêng và cùng bị loại: mặc định `unknown`, chỉ `true` mới thử K03; winner ngoài tập vẫn `unknown`.
- **Parity** `parity.test.mjs:7–125`, `app/start.mjs:18–30,43–62`, `server/index.mjs:60–105`: HTTP thật `127.0.0.1`, port 0, chỉ mock interval. Lấy membership từ phản hồi, kiểm cùng phòng/ghế, seq riêng từ 1, chờ ACK trước tiến tick. Không đợi theo thời gian thực; so sâu hai ghế từng tick 0–17 với replay seed 1, không in body/mã trong assertion. `finally` đóng app và reset timer. Theo `core/index.mjs:2–31,42–66,68–103,107–129`, bom đặt tick 1 có fuse 16, nổ tick 17, tầm 2. P01 A đi 3 ô tới (4,1), B tới (9,7), cùng sống/play. P02 đứng tại (1,1)/(11,7), cùng bị loại/over; input mới 409 `not playing`, cả hai state không đổi. Hai ca đều kiểm leave ACK rồi đọc riêng `closed/null`. Kiểm tay thêm 4 trace × 18 mốc (P01/P02 và hai ca chỉ một ghế đặt rồi đứng): tọa độ, fuse, ô nổ, sống/chết, phase, winner thô đều khớp.

Đếm thực create/join/input/state/leave: P01 `1/1/6/38/1` = 47, seq cuối 4/2; P02 `1/1/3/40/1` = 46, seq 2/1. Tổng 93 POST, 34 bước, 72 snapshot parity chính, khớp `parity/HANDOFF.md:7–14`.

**Giới hạn và bước tiếp:** Tin cậy cao cho phiên bản và các ca đã chạy. Replay và HTTP chung core; lớp gọi còn quản lý ngữ cảnh, chống báo lỗi lặp khi resync và lưu lịch sử sau closed (`projection/HANDOFF.md:7–11,24`). Không suy trình duyệt, độ trễ hoặc luật lịch sử. Đủ nguồn kỹ thuật, không cần Muse cho r1 Y. Orchestrator chuyển đúng hash cho QA độc lập, giữ K03 tắt chờ duyệt.
