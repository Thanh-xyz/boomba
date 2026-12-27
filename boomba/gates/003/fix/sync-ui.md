FIXED 6b26f307fe9396bbf02d9deb11caa1c68d8ec2169945521ce728a449acfefceb

**fix-003-sync-ui · worker9 · 2026-12-26 · READ/PROPOSE**. Bước đầu, không phụ thuộc fix trước. Chỉ đề nghị kiểm hai ID, không ký nghiệm thu. G = `boomba/gates/003`. Đã sửa `boomba/client/main.mjs`, `boomba/client/test/runtime003.test.mjs`; tạo `G/fix/sync-ui.md` ngoài M, I, H, D.

## Thay đổi và phép đo tác giả

- **B-REVIEW-003-02 · FIXED đề nghị kiểm** (`G/r1/b-review.md:12,29`, D02–03/T37,42,45). `main.mjs:141–154,279–294,315–398,448–451,511–513`: tick lùi đầu tiên đặt hạn đơn điệu bằng lúc nhận snapshot dùng được gần nhất + 5000 ms. Timer riêng không chờ POST; kiểm thêm ở interval, xử lý phản hồi và phím. Hết hạn khóa, hủy cả đọc/ACK, xóa ý định; không xóa mốc snapshot, sentTick hoặc seq. Hủy timer khi dừng hay nhận snapshot dùng được, kể cả trùng. Không tính tuổi phòng chờ.
  - `runtime003.test.mjs:335–385`: tick 12 tại 0 ms, 49 poll tick 9 cách 100 ms giữ nguyên khung/nhịp, còn nhận Space tại 4999. Poll 5000 ms bị abort ngay ở hạn, retry hiện, 0 timer, KeyD tại 6000 bị chặn, tick 13 trả lúc 8000 không vẽ lại, 0 input. Retry chỉ state, 11 không mở nhập, 12 mở lại, repeat không gửi; nhấn mới mới có seq 1.
  - `:387–421`: đã gửi seq 1 ở tick 12 lúc 100 ms; timer chuỗi lùi kích hoạt tại 5100 khi poll từ 300 còn treo, trước hạn POST 5300. Bỏ phản hồi 15 sau retry, không gửi lần hai cho tick 12, tick 13 gửi seq 2. `:423–441`: 61 state waiting hợp lệ từ 0 đến 6000 ms không khóa, vào play ở 6100.
- **B-REVIEW-003-03 · FIXED đề nghị kiểm** (`G/r1/b-review.md:13`, T44). `main.mjs:146–154,179,273–277,315–324,380–385,477–490`: khi ẩn tab phòng, dừng poll, bỏ ý định và ẩn sân/nhận diện, xóa clock, roster, HUD; nếu đang gửi thì giữ cảnh báo chưa rõ kết quả. Hiện lại đọc state, không dựng khung cũ trước xác nhận. `runtime003.test.mjs:443–481`: play 10, Space, ẩn/hiện; cả khi chờ, nhận poll cũ 15 và poll mới lùi 9 đều ẩn và khóa; xác nhận lại 10 mới hiện, qua 11 chưa gửi, chỉ nhấn mới mới gửi ở 12.

Từ gốc repo, `node --version` v24.22.1, `set -eo pipefail`:

1. `timeout 60s node --check boomba/client/main.mjs` → exit 0.
2. `timeout 60s node --test boomba/client/test/*.test.mjs` → exit 0, **59/59 pass**, fail/skip/todo/cancel = **0/0/0/0**. 14 cũ (3 CRB-1 tại `client.test.mjs:374,407,430`), runtime 8 cũ + 4 mới, HUD 9, practice 10, sync 14. Probe riêng: 0. Module thật, không thay import. DOM/Canvas, fetch, timer và thời gian điều khiển bằng fixture `runtime003.test.mjs:19–124` (khôi phục mock performance.now, dọn timer trong finally); không phải HTTP hay browser/AT thật.

## Chuỗi SHA-256 nguyên byte

Trước/sau chạy lệnh `G/repair-plan.json:21–38` từ gốc với pipefail, đếm `find boomba -type f ! -path 'boomba/gates/*' -print | wc -l`, băm SHA từng file và D bằng danh sách đường dẫn tĩnh theo owners (stdout gồm tên và LF), exit 0. **61 → 61**. Đối chiếu người bàn giao, 6 READY/D và 17 SHA sau build: đầu vào khớp 6/6, 17/17; đầu ra đúng 2 SHA thay đổi, 15 giữ nguyên, 5 D không đổi. D runtime gồm cả `client.test.mjs` không sửa.

```text
M0 trước    12d7bb6fb42c50dbab75d9a89ae24a6a453763592e67046a23c8497bb1b440dd
M sau       6b26f307fe9396bbf02d9deb11caa1c68d8ec2169945521ce728a449acfefceb
I trước=sau df5f8820f00d859eb07570f640cb6961e4d79c2ad2bde8100a5b236974bcab35
H trước=sau 01c64941e4262523581a15de26bf3450bbc528522917a50fa3292dc764741ffe
D runtime trước cf1211f64a4a1002537f908ddeeded7ae1c2928c4e19ed83ac592c019596b0c8
D runtime sau   798fec7a5a9005870c537fc9b2d03a84b50671e5d5bbafe3da870e6ae826bb36
boomba/client/main.mjs trước 7d389267c7b3cd219ef54a8fdff16f3ed86be76ddce7a94b7ce03cd87e8ec96f
boomba/client/main.mjs sau   875775ee2cef93b38d3bfe00b367cba83815eef2cfc7e48782e37bbe5b725a88
boomba/client/test/runtime003.test.mjs trước b25d408410340ab12a2c1ad666f4f0eeed0b6072fb5ed132e17cba290c70b8dd
boomba/client/test/runtime003.test.mjs sau   31e82c8a58b23a62d053555ec89f9fa53635667597b52bb0b4c4af2d7260da10
D server   d58aff11a164ab410e64139e49bb820ee8ec5e0b08f6f7812d1dc544bd5cd614
D app      a07a8403487e1952e5b47eab1a49f382d61b0ba3e82b6a2414294fd840b1ae15
D hud      03fe6500c9ba51fa752b126b0806548129ff03397ad956446a7fcbf2210165cc
D sync     12abc80e925934b97019428d8c68a974a4f55457087b912e2fbcab7bcee6e2f6
D practice 5cad9ef162eb862726b21db1c595f27de1807e4ee176a0bf89e921de445598c0
```

## Nguồn cục bộ · SHA-256 file · locator

```text
f60a5f19c5406f2aae11a887de5b039e7278f9f3e2c60258b7f232035fcb49d2 G/repair-plan.json:11–60
2e22ded8b498cbd220fa5ceab726353f2d07869bcabb613e25de9c48a94e2e60 G/build/server.md:1–10 worker7
532270b437ade4b267b06a16177d7b6abf4c4f2a87eb0c6664dc739f9eff15a4 G/build/app.md:1–16 worker8
3c96f98a303666eea69d6a74d1c4d02bfc3fdd5deee7616c92487b39f6b06161 G/build/runtime.md:1–11,33–54 worker9
b04c80daf8680e03e1af1fb1e2d27abcd480725b9ff68b6928b0cfff8ea078c2 G/build/hud.md:1–16 worker10
934eed28ef62323e6be0a1c46492540e4e8462651e335505ade1dbc1a23ff902 G/build/sync.md:1–7 worker11
bf09d9892bcf16e055d5d5914331268b855dd65869a3cfbae00084ba53a642b8 G/build/practice.md:1–11 worker12
8d35597fc6ba64ff8576f0d2139d4f72c00c98c6b099e052576386d79217af35 G/r1/b-review.md:7–18,27–30
56b68ea46ea1c4f3344f84d342961066bdc1bb351d7a5a41c75f264170add6e2 G/r1/b-qa.md:14,43–47,145–166
6d1a18ca447b49a42004e9be7a74d9a1b6f7e2b9961334bfbc305ed04cefa5e5 G/r1/a-qa.md:39–53
8ae793c9400b74db5f5025d61c77d1c379b29a6edd6eeac2adb878eb988c4e5b boomba/app/CONTRACT.md:7–76
1243da45e43242180bf8d09f6fe535e5f29e841644d483726a608588e21e1e71 boomba/spec-001b/flows.md:41–59,68–74,84–170
4a3307f9cd28d57e48ba368d6c68a692f75e8876c2ebd0405c8a5c474290e89e boomba/gates/002/integration.md:33–53
91197da3ef5019e1633b7960cb675bf5480612332bb99d54617d0c974f80ba1c boomba/client/HANDOFF.md:5–13,22–34
a228c93d72a1c90a022669bc793a7ddf5ec6244a27bc12b672ec8719f5c399c4 boomba/next-002/intent/HANDOFF.md:9–22
f165684da4c8eb50767bdf6fb23912b19c24dd7c2308e46b8dd60f2a3f74115f boomba/next-002/projection/HANDOFF.md:7–11
d6bbb5aa681545010e61f17cb03aa3c7ac211aec0d6644c4394cf4c5888559ef boomba/client/test/client.test.mjs:123–473
fc76c8f845efcd051a93820b2f4c9d1a1be4c9b16c3425de5e1ca87c8f20b9fb boomba/client/sync.mjs:24–72
e3ad5b1f5a9c54d2a8b22456aa4766013455baa94a7ef046e387a50b6ae05bb9 boomba/client/hud.mjs:23–33
fce7ec28ef32ed859fd3c2c2988b57ab5579f6f9c51506f930924ecd37893053 boomba/client/index.html:51–67
338bf20d91c1e246785d19dbd471a5018dec2dc4ced7acbb8d492c1d5b20a6eb boomba/client/style.css:12,89–103
6381a1220736e9e94b10e45318b79bed18bd4ee4bd6f3381d32bf2995ed62c84 docs/research/feature-evidence-matrix.md:20–35
e92600da4b5db608a65080eaee6a84f625eb78662475b4a9e2e778c17d10b10a docs/research/gameplay-events-r4.md:7–48
```

Tin cậy cao cho yêu cầu kỹ thuật local theo CONTRACT và D02–03, không suy từ lịch sử. Mẫu hình phòng/tia và HUD chỉ là mô tả gián đoạn (tin cậy vừa); R4 và bản reports trùng là một nguồn, ghi chú cùng clip không độc lập. Mốc phát khác HUD, Cường Trịnh đăng 28/05/2018 UTC+7 không xác nhận ngày quay, bản hay luật. Giờ UTC, tác giả/ngày không nêu, luật lịch sử và quyền media UNKNOWN. Không dùng media, không cần Muse tra Internet/YouTube cho task này.

**Giới hạn và bước sau:** timer thực có thể trễ do lịch trình trình duyệt; chưa đo browser/AT. Chỉ loopback tin cậy, ghế không xác thực. K03 vẫn tắt. Muse chuyển phiên mới `fix-003-recovery` đối chiếu SHA biên bản và dùng M/D/SHA sau ở trên làm đầu vào; hai ID chờ review và QA độc lập r2.
