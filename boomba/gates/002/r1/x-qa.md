CLEAN 68ff7ebcf51bf61d96f3f2da9c2689bca4a96e69456c3fa8b078ee382b188c9f

worker11 · r1 QA độc lập X · Node v24.22.1, ESM offline từ gốc boombaonline. Chỉ ghi `boomba/gates/002/r1/x-qa.md`. Không phát hiện lỗi X; không nghiệm thu mốc.

### Toàn vẹn

`set -eo pipefail; find <paths> -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum` tuần tự X (cả hai đường dẫn), D rules, D drill trước và sau kiểm. Không drift.

|Phạm vi|Trước|Sau|
|---|---|---|
|X|68ff7ebcf51bf61d96f3f2da9c2689bca4a96e69456c3fa8b078ee382b188c9f|68ff7ebcf51bf61d96f3f2da9c2689bca4a96e69456c3fa8b078ee382b188c9f|
|boomba/next-002/rules|65b8cf7619a6c9017fd7c27b101743a2ea7c13208d7f9f405c34d8cd9d1199a0|65b8cf7619a6c9017fd7c27b101743a2ea7c13208d7f9f405c34d8cd9d1199a0|
|boomba/next-002/drill|666f929a169cc821492c72f81dcbbe3da66929bafcc537b5f49aec6fac846dd2|666f929a169cc821492c72f81dcbbe3da66929bafcc537b5f49aec6fac846dd2|

### Hành vi và bằng chứng

- `rules/HANDOFF.md:1–5` READY worker7, chỉ HANDOFF và `cases.test.mjs`. `timeout 60s node --test boomba/next-002/rules/cases.test.mjs` → exit 0, 20/20 (181.269562 ms; suites 0 vì test cấp cao). `cases.test.mjs:10–34,46–229` đối chiếu bảng HANDOFF:17–40: R01–05 di chuyển, R06–10 va chạm gồm tranh ô và cản cả chủ lẫn đối thủ, R11–15 bom, R16–20 thắng từng ghế, hòa cùng chết, hòa hết hạn và loại đơn tại hạn. Mỗi ca hai replay từ JSON parse riêng, so input và toàn trace, oracle tay độc lập với giá trị trả về.
- `drill/HANDOFF.md:1–9` READY worker9, chỉ HANDOFF, `drill.mjs`, `drill.test.mjs`. `timeout 60s node --test boomba/next-002/drill/drill.test.mjs` → exit 0, 12/12 (4 suite, 287.727064 ms). Cả hai lệnh fail/cancelled/skipped/todo đều 0. `drill.mjs:3–39`, `drill.test.mjs:6–89`: không sửa moves đóng băng; đặt t1, 16 bước kể cả idle, nổ t17. Thử từng tiền tố ngắn hơn từ k=0, dùng lượt đầy đủ cho k cuối; không có k sống trả null.
- `timeout 60s node --input-type=module` (stdin, exit 0): đặt trước oracle R07 (`rules/HANDOFF.md:27`), dùng create/step seed 7, DU×3 RL×5 rồi idle/left. t7 và t8 cùng (5,4)/(7,4), tầm 2/2, giữa `*`; t9 (5,4)/(6,4), 2/3, giữa `.` đúng kỳ vọng. Drill seed 1 ghế 0 right×3 left×3, ghế 1 đảo chiều; tự chạy core k=0..6 đệm idle cho mỗi ghế, sống lần lượt F,F,F,T,F,F,F; cả hai khớp toàn trace k=6, firstSafeStop=3, survived=false. 6/6 TypeError: mảng lỗ, bomb, 17 idle, chuỗi thay mảng, ghế `'1'` và 2.

Nguồn kỹ thuật: `boomba/core/index.mjs:2–31,42–103,107–129`, `boomba/next-001c/core/replay.mjs:1–25`, `boomba/app/CONTRACT.md:3–9`, `ROADMAP.md:16–22`. Theo `rules/HANDOFF.md:44`, hai bản báo cáo trùng và ghi chú cùng clip chỉ tính một nguồn, không dùng làm oracle; `drill/HANDOFF.md:33–35` cũng không suy ngòi từ hình. Chỉ thử luật nguyên bản local, không đo UI hay xác nhận luật lịch sử. Đổi core có thể làm lệch mốc. Chuyển orchestrator đối chiếu review; nếu cần bằng chứng lịch sử, hỏi Muse: có đoạn liên tục cùng lượt từ thao tác đặt, né, nổ tới HUD cuối và kết quả không?
