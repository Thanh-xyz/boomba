# GAOS S — chọn kỹ năng và công cụ cho một nhiệm vụ nghiên cứu

Từ gốc dự án, dùng Python 3.10+. `list` báo các công cụ phát hiện được ở môi trường hiện tại; `--plan` chỉ lập gói giao việc. Khi chạy thực, kết quả là JSON trên stdout. CLI này dành cho người điều phối có quyền đọc tệp đầu vào.

```sh
python3 -B -m gaos_skills list
python3 -B -m gaos_skills screenshot-analysis shot.png --root ./samples --plan
python3 -B -m gaos_skills visual-comparison before.png after.png --root ./samples
python3 -B -m gaos_skills storyboard-analysis sheet.png --root ./samples --params '{"index":10,"step_seconds":2,"duration_seconds":240}'
python3 -B -m gaos_skills video-analysis clip.mp4 --root ./samples --execute video-info
python3 -B -m gaos_skills frame-analysis clip.mp4 --root ./samples --execute frame-hash --params '{"seconds":0.5}'
python3 -B -m gaos_skills text-recognition shot.png --root ./samples --execute ocr --params '{"language":"vie+eng"}'
```

Thay `./samples` và tên tệp bằng thư mục và tư liệu được phép. Đường dẫn tệp tương đối trong thư mục đó, không symlink. `A1`, `A2`… theo thứ tự tệp trên dòng lệnh. Dùng `--params -` để đọc tham số từ stdin. Không truyền lệnh CLI hay thư mục gốc do worker tự chọn. Không có tải mạng hoặc cài tự động. Dữ liệu thử và SQLite đặt trong `.agent-state/` đã bỏ qua trong Git.

## Định tuyến và quyền

[Router](router.py) chọn bằng `Task.kind`, không đoán từ từ khóa. `evidence-validation` nhận [gaos-evidence](../.agents/skills/research/gaos-evidence/SKILL.md); sáu loại việc hình ảnh nhận thêm [gaos-visual](../.agents/skills/research/gaos-visual/SKILL.md). Gửi worker ID skill trong `brief.skills`, yêu cầu nạp bằng `skill` nếu profile cho phép và đối chiếu đúng bản dự án. Gói chứa hash nội dung, không tự gọi model hay trao quyền shell. Hai profile thử nghiệm B vẫn chặn công cụ.

| `Task.kind` → công cụ | Đầu ra và giới hạn |
|---|---|
| `screenshot-analysis` → `image-info` | Pillow: hash byte, kích thước, định dạng, metadata nếu có. |
| `visual-comparison` → `image-diff` | So RGB khung đầu, bỏ alpha, sai khác trung bình chuẩn hóa 0–1 khi cùng kích thước. Không định danh tự động cảnh quay. |
| `storyboard-analysis` → `sample-time` | Chỉ tính `index × step` trong `[0, duration)` theo tham số cung cấp. Không kiểm tra ảnh có thật sự chứa ô đó hay không. |
| `video-analysis` → `video-info` | FFprobe: kích thước luồng hình và thời lượng container MP4/MOV/MKV/WebM. |
| `frame-analysis` → `frame-hash` | FFprobe rồi FFmpeg: SHA-256 của một khung RGB tại vị trí seek, không đọc ra âm thanh, không xuất ảnh. Không xác nhận PTS chính xác. |
| `text-recognition` → `ocr` | Pillow và Tesseract với dữ liệu ngôn ngữ `vie`, `eng` hoặc cả hai. Chữ trống hoặc đọc sai có thể xảy ra. Đối chiếu ảnh gốc, nhất là chữ nhỏ, số cúp và dấu âm. |
| `evidence-validation` → `evidence-check` | Kiểm bản đề xuất có nguồn, thời gian, xung đột, quyền và độ tin cậy. Không xác minh sự thật thay reviewer. |

`READ` chỉ đọc, `PROPOSE` trả đề xuất. Cả hai đều không tự cấp `EXECUTE`. Coordinator chọn trước từng adapter ngoài tiến trình bằng `executables` (CLI: `--execute`). Giới hạn 10 giây **mỗi tiến trình**, tách biệt với thời gian đọc file và lease. `list` kiểm PATH/module, không chứng minh sẵn dữ liệu ngôn ngữ hay codec. Hệ điều hành phải cung cấp PATH, thư viện và tệp ổn định đáng tin cậy. Phạm vi API không phải sandbox cho mã tùy ý. Nếu thiếu dependency, kiểm tra `list` và chuyển sang đối chiếu thủ công. Trên Ubuntu có thể dùng Pillow, ffmpeg, tesseract-ocr, tesseract-ocr-eng và tesseract-ocr-vie từ hệ thống; cũng có thể cấu hình PATH, LD_LIBRARY_PATH và TESSDATA_PREFIX cho một tiến trình cục bộ.

## Kiểm nguồn và lưu bàn giao

```sh
python3 -B -m gaos_skills evidence-validation docs/research/gameplay-events-r4.md --params - <<'JSON'
{"rows":[{"id":"O1","input":"A1","origin":"CuongTrinh","locator":"https://www.youtube.com/watch?v=hkW80JDeLAA&t=20s","published":"2018-05-28","observation":"R4 ghi nhận bóng mắt trắng ở mẫu này.","inference":"UNKNOWN","confidence":"medium","rights":"UNKNOWN","limitations":"Bản ghi gián tiếp, mẫu cách 2 giây.","conflicts":[]}]}
JSON
```

Hash trên là của **báo cáo**, không phải video. Giữ nguyên ngày không có giờ; giờ có múi được đổi ra UTC và ngày Việt Nam. Dùng chung `origin` cho dẫn lại, `UNKNOWN` khi chưa biết. `groups_with_origin` gộp theo gốc do người nghiên cứu khai báo hoặc byte trùng, không tự chứng minh độc lập. `conflicts` tham chiếu ID quan sát khác; xem lại các mâu thuẫn trước nghiệm thu. `rights` không được suy ra từ `confidence`.

Với [Board](../gaos_offline/board.py) nghiên cứu, coordinator tạo `Router(root, {'A1': ('shot.png', sha256_đã_ghim)})`, dùng `brief = router.plan(task, params)` rồi lưu `digest(brief)` cùng lần giao việc. Gọi `router.for_attempt(board, aid, params, digest_đã_lưu)` khi attempt đang RUNNING. Router kiểm task, lease và hash trước/sau, ghi `TOOL_RECEIPT` vào SQLite. `router.run` và CLI là đường chạy độc lập không ghi DB. Bản đề xuất vẫn cần review, QA và integration. Không gán task nghiên cứu vào planner hai thẻ của A/B.

**Đối chiếu bên ngoài:** áp dụng cách tách quan sát/mức chắc và chỉ dùng ảnh làm tham chiếu từ [Replica Recon](https://github.com/Jakeschincariol/replica-skill/blob/77c9436fb3d18c3d58169efb8caf4fe906b0dc51/replica-recon/SKILL.md); từ [Craft Anything](https://github.com/storytold/craft-anything/blob/1ef349279e543643774c152f500fd3d8a205f2ba/README.md) lấy nguyên tắc lưu chứng cứ kèm phạm vi, giới hạn và đối chiếu. Hai quy trình được viết riêng cho GAOS; không cài hoặc chạy hai gói ngoài.

```sh
python3 -B -m unittest gaos_skills.test_registry gaos_skills.test_media gaos_skills.test_router gaos_offline.test_pilot gaos_live.test_live
```

Các ca tích hợp dùng fixture tạm tự tạo, tự bỏ qua nếu thiếu chương trình/phông chữ. Thử OCR tiếng Việt trên ảnh chữ rõ đọc được `Thời gian còn lại 02:26`; trên ảnh thắng 1v1 của R4, OCR không đọc đúng số `4`. Không dùng tỷ lệ thành công từ hai ví dụ này làm thước đo tổng quát.
