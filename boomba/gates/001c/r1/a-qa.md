CLEAN 1aeacb62e6dc71b22464986a0468fde23e23e16677a7dfa3d36797cf49486a90

## QA A độc lập · 001c/r1 · worker12

Không phát hiện lỗi trong phạm vi API thuần trên Node v24.22.1. Hai HANDOFF đều `READY`. Chỉ ghi `boomba/gates/001c/r1/a-qa.md`. Không tính là kiểm thử trình duyệt hay quyết định duyệt K03.

### Lệnh và kết quả từ gốc dự án

- `find boomba/next-001c/core boomba/next-001c/client -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum` (shell bật `pipefail`): trước và sau cùng bằng A ở dòng đầu.
- `node -v` → `v24.22.1`.
- `node --test boomba/next-001c/core/*.test.mjs` → 7/7 đạt; fail/skipped/todo/cancelled = 0/0/0/0.
- `node --test boomba/next-001c/client/*.test.mjs` → 10/10 đạt; fail/skipped/todo/cancelled = 0/0/0/0.
- `node --input-type=module -` qua stdin, `node:assert/strict`, nhập trực tiếp `replay` và `resultView` → AQ-1–7 đạt 7/7 nhóm độc lập, không cộng vào 17 test trên.

### Trace tái hiện và kỳ vọng đã kiểm

`I = [idle,idle]`, cặp theo ghế 0/1. Với AQ-1 và AQ-3, nối thêm `[right,bomb]` sau khung kết thúc. Parse cùng JSON `{seed,frames}` hai lần riêng biệt, `Object.freeze` từng cặp rồi cả mảng; bọc mảng bằng `Proxy` báo lỗi nếu đọc chỉ số dư (19 hoặc 17, từ 0). Gọi `replay(seed,frames)`; từng state `s` đi thẳng vào `resultView` ở cả local và room (`status=s.phase, seat=1`), `k03Approved:true` chỉ cho ca giả định. So sâu và so chuỗi JSON của toàn bộ `{trace,views}` hai lần, so sâu cả vòng ghi/đọc JSON; input và trace không bị sửa. Cả hai seed có 0 lần đọc dư, tick liên tục từ 0, trước tick cuối đều `play`, `winner=null`, không thông báo, không lựa chọn, không khóa. Mọi kết quả kết thúc dưới đây đều khóa nhập, chỉ có `replay/menu` ở local và `leave/leaveToMenu` ở phòng.

| ID · owner | Trace | Kỳ vọng và thực tế |
| --- | --- | --- |
| AQ-1 · core9/client10 | T01–02, T04, T39: seed 731, `[right,idle]`, I, `[bomb,bomb]`, 16×I, lệnh dư | Đạt. Từ (1,1)/(11,7), ghế 0 đến (2,1) rồi đứng yên, ghế 1 không đổi. Đúng 20 state, tick 19 `over/null`, cả hai bị loại; hai view `draw`, “Hai ghế hòa nhau.” Đọc lại phòng cho cùng view. |
| AQ-2 · core9/client10 | T05: ngay sau hòa gọi mới `replay(731,[I])`, đóng băng cặp và mảng | Đạt. Tick 0 là object mới bằng sâu state đầu; tick 0–1 ở vị trí xuất phát, cả hai sống, không bom/vụ nổ. Local `play`, mở khóa, không chữ hay lựa chọn cũ; view hòa cũ không đổi. |
| AQ-3 · core9/client10 | T03, T38: seed 733, `[idle,bomb]`, 16×I, lệnh dư | Đạt. Đúng 18 state, tick 17 `over/0`, sống `[true,false]`. Local “Ghế 0 thắng. Ghế 1 thua.”; phòng “Ghế 0 thắng. Bạn thua ở ghế 1.” |
| AQ-4 · client10 | K03, D04, T40: lần lượt dùng hai state cuối, `k03Approved:false` | Đạt. Cả hai mode đều `unknown`, “Đã kết thúc; chưa xác định kết quả”, không suy thắng/hòa. |
| AQ-5 · client10 | T11: sao chép state cuối AQ-3, thay `winner` lần lượt `2`, `"0"`, `-3`, cờ bật | Đạt. Cả hai mode đều `unknown` với thông báo như AQ-4. |
| AQ-6 · client10 | T41: phòng `closed`, `state:null`, ghế 1 | Đạt. `closed`, “Phòng đã đóng.”, không xử thắng/thua/hòa, khóa nhập, chỉ `menu`. |
| AQ-7 · client10 | T42: phòng `status/phase` lần lượt `play/over`, `over/play`, `closed/over`, rồi `status=play,state=null` | Đạt. Tất cả `inconsistent`, báo kiểm tra lại, khóa nhập, chỉ `retry`, không chốt kết quả. |

Không có lỗi cần test đóng. Các ID trên là ca kiểm tra, không phải lỗi mở.

### Nguồn, rủi ro và bước tiếp

- Nguồn cục bộ dưới `boomba/`: `next-001c/core/{HANDOFF.md,replay.mjs,replay.test.mjs}`, `next-001c/client/{HANDOFF.md,result.mjs,result.test.mjs}`, `app/CONTRACT.md:5–26`, `spec-001b/flows.md:43,55,78,84–88,94,131–135` (K03, D04, T01–05, T11, T38–42). Đủ cho QA A; không cần Muse tra cứu ngoài.
- Rủi ro: A chỉ băm hai thư mục được giao; thay đổi core nền có thể đổi mốc nổ. View thuần không chứng minh focus, xóa phím giữ, hủy lệnh/ACK muộn, lọc poll cũ, dừng poll khi đóng hay thông báo đúng một lần.
- Tiếp theo: orchestrator đối chiếu A với review độc lập và quyết định K03 trước khi bật. Khi tích hợp, kiểm riêng các hành vi runtime trên trình duyệt, gồm rời phòng trước khi chọn lượt mới; chạy lại nếu nguồn hoặc core nền đổi.
