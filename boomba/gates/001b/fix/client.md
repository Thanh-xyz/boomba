FIXED aa9bc7883dff4a81c674cb047a0e80a32fa94a86922d5c31edf59358f4a7de61

## 001b · worker10 · CRB-1 · bàn giao để review và QA độc lập

- Nguồn local: `AGENTS.md`, `boomba/gates/001b/r1/code-review.md:1-25` (FINDINGS CRB-1), `boomba/gates/001b/r1/code-qa.md:1-16,74-94` (CLEAN, không CQB client), `boomba/app/CONTRACT.md:11-26`, HTML, mã, test và HANDOFF client. INFRA-BROWSER là giới hạn hạ tầng, không sửa code cho mục này.
- P chung của hai biên nhận: `cab6b1a4a0aadd93ab43576cdc09495c011550da09d1022aeea5c2f3e6d0da51`.
- D trước: `711e32bbd073ce3884e9408fb7d8b1fa12f2f0b1d24699591ce40e0e74c2a97a` khớp cả hai. D sau: `aa9bc7883dff4a81c674cb047a0e80a32fa94a86922d5c31edf59358f4a7de61`.
- Lệnh cả hai lần: `find boomba/client -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum`.

## Thay đổi và kiểm tra của tác giả

- `boomba/client/main.mjs`: khi bấm rời trước khi nhận join, không hủy đọc kết quả cấp ghế. Dùng đúng membership hợp lệ để gửi một leave, không chạy poll cũ. Không đoán ghế khi join bị từ chối. Menu báo đang xác nhận và cảnh báo khi chưa xác nhận được; không ghi đè thông báo hoặc phiên mới. Không đổi giao thức, luật, HTML, CSS hay asset.
- `boomba/client/test/client.test.mjs`: thêm 3 ca CRB-1. `boomba/client/HANDOFF.md`: READY, cập nhật giới hạn và kịch bản kiểm lại. Biên nhận: `boomba/gates/001b/fix/client.md` (ngoài D).
- Từ gốc repo, `node --version` → v24.22.1. `node --test --test-name-pattern='CRB-1' boomba/client/test/*.test.mjs` trước sửa mã: 3 thất bại (giữ join 200 rồi rời: 0 leave, không cảnh báo); sau sửa: 3/3 đạt, gồm 409, lỗi mạng/ghế/ack, đổi lượt khi còn chờ.
- `node --check boomba/client/main.mjs` → 0. `node --test boomba/client/test/*.test.mjs` → 14/14 đạt, fail/cancelled/skipped/todo đều 0; gồm DOM/Canvas/fetch và timer giả, phím/blur, hai ghế, seq, poll không chồng, cleanup, lỗi và phản hồi cũ. Không cộng lại 3 ca riêng.
- `node --input-type=module` qua stdin: hai `mount` dùng chung fixture fetch, DOM EventTarget và interval thủ công. A tạo/chờ, B vào, giữ phản hồi 200 hoặc giữ lúc đọc JSON, B bấm rời, thả phản hồi, A poll. Cả 2/2: A thấy `closed/null` và “Phòng đã đóng”, B đúng một leave ghế 1, không poll B, tổng 0 timer. Không phải HTTP hay browser thật.
- `git --no-optional-locks diff --check -- boomba/client` → 0. `git --no-optional-locks status --short -uall -- boomba/client` → 5 `??`, `git --no-optional-locks ls-files --others --ignored --exclude-standard -- boomba/client` → rỗng. `node --input-type=module` stdin đối chiếu `git --no-optional-locks ls-files --others --exclude-standard -z -- boomba/client` với cây file và danh sách yêu cầu: đủ 5/5 file thường không rỗng, UTF-8, không CR/NUL/space/tab cuối dòng, đúng một LF cuối. Không ghi Git.

## Rủi ro và bước tiếp

Join treo có thể chờ xác nhận lâu; mất mạng hoặc đóng tab có thể ngăn dọn ghế. Hủy create trước khi nhận ghế không thuộc CRB-1. Orchestrator chốt P/D mới, giao phiên review và QA độc lập kiểm lại với API loopback thật và hai tab. Muse hỗ trợ môi trường browser được phép cho INFRA-BROWSER; không cần Internet/YouTube cho CRB-1. Đây không phải tự nghiệm thu gate.
