PASS 3804c42c8b9c162fdf41bb1b45a8fd0263edb304c38a611755b68c9e421fe74a

worker7 · r2 Y · review độc lập mã và oracle. Không phát hiện lỗi trong phạm vi thử nghiệm nguyên bản. Chỉ ghi `boomba/gates/002/r2/y-review.md`; không nghiệm thu.

## Phiên bản

Từ gốc boombaonline, trước và sau kiểm chạy tuần tự Y rồi từng D: `set -eo pipefail; find <paths> -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum`. Y dùng `boomba/next-002/intent boomba/next-002/projection boomba/next-002/parity`; D dùng từng đường dẫn tương ứng.

| Phạm vi | SHA-256 trước r2 (= r1 trước/sau) | SHA-256 sau r2 |
|---|---|---|
| Y | `3804c42c8b9c162fdf41bb1b45a8fd0263edb304c38a611755b68c9e421fe74a` | `3804c42c8b9c162fdf41bb1b45a8fd0263edb304c38a611755b68c9e421fe74a` |
| D intent | `80b30361e61e9e35851e3e35d893bd80964daa91f0e3f6ac2dadaecae3eb4562` | `80b30361e61e9e35851e3e35d893bd80964daa91f0e3f6ac2dadaecae3eb4562` |
| D projection | `cd74d891789a6e696e2a6be7981bab98d9520ac357c64eee5580c23abf620254` | `cd74d891789a6e696e2a6be7981bab98d9520ac357c64eee5580c23abf620254` |
| D parity | `703d0a04962c72fe85494c52a803e598f8863cd6114c697c8f51f03ec45cffc0` | `703d0a04962c72fe85494c52a803e598f8863cd6114c697c8f51f03ec45cffc0` |

`boomba/gates/002/r1/y-review.md:1–3,11–16,32–38` (worker7) và `y-qa.md:1–3,11–16,30–45` (worker9) đều CLEAN, cùng Y và ba D. Không có ID review/QA cần tái hiện hoặc đóng. Đối chiếu từng D cũ → mới với `boomba/gates/002/fix/` và `boomba/next-002/`:

| D / owner | Fix | READY và mã đã băm bằng `sha256sum` |
|---|---|---|
| intent / worker10 | `intent.md:1–7` NOOP, D giữ nguyên | `intent/HANDOFF.md:1–5,46–51` · `intent.mjs`, `intent.test.mjs` |
| projection / worker11 | `projection.md:1–7` NOOP, D giữ nguyên | `projection/HANDOFF.md:1–3,18` · `project.mjs`, `project.test.mjs` |
| parity / worker12 | `parity.md:1–7` NOOP, D giữ nguyên | `parity/HANDOFF.md:1–3` · `parity.test.mjs` |

Đúng 8 file, 5/5 hash mã khớp HANDOFF. Toàn NOOP, Y không đổi, không nới test, không drift. Hai module thuần không nối runtime; parity chỉ gọi app thật trên loopback.

## Chạy kiểm · Node v24.22.1

`for f in boomba/next-002/{intent,projection,parity}/*.mjs; do node --check "$f"; done` → 5/5. Mỗi lệnh test dưới exit 0, 1 suite, fail/skipped/cancelled/todo đều 0, không timeout.

| Lệnh từ gốc | Đạt |
|---|---:|
| `timeout 60s node --test boomba/next-002/intent/intent.test.mjs` | 15/15 |
| `timeout 60s node --test boomba/next-002/projection/project.test.mjs` | 16/16 |
| `timeout 60s node --test boomba/next-002/parity/parity.test.mjs` | 2/2 |
| `timeout 60s node --input-type=module -e '…'` · node:test biên intent, ma trận poll, replay → over | 3/3 |
| `timeout 60s node --input-type=module -e '…'` · node:test HTTP với bảng tay riêng | 2/2 |

## Đối chiếu mã và oracle

Nguồn từ `boomba/`: `app/CONTRACT.md:3,7–9,13–30,41` (CT khớp `spec-001b/flows.md:184`), `spec-001b/flows.md:41–55,84–88,121–135,154–157` K01–03, D01–04, T01–05/T28–42/T56–57. Các phép chạy lại cùng đầu vào chỉ kiểm tính xác định; kỳ vọng hành vi dưới đây lập riêng trước khi so.

- **Intent** `next-002/intent/{intent.mjs:4–45,intent.test.mjs:15–126,HANDOFF.md:13–22}`: chỉ mở 1/16 tổ hợp. Hai ghế giữ lần hợp lệ đầu mỗi tick, bỏ repeat/điều hướng, không dồn lệnh. Kiểm thêm 25 cặp × 2 thứ tự × 4 cờ: mất focus/visible/play (over)/active xóa cả hai; phục hồi không phát lại. Đổi lượt `restart` cần bật đủ cờ và nhấn mới. Cặp thật qua `next-001c/core/replay.mjs:5–24`, kể cả giữ bom lặp đến over.
- **Projection** `next-002/projection/{project.mjs:1–19,project.test.mjs:6–125,HANDOFF.md:7–11,24}` gọi thật `next-001c/rooms/transition.mjs:7–30` và `client/result.mjs:15–55`. Theo `rooms/HANDOFF.md:7–20`, `client/HANDOFF.md:11–17`, kiểm bảng 6×6 (waiting, play 16/17/18, over 17, closed/null) × ghế 0, 1 và chuỗi sai = 108 chuyển tiếp. Accept lấy mới, tăng tick play không báo; duplicate/stale giữ mốc im lặng; resync/sai ghế khóa, mốc hỏng trả null. Over/closed không mở lại. Fixture over 15 chỉ kiểm cấu trúc poll; kiểm thêm over thật tick 17 với winner 0/1/null: mặc định `unknown`, chỉ `true` thử K03, ngoài tập vẫn `unknown`, lặp không báo.
- **Parity** `next-002/parity/{parity.test.mjs:7–126,HANDOFF.md:7–14}`, `app/start.mjs:18–30,43–62`, `server/index.mjs:60–105`, `next-001c/harness/resync.test.mjs:5–39,61–65`: từng ca `start({port:0})` tại `127.0.0.1`, chỉ mock `setInterval`. POST thật, membership từ create/join cùng phòng ghế 0/1; seq riêng từ 1, chờ ACK rồi tiến 100 ms, không chờ thời gian thực. So sâu hai ghế với replay seed 1 từng tick 0–17. Không in mã phòng cả trong assertion; `finally` đóng app và reset timer.

Theo `core/index.mjs:2–31,42–103,107–129`, kiểm độc lập trên HTTP từng ghế/tick: tọa độ, sống/chết, tầm 2, owner/vị trí bom, fuse `17−tick` ở tick 1–16, ô nổ tick 17, phase/status và winner thô. Số đếm suite và lần chạy riêng khớp, mỗi lần 93 POST, 34 bước, 72 snapshot chính:

| Ca | POST create/join/input/state/leave | Seq cuối 0/1 | Oracle tay tick 17 |
|---|---|---|---|
| P01 | 1/1/6/38/1 = 47 | 4/2 | A đặt rồi đi phải 3, B trái 2; (4,1)/(9,7) sống, play |
| P02 | 1/1/3/40/1 = 46 | 2/1 | Cùng đặt rồi đứng tại (1,1)/(11,7), cả hai bị loại, over |

P02 input mới ghế 0 seq 2 sau over trả 409 `not playing`, đọc lại cả hai không đổi. Cả hai ca ACK leave ghế 1 rồi đọc riêng hai ghế `closed/null`, không suy từ ACK.

**Giới hạn và bước tiếp:** Tin cậy cao cho bản và ca đã kiểm. HTTP và replay chung core; bảng tay không chứng minh toàn bộ core. Lớp gọi quản lý ngữ cảnh, phục hồi, chống lặp cảnh báo lỗi và lịch sử sau closed. Không suy trình duyệt, độ trễ hay luật lịch sử. Đủ nguồn kỹ thuật, không cần Muse. Orchestrator đối chiếu QA độc lập đúng hash Y; giữ K03 tắt chờ duyệt.
