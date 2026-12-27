# Lộ trình nghiên cứu và kiểm thử

## 001 — chỉ bàn giao nền kỹ thuật, hợp đồng và kế hoạch

- **Phụ thuộc:** Node.js 24, giao diện core/phòng và đường dẫn client trong [CONTRACT.md](CONTRACT.md). Kiểm tra app bằng fixture, không chờ module thật.
- **Test và tiêu chí:** chạy các lệnh trong [README.md](README.md). Yêu cầu không lỗi cú pháp, 4/4 ánh xạ GET đúng MIME, 5/5 đường API chuyển nguyên yêu cầu, mọi ca ngoài danh sách trả 404, không có tick trước 100 ms hoặc sau khi đóng, cổng dùng lại được và import không tự chạy.
- **Rủi ro:** fixture có thể khác module thật. QA độc lập cần kiểm lại giao diện và hai tab sau khi ghép. Không triển khai các mốc 002–008 trong 001.
- **Câu hỏi nguồn:** có tư liệu nào xác định được bản Việt Nam đang chạy trong năm 2018, thay vì chỉ biết năm đăng?

## Phân loại thông tin

1. **Dữ kiện lịch sử:** theo [ma trận chứng cứ](../../docs/research/feature-evidence-matrix.md), mục *Nhận diện và niên đại*, các bản lưu trang Android tháng 6 và tháng 7/2018 trỏ tới hai mã gói khác nhau. Điều đó không xác định luật của bản chạy. Mục *Chiến đấu, PvP, PvE và bản đồ* ghi nhận hình ảnh phòng và cảnh chiến đấu, nhưng chưa xác minh lịch boss năm 2018. Mục *Tái sử dụng* lưu ý cảnh cũ có thể được đăng lại. Không suy từ tư liệu 2017 sang bản 2018.
2. **Giả định kỹ thuật:** toàn bộ số mẫu, ngưỡng đạt và kịch bản dưới đây là đề xuất để kiểm nguyên mẫu độc lập. Chúng không phải thông số hoặc nội dung lịch sử. Mỗi chu kỳ cần bộ luật hay fixture riêng được duyệt trước khi chạy; không sao dựng cảnh, nhân vật, bản đồ hoặc tài sản đặc thù.
3. **Kết quả thử nghiệm độc lập:** chưa có trong bàn giao này. QA ghi riêng phiên bản, điều kiện chạy, đầu vào, kỳ vọng, số đạt/tổng số, số đo thực và sai lệch. Không dùng kết quả đó để xác nhận lịch sử, cũng không xem số mục tiêu là số đo.

## 002 — cơ chế, luật, độ phản hồi và cảm giác chơi

- **Phụ thuộc:** 001 đã ghép; có bảng luật thử và cách ghi thời điểm nhận thao tác, hiển thị phản hồi.
- **Test:** phát lại cùng seed và chuỗi lệnh hai lần cho mỗi ca di chuyển, đặt bom, va chạm và kết thúc. Đo từ thao tác hợp lệ đến khung đầu phản ánh thao tác trên máy local; hỏi người thử chấm độ dễ điều khiển từ 1 đến 5.
- **Tiêu chí đề xuất:** 20/20 ca khớp bảng luật và không lệch state giữa hai lần chạy; p95 của 100 thao tác ≤ 250 ms; ít nhất 4/5 người chấm từ 4 trở lên.
- **Rủi ro:** tab nền làm sai số thời gian; đo ở tab có tiêu điểm và ghi riêng phản hồi chủ quan.
- **Câu hỏi nguồn:** tư liệu liên tục nào cho thấy thứ tự đặt, né, nổ và điều kiện kết thúc trong bản 2018?

## 003 — luồng màn hình, sảnh, phòng, multiplayer và chế độ PvP

- **Phụ thuộc:** 002 có luật và kết quả chuẩn; sơ đồ chuyển màn hình và danh sách chế độ PvP thử đã duyệt.
- **Test:** với từng chế độ, chạy hai tab từ sảnh qua tạo, vào phòng, chơi, xem kết quả và rời phòng. Thử riêng phòng đầy và rời khi chờ. So hai bản ghi tại cùng tick.
- **Tiêu chí đề xuất:** mỗi chế độ hoàn thành 10/10 lượt đúng sơ đồ, không có cặp state khác nhau ở cùng tick, hai tình huống ngoại lệ đều về đúng màn hình dự kiến.
- **Rủi ro:** so hai lần nhận khác tick tạo báo lỗi giả; hai tab không đại diện cho hai máy.
- **Câu hỏi nguồn:** tư liệu 2018 nào nối được các màn sảnh, phòng và trận, phân biệt từng chế độ PvP?

## 004 — thử nghiệm PvE và boss

- **Phụ thuộc:** 002 có luật chiến đấu, 003 có vòng đời trận; có kịch bản PvE và boss nguyên gốc với điều kiện kết thúc rõ ràng.
- **Test:** chạy từng loại kịch bản qua thắng, thua và hết thời gian; đối chiếu thứ tự hành động và trạng thái cuối với bảng kỳ vọng.
- **Tiêu chí đề xuất:** 2 loại × 3 kết cục × 5 seed = 30/30 lượt kết thúc đúng dự kiến trong giới hạn từng ca; không phát sinh hành động sau kết thúc.
- **Rủi ro:** nhầm boss trong ải với boss sự kiện hoặc dùng ngày đăng làm ngày phiên bản.
- **Câu hỏi nguồn cho Muse:** tra YouTube `Boom Bá Online Việt Nam 2018 PvE boss sự kiện`. Cảnh nào cho phép phân biệt hai loại boss và kiểm năm? Ghi URL, mốc thời gian, ngày đăng, dấu hiệu phiên bản và nguồn đối chiếu; nếu chưa đủ thì ghi UNKNOWN. Không tải media.

## 005 — công cụ bản đồ/vùng

- **Phụ thuộc:** luật di chuyển 002, điều kiện kết thúc 004 và định dạng bản đồ/vùng thử được duyệt.
- **Test:** tạo, sửa, lưu và mở lại mẫu tự thiết kế; so lưới, liên kết vùng và khả năng đi từ điểm xuất phát tới đích. Thử mẫu thiếu đích hoặc liên kết sai.
- **Tiêu chí đề xuất:** 10/10 mẫu hợp lệ giữ nguyên dữ liệu sau khi mở lại và có đường tới đích; 6/6 mẫu lỗi bị báo đúng trường trước khi lưu.
- **Rủi ro:** so hình hiển thị có thể bỏ sót liên kết vùng sai.
- **Câu hỏi nguồn:** có bằng chứng cùng phiên bản 2018 phân biệt vùng, bản đồ và điều kiện mở đường không?

## 006 — tương tác nhân vật, kỹ năng, bom, vật phẩm và pet

- **Phụ thuộc:** luật 002, kịch bản 003–004 và bản đồ kiểm chuẩn 005; có bảng ưu tiên hiệu ứng thử.
- **Test:** lập 10 cặp từ 5 nhóm, kiểm từng cặp theo thứ tự A trước B, B trước A và cùng tick. Đối chiếu tác dụng, thời hạn và trạng thái sau khi hết hiệu lực.
- **Tiêu chí đề xuất:** 30/30 ca khớp bảng ưu tiên, không có hiệu ứng tồn dư ngoài thời hạn quy định.
- **Rủi ro:** các cặp đạt không chứng minh được tổ hợp từ ba hiệu ứng trở lên.
- **Câu hỏi nguồn:** tư liệu 2018 nào thể hiện kết quả tương tác trong trận thay vì chỉ hiển thị mô tả kỹ năng hoặc vật phẩm?

## 007 — tiến trình và phần thưởng

- **Phụ thuộc:** kết quả trận 003–004, vùng 005, tương tác 006 và bảng mốc thưởng thử.
- **Test:** kiểm ngay dưới, đúng và ngay trên mỗi mốc; gửi lại cùng kết quả trận để so tiến trình và số lần nhận thưởng.
- **Tiêu chí đề xuất:** 5 mốc × 3 vị trí = 15/15 ca xác định đúng điều kiện nhận; 0/15 lần gửi lại làm tăng tiến trình hoặc cấp thêm thưởng.
- **Rủi ro:** nhầm phần thưởng hiển thị với phần thưởng đã ghi nhận.
- **Câu hỏi nguồn:** có chuỗi hình trước và sau khi nhận thưởng xác định được điều kiện cùng phiên bản 2018 không?

## 008 — kinh tế và cửa hàng mô phỏng, không tiền thật

- **Phụ thuộc:** 007 có số dư và lịch sử nhận thưởng thử; dùng bảng giá giả định và đơn vị mô phỏng, không nối thanh toán.
- **Test:** với từng mặt hàng mẫu, thử số dư thiếu, vừa đủ và dư; đối chiếu số dư đầu, khoản chi và vật phẩm nhận được.
- **Tiêu chí đề xuất:** 4 mặt hàng × 3 mức số dư = 12/12 ca khớp sổ mô phỏng; không có số dư âm, không cấp hàng khi thiếu và không phát sinh giao dịch tiền thật.
- **Rủi ro:** ảnh giá ở các thời điểm khác nhau có thể thuộc loại hàng hoặc phiên bản khác nhau.
- **Câu hỏi nguồn:** có tư liệu 2018 xác nhận cùng lúc mặt hàng, đơn vị và kết quả giao dịch mô tả trên giao diện không?
