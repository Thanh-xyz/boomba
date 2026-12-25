# Kết quả nghiệm thu A — GAOS offline

**25/12/2026 · O03–O10 · Đạt kịch bản offline.** Chủ dự án phê duyệt A bằng thông điệp “Phê duyệt A”. Phạm vi là thử lõi trên fixture độc lập. [Hướng dẫn chạy](../../gaos_offline/README.md) · [Lộ trình và cổng quyết định](implementation-roadmap.md).

## Bằng chứng

Python 3.10.12, SQLite 3.37.2. Chạy `python3 -B -m unittest -v gaos_offline.test_pilot`: **27/27 test pass**, 2,131 giây. Cùng phiên bản mã, chạy `python3 -B -m gaos_offline pilot`, mở lại `status pilot-689e9f539ea6` trong tiến trình khác. Trạng thái `DONE`, snapshot seq 135 không đổi. `PRAGMA integrity_check` trả `ok`, đối soát SHA-256 **13/13 file** khớp manifest và **37/37 thư** có ACK giao nhận. ACK giao nhận trong pilot do adapter xác nhận; không coi là bằng chứng người thật đã đọc.

Thư mục máy này: `gaos_offline/.agent-state/pilot-689e9f539ea6/snapshot-135-3cac6711/`. Dữ liệu local không được theo dõi trong Git. Kết quả mong đợi có thể tái tạo bằng fixture, ID và thời gian thay đổi theo lượt chạy.

| Chỉ số | Kết quả | Phạm vi |
|---|---|---|
| Hoàn thành | 4/4 (100%) | 4 ID ban đầu, 5 attempt; không có task bị chặn cuối lượt |
| Bác review | 1/5 (20%) | 1 lỗi cố ý, 4 PASS, không WARN |
| Sửa nghiệp vụ | 1/4 (25%) | Chỉ `PILOT-04` cần revision 2 |
| Context | 4.543 byte cho 5 brief | 684, 839, 839, 1.091, 1.090 byte. Telemetry model 0/5, token và giá `null` |
| Hoàn thành theo đồng hồ | 0,472653 giây | Nhận request đến biên nhận cuối; `project-state.json` có thời gian theo task/trạng thái. Không dùng làm benchmark AI. |
| Lỗi tích hợp | 0/4 | Ca ép lỗi tích hợp kiểm riêng, không trộn vào số liệu pilot |

### Chuỗi sự kiện

| Seq | Quan sát |
|---|---|
| 16–33 | `PILOT-01` xác nhận manifest thẻ A và B. |
| 36, 38, 41, 44 | Giao và nhận hai việc quan sát độc lập. Hai phép đọc chạy bằng hai luồng Python. |
| 46, 48 | A gửi `FINDING` về `S1`, B trả lời “Dẫn lại” liên kết message gốc. |
| 61, 74, 76 | Hai thẻ đều DONE trước khi giao tổng hợp. |
| 88–89 | Reviewer bác ngày đăng bị gán nhầm thành ngày chụp; bản `PILOT-04-a1` có digest đầu `e9a1bce9f60f`. |
| 92, 104, 109 | Giao lại, review PASS, qua QA và tích hợp; `PILOT-04-a2` có digest đầu `5a0c3fd162f7`. |

Đầu ra `staging/summary.json`: `{"citations":["A","B"],"date":"UNKNOWN","sources":["S1"]}`. Hai nơi dẫn, một nguồn độc lập, không có bằng chứng ngày chụp.

## Sáu quy trình đã kiểm

| Quy trình | Phép kiểm dương | Phép kiểm âm trong [suite](../../gaos_offline/test_pilot.py) |
|---|---|---|
| requirement-analysis | Lập brief và fingerprint hai input | Phase/decision sai, mục tiêu rỗng, ID card trùng, request bị thay |
| task-decomposition | DAG 01 → 02/03 → 04 | Trùng ID, vòng, thiếu deps, thiếu AC, trùng đích, vượt quyền |
| agent-dispatch | Giao tối đa hai slot, khóa hợp đồng | ACK sai, hết hạn, stale, STOP, quota, retry, hủy dependency |
| agent-handoff | Khôi phục thông điệp và artifact sau mở lại DB | Sai người, thiếu evidence, digest lệch, gửi trùng, ngắt trước/sau commit |
| evidence-validation | Đối chiếu ngày và nguồn, QA độc lập qua subprocess | Lỗi ngày cố ý, reviewer trùng tác giả, WARN, skip QA, lỗi bản ghép và timeout |
| project-reporting | Snapshot, trace theo attempt, manifest và số liệu tái đọc được | Xóa một thư trên DB fixture riêng → `RECONCILE_REQUIRED`, chặn export |

## Bàn giao

Lõi dùng một coordinator trong quy trình cục bộ; thử ngắt bằng ngoại lệ và mở lại SQLite, không giả lập sự cố mất điện hay sandbox trên máy thật. Planner và reviewer dùng quy tắc fixture riêng; kiểm QA chạy bằng process tách biệt. Chưa đo hiệu năng, quyền host, độ tin cậy provider hoặc chi phí model thực tế. Các trường hợp sai scope, model không có, lỗi 503 và quota đều là mô phỏng.

**Dừng sau O10.** B tiếp theo cần phê duyệt riêng cho O11–O12 cùng hạn mức. [Kiểm tra Git chỉ đọc sau khi kết thúc pilot](implementation-roadmap.md) xác nhận repo đích chưa có base commit. O13 chờ quyết định Git; O14 chờ R. Không nối tự động sang nghiên cứu hoặc triển khai game.
