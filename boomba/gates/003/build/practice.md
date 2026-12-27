READY 5cad9ef162eb862726b21db1c595f27de1807e4ee176a0bf89e921de445598c0

worker12 · practice-003 · Chỉ phần độc lập, chờ review và QA khác tác giả. Tạo `boomba/client/practice.mjs:1–130` (menu luyện né, seed 1, ghế 0/1, sửa 0–16 bước, chạy drill, xem từng khung riêng, reset), `boomba/client/test/practice.test.mjs:1–221` và biên bản `boomba/gates/003/build/practice.md` (NEW, ngoài D). Không hook toàn cục, timer, HTTP hay lưu trữ.

## Kiểm tra tác giả · gốc repo · Node v24.22.1

- `timeout 60s node --check boomba/client/practice.mjs` và `timeout 60s node --check boomba/client/test/practice.test.mjs`: mỗi lệnh exit 0.
- `timeout 60s node --test boomba/client/test/practice.test.mjs boomba/next-002/drill/*.test.mjs boomba/next-001c/core/*.test.mjs`: exit 0, 29/29 đạt (10 mới + 12 + 7); fail/skip/todo/cancel đều 0. Fixture DOM và draw ghi nhận state, drill/replay/core thật. So từng khung `:56–72`, hai ghế sống/chết và null `:88–116`, chết dù dừng ở 3 thì sống, chặn/đứng, 16/17 `:118–167`, lặp/ẩn/reset `:169–221`.
- `set -eo pipefail; printf '%s\0' boomba/client/practice.mjs boomba/client/test/practice.test.mjs | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum` → exit 0, D dòng đầu. SHA-256 byte nguyên file trước → sau:
  - `boomba/client/practice.mjs` NEW → `6f243b3275e87c0383b8d4ee69d2466d403a215ae60cc56cd62d388421ba3a92`
  - `boomba/client/test/practice.test.mjs` NEW → `a8f235abff2024f7b12bd8e0075465633e24bf4eac03b65dada2d9264aad55bb`

## READ/PROPOSE · nguồn cục bộ, SHA-256 toàn tệp không đổi

M `docs/research/feature-evidence-matrix.md:20–35`; R `docs/research/gameplay-events-r4.md:7–48` = `reports/Giải mã diễn biến trận Boom Bá.md` (cmp 0, một nguồn); A/B/C `research_notes/Giải mã diễn biến trận Boom Bá/{A-bombs,B-endgame,C-rescue}.md:1–7`, ghi chú cùng nhóm R, không cộng xác nhận độc lập.

- M26–28/R24–35/A3,7 thuật lại vật ở lại và tâm tia gần chỗ rời (HA YEN, Bắc Cực 5, đăng 28/11 năm 2017, mẫu 00:58–01:04); vừa cho liên hệ vị trí, không đo ngòi. R39–46/B3 không giải quyết qua 0; R11–20/C3,7 (`hkW80JDeLAA`, Cường Trịnh, đăng 28/05/2018, 00:18–26 và 03:24–32) chưa chứng minh kẹt/cứu. Mẫu không liên tục; ngày đăng UTC+7 không có giờ, thời điểm UTC, ngày quay, bản 2018 và quyền tái dùng media UNKNOWN. Chỉ dùng mã/vẽ dự án. Ghế/ready, tầm, ngòi, dây chuyền, vật phẩm và hòa là local/suy luận; không thêm cứu, kinh tế hay thưởng.
- Hợp đồng 003 theo prompt, CT 001 qua `boomba/spec-001b/flows.md:41–55,63–65,84–89,94,166,184` (K01–03, D01/D04, T01–06/11, B04); không đọc CONTRACT đang làm. K03 tắt, không suy từ winner. `boomba/gates/002/integration.md:33–53` chỉ là mốc trước. Tin cậy cao cho API local do đối chiếu mã và ca thử: drill HANDOFF:7–9 và drill.mjs:1–40 (tick 1 đặt, 2–17 đi/đệm; sống cuối chuỗi khác k nhỏ nhất lấy k lệnh đầu rồi đứng yên; null không có k); replay HANDOFF:7–9 và replay.mjs:1–25; core HANDOFF:36–44, index.mjs:24–31,42–65,107–129; client HANDOFF:11–13, test 001:101–109.

```text
6381a1220736e9e94b10e45318b79bed18bd4ee4bd6f3381d32bf2995ed62c84  M
e92600da4b5db608a65080eaee6a84f625eb78662475b4a9e2e778c17d10b10a  R (cả hai)
2abab2540d8680979c158e86735cacdda66b916194ef753b62b0f53321eaefc7  A
7569bf023f050b469ba6c8d9d7799dcb4d00f4f7979ddbce796a9a3d93a98c69  B
b243ee75b5b8f70d842d619339916bcbb36f3883ecd20e34f48377859a066166  C
1243da45e43242180bf8d09f6fe535e5f29e841644d483726a608588e21e1e71  boomba/spec-001b/flows.md
4a3307f9cd28d57e48ba368d6c68a692f75e8876c2ebd0405c8a5c474290e89e  boomba/gates/002/integration.md
28301e01e5aeb1d760cd61fd51b269588c7123260b068c8f0d14ecc7ade708f6  boomba/core/HANDOFF.md
5c1b21bd08d27c43e03765c8bb4eea2cde2515ac7b7306383d698e00d2ad5210  boomba/core/index.mjs
91197da3ef5019e1633b7960cb675bf5480612332bb99d54617d0c974f80ba1c  boomba/client/HANDOFF.md
e62611468933aafae3e39e6aff3dc050ed3bdbdd24687f9eda65afe697d23f77  boomba/client/test/client.test.mjs
688d9a070c46dc5411a2596f92fe679fdd4ec0c860cce7aa7334f53061eaae18  boomba/next-001c/core/HANDOFF.md
0424245bea457baf4083e2aba3a8695277958467cc40006a555894160453134a  boomba/next-001c/core/replay.mjs
3c63e31483fd9cfe7494c7724621f3eab0cf1707763cb16f0a25caebba7c0459  boomba/next-001c/core/replay.test.mjs
b1004562137bab53599405c0de406f5767dddefd4196e6560b30fbf111a8e3c2  boomba/next-002/drill/HANDOFF.md
5b89ebf0c72e546815daede914adbc3fd74e40e4cb733b8945219fe01512f98b  boomba/next-002/drill/drill.mjs
a100c8b6e791620d081b091919a05b02ece2db040cc0289d7b2f1eb1cafbeeff  boomba/next-002/drill/drill.test.mjs
```

Rủi ro: chưa kiểm main, draw thật, focus/trình duyệt hoặc tích hợp. Orchestrator giao gate độc lập kiểm mount một lần, chuyển menu → trận có reset, không mang phím, canvas và điều hướng thực. Muse: không thiếu nguồn cho bài local; nếu xét lịch sử riêng, có đoạn Việt Nam 2018 liền hình rõ bản chạy, thao tác đặt, rời ô và tâm tia không?
