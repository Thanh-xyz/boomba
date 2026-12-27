READY cf1211f64a4a1002537f908ddeeded7ae1c2928c4e19ed83ac592c019596b0c8

**worker9 · runtime-003 · 2026-12-26 · READ/PROPOSE** — bàn giao phần độc lập, chờ review/QA. Giao kèo 003 cố định trong task thay cho CONTRACT/HTML và module đang viết song song.

## Phạm vi và SHA-256 nguyên byte

| File dưới `boomba/` | Trước | Sau |
|---|---|---|
| `client/main.mjs` | `12b75e9c0da19e78606d100a951f71d8714293625a6dda492d0567e0b62df2c3` | `7d389267c7b3cd219ef54a8fdff16f3ed86be76ddce7a94b7ce03cd87e8ec96f` |
| `client/test/client.test.mjs` | `e62611468933aafae3e39e6aff3dc050ed3bdbdd24687f9eda65afe697d23f77` | `d6bbb5aa681545010e61f17cb03aa3c7ac211aec0d6644c4394cf4c5888559ef` |
| `client/test/runtime003.test.mjs` | NEW | `b25d408410340ab12a2c1ad666f4f0eeed0b6072fb5ed132e17cba290c70b8dd` |
| `gates/003/build/runtime.md` | NEW | biên bản này, loại khỏi D và tự băm |

`main.mjs:1–89,107–185,197–265,297–389,390–cuối`: giữ draw, mount và tự mount; nối intent, resultView (K03 tắt), projectRoom, HUD, reset luyện tập. Local, nhanh, lobby chọn ghế/toggle theo snapshot; mỗi lượt đồng bộ hủy poll/ACK cũ, giữ mốc seq/tick. Rời khi join trễ chỉ dọn membership hợp lệ; over không leave để tab chậm còn đọc được.

## Hồi quy và kiểm tra tác giả

| `client.test.mjs` | Cũ → mới và kiểm bù |
|---|---|
| 158,231,291 · D01 | Giữ hướng lặp → idle hoặc nhấn mới. Vẫn kiểm 2 seq, cùng tick không gửi 2 lần. Trong 300 ms chờ ACK chỉ thêm một poll đang chờ, không thêm input; tiếp tục kiểm 409 cuối trận. |
| 203,262,291,348 · D04/K03 | Đọc thắng/hòa trên UI → đúng chuỗi chưa xác định. Đo riêng core thật `[0,1,null]` ở 203 và `runtime003:298`; true/false chỉ so hàm thuần, không duyệt K03. Replay phòng tự tạo → menu, kiểm không thêm POST, chủ động tạo mới, seq lại từ 1. |
| 320,348 · D01/D04 | Lỗi tự rời → kiểm khóa, dừng timer, có retry, chủ động back rồi vẫn kiểm lỗi/menu/leave. |
| 374,407,430,453,473 | Giữ 3 CRB-1 và hồi quy phản hồi trễ. So sâu POST không in membership khi sai; chờ dọn deadline leave sau pagehide. |

Từ gốc, Node v24.22.1, không HTTP. `timeout 60s node --check <file>` mỗi ESM trên: 3/3 exit 0. `grep -c` xác nhận 14 ca cũ (3 CRB-1) + 8 mới. `python3 -B -` stdin kiểm whitespace, không console, main không `node:`/bật K03: exit 0.

`timeout 60s node --input-type=module -` stdin → `node:module.registerHooks({resolve})` chỉ cho parent `client/main.mjs` và đúng ba import `./{sync,hud,practice}.mjs`, rồi `await import('./boomba/client/test/runtime003.test.mjs')`. **Exit 0, 8/8 đạt; fail/skip/todo/cancel 0/0/0/0** (116,166,192,218,236,264,282,298). DOM và transport giả; timer giả dọn khi kết thúc. Hook tạm trong bộ nhớ: projection 002 cờ false, mô phỏng accept lần đầu và khi lobby thay đổi; HUD đánh dấu có state/lobby, practice kiểm root/draw và trả reset. Không phải kiểm schema sync, UI hay tích hợp thật. Không nạp HTML và không chạy 14 ca cũ trước barrier.

`set -eo pipefail; printf '%s\0' boomba/client/main.mjs boomba/client/test/client.test.mjs boomba/client/test/runtime003.test.mjs | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum` → exit 0, D dòng đầu.

## Căn cứ đọc nội bộ

- `spec-001b/flows.md:41–55,84–91,100–138,144–170` K01–03, D01–04, T22/33–45, B02–04; `gates/002/integration.md:33–53` CRB-1, mốc 14. HANDOFF dưới `boomba/`: app:5, client:5–13, server:10–16, core:9–16; next-001c/client:7–17, rooms:7–20; next-002/intent:9–22, projection:7–11, drill:7–9. Đối chiếu `core/index.mjs:24–31,107–129`, `next-001c/{client/result:16–56,rooms/transition:19–31}`, `next-002/{intent/intent:4–46,projection/project:5–19}` (ESM); transition/project chỉ làm căn cứ, không import trình duyệt.
- M `docs/research/feature-evidence-matrix.md:20–35`: khá chắc hình hướng/tia, không chốt điều khiển hay luật. R `docs/research/gameplay-events-r4.md:7–48` và `reports/Giải mã diễn biến trận Boom Bá.md` trùng byte, **một** báo cáo. A/B/C `research_notes/Giải mã diễn biến trận Boom Bá/{A-bombs,B-endgame,C-rescue}.md:1–7` là ghi chú liên quan, không cộng nguồn. A/R:28–35 HA YEN 2017 vật–tia theo mẫu, không đo ngòi; B/R:39–46 tai phan 12/06/2018 HUD 0:05, chưa thấy qua 0; C/R:11–20 Cường Trịnh 28/05/2018 hai lượt cùng clip, có mô tả trở lại nhưng không thấy thao tác cứu. Tin cậy vừa cho mô tả mẫu, thấp cho luật. Mẫu không liên tục, ngày đăng không phải ngày quay/build; instant, lịch sử 2018 và quyền tái sử dụng UNKNOWN. Chỉ code/hình dự án; ghế, ready, tầm, ngòi, dây chuyền, đồ và hòa là local/suy luận. Không thêm kẹt/cứu, kinh tế hay thưởng.

SHA-256 đầu vào cục bộ (tệp, không băm media):

```text
M           6381a1220736e9e94b10e45318b79bed18bd4ee4bd6f3381d32bf2995ed62c84
R/report    e92600da4b5db608a65080eaee6a84f625eb78662475b4a9e2e778c17d10b10a
A           2abab2540d8680979c158e86735cacdda66b916194ef753b62b0f53321eaefc7
B           7569bf023f050b469ba6c8d9d7799dcb4d00f4f7979ddbce796a9a3d93a98c69
C           b243ee75b5b8f70d842d619339916bcbb36f3883ecd20e34f48377859a066166
flows       1243da45e43242180bf8d09f6fe535e5f29e841644d483726a608588e21e1e71
integration 4a3307f9cd28d57e48ba368d6c68a692f75e8876c2ebd0405c8a5c474290e89e
app/H       5548a656fc81f25060c78fd9149b84e1cce855f232039abc643451eabb6f94d9
client/H    91197da3ef5019e1633b7960cb675bf5480612332bb99d54617d0c974f80ba1c
server/H    d220cf3c04243d223074667493df4b24511d2c7a494662ca298cc7c6bebda1ac
core/H      28301e01e5aeb1d760cd61fd51b269588c7123260b068c8f0d14ecc7ade708f6
001c/client 1944e3e1772898b71a707c47e76ceb68d42a6cd4842d8dfb5ece1090f289f2a3
001c/rooms  3839707001cd48251dd527c23e14809c613d3b967811cef0fedca4574a18982e
002/intent  a228c93d72a1c90a022669bc793a7ddf5ec6244a27bc12b672ec8719f5c399c4
002/proj    f165684da4c8eb50767bdf6fb23912b19c24dd7c2308e46b8dd60f2a3f74115f
002/drill   b1004562137bab53599405c0de406f5767dddefd4196e6560b30fbf111a8e3c2
core ESM    5c1b21bd08d27c43e03765c8bb4eea2cde2515ac7b7306383d698e00d2ad5210
result      724aee3d37be2accbb6b1d98e6a97333dc8a1dda6124d92103f20b01f4d5d1c3
transition  5a2495839048f67bf71dbd3735b96be42dd7b09c693e9e402baffd244043b2f6
intent      817ed62af1a6dc91c401388f38deeff8b13fc3bed7cfdb928deb6dd575021383
project     c68ca248535ab4469fea301f9b0433dc61f2889199ce526245fd1d14ee199841
```

**Tiếp:** gate độc lập chạy `timeout 60s node --test boomba/client/test/*.test.mjs` không hook và kiểm hai tab thật, focus, roster/HUD, reset luyện tập, over tab chậm, cleanup. Chỉ loopback; ghế không xác thực, timeout/mất phản hồi không bảo đảm dọn phía máy chủ. **Muse** (chưa tra Internet/YouTube): có tư liệu hợp quyền gắn build cho thao tác ready/rời, đoạn liền qua HUD 0 tới kết quả và tiếp xúc cứu cùng nhân vật không?
