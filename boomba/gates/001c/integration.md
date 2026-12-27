BLOCKED/PENDING

## 001c · worker12 · dừng ở bước 1

`boomba/gates/001c/code/qa.md` của worker8 ghi `PENDING` đúng P. **CRB-1 chưa đóng ở QA**. `code/review.md` ghi `PASS` đúng P nhưng không thay thế QA độc lập. Không tự duyệt harness.

Theo biên bản QA, probe thứ hai qua `mount` + HTTP thật có join 200 trễ, đếm 1 leave ghế 1 được ACK và A trả `closed/null`. Tuy nhiên, `bOldStatePolls:0` là hằng số ở cả hai lần, không phải số request `/api/state` đã đo của B. Không còn interval vẫn có thể có poll tức thời. Chưa đối chiếu trực tiếp phòng của leave với membership join, và phép băm đầu chạy song song với runner. Thiếu bằng chứng, chưa kết luận lỗi sản phẩm. FALLBACK DOM+HTTP do INFRA-BROWSER r1, không phải browser E2E.

## Snapshot đọc từ gốc

`pwd -P` và `git rev-parse --show-toplevel`: `/home/hatch/workspace/projects/boombaonline`. `git branch --show-current`: `feat/playable-prototype-foundation`; `git rev-parse HEAD`: `acc09ceeb896ff4fd2ebf9b1229ac809bff662a0` (base, không phải checkpoint). `git diff --cached --name-status` trống; `git status --short -uall` chỉ hiện 39 file dự kiến và các biên bản dưới `boomba/gates/` chưa theo dõi. `find` không thấy symlink, file đặc biệt hoặc file nhiều hard link dưới `boomba/`.

Lệnh từng nhóm: `find <paths> -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum`. Kết quả và dòng đầu đã đọc bằng `head -n1` (đường dẫn dưới `boomba/`):

| Nhóm | SHA-256 | Quan sát |
| --- | --- | --- |
| P | `9805e2666c1a126bd8f63c27e7d9b01d38cecadf98accaebf1a11f815c41838e` | Khớp; `gates/001c/code` review PASS, QA PENDING; `gates/001b/fix/client.md` FIXED |
| S | `2d059c2f9eeb6e01119ca3b0b05efdfbcc8e602701ea2dd7d425996ad9d5ef5f` | Khớp; `gates/001b/r2/spec-*` 2 PASS |
| H | `4fc40dedd0d32b465dcc6dd3bc3b06c71ff7db92c557eee620c46835b82a9c6e` | Khớp; `gates/r2/evidence-*` 2 PASS |
| G | `b23be6cf454db1067ee318be84a52302f7ca85573df22d83da14da47e09fe0f9` | Khớp `gates/001b/{r1,fix,r2}` và `gates/r2/evidence-{review,qa}.md` |
| A | `1aeacb62e6dc71b22464986a0468fde23e23e16677a7dfa3d36797cf49486a90` | `gates/001c/{r1,r2}/a-*`: 2 CLEAN r1, 2 PASS r2 cùng A |
| B | `057ee3c5163858064a483a388c4bf1d396fb37bff3b17fb03cd24a878b61b9e0` | `gates/001c/{r1,r2}/b-*`: 2 CLEAN r1, 2 PASS r2 cùng B |

10 HANDOFF (6 cũ, 4 mới) và 2 spec bắt đầu bằng READY. Dòng đầu `gates/001c/fix/*.md` đều NOOP khớp D hiện tại của `next-001c/`:

- core `62ed5b4960621c9e578eaf303d5726777880d257000dbff42e1549a01c773c55`
- client `56f2dfc92ade89526feeb2148bdba313a72d280d9eb2f37d1cdabdb7c0392af0`
- rooms `09732fb8f53fc2a63fe428999af55772e293681bfcd3f3d34fc7a509e06984d9`
- harness `7618cb0a052782eaa2fc9bc886915426d374fc9ffdbd01430e4308c6d9e85112`

Đây chỉ là đối chiếu digest và tiêu đề, chưa hoàn tất kiểm nội dung review, danh tính các gate, lịch sử D và bằng chứng đóng từng ID. Nguồn blocker: phần còn lại của `boomba/gates/001c/code/qa.md` (`tail -n +2`).

## Phạm vi và bàn giao qua supervisor

- Chỉ tạo `boomba/gates/001c/integration.md`. Phiên này chạy **0 test**. Con số 15/15 (client 14, loopback 1) là của worker8, không phải kết quả tích hợp. Chưa chạy 8 suite, loopback cùng tick, probe 4 tài nguyên, whitespace hoặc kiểm lại snapshot. Chưa xác minh đích push. Không stage, commit, push, đối chiếu SHA remote, PR hoặc merge.
- Orchestrator giao **worker8, phiên QA mới cho CRB-1** trên cùng P: hoàn tất băm trước khi chạy và băm lại sau; một probe ghi thực tế từng path/body của B trong bộ nhớ trước fetch, không log mã phòng. Giữ join 200 qua `mount` + HTTP thật, back rồi thả; so phòng/ghế với membership, chờ ACK và thêm 300 ms, xác nhận B chỉ join → đúng một leave, không poll state cũ, A `closed/null`.
- Chỉ sau PASS độc lập đúng P mới giao **worker12, phiên checkpoint mới** kiểm lại từ bước 1. Không retry trong phiên này. Không cần Muse tra Internet/YouTube; bằng chứng thiếu là phép đo runtime nội bộ.
