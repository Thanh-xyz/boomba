READY 12abc80e925934b97019428d8c68a974a4f55457087b912e2fbcab7bcee6e2f6

worker11 · sync-003 · PROPOSE, chờ review/QA độc lập. `projectRoom` thuần cho JSON cùng lượt, nhập `resultView` thật, K03 false. Mốc null nhận poll đầu; đổi roster hợp lệ báo và khóa; mâu thuẫn giữ mốc hợp lệ, không mở lại terminal.

SHA-256 trước → sau (biên bản `boomba/gates/003/build/sync.md` NEW, ngoài D):
- `boomba/client/sync.mjs` NEW → fc76c8f845efcd051a93820b2f4c9d1a1be4c9b16c3425de5e1ca87c8f20b9fb
- `boomba/client/test/sync.test.mjs` NEW → 9978c4e8c417241372247ff0250ce8c23996708bbf2b7b510dee7b6c197c2faa

Node v24.22.1, từ gốc, exit 0 từng lệnh:
```
timeout 60s node --check boomba/client/sync.mjs
timeout 60s node --check boomba/client/test/sync.test.mjs
timeout 60s node --test boomba/client/test/sync.test.mjs boomba/next-002/projection/*.test.mjs boomba/next-001c/rooms/*.test.mjs
set -eo pipefail; printf '%s\0' boomba/client/sync.mjs boomba/client/test/sync.test.mjs | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum
```
75 đạt (14 mới, 16 projection, 45 rooms); fail/skip/todo/cancel 0. Đối chiếu classify/project cả hai ghế; true chỉ trong test đối chứng, không duyệt K03. Core thật create/step, fixture không phải runtime.

Nguồn local READ · SHA-256 toàn file; locator kỹ thuật dưới `boomba/` + giao kèo sync-003:
```
spec-001b/flows.md:41–55,159–170 D01–04 B01/05/07 1243da45e43242180bf8d09f6fe535e5f29e841644d483726a608588e21e1e71
gates/002/integration.md:33–53 4a3307f9cd28d57e48ba368d6c68a692f75e8876c2ebd0405c8a5c474290e89e
app/CONTRACT.md:3–26 e288dced063174471f740e5384b59bf9726998a6585cf4c782570649beafec24
client/HANDOFF.md:1–5 91197da3ef5019e1633b7960cb675bf5480612332bb99d54617d0c974f80ba1c
server/HANDOFF.md:1–5 d220cf3c04243d223074667493df4b24511d2c7a494662ca298cc7c6bebda1ac
core/HANDOFF.md:1–5 28301e01e5aeb1d760cd61fd51b269588c7123260b068c8f0d14ecc7ade708f6
core/index.mjs:24,107,124–125 5c1b21bd08d27c43e03765c8bb4eea2cde2515ac7b7306383d698e00d2ad5210
next-001c/client/HANDOFF.md:1–12 1944e3e1772898b71a707c47e76ceb68d42a6cd4842d8dfb5ece1090f289f2a3
next-001c/client/result.mjs#resultView 724aee3d37be2accbb6b1d98e6a97333dc8a1dda6124d92103f20b01f4d5d1c3
next-001c/rooms/HANDOFF.md:1–12 3839707001cd48251dd527c23e14809c613d3b967811cef0fedca4574a18982e
next-001c/rooms/transition.mjs#classify 5a2495839048f67bf71dbd3735b96be42dd7b09c693e9e402baffd244043b2f6
next-002/projection/HANDOFF.md:1–12 f165684da4c8eb50767bdf6fb23912b19c24dd7c2308e46b8dd60f2a3f74115f
next-002/projection/project.mjs#project c68ca248535ab4469fea301f9b0433dc61f2889199ce526245fd1d14ee199841
```

Nguồn nghiên cứu dẫn xuất (quyền tái sử dụng UNKNOWN, không lấy tài sản):
- `docs/research/feature-evidence-matrix.md:20–35` 6381a1220736e9e94b10e45318b79bed18bd4ee4bd6f3381d32bf2995ed62c84 — có hình phòng chờ, không xác lập giao thức.
- `docs/research/gameplay-events-r4.md:7–48` = `reports/Giải mã diễn biến trận Boom Bá.md` e92600da4b5db608a65080eaee6a84f625eb78662475b4a9e2e778c17d10b10a (một nguồn). Ghi chú cùng nhóm `research_notes/Giải mã diễn biến trận Boom Bá/` dòng 1–7:
  - A-bombs.md 2abab2540d8680979c158e86735cacdda66b916194ef753b62b0f53321eaefc7
  - B-endgame.md 7569bf023f050b469ba6c8d9d7799dcb4d00f4f7979ddbce796a9a3d93a98c69
  - C-rescue.md b243ee75b5b8f70d842d619339916bcbb36f3883ecd20e34f48377859a066166

Mẫu không liên tục (Cường Trịnh hkW80JDeLAA 00:18–26, đăng 28/05/2018 UTC+7, không phải ngày bản dựng); độ tin cậy thấp cho cơ chế cứu và xử hòa vì thiếu thao tác và đoạn qua 0. Lịch sử 2018 UNKNOWN; ghế/ready, tầm, ngòi, dây chuyền, vật phẩm, hòa là local/suy luận. Không thêm kẹt/cứu, kinh tế, thưởng. Muse nếu cần xác minh lịch sử: có đoạn liên tục đúng bản cho thao tác cứu và kết quả qua 0 không?

Giới hạn: kiểm envelope như 001c, không toàn schema core. Lớp gọi lọc yêu cầu cũ, quản lý focus và chống lặp cảnh báo. Chưa tích hợp HTTP/UI; chuyển gate 003 kiểm hai tab, đổi ready, over tab chậm và retry.
