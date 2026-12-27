CLEAN 1aeacb62e6dc71b22464986a0468fde23e23e16677a7dfa3d36797cf49486a90

Review A độc lập · worker11 · Node v24.22.1. Không có phát hiện AR-n. Chỉ ghi `boomba/gates/001c/r1/a-review.md`; không sửa runtime.

## core9 — không phát hiện lỗi

- `boomba/next-001c/core/replay.mjs:1–25`: chỉ nhập create/step từ core hiện hữu. Không I/O, đồng hồ hay ghi vào input. Kiểm tra mảng, độ dài cặp và tập action cả hai ghế trước step, giữ thứ tự 0/1. Trace từ create đến hết input hoặc over đầu tiên, không đọc khung dư.
- `boomba/next-001c/core/replay.test.mjs:8–104`: ngoài so hai lần chạy và vòng JSON, có kỳ vọng đặt trực tiếp về vị trí, tick, fuse, ghế sống, thắng/hòa; thử cặp đóng băng, getter sau over, lượt mới và TypeError theo khung. Không dùng step sinh đáp án.

## client10 — không phát hiện lỗi

- `boomba/next-001c/client/result.mjs:1–56`: không phụ thuộc module khác. Chỉ play hợp lệ mở khóa trong mô hình. Kết thúc nhất quán và K03 đúng boolean true mới giải mã số 0/1 hoặc null. Tiếng Việt đúng góc nhìn từng ghế; chưa duyệt hoặc winner lạ báo chưa xác định. Closed/null về menu, không xử thua; status/phase lệch khóa nhập và cho kiểm lại.
- `boomba/next-001c/client/result.test.mjs:13–115`: kiểm trực tiếp câu chữ, khóa và lựa chọn. Local chơi lại/menu, phòng rời hoặc rời qua menu cho lượt mới, không giả lập rematch. Play mới không giữ kết quả cũ.

## Bằng chứng và tái kiểm từ gốc dự án

- `find boomba/next-001c/{core,client} -printf '%y %p\n'`: đúng 6 file thường, mỗi bên có `HANDOFF.md:1` READY, module và test tương ứng.
- `find boomba/next-001c/core boomba/next-001c/client -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum`: trước = sau = A dòng đầu.
- `node --test boomba/next-001c/{core,client}/*.test.mjs`: 17/17 đạt (core 7/7, client 10/10); fail/skipped/todo/cancelled đều 0.
- `node --input-type=module` với assert/strict qua stdin: đạt. Seed 1, bomb/idle rồi 16 idle/idle và khung null dư: tick 0–16 play, tick 17 over winner 1; seed mặc định khớp 1, seed 2 khác; idle/false ném TypeError. Kiểm kind và inputLocked đạt 80/80 tổ hợp phòng: 2 ghế × 4 status × 5 state (null, play/null, over/0, over/1, over/null) × 2 cờ duyệt.

## Nguồn, giới hạn và bước tiếp

Sáu tệp trên; `boomba/app/CONTRACT.md:5–26,30–41`; `boomba/spec-001b/flows.md:41,43,45,55,78,84–88,94,131–135` (K01, K03, D01, D04, T01–05, T11, T38–42). Đủ nguồn nội bộ, không cần Muse.

Kết quả chỉ áp dụng cho hàm thuần tại A; mốc nổ phụ thuộc core hiện tại. Orchestrator xác nhận K03 trước khi bật giải mã. Khi tích hợp, kiểm riêng focus, xóa lệnh chờ, ACK/poll cũ, thông báo một lần, dừng poll khi đóng và rời phòng trước lượt mới. Chưa xác nhận các hành vi runtime này.
