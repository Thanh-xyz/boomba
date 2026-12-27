READY d58aff11a164ab410e64139e49bb820ee8ec5e0b08f6f7812d1dc544bd5cd614

worker7 · server-003 · 2026-12-26 · Bàn giao tác giả, chờ review/QA độc lập.

**Kết quả.** Theo giao kèo 003 trong task, `boomba/server/index.mjs:5–22,51–119` giữ phòng nhanh 001, chung bộ cấp ID nhưng tách join. Chỉ lobby waiting có occupied/ready; hai ghế chọn được, ready đặt/hủy, không nhận input hay step khi chờ. Không có await giữa kiểm tra và ghi ghế. Ready cuối gọi `create(1)` trước khi đổi pha, lỗi 500 giữ cờ cũ (:36–49). Leave đóng cả phòng, idle 600 tick và close theo 001 (:120–149). Không tự leave khi over.

**SHA-256 trước → sau** (byte file; biên bản này NEW, ngoài D):

- `boomba/server/index.mjs` `765bfe30bf13160a5eb35e961d8627948120b7d9ac8c5898344d4685d4912c56` → `f0c45f98f7f7a68d4c536b584cbd056b58311e776d01f718448bfa95bac53cc9`
- `boomba/server/test/lobby.test.mjs` NEW → `b15c327f54d36962a457a85c068d74506e1423c9983e94abb3f255d2b1bbd8f3`
- `set -eo pipefail; printf '%s\0' boomba/server/index.mjs boomba/server/test/lobby.test.mjs | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum` → exit 0, D dòng đầu.

**Kiểm tra** Node v24.22.1, giữ exit của Node, lọc đầu ra chỉ thống kê, không in mã phòng:

- `timeout 60s node --check boomba/server/index.mjs` và `timeout 60s node --check boomba/server/test/lobby.test.mjs` → mỗi lệnh exit 0.
- `timeout 60s node --test boomba/server/test/*.test.mjs` → exit 0; **19/19** (8 cũ + 11 mới), fail/skip/todo/cancelled 0. Test mới :12–71 HTTP 127.0.0.1 port 0, finally đóng, tick thủ công, core fixture; :73–196 hai thứ tự ghế, tranh ghế, hủy/trùng/đồng thời, lỗi create, lẫn loại, schema/MIME/size; :197–284 seq, cách ly, tab đọc over muộn, leave, expiry, close.

**Nguồn READ/PROPOSE.** Tin cậy cao cho hợp đồng local, không suy giao thức lịch sử. Locator và SHA-256 toàn file đọc tại chỗ (đường kỹ thuật dưới `boomba/`):

```text
app/CONTRACT.md:7–30,41 e288dced063174471f740e5384b59bf9726998a6585cf4c782570649beafec24
server/HANDOFF.md:5–16 d220cf3c04243d223074667493df4b24511d2c7a494662ca298cc7c6bebda1ac
app/HANDOFF.md:5,30 5548a656fc81f25060c78fd9149b84e1cce855f232039abc643451eabb6f94d9
client/HANDOFF.md:32–34 91197da3ef5019e1633b7960cb675bf5480612332bb99d54617d0c974f80ba1c
core/HANDOFF.md:40–44 28301e01e5aeb1d760cd61fd51b269588c7123260b068c8f0d14ecc7ade708f6
core/index.mjs:24–31,107–129 5c1b21bd08d27c43e03765c8bb4eea2cde2515ac7b7306383d698e00d2ad5210
server/test/rooms.test.mjs:46–141 358963d0a5655dc284f1a8834edc01470a59116bd7929ef0926099e5a3014f47
server/test/lifecycle.test.mjs:40–97 cecd96c0dac19418d407ef5c39b10404c33a2d9c485bbf4ddb84cc7220fccad7
spec-001b/flows.md:41–55,T17–18,T23–31,T46–57,B01,B05–06 1243da45e43242180bf8d09f6fe535e5f29e841644d483726a608588e21e1e71
gates/002/integration.md:33–53 (mốc 8 test cũ) 4a3307f9cd28d57e48ba368d6c68a692f75e8876c2ebd0405c8a5c474290e89e
docs/research/feature-evidence-matrix.md:20–35 6381a1220736e9e94b10e45318b79bed18bd4ee4bd6f3381d32bf2995ed62c84
docs/research/gameplay-events-r4.md = reports/Giải mã diễn biến trận Boom Bá.md:7–48 e92600da4b5db608a65080eaee6a84f625eb78662475b4a9e2e778c17d10b10a
research_notes/Giải mã diễn biến trận Boom Bá/A-bombs.md:1–7 2abab2540d8680979c158e86735cacdda66b916194ef753b62b0f53321eaefc7
research_notes/Giải mã diễn biến trận Boom Bá/B-endgame.md:1–7 7569bf023f050b469ba6c8d9d7799dcb4d00f4f7979ddbce796a9a3d93a98c69
research_notes/Giải mã diễn biến trận Boom Bá/C-rescue.md:1–7 b243ee75b5b8f70d842d619339916bcbb36f3883ecd20e34f48377859a066166
```

Matrix :35 và flows O03–04 chỉ hỗ trợ hình/nhãn chờ, chưa chứng minh phòng riêng. R4 và report trùng byte, tính một nguồn; A/B/C là ghi chú cùng nghiên cứu. R4 :7,15–20,35,41–46: mẫu không liên tục, mốc phát khác HUD; `28/05/2018` UTC+7 (Cường Trịnh) là ngày đăng, không phải ngày quay/bản chạy. Lịch sử 2018 và quyền tái dùng media UNKNOWN. Ghế/ready, tầm, ngòi, dây chuyền, vật phẩm và hòa là local/suy luận. Không thêm kẹt/cứu, kinh tế, thưởng hay bật K03.

**Rủi ro / tiếp theo.** Ghế không xác thực, chỉ loopback tin cậy; poll có thể giữ phòng lâu. Chuyển D cho review/QA độc lập và gate tích hợp app/core thật 100 ms, hai tab, đặc biệt tránh leave sớm làm mất over. Chưa kiểm browser hay tích hợp; fixture không phải runtime. **Muse** (không chặn local): có tài liệu chính chủ hoặc YouTube liền hình rõ bản 2018 cho thấy chọn ghế, bật/hủy sẵn sàng, rời phòng và kết quả cả hai bên không?
