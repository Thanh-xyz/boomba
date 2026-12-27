PENDING 9805e2666c1a126bd8f63c27e7d9b01d38cecadf98accaebf1a11f815c41838e

## worker8 · QA độc lập CRB-1

Chưa đủ bằng chứng đóng CRB-1; không phát hiện lỗi sản phẩm trong các quan sát đã đo. **FALLBACK DOM+HTTP**, kế thừa INFRA-BROWSER từ r1, không dò lại và không phải browser E2E. Chỉ ghi `boomba/gates/001c/code/qa.md`.

### Kiểm tra từ gốc repo

```sh
find boomba/app boomba/client boomba/core boomba/server -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum
node --version
node --test boomba/client/test/client.test.mjs boomba/app/test/loopback.test.mjs
```

- P đầu và cuối khớp dòng đầu. Phép băm đầu được gọi song song với runner, không chứng minh hoàn tất trước khi runner bắt đầu.
- Node v24.22.1, **15/15**: client 14/14 (gồm 3 CRB-1: join 200 trễ, từ chối/mất xác nhận, đổi lượt), loopback hai ghế 1/1. Fail, cancelled, skipped, todo đều 0. Fixture client kiểm danh sách request với transport giả; không thay cho phép đếm trên HTTP thật.

### Trace và giới hạn phép đo

`node --input-type=module` qua stdin, timeout 60 s/lần, chờ từng mốc tối đa 5 s. `start({port:0})` thật trên 127.0.0.1 → A POST create ghế 0 → B `mount` DOM tối thiểu, submit → `win.fetch` giữ chính Response join 200 bằng Promise → click `back` → thả Response. Chỉ client gửi leave. `finally` thả chốt, dọn timer và `await app.close()`.

- Lần 1 chỉ bắt tín hiệu bắt đầu leave rồi đọc A `closed/null`; số leave và ghế in ra là hằng số, không dùng làm bằng chứng.
- Lần 2 đếm được 1 leave, body có `seat:1`, HTTP 200 `{ok:true}`; trả dữ liệu ack đã đọc qua wrapper. Sau `setImmediate`, A đọc HTTP 200 `{status:'closed',state:null}`, B còn 0 interval. Không so trực tiếp trường `room` của leave với membership join.
- **Blocker:** cả hai lần in `bOldStatePolls:0` cố định, không đếm `/api/state` của B. Không còn interval không loại trừ poll tức thời. Rút kết luận PASS của probe. Đã chạy 2 lần thay vì 1, không chạy thêm. Khi lấy nguồn cũng đã đọc trọn hai báo cáo r1 thay vì giới hạn dòng và liệt kê đường dẫn rộng hơn yêu cầu.

### Nguồn và bước tiếp

Nguồn đối chiếu dưới `boomba/`: `gates/001b/r1/code-review.md:9-14`, `gates/001b/r1/code-qa.md:1-16`, `gates/001b/fix/client.md`, `client/main.mjs:98-163,207-269,306-316`, `client/test/client.test.mjs:42-89,309-386`, `app/CONTRACT.md:11-30`, `app/start.mjs:18-62`, `app/test/loopback.test.mjs:25-77` và kết quả chạy trên.

Orchestrator qua supervisor giao phiên QA mới cùng P: băm tuần tự trước/sau, một probe duy nhất ghi mọi path/body B trong bộ nhớ trước fetch, so đúng membership join và leave, chờ ack và thêm 300 ms, xác nhận chuỗi B chỉ gồm join → leave, A `closed/null`. Không log mã phòng. Không cần Muse nghiên cứu Internet/YouTube.
