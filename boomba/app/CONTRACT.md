# Hợp đồng kỹ thuật 001

Phạm vi: thử nghiệm local trên máy tin cậy. Đây là giao diện giữa các module của nguyên mẫu, không phải mô tả luật hoặc giao thức của sản phẩm lịch sử.

## Core — `../core/index.mjs`

- `create(seed=1)` tạo trạng thái ban đầu. `step(state, actions)` trả trạng thái kế tiếp. Cả hai hàm thuần: cùng đầu vào cho cùng kết quả, không thay đổi đối số và không phụ thuộc đồng hồ hệ thống.
- Cả hai trả state biểu diễn được bằng JSON, gồm `{tick,limit,grid,players,bombs,blasts,phase,winner}`. `phase` là `play` hoặc `over`.
- `actions` là cặp `[action0, action1]` theo thứ tự ghế `0`, `1`. Mỗi phần tử là một trong `idle`, `up`, `down`, `left`, `right`, `bomb`. `idle` biểu thị không thao tác.

## Phòng — `../server/index.mjs`

`createRooms({create,step})` trả `{handle,tick,close}`. App chuyển nguyên request/response cho `await handle(req,res)` với mọi đường dẫn bắt đầu bằng `/api/`. Module phòng đọc body, kiểm tra dữ liệu, ghi và kết thúc phản hồi. App gọi `tick()` mỗi 100 ms và gọi `close()` một lần khi dừng. Nhịp này là cấu hình kỹ thuật của 001.

Tất cả yêu cầu dưới đây dùng **POST** với `Content-Type: application/json`. Thành công: HTTP 2xx, JSON theo bảng. Lỗi: HTTP non-2xx, JSON `{error}`.

| Đường dẫn | Body JSON (dạng trường) | Phản hồi thành công |
| --- | --- | --- |
| `/api/create` | `{}` | `{room,seat}` |
| `/api/join` | `{room}` | `{room,seat}` |
| `/api/input` | `{room,seat,seq,action}` | `{ok:true}` |
| `/api/leave` | `{room,seat}` | `{ok:true}` |
| `/api/state` | `{room,seat}` | `{status,state}` |

- `room` là chuỗi, `seat` là số `0` hoặc `1`. `seq` là số nguyên tăng dần từ `1` cho lệnh của từng ghế trong phòng. `action` thuộc tập hành động của core.
- `status` là `waiting`, `play`, `over` hoặc `closed`. Khi `waiting` hoặc `closed`, `state` là `null`. Khi `play` hoặc `over`, `state` là trạng thái core có `phase` tương ứng. Không dùng `waiting` hoặc `closed` làm `phase`.

## App — `start.mjs`

Import ESM không mở cổng. `await start({port=0} = {})` nạp động hai module trên, chỉ lắng nghe tại `127.0.0.1`, trả `{url,close}`. `url` là origin HTTP, không có dấu `/` cuối. `await close()` dừng timer, đóng HTTP và phòng; có thể gọi lặp. CLI dùng cổng `0`, in origin, dừng khi nhận `SIGINT` hoặc `SIGTERM`.

Ngoài `/api/*`, chỉ cho phép **GET** theo bảng (UTF-8). Các đường dẫn hoặc phương thức tĩnh khác trả 404. Đường dẫn file được cố định trong app, không lấy từ dữ liệu người gọi.

| URL path | File so với app | MIME |
| --- | --- | --- |
| `/` | `../client/index.html` | `text/html` |
| `/client/style.css` | `../client/style.css` | `text/css` |
| `/client/main.mjs` | `../client/main.mjs` | `text/javascript` |
| `/core/index.mjs` | `../core/index.mjs` | `text/javascript` |

Chỉ test truyền thêm `core`, `server` (module giả) và `readAsset(url)` (đọc giả tại URL file đã ánh xạ). CLI và HTTP không nhận cấu hình fixture.

# Bổ sung 003 — phòng chọn ghế và tài nguyên trình duyệt

Giữ giao diện 001 ở trên trừ các bổ sung dưới đây. App vẫn chuyển nguyên `/api/*` cho `rooms.handle`, không đọc body hay chọn loại phòng. Server phòng xử lý JSON, trạng thái và lỗi. Không có token; số ghế không xác thực người chơi. Chỉ chạy trên loopback tin cậy.

## Phòng

Giữ cả năm POST 001. Phòng nhanh dùng `create {}` và `join {room}` như cũ, không chọn ghế hay chờ ready. Phòng chọn ghế dùng ba POST `application/json` mới:

| Đường dẫn | Body JSON | HTTP 200 |
| --- | --- | --- |
| `/api/lobby/create` | `{seat}` | `{room,seat}` |
| `/api/lobby/join` | `{room,seat}` | `{room,seat}` |
| `/api/ready` | `{room,seat,ready}` | `{ok:true}` |

- `seat` là số `0` hoặc `1`, đúng ghế đã chọn. Không trộn hai loại phòng. Khi `waiting`, `ready` là giá trị boolean cần đặt: `false` để hủy, gửi trùng không đảo trạng thái.
- Chỉ với phòng chọn ghế đang chờ, `/api/state {room,seat}` trả `{status:'waiting',state:null,lobby:{occupied:[bool,bool],ready:[bool,bool]}}`. Mảng theo thứ tự ghế 0, 1; ghế trống không ready. Khi cả hai ghế có người và cùng ready, server gọi `create(1)` đúng một lần, vào `play` ở tick 0. Nhịp 100 ms/tick không bảo đảm mỗi tab thấy từng tick.
- `play`, `over`, `closed` và `input` như 001, `seq` từ 1 riêng mỗi ghế. `leave` đóng cả phòng. Không tự gửi `leave` khi nhận `over` làm tab chậm mất kết quả. Lượt phòng mới qua menu, không tự join/rematch.
- Lỗi `{error}`: 400 sai schema, 404 phòng lạ, 409 sai loại phòng, ghế bận/trống không phù hợp hoặc sai pha. Không ghi mã phòng vào log, kể cả khi lỗi.

## Tài nguyên và UI

GET tĩnh chỉ có **11** ánh xạ: bốn dòng 001 cộng bảy dòng dưới đây. Cả bảy dùng `text/javascript; charset=utf-8`. Không mở thư mục, không phục vụ `transition.mjs`, `project.mjs` hay phụ thuộc `node:` cho trình duyệt. Phương thức tĩnh khác (kể cả HEAD) và đường dẫn tĩnh ngoài danh sách trả 404.

| URL path | File so với app |
| --- | --- |
| `/client/sync.mjs` | `../client/sync.mjs` |
| `/client/hud.mjs` | `../client/hud.mjs` |
| `/client/practice.mjs` | `../client/practice.mjs` |
| `/next-001c/client/result.mjs` | `../next-001c/client/result.mjs` |
| `/next-001c/core/replay.mjs` | `../next-001c/core/replay.mjs` |
| `/next-002/intent/intent.mjs` | `../next-002/intent/intent.mjs` |
| `/next-002/drill/drill.mjs` | `../next-002/drill/drill.mjs` |

`/client/main.mjs` tự mount một lần; bài luyện né nằm trong `#practice`. Nhập theo D01: một lần nhấn mới cho một bước khi vùng chơi có focus và tab hiện. K03 **tắt** ở runtime: khi kết thúc, báo chưa xác định kết quả, không suy từ `winner`. Ca thử riêng bật/tắt không phải phê duyệt K03. Không nhận fixture từ HTTP hoặc CLI.
