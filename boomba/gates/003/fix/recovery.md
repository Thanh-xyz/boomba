FIXED 2396c284fa34e34ddeaeea925e7680c812656f0a53bb131d69d199fe316a2540

**fix-003-recovery · worker9 · 2026-12-26 · READ/PROPOSE**. G = `boomba/gates/003`. Đầu vào `G/fix/sync-ui.md:1–36,39–69`, worker9, FIXED, 59/59; SHA-256 tự đo trước và sau ở dưới. M, D runtime và hai SHA đầu vào khớp đầu ra đó. Đây là đề nghị kiểm, không tự đóng ID. Chỉ sửa `boomba/client/main.mjs`, `boomba/client/test/runtime003.test.mjs`, tạo `G/fix/recovery.md` ngoài snapshot.

## Thay đổi và kiểm tra của tác giả

- **B-REVIEW-003-04 · FIXED đề nghị kiểm** (`G/r1/b-review.md:14`, T20, T22).
  - `main.mjs:173–198,436–457,507–521`: khi join bị HTTP từ chối và còn đúng lượt, trả bản nhập ban đầu vào ô, liên kết lỗi an toàn với ô và focus ô, kể cả chọn ghế. Chỉ giữ tạm trong RAM; reset mặc định xóa mã. `runtime003.test.mjs:483–519` chạy nhanh và lobby: 409 giữ nguyên cả khoảng trắng, không hiện lỗi thô, không tự POST, sửa rồi gửi mới thành công, xóa mã. 0 lần gọi console và setItem của window mô phỏng; kiểm mã main không dùng console, storage, cookie hay IndexedDB. Form và ô tắt autocomplete (`index.html:23–26`).
  - `main.mjs:156–170,253–279,451–457,526–529`: tách create đang chờ khỏi join. Bỏ chờ create chỉ dừng tại máy, báo chưa xác nhận cấp phòng từ máy chủ. Không suy đã hủy ở server. `runtime003.test.mjs:521–553` nhanh và lobby: thả 200 muộn vẫn ở menu với cảnh báo, 1 create, 0 state/leave, 0 timer; yêu cầu thứ hai do click mới, bỏ chờ rồi đổi sang local, lỗi muộn không đổi focus/trạng thái ở nhịp 1. Giữ cleanup join trễ CRB-1 (`client.test.mjs:374,407,430`, lobby `runtime003.test.mjs:227–243`).
- **B-REVIEW-003-05 · FIXED đề nghị kiểm** (`G/r1/b-review.md:15`, T10). `main.mjs:146–154,206–251,428–433,530–548`: không reset khung kết thúc khi bắt đầu replay local. Tạo ngữ cảnh và ý định mới, chặn replay trùng trong lúc tải; chỉ xử lý lỗi của lượt hiện hành. `runtime003.test.mjs:95,555–600`: Space → 17 bước thật → over, loadCore lần 2 reject; giữ canvas hiện, số lần vẽ không đổi, HUD, nhịp 17, chữ “Đã kết thúc; chưa xác định kết quả”, lỗi riêng, focus replay, 0 interval, không nhận hướng. Replay thành công từ nhịp 0, repeat cho cặp idle; Space mới rồi 17 bước tới nhịp 18, lần tải 4 lỗi vẫn về menu được. 0 POST, K03 vẫn tắt.

Từ gốc repo, `set -eo pipefail`, `node --version` → v24.22.1:

1. `timeout 60s node --check boomba/client/main.mjs` → exit 0.
2. `timeout 60s node --test boomba/client/test/*.test.mjs` → exit 0, **64/64 pass**, fail/skip/todo/cancel = **0/0/0/0**. 14 client cũ (3 CRB-1), 17 runtime (8 gốc + 4 sync-ui + 5 recovery), 9 HUD, 10 practice, 14 sync. Probe hành vi riêng: 0. Module thật, không hook import. Fixture `runtime003.test.mjs:1–123`: DOM/Canvas, fetch và timer mô phỏng, điều khiển promise tải core, chạy create/step thật, dọn pagehide, timer và mock trong teardown. Không đo HTTP, browser hay AT thật.

## Chuỗi SHA-256 nguyên byte

Trước/sau: `G/repair-plan.json:21–38` từ gốc, `set -eo pipefail`, danh sách tĩnh `sha256sum` từng đường dẫn owners rồi băm stdout gồm tên và LF cho từng D. Đếm 61 → 61 file ngoài gates (pipeline M thay lệnh cuối bằng `wc -l`). Exit 0. Đối chiếu 6 READY, tác giả, 17 SHA sau build và delta sync-ui; 15 SHA và 5 D nguyên bản, chỉ hai SHA và D runtime đổi. Đối chiếu bổ sung `timeout 60s node --input-type=module -` stdin, exit 0: dựng lại hai D tại `sync-ui.md:26–31` bằng SHA trước/sau ở đó và SHA `client.test.mjs` đo trực tiếp, theo thứ tự owners.runtime, băm chuỗi `SHA  path\n` bằng node:crypto; khớp D READY runtime và D đầu vào. Đây chưa phải M2.

```text
M0 build    12d7bb6fb42c50dbab75d9a89ae24a6a453763592e67046a23c8497bb1b440dd
M trước     6b26f307fe9396bbf02d9deb11caa1c68d8ec2169945521ce728a449acfefceb
M sau       2396c284fa34e34ddeaeea925e7680c812656f0a53bb131d69d199fe316a2540
I trước=sau df5f8820f00d859eb07570f640cb6961e4d79c2ad2bde8100a5b236974bcab35
H trước=sau 01c64941e4262523581a15de26bf3450bbc528522917a50fa3292dc764741ffe
D runtime build cf1211f64a4a1002537f908ddeeded7ae1c2928c4e19ed83ac592c019596b0c8
D runtime trước 798fec7a5a9005870c537fc9b2d03a84b50671e5d5bbafe3da870e6ae826bb36
D runtime sau   55a60c556542ee83e723949dcc154b4c93ec413ca76fb9c818fa737c4de5c0db
boomba/client/main.mjs trước 875775ee2cef93b38d3bfe00b367cba83815eef2cfc7e48782e37bbe5b725a88
boomba/client/main.mjs sau   d3c13fa0adf8b06cc247507eb8ac31e7904eb13c4ed95d674b13b1a904fdc891
boomba/client/test/runtime003.test.mjs trước 31e82c8a58b23a62d053555ec89f9fa53635667597b52bb0b4c4af2d7260da10
boomba/client/test/runtime003.test.mjs sau   abc45c52c8bdf11405413f0aadc577af0c3a32ea0ff9f8ae946cddd6b3ea23dd
D server   d58aff11a164ab410e64139e49bb820ee8ec5e0b08f6f7812d1dc544bd5cd614
D app      a07a8403487e1952e5b47eab1a49f382d61b0ba3e82b6a2414294fd840b1ae15
D hud      03fe6500c9ba51fa752b126b0806548129ff03397ad956446a7fcbf2210165cc
D sync     12abc80e925934b97019428d8c68a974a4f55457087b912e2fbcab7bcee6e2f6
D practice 5cad9ef162eb862726b21db1c595f27de1807e4ee176a0bf89e921de445598c0
```

## Nguồn local · SHA-256 cả file · locator

```text
f60a5f19c5406f2aae11a887de5b039e7278f9f3e2c60258b7f232035fcb49d2 G/repair-plan.json:11–50,63–70
e5ddbf3f9211c1c1c2fbaaea1871f3e0a090c0d8bdb92dd57d06260185c31618 G/fix/sync-ui.md:1–69 worker9
2e22ded8b498cbd220fa5ceab726353f2d07869bcabb613e25de9c48a94e2e60 G/build/server.md:1–10 worker7
532270b437ade4b267b06a16177d7b6abf4c4f2a87eb0c6664dc739f9eff15a4 G/build/app.md:1–16 worker8
3c96f98a303666eea69d6a74d1c4d02bfc3fdd5deee7616c92487b39f6b06161 G/build/runtime.md:1–11,33–54 worker9
b04c80daf8680e03e1af1fb1e2d27abcd480725b9ff68b6928b0cfff8ea078c2 G/build/hud.md:1–16 worker10
934eed28ef62323e6be0a1c46492540e4e8462651e335505ade1dbc1a23ff902 G/build/sync.md:1–7 worker11
bf09d9892bcf16e055d5d5914331268b855dd65869a3cfbae00084ba53a642b8 G/build/practice.md:1–11 worker12
8d35597fc6ba64ff8576f0d2139d4f72c00c98c6b099e052576386d79217af35 G/r1/b-review.md:7–18,27–30
6d1a18ca447b49a42004e9be7a74d9a1b6f7e2b9961334bfbc305ed04cefa5e5 G/r1/a-qa.md:39–53
56b68ea46ea1c4f3344f84d342961066bdc1bb351d7a5a41c75f264170add6e2 G/r1/b-qa.md:43–47,80,94
8ae793c9400b74db5f5025d61c77d1c379b29a6edd6eeac2adb878eb988c4e5b boomba/app/CONTRACT.md:7–76
1243da45e43242180bf8d09f6fe535e5f29e841644d483726a608588e21e1e71 boomba/spec-001b/flows.md:41–59,84–170 (T10:93,T20:108,T22:110)
4a3307f9cd28d57e48ba368d6c68a692f75e8876c2ebd0405c8a5c474290e89e boomba/gates/002/integration.md:33–53
91197da3ef5019e1633b7960cb675bf5480612332bb99d54617d0c974f80ba1c boomba/client/HANDOFF.md:5–13,22–34
d220cf3c04243d223074667493df4b24511d2c7a494662ca298cc7c6bebda1ac boomba/server/HANDOFF.md:10–16
1944e3e1772898b71a707c47e76ceb68d42a6cd4842d8dfb5ece1090f289f2a3 boomba/next-001c/client/HANDOFF.md:7–17
a228c93d72a1c90a022669bc793a7ddf5ec6244a27bc12b672ec8719f5c399c4 boomba/next-002/intent/HANDOFF.md:9–22
d6bbb5aa681545010e61f17cb03aa3c7ac211aec0d6644c4394cf4c5888559ef boomba/client/test/client.test.mjs:23–46,262–275,320–344,374–451,473–500
fce7ec28ef32ed859fd3c2c2988b57ab5579f6f9c51506f930924ecd37893053 boomba/client/index.html:23–48,51–68
e3ad5b1f5a9c54d2a8b22456aa4766013455baa94a7ef046e387a50b6ae05bb9 boomba/client/hud.mjs:23–33
5c1b21bd08d27c43e03765c8bb4eea2cde2515ac7b7306383d698e00d2ad5210 boomba/core/index.mjs create/step qua runtime003.test.mjs:5,555–600
6381a1220736e9e94b10e45318b79bed18bd4ee4bd6f3381d32bf2995ed62c84 docs/research/feature-evidence-matrix.md:20–35
e92600da4b5db608a65080eaee6a84f625eb78662475b4a9e2e778c17d10b10a docs/research/gameplay-events-r4.md:7–48
```

Tin cậy cao cho yêu cầu local theo CONTRACT và flows. Nghiên cứu chỉ mô tả mẫu phòng/tia/HUD gián đoạn (tin cậy vừa), không chứng minh xử lý lỗi hay quy tắc kết thúc. Mốc phát khác HUD; Cường Trịnh đăng 28/05/2018 UTC+7 không xác nhận ngày quay hay phiên bản. Bản reports trùng R4 và ghi chú cùng clip không tính độc lập. Tác giả/ngày không nêu, giờ UTC, luật lịch sử và quyền media UNKNOWN. Không lấy media, không thiếu nguồn kỹ thuật cần Muse tra Internet/YouTube.

**Rủi ro và bước sau:** hủy chờ không thu hồi create trên server; chỉ loopback tin cậy, ghế không xác thực. Focus và công bố cần kiểm độc lập, chưa đo browser/AT. Muse chuyển phiên mới `fix-003-controls` đối chiếu hai biên bản FIXED và dùng đúng M/D/SHA sau ở trên, sau đó review và QA độc lập r2.
