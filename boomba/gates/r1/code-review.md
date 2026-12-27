FINDINGS 3ff090954673b1d33f7c52841dd92b2ff09b825fbdb41256d2d84ed39c03190f

# Review độc lập 001 — worker7, R1

**Không qua cổng.** 3/4 READY. Client thiếu mã và test; mở trang thật trả 500. 23/23 test của ba phần còn lại đạt, không thay thế test client. P trước = P sau = mốc ở dòng 1. Đường dẫn dưới đây tính từ `boomba/`, trừ `AGENTS.md` và `docs/` tính từ gốc repo.

## Phát hiện

### CR-1 — Chặn tích hợp · owner client = worker10

- **Vị trí:** `client/HANDOFF.md:1-5` ghi BLOCKED; `app/README.md:7-10`, `app/CONTRACT.md:32-39` yêu cầu ba file. `app/start.mjs:5-10,32-40` đọc file thật; `app/test/start.test.mjs:13-23,38-49` chỉ trả URL giả.
- **Tái hiện:** `stat -c '%A %n' boomba/client/{index.html,style.css,main.mjs,test/*.test.mjs}` không tìm thấy cả bốn mục. Thư mục chỉ có HANDOFF; `node --check boomba/client/main.mjs` exit 1, `MODULE_NOT_FOUND`. Với `await start()` không fixture, GET `/`, `/client/style.css`, `/client/main.mjs` đều 500 JSON. Không thể chơi theo README, kiểm phím, render, ESM client, poll hay cleanup.
- **Lý do có thể xác định:** theo HANDOFF dòng 3, patch bị `Permission denied: edit` cả khi tạo HTML cùng CSS và khi tạo riêng HTML; ghi được HANDOFF. Đây là báo cáo từ worker10 về công cụ edit, không phải lỗi đọc HTTP hiện tại. Không đủ nguồn trong phạm vi để quy cho quyền hệ thống tệp hay một cấu hình cụ thể. Exit 0 của dispatch `20261226-094555-208bd5c2` không xác nhận giao hàng.
- **Kỳ vọng:** điều phối viên kiểm quyền edit đúng phạm vi trước khi giao phiên mới. Có đủ ba file thường, GET 200 đúng `text/html`, `text/css`, `text/javascript` UTF-8 và có `client/test/*.test.mjs` với số test > 0, tất cả đạt. Kiểm hai người local, mất focus, replay, hai ghế, đồng bộ trạng thái, dừng poll/input khi rời/đóng/lỗi và vào phòng mới; kiểm nguồn tài nguyên tự tạo khi có client.

### CR-2 — Sai mô tả trách nhiệm bắt lỗi tick · owner server = worker11

- **Vị trí:** `server/HANDOFF.md:11` nói app tự xử lý lỗi vòng tick. `server/index.mjs:97-105` gọi `step` trực tiếp; `app/start.mjs:25-41,50` chỉ bắt lỗi HTTP, không bắt lỗi trong callback timer.
- **Tái hiện:** `node --input-type=module`, dùng `mock` của `node:test`, bật `mock.timers.enable({apis:['setInterval']})`, truyền vào `start({server})` fixture `createRooms()` có `tick(){throw err}` và `handle`, `close` rỗng. `assert.throws(() => mock.timers.tick(100), e => e === err)` đạt; đã đóng app và reset timer. Ngoại lệ thoát khỏi callback. Không thấy core thật ném lỗi với input đúng hợp đồng.
- **Kỳ vọng:** sửa mô tả trong bàn giao server để ghi rõ giả định `step`/`tick` không ném và app chưa có xử lý ngoại lệ timer. `app/CONTRACT.md:13,30` chỉ quy định nhịp và đóng; không coi phục hồi lỗi là yêu cầu mới của app 001.

## Đối chiếu bốn phần và nguồn local

| Phần | Bàn giao, test độc lập | Kết quả đối chiếu |
| --- | --- | --- |
| Core 9 | `core/HANDOFF.md:1,12-21` READY · 11/11 | `core/index.mjs:1-32,42-65,68-128`: ESM thuần, sân sinh theo seed, sao chép state, cặp hành động theo ghế `idle/up/down/left/right/bomb`, một bước mỗi lần gọi. `play` có `winner:null`; `over` giữ khung cuối, thắng 0/1 hoặc hòa null, ưu tiên loại người trước giới hạn 600. `core/test/core.test.mjs:27-85,103-246`: 256 seed, freeze và replay JSON, va chạm, ngòi, tia, dây chuyền, nhặt đồ, kết quả. Khớp `app/CONTRACT.md:5-9`. |
| Client 10 | `client/HANDOFF.md:1-8` BLOCKED · **0 test, không đạt** | CR-1. Không chạy riêng `node --test boomba/client/test/*.test.mjs` vì không có thư mục test; exit 0 với 0 test là kết quả worker10 ghi ở dòng 5, không phải lần chạy mới. |
| Server 11 | `server/HANDOFF.md:1,5-15` READY · 5/5 | `server/index.mjs:2-24,32-114`: 5 POST JSON, schema, giới hạn 1024 byte, lỗi JSON; ghế 0 tạo, một ghế 1 vào, seed 1. Chỉ nhận khi play; seq từng ghế từ 1 tăng nghiêm ngặt, lệnh cuối mỗi tick rồi reset idle. waiting/closed có state null, play/over theo phase. Leave đóng, 600 tick không hoạt động xóa trước step, close xóa hết. `server/test/rooms.test.mjs:46-141` dùng core giả. Khớp `app/CONTRACT.md:11-26`; lưu ý CR-2. |
| App 12 | `app/HANDOFF.md:1-13,26-28` READY · 7/7 | `app/start.mjs:5-10,18-70`: import ESM không tự listen, nạp động core/server, loopback, chuyển nguyên `/api/*`, 4 GET cố định, MIME đúng theo bảng khi có file, ngoài danh sách 404. Timer 100 ms, close lặp an toàn, CLI có SIGINT/SIGTERM. `app/test/start.test.mjs:26-124` kiểm 99/100 ms, dừng và tái dùng cổng. `app/README.md:7-21`, `app/ROADMAP.md:3-14,16-70` tách fixture, QA sau ghép và kế hoạch 002–008; không coi kế hoạch là kết quả. |

**Luật thử và tài nguyên:** `docs/research/gameplay-events-r4.md:7,15-20,24-35,39-46` chỉ đối chiếu mẫu ảnh, có vị trí vật và tâm tia, không xác nhận thao tác, ngòi, dây chuyền, hồi sinh hoặc xử hòa. 100 ms, ngòi 16 tick (1,6 giây mô phỏng), loại trực tiếp và giới hạn 600 tick là lựa chọn thử (`core/HANDOFF.md:15-21,31`), không phải số đo năm 2018. Sân sinh bằng mã `core/index.mjs:7-22`; không thấy media ngoài trong 13 file. Chưa thể kết luận về hình/âm thanh client. Độ chắc cao cho file và hành vi đo được; chưa xác định nguyên nhân sâu của từ chối edit. Không thẩm định evidence hay truy cập liên kết ngoài.

## Lệnh và kết quả từ gốc repo

- Đọc `AGENTS.md`, bốn HANDOFF, toàn bộ mã, test và tài liệu nêu trên. `git --version` 2.43.0; `node --version` v24.22.1.
- `git --no-optional-locks status --short -uall -- boomba/{app,client,core,server}` → 13 file `??` (6/1/3/3). `git diff --check -- boomba/{app,client,core,server}` → exit 0, không kiểm file untracked. Đã kiểm trực tiếp cây file; `find boomba/{app,client,core,server} -type l -print` không trả dòng nào trước/sau.
- `node --check` lần lượt với `boomba/app/start.mjs`, `boomba/core/index.mjs`, `boomba/server/index.mjs` đều exit 0; client xem CR-1. `node --test boomba/{app,core,server}/test/*.test.mjs` → exit 0, 23 đạt, 0 lỗi, 0 bỏ qua.
- `node --input-type=module` qua stdin, `start()` thật trên loopback cổng 0, `fetch` bốn route và `/client/index.html`: ngoài CR-1, `/core/index.mjs` 200 `text/javascript; charset=utf-8`, `/client/index.html` 404. POST create → waiting/null → join → input ghế 0 seq 1 bomb → poll state. Bomb ở tick 1, hai ghế khớp replay `create(1)` + `[bomb,idle]` rồi 16 bước idle, `over` tick 17, `winner:1`. Leave → closed/null, gọi close đồng thời hai lần đạt. Đây không phải QA trình duyệt.
- P trước/sau: `find boomba/app boomba/client boomba/core boomba/server -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum` → cùng giá trị dòng 1. Chỉ ghi `boomba/gates/r1/code-review.md`.

## Rủi ro và bước tiếp

Một tab poll tiếp có thể giữ phòng chưa đóng vô hạn (`server/index.mjs:80-86,97-105`); poll chậm có thể bỏ lỡ tia một tick. Chỉ dùng trên máy tin cậy. Sau CR-1/CR-2, điều phối viên chốt P mới, giao review lại và QA độc lập hai tab, kiểm cleanup, khung cuối và Ctrl+C. Muse nếu cần xác minh lịch sử: tìm YouTube đoạn liền hình có dấu phiên bản Việt Nam 2018, từ chờ tới vào trận, thao tác đặt/rời ô tới đầu tia và HUD qua 0 tới kết quả; ghi URL, mốc, chỗ cắt và độ chắc. Không cần nguồn ngoài để xác nhận hai phát hiện kỹ thuật.
