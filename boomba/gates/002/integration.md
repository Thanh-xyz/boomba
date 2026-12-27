BLOCKED

# 002 · worker12 · checkpoint một nhánh

**GIT-REMOTE-002 (ID bàn giao) — PENDING xác minh remote.** Tại bước 3, `git ls-remote --heads origin refs/heads/feat/playable-prototype-foundation` không hoàn tất trong 60 s (`subprocess.TimeoutExpired`). Chỉ gọi một lần, không tương tác, không tự cấp credential. Không kết luận nhánh vắng mặt, đúng base hay có thể fast-forward. Không suy nguyên nhân từ timeout.

- Gốc `/home/hatch/workspace/projects/boombaonline`, nhánh `feat/playable-prototype-foundation`, HEAD trước và sau test `acc09ceeb896ff4fd2ebf9b1229ac809bff662a0` (base, không phải SHA checkpoint). Index sạch. Không có SHA remote đã xác minh.
- `git branch --show-current`, `git rev-parse HEAD`, `git diff --cached --quiet`, `git status --short -uall`, `find` và kiểm manifest: 110 file thường untracked dự kiến, không symlink/file lạ, 52 ứng viên và 58 file gate trước khi ghi biên bản. `git remote get-url` dạng `--all` và `--push --all` cùng kiểm mirror bằng `git config`: duy nhất một fetch và một push, trùng đích GitHub Thanh-xyz/boomba, HTTPS không credential nhúng, không mirror. Đây là kiểm cấu hình, không phải xác nhận remote.
- Chỉ tạo `boomba/gates/002/integration.md` sau khi dừng. Không stage, commit hay push. Chưa chạy kiểm ngay trước từng thao tác ghi, kiểm diff/blob/mode staged, lưu tree, kiểm commit/parent hoặc đối chiếu SHA sau push. Không PR, merge hay triển khai.

## Snapshot từ gốc

`set -eo pipefail; find <paths> -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum`. Z bỏ duy nhất `boomba/gates/002/integration.md`. Đối chiếu lại đủ P/S/H/G/A/B/C/R/X/Y/Z trước test; sau test, trước truy vấn remote, băm lại toàn bộ 110 file và R không đổi. Các đường dẫn dưới `boomba/` trừ R.

| Mã | Đầu vào | SHA-256 |
|---|---|---|
| P | app, client, core, server | `9805e2666c1a126bd8f63c27e7d9b01d38cecadf98accaebf1a11f815c41838e` |
| S | spec-001b | `2d059c2f9eeb6e01119ca3b0b05efdfbcc8e602701ea2dd7d425996ad9d5ef5f` |
| H | evidence-play, evidence-systems | `4fc40dedd0d32b465dcc6dd3bc3b06c71ff7db92c557eee620c46835b82a9c6e` |
| G | gates/001b/{r1,fix,r2}, gates/r2/evidence-{review,qa}.md | `b23be6cf454db1067ee318be84a52302f7ca85573df22d83da14da47e09fe0f9` |
| A | next-001c/{core,client} | `1aeacb62e6dc71b22464986a0468fde23e23e16677a7dfa3d36797cf49486a90` |
| B | next-001c/{rooms,harness} | `057ee3c5163858064a483a388c4bf1d396fb37bff3b17fb03cd24a878b61b9e0` |
| C | gates/001c | `154921339302d8e27dd4463fe4d4c9fb5178d93c0567f98fb9675d1fa56d88bb` |
| R | Bốn tài liệu dưới đây | `163b166317eeea0e9d634590df2f1870982aab8942ac87b11df01ce6ac4450d2` |
| X | next-002/{rules,drill} | `68ff7ebcf51bf61d96f3f2da9c2689bca4a96e69456c3fa8b078ee382b188c9f` |
| Y | next-002/{intent,projection,parity} | `3804c42c8b9c162fdf41bb1b45a8fd0263edb304c38a611755b68c9e421fe74a` |
| Z | gates/002 trừ biên bản này (14 file) | `fc923401f391930cd81f604a571501681eff5dd957f4264b74312c705547d75b` |
| M | 52 file theo allowlist giao, P + S + H + A + B + X + Y | `1fec1b74f5d0ef840c83651097596bf65911ef012f2cd54f76ad8313121a9f9b` |
| Toàn bộ | 110 file boomba trước biên bản | `3da75eb6161b4b822b39e9b2ea7f942820cad69f836c231c22ec017b63126728` |

R từ gốc: `docs/research/gameplay-events-r4.md`, `reports/Giải mã diễn biến trận Boom Bá.md`, `research_notes/Giải mã diễn biến trận Boom Bá/A-bombs.md` và `research_notes/Giải mã diễn biến trận Boom Bá/B-endgame.md`. Băm để cố định đầu vào, không tính bản trùng hoặc ghi chú cùng clip là nguồn độc lập, không xác nhận luật lịch sử hay quyền tái dùng.

## Gate độc lập và bằng chứng

- S: `gates/001b/r2/spec-{review,qa}.md` đều PASS S. H: `gates/r2/evidence-{review,qa}.md` đều PASS H. 6 + 4 + 5 HANDOFF và 2 spec có READY, không dùng thay PASS.
- P: `gates/001b/fix/client.md` FIXED CRB-1, D sau khớp `aa9bc7883dff4a81c674cb047a0e80a32fa94a86922d5c31edf59358f4a7de61`. `gates/001c/code/review.md` worker7 và `gates/002/code/qa.md` worker8 đều PASS P, đóng CRB-1. Ba regression tại `client/test/client.test.mjs:309–386`. Không dùng QA PENDING hay integration BLOCKED lịch sử của 001c làm bằng chứng đạt.
- Đối chiếu mã đo và output QA mới: băm xong P → runner 15/15 → đúng một probe mount + HTTP thật → cleanup/close xong → băm lại cùng P. B lưu path/method/body trước fetch; giữ join 200, back về menu khi chưa leave, thả rồi so trực tiếp phòng và ghế leave với membership join. Trace chỉ POST join → một POST leave; đếm `/api/state` từ `calls` = 0. ACK 200 `ok:true`, client đọc ACK, chờ đo được 325,885 ms rồi A 200 `closed/null`. Không chạy lại probe hay cộng số QA vào test tích hợp. FALLBACK DOM+HTTP, **không phải browser E2E**: `gates/001b/r1/code-qa.md:74–84` ghi browser exit 13, stdout 0 byte, thiếu chính sách WebGL.
- A/B: `gates/001c/{r1,r2}/{a,b}-{review,qa}.md` và `fix/{core,client,rooms,harness}.md`. Mỗi cặp r1 CLEAN cùng hash, 4 NOOP giữ D và hash nhóm. A r2 worker11/12 PASS A, B r2 worker9/10 PASS B (review/QA). Không có ID lỗi mở; AQ-1–7 là ca kiểm thử. Harness dựa trên gate B độc lập.
- X/Y: `gates/002/{r1,r2}/{x,y}-{review,qa}.md` và `fix/{rules,drill,intent,projection,parity}.md`. Tác giả/NOOP lần lượt worker7/9 và worker10/11/12. Đối chiếu từng D r1 trước/sau cả hai gate = D NOOP trước/sau = D hiện tại = D r2. Mỗi cặp r1 CLEAN, không có ID lỗi giao sửa hoặc cần regression; hash nhóm giữ nguyên. X r2 worker10/11 PASS X, Y r2 worker7/9 PASS Y. Parity dựa trên gate Y độc lập, không tự duyệt. Không phát hiện mâu thuẫn trong chuỗi gate.

## Kiểm tra tích hợp tại snapshot trên

`node --version` → v24.22.1. Chạy riêng từng thư mục, mỗi lệnh `timeout 60s node --test` với glob tương ứng. Cả 13 exit 0, **174/174**, fail/skipped/todo/cancelled đều 0 từng lần.

| Glob | Thư mục và số test đạt |
|---|---|
| `boomba/$d/test/*.test.mjs` | app 8, client 14, core 15, server 8 |
| `boomba/next-001c/$d/*.test.mjs` | core 7, client 10, rooms 45, harness 2 |
| `boomba/next-002/$d/*.test.mjs` | rules 20, drill 12, intent 15, projection 16, parity 2 |

- `app/test/loopback.test.mjs` trong app: hai ghế qua HTTP thật cùng so với state kỳ vọng sau từng tick điều khiển, đến over, từ chối input và closed.
- `timeout 60s node --input-type=module -` stdin: `start({port:0})`, 127.0.0.1, đóng bằng `finally await app.close()`. GET 4/4 HTTP 200, đúng MIME + charset, giải mã UTF-8 nghiêm ngặt, byte bằng file theo `app/CONTRACT.md:28–41`: `/` text/html 2649, `/client/style.css` text/css 3161, `/client/main.mjs` text/javascript 11994, `/core/index.mjs` text/javascript 4219.
- `git diff --check -- boomba` exit 0; `git ls-files --others --exclude-standard -z -- boomba` + `python3 -B -` kiểm riêng whitespace 110/110 file untracked trước biên bản, đạt.

## Bàn giao qua supervisor

Orchestrator xử lý GIT-REMOTE-002: xác nhận kênh Git origin không tương tác hoạt động, rồi giao **worker12 phiên mới từ bước 1**, không tiếp tục từ bước stage. Không thiếu nguồn kỹ thuật cần Muse. Chưa xác minh browser thật, mất mạng/đóng tab, hay mọi mục tiêu ROADMAP; HTTP và replay dùng chung core. Giữ K03 tắt chờ quyết định. Không dùng kết quả test cục bộ làm xác nhận checkpoint remote.
