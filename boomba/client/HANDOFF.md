READY

## Client 001b · worker10 · sẵn sàng để duyệt, không phải nghiệm thu

- **CRB-1**: sửa `main.mjs`, thêm ba hồi quy trong `test/client.test.mjs`, cập nhật bàn giao này. Khi rời trong lúc chờ join, vẫn đọc phản hồi để gửi đúng một leave cho ghế hợp lệ được cấp. Không khởi động poll cũ; join bị từ chối không gửi leave. Menu báo đang xác nhận, cảnh báo nếu không xác nhận được; kết quả cũ không ghi đè lượt sau. Không đổi giao thức hoặc luật.
- Node v24.22.1: `node --test --test-name-pattern='CRB-1' boomba/client/test/*.test.mjs` trước sửa mã: 3/3 thất bại, gồm join 200 trễ không có leave. Sau sửa: `node --check boomba/client/main.mjs` → 0; `node --test boomba/client/test/*.test.mjs` → 14/14 đạt, 0 fail/cancelled/skipped/todo. Trạng thái chủ phòng trong hồi quy là **fixture fetch**, không phải phép thử HTTP hay browser thật.
- Nguồn phiên sửa: `AGENTS.md`, `boomba/gates/001b/r1/{code-review,code-qa}.md`, `boomba/app/CONTRACT.md`, mã và test client. QA r1 không có CQB client; INFRA-BROWSER là hạn chế môi trường.

## Kết quả trước sửa CRB-1 (001)

- **CR-1**: tạo thật `boomba/client/{index.html,style.css,main.mjs,test/client.test.mjs}`, cập nhật `boomba/client/HANDOFF.md`. Menu tiếng Việt, sân Canvas 2D tự vẽ, hai bộ phím, thời gian và kết quả. Không media, thư viện, mạng ngoài, ghi log hoặc lưu bền mã phòng.
- **CQ-1**: bốn GET thật trên loopback trả 200, đúng MIME UTF-8 và khớp byte. Chưa kiểm trình duyệt.
- **CQ-2**: module qua kiểm cú pháp, 11/11 test Node đạt. DOM, Canvas, fetch và đồng hồ **giả**; có dùng core thật cho local. Kiểm phím/blur, lớp vẽ, thắng cả hai ghế và hòa, giữ khung, tạo/join, seq, lỗi, chuyển lượt, cleanup và phản hồi trễ.

### Kiểm tra trước sửa CRB-1 từ gốc repo

- `node --version` → v24.22.1; `node --check boomba/client/main.mjs` → 0.
- `node --test boomba/client/test/client.test.mjs` → 11 pass, 0 fail/cancelled/skipped/todo.
- `node --input-type=module` qua stdin: import `start` từ `./boomba/app/start.mjs`, `await start({port:0})` không fixture; `fetch` lần lượt `/`, `/client/style.css`, `/client/main.mjs`, `/core/index.mjs`; assert 200, `text/html`, `text/css`, `text/javascript` (cả hai module) với `; charset=utf-8`, so `arrayBuffer()` với `readFile` từng file; `await app.close()` trong `finally`. 4/4 khớp.
- `git diff --check -- boomba/client` → 0. Kiểm riêng cả file untracked bằng `node --input-type=module` qua stdin: `lstatSync` + `readFileSync` + `assert` trên năm đường dẫn trên: file thường, không rỗng, không CR/NUL hoặc space/tab cuối dòng, đúng một LF cuối.

## Chơi và kiểm browser thật (chờ QA độc lập)

1. `node boomba/app/start.mjs`, mở `/` ở origin 127.0.0.1 vừa in. Chọn **Chơi chung bàn phím**. Ghế 0 tròn: WASD + Space; ghế 1 vuông: mũi tên + Enter. Giữ hướng để đi, chạm nút bom một lần rồi rời vùng nổ. Kiểm nhả phím, mất focus, tường, gạch sọc, đồ hình thoi, số ngòi, tia, đồng hồ và nhịp.
2. Chỉ ghế 1 đặt bom rồi đứng yên → ghế 0 thắng; đảo vai, thử cả hai cùng đặt, để hết giờ. Kiểm khung cuối giữ nguyên, không còn lệnh; **Chơi lại** về nhịp 0, **Về menu** dừng trận.
3. Hai tab cùng origin: A **Tạo phòng**, chờ; B nhập mã hiển thị trên A, **Vào phòng**. Kiểm ghế 0/1, đổi focus, mỗi tab chỉ nhận bộ phím tương ứng. So sân, đồng hồ, kết quả cùng nhịp. Sau kết quả, một tab tạo phòng mới bằng **Chơi lại**, tab kia về menu nhập mã mới.
4. Thử mã sai, rời khi chờ và giữa trận (đối phương thấy đóng), ngắt kết nối, trì hoãn phản hồi rồi chuyển lượt. Kiểm không chồng poll, không tiếp tục timer/input cũ và không đổi giao diện bởi phản hồi trễ. Không lưu mã vào báo cáo.
5. CRB-1: giữ phản hồi join 200 của B, bấm **Rời phòng**, thả phản hồi. Kiểm A thấy `closed/null`, không có poll B cũ. Thử lại với join 409 (không leave), mất xác nhận leave (cảnh báo tại menu) và B đã bắt đầu lượt khác (lượt mới vẫn chạy).

## Quy ước và giới hạn

- Local import động `/core/index.mjs`, `create(1)`, `step` mỗi 100 ms. Giữ hướng mới nhất; nhớ lần chạm ngắn, ưu tiên bom trong một nhịp; blur xóa phím, không tạm dừng trận. Đồng hồ tính từ tick/limit, không phải đồng hồ tường.
- Hai tab chỉ POST JSON cùng origin. Poll 100 ms, bỏ nhịp khi yêu cầu trước chưa xong. Không tự step; chỉ gửi lệnh khác idle tối đa một lần mỗi tick quan sát, seq riêng từ 1 (server tự reset idle). Nếu input gặp 409 do trận vừa kết thúc/đóng, đọc lại state. Khi over dừng poll, không gửi leave phá khung cuối của tab chậm; server tự thu phòng sau 600 nhịp không hoạt động. Khi rời phòng đang chờ/chơi, gửi leave nếu đã nhận ghế.
- Chỉ dùng trên máy tin cậy. Tab nền có thể trễ hoặc bỏ tia một nhịp. Join treo có thể chờ xác nhận lâu; vẫn có thể bắt đầu lượt khác. Mất mạng, đóng tab trước khi dọn ghế hoặc hủy create trước khi nhận ghế không bảo đảm server nhận leave. Một tab vẫn poll có thể giữ phòng lâu. Chưa đo độ trễ, độ dễ chơi hay kiểm giao diện thật.

## Nguồn và bước tiếp

- Local: `AGENTS.md`, `boomba/gates/r2/{code-review,code-qa}.md`, bàn giao client trước sửa, `boomba/app/{CONTRACT.md,start.mjs}`, `boomba/{core,server}/index.mjs`. Tham khảo `boomba/evidence-{play,systems}/proposal.md`, `docs/research/gameplay-events-r4.md` tại gốc repo, `boomba/gates/r1/cycle-002-proposal.md` chỉ về điều khiển. Không dùng fixture F, không suy luật hay giao diện lịch sử từ tư liệu.
- Orchestrator chốt snapshot mới, giao review và QA độc lập phiên mới chạy lại gate và hai luồng browser. Muse hỗ trợ đường chạy browser được phép trên loopback (INFRA-BROWSER ở r2). Không cần Internet/YouTube cho ba ID kỹ thuật. Nếu nghiên cứu lịch sử riêng, còn thiếu đoạn Việt Nam 2018 liền hình từ chờ tới vào trận và dấu bấm đặt/rời ô bom; Muse ghi URL, mốc phát, dấu phiên bản và chỗ cắt, không lấy media.
