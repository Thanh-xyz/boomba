READY

worker11 · tác giả · chờ review và QA độc lập, chưa nghiệm thu. Chỉ ghi `project.mjs`, `project.test.mjs`, `HANDOFF.md` trong `boomba/next-002/projection/`. Thử nghiệm ngoại tuyến, không nối runtime.

## Hợp đồng

`project(previous, next, seat, k03Approved=false)` thuần, hai poll JSON đã giải mã, cùng lượt, đã lọc yêu cầu, có mốc trước. Trả `{decision,snapshot,view,announce,inputLocked}`.

- `classify` chọn `accept` lấy next; `duplicate/stale` giữ previous, không báo. Snapshot dùng chung tham chiếu chỉ đọc. `view` từ `resultView` chế độ phòng. `announce` là boolean báo đổi status (kể cả bắt đầu chơi khi message rỗng), không báo tick. `over` mặc định `unknown`; chỉ thử K03 khi cờ đúng `true`.
- `resync` kể cả sai ghế: chỉ giữ previous nếu tự so là duplicate, nếu không thì null. Đây là mốc cũ, không render như mới. View `inconsistent` yêu cầu kiểm lại, báo và khóa. Hàm không nhớ lần cảnh báo trước; lớp gọi quản lý chuyển vào trạng thái lỗi và chống đọc lặp khi thử lại.
- Chỉ `play` hợp lệ theo 001c mở khóa mức snapshot, không kiểm toàn bộ schema core. Không mở lại sau over/closed. Lịch sử kết quả khi over → closed do lớp gọi giữ riêng.

## Kiểm tra tác giả từ gốc · Node v24.22.1

- `node --check boomba/next-002/projection/project.mjs` → exit 0.
- `node --check boomba/next-002/projection/project.test.mjs` → exit 0.
- `timeout 60s node --test boomba/next-002/projection/project.test.mjs` → exit 0, 1 suite, 16/16 pass, 0 fail/skipped/cancelled/todo, tổng 213.169435 ms. Lần đầu 16 test cấp tệp đạt; đã nhóm thành suite và chạy lại như trên.
- SHA-256 (`sha256sum`): `project.mjs` `c68ca248535ab4469fea301f9b0433dc61f2889199ce526245fd1d14ee199841`; `project.test.mjs` `9e36260533884ab4b229e313082120be11541d8bdb7e2cb4ff7136ba89c740ad`.

## Nguồn và giới hạn

Trong `boomba/`: `app/CONTRACT.md:7–9,23–26` (hash khớp `spec-001b/flows.md:184`), `core/index.mjs:24–30,107–126`; `spec-001b/flows.md:42–55,59,121–135,154–157` K02/K03, D02–04, T28–42/T56–57. `next-001c/rooms/{HANDOFF.md:7–20,transition.mjs:7–30}`, `next-001c/client/{HANDOFF.md:11–17,result.mjs:15–55}`. `spec-001b/gaps.md:20,58` G06 và `evidence-systems/HANDOFF.md:8,27` không xác lập luật; không suy kết quả từ đồng hồ. Đủ nguồn kỹ thuật, không cần Muse cho module.

Chưa xử lý poll đầu, epoch/lọc yêu cầu, timeout (kể cả stale kéo dài), transport, focus, ACK hoặc quyền nhập sau phục hồi. Orchestrator chuyển hai hash trên cho review/QA độc lập; giữ K03 tắt chờ quyết định.
