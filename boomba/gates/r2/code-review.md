BLOCKED 5250bac48eb5ddad1a95cca0f83bab6713490072610db58a0d398a46e2b4b54b

# worker7 · review độc lập 001 · r2

**3/4 READY. CR-1, CQ-1, CQ-2 vẫn mở ở client (worker10).** Thiếu cả ba tài nguyên và bộ test; GET trang thật trả 500. CR-2 đã đóng về tài liệu. LB không có ID lỗi r1; đã kiểm lại, không kế thừa CLEAN. Chỉ ghi `boomba/gates/r2/code-review.md`. Đường dẫn dưới đây tương đối với `boomba/`, trừ `AGENTS.md` và lệnh chạy từ gốc repo.

## Đối chiếu từng ID và cách tái hiện

- **CR-1 — mở**, `gates/r1/code-review.md:9-14`, `client/HANDOFF.md:1-8`, `gates/fix/client.md:1-12`. `stat -c '%F %n' boomba/client/{index.html,style.css,main.mjs,test/client.test.mjs}` báo thiếu cả bốn; cây client chỉ có HANDOFF BLOCKED. Worker10 báo patch bị `Permission denied: edit` lần nữa; chưa xác định nguyên nhân sâu, không thử ghi client. Không có ESM client để kiểm local hay hai tab.
- **CQ-1 — mở**, `gates/r1/code-qa.md:9-18`. Dùng `node --input-type=module` qua stdin, import `start` từ `./boomba/app/start.mjs`, `await start({port:0})` không fixture, `fetch(url+path)` rồi đóng trong `finally`. GET `/`, `/client/style.css`, `/client/main.mjs` đều **500** JSON `{"error":"Internal server error"}` thay vì 200 HTML/CSS/JS UTF-8. GET `/core/index.mjs` 200 `text/javascript; charset=utf-8` khớp nội dung file; `/client/index.html` 404 đúng. `app/CONTRACT.md:32-41`, `app/README.md:7-10,21`, `app/start.mjs:5-10,32-40` ánh xạ đúng; `app/test/start.test.mjs:13-23,38-49` giả lập đọc file. Cùng nguyên nhân với CR-1, không quy lỗi riêng cho app.
- **CQ-2 — mở**, `gates/r1/code-qa.md:20`, `client/HANDOFF.md:5`. `node --check boomba/client/main.mjs` exit 1 `MODULE_NOT_FOUND`; `node --test boomba/client/test/*.test.mjs` exit 0 **0 test**. Cần test thực thi > 0, không bỏ qua; tổng ba phần khác không bù được.
- **CR-2 — đóng**, worker11, `gates/r1/code-review.md:16-20`, `gates/fix/server.md:1-11`. `server/HANDOFF.md:11` nay ghi giả định `step`/`tick` không ném và app không bắt ngoại lệ timer. Đúng với `server/index.mjs:97-105`, `app/start.mjs:25-41,50` và phạm vi `app/CONTRACT.md:13,30`. Chạy stdin với `node:test` mock riêng `setInterval`, truyền `server.createRooms()` có `tick(){throw err}` và `handle,close` rỗng: 99 ms chưa gọi, thêm 1 ms `assert.throws` nhận chính `err`; đã đóng và reset. Sửa đúng mô tả, không phải thêm khả năng phục hồi lỗi.

## Snapshot và kiểm tra Git/Node

P trước = P sau = dòng 1, khác r1 `3ff090954673b1d33f7c52841dd92b2ff09b825fbdb41256d2d84ed39c03190f` (`gates/r1/{code-review,code-qa}.md:1`). Tính hai lần, trước và sau các phép thử:

```sh
for d in boomba/{app,client,core,server}; do echo "$d"; find "$d" -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum; done
find boomba/app boomba/client boomba/core boomba/server -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum
```

| Phần · HANDOFF.md:1 | D trước = D sau r2 | Đối chiếu biên nhận |
| --- | --- | --- |
| app 12 READY | `53e96ae18befec6c497e80e3fc0a5be710e8831439e1d4edff17474d425047a2` | NOOP khớp D gốc `gates/fix/app.md:1-7` |
| client 10 BLOCKED | `8786dbea2eaf9bd47222ec24d95ed57d0db6b1824382d883ffc9637d68cba7ad` | Khớp D trước/sau `gates/fix/client.md:5-7`, không phải FIXED |
| core 9 READY | `37ed4871d67a4aa80cfa249e54381b7cc994580cf9b396caceaee74509665455` | NOOP khớp D gốc `gates/fix/core.md:1-7` |
| server 11 READY | `4ecb6e38af73b0bc36e8dc42c4f0fd423cede722b283abfc7dba21b90f711e43` | FIXED khớp D sau `gates/fix/server.md:1-7`; D cũ theo biên nhận `3dd8e9d56efff287f64cd16d045b88e27a5575f8b674d691b28e3935b4edd3ca` |

Các D gốc lấy từ biên nhận; không có bản tracked cũ để diff từng byte. Đã kiểm trực tiếp nội dung và hành vi hiện tại.

- Git 2.43.0, Node v24.22.1. `git status --short -uall -- boomba/{app,client,core,server}` → 13 `??` (6/1/3/3) trước/sau. `git diff --check -- boomba/{app,client,core,server}` → 0, không bao phủ untracked. `git ls-files --others --ignored --exclude-standard -- boomba/{app,client,core,server}` trống. `find boomba/{app,client,core,server} -printf '%y %p\n'` chỉ các thư mục, tài liệu, entry và test đã nêu; kiểm lại `! -type f ! -type d -print` trống, không symlink/file lạ.
- Với `git ls-files --others --exclude-standard -z -- boomba/{app,client,core,server}` chạy `git diff --no-index --check -- /dev/null "$f"` từng file: 13 exit 1 vì khác file rỗng, không chẩn đoán whitespace. Node `lstatSync/readFileSync` + assert 13/13 file thường, không rỗng, không CR/NUL, không space/tab cuối dòng, đúng một LF cuối.
- `node --check` từng `boomba/app/start.mjs`, `boomba/core/index.mjs`, `boomba/server/index.mjs` → 0; client xem CQ-2. `node --test boomba/{app,client,core,server}/test/*.test.mjs` → 0, 23/23 đạt. Chạy riêng `node --test boomba/$d/test/*.test.mjs`: app 7, **client 0**, core 11, server 5; fail/skip/cancelled/todo đều 0. Chỉ 3/4 bộ có test.

## Kiểm chứng độc lập ESM, replay và loopback

Nguồn local: `AGENTS.md:3-6`, bốn HANDOFF, mã/test và tài liệu app, ba báo cáo r1 và bốn biên nhận fix dẫn tại đây. Các phép thử bổ sung dùng `node --input-type=module` qua stdin với `node:assert/strict`, không lưu phòng. Độ chắc cao với snapshot và các kết quả tái hiện dưới đây; không suy thành QA browser.

- `app/CONTRACT.md:5-9`, `core/index.mjs:7-32,42-65,68-128`, `core/test/core.test.mjs:27-85,103-246`: ESM thuần `create/step`, sân sinh theo seed, va chạm, nhặt đồ, nổ dây chuyền, khung cuối. Tự so từng tick với nhánh JSON, đóng băng đầu vào, kiểm bốn mảng mới. Seed 0 `bomb/idle`, 42 `idle/bomb`, 4294967295 `bomb/bomb`, 11 `right/left`, sau đó idle: lần lượt thắng 1, 0, hòa ở tick 17 có tia và hòa tick 600 không tia; 36 cặp lệnh sau mỗi kết quả giữ nguyên state.
- `app/CONTRACT.md:11-30`, `server/index.mjs:2-24,27-114`, `server/test/rooms.test.mjs:46-141`, `server/HANDOFF.md:5-15`: `createRooms` trả `handle/tick/close`; năm POST JSON, schema, giới hạn 1024 byte, lỗi `{error}`, seq tăng từ 1 riêng từng ghế, giữ lệnh cuối rồi reset idle. `app/start.mjs:18-70`, `app/test/start.test.mjs:26-124`: import không tự listen, chuyển API, bind loopback, tick 100 ms, close lặp. CLI `node boomba/app/start.mjs` chạy riêng hai lần, GET core 200, SIGINT và SIGTERM đều thoát 0, mở lại được cổng.
- **LB r1** `gates/r1/loopback.md:7-21`: chạy lại HTTP với app/server/core thật, mock riêng đồng hồ `setInterval` để so chính xác 99/100 ms. Hai phòng waiting/null, join ghế 1, join thừa 409; hai ghế cùng tick khớp `create(1)` + `step`. A `right/left` seq 1,2 → x `[3,9]` tick 2, lặp seq 409, B vẫn idle. Ghế 1 rời A → cả hai closed/null, B `down/up` → y `[2,6]` tick 3, rời B → closed/null. Không phát hiện lỗi LB trong phạm vi này.
- **Hết hạn:** lần đầu phép thử mở rộng kỳ vọng sai 200 cho A khi đã 600 tick, nhận 404 vì A đóng trước B một tick. Chạy lại cả luồng, tính riêng tuổi mỗi phòng: closed còn ở 599, 404 ở 600 dù đọc; waiting và play bỏ không cũng 404 ở 600. Đọc play tại 599 giữ trận đến over hòa 600; đọc over gia hạn, ngừng đọc 600 tick thì 404. Khớp `server/index.mjs:80-86,97-105`.
- **Timer thật** đối chiếu `gates/r1/code-qa.md:45-49`: hai phòng nối tiếp, mỗi trận seq 1 `bomb/left` rồi trận mới `right/bomb`; poll hai ghế cách khoảng 40 ms, cùng 18 tick 0–17 khớp replay, bom tick 1, over tick 17 thắng 1 rồi 0. Input sau over 409, khung giữ qua 220 ms, leave ghế 0 → cả hai closed/null. `close()` song song rồi gọi lại, GET bị từ chối, mở lại cùng cổng đạt. Không yêu cầu mã lỗi transport cụ thể.

## Giới hạn, rủi ro và bước tiếp

- `app/CONTRACT.md:3,13`, `app/ROADMAP.md:3-14,16-70`, `core/HANDOFF.md:15-21,31` tách luật thử, mục tiêu 002–008 khỏi dữ kiện 2018. Nhịp 100 ms, ngòi 16, giới hạn 600 và luật thắng/hòa là thiết kế thử. `core/index.mjs:7-22` sinh sân bằng mã, không thấy media ngoài trong 13 file; chưa có client để kiểm tài nguyên nguyên gốc. Không duyệt evidence hay xác minh niên đại.
- **Muse/điều phối:** xác nhận quyền edit đúng phạm vi `boomba/client/{index.html,style.css,main.mjs,test/client.test.mjs,HANDOFF.md}` gồm tạo thư mục test (`gates/fix/client.md:17`), cấp browser thật cho QA (`gates/r1/code-qa.md:22-26` ghi thiếu ở r1). Không cần Internet/YouTube để xử lý blocker kỹ thuật. Nếu cần xác minh lịch sử riêng, Muse tìm đoạn liền hình có dấu bản Việt Nam 2018 từ chờ tới vào trận và đặt/rời ô bom; ghi URL, mốc, chỗ cắt và độ chắc, không suy từ năm đăng.
- **Giao worker10 phiên sửa mới** cho cả ba ID mở; sau đó chốt D/P mới, giao **review và QA độc lập ở phiên mới**, chạy lại bốn bộ test, bốn GET và kiểm browser thật. Chưa thể kiểm local hai người, phím/mất focus, Canvas, đồng hồ, khung cuối, chơi lại; hai tab tạo/chờ/nhập, đồng bộ cùng tick, rời/đóng/lỗi mạng/tạo lại và ngừng poll/input cũ (`client/HANDOFF.md:8`, `app/README.md:7-11`). Một tab poll tiếp có thể giữ phòng vô hạn; poll chậm có thể bỏ tia một tick. Chỉ thử trên máy tin cậy. Không dùng kết quả HTTP thay nghiệm thu UI.
