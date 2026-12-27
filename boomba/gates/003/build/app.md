READY a07a8403487e1952e5b47eab1a49f382d61b0ba3e82b6a2414294fd840b1ae15

**worker8 · app-003 · kiểm tra tác giả, chờ review/QA độc lập.** `boomba/app/start.mjs:5–17` thêm đúng 7 GET (tổng 11); không đổi chuyển `/api/*`, CLI, loopback hay timer 100 ms. `CONTRACT.md:43+` tách 003 khỏi 001; `README.md:5–37` hướng dẫn chạy và kiểm. `test/assets003.test.mjs:15–29,43,64` kiểm ánh xạ/MIME, 404/HEAD và 3 POST nguyên byte, đóng app trong `finally`.

## Kiểm tra từ gốc · Node v24.22.1

- `timeout 60s node --check boomba/app/start.mjs` và `timeout 60s node --check boomba/app/test/assets003.test.mjs`: mỗi lệnh exit 0.
- `timeout 60s node --test boomba/app/test/start.test.mjs boomba/app/test/assets003.test.mjs`: exit 0, 10/10 (7 cũ + 3 mới), fail/skipped/todo/cancelled 0. Chỉ xuất tổng số. HTTP 127.0.0.1 cổng 0, test cũ còn kiểm dùng lại cổng được cấp; core/server/readAsset giả.
- `timeout 60s python3 -B -` (stdin, UTF-8/LF/khoảng trắng): exit 0, 4/4. `set -eo pipefail; printf '%s\0' boomba/app/{start.mjs,CONTRACT.md,README.md,test/assets003.test.mjs} | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum`: exit 0, D dòng đầu. Biên bản `boomba/gates/003/build/app.md` NEW, ngoài D.

| `boomba/app/` | SHA-256 trước | SHA-256 sau |
| --- | --- | --- |
| `start.mjs` | `09b8781ed2fe60b7c407bc9318f49cd74f2a397ee9663d14227ee9d4c2778176` | `ee2d881c3931796ed60beb718eabc1fb9c9071532105895881d739f9b7c60df9` |
| `CONTRACT.md` | `e288dced063174471f740e5384b59bf9726998a6585cf4c782570649beafec24` | `8ae793c9400b74db5f5025d61c77d1c379b29a6edd6eeac2adb878eb988c4e5b` |
| `README.md` | `223d7c1c5820a9759cf280d138ba6a8e5f40585c2362349fe3c049ca949b02f4` | `0d7307878f300f1d7debf93a0bc619a873a3cb5112ea226bee35f2ae4178a0e3` |
| `test/assets003.test.mjs` | NEW | `157e8eb52a70081a37443aa962665e2eed3a1f4aeb69f2cd0092c608fbd0e45f` |

## READ/PROPOSE · căn cứ, không suy luật từ mẫu

Giao kèo app-003 trong prompt ưu tiên hơn hướng dẫn 001: D01 nhấn mới thay giữ hướng; D04/K03 tắt, không diễn giải `winner` kể cả khi có test bật; `leave` đóng phòng, tránh rời sớm khi `over`, lượt mới qua menu. Gate 002 chỉ xác nhận 4 GET ở bản cũ. SHA-256 dưới đây tính trên toàn byte file local:

| Nguồn kỹ thuật dưới `boomba/` | SHA-256 |
| --- | --- |
| `spec-001b/flows.md:41–55,84–86,100–104,121–127,144–147,163–170` K01–03, D01–04, B01–08 | `1243da45e43242180bf8d09f6fe535e5f29e841644d483726a608588e21e1e71` |
| `gates/002/integration.md:33–53` | `4a3307f9cd28d57e48ba368d6c68a692f75e8876c2ebd0405c8a5c474290e89e` |
| `app/HANDOFF.md:3–25` | `5548a656fc81f25060c78fd9149b84e1cce855f232039abc643451eabb6f94d9` |
| `app/test/start.test.mjs:26–124` | `d054d581fe296515579a43426d615b5d9a895aa3b77f3c57af507076e963420e` |
| `server/HANDOFF.md:5–16` | `d220cf3c04243d223074667493df4b24511d2c7a494662ca298cc7c6bebda1ac` |
| `client/HANDOFF.md:24–34` | `91197da3ef5019e1633b7960cb675bf5480612332bb99d54617d0c974f80ba1c` |
| `core/HANDOFF.md:36–44` | `28301e01e5aeb1d760cd61fd51b269588c7123260b068c8f0d14ecc7ade708f6` |

| Tư liệu dẫn xuất, `T` = `Giải mã diễn biến trận Boom Bá` | SHA-256 |
| --- | --- |
| M `docs/research/feature-evidence-matrix.md:20–35` | `6381a1220736e9e94b10e45318b79bed18bd4ee4bd6f3381d32bf2995ed62c84` |
| R4 `docs/research/gameplay-events-r4.md` = `reports/T.md:7–48`, một nguồn | `e92600da4b5db608a65080eaee6a84f625eb78662475b4a9e2e778c17d10b10a` |
| A `research_notes/T/A-bombs.md:1–7` | `2abab2540d8680979c158e86735cacdda66b916194ef753b62b0f53321eaefc7` |
| B `research_notes/T/B-endgame.md:1–7` | `7569bf023f050b469ba6c8d9d7799dcb4d00f4f7979ddbce796a9a3d93a98c69` |
| C `research_notes/T/C-rescue.md:1–7` | `b243ee75b5b8f70d842d619339916bcbb36f3883ecd20e34f48377859a066166` |

M:26–35 và R4:24–35/A mô tả vị trí tia, không đo ngòi; R4:39–46/B chưa thấy qua 0; R4:11–20/C có bóng rồi người trở lại, không thấy thao tác cứu. Cùng cảnh không tính thêm nguồn. Mẫu ≠ liên tục, mốc phát ≠ HUD; `28/05/2018` UTC+7 (Cường Trịnh) là ngày đăng, không có giờ UTC hay bản chạy. Tin cậy thấp cho suy luật 2018: UNKNOWN. Ghế/ready, tầm, ngòi, dây chuyền, vật phẩm và hòa chỉ là quy ước local. Không thêm kẹt/cứu, kinh tế, thưởng. Quyền tái dùng media UNKNOWN, không lấy hoặc sao chép.

**Rủi ro và tiếp:** fixture không xác nhận runtime. Sau barrier, QA độc lập kiểm GET 11 file thật theo byte/MIME, đồ thị ESM, suite loopback và hai tab (ready/hủy, focus, tab chậm nhận over). Không xác thực ghế. **Muse:** không thiếu nguồn kỹ thuật; nếu xét lịch sử, có đoạn liền hình rõ bản Việt 2018 từ chọn ghế đến vào trận, thao tác cứu hoặc HUD qua 0 đến bảng kết quả không?
