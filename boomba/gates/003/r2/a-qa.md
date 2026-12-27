PASS 70bcc7952bf3f3d035b24d7ad407b8f71959ed2e270cc6de0a119ea3a6eb734f

**qa-a-003-r2 · worker12 · 2026-12-26 · READ/PROPOSE.** QA độc lập A: server7, app8, sync11. Chỉ tạo `boomba/gates/003/r2/a-qa.md`. G = `boomba/gates/003`. **A-QA-003-01 (QA12): đã gỡ chặn đo**, không có finding mới trong A. Đo lại từ đầu trên M2, không cộng bất kỳ số dở r1 nào. Không ký B/practice, module cũ hay quyết định tích hợp.

## Q1 · Hồi quy mới

Từ gốc repo, `node --version` → v24.22.1. `set -eo pipefail`; từng lệnh dưới **exit 0**, mỗi nhóm fail/skipped/todo/cancelled = **0/0/0/0**. Chỉ lọc thống kê runner bằng hậu tố `2>&1 | grep -E '^(ℹ|#) (tests|suites|pass|fail|skipped|todo|cancelled|duration_ms) [0-9.]+$'`. Tổng **144/144**, không tính hai probe riêng.

```bash
timeout 60s node --test boomba/{app,server,core}/test/*.test.mjs boomba/client/test/sync.test.mjs # 59/59
timeout 60s node --test boomba/next-001c/rooms/*.test.mjs # 45/45
timeout 60s node --test boomba/next-001c/harness/*.test.mjs # 2/2
timeout 60s node --test boomba/next-002/rules/*.test.mjs # 20/20
timeout 60s node --test boomba/next-002/projection/*.test.mjs # 16/16
timeout 60s node --test boomba/next-002/parity/*.test.mjs # 2/2
```

## Q2 · POST JSON và đồng bộ

Đã đọc `G/r1/a-qa.md:5–24,55–176`. Tại `cases[3]` dòng 104 chỉ thay một `M+'-LLL'` → `M+'-LL'` trong stdin. Sau 7 bước M, ghế 0 idle t8, trái t9–10, idle từ t11 do đệm `??'-'` dòng 144. Khớp `boomba/next-002/rules/cases.test.mjs:188–200` và `rules/HANDOFF.md:37`: ghế 0 ở (3,4) trong tầm 3 của bom (6,4), không đi tiếp sang (2,4). Không đổi file, assertion, oracle, luồng hay số lượt. Lệnh thực chạy **exit 0**:

```bash
set -eo pipefail; sed -n "104s/M+'-LLL'/M+'-LL'/;60,176p" boomba/gates/003/r1/a-qa.md | timeout 60s node --input-type=module - 2>/dev/null
```

SHA-256 byte khối 60–176 gồm LF gốc `29e5fafc8663126e6b4c6030cb8eef19dd682a880b9a4c326cdf1a3301410f95`, stdin dẫn xuất `f66888c6993878a3b8c40fb30847e73c3cf8d30f0ea8a79b8ec6542ba926bace` (thay vế Node bằng `sha256sum`, bản gốc dùng `sed -n '60,176p'`).

Hai `node:http.Agent` thật, mỗi ghế một Agent, `start({port:0})` tại 127.0.0.1; chỉ mock `setInterval`. **10/10 lượt mới**, chủ 0/1 = **5/5**, 11 phòng khác nhau gồm ca phụ. Cả hai ghế so sâu với nhau và `create(1)`/`step` mỗi bước. `pairs` chỉ tính tick tiến: **1422**, thêm 10 cặp t0 và 10 cặp ở 99 ms vẫn t0, sau 1 ms nữa mới t1. **0 lệch**, cả R17 t25 hai lần đều qua kiểm `over`, `pair` và winner thô. Số dưới đây từ stdout mới (`G/r1/a-qa.md:107–175`):

| round | chủ | k | t cuối | pairs | seq 0/1 | winner thô | match |
|---:|---:|---:|---:|---:|---|---|---|
| 0 | 0 | 0 | 38 | 38 | 12/1 | 1 | true |
| 1 | 1 | 1 | 24 | 24 | 11/7 | 0 | true |
| 2 | 0 | 2 | 24 | 24 | 10/7 | null | true |
| 3 | 1 | 3 | 25 | 25 | 9/13 | 1 | true |
| 4 | 0 | 4 | 600 | 600 | 1/1 | null | true |
| 5 | 1 | 0 | 38 | 38 | 12/1 | 1 | true |
| 6 | 0 | 1 | 24 | 24 | 11/7 | 0 | true |
| 7 | 1 | 2 | 24 | 24 | 10/7 | null | true |
| 8 | 0 | 3 | 25 | 25 | 9/13 | 1 | true |
| 9 | 1 | 4 | 600 | 600 | 1/1 | null | true |

- `:124–141,161–173`: ca riêng `run(1,-1)` chủ 1, khách rời lúc chờ, 0 tick tiến, cả hai `closed/null`, ready/join lại 409. Ready trùng, hủy, chờ 300+200+500 ms không khởi động; trong 10 lượt, ready cuối vào play t0 sạch, seq từ 1 mỗi ghế. Over giữ thêm 300 ms, từ chối input rồi mới chủ động leave và so cả hai closed/null.
- `:68–99,116–123,148–164`: **16095 checks**; projectRoom 3086 lần = accept 2984, duplicate 62, stale 20, resync 20. So với `project(...,false)` 2998 lần; 88 lần mốc null/nhận đổi roster so cấu trúc mở rộng với `resultView`. K03 tắt, over hợp lệ khóa nhập và báo “Đã kết thúc; chưa xác định kết quả”; không diễn giải winner thành kết quả UI.
- POST theo mã: 200 lobby/create 11, lobby/join 11, ready 65, input 144, state 3036, leave 11; 400 lobby/create 1, ready 11; 404 lobby/join 1; 409 lobby/join 44, join 11, state 11, ready 32, input 71. Các non-200 là kỳ vọng có kiểm JSON. `finally` dòng 176 destroy cả hai Agent, await close và reset mock.

## Q3 · GET riêng trên M2

Đọc và chạy nguyên khối `G/r1/a-qa.md:180–215`, SHA-256 stdin gồm LF `3e508604371e0559b4cf04fde7d69a5956b64da4a447825b181f8edc1d0e227e`, **exit 0**:

```bash
set -eo pipefail; sed -n '180,215p' boomba/gates/003/r1/a-qa.md | timeout 60s node --experimental-vm-modules --input-type=module - 2>/dev/null
```

**11/11 HTTP 200**, bytes bằng file M2, MIME chính xác kèm `; charset=utf-8`, giải mã UTF-8 fatal. `/` text/html 4401 B, `/client/style.css` text/css 3870 B. Chín `text/javascript` (byte): `/client/main.mjs` **22662**, `/core/index.mjs` 4219, `/client/sync.mjs` 3213, `/client/hud.mjs` 1540, `/client/practice.mjs` 4939, `/next-001c/client/result.mjs` 1991, `/next-001c/core/replay.mjs` 853, `/next-002/intent/intent.mjs` 1357, `/next-002/drill/drill.mjs` 1306.

VM linked 9/9 module, **9 cạnh tĩnh**, **1 import động** từ main đúng đường dẫn core (kiểm chuỗi và URL, không evaluate UI), không `node:`. **4/4 trả 404**: `/next-001c/rooms/transition.mjs`, `/next-002/projection/project.mjs`, `/client/`, `/server/index.mjs`. Đọc hết body, `finally` await close; `app/start.mjs:57–69` dừng interval, đóng HTTP và phòng. Hai tiến trình probe kết thúc bình thường.

## Q4 · Toàn vẹn

Đo trước và sau từ gốc đúng `G/repair-plan.json:21–38`, `set -eo pipefail`, exit 0. Dùng nguyên `M`, `I_command`, `H_command`; đếm bằng pipeline M thay bước cuối bằng `wc -l`. Với từng owner chạy `sha256sum` danh sách tĩnh đúng thứ tự dưới đây, băm tiếp nguyên stdout (`SHA  path` + LF) bằng `| sha256sum` cho D. **61 → 61, M trước = sau = M2**, không drift; biên bản không thuộc M/D.

```text
M2 70bcc7952bf3f3d035b24d7ad407b8f71959ed2e270cc6de0a119ea3a6eb734f
I  df5f8820f00d859eb07570f640cb6961e4d79c2ad2bde8100a5b236974bcab35
H  01c64941e4262523581a15de26bf3450bbc528522917a50fa3292dc764741ffe
D server7    d58aff11a164ab410e64139e49bb820ee8ec5e0b08f6f7812d1dc544bd5cd614
D app8       a07a8403487e1952e5b47eab1a49f382d61b0ba3e82b6a2414294fd840b1ae15
D runtime9   1ce29a30943e220c4d7220c3eacec0a5fa8fbbe083c36dd011a13975639ea101
D hud10      03fe6500c9ba51fa752b126b0806548129ff03397ad956446a7fcbf2210165cc
D sync11     12abc80e925934b97019428d8c68a974a4f55457087b912e2fbcab7bcee6e2f6
D practice12 5cad9ef162eb862726b21db1c595f27de1807e4ee176a0bf89e921de445598c0
```

Đối chiếu 6 READY đúng worker và 17 SHA sau build → 3 FIXED worker9, chỉ `boomba/client/main.mjs` và `boomba/client/test/runtime003.test.mjs` được đổi; **15 SHA và 5 D gốc giữ nguyên**. Kiểm ngược bằng pipeline M đến `xargs -0 sha256sum` rồi `timeout 60s node --input-type=module -e` mã tĩnh, exit 0: so 17 dòng theo owners với `controls:62–78`, đối chiếu từng SHA sau rồi thế hai SHA trước trong bảng 61 dòng trong RAM lần lượt `controls:44–47`, `recovery:30–33`, `sync-ui:28–31`. Băm lại M và D runtime mỗi mốc, so dòng FIXED và đầu vào kế tiếp đến M0/READY. Đây là tái tính từ SHA bàn giao cho các bản cũ, chỉ M2 đo trực tiếp từ sản phẩm.

```text
mốc       M                                                                 D runtime
build     12d7bb6fb42c50dbab75d9a89ae24a6a453763592e67046a23c8497bb1b440dd  cf1211f64a4a1002537f908ddeeded7ae1c2928c4e19ed83ac592c019596b0c8
sync-ui   6b26f307fe9396bbf02d9deb11caa1c68d8ec2169945521ce728a449acfefceb  798fec7a5a9005870c537fc9b2d03a84b50671e5d5bbafe3da870e6ae826bb36
recovery  2396c284fa34e34ddeaeea925e7680c812656f0a53bb131d69d199fe316a2540  55a60c556542ee83e723949dcc154b4c93ec413ca76fb9c818fa737c4de5c0db
controls  M2 như trên                                                       1ce29a30943e220c4d7220c3eacec0a5fa8fbbe083c36dd011a13975639ea101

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

## Căn cứ và giới hạn

SHA-256 nguyên byte nguồn local đã đọc, G như trên. Ưu tiên `boomba/app/CONTRACT.md:7–76`, `server/index.mjs:36–48,80–149`, `app/start.mjs:5–17,25–69`, `client/sync.mjs:24–72`. Ghế nhanh 001 giữ 0 tạo/1 vào; lobby theo lựa chọn. CRB-1 chỉ là baseline, không thay QA B. Số tác giả trong FIXED không tính vào Q1–Q3.

```text
f60a5f19c5406f2aae11a887de5b039e7278f9f3e2c60258b7f232035fcb49d2 G/repair-plan.json:11–50,93–100
2e22ded8b498cbd220fa5ceab726353f2d07869bcabb613e25de9c48a94e2e60 G/build/server.md:1–11
532270b437ade4b267b06a16177d7b6abf4c4f2a87eb0c6664dc739f9eff15a4 G/build/app.md:1–16
3c96f98a303666eea69d6a74d1c4d02bfc3fdd5deee7616c92487b39f6b06161 G/build/runtime.md:1–11,33–54
b04c80daf8680e03e1af1fb1e2d27abcd480725b9ff68b6928b0cfff8ea078c2 G/build/hud.md:1–16
934eed28ef62323e6be0a1c46492540e4e8462651e335505ade1dbc1a23ff902 G/build/sync.md:1–7
bf09d9892bcf16e055d5d5914331268b855dd65869a3cfbae00084ba53a642b8 G/build/practice.md:1–11
e5ddbf3f9211c1c1c2fbaaea1871f3e0a090c0d8bdb92dd57d06260185c31618 G/fix/sync-ui.md:1–36
0dcccc448cb8d0d7be6d781b3b5cd13e82e3a0864010fefc62d6aab02fc9a00d G/fix/recovery.md:1–38,45
a4b10f584e9f89bc3b949dff530fc84903858ea15c25d54175bbb73940290889 G/fix/controls.md:1–78,87–94
6d1a18ca447b49a42004e9be7a74d9a1b6f7e2b9961334bfbc305ed04cefa5e5 G/r1/a-qa.md:5–24,39–53,55–216
56b68ea46ea1c4f3344f84d342961066bdc1bb351d7a5a41c75f264170add6e2 G/r1/b-qa.md:43–47
6079c45e634280e58c637123733ec26dee33f74698e2782d03bff4f4b6f6fafa boomba/next-002/rules/cases.test.mjs:188–200
d3ade2f0e9885b7457eec0865748ee795285b506de492e91860845a5681c802f boomba/next-002/rules/HANDOFF.md:32–40
f165684da4c8eb50767bdf6fb23912b19c24dd7c2308e46b8dd60f2a3f74115f boomba/next-002/projection/HANDOFF.md:7–11
e0b02c87fac40f0e9b311b18dbe7528e9491f2c499587601ce4f6cee0b9ff96f boomba/next-002/parity/HANDOFF.md:7–14
5548a656fc81f25060c78fd9149b84e1cce855f232039abc643451eabb6f94d9 boomba/app/HANDOFF.md:5
d220cf3c04243d223074667493df4b24511d2c7a494662ca298cc7c6bebda1ac boomba/server/HANDOFF.md:10–16
5c1b21bd08d27c43e03765c8bb4eea2cde2515ac7b7306383d698e00d2ad5210 boomba/core/index.mjs Q2/Q3
724aee3d37be2accbb6b1d98e6a97333dc8a1dda6124d92103f20b01f4d5d1c3 boomba/next-001c/client/result.mjs Q2/Q3
c68ca248535ab4469fea301f9b0433dc61f2889199ce526245fd1d14ee199841 boomba/next-002/projection/project.mjs Q2
0424245bea457baf4083e2aba3a8695277958467cc40006a555894160453134a boomba/next-001c/core/replay.mjs Q3
817ed62af1a6dc91c401388f38deeff8b13fc3bed7cfdb928deb6dd575021383 boomba/next-002/intent/intent.mjs Q3
5b89ebf0c72e546815daede914adbc3fd74e40e4cb733b8945219fe01512f98b boomba/next-002/drill/drill.mjs Q3
1243da45e43242180bf8d09f6fe535e5f29e841644d483726a608588e21e1e71 boomba/spec-001b/flows.md:41–59,84–170
4a3307f9cd28d57e48ba368d6c68a692f75e8876c2ebd0405c8a5c474290e89e boomba/gates/002/integration.md:33–53
6381a1220736e9e94b10e45318b79bed18bd4ee4bd6f3381d32bf2995ed62c84 docs/research/feature-evidence-matrix.md:20–35
e92600da4b5db608a65080eaee6a84f625eb78662475b4a9e2e778c17d10b10a docs/research/gameplay-events-r4.md:7–48
```

Tin cậy cao cho Q1–Q4 trong phạm vi local đã đo. HTTP thật với nhịp điều khiển không chứng minh độ trễ p95, hai tab trình duyệt hay AT. Chỉ loopback tin cậy, ghế không xác thực, poll có thể giữ phòng. Nghiên cứu dẫn xuất chỉ hỗ trợ mô tả mẫu phòng/tia ở mức vừa, không làm oracle: bản reports trùng R4 và ghi chú cùng clip không độc lập. Mốc phát khác HUD, không có đoạn liên tục chứng minh ngòi, cứu hoặc qua 0. Cường Trịnh đăng 28/05/2018 UTC+7 không xác định ngày quay hoặc bản. Giờ UTC, tác giả/ngày không nêu, luật lịch sử và quyền media UNKNOWN. Không dùng media; không thiếu nguồn cần Muse tra Internet/YouTube cho gate này.

**Tiếp:** Muse chuyển orchestrator đối chiếu các gate độc lập trên cùng M2 theo plan. Không tự nghiệm thu hoặc phát hành.
