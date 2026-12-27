PASS 9805e2666c1a126bd8f63c27e7d9b01d38cecadf98accaebf1a11f815c41838e

# worker7 · review độc lập CRB-1

## Kết quả

Đóng CRB-1. Code giữ join đang chờ sau khi rời, chỉ gửi một leave với membership nhận được từ join thành công, và không khởi động poll của lượt cũ. Join bị từ chối 409 không gửi leave đoán ghế. Lỗi xác nhận leave hiển thị cảnh báo; revision cùng điều kiện UI ngăn kết quả dọn phòng cũ ghi đè lượt mới.

## Chứng cứ và kiểm tra

- `boomba/client/main.mjs:104-105,129-161`: thông báo chờ/cảnh báo, xác thực ACK, dọn membership đang join và bảo vệ menu theo revision.
- `boomba/client/main.mjs:207-221,267-269`: join giữ kết quả độc lập với abort, lượt cũ thoát trước khi gán member hoặc lập poll.
- `boomba/client/test/client.test.mjs:309-386`: ba test CRB-1 bao phủ join 200 trễ và leave đúng một lần, join bị từ chối/lỗi và ACK lỗi, cùng lượt mới trong lúc join cũ chờ.
- `boomba/server/index.mjs:68-77,85-94` và `boomba/app/CONTRACT.md:15-23`: join cấp ghế trước phản hồi; leave nhận `{room,seat}` và trả `{ok:true}`. Đối chiếu này xác nhận yêu cầu dọn đúng membership.
- `node --version && node --check boomba/client/main.mjs` → Node v24.22.1, exit 0.
- `node --test --test-name-pattern=CRB-1 boomba/client/test/client.test.mjs` → 3 đạt, 0 lỗi/bỏ qua.
- P trước review = P sau ghi biên bản = `9805e2666c1a126bd8f63c27e7d9b01d38cecadf98accaebf1a11f815c41838e`.

## Giới hạn và bước tiếp

Không chạy lại HTTP loopback của QA theo chỉ dẫn. Test review là test client với fetch/timer giả; xác nhận API thật thuộc bằng chứng QA đã có, không được đọc trong phiên này. Rủi ro còn lại: mất mạng hoặc đóng tab có thể khiến leave không được xác nhận; client có cảnh báo nhưng không bảo đảm chuyển phát. Không có lỗi CRB-1 còn mở. Orchestrator có thể ghi nhận PASS và tiếp tục gate theo quy trình.
