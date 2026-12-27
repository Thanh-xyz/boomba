READY

003-manifest-ready · 003-manifest-pr · worker11 · 2026-12-27 · READ/PROPOSE · local-only. Tổng hợp biên bản, không ký sync hay thay verdict. G = `boomba/gates/003`.

SHA-256 `G/manifest.json`: `6ca68bdc98d6ad0f5465819e88a1afa79149fc7ab390bcd89b8b8b8d3f629798`

**4/4 PASS và recheck PASS cùng M2.** `missing=[]`. Không còn lỗi mở trong phạm vi 2 ID A, 6 ID B và 2 alias. Không tính lại các gate lịch sử.

| Gate (đường dẫn dưới G) | Worker | Kết quả báo cáo |
|---|---|---|
| build/*.md:1 | server7/app8/runtime9/HUD10/sync11/practice12 | 6 READY theo D, 17 SHA gốc |
| r1/*.md:1 | A10/12, B7/8 | Lịch sử M0: 2 BLOCKED A, 2 FINDINGS B |
| fix/sync-ui.md:22–31 → recovery.md:22–33 → controls.md:35–78 | 9 | 3 FIXED, suite tác giả 59/59 → 64/64 → 71/71; không thay review |
| r2/a-review.md:3–16,64 | 10 | PASS M2, 003-R1-A-REVIEW-01: hash tĩnh, 44/44, probe 1/1, 204 POST, 11 GET + 4 ngoài danh sách |
| r2/a-qa.md:3–57 | 12 | PASS M2, A-QA-003-01: lịch R17 chỉ sửa stdin; 144/144, 2 probe exit 0, 10/10 (5/5), 1422 cặp tiến ngoài t0/99 ms, 0 lệch, GET 11/11, 9 tĩnh + 1 động, 4/4 404 |
| r2/b-review.md:1–26,40–58 | 7 | PASS M2, 71/71, P1/P2, P3 T18/S08 và B02; một gate |
| r2/b-qa.md:212–237,241–270 | 8 | PASS M2 v2, 108/108; P1 done=6, checks=525, bad=[], CRB-1 join trễ → 1 leave ACK 200, 0 state, peer closed/null; P2 9 tab, 1388 check, 166 POST, busy 0. Cả ba exit 0 |
| r2/recheck.md:62–82 | 12 | PASS M2 v2, chỉ runtime9, 38/38 = 14 client (3 CRB-1) + 8 runtime + 16 regression |

Node v24.22.1 theo biên bản r2, lệnh suite/probe tại các dòng trên. Các suite r2 đã chạy exit 0, fail/skip/todo/cancel = 0/0/0/0. Không cộng suite; worker11 không chạy test/probe hay đo lại A.

**Review B**: dựng trong RAM dòng `BLOCKED <M2>` + LF và nguyên byte dòng 2–38 gồm LF cuối, 7214 byte, SHA `57f467bdcf170c2497ede3b24600649b4e8da1e114e7059d4d2a82e7bdae6b2a` đúng resume; sau phụ lục SHA `30b71568539bb62133e960ff03c87a607566a4e40b2a75919eac6b2e21aef673`. B02 (`boomba/spec-001b/flows.md:164`, `r2/b-review.md:46–58,65–146,154`): mount/core thật, DOM/timer/transport giả, exit 0. I1–4, abort I4 ở 5000 ms và khóa; retry chỉ state cùng ghế, tick lùi không mở, S54 hợp lệ, nhấn mới + S56 gửi I5. Giữ I5, A4 ok:true thực resolve sau abort, JSON một lần và flush: sân/tick 56/HUD/chờ không đổi, không lặp I4, phím + S57 vẫn 0 I6. A5 không đổi sân, S58 không gửi; nhấn mới + S59 đúng một I6, S60 vẫn tổng 6.

### QA-B và recheck hiện hành

Theo `qa-pr-plan-v2.json:26–30,36,59`, dựng cùng cách như review B với dòng 2–210 QA-B (22888 byte, SHA `3f44a5bb17e46ca6a5e0e2449cfa57f27cba8dd73cf0bbffa513e037cca3d728`) và 2–60 recheck (6838 byte, SHA `5ef9ce59e1d163ee30170bad02b656cdeb76ee72ba739a8c55910c359194f349`). Lỗi đếm bom xuyên lượt chỉ thuộc bản cũ. `003-qa-b-v2` và `003-runtime-recheck-v2` dẫn đúng SHA v2 ở `r2/b-qa.md:216` và `r2/recheck.md:66`; `:68` dẫn đúng QA-B mới `9ef739d71b41d9d7637c912f09b24fe454b835fa960deeb6d159914facb8905b`.

| ID runtime9 | QA8 PASS, delta theo lượt tại r2/b-qa.md:230–237,241 |
|---|---|
| B-REVIEW-003-01 | :230 replay nhanh 6/3, giữ Enter 410 ms +0/+0, mới +1/+1 |
| B-QA-003-2 → 01 | :231 back lobby P1 +0 create, P2 20/19, repeat +0/+0, mới +1/+1 |
| B-REVIEW-003-02 | :232 49 tick lùi, 4999 ms còn chơi, 5000 khóa; phím và poll muộn +0, retry +1 state cùng ghế, input mới 2/0 seq [1,2] đều ACK |
| B-REVIEW-003-03 | :233 hiện lại, repeat + tick 11 input 0/0 từ 6/3, không tính bom ACK cũ |
| B-REVIEW-003-04 | :234 hai chế độ 409 giữ draft/focus, hủy create 0 state/leave |
| B-REVIEW-003-05 | :235 replay reject giữ khung, phục hồi tick 0, 0 POST |
| B-REVIEW-003-06 | :236 cả hai cấu hình occupancy và mỗi bật/hủy +1/+1, mỗi phòng 20 poll trùng 0 ghi |
| B-QA-003-1 → 06 | :237 P1 peer +1; P2 chặn repeat, giữ focus ready/back, aria-pressed đúng sau ACK |

Muse kiểm acceptance, SHA hai đầu ra, phạm vi và plan không đổi trước khi giao worker12 kiểm độc lập. Không Git, mạng hay phát hành ở bước này.

### Đối chiếu cục bộ

Từ gốc, kiểm `manifest-pr-plan.json:baseline.before_worker11` trước ghi. `baseline.frozen_command` và `python3 -B -` theo `repair-r2-plan.json:21–38`: 147 file thường = 61 sản phẩm + 59 gate cũ + 27 G (7 plan, 18 biên bản và hai đầu ra). Frozen 144 khớp; SHA tổng 145 file ngoài writes `e694785aabc0a435d42232a4f2294a511b5ed2a6c7647431dd2cba341b367e68`.

1. Lấy `owners.files` làm chuẩn. Đọc cặp path và cột sau cùng hàng tại `build/app.md:11–16`, `hud.md:9–16`, `runtime.md:7–12` (loại dòng tự dẫn biên bản ngoài D). Ghép đúng một lần tiền tố tiêu đề tương ứng `boomba/app/`, `boomba/client/`, `boomba/` vào path tương đối. App giữ nguyên `start.mjs`, `CONTRACT.md`, `README.md`, `test/assets003.test.mjs` (4/4). Với `server.md:9–10`, `sync.md:6–7`, `practice.md:10–11` giữ nguyên path đầy đủ và lấy SHA sau mũi tên. Bác bỏ dòng mơ hồ, path ngoài danh sách, trùng, thiếu, thừa hoặc sai cặp; không dò basename hay SHA rời.
2. So 17/17 cặp với `owners.build_sha256`. Băm SHA-256 các dòng `sha256␠␠path` kết thúc LF, xếp path theo byte; so 6 D gốc với READY và 6 D hiện tại với đĩa. Dựng M0 từ 59 SHA cố định và hai SHA build `boomba/client/{main.mjs,test/runtime003.test.mjs}`. Thay đúng hai cặp theo từng FIXED trong bảng gate, tính lại M toàn bộ và D runtime ở cả hai đầu, so `delta` và đầu vào bước sau tới M2. Giữ 15/17 SHA và 5/6 D.

```text
M0 12d7bb6fb42c50dbab75d9a89ae24a6a453763592e67046a23c8497bb1b440dd
M2 70bcc7952bf3f3d035b24d7ad407b8f71959ed2e270cc6de0a119ea3a6eb734f
I  df5f8820f00d859eb07570f640cb6961e4d79c2ad2bde8100a5b236974bcab35
H  01c64941e4262523581a15de26bf3450bbc528522917a50fa3292dc764741ffe
59 091af3113f404857c1853126f9c57ee961a4ee1b334149cbb75dc0d9cc3b4ece
```

Kiểm cuối: `python3 -B -m json.tool boomba/gates/003/manifest.json >/dev/null`, rồi `python3 -B -` đọc độc lập từ đĩa, đối chiếu danh sách, SHA, owner, verdict, lịch sử, SHA manifest ở trên và chỉ hai file đổi. Exit và SHA hai đầu ra bàn giao riêng.

Giới hạn: loopback không đại diện mạng thực; DOM mô phỏng, browser/AT chưa đo. K03 tắt. Theo `r1/a-qa.md:39–53`, `r1/b-qa.md:43–47`, `build/runtime.md:33–54`, không đếm lại report/cùng clip; ngày đăng không xác nhận phiên bản, luật lịch sử và quyền media UNKNOWN. Không cần Muse tra Internet/YouTube cho gate kỹ thuật này.
