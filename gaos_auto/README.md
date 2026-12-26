# GAOS Auto — nhận tư liệu và điều phối liên tục

Từ gốc `boombaonline/`, đưa **một tệp đã ghi xong** vào một trong hai thư mục. Hệ thống quét khi rảnh, cách khoảng 3 giây, đợi hai lượt ổn định rồi xử lý. Khi hết việc, không gọi model. Có thể đóng cửa sổ chat.

| Nơi nhận | Xử lý | Trạng thái cuối |
|---|---|---|
| `gaos_inbox/` | Công cụ tại máy, không gửi cho model | `CHECKED` |
| `gaos_inbox/live/` | Công cụ, hai nhà phân tích, tổng hợp, review, QA và tích hợp qua OpenCode. Dùng quota. | `DONE` |
| `gaos_results/` | Đọc `<id>.txt` tiếng Việt, đối chiếu `<id>.json` chứa biên nhận, hash và phiên | `PROPOSE` |

Chỉ đưa vào `live/` dữ liệu được phép chuyển cho model. Worker nhận mục tiêu, đoạn quy trình skill, kết quả công cụ (có thể gồm OCR, EXIF, lời ghi, locator), tham số liên quan và hash. Không đính kèm ảnh, video, audio hoặc toàn văn tệp nguồn. Worker không thể xác nhận những gì chỉ nhìn thấy ở ảnh gốc. Mỗi tệp thả là một việc riêng. Để chạy **một** công thức trên nhiều tệp mà không tạo thêm việc lẻ, đặt cả nhóm ngoài inbox và dùng `submit` cho công thức.

## Vận hành

Linux, Python 3.10+, SQLite. Tùy tác vụ cần Pillow, FFmpeg/FFprobe, Tesseract có `vie` và `eng`. Nếu máy chưa có Tesseract trên PATH, CLI có thể dùng runtime thử nghiệm Phase S đã có tại `.agent-state/phase-S/ocr/usr/` trên máy này. Runtime, hàng đợi, tư liệu và kết quả nằm ngoài Git. `--live` cần OpenCode V2, profile [gaos-research](../.opencode/agents/gaos-research.md) và đủ model đã ghim.

```sh
python3 -B -m gaos_auto doctor --live     # kiểm môi trường, không tạo phiên
python3 -B -m gaos_auto install           # một lần trên máy mới, systemd --user
python3 -B -m gaos_auto status
python3 -B -m gaos_auto pause             # giữ hàng đợi, để bước đang chạy kết thúc
python3 -B -m gaos_auto resume
systemctl --user status gaos-auto.service
journalctl --user -u gaos-auto.service -n 30
```

Dịch vụ tự bật khi đăng nhập và khởi động lại sau lỗi tiến trình. Với `Linger=no`, dịch vụ có thể dừng sau khi đăng xuất hoàn toàn; máy tắt hoặc ngủ thì không xử lý. Nếu chủ máy muốn chạy từ lúc khởi động cả khi chưa đăng nhập, `loginctl enable-linger "$USER"` thay đổi vòng đời **toàn bộ dịch vụ user**, cần quyền hệ thống phù hợp. Không cần bật cho một phiên đăng nhập đang mở.

Sau khi cập nhật mã, dùng `systemctl --user restart gaos-auto.service`. Để tắt tự chạy: `systemctl --user disable --now gaos-auto.service`. Khi không dùng systemd, chạy `python3 -B -m gaos_auto watch` ở foreground, hoặc `drain` để xử lý các việc sẵn sàng đã submit rồi thoát. Chỉ một dispatcher giữ khóa; không chạy hai lệnh này song song với dịch vụ.

## Nộp một nhiệm vụ

```sh
python3 -B -m gaos_auto plan gaos_auto/example.gaos.json
python3 -B -m gaos_auto submit gaos_auto/example.gaos.json
python3 -B -m gaos_auto submit gaos_auto/example.gaos.json --live
```

`plan` chỉ kiểm hợp đồng, khả dụng, phiên bản, phạm vi và lập thứ tự bước, chưa chạy công cụ. `submit` trả ID. Thay `ID` dưới đây bằng mã đầy đủ. Một kế hoạch giống hệt (gồm thư mục, tên, hash đầu vào, tham số, brief và chế độ) trả lại mã cũ, kể cả khi việc đã kết thúc. Giữ nguyên nguồn để xác minh lại.

```sh
python3 -B -m gaos_auto show ID            # tiến độ, lỗi, lượt giao và feedback
python3 -B -m gaos_auto verify ID          # đối chiếu đầu vào, DAG, SQLite, TXT và JSON
python3 -B -m gaos_auto verify ID --live   # thêm đối soát transcript host, không gọi model
python3 -B -m gaos_auto export ID          # tạo lại TXT từ JSON và DB đã đối chiếu
python3 -B -m gaos_auto retry ID           # tiếp tục BLOCKED sau khi đã sửa nguyên nhân
python3 -B -m gaos_auto cancel ID          # dừng việc chưa xong, giữ lịch sử
```

Ảnh PNG/JPEG được đo metadata và OCR nếu có Tesseract; GIF/WebP chỉ lấy thông tin ảnh. MP4/MOV/MKV/WebM được đo thông số và hash khung hình tại 0 giây. Chữ nhỏ có thể sai. Muốn so hai ảnh, đổi thời điểm, kiểm timestamp storyboard hay gộp nguồn, dùng [công thức mẫu](example.gaos.json) và [bảng bảy công cụ](../gaos_skills/README.md). Ví dụ lưu thành `compare.gaos.json` cạnh hai ảnh:

```json
{
  "objective": "So hai khung hình RGB. Không suy diễn nguyên nhân thay đổi.",
  "files": {"A": "before.png", "B": "after.png"},
  "steps": [
    {"id":"diff", "kind":"visual-comparison", "inputs":["A","B"], "params":{}, "deps":[]}
  ]
}
```

Tối đa 32 tệp thường cùng thư mục, không symlink/hardlink, 64 bước, 256 KB công thức, 48 KB mỗi prompt. `deps` là ID bước bắt buộc đã xong, không chuyển đầu ra thành tệp nguồn mới. Không có trường cấp quyền hoặc lệnh shell trong công thức. Bước `evidence-validation` kiểm các `rows` được cung cấp và tham chiếu tệp, không tự đọc hiểu toàn văn tài liệu.

## Quy trình và phục hồi

1. [Skill vận hành](../.agents/skills/orchestration/gaos-auto/SKILL.md) hướng dẫn nhận yêu cầu và tra trạng thái. Planner sắp đồ thị phụ thuộc; `Router` chọn tool và ghim SHA-256 hai skill nghiên cứu. Coordinator duy nhất thực thi adapter cố định. Mỗi bước lưu kết quả và hash phụ thuộc trong `.agent-state/auto/queue.sqlite` (WAL). `CHECKED` chỉ có kiểm tra máy.
2. Với live, dispatcher chạy tuần tự theo ID: `worker7` phân tích, `worker8` đối chiếu độc lập, `worker9` viết, `worker10` review, `worker11` QA, `worker12` tích hợp. Tất cả dùng `gpt-6.3-astra`. Lấy đoạn `Workflow` của skill đã ghim đưa vào prompt vì profile cấm mọi tool. Trước mỗi lượt kiểm host đang bận và giữ chỗ bằng SQLite. Mỗi lượt là một phiên mới, không dùng lại phiên khi sửa. Đối chiếu ACK, model, profile, prompt, kết quả và thời điểm idle qua host.
3. `REJECT` gửi lý do kèm bản cũ về writer, sau đó bắt buộc kiểm lại từ review. Tối đa 3 bản, 16 lần gọi/việc, 48 lần gọi trong 24 giờ trượt cho hàng đợi này. Trước `DONE` phát lại chuỗi biên nhận để kiểm cùng digest. `DONE` là hoàn thành **đề xuất**; chưa phê duyệt sự kiện lịch sử, quyền dùng asset hoặc xuất bản.
4. Tệp lỗi vào `intake_errors`; lỗi thư mục đang tồn tại vào `scan_errors`. `WAIT` tự thử lại khi worker bận, hết ngân sách ngày hoặc lỗi tạm thời. Timeout host không đồng nghĩa phiên đã dừng: tra theo nonce, giữ chỗ nếu chưa rõ. Lỗi tạm thời thử lại sau khoảng 5/25/125 giây, sau đó `BLOCKED`. Kiểm `status` → `reservations` và `show ID` trước `retry`. Không gỡ khóa bằng tay khi chưa xác định được phiên. `cancel` chuyển `STOPPING`, chờ bằng chứng kết thúc nếu đã gọi host. Nếu nguồn thay đổi, nộp lại để lấy ID mới. Không reset bộ đếm quota khi restart.

Kiểm thử không tiêu quota: `python3 -B -m unittest discover`. Các test host trong bộ này dùng mô phỏng; `verify ID --live` cần một việc đã chạy thật. Nếu thiếu Tesseract trên PATH, ca OCR tích hợp của Phase S được bỏ qua trong unittest, kể cả khi CLI tìm thấy runtime riêng.
