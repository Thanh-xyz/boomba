PASS 3804c42c8b9c162fdf41bb1b45a8fd0263edb304c38a611755b68c9e421fe74a

worker9 · r2 Y · QA hành vi độc lập, không nghiệm thu. Chỉ ghi `boomba/gates/002/r2/y-qa.md`. Không phát hiện lỗi trong phạm vi thử nghiệm nguyên bản.

## Đối chiếu phiên bản

Từ gốc boombaonline, trước và sau kiểm chạy riêng tuần tự Y → intent → projection → parity: `set -eo pipefail; find <paths> -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum`. Y dùng `boomba/next-002/intent boomba/next-002/projection boomba/next-002/parity`; D dùng từng đường dẫn tương ứng.

| Phạm vi | SHA-256 r1 cũ (cả hai gate) | SHA-256 r2 trước | SHA-256 r2 sau |
|---|---|---|---|
| Y | `3804c42c8b9c162fdf41bb1b45a8fd0263edb304c38a611755b68c9e421fe74a` | `3804c42c8b9c162fdf41bb1b45a8fd0263edb304c38a611755b68c9e421fe74a` | `3804c42c8b9c162fdf41bb1b45a8fd0263edb304c38a611755b68c9e421fe74a` |
| D intent | `80b30361e61e9e35851e3e35d893bd80964daa91f0e3f6ac2dadaecae3eb4562` | `80b30361e61e9e35851e3e35d893bd80964daa91f0e3f6ac2dadaecae3eb4562` | `80b30361e61e9e35851e3e35d893bd80964daa91f0e3f6ac2dadaecae3eb4562` |
| D projection | `cd74d891789a6e696e2a6be7981bab98d9520ac357c64eee5580c23abf620254` | `cd74d891789a6e696e2a6be7981bab98d9520ac357c64eee5580c23abf620254` | `cd74d891789a6e696e2a6be7981bab98d9520ac357c64eee5580c23abf620254` |
| D parity | `703d0a04962c72fe85494c52a803e598f8863cd6114c697c8f51f03ec45cffc0` | `703d0a04962c72fe85494c52a803e598f8863cd6114c697c8f51f03ec45cffc0` | `703d0a04962c72fe85494c52a803e598f8863cd6114c697c8f51f03ec45cffc0` |

`boomba/gates/002/r1/y-review.md:1–3,11–14,32–36` (worker7) và `r1/y-qa.md:1–3,11–14,30–43` (worker9) đều CLEAN, không có ID review hay QA cần tái hiện/đóng. Đối chiếu từng `fix/*.md:1–7`: intent worker10, projection worker11, parity worker12 đều NOOP, đúng owner, D trước/sau khớp từng hàng. Y giữ nguyên, không drift, không thay hay nới test.

`find` và `sha256sum`: đúng 8 file; 3 `HANDOFF.md` đều READY dòng 1, khớp 5/5 hash mã. Intent (`:3–5,46–51`) có `intent.mjs`, `intent.test.mjs`; projection (`:3,18`) có `project.mjs`, `project.test.mjs`; parity (`:3`) có `parity.test.mjs`. Hai module thuần không nối runtime/DOM; chỉ parity mở HTTP loopback.

## Chạy trực tiếp · Node v24.22.1

| Lệnh từ gốc | Đạt | duration_ms của runner |
|---|---:|---:|
| `timeout 60s node --test boomba/next-002/intent/intent.test.mjs` | 15/15 | 120.934918 |
| `timeout 60s node --test boomba/next-002/projection/project.test.mjs` | 16/16 | 108.974659 |
| `timeout 60s node --test boomba/next-002/parity/parity.test.mjs` lần 1 | 2/2 | 477.106907 |
| `timeout 60s node --input-type=module -` (stdin `node:test` độc lập) | 3/3 | 23.101108 |
| `timeout 60s node --test boomba/next-002/parity/parity.test.mjs` lần 2 | 2/2 | 434.164243 |

Từng lệnh exit 0, 1 suite, fail/skipped/cancelled/todo đều 0; không timeout. Nguồn dưới tính từ thư mục Y tương ứng hoặc `boomba/`.

- **Intent** `intent.mjs:4–45`, `intent.test.mjs:14–126`: 1/16 tổ hợp cờ mở, mỗi ghế giữ lần hợp lệ đầu mỗi tick, bỏ repeat, không dồn. Stdin: cả hai đã nhấn rồi mất focus trước tick → `[idle,idle]` kể cả lấy lại focus trước tick. Ẩn, `play:false` khi over hoặc mất active đều xóa cả hai; bật lại không hồi lệnh. Restart cần active mới và nhấn mới.
- **Cầu nối** `next-001c/core/replay.mjs:5–24`: stdin xen repeat và nhấn thứ hai, dùng trực tiếp hai cặp `takeTick` `[right,left]`, `[idle,idle]` trong `replay(1,frames)`. Tick 1 và 2 ở (2,1)/(10,7). Bọc `{status:state.phase,state}` qua `project` cho từng ghế: 0→1→2 accept không báo, 2→1 stale giữ 2, bản sao duplicate im lặng; ghế chuỗi resync và khóa.
- **Projection** `project.mjs:1–19`, `project.test.mjs:6–125`: gọi thật `next-001c/rooms/transition.mjs:7–30` và `next-001c/client/result.mjs:15–55`. Cùng tick khác dữ liệu → resync, inconsistent, khóa. Stdin dùng trace thật đặt bom cả hai hoặc riêng từng ghế rồi đứng: over tick 17, winner thô null/1/0 đều `unknown` mặc định cho hai ghế, báo một lần. Play 16 hoặc play 18 từ trace đối chứng sau over đều resync, giữ over và khóa. `closed/null` thay over, play sau closed vẫn khóa.

## Parity · số đo trùng cả hai lần

`parity.test.mjs:7–76,97–105`: từng ca `start({port:0})` thật tại `127.0.0.1`, chỉ mock `setInterval`. POST JSON kiểm cùng phòng, ghế 0/1 từ membership trả về, seq riêng từ 1, kiểm ACK từng lệnh trước bước 100 ms. So sâu cả hai ghế với replay seed 1 từng tick 0–17. Không in mã phòng trong log/assertion. `finally` đóng app rồi reset timer.

| Ca | Bước | POST create/join/input/state/leave | Tổng | Seq cuối 0/1 | Oracle tay HTTP (`:71–85,109–125`) |
|---|---:|---|---:|---|---|
| P01 | 17 | 1/1/6/38/1 | 47 | 4/2 | A đặt rồi phải 3, B trái 2; tick 17 (4,1)/(9,7) đều sống, play |
| P02 | 17 | 1/1/3/40/1 | 46 | 2/1 | Hai bom rồi đứng; tick 17 (1,1)/(11,7) cùng bị loại, over |

Mỗi lần 34 bước, 93 POST, 72 snapshot chính. Bom tick 1 fuse 16, tầm 2; cả hai sống tới tick 16, nổ tick 17. P02 lệnh thứ ba (ghế 0 seq 2 mới) thực nhận HTTP 409 `{error:'not playing'}`; đọc lại hai ghế không đổi. Kiểm pha trước seq tại `server/index.mjs:88–89`. Cả hai ca ACK leave ghế 1 rồi đọc riêng hai ghế `closed/null` (`parity.test.mjs:87–96`). Khớp `app/start.mjs:18–30,43–62`, `server/index.mjs:60–105`, `core/index.mjs:2–5,24–31,42–66,68–103,107–129`.

**Căn cứ và giới hạn:** `app/CONTRACT.md:7–9,13–30`, `spec-001b/flows.md:41–55,84–88,121–135,154–157,184` (K01–03, D01–04, T01–05, T28–42, T56–57; hash CT khớp). HTTP và replay chung core; lớp gọi quản lý ngữ cảnh poll, focus và phục hồi. Không suy trình duyệt, độ trễ hay luật lịch sử. Đủ nguồn kỹ thuật, không cần Muse. Orchestrator đối chiếu review độc lập đúng hash Y; giữ K03 tắt chờ duyệt.
