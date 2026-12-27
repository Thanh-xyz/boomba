READY 03fe6500c9ba51fa752b126b0806548129ff03397ad956446a7fcbf2210165cc

## hud-003 · worker10 · đề nghị review/QA độc lập

- Menu tiếng Việt, mã chung, nhanh và chọn ghế riêng; nhãn, focus, bố cục co hẹp, hướng dẫn nhấn mới, rời/chơi lại. `renderHud` chỉ ghi `textContent` thay đổi của roster/HUD, không live theo tick. Hiện ghế, trạng thái, tầm, bom/ngòi, ô tia, đồ và khung cuối; không đọc `winner`, không quản lý control. K03 tắt theo giao kèo; kết luận chưa xác định thuộc `resultView`.
- Node v24.22.1, từ gốc: `timeout 60s node --check boomba/client/hud.mjs` và `timeout 60s node --check boomba/client/test/hud.test.mjs` mỗi lệnh exit 0. `timeout 60s node --test boomba/client/test/hud.test.mjs` exit 0, đạt 9/9, fail/skip/todo/cancel 0. `timeout 60s python3 -B -` (stdin, 4 đường dẫn dưới): cây HTML, tổ tiên vùng live, file thường và whitespace exit 0. Không HTTP/timer.
- Giới hạn: fixture DOM + `create/step` thật, không kiểm tích hợp, browser hay xác nhận phê duyệt. Gate tiếp: kiểm main tự mount và điều khiển, focus/tab ẩn, vùng thông báo, tương phản và reflow hẹp, hai tab nhanh/chọn ghế, giữ over, rời và tạo lượt mới. Có thể bỏ lỡ tia một nhịp giữa các snapshot.

### SHA-256 trước → sau (từ `boomba/client/`)

| File | Trước | Sau |
|---|---|---|
| index.html | `14cd5171fcc43258f25d4edad1514b7ee457888ddc451f2b8072dedc824fd9df` | `fce7ec28ef32ed859fd3c2c2988b57ab5579f6f9c51506f930924ecd37893053` |
| style.css | `e221421a20120a2a20f85daddf7c1363484f209ef694a7ebc765834ccf61a025` | `338bf20d91c1e246785d19dbd471a5018dec2dc4ced7acbb8d492c1d5b20a6eb` |
| hud.mjs | NEW | `e3ad5b1f5a9c54d2a8b22456aa4766013455baa94a7ef046e387a50b6ae05bb9` |
| test/hud.test.mjs | NEW | `8ecaa66f1dd61dcddbe67abebcd1c3f8777b78a5eb8a88d25c2b28c01ec1424d` |

Biên bản `boomba/gates/003/build/hud.md` NEW, loại khỏi D. Từ gốc, exit 0: `set -eo pipefail; printf '%s\0' boomba/client/{index.html,style.css,hud.mjs,test/hud.test.mjs} | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum`.

### Nguồn READ/PROPOSE · locator và SHA-256 toàn file local

Giao kèo cố định hud-003 trong đề bài thay cho README/CONTRACT đang viết. Tin cậy cao cho cấu trúc snapshot local từ core; các bàn giao và gate cũ không chứng minh runtime 003. Dưới `boomba/`:

- `spec-001b/flows.md:41–55,63–74,84–94,121–150` K01–03, D01–04, T28/33/40/50 `1243da45e43242180bf8d09f6fe535e5f29e841644d483726a608588e21e1e71`
- `gates/002/integration.md:33–53` `4a3307f9cd28d57e48ba368d6c68a692f75e8876c2ebd0405c8a5c474290e89e`
- `app/HANDOFF.md:5–15` `5548a656fc81f25060c78fd9149b84e1cce855f232039abc643451eabb6f94d9`
- `client/HANDOFF.md:22–34` phím và hình ghế 001, không dùng hướng dẫn giữ phím `91197da3ef5019e1633b7960cb675bf5480612332bb99d54617d0c974f80ba1c`
- `client/test/client.test.mjs:64,91–99` `e62611468933aafae3e39e6aff3dc050ed3bdbdd24687f9eda65afe697d23f77`
- `core/HANDOFF.md:36–44` `28301e01e5aeb1d760cd61fd51b269588c7123260b068c8f0d14ecc7ade708f6`
- `core/index.mjs:24–31,57–65,68–102,107–128` `5c1b21bd08d27c43e03765c8bb4eea2cde2515ac7b7306383d698e00d2ad5210`

Tư liệu phái sinh đọc tại gốc, không truy cập media. Quyền tái dùng tư liệu UNKNOWN, chỉ dùng giao diện và mã tự tạo của dự án.

- `docs/research/feature-evidence-matrix.md:20–35` ghi nhận hình tia, vật phẩm, ghế chờ; không chốt luật `6381a1220736e9e94b10e45318b79bed18bd4ee4bd6f3381d32bf2995ed62c84`
- `docs/research/gameplay-events-r4.md` = `reports/Giải mã diễn biến trận Boom Bá.md`:7–48, một nguồn `e92600da4b5db608a65080eaee6a84f625eb78662475b4a9e2e778c17d10b10a`
- `research_notes/Giải mã diễn biến trận Boom Bá/` cùng nhóm R4, dòng 1–7 mỗi file: `A-bombs.md` tâm tia, không đo ngòi `2abab2540d8680979c158e86735cacdda66b916194ef753b62b0f53321eaefc7`; `B-endgame.md` thiếu đoạn qua 0 `7569bf023f050b469ba6c8d9d7799dcb4d00f4f7979ddbce796a9a3d93a98c69`; `C-rescue.md` hai lượt cùng `hkW80JDeLAA` `b243ee75b5b8f70d842d619339916bcbb36f3883ecd20e34f48377859a066166`.

Mẫu ≠ liên tục; 28/05/2018 UTC+7 là ngày đăng, giờ UTC và bản quay UNKNOWN. Tin cậy thấp cho suy luật lịch sử 2018: ghế/ready, tầm, ngòi, dây chuyền, đồ, hòa chỉ là local/suy luận. Không đủ chứng cứ kẹt/cứu; không thêm cứu, kinh tế hay thưởng. Muse (nghiên cứu riêng): có đoạn Việt Nam 2018 liền hình, xác định bản, thấy chọn ghế, thao tác đặt tới tâm tia, tiếp xúc cứu và HUD qua 0 tới bảng kết quả không?
