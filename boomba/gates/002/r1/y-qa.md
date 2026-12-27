CLEAN 3804c42c8b9c162fdf41bb1b45a8fd0263edb304c38a611755b68c9e421fe74a

worker9 · r1 · QA hành vi độc lập Y, không nghiệm thu. Không phát hiện lỗi trong phạm vi thử nghiệm nguyên bản. Chỉ ghi `boomba/gates/002/r1/y-qa.md`.

## Phiên bản

Từ gốc boombaonline, chạy riêng tuần tự Y rồi D từng thư mục, trước và sau kiểm: `set -eo pipefail; find <paths> -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum`. Y dùng cả ba đường dẫn `boomba/next-002/intent boomba/next-002/projection boomba/next-002/parity`; D dùng từng đường dẫn tương ứng. Không drift.

| Phạm vi | SHA-256 trước | SHA-256 sau |
|---|---|---|
| Y | `3804c42c8b9c162fdf41bb1b45a8fd0263edb304c38a611755b68c9e421fe74a` | `3804c42c8b9c162fdf41bb1b45a8fd0263edb304c38a611755b68c9e421fe74a` |
| D intent | `80b30361e61e9e35851e3e35d893bd80964daa91f0e3f6ac2dadaecae3eb4562` | `80b30361e61e9e35851e3e35d893bd80964daa91f0e3f6ac2dadaecae3eb4562` |
| D projection | `cd74d891789a6e696e2a6be7981bab98d9520ac357c64eee5580c23abf620254` | `cd74d891789a6e696e2a6be7981bab98d9520ac357c64eee5580c23abf620254` |
| D parity | `703d0a04962c72fe85494c52a803e598f8863cd6114c697c8f51f03ec45cffc0` | `703d0a04962c72fe85494c52a803e598f8863cd6114c697c8f51f03ec45cffc0` |

`find` và `sha256sum`: đúng 8 file, 5/5 `.mjs` khớp bàn giao. Mỗi thư mục có `HANDOFF.md` dòng 1 `READY`: intent worker10 (:3–5,46–51) thêm `intent.mjs`, `intent.test.mjs`; projection worker11 (:3,18) thêm `project.mjs`, `project.test.mjs`; parity worker12 (:3) thêm `parity.test.mjs`. Hai module thuần, không nối runtime; chỉ parity gọi app thật trên loopback.

## Chạy lại · Node v24.22.1

| Lệnh từ gốc | Đạt | Suite | duration_ms của runner |
|---|---:|---:|---:|
| `timeout 60s node --test boomba/next-002/intent/intent.test.mjs` | 15/15 | 1 | 104.616389 |
| `timeout 60s node --test boomba/next-002/projection/project.test.mjs` | 16/16 | 1 | 110.874369 |
| `timeout 60s node --test boomba/next-002/parity/parity.test.mjs` lần 1 | 2/2 | 1 | 402.01096 |
| `timeout 60s node --input-type=module -` (stdin ESM, `node:test` độc lập) | 3/3 | 1 | 16.394363 |
| `timeout 60s node --test boomba/next-002/parity/parity.test.mjs` lần 2 | 2/2 | 1 | 370.513011 |

Mỗi lần exit 0; fail, cancelled, skipped, todo đều 0. Không timeout. Các dòng dưới tính từ `boomba/` hoặc thư mục Y tương ứng.

- **Intent** (`intent.mjs:4–45`, `intent.test.mjs:14–126`): đúng 1/16 tổ hợp cờ mở nhập. Giữ lần hợp lệ đầu mỗi ghế/tick, bỏ repeat, không dồn lệnh. Mất focus, ẩn, mất active hoặc play xóa cả hai; restart reset cờ. Stdin: blur trước tick và ẩn đều ra `[idle,idle]`; khôi phục không phát lại. Sau `play:false` → restart, bật lại focus/visible/play vẫn chặn đến khi có active và nhấn mới.
- **Cầu nối độc lập:** stdin cho ghế 1 trái và ghế 0 phải, xen repeat và nhấn thứ hai; đưa trực tiếp hai cặp `takeTick` `[right,left]`, `[idle,idle]` qua `replay(1, frames)`. Tick 1 ở (2,1)/(10,7), tick 2 không đổi vị trí. Bọc state bằng `{status:state.phase,state}`; cả hai ghế `project` 0→1→2 accept không báo tick, 2→1 stale giữ 2, bản sao duplicate im lặng. Ghế chuỗi bị khóa.
- **Projection** (`project.mjs:1–19`, `project.test.mjs:11–125`): gọi thật `next-001c/rooms/transition.mjs:7–30` và `next-001c/client/result.mjs:15–55`. Sai ghế hoặc mâu thuẫn → resync, inconsistent và khóa. K03 mặc định unknown dù winner số hay null. Stdin đặt hai bom qua intent rồi để trống: over tick 17 báo một lần, lặp im lặng; play tick 16 hoặc play tick 18 từ trace đối chứng không mở lại, giữ mốc over. `closed/null` thay over, play sau closed vẫn khóa.

## Parity · số đo giống nhau cả hai lần

`parity.test.mjs:7–76,97–126`: mỗi ca `start({port:0})` tại `127.0.0.1`, chỉ mock `setInterval`; POST JSON thật, kiểm membership cùng phòng ghế 0/1, seq riêng từ 1, ACK từng input hợp lệ trước bước 100 ms. So sâu HTTP hai ghế với replay seed 1 tại từng tick 0–17, 36 snapshot chính/ca. `finally` đóng app rồi reset timer. Không in mã phòng kể cả khi so phản hồi.

| Ca | Bước | POST create/join/input/state/leave | Tổng | Seq cuối 0/1 | Oracle tay tick 17 (`:71–85,109–125`) |
|---|---:|---|---:|---|---|
| P01 | 17 | 1/1/6/38/1 | 47 | 4/2 | Nổ sau khi A đi phải 3, B trái 2; (4,1)/(9,7) sống, play |
| P02 | 17 | 1/1/3/40/1 | 46 | 2/1 | Hai bom, đứng yên; (1,1)/(11,7) cùng bị loại, over |

Mỗi lần 34 bước, 93 POST, 72 snapshot chính. Tick 1–16 chưa nổ, cả hai sống. P02 input thứ ba là ghế 0 seq 2 sau over: HTTP **409** `{error:'not playing'}` thực, không phải lỗi seq; đọc lại hai ghế không đổi. Cả hai ca nhận ACK leave ghế 1 rồi đọc riêng cả hai ghế `closed/null` (`parity.test.mjs:87–99`). Khớp `server/index.mjs:60–105` (đặc biệt :88 trước :89), `app/start.mjs:18–30,43–62`, `core/index.mjs:2–5,24–31,42–66,95–129`, `next-001c/core/replay.mjs:1–25`.

**Căn cứ và giới hạn:** `app/CONTRACT.md:7–9,13–30`; `spec-001b/flows.md:41–55,84–88,121–135,154–157` (K01–03, D01–04, T01–05, T28–42, T56–57). Replay và HTTP chung core, oracle tay chỉ bao phủ hai ca. Projection giả định poll cùng lượt đã lọc; không suy quyền nhập sau phục hồi, hành vi trình duyệt, độ trễ hay luật lịch sử. Đủ nguồn kỹ thuật, không cần Muse cho phạm vi này. Chuyển orchestrator đối chiếu review độc lập trên đúng hash Y; giữ K03 tắt chờ quyết định.
