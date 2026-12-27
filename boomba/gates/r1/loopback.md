CLEAN

Worker10 — chạy thử loopback trước tích hợp R1. Ba HANDOFF đều READY; không có lỗi LB trong luồng đã thử. Không duyệt Git, không nghiệm thu client hoặc QA trình duyệt. Chỉ ghi `boomba/gates/r1/loopback.md`.

## Lệnh và kết quả từ gốc repo

- `node --version` → `v24.22.1`. `node --input-type=module` qua stdin, `node:assert/strict`, `fetch`, không fixture, không lưu ID phòng. Lần cuối exit 0; tiến trình tự kết thúc.
- Lần đầu exit 1 **sau** khi các bước API đạt và `close()` đã hoàn tất: phép thử chỉ nhận `ECONNREFUSED`, nhưng `fetch` dùng lại socket đã đóng, báo `UND_ERR_SOCKET`. Contract không quy định mã lỗi transport. Chạy lại toàn bộ, kiểm tra thêm bằng cách bind lại đúng cổng thành công rồi đóng; không sửa module.
- `git diff --check -- boomba/{app,core,server}` → exit 0, không có chẩn đoán. Lệnh không kiểm file untracked.

## Tái hiện và đối chiếu (lần cuối)

Trong stdin, `import {start} from './boomba/app/start.mjs'`, `import {create,step} from './boomba/core/index.mjs'`, `const {url,close}=await start({port:0})`. Dùng `try … finally` cho từng server. A/B là nhãn tạm. POST `/api/*` với `Content-Type: application/json`; kiểm mã HTTP, MIME JSON và đúng trường trả về. Đọc hai ghế bằng `Promise.all`, nếu lệch tick hoặc chưa thấy bước mới thì thử lại sau 15 ms, tối đa 3 s. So sâu toàn bộ hai phản hồi cùng tick và đối chiếu state với `create(1)` + `step` theo các cặp lệnh di chuyển, bù `idle` tới tick quan sát. Số tick tuyệt đối có thể thay đổi.

| Bước | Kỳ vọng | Thực tế |
| --- | --- | --- |
| Origin và GET `/core/index.mjs` | HTTP loopback, JS UTF-8 | `127.0.0.1` cổng động, 200 `text/javascript; charset=utf-8`, có export `create`, `step` |
| `create {}` hai lần, `state {room,seat}`; `join {room}` A, thử join A lần nữa rồi join B | Hai phòng khác nhau, ghế 0 chờ, ghế 1 vào thì chơi; phòng đầy trả lỗi | 200 `waiting/null` cả hai; A `play`, B vẫn chờ; join thừa 409 `{error}`; sau join mỗi phòng `play` tick 0 |
| A `input {room,seat,seq,action}` cho ghế 0/1: `right/left` với seq 1, đợi bước mới, lặp seq 1 ghế 0 với `bomb`, rồi `right/left` seq 2 | Lệnh tăng riêng từng ghế được nhận, lặp bị từ chối; hai ghế thấy cùng state, không tác động B | 200 `{ok:true}` cho 4 lệnh hợp lệ, 409 `{error}` khi lặp; snapshot A khớp tick 1 và 2, x cuối `[3,9]`; B tick 2 khớp toàn `idle` |
| `leave {room,seat}` ghế 1 A; B seq 1 `down/up`; đọc lại A rồi ghế 1 B leave | Hai ghế phòng rời thấy `closed/null`; phòng còn lại vẫn chơi độc lập | Hai leave 200 `{ok:true}`, cả hai ghế mỗi phòng `closed/null` sau leave; B khớp tick 3, y `[2,6]`, A vẫn đóng |
| `finally` gọi `await close()` hai lần; GET lại rồi `start({port:Number(new URL(url).port)})` | Đóng lặp được, HTTP dừng, cổng dùng lại được | Hai lần resolve, GET lỗi `UND_ERR_SOCKET`, bind lại cùng origin thành công, `finally` đã `await rebound.close()` |

## Nguồn local và bước tới

- `AGENTS.md:3-6`; `boomba/{app,core,server}/HANDOFF.md:1` (READY); `boomba/app/CONTRACT.md:7-9,13-26,30-39` (hợp đồng 001).
- `boomba/app/start.mjs:9,18-36,44-62` (worker12); `boomba/server/index.mjs:60-114` (worker11); `boomba/core/index.mjs:24-31,42-66,107-128` (worker9).
- Rủi ro còn lại: chỉ thử loopback tin cậy, chưa đo độ ổn định nhịp 100 ms, chưa thử hết hạn, `over`, CLI hay đồng bộ hiển thị. Sau tích hợp, orchestrator giao QA độc lập chạy hai tab, đối chiếu trạng thái và thử dừng CLI. Muse: không cần nguồn Internet/YouTube cho phép thử giao thức local này.
