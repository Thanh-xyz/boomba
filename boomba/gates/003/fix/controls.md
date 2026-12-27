FIXED 70bcc7952bf3f3d035b24d7ad407b8f71959ed2e270cc6de0a119ea3a6eb734f

**fix-003-controls · worker9 · 2026-12-26 · READ/PROPOSE**. G = `boomba/gates/003`. Chỉ đề nghị kiểm, không đóng ID. Đầu vào: worker9 `G/fix/sync-ui.md:1–36` FIXED (59/59) → worker9 `G/fix/recovery.md:1–38,45` FIXED (64/64). Chỉ sửa `boomba/client/main.mjs`, `boomba/client/test/runtime003.test.mjs` và tạo `G/fix/controls.md` ngoài M/I/H/D.

## Phạm vi và số đo tác giả

- **B-REVIEW-003-01 = B-QA-003-2 · FIXED đề nghị kiểm.** `main.mjs:87,175–191,484–508`: ngăn mặc định của Enter lặp ở lựa chọn mở lượt, form nhanh và nút sẵn sàng. Không dùng hạn chờ sau chuyển focus, không chặn click, Enter mới hay Tab. Không thay logic phím sân và luyện.
- **B-REVIEW-003-06 = B-QA-003-1 · FIXED đề nghị kiểm.** `main.mjs:147–156,305–353,379,395–414,430–450`: khi `projectRoom` trả `announce`, so ghế với snapshot trước, gộp thay đổi của cùng snapshot vào một lần ghi `#status` có sẵn. Khi xác nhận ready, giữ nút tại focus, khóa gửi trùng bằng cờ và `aria-disabled`, báo đang chờ qua hint, không công bố trước snapshot. Không thêm vùng live, không đổi HTML hay HUD. Chỉ báo các thay đổi quan sát được qua poll, không suy các bước trung gian bị bỏ lỡ.

### 6 finding + 2 alias → test:dòng trên M2

`R` = `boomba/client/test/runtime003.test.mjs`. Cột r1 tính từ `G/r1/`. Bốn ID 02–05 là hồi quy đã có từ hai phiên trước, không sửa lại. Hai alias là biến thể của cùng lỗi, không cộng thành finding mới.

| ID | Nguồn r1 | Test:dòng | Quan sát trong suite |
|---|---|---|---|
| B-REVIEW-003-01 | b-review.md:11,29 | R:602–642,659–678 | Nhanh over → Enter replay → focus create, 0 leave, create giữ ở 1. Join nhanh và lobby: 0 join thêm kể cả điền lại mã, Enter mới mới gửi. |
| B-QA-003-2 | b-qa.md:8,111–114,202–208 | R:602–629,644–657,680–708 | Lobby chờ → Enter back → focus hostLobby, đúng 1 leave. Repeat 410 và 820 ms vẫn menu, 0 tạo/join/khởi động thêm. Click mới tạo; local không khởi động lần 2 đến nhấn mới. Tab không bị chặn, Enter trận bomb rồi idle, luyện 1 bước. |
| B-REVIEW-003-02 | b-review.md:12 | R:335–385,387–421,423–441 | 49 poll lùi, hủy poll treo ở 5000 ms, KeyD 6000 và trả 13 ở 8000 không phát input. Retry giữ tick/seq; 61 waiting hợp lệ không khóa. |
| B-REVIEW-003-03 | b-review.md:13 | R:443–481 | Ẩn/hiện ở 10: sân và HUD ẩn, bỏ lệnh, chỉ mở sau xác nhận lại, cần nhấn mới. |
| B-REVIEW-003-04 | b-review.md:14 | R:483–519,521–553 | Nhanh và lobby: 409 giữ mã và focus ô, sửa được; bỏ chờ create có cảnh báo, 200 muộn không state/leave, lỗi cũ không đổi lượt mới. |
| B-REVIEW-003-05 | b-review.md:15 | R:555–600 | Space, 17 bước, loadCore lần 2 lỗi vẫn giữ khung và kết thúc chưa xác định; replay sạch, vẫn về menu được. |
| B-REVIEW-003-06 | b-review.md:16,28 | R:710–744,745–775,776–791 | Chủ 0 và chủ 1 đều nhận đúng 1 ghi cho khách vào. Mỗi ghế bật rồi hủy: mỗi tab 1 ghi đúng ghế mỗi đổi, 0 ghi khi poll trùng. Play 0,0,1,2 chỉ 1 ghi bắt đầu; HUD không live. |
| B-QA-003-1 | b-qa.md:7,127–145,199–201 | R:710–728,745–773 | A1 bật → B0 nhận «Đang chờ · Ghế 1 đã sẵn sàng» đúng 1 lần; hủy 1 lần, đảo phía tương tự. 0 ghi khi chờ ACK, giữ focus ready bên gửi và back bên kia. |

Từ gốc repo, `set -eo pipefail`, `node --version` → v24.22.1:

1. `timeout 60s node --check boomba/client/main.mjs` → exit 0.
2. `timeout 60s node --test boomba/client/test/*.test.mjs` → exit 0, **71/71 pass**, fail/skip/todo/cancel **0/0/0/0**. 55 gốc = 14 client (3 CRB-1 `client.test.mjs:374,407,430`) + 8 runtime + 9 HUD + 10 practice + 14 sync; thêm 4 sync-ui + 5 recovery + 7 controls. Probe hành vi riêng: 0. Module thật, không hook. R:1–123,602–629: fixture DOM/Canvas, fetch, timer, horloge đơn điệu mô phỏng; Enter chỉ click/submit nếu keydown không bị ngăn. Teardown pagehide, dọn timer và mock trong finally. Không phải HTTP, browser hay AT thật.

## Chuỗi SHA-256 nguyên byte

Đo trước và sau bằng `G/repair-plan.json:21–38` từ gốc, pipefail, đếm bằng pipeline M thay `sha256sum` cuối bằng `wc -l` (61 → 61). Dùng `sha256sum` danh sách tĩnh theo từng owner đúng thứ tự dưới, băm stdout có tên và LF cho D. Exit 0. Đối chiếu 6 READY đúng worker, 17 SHA sau build và delta FIXED; 15 SHA và 5 D không đổi. Đã đo SHA hai biên bản trước/sau; SHA sync-ui khớp recovery:45. M và D runtime nối như sau:

```text
M0 build    12d7bb6fb42c50dbab75d9a89ae24a6a453763592e67046a23c8497bb1b440dd
M sync-ui   6b26f307fe9396bbf02d9deb11caa1c68d8ec2169945521ce728a449acfefceb
M trước     2396c284fa34e34ddeaeea925e7680c812656f0a53bb131d69d199fe316a2540
M2 sau      70bcc7952bf3f3d035b24d7ad407b8f71959ed2e270cc6de0a119ea3a6eb734f
I trước=sau df5f8820f00d859eb07570f640cb6961e4d79c2ad2bde8100a5b236974bcab35
H trước=sau 01c64941e4262523581a15de26bf3450bbc528522917a50fa3292dc764741ffe
D runtime build   cf1211f64a4a1002537f908ddeeded7ae1c2928c4e19ed83ac592c019596b0c8
D runtime sync-ui 798fec7a5a9005870c537fc9b2d03a84b50671e5d5bbafe3da870e6ae826bb36
D runtime trước 55a60c556542ee83e723949dcc154b4c93ec413ca76fb9c818fa737c4de5c0db
boomba/client/main.mjs trước d3c13fa0adf8b06cc247507eb8ac31e7904eb13c4ed95d674b13b1a904fdc891
boomba/client/main.mjs sau   f77dd5fecc6bfc0b9dc26f34f7336706d2ba4c8064f30fe8b142ce9e311ffc85
boomba/client/test/runtime003.test.mjs trước abc45c52c8bdf11405413f0aadc577af0c3a32ea0ff9f8ae946cddd6b3ea23dd
boomba/client/test/runtime003.test.mjs sau   f1ff8dd2c99920d28d581f7a80304b5887649ed087c0a783ae68880290b74660

D server sau   d58aff11a164ab410e64139e49bb820ee8ec5e0b08f6f7812d1dc544bd5cd614
D app sau      a07a8403487e1952e5b47eab1a49f382d61b0ba3e82b6a2414294fd840b1ae15
D runtime sau  1ce29a30943e220c4d7220c3eacec0a5fa8fbbe083c36dd011a13975639ea101
D hud sau      03fe6500c9ba51fa752b126b0806548129ff03397ad956446a7fcbf2210165cc
D sync sau     12abc80e925934b97019428d8c68a974a4f55457087b912e2fbcab7bcee6e2f6
D practice sau 5cad9ef162eb862726b21db1c595f27de1807e4ee176a0bf89e921de445598c0
```

Đối chiếu bổ sung trước sửa: pipeline M tới `xargs -0 sha256sum` rồi `timeout 60s node --input-type=module -e` (mã tĩnh). Tách từng `SHA  path`, thay hai SHA runtime trong RAM theo recovery:30–33 rồi sync-ui:28–31, sau → trước, băm lại các dòng có LF bằng `node:crypto` cho M và D, đối chiếu từng mốc, M0, 6 READY/worker và 17 SHA. Lần đầu exit 1 vì so chuỗi D yêu cầu đúng một khoảng trắng sau «sau» trong Markdown; loại phép đọc định dạng này. So đúng tiền tố nhãn và hậu tố đủ 64 ký tự, không đổi hash kỳ vọng hay dữ liệu → exit 0, bốn cặp M/D khớp. Không phải lỗi hạ tầng hay test sản phẩm.

### 17 SHA sau trên M2

```text
f0c45f98f7f7a68d4c536b584cbd056b58311e776d01f718448bfa95bac53cc9  boomba/server/index.mjs
b15c327f54d36962a457a85c068d74506e1423c9983e94abb3f255d2b1bbd8f3  boomba/server/test/lobby.test.mjs
8ae793c9400b74db5f5025d61c77d1c379b29a6edd6eeac2adb878eb988c4e5b  boomba/app/CONTRACT.md
0d7307878f300f1d7debf93a0bc619a873a3cb5112ea226bee35f2ae4178a0e3  boomba/app/README.md
ee2d881c3931796ed60beb718eabc1fb9c9071532105895881d739f9b7c60df9  boomba/app/start.mjs
157e8eb52a70081a37443aa962665e2eed3a1f4aeb69f2cd0092c608fbd0e45f  boomba/app/test/assets003.test.mjs
f77dd5fecc6bfc0b9dc26f34f7336706d2ba4c8064f30fe8b142ce9e311ffc85  boomba/client/main.mjs
d6bbb5aa681545010e61f17cb03aa3c7ac211aec0d6644c4394cf4c5888559ef  boomba/client/test/client.test.mjs
f1ff8dd2c99920d28d581f7a80304b5887649ed087c0a783ae68880290b74660  boomba/client/test/runtime003.test.mjs
e3ad5b1f5a9c54d2a8b22456aa4766013455baa94a7ef046e387a50b6ae05bb9  boomba/client/hud.mjs
fce7ec28ef32ed859fd3c2c2988b57ab5579f6f9c51506f930924ecd37893053  boomba/client/index.html
338bf20d91c1e246785d19dbd471a5018dec2dc4ced7acbb8d492c1d5b20a6eb  boomba/client/style.css
8ecaa66f1dd61dcddbe67abebcd1c3f8777b78a5eb8a88d25c2b28c01ec1424d  boomba/client/test/hud.test.mjs
fc76c8f845efcd051a93820b2f4c9d1a1be4c9b16c3425de5e1ca87c8f20b9fb  boomba/client/sync.mjs
9978c4e8c417241372247ff0250ce8c23996708bbf2b7b510dee7b6c197c2faa  boomba/client/test/sync.test.mjs
6f243b3275e87c0383b8d4ee69d2466d403a215ae60cc56cd62d388421ba3a92  boomba/client/practice.mjs
a8f235abff2024f7b12bd8e0075465633e24bf4eac03b65dada2d9264aad55bb  boomba/client/test/practice.test.mjs
```

## Nguồn local và giới hạn

SHA sản phẩm ở trên: `boomba/app/CONTRACT.md:7–76` ưu tiên, `boomba/client/` gồm `index.html:17–68,73–85`, `hud.mjs:3–12,23–33`, `sync.mjs:24–72`, `practice.mjs:19–45,82–90,121–129`, `test/hud.test.mjs:39–43`, `test/client.test.mjs:123–500`, R:1–791. SHA-256 toàn byte các nguồn bổ sung:

```text
f60a5f19c5406f2aae11a887de5b039e7278f9f3e2c60258b7f232035fcb49d2 G/repair-plan.json:11–50,73–80
e5ddbf3f9211c1c1c2fbaaea1871f3e0a090c0d8bdb92dd57d06260185c31618 G/fix/sync-ui.md:1–69 worker9
0dcccc448cb8d0d7be6d781b3b5cd13e82e3a0864010fefc62d6aab02fc9a00d G/fix/recovery.md:1–72 worker9
2e22ded8b498cbd220fa5ceab726353f2d07869bcabb613e25de9c48a94e2e60 G/build/server.md:1–10 worker7
532270b437ade4b267b06a16177d7b6abf4c4f2a87eb0c6664dc739f9eff15a4 G/build/app.md:1–16 worker8
3c96f98a303666eea69d6a74d1c4d02bfc3fdd5deee7616c92487b39f6b06161 G/build/runtime.md:1–11,33–54 worker9
b04c80daf8680e03e1af1fb1e2d27abcd480725b9ff68b6928b0cfff8ea078c2 G/build/hud.md:1–16 worker10
934eed28ef62323e6be0a1c46492540e4e8462651e335505ade1dbc1a23ff902 G/build/sync.md:1–7 worker11
bf09d9892bcf16e055d5d5914331268b855dd65869a3cfbae00084ba53a642b8 G/build/practice.md:1–11 worker12
8d35597fc6ba64ff8576f0d2139d4f72c00c98c6b099e052576386d79217af35 G/r1/b-review.md:7–18,27–30
56b68ea46ea1c4f3344f84d342961066bdc1bb351d7a5a41c75f264170add6e2 G/r1/b-qa.md:3–27,43–47,59–173,188–215
6d1a18ca447b49a42004e9be7a74d9a1b6f7e2b9961334bfbc305ed04cefa5e5 G/r1/a-qa.md:39–53
1243da45e43242180bf8d09f6fe535e5f29e841644d483726a608588e21e1e71 boomba/spec-001b/flows.md:41–59,84–170 D01/D04 T28/47/52 B06/08
4a3307f9cd28d57e48ba368d6c68a692f75e8876c2ebd0405c8a5c474290e89e boomba/gates/002/integration.md:33–53
91197da3ef5019e1633b7960cb675bf5480612332bb99d54617d0c974f80ba1c boomba/client/HANDOFF.md:5–13,22–34
d220cf3c04243d223074667493df4b24511d2c7a494662ca298cc7c6bebda1ac boomba/server/HANDOFF.md:10–16
a228c93d72a1c90a022669bc793a7ddf5ec6244a27bc12b672ec8719f5c399c4 boomba/next-002/intent/HANDOFF.md:9–22
f165684da4c8eb50767bdf6fb23912b19c24dd7c2308e46b8dd60f2a3f74115f boomba/next-002/projection/HANDOFF.md:7–11
5c1b21bd08d27c43e03765c8bb4eea2cde2515ac7b7306383d698e00d2ad5210 boomba/core/index.mjs create/step qua R:5,680–697
6381a1220736e9e94b10e45318b79bed18bd4ee4bd6f3381d32bf2995ed62c84 docs/research/feature-evidence-matrix.md:20–35
e92600da4b5db608a65080eaee6a84f625eb78662475b4a9e2e778c17d10b10a docs/research/gameplay-events-r4.md:7–48
```

Tin cậy cao cho yêu cầu local theo CONTRACT và D01, thay hướng dẫn giữ phím cũ. Mẫu hình phòng/tia/HUD chỉ là mô tả gián đoạn, tin cậy vừa; R4 và bản reports trùng, ghi chú cùng clip không độc lập. Mốc phát khác HUD; Cường Trịnh đăng 28/05/2018 UTC+7 không xác nhận ngày quay hay phiên bản. Giờ UTC, tác giả/ngày không nêu, luật lịch sử và quyền media UNKNOWN. Không lấy media; không thiếu nguồn kỹ thuật cần Muse tra Internet/YouTube.

**Còn lại:** chỉ loopback tin cậy, ghế không xác thực, K03 tắt. Ghi DOM không bảo đảm AT đọc đúng; chưa đo trình duyệt/phím thật, không thử lại INFRA-BROWSER. Đề nghị Muse chuyển orchestrator giao review và QA r2 độc lập theo plan trên M2 này, gồm P3 riêng; không lấy số tác giả thay gate.
