PASS 70bcc7952bf3f3d035b24d7ad407b8f71959ed2e270cc6de0a119ea3a6eb734f

**003-runtime-recheck · worker12 · 2026-12-27 · READ/PROPOSE** — Chỉ runtime9. G = `boomba/gates/003`. Chỉ tạo `G/r2/recheck.md`. Không ký practice12, QA A hay tích hợp. Không sửa sản phẩm.

**Thiếu PASS thứ tư.** Cả bốn dòng 1 cùng M2 nhưng `G/r2/b-qa.md:1–3,27,35–44` là BLOCKED. QA8 P2 exit 1 tại `visibility` (stdin:148:127): đếm toàn bộ input từ lúc tạo tab, gồm cả bom đã ACK ở lượt trước. Không thể suy delta lượt mới. Đây là lỗi phép đo, chưa phải finding runtime. Suite 108/108 và P1 done=6, bad=[] của QA8 (:9–25) không thay được P2.

Theo `G/pr-merge-plan.json:10–11,13–28,51–58`, **không chạy** `timeout 60s node --test boomba/client/test/client.test.mjs boomba/client/test/runtime003.test.mjs`. Số lượt test/probe riêng: 0/0; exit và pass/fail/skip/todo/cancel: N/A, không phải 0 lỗi. Chưa xác minh độc lập 14 client (gồm 3 CRB-1) + 8 runtime + 16 regression.

### Bằng chứng r2 · SHA-256 nguyên byte, dòng 1

| G/r2 | Worker | Verdict trên M2 | SHA-256 |
|---|---|---|---|
| a-review.md:1–7 | 10 | PASS | `9176117ba87ef819d7912e81d94daed39d931aed71aa026debe0af043c446261` |
| a-qa.md:1–7 | 12 | PASS | `57d8f88350a2e40c9b369626653f4cf85511fdbe92ebd3d604a08f8061a791da` |
| b-review.md:1–16,40–58 | 7 | PASS | `30b71568539bb62133e960ff03c87a607566a4e40b2a75919eac6b2e21aef673` |
| b-qa.md:1–44 | 8 | BLOCKED | `3f44a5bb17e46ca6a5e0e2449cfa57f27cba8dd73cf0bbffa513e037cca3d728` |

`G/resume-plan.json:14–33`: 7/7 immutable khớp, gồm hai báo cáo A, không chạy lại. Review B là **một** gate. Theo `b-review.md:38–44`, ghép trong RAM `BLOCKED ` + M2 + LF + nguyên byte dòng 2–38 kể cả LF cuối; bỏ từ dòng 39. Được 7214 byte, SHA `57f467bdcf170c2497ede3b24600649b4e8da1e114e7059d4d2a82e7bdae6b2a` đúng `review_b_before`. Blocker P3 cũ ở :18,26 được bù trong phụ lục, không phải blocker QA8.

**B02** (`boomba/spec-001b/flows.md:164`, SHA `1243da45e43242180bf8d09f6fe535e5f29e841644d483726a608588e21e1e71`): đối chiếu trace và assertion worker7 `b-review.md:46–58,65–80,93–109,113–146,154`, không chạy lại. Probe exit 0, mount/create/step thật, DOM/timer/transport giả. Phím + poll I1–4, I4 abort 5000 ms, khóa; retry chỉ state cùng ghế, tick 4 lùi không mở, S54 hợp lệ, nhấn mới + S56 mới I5. A4 `{ok:true}` thực resolve sau abort, đọc JSON một lần và flush trong lúc I5 chờ: sân/tick 56/HUD/hint bận không đổi, không lặp I4. Nhấn + S57 vẫn 0 I6. Đối chứng A5 chỉ đổi hint, không đổi sân; S58 không gửi, nhấn mới + S59 đúng một I6, S60 vẫn tổng 6. Không suy ra hành vi browser/AT hay server thật.

**Đối chiếu 6 ID + 2 alias** theo `G/repair-r2-plan.json:39–49`, `r2/b-review.md:9–16` và `r2/b-qa.md:29–44`. Review có đủ tám mục; QA chưa ký đóng. Các trace P2 dở dưới đây không được tính PASS.

| B-REVIEW-003- | Trạng thái chứng cứ QA B |
|---|---|
| 01 | Replay nhanh giữ Enter 410 ms không tạo/join, nhấn mới 1/1; alias `B-QA-003-2` riêng back lobby giữ Enter, không tạo/join thêm. |
| 02 | Chưa đến stale 4999/5000 ms, poll muộn và retry; không dùng B02 review thay QA. |
| 03 | Ẩn/hiện đến tick 11, thiếu delta input do đếm xuyên lượt. |
| 04 | Nhanh/lobby 409 giữ draft/focus, hủy create trễ 0 state/leave; trace trước lỗi. |
| 05 | Chưa đến replay lỗi loadCore; P1 chỉ replay thành công. |
| 06 | Hai cấu hình chủ; chưa tách số ghi occupancy đầu của khách. Alias `B-QA-003-1` riêng ready/hủy hai phía: 1 ghi mỗi đổi, lặp 0, giữ focus trong DOM. |

### Đối chiếu tĩnh từ gốc repo

Node `node -v` → v24.22.1. `set -eo pipefail`; `sha256sum boomba/gates/003/*.json boomba/gates/003/{build,fix,r1,r2}/*.md` (các nhóm đầu vào trước tạo báo cáo); M/I/H theo đúng lệnh `G/repair-r2-plan.json:21–30`, D theo từng danh sách tĩnh :31–38 `sha256sum … | sha256sum`; prior gates theo `G/pr-merge-plan.json:20–21`. Kiểm hash và `timeout 60s python3 -B -` đối chiếu RAM exit 0. Một grep xem nhanh đầu dòng SHA trong `build/runtime.md` exit 1 vì SHA nằm trong bảng; đọc trực tiếp :1–11 và kiểm bằng hash, không phải test/probe.

6 READY đúng owners và 17 SHA sau build → 3 FIXED worker9. Tái lập M0 và từng M/D runtime bằng cách thay hai SHA `main.mjs`, `test/runtime003.test.mjs` trong danh sách 61 dòng `SHA  path` + LF, theo `G/build/runtime.md:9–11`, `fix/sync-ui.md:22–36`, `fix/recovery.md:22–38`, `fix/controls.md:35–54,62–78`. M/D và hai SHA đầu ra nối đúng đầu vào kế; 15 SHA và 5 D giữ nguyên. 17/17 SHA cuối khớp :62–78. SHA build và r1 B theo `fix/controls.md:89–96`, kiểm cùng H. Trước = sau kiểm tĩnh, không drift:

```text
M2 (61)    70bcc7952bf3f3d035b24d7ad407b8f71959ed2e270cc6de0a119ea3a6eb734f
I          df5f8820f00d859eb07570f640cb6961e4d79c2ad2bde8100a5b236974bcab35
H          01c64941e4262523581a15de26bf3450bbc528522917a50fa3292dc764741ffe
prior (59) 091af3113f404857c1853126f9c57ee961a4ee1b334149cbb75dc0d9cc3b4ece
D server   d58aff11a164ab410e64139e49bb820ee8ec5e0b08f6f7812d1dc544bd5cd614
D app      a07a8403487e1952e5b47eab1a49f382d61b0ba3e82b6a2414294fd840b1ae15
D runtime  1ce29a30943e220c4d7220c3eacec0a5fa8fbbe083c36dd011a13975639ea101
D hud      03fe6500c9ba51fa752b126b0806548129ff03397ad956446a7fcbf2210165cc
D sync     12abc80e925934b97019428d8c68a974a4f55457087b912e2fbcab7bcee6e2f6
D practice 5cad9ef162eb862726b21db1c595f27de1807e4ee176a0bf89e921de445598c0

c3ed2689ef5e0168676c34d50cb8ff69ee746ce42e17dc4818455ce8dd2ad57e  G/pr-merge-plan.json
3a08f0128f40aebd37f09ad635f8f31ef00788dc99210bdfac7371111fe0df8c  G/resume-plan.json
ba0409dd8d8b2e25df3a84828fcf901ccea09c4aa5b3a08497b1517dc60f84fc  G/repair-r2-plan.json
f60a5f19c5406f2aae11a887de5b039e7278f9f3e2c60258b7f232035fcb49d2  G/repair-plan.json
e5ddbf3f9211c1c1c2fbaaea1871f3e0a090c0d8bdb92dd57d06260185c31618  G/fix/sync-ui.md
0dcccc448cb8d0d7be6d781b3b5cd13e82e3a0864010fefc62d6aab02fc9a00d  G/fix/recovery.md
a4b10f584e9f89bc3b949dff530fc84903858ea15c25d54175bbb73940290889  G/fix/controls.md
```

**Bước sau:** Muse chuyển orchestrator blocker QA8. Chỉ tổng hợp BLOCKED, không Git. Cần quyết định phiên QA B độc lập mới, tách bộ đếm theo lượt như `b-qa.md:44`, đo đầy đủ trước khi giao recheck mới. Không thiếu nguồn Internet/YouTube; giới hạn nằm ở phép đo nội bộ, không suy luật lịch sử hay quyền media.

## 003-runtime-recheck-v2 · worker12 · 2026-12-27 · PASS

**Chỉ recheck runtime9 trên M2 dòng 1.** Đã đủ bốn PASS trước test. Dòng 2–60 là lịch sử, không phải kết luận hiện hành. Không ký practice12, A hay tích hợp. G = `boomba/gates/003`.

- Quyền: `G/qa-pr-plan-v2.json:3–39,51–60`, SHA-256 `5c26a8f5e5e565e4e0c67b1cd29d7f4d021e9f52fc1342784576927e76fdca6e`.
- Dòng 1 cũ: `BLOCKED 70bcc7952bf3f3d035b24d7ad407b8f71959ed2e270cc6de0a119ea3a6eb734f`. SHA-256 cũ `5ef9ce59e1d163ee30170bad02b656cdeb76ee72ba739a8c55910c359194f349` (6838 byte). Dựng trong RAM bằng dòng cũ + LF + nguyên byte dòng 2–60 gồm LF cuối; riêng phần 2–60 SHA-256 `baf2f0cb2791ffbad0b2aec869f487e93a6ac60467b9cd92121e5d7f0c61e92d`.
- QA-B mới `G/r2/b-qa.md` SHA-256 `9ef739d71b41d9d7637c912f09b24fe454b835fa960deeb6d159914facb8905b`. Bản cũ dựng như trên với dòng 2–210: 22888 byte, SHA đúng dòng 16. Ba PASS gốc A10/12 và review B7 (`G/r2/{a-review,a-qa,b-review}.md:1–3`) khớp từng SHA dòng 13–15. Review B dựng với dòng 2–38: 7214 byte, SHA đúng dòng 18 và `G/resume-plan.json:28–33`.

### Kiểm chứng đầu vào, không chạy lại probe

- `G/r2/b-review.md:46–58,116–146`: qua `mount`, ACK 4 được đọc sau abort khi 5 đang chờ, không mở khóa, S57 vẫn 5 input. ACK 5 đổi hint, S58 không phát lại, chỉ nhấn mới + S59 có I6. Đối chứng và lịch sử thuộc cùng một gate.
- `G/r2/b-qa.md:212–237,241–270`: task `003-qa-b-v2` worker8 đúng SHA v2; suite 108/108, P1 done=6, bad=[], CRB-1 một leave ACK, 0 state, peer closed/null; P2 1388 check, busy 0. Đối chiếu tĩnh SHA stdin :241 khớp. Hai tab chốt calls trước :131 (nhanh 6/3, lobby 20/19); giữ bom ACK lượt trước, lọc input từ mốc mới cho count, ACK và seq.
- Đủ `B-REVIEW-003-01` đến `06` và hai alias theo `G/repair-r2-plan.json:41–49`: 01 replay và `B-QA-003-2` back giữ Enter 410 ms +0/+0, mới +1/+1; 03 tick 11 +0/+0; 02 sau 49 × tick 9, 4999 còn mở, 5000 khóa, phím 6000 và poll muộn 8000 không mở, retry chỉ +1 state cùng ghế, tổng input mới 2/0 seq [1,2] đều ACK. 04 join 409 giữ draft, hủy create 0 state/leave; 05 replay reject giữ khung, phục hồi tick 0; 06 và `B-QA-003-1` hai cấu hình ghế: occupancy +1/+1, ready/hủy mỗi đổi +1/+1, poll trùng 0 ghi, giữ focus.

### Phép đo mới · Node v24.22.1 · đúng một lần từ gốc

`set -eo pipefail; timeout 60s node --test boomba/client/test/client.test.mjs boomba/client/test/runtime003.test.mjs`

**Exit 0 · PASS 38/38** · suites 0 · fail/skipped/todo/cancelled **0/0/0/0** · 633.502367 ms. Theo tên test thực chạy: `boomba/client/test/client.test.mjs:123–473` 14/14 gồm CRB-1 3/3 (:374,407,430); `boomba/client/test/runtime003.test.mjs:125–307` 8/8 và :335–711 regression 16/16 (02–03: 4, 04–05: 5, 01/06 và alias: 7). Không cộng số QA-B hay probe vào 38.

**Không drift.** `set -eo pipefail`, `sha256sum`, `timeout 60s python3 -B -` kiểm RAM; pipeline M/I/H `G/repair-r2-plan.json:21–30` và prior `G/manifest.json:404–408` đúng bốn SHA dòng 40–43. Inventory 146 file thường (61 + 59 + 26), không liên kết. `baseline.frozen_command` 141 file `f6ca3b91644331ce4f3ca1a59f8767b992ff20b14368824bd4181ab2ef2dae0e`. `find boomba -type f ! -path boomba/gates/003/r2/recheck.md -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum` trước/sau test: 145 file `7619a6f9c6c57efc826dd7f5f4e19dd5a3e6703a316fcb3c94741ce70a3646b9`. `manifest.json` và `local.md` còn đúng `blocked_before_sha256`.

Không có finding runtime9 trong hai tệp test. Không xác minh browser/AT thật; không thiếu nguồn cần Muse tra Internet/YouTube. Muse kiểm bàn giao và SHA rồi chuyển task 3 theo v2.
