FINDINGS 3ff090954673b1d33f7c52841dd92b2ff09b825fbdb41256d2d84ed39c03190f

# QA độc lập R1 — worker8

Chưa thể chơi theo README. Có lỗi tái hiện được trên HTTP thật, không chỉ thiếu môi trường. Ba HANDOFF `READY` (app, core, server); client `BLOCKED`. Không nghiệm thu hai tab. Chỉ ghi `boomba/gates/r1/code-qa.md`, không sửa mã hay Git.

## Lỗi theo file

**CQ-1 — chặn chơi, worker10 / client.** Thiếu `boomba/client/{index.html,style.css,main.mjs}`. Từ gốc repo, chạy `node boomba/app/start.mjs`, GET lần lượt các path dưới đây cùng origin vừa in rồi dừng bằng Ctrl+C. QA dùng `await start({port:0})` không tiêm fixture và `fetch` cho bốn GET. `app/CONTRACT.md:32–39`, `app/README.md:7–10` yêu cầu:

| GET | Kỳ vọng 200, UTF-8 | Thực tế |
| --- | --- | --- |
| `/` | `text/html` | 500 JSON |
| `/client/style.css` | `text/css` | 500 JSON |
| `/client/main.mjs` | `text/javascript` | 500 JSON |
| `/core/index.mjs` | `text/javascript` | 200, đúng MIME và nội dung file |

Ba phản hồi lỗi đều là `{"error":"Internal server error"}`. `app/start.mjs:5–10,32–40` ánh xạ đúng file nhưng không có tài nguyên client để đọc. Test app dùng `readAsset` giả, nên 7 test xanh không chứng minh tải được trang thật. Không quy thêm lỗi app cho cùng nguyên nhân.

**CQ-2 — chặn gate test, worker10 / client.** `find boomba/client -type f` chỉ có `HANDOFF.md`. Kỳ vọng có entry và `boomba/client/test/*.test.mjs` chứa test thực thi, số test > 0, không skip. Thực tế không có entry, không có file test. Không gọi runner với glob rỗng, không tính đạt. Lỗi quyền ghi trong `client/HANDOFF.md:1–5` là thông tin bàn giao, không được thử ghi lại trong QA.

## INFRA — Muse / điều phối

- Không có công cụ browser trong catalog; `command -v` không tìm thấy Chromium/Chrome, Firefox, Playwright hay Puppeteer; `require.resolve` không tìm thấy `playwright`, `playwright-core`, `@playwright/test`, `puppeteer`, `puppeteer-core`. Không thấy executable ở các vị trí cache Playwright/Puppeteer và đường dẫn Chrome/Chromium/Firefox thông dụng đã kiểm. Không cài đặt. `node:net` bind `127.0.0.1:0` được cấp cổng động và đóng được.
- Cần cấp browser thật cho QA và xác nhận quyền triển khai đúng phạm vi client cho phiên sửa. Không cần nguồn web/YouTube để tái hiện lỗi mã này. Không đánh giá evidence.
- **Chưa chạy** client local trong browser (ESM, Canvas, phím hai người, mất tiêu điểm, thời gian, kết quả và chơi lại) hay hai tab (tạo/chờ/vào, chuyển tiêu điểm, input, đồng bộ hiển thị, kết quả, rời, tạo lại, dừng poll/input và đóng tab). Cả CQ-1 và thiếu browser đều chặn. Hai ghế HTTP không thay thế hai tab. Không lưu ID phòng hoặc ảnh.

## Kiểm tra và nguồn local

Node.js `v24.22.1`, Git `2.43.0`, HEAD `acc09ceeb896ff4fd2ebf9b1229ac809bff662a0`. Cả 13 file trong P đều untracked, nên HEAD không định danh bản thử. Nguồn: `AGENTS.md`, bốn `boomba/{app,client,core,server}/HANDOFF.md`, `boomba/app/{CONTRACT,README}.md`, entry và test liệt kê dưới đây. P trước = P sau = mốc ở dòng đầu, tính từ gốc repo:

```sh
find boomba/app boomba/client boomba/core boomba/server -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum
```

Đã kiểm tồn tại, đọc entry, nội dung test và assertion trước khi chạy `node --check boomba/$d/<entry>` và `node --test boomba/$d/test/*.test.mjs` theo từng `d` đủ điều kiện. Đối chiếu tên test cùng bộ đếm của runner, không suy từ exit code.

| d | Entry | Test trong `test/` | Kết quả |
| --- | --- | --- | --- |
| app | `start.mjs` | `start.test.mjs` | 7/7, HTTP thật với fixture |
| client | thiếu `main.mjs` | không có | không chạy, CQ-2 |
| core | `index.mjs` | `core.test.mjs` | 11/11, gồm 256 seed, di chuyển, nổ, nhặt đồ và kết trận |
| server | `index.mjs` | `rooms.test.mjs` | 5/5, HTTP thật với core giả |

Ba entry có mặt qua kiểm cú pháp. Test repo đã chạy **23/23**, fail/skip/cancelled/todo đều 0. Kiểm độc lập bổ sung bằng `node --input-type=module` qua stdin, `node:test` và `node:assert/strict`: **9 đạt, 3 lỗi trên 12**, không skip/cancelled/todo.

1. **Replay 4/4.** Từ `create(seed)`, cặp đầu lần lượt `0: bomb/idle`, `42: idle/bomb`, `4294967295: bomb/bomb`, `11: right/left`; tiếp tục `idle/idle`. So từng bước với nhánh `JSON.parse(JSON.stringify(...))` cho state và actions, kiểm JSON đầu ra, đóng băng sâu đầu vào và so bản sao trước/sau. State và bốn mảng trả về là đối tượng mới. Đúng `over` tại tick 17 (ghế thắng 1, 0, hòa, có tia cuối) hoặc 600 (hòa, không tia). Mỗi ca thử tiếp đủ 36 cặp hành động, toàn bộ state cuối bất biến.
2. **HTTP thật 3/6.** Bốn GET như CQ-1 (1 đạt, 3 lỗi); một test hai trận và một test giải phóng cổng đều đạt. Với app + server + core thật, POST JSON `/api/create` → `state` ghế 0 `waiting/null` → `join` ghế 1 → cả hai `play`. POST `input` seq 1 từng ghế: `bomb/left`, trận mới `right/bomb`. Poll `state` mỗi 50 ms, thấy bom đúng chủ và ghế kia di chuyển; hai ghế cùng khung `over` tick 17, lần lượt ghế 1 rồi 0 thắng. Input sau kết quả trả 409, khung giữ nguyên sau 230 ms. `leave` ghế 0 → ghế 1 thấy `closed/null`; lần hai dùng phòng mới. `close()` song song hai lần rồi gọi lại, mở lại đúng cổng và đóng thành công.
3. **CLI 2/2.** Chạy `node boomba/app/start.mjs` riêng cho SIGINT và SIGTERM. Mỗi lần xác nhận origin loopback, GET core 200 có hàm `step`, gửi tín hiệu, tiến trình tự thoát bình thường và `node:net` bind lại được cổng cũ rồi đóng.
4. **Git.** `git diff --check -- boomba/{app,client,core,server}` không báo lỗi nhưng không xét file mới. Dùng `git status --porcelain=v1 -uall` và `git ls-files --others --exclude-standard -z` cùng phạm vi; chạy `git diff --no-index --check -- /dev/null "$f"` từng file: 13 khác biệt so với file rỗng (mã 1), không có chẩn đoán whitespace. Node kiểm riêng 13/13 không rỗng, không space/tab cuối dòng, đúng một LF cuối file.

## Bước tiếp

Điều phối giao worker10 phiên mới bổ sung ba tài nguyên và test thực. Sau thay đổi, chốt P mới, kiểm lại bốn HANDOFF, chạy lại bốn bộ test, GET thật và QA browser độc lập theo README với hai tab. Rủi ro còn mở là hành vi giao diện, đồng bộ khi đổi tab và dọn tài nguyên client; chưa có cơ sở kết luận đạt cho các phần này.
