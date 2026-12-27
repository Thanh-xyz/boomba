READY

Sẵn sàng để review và QA độc lập, chưa nghiệm thu. Chỉ thử hai tab tin cậy trên localhost.

- `index.mjs`: `createRooms({create, step})` trả `handle`, `tick`, `close` tách hàm được. App chỉ bind loopback, chuyển nguyên request `/api/*` cho `handle`, gọi `tick()` mỗi 100 ms, ngừng lịch và đóng HTTP server khi gọi `close()`. Module không listen, tạo timer hoặc log.
- `test/rooms.test.mjs`: hai client fetch, Node HTTP trên 127.0.0.1 cổng 0, core giả chỉ ở test; đóng trong `finally`. Bao phủ waiting/join đồng thời, đầy phòng, cách ly, schema, body, seq, input, từng bước, snapshot, over, leave, hết hạn và shutdown.
- `test/lifecycle.test.mjs`: ba hồi quy vòng đời với `createRooms` thật, core fixture tối thiểu, loopback 127.0.0.1:cổng 0 và tick thủ công. Kiểm tuổi từng phòng tại ranh 599/600, gia hạn state cho waiting/over nhưng không closed, và bỏ input chờ sau leave trước khi phòng mới được tick.
- `HANDOFF.md`: quy ước và bằng chứng bàn giao.

## Quy ước thử nghiệm

POST `application/json` UTF-8 tối đa 1024 byte, đúng trường, URL không query. Ghế 0 tạo, ghế 1 vào. Mỗi ghế bắt đầu seq 1, sau đó số nguyên an toàn tăng nghiêm ngặt, được nhảy số. Chỉ nhận input khi play. Core đồng bộ, tin cậy, trả state tuần tự hóa JSON được. Giả định `step` và `tick` không ném lỗi. App hiện không bắt ngoại lệ trong callback timer gọi `tick()`.

Sau 600 tick không hoạt động (~60 giây), xóa trước khi step, truy vấn lại trả 404. Join, input hợp lệ hoặc đọc state phòng chưa đóng đặt lại bộ đếm chung. Một tab còn poll có thể giữ phòng vô hạn. Leave thay phòng bằng dấu closed, state null trong 600 tick, đọc không gia hạn. Close xóa toàn bộ và dừng vĩnh viễn.

Mã phòng tuần tự trong RAM; không xác thực ghế, không chống giả mạo, không giới hạn tổng phòng, không dùng ngoài localhost. Chưa kiểm core thật hoặc trình duyệt.

## Kiểm tra và nguồn

Node v24.22.1: `node --check boomba/server/test/lifecycle.test.mjs` đạt; `node --test boomba/server/test/*.test.mjs` 8/8 (5 test cũ, 3 lifecycle; fail/skip/cancelled/todo 0); `git diff --check -- boomba/server` không báo lỗi. File mới đã kiểm whitespace riêng.

QA vòng đời độc lập: READY cho review, chưa tự nghiệm thu. Nguồn hành vi là `index.mjs`, `app/CONTRACT.md`, `gates/r2/code-review.md`, `evidence-systems/proposal.md` và `docs/research/youtube-gameplay-r3.md`. Tư liệu lịch sử không được dùng để suy API hay phòng riêng. Ghi chú CR-2 trong `gates/r2/code-review.md` vẫn là lịch sử review tài liệu và không bị thay đổi bởi các ca test này. Muse không cần nghiên cứu Internet/YouTube cho blocker kỹ thuật này; nếu cần mở rộng tư liệu lịch sử, dùng các đầu việc ở `evidence-systems/proposal.md` mục “Muse cần tìm tiếp”.

Nguồn: hợp đồng task, `AGENTS.md`, `docs/research/youtube-gameplay-r3.md` dòng 19–23 (1v1, tìm trận, chưa xác nhận phòng riêng). Không suy giao thức từ video. Muse cần tra YouTube “Boom Bá Online Việt Nam 2018 phòng đấu”, ghi mốc hình người chơi thấy khi chờ, tự thoát và đối phương thoát. Tiếp theo: review độc lập và chạy hai tab với app/core thật trên loopback.
