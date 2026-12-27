# Boomba 003 — chạy thử trên một máy

Chỉ dùng trên máy tin cậy. Không mở cổng ra mạng. Không có token; mã phòng và số ghế không xác thực người chơi. Không ghi mã vào nhật ký hoặc báo cáo lỗi.

## Khởi động

Dùng Node.js 24 từ thư mục gốc với đủ các module trong [hợp đồng 001 + 003](CONTRACT.md). Không cần cài gói.

```sh
node boomba/app/start.mjs
```

Giữ terminal mở. Mở đúng URL `http://127.0.0.1:<cổng>` vừa in. Với hai tab, mở **cùng URL trên cùng máy**, không chạy server thứ hai. Dừng bằng **Ctrl+C**; lần chạy mới dùng URL mới.

## Chơi và kiểm tra bằng tay

- **Phòng chọn ghế:** tab A chọn ghế 0 và tạo phòng chọn ghế. Tab B nhập mã hiện trên A, chọn ghế 1 và vào phòng chọn ghế (có thể đảo 0/1). Kiểm tra danh sách ghế ở cả hai tab. Cho A sẵn sàng rồi hủy khi B chưa sẵn sàng: trận vẫn phải chờ. Bật sẵn sàng ở cả hai tab để bắt đầu.
- **Phòng nhanh:** A tạo nhanh, B nhập mã và vào nhanh. Không cần chọn ghế hay sẵn sàng. Không dùng mã của loại phòng này để vào loại kia.
- **Local:** chọn chơi chung bàn phím trong một tab, dùng hai bộ phím hiển thị cho hai ghế. **Luyện né:** mở bài luyện ở menu và làm theo hướng dẫn trong bài; không cần tạo phòng.

Đưa tiêu điểm vào sân để đi bốn hướng và đặt bom. **Một lần nhấn mới cho một bước**, giữ phím không tự đi tiếp. Khi chuyển tab, phòng vẫn có thể chạy; quay lại thì chờ đồng bộ, lấy lại tiêu điểm và nhấn mới. Nếu mất đồng bộ, dùng chức năng kiểm lại thay vì vào phòng lần nữa.

Khi kết thúc, kiểm tra cả hai tab đều ngừng nhận lệnh và hiện **“Đã kết thúc; chưa xác định kết quả”**. K03 đang tắt, không suy thắng/thua/hòa từ `winner`. Đợi tab chậm thấy kết thúc trước khi rời: rời phòng đóng cả phòng. Để chơi lượt phòng khác, về menu, tạo phòng mới và nhập mã mới ở tab kia; không tự ghép lại.

Đây là bản thử cục bộ, không xác nhận luật năm 2018. Chọn ghế/sẵn sàng, tầm, ngòi, dây chuyền, vật phẩm và xử hòa là quy ước local. Không thêm luật cứu, kinh tế hay phần thưởng.

## Kiểm tra riêng app

```sh
timeout 60s node --check boomba/app/start.mjs
timeout 60s node --check boomba/app/test/assets003.test.mjs
timeout 60s node --test boomba/app/test/start.test.mjs boomba/app/test/assets003.test.mjs
```

Hai file test dùng HTTP loopback thật với core, server phòng và trình đọc file giả. Test 001 kiểm bốn URL cũ; test 003 kiểm đủ 11 ánh xạ, MIME, 404 và chuyển ba POST mới. Chúng không chứng minh file thật tải được hay phòng thật chạy đúng.

Sau khi đủ module, QA độc lập chạy `timeout 60s node --test boomba/app/test/*.test.mjs` (gồm `loopback.test.mjs` với core và phòng thật), so GET 11 URL với byte và MIME từng file trong hợp đồng, rồi kiểm trình duyệt theo các bước trên. Test Node không thay thế kiểm tra hai tab.
