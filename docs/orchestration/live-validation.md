# Nghiệm thu B và Git Setup — 25/12/2026

**O11–O13 đã kiểm trên fixture, có can thiệp phục hồi.** Run `live-d51e3638701a` hoàn thành 4/4 task với sáu provider `worker7`–`worker12` dùng `gpt-6.3-astra`. Mẫu chỉ có hai thẻ tự tạo. Đây là kết quả một lượt có giám sát, chưa chứng minh hệ thống hoạt động tự động với tư liệu dự án.

Đầu ra `staging/summary.json`: `{"citations":["A","B"],"date":"UNKNOWN","sources":["S1"]}`. Hai thẻ cùng dẫn một nguồn; không có ngày chụp. SHA-256 `5a0c3fd162f70c0896f3b15cde0e1fca2790a2cfff009b265f961172de9bb829`.

## Bằng chứng O11–O12

- OpenCode 2.4.6 nhận `gaos-proposer` và `gaos-checker` với quy tắc từ chối mọi công cụ. Một phiên smoke test xác nhận đúng model và mã ACK; trong một phiên kiểm quyền riêng, reviewer báo không có công cụ sửa và file thử giữ nguyên nội dung lẫn mtime. Không ghi nhận thao tác tool trong phản hồi được chấp nhận.
- SQLite: `.agent-state/live-d51e3638701a/board.sqlite`, `integrity_check=ok`. Bản đối soát cuối: `.agent-state/live-d51e3638701a/snapshot-179-b4a3dc2a/`. Đã kiểm 13/13 SHA-256, mở lại DB và so khớp `project-state.json`. `events.json` giữ biên nhận theo attempt và thời điểm. DB, snapshot và transcript host chỉ có tại máy chạy.
- Đã khớp 15 phản hồi với `opencode session export` theo phiên, model, profile, digest prompt, mã ACK và digest phản hồi. Thêm một phiên HTTP 404, đã kiểm lỗi riêng, không có verdict. Không đổi model.
- `python3 -B -m unittest gaos_live.test_live gaos_offline.test_pilot`: **34/34 đạt**, trong đó 7 test adapter dùng host giả. Các test này không tính vào số phiên live.

| Chỉ số của `live-d51e3638701a` | Kết quả |
|---|---|
| Hoàn thành | 4/4 task; 6 attempt, không còn task bị chặn |
| Bác review | 2/6 (33,3%); 1 lần đúng, 1 lần bác nhầm; 0 WARN |
| Sửa nghiệp vụ | 1/4 (25%); 3 revision của `LIVE-04` |
| Context | Có usage 15/16 lượt (93,75%): input 13.748, output 1.745, reasoning 302 theo trường riêng, cache read/write 0. Không có đơn giá, chi phí `null`. |
| Thời gian | 535,145 giây từ nhận yêu cầu đến DONE, gồm 248,435 giây giữa các mốc STOP và mở lại. 15 lượt thành công mất 7,458–48,560 giây/lượt, gồm CLI và đọc metadata. |
| Lỗi tích hợp | 0/4 phép kiểm bản ghép cục bộ. Riêng bản cuối có thêm QA và Integration bằng hai phiên thật. |

**Phạm vi đếm:** 16/16 lượt cho run hoàn tất, gồm một lỗi. Ngoài run này có 7 lượt của run đầu và 2 lượt kiểm host/quyền. Tổng B: **25 lượt gọi qua CLI**, không đồng nghĩa với số request nội bộ của provider. Chưa có căn cứ tính phí tiền.

## Vì sao phải phục hồi

Run đầu `live-4c41c1bc7003` dừng ở 2/4, seq 84. Thẻ A có đủ `published`, `date=UNKNOWN`. Reviewer áp tiêu chí tổng hợp vào quan sát; adapter nhận nhầm việc sửa quan sát làm tổng hợp, đọc nhầm manifest và phát sinh `KeyError`. Giữ nguyên DB lỗi. Đã tách tiêu chí, kiểm schema, loại task và revision, thêm test cho việc giao lại đúng người. Không cộng các task của run này vào tỷ lệ hoàn thành run sau.

| Seq của run sau | Diễn biến |
|---|---|
| 18–35 | Worker9 nhận manifest; worker10 kiểm độc lập. |
| 42–81 | Worker7 và worker8 xem A/B, thời gian phiên host chồng nhau 8,858 giây. B nhận `finding-A` và phản hồi cùng nguồn ở seq 51–53. Hai thẻ qua review, QA, tích hợp trước khi mở tổng hợp. |
| 85–98 | Worker9 chuyển nguyên bản thử cố ý gán ngày đăng `2018-05-03` thành ngày chụp. Worker10 bác đúng tiêu chí ngày. Đây là lỗi được cài vào mẫu. |
| 103–121 | Bản 2 đúng nhưng reviewer hiểu hai thẻ phải có hai nguồn độc lập. Dừng, xác minh 11 transcript, làm rõ chỉ loại trùng trong danh sách nguồn đầu ra, giữ cả hai trích dẫn. Mở revision 3 bằng lệnh phục hồi có kiểm tra. |
| 125–136 | Bản 3 có cùng digest với bản 2. Reviewer gặp lỗi upstream HTTP 404. Sau khi xác minh phiên đã kết thúc lỗi, coordinator phục hồi thủ công cùng handoff, cùng model và tính cả lượt lỗi vào hạn mức. Đây là thao tác riêng cho run này, không phải retry tự động trong CLI. |
| 137–149 | Worker10 kiểm lại bản 3, worker11 QA và worker12 Integration đều PASS. Phép kiểm Python cũng đạt. `LIVE-04-a3` mới được chốt DONE. |
| 150–179 | Bước dọn hàng đợi đã ghi 29 ACK dù không có phản hồi. Đã bỏ bước đó, thêm kiểm tra và sự kiện `DELIVERY_CORRECTION` ở seq 179. Giữ lại lịch sử, khôi phục chính xác trạng thái thư ở seq 149. Không dùng snapshot 178 để báo tỷ lệ nhận thư. |

**Giao nhận:** 15/44 thư có phản hồi đối chiếu được: 6 giao việc, 6 bàn giao sang reviewer, 2 phản hồi yêu cầu sửa và 1 phát hiện gửi sang B. Còn 29 thư chưa xác nhận: 12 thông báo cho coordinator, 6 ACK bàn giao ngược, 6 `REVIEW_REQUEST` phát sinh khi ghi nhận review, 4 phản hồi PASS và 1 trả lời từ B. Không suy ra các bên đã đọc. Verdict có biên nhận độc lập gắn digest và attempt. Trước khi mở rộng, nên tách thông báo chỉ để lưu vết khỏi hàng đợi cần người nhận và chuẩn hóa phục hồi lỗi provider.

## Git và bàn giao

[Chi tiết kiểm worktree O13](implementation-roadmap.md): root riêng, `main`, `origin` trỏ `https://github.com/Thanh-xyz/boomba.git`, commit nền local `92be3e1`. Hai worktree sạch, phát hiện đúng xung đột trên bản sao fixture. Phần B nằm ở working tree sau commit nền. Chưa merge hoặc push.

[Lệnh đọc, xác minh và giới hạn phục hồi](../../gaos_live/README.md). O14 chờ phê duyệt R cho nghiên cứu `READ/PROPOSE`. Việc công bố lên GitHub là quyết định riêng.
