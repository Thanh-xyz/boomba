# GAOS B — thử giao việc qua OpenCode

Chạy từ `boombaonline/` bằng Python 3.10+. Cần CLI OpenCode V2 cho `check`, `verify` và các lệnh gọi model. Hai profile nằm trong `.opencode/agents/`. SQLite và snapshot đặt trong `.agent-state/<run>/` tại root riêng, tách khỏi [pilot offline](../gaos_offline/README.md).

## Đọc và kiểm chứng

```sh
python3 -B -m unittest gaos_offline.test_pilot gaos_live.test_live
python3 -B -m gaos_live check
python3 -B -m gaos_live status live-d51e3638701a
python3 -B -m gaos_live verify live-d51e3638701a
```

- Bộ test dùng host giả, không tạo phiên. `check` kiểm hai profile, quy tắc từ chối công cụ và sự hiện diện của cả sáu model trong catalog.
- `status` chỉ dùng DB trên máy này. `verify` đọc thêm `opencode session export` để khớp profile, provider/model, mã ACK và nội dung hai chiều với digest đã ghi. Không lưu transcript thô. Bản sao Git không chứa các session và DB này.
- `python3 -B -m gaos_live export <run>` tạo bản chiếu mới của run đã `DONE` sau đối soát. Kiểm `staging/summary.json`, `checks.json`, `events.json` (lọc `HOST_RECEIPT`), `messages.json` và `manifest.json`. Cùng digest ở hai revision vẫn cần biên nhận theo attempt riêng.

## Lệnh sử dụng quota

`python3 -B -m gaos_live pilot` tạo run mới, chỉ nhận đúng [hai thẻ mẫu](../gaos_offline/fixtures/request.json) đã ghim SHA-256. Mỗi lượt gọi là một phiên mới; tối đa 2 phiên đồng thời, 16 lượt gọi cho một run. Sau 600 giây adapter không phát lệnh mới trong lượt điều phối; mỗi `opencode run` có timeout 75 giây và `session export` 20 giây. Không tự chuyển provider. Timeout phía CLI không chứng minh phiên từ xa đã dừng. Không dùng lệnh này để nối phiên lỗi.

`python3 -B -m gaos_live recover-summary <run>` là lệnh phục hồi thủ công chuyên biệt cho phiên bản pilot cũ dừng tự động ngay sau lần bác thứ hai của writer. Nó kiểm lại 11 transcript, trạng thái 3/4, quyết định, fixture, chuỗi sự kiện và xác nhận mọi attempt đã trả kết quả trước khi cấp revision 3. Bộ đếm lượt giữ nguyên, đồng hồ giới hạn lượt điều phối bắt đầu lại. Không áp dụng cho STOP thủ công hoặc run đã xong. Các lỗi khác cần xem `status` và biên nhận trước khi quyết định xử lý.

## Luồng dữ liệu

`worker9` nhận manifest và viết tổng hợp. `worker7`/`worker8` đối chiếu riêng A/B; `worker8` nhận thêm phát hiện của A qua coordinator. `worker10` kiểm từng handoff. `worker11` và `worker12` kiểm độc lập bản tổng hợp cuối trước khi coordinator chốt QA và tích hợp cục bộ. Mọi task đều phải qua hai phép kiểm Python cố định. Chỉ coordinator có DB và ghi staging. Worker nhận JSON, không có công cụ hay quyền ghi file.

ACK đề xuất và nội dung nằm trong cùng phản hồi; độ trễ model chủ yếu tính vào trạng thái `ASSIGNED`/`IMPLEMENTED`. ACK vận chuyển chỉ đánh dấu cho thư đã chuyển và có phản hồi phù hợp. Các thông báo không có phiên nhận vẫn nằm trong inbox. Bảng giá không có thì chi phí `null`. Dữ liệu thẻ do dự án tự tạo, không phải bằng chứng lịch sử.
