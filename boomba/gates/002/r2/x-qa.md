PASS 68ff7ebcf51bf61d96f3f2da9c2689bca4a96e69456c3fa8b078ee382b188c9f

worker11 · QA độc lập X r2 · 0 lỗi phát hiện. Chỉ ghi `boomba/gates/002/r2/x-qa.md`. Không nghiệm thu mốc.

### Toàn vẹn

Từ gốc boombaonline, trước và sau kiểm chạy tuần tự X (hai đường dẫn), D rules, D drill: `set -eo pipefail; find <paths> -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum`.

|Phạm vi|Trước|Sau|
|---|---|---|
|X|68ff7ebcf51bf61d96f3f2da9c2689bca4a96e69456c3fa8b078ee382b188c9f|68ff7ebcf51bf61d96f3f2da9c2689bca4a96e69456c3fa8b078ee382b188c9f|
|boomba/next-002/rules|65b8cf7619a6c9017fd7c27b101743a2ea7c13208d7f9f405c34d8cd9d1199a0|65b8cf7619a6c9017fd7c27b101743a2ea7c13208d7f9f405c34d8cd9d1199a0|
|boomba/next-002/drill|666f929a169cc821492c72f81dcbbe3da66929bafcc537b5f49aec6fac846dd2|666f929a169cc821492c72f81dcbbe3da66929bafcc537b5f49aec6fac846dd2|

`r1/x-review.md:1–13` worker10 và `r1/x-qa.md:1–13` worker11 đều CLEAN, cùng ba hash trước/sau như bảng. D rules r1 = NOOP worker7 (`fix/rules.md:1–6`) = D rules r2; D drill r1 = NOOP worker9 (`fix/drill.md:1–8`) = D drill r2. X giữ nguyên, không nới test, không có ID review hay QA cần đóng.

### Kiểm hành vi · Node v24.22.1 ESM offline

- `rules/HANDOFF.md:1–5,17–40` READY, chỉ HANDOFF và `cases.test.mjs`. `timeout 60s node --test boomba/next-002/rules/cases.test.mjs` → exit 0, 20/20 test cấp cao (suites 0). `cases.test.mjs:10–34,46–229`: 5 ca mỗi nhóm R01–05 di chuyển, R06–10 va chạm (R07 tranh ô, R10 bom cản hai ghế), R11–15 bom, R16–20 kết thúc (thắng từng ghế, hòa cùng chết, hòa hạn, loại đơn đúng hạn). Mỗi ca parse riêng hai lần, so input, toàn trace và mốc tay; 40 lượt.
- `drill/HANDOFF.md:1–9` READY, chỉ HANDOFF, `drill.mjs`, `drill.test.mjs`. `timeout 60s node --test boomba/next-002/drill/drill.test.mjs` → exit 0, 12/12 trong 4 suite. Cả hai lệnh 0 fail/skipped/cancelled/todo. `drill.mjs:6–39`, `drill.test.mjs:6–89`: không sửa input, đặt t1, 16 bước gồm đệm idle đến nổ t17. Thử k tăng từ 0, dùng lượt đầy đủ cho k=n, không có tiền tố sống trả null.
- `timeout 60s node --input-type=module` stdin, exit 0. Dựng bằng create/step theo oracle đặt trước `rules/HANDOFF.md:32–33`: B-, R-×2, idle×13 → t16 x=3 f1; t17 cùng 5 ô tia, hết bom. R12 đi phải tới (4,1) sống, t18 hết tia; R13 đi xuống vướng `+`, chết tại (3,1), over/1. Khớp 2/2.
- Cùng stdin: seed 1 ghế 0 right×3 left×3, ghế 1 đảo chiều. Đóng băng moves, chạy core riêng từng k=0..6 rồi idle đến t17, so toàn trace và hai trường kết quả với drill: 14/14. Cả hai sống theo thứ tự F,F,F,T,F,F,F; chuỗi đủ `survived=false, firstSafeStop=3`. TypeError 7/7: lỗ, bomb sau ba bước, 17 idle, chuỗi thay mảng, RIGHT, ghế 2 và `'1'`.

Nguồn: `boomba/app/CONTRACT.md:3–9`, `ROADMAP.md:16–22`, `boomba/core/index.mjs:2–31,42–103,107–129`, `boomba/next-001c/core/replay.mjs:1–25`. Chỉ luật thử nguyên bản local, không UI hay xác nhận lịch sử. Theo `rules/HANDOFF.md:44`, `drill/HANDOFF.md:33–35`, bản trùng và ghi chú cùng clip không tính độc lập, không dùng làm oracle. Đổi lưới/ngòi/thứ tự xử lý/hạn cần kiểm lại. Chuyển orchestrator đối chiếu review cùng hash. Nếu cần lịch sử, hỏi Muse: có tư liệu liên tục cùng lượt 2018 thấy input đặt, né, nổ và HUD đến bảng kết quả không?
