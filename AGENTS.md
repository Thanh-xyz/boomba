# Điều phối worker GAOS

- Khi có yêu cầu giao việc cho worker, dùng `worker7` đến `worker12` với `gpt-6.3-astra`. Tối đa 6 phiên đồng thời; tuân thủ hạn mức thấp hơn nếu tác vụ có quy định riêng.
- Mỗi worker chỉ có một phiên và xử lý một việc tại một thời điểm. Kiểm tra theo ID worker trước khi gọi, kể cả khi hai việc có tên vai trò khác nhau. Nếu worker đang bận, xếp hàng hoặc chọn worker phù hợp đang rảnh.
- Mỗi lần giao việc phải tạo phiên mới, kể cả khi giao sửa, kiểm duyệt hoặc QA lại. Chỉ mở phiên mới sau khi xác nhận phiên trước của worker đã kết thúc và ghi nhận bàn giao hoặc lý do dừng. Không dùng lại ID phiên cũ.
- Chuyển ngữ cảnh bằng mô tả nhiệm vụ, nguồn, phiên bản và kết quả bàn giao đã lưu. Không để tác giả tự nghiệm thu đầu ra của mình.
