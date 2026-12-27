READY

## Bổ sung hồi quy biên 001 · chờ review và QA độc lập

Worker9 chỉ thêm `boomba/core/test/replay-boundary.test.mjs` và cập nhật `boomba/core/HANDOFF.md`. Không sửa runtime, test cũ hay ghi Git. Ca cũ thử ưu tiên loại bằng cách hạ `limit`; khi chạy đủ 600 tick chỉ đặt bom ở bước cuối. Bốn ca mới giữ nguyên sân 13×9 và hạn thật của 001.

Mỗi ca gọi `create(202)` hai lần độc lập. Một nhánh đi qua JSON lúc đầu, sau đặt bom, ở biên 599/600 và sau lệnh muộn. Đóng băng sâu cả state và cặp lệnh trước mỗi `step`. So sâu hai nhánh với kỳ vọng và với nhau từ tick 0 qua từng lần gọi. Lưới đối chiếu với lưới ban đầu vì chỉ dùng đường ven. Khi lệch, xem ID, bước, tick, input, nhánh, trường đầu tiên và diff của assert.

| ID | Tick 599: `play`, hai ghế sống, chưa có tia, `winner=null` | Tick 600: `over`, không còn bom |
| --- | --- | --- |
| `001-timeout` | A(1,1), B(11,7), không bom | Cả hai sống, không tia, hòa |
| `001-win-1` | A(1,1), B(11,7), ngòi 1 | A chết tại tâm, B thắng `1` |
| `001-win-0` | A(1,4), B(4,1), ngòi 1 | B vào (3,1) rồi chết, A thắng `0` |
| `001-double-ko` | A(1,1), B(4,1), ngòi 1 | B vào (3,1), cả hai chết, hòa |

Ba ca nổ: A đặt tại (1,1) ở tick **584**, ngòi 16; sau 15 lần giảm còn 1, lần thứ 16 nổ đúng 600. Chiếu xuống và sang phải hai ô mỗi hướng, cộng tâm là năm ô. Hai kết quả thắng phân biệt loại trước với xử hòa ngay khi hết giờ. Hai ca hòa khác nhau ở số người sống và tia. Sau `over`, thử đặt bom cả hai ghế rồi di chuyển; cả hai lần phải giữ toàn bộ khung 600.

- **Kiểm cục bộ · Node v24.22.1:** `node --check boomba/core/test/replay-boundary.test.mjs` thành công; `node --test boomba/core/test/*.test.mjs` qua 15/15 (11 cũ + 4 mới), fail/cancelled/skipped/todo đều 0. `git diff --check -- boomba/core` và kiểm riêng tệp mới bằng Node (khoảng trắng cuối dòng, LF cuối tệp) không lỗi.
- **Nguồn:** `AGENTS.md`, `boomba/core/{index.mjs,test/core.test.mjs,HANDOFF.md}`, `boomba/app/{CONTRACT,ROADMAP}.md`, `boomba/gates/r1/cycle-002-proposal.md` (M, 16–20). Chỉ mượn phương pháp và tình huống: không chạy fixture F 7×7, ngòi 30 hay đặt ở tick 570 của đề xuất 002. Không đánh giá toàn chu kỳ, độ trễ hay trải nghiệm người chơi.
- **Giới hạn và tiếp theo:** một seed, đường ven, Node; không kiểm bản đồ theo nguồn chuẩn độc lập, trình duyệt hay phòng. Orchestrator chuyển review/QA độc lập, đối chiếu bảng trên và chạy lại lệnh. `boomba/evidence-play/proposal.md` (C03, C10–11, M2/M6) và `docs/research/gameplay-events-r4.md` chỉ nêu giới hạn tư liệu. Muse cần tìm đoạn YouTube Việt Nam 2018 liền hình, rõ bản chạy, thao tác đặt, tâm tia, người còn sống, HUD qua 0 và bảng kết quả; không suy luật hay số tick từ ảnh mẫu.

---

## Bàn giao 001 trước đợt bổ sung

Sẵn sàng cho review và QA độc lập, chưa nghiệm thu. Worker9 không stage, commit, push hay phát hành.

## Kết quả và tệp

- `boomba/core/index.mjs`: ESM thuần, xuất `create(seed = 1)` và `step(state, actions)`. Không DOM, I/O, đồng hồ hay nguồn ngẫu nhiên ngoài seed. Mỗi lần gọi trả state JSON mới, kể cả khi trận đã kết thúc.
- `boomba/core/test/core.test.mjs`: 11 kiểm thử Node, gồm đường nối trên 256 seed, replay qua JSON với đầu vào đóng băng, va chạm, nổ, nhặt đồ và kết thúc trận.
- `boomba/core/HANDOFF.md`: bàn giao này.

## Tích hợp và giả định có thể đổi

Theo hợp đồng v1, bên gọi cấp **một bước mỗi 100 ms mô phỏng**, truyền cặp hành động theo ghế 0, 1 (`idle`, `up`, `down`, `left`, `right`, `bomb`). Đọc ô bằng `grid[y][x]` từ góc trái trên. Lưu seed và từng cặp hành động hoặc lưu state JSON để phát tiếp. Phân biệt hòa với chưa kết thúc bằng `phase`, không chỉ `winner`.

Các lựa chọn dưới đây là thiết kế sân thử, **không phải thông số hay luật xác nhận năm 2018**:

- Seed số quy về uint32. Sân 13×9 đối xứng quay, có lối ven và đường giữa thông nhau. `#` là tường, `.` trống, `+` khối, `*` tăng tầm. Tầm ban đầu 2, giới hạn 600 tick.
- Di chuyển một ô mỗi bước. Cùng đích, đổi chỗ hay đi vào người đứng lại đều bị chặn; được đi theo vào ô vừa rời. Nhặt `*` trước khi nổ, tăng 1 tầm rồi xóa vật phẩm.
- Giảm ngòi bom cũ rồi đặt bom mới (16 tick, tối đa một bom mỗi ô, không giới hạn riêng theo ghế). Có thể rời ô bom nhưng không thể đi vào khi bom còn đó.
- Bom đến hạn nổ theo tầm **hiện tại** của chủ. Tia dừng trước tường, tại khối hoặc tại bom khác; kích nổ dây chuyền ngay cả với bom vừa đặt. Mọi tia cùng bước gặp cùng vật cản. Sau đó mỗi khối trúng tia rơi `*`; tia không xóa `*` đang có.
- Tia gây sát thương một lần, hiển thị một tick khi đang chơi. Loại người đồng thời, xét người sống cuối cùng trước xử hết giờ. Cả hai chết hoặc cả hai còn sống khi hết giờ thì hòa. `over` giữ nguyên cả khung nổ cuối.

## Kiểm tra cục bộ (Node v24.22.1)

- `node --check boomba/core/index.mjs` → mã thoát 0.
- `node --test boomba/core/test/*.test.mjs` → 11 qua, 0 lỗi.
- `git diff --check -- boomba/core` → mã thoát 0. Các tệp mới chưa được Git theo dõi nên đã kiểm tra riêng khoảng trắng cuối dòng và newline cuối tệp bằng Node.

## Nguồn, giới hạn và bước tiếp

Nguồn: hợp đồng Boomba v1 trong task, `AGENTS.md`, `docs/research/gameplay-events-r4.md` (cách đọc, bóng/nút, tâm tia và cuối trận), Node `node:test` và `node:assert/strict`. R4 chỉ đối chiếu mẫu ảnh; không xác định thao tác, ngòi, dây chuyền, hồi sinh hay xử hòa. Không tải media, không lấy số tick từ video.

Rủi ro: chỉ kiểm tra trên Node, chưa chạy trình duyệt. Core giả định dữ liệu đúng hợp đồng; chưa thử cân bằng tốc độ, số bom hay tần suất rơi đồ. Đổi luật hoặc thứ tự bước có thể làm replay cũ khác kết quả.

Tiếp theo: orchestrator chuyển review/QA độc lập; kiểm tra import ESM trên browser, phát lại cùng input ở Node và browser, xác nhận giao diện hiển thị được tia một tick và khung cuối.

Muse: với truy vấn YouTube “Boom Bá Online Việt Nam 2018 gameplay”, có đoạn liền hình nào thấy rõ thao tác và phản hồi khi đặt bom thành công, khi lệnh bị chặn hoặc khi rời ô vừa đặt không? Tách dấu bấm, thay đổi nút và vật xuất hiện trên sân; nếu không thấy thao tác thì ghi chưa xác định, không suy số tick.
