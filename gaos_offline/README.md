# GAOS — thử nghiệm offline A

Chạy từ thư mục `boombaonline` bằng Python 3.10+ có `sqlite3`. Không cần cài gói, tài khoản, mạng hoặc repo Git riêng.

```sh
python3 -B -m unittest -v gaos_offline.test_pilot
python3 -B -m gaos_offline pilot
```

Lệnh thứ hai tạo run ID mới và in dashboard, số liệu cùng vị trí snapshot. Để đặt tên khi chạy, thêm ID mới sau `pilot`, ví dụ `pilot demo01`. Không dùng lại ID đã tồn tại. Hai lệnh sau đọc lại một run cục bộ (thay ID nếu chạy trên máy khác):

```sh
python3 -B -m gaos_offline status pilot-689e9f539ea6
python3 -B -m gaos_offline export pilot-689e9f539ea6
```

`status` đối soát SQLite. `export` tạo thư mục snapshot mới, không sửa snapshot cũ. Mỗi run có một `gaos_offline/.agent-state/<run>/board.sqlite`; nội dung artifact, lần giao, thư, ACK, gate và quyết định được ghi giao dịch. Trong `snapshot-<seq>-<suffix>/`, xem `staging/summary.json` trước, sau đó tra `messages.json`, `checks.json`, `events.json` theo `attempt_id`/`attempt`. `manifest.json` liệt kê SHA-256 các file đã xuất. `.agent-state/` được bỏ qua trong Git; tệp JSON là bản chiếu, không chỉnh tay để đổi trạng thái.

## Ranh giới của pilot

- [Fixture](fixtures/request.json) gồm đúng hai thẻ tự tạo. [Planner](contracts.py) chuyển yêu cầu có cấu trúc thành 4 task theo mẫu. Hai phép đọc thẻ chạy trong thread pool, đồng bộ bằng barrier. [Adapter](pilot.py) mô phỏng chat, reviewer và vòng sửa bằng quy tắc, không gọi AI. Không dùng cho input tùy ý.
- [Coordinator](board.py) sở hữu [SQLite](store.py). Thời hạn ACK là 30 giây, lease công việc 120 giây; hết hạn thì gọi `expire()` trong lượt điều phối, không có daemon. Sau tối đa hai lần thử lại hoặc hai vòng sửa, hệ thống dừng nhánh lỗi. Worker chỉ nhận dữ liệu; quyền theo vai trò trong mock không phải sandbox hệ điều hành.
- [Runner](runner.py) chỉ gọi [phép kiểm fixture](verify_fixture.py) qua Python isolated mode, timeout 5 giây. QA dùng thẻ gốc và kiểm tích hợp dùng thêm kết quả phụ thuộc. [Dashboard](report.py) báo `RECONCILE_REQUIRED` nếu số liệu hoặc biên nhận lệch. Không dùng snapshot lỗi để xuất kết quả.
- Khi ngắt giữa chừng, mở lại bằng `status`. Lưu run cũ để điều tra, dùng ID mới để chạy lại từ đầu. Test khôi phục mô phỏng nối lại các thao tác qua API Python; CLI chưa có tự nối phiên worker. Không tự xóa DB, tự mở STOP, gọi model hay tích hợp Git.

Xem [báo cáo nghiệm thu A](../docs/orchestration/offline-validation.md).
