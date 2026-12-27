READY

Sẵn sàng chuyển review và QA độc lập. Chưa nghiệm thu, chưa nối DOM hoặc runtime.

## File và API

- `boomba/next-001c/client/result.mjs`: hàm thuần ESM `resultView({ mode, status, state, seat, k03Approved })`.
- `boomba/next-001c/client/result.test.mjs`: kiểm thử đơn vị bằng `node:test` và `node:assert/strict`.
- `boomba/next-001c/client/HANDOFF.md`: bàn giao này.

`mode: 'local'` dùng `state.phase` từ core; bỏ `status` hoặc truyền trùng `phase`. `mode: 'room'` dùng cặp `status/state` từ phòng và ghế `seat` số 0 hoặc 1. `closed` với `state: null` không cần ghế để báo đóng. Chỉ khi kết thúc nhất quán và `k03Approved === true` mới đọc `winner` số 0/1 là ghế thắng, `null` là hòa. Cờ này phục vụ thử nghiệm, không thay quyết định duyệt K03.

Trả `{ kind, message, inputLocked, choices }`. `kind` là `play`, `waiting`, `closed`, `inconsistent`, `decided`, `draw` hoặc `unknown`. Chỉ `play` có `inputLocked: false`; đây không phải quyền nhập nếu thiếu focus hoặc chưa đồng bộ. Mỗi `choices` là danh sách `{ id, label }` mô tả ý định, không phát lệnh:

- Kết thúc local: `replay` tạo lượt mới hoặc `menu`.
- Kết thúc phòng: `leave` hoặc `leaveToMenu` (rời để chọn lượt mới tại menu, không tự tạo/join hay tái đấu trong phòng). `waiting` chỉ có `leave`, `closed` chỉ có `menu`.
- `inconsistent`: `retry` kiểm tra lại dữ liệu, không gửi lại thao tác ghi. `play` không có lựa chọn kết quả.

## Ánh xạ ca kiểm thử thuần

| Nguồn | Phần kiểm trong `result.test.mjs` |
| --- | --- |
| T03 | Ghế 0 và 1 thắng local, nêu ghế thua, khóa nhập, cho chơi lại. |
| T04 | Hòa local, không chỉ định ghế thắng, có menu. |
| T05, D01 | Lượt `play` mới không mang chữ kết quả hoặc lựa chọn cũ; `null` không là hòa. |
| T11 | `winner` thiếu, ngoài tập hoặc sai kiểu cho kết quả chưa xác định. |
| T38 | Hai ghế trong cả hai góc nhìn thắng/thua, khóa nhập, chỉ rời hoặc qua menu. |
| T39 | Hòa phòng khóa nhập, gọi lặp không đổi nội dung, không sửa đầu vào. |
| T40, K03 | Thiếu cờ hoặc cờ khác `true` không giải mã thắng/hòa. |
| T41 | Phòng đóng không xử thua, khóa nhập và cho về menu. |
| T42 | Cặp trạng thái mâu thuẫn, dữ liệu thiếu hoặc ghế sai: khóa nhập, đề nghị kiểm lại. |
| Hợp đồng phòng | `waiting` và `state: null` không phán xử. |

## Lệnh và kết quả

Từ gốc dự án, Node `v24.22.1`:

- `node --check boomba/next-001c/client/result.mjs` — mã thoát 0.
- `node --test boomba/next-001c/client/result.test.mjs` — mã thoát 0; 10 tests, 10 pass, 0 fail, 0 skipped, 0 todo, 0 cancelled.

## Nguồn, rủi ro và bước tiếp

Nguồn nội bộ: `boomba/app/CONTRACT.md:5–26`; `boomba/spec-001b/flows.md:43,45,55,86–88,94,131–135` (K03, D01, D04, T03–05, T11, T38–42). Đủ nguồn cho phạm vi này; không cần Muse tra cứu ngoài.

Hàm chỉ chiếu dữ liệu của lượt hiện hành, không kiểm chứng toàn bộ state core, không phân biệt poll cũ với lượt mới. Chưa kiểm thử trình duyệt. Orchestrator cần chuyển review/QA độc lập và xác nhận K03 trước khi bật cờ. Khi tích hợp, lớp gọi phải lọc phản hồi cũ, vô hiệu ACK và lệnh chờ, quản lý focus, đồng bộ, dừng poll khi đóng, chỉ thông báo kết quả một lần và xử lý rời phòng trước khi chọn lượt mới. Kiểm thử các hành vi này riêng ở runtime.
