CLEAN 68ff7ebcf51bf61d96f3f2da9c2689bca4a96e69456c3fa8b078ee382b188c9f

worker10 · review độc lập X, r1 · 0 lỗi phát hiện. Chỉ ghi `boomba/gates/002/r1/x-review.md`. Không nghiệm thu luật hay toàn mốc 002.

### Đóng băng đầu vào

Từ gốc boombaonline, lần lượt X (cả hai đường dẫn), D rules, D drill trước và sau kiểm: `set -eo pipefail; find <paths> -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum`. Không drift.

| Phạm vi dưới `boomba/next-002/` | SHA-256 trước | SHA-256 sau |
|---|---|---|
| X: rules drill | `68ff7ebcf51bf61d96f3f2da9c2689bca4a96e69456c3fa8b078ee382b188c9f` | `68ff7ebcf51bf61d96f3f2da9c2689bca4a96e69456c3fa8b078ee382b188c9f` |
| D rules | `65b8cf7619a6c9017fd7c27b101743a2ea7c13208d7f9f405c34d8cd9d1199a0` | `65b8cf7619a6c9017fd7c27b101743a2ea7c13208d7f9f405c34d8cd9d1199a0` |
| D drill | `666f929a169cc821492c72f81dcbbe3da66929bafcc537b5f49aec6fac846dd2` | `666f929a169cc821492c72f81dcbbe3da66929bafcc537b5f49aec6fac846dd2` |

`rules/HANDOFF.md:1–5` worker7 và `drill/HANDOFF.md:1–9` worker9 đều READY. Mỗi thư mục chỉ có HANDOFF và các file `.mjs` tương ứng dưới đây. Thử nghiệm nguyên bản local, ESM, không mạng, không phụ thuộc ngoài, không chạm UI/runtime.

### Chạy lại · Node v24.22.1

- `node --check` riêng từng file `boomba/next-002/rules/cases.test.mjs`, `boomba/next-002/drill/drill.mjs`, `boomba/next-002/drill/drill.test.mjs`: 3/3 exit 0.
- `timeout 60s node --test boomba/next-002/rules/cases.test.mjs`: exit 0, 20/20, 134.082378 ms; `suites 0` vì 20 `test()` cấp cao.
- `timeout 60s node --test boomba/next-002/drill/drill.test.mjs`: exit 0, 12/12 trong 4 suite, 112.332939 ms. Cả hai lệnh đều 0 fail/cancelled/skipped/todo. Không dùng thời lượng làm oracle.

### Mã, bảng và oracle độc lập

- `rules/cases.test.mjs:5–44,46–87,89–128,130–177,179–229` khớp `rules/HANDOFF.md:17–40`: R01–05 di chuyển, R06–10 va chạm, R11–15 bom, R16–20 kết thúc. Mỗi ca 2 lần parse riêng và replay (40 lượt), so input sau từng lần, toàn trace giữa hai lần, rồi mốc viết tay, chiều dài, tick, hạn, phase, winner, alive. Không lấy lần đầu làm chuẩn đúng luật.
- `timeout 60s node --input-type=module -e '…'` với `node:assert/strict`, không ghi fixture: nhập lại 20 chuỗi theo bảng, đóng băng cặp lệnh, kiểm trước kết thúc và tick/vị trí hai ghế/phase/winner/alive cuối bằng hằng số: 20/20. R07 t8 vẫn (5,4)/(7,4), còn `*`; R10 t10–12 cả hai không vào (6,4); R14 `+→*→.`; R15 đúng 8 ô. R16/17 thắng lần lượt 0/1, R18 cả hai chết, R19 cả hai sống hòa t600, R20 loại đơn t600 thắng 0.
- `drill/drill.mjs:6–39`, `drill/drill.test.mjs:6–89`, `drill/HANDOFF.md:7–29`: t1 đặt, t2–17 tối đa 16 bước đệm idle, ghế kia idle. Kết quả đầy đủ chỉ xét cho k=n; thử lại k=0..n−1 tăng dần đến khi sống, kể cả khi kết quả cuối chết. Test đối chiếu replay bổ sung cho kỳ vọng tay, không thay thế chúng. Không thấy assertion rỗng hay sửa input.
- Cùng lệnh ESM nội tuyến: drill 12/12 hợp lệ (đầu vào đóng băng, 18 state, ngòi, tia, kết quả), 10/10 TypeError gồm lỗ cả khi kế thừa, `bomb` sau prefix an toàn, quá dài, sai ghế. Seed 1/1024 ghế 0 đi phải–xuống cho `true/2` và `false/null` do ô (2,2); ghế 1 đối xứng. Seed 37 phải ×3 rồi trái `false/3`. Thêm 108/108: 2 seed × 2 ghế × (14 lần đợi k−3 rồi đi ngang 3 bước với k=3..16, 13 lần quay lại một bước khi k<16); luôn trả k, quay lại thì chết, input không đổi.

### Căn cứ và giới hạn · READ/PROPOSE

`boomba/app/CONTRACT.md:3,7–9`, `boomba/core/index.mjs:2–32,42–66,68–103,107–129`, `boomba/next-001c/core/replay.mjs:1–25`: đi trước nổ, ngòi 16, tầm đầu 2, hạn 600, giữ `over` đầu tiên. `boomba/spec-001b/flows.md:41–55,84–88` K01–03/D01–04/T01–05: chỉ kiểm state local, lượt mới, idle và dừng ở over. `play/null` không phải hòa; `over/null` là quy ước thử K03. Không suy ra focus, API, ACK, đồng bộ phòng, p95 hay cảm nhận (`boomba/app/ROADMAP.md:16–22`).

Đối chiếu `sha256sum` nguyên byte: CT/JP/A khớp `flows.md:184`, `gaps.md:76,90`. `docs/research/gameplay-events-r4.md` và `reports/Giải mã diễn biến trận Boom Bá.md`:37–46 cùng `e92600da4b5db608a65080eaee6a84f625eb78662475b4a9e2e778c17d10b10a`. `B-endgame.md:9,16` cùng clip tai phan, không cộng nguồn: 53:30 HUD 0:05, 53:40 đã là hộp tìm trận. O04 (`boomba/evidence-play/rows.json:43–53`) và `A-bombs.md:24,30–33` cùng cảnh Bắc Cực 5, không thấy input. Tin cậy cao về giới hạn văn bản, không xác nhận luật lịch sử hoặc quyền tái dùng (UNKNOWN); xem G03/G06 `gaps.md:17,20,38,41`, C11 `boomba/evidence-play/proposal.md:23`.

Rủi ro: đổi lưới, tầm, ngòi, thứ tự xử lý hoặc hạn làm mất hiệu lực oracle. Tiếp: chuyển QA độc lập đúng hash X; nếu cần đối chiếu lịch sử, hỏi Muse có tư liệu liên tục cùng lượt bản 2018 thấy input đặt, né, nổ và HUD qua thời điểm phân xử tới bảng kết quả không?
