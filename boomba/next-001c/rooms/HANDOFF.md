READY

Sẵn sàng cho review/QA độc lập, chưa nghiệm thu. Chỉ tạo `transition.mjs`, `transition.test.mjs`, `HANDOFF.md` trong `boomba/next-001c/rooms/`. Không đổi API hoặc nối runtime.

## API và ưu tiên

`classify(previous, next)` là named export thuần, nhận hai phản hồi JSON đã giải mã của `/api/state` cùng phòng, cùng lượt, yêu cầu còn hiệu lực. Không có giá trị đặc biệt cho lần đọc đầu.

1. Sai cấu trúc ở bất kỳ đầu nào → `resync`, kể cả hai đầu giống nhau. Snapshot phải là object khác null, không phải mảng, có trường riêng `status`, `state`. `waiting`/`closed` đòi null; `play`/`over` đòi object không phải mảng có trường riêng `phase` trùng status và `tick` thỏa `Number.isInteger` và ≥ 0.
2. Giống sâu toàn snapshot → `duplicate`. `node:util.isDeepStrictEqual` bỏ qua thứ tự khóa object, không bỏ qua thứ tự mảng. Cho phép trường thêm, đưa vào so sánh; không kiểm schema core còn lại hoặc giải mã `winner`.
3. Xét bảng dưới đây cho hai snapshot hợp lệ khác nhau. Chỉ `play` → `play` được trả `stale`; không dùng tick để mở lại phòng hay đảo pha.

| Trước ↓ / Sau → | waiting | play | over | closed |
| --- | --- | --- | --- | --- |
| waiting | resync | accept | accept | accept |
| play | resync | tăng: accept, giảm: stale, bằng: resync | tăng: accept, còn lại: resync | accept |
| over | resync | resync | resync | accept |
| closed | resync | resync | resync | resync |

`waiting` hoặc `closed` lặp đúng cặp chuẩn luôn thuộc bước 2. Không yêu cầu tick liền kề, không dựng poll bị lỡ.

## Bằng chứng — Node v24.22.1, từ gốc repo

- `node --check boomba/next-001c/rooms/transition.mjs` → exit 0.
- `node --test boomba/next-001c/rooms/transition.test.mjs` → exit 0; 45 tests, 45 pass, 0 fail/cancelled/skipped/todo. 24 ca chuyển/lặp gồm đủ 16 cặp, đảo khóa lồng và xung đột; 21 ca lỗi cấu trúc thử cả hai phía và lỗi trùng. Đóng băng sâu đầu vào.

## Nguồn, rủi ro, bước tiếp

- `boomba/app/CONTRACT.md:11–26`; `boomba/server/index.mjs` (tạo/join, state, leave, tick); `boomba/spec-001b/flows.md` D02, T23–32, T36–42. Không cần nguồn ngoài.
- Chính sách thận trọng: `play` → `over` không tăng tick cần kiểm lại; `over` khác `over` cũng vậy vì server chỉ step khi play. Không coi đây là bảo đảm API. Oracle không kiểm danh tính, timeout, ACK, dữ liệu ngoài miền JSON hay độ chính xác số vượt vùng nguyên an toàn.
- Đề nghị reviewer độc lập đối chiếu hai chính sách trên, chạy lại hai lệnh và chuyển kết quả cho orchestrator trước khi cân nhắc tích hợp.
