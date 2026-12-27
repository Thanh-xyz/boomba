CLEAN cab6b1a4a0aadd93ab43576cdc09495c011550da09d1022aeea5c2f3e6d0da51

# worker8 · QA độc lập 001b · r1

**Mode FALLBACK · INFRA-BROWSER.** 4/4 READY, 42/42 test theo thư mục, HTTP thật và hai luồng client trên fixture Node đạt. Không phát hiện lỗi sản phẩm CQB-n trong phạm vi đã chạy. **Không phải browser E2E**: browser thoát trước khi xuất DOM. Chỉ ghi `boomba/gates/001b/r1/code-qa.md`; không sửa sản phẩm, ghi Git, cài đặt, đổi chính sách hay phát hành.

## Snapshot và kiểm tra từ gốc repo

P trước = P sau = `cab6b1a4a0aadd93ab43576cdc09495c011550da09d1022aeea5c2f3e6d0da51`.

| Phần / owner | HANDOFF | D trước = sau | `node --test` riêng |
|---|---|---|---:|
| app / worker12 | READY | `741b93e7d73dcf29c280d7e8855d7a1d161bfc5f6121630fdc8ece8cf2ceb024` | 8/8 |
| client / worker10 | READY | `711e32bbd073ce3884e9408fb7d8b1fa12f2f0b1d24699591ce40e0e74c2a97a` | 11/11 |
| core / worker9 | READY | `6e500730ed8ab6d2f2309620a5618c4e62abc35113e979f1af74698fc55f066d` | 15/15 |
| server / worker11 | READY | `89fd7209b675b3bc2af53b770364838ac0731efd7d1e2380f7adc08c9b488401` | 8/8 |

```sh
find boomba/app boomba/client boomba/core boomba/server -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum
for d in app client core server; do
  find boomba/$d -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum
done
find boomba/{app,client,core,server} -printf '%y %p\n' | LC_ALL=C sort
git --no-optional-locks diff --check -- boomba/{app,client,core,server}
git --no-optional-locks diff --cached --check -- boomba/{app,client,core,server}
git --no-optional-locks status --porcelain=v1 -uall -- boomba/{app,client,core,server}
git --no-optional-locks ls-files -z --others --exclude-standard -- boomba/{app,client,core,server}
for f in boomba/{app,client,core,server}/{*.mjs,test/*.mjs}; do node --check "$f" || exit 1; done
node --test boomba/client/test/client.test.mjs
for d in app client core server; do node --test boomba/$d/test/*.test.mjs; done
for f in boomba/core/test/replay-boundary.test.mjs boomba/server/test/lifecycle.test.mjs boomba/app/test/loopback.test.mjs; do node --test "$f"; done
```

- Node `v24.22.1`. Đủ 20 file thường, không symlink hay mục đặc biệt. Hai lệnh diff exit 0 nhưng cả 20 file là `??`. Đưa danh sách `ls-files -z` qua Node (`lstatSync`, `readFileSync`, `TextDecoder` fatal, `assert/strict`): 20/20 không rỗng, UTF-8, không NUL/CR/space hoặc tab cuối dòng, đúng một LF cuối file.
- `--check` qua 4 entry và 7 module test. Lệnh client đích danh 11/11. Tất cả lần chạy test exit 0, **fail/cancelled/skipped/todo đều 0**. Không cộng lần chạy lại vào 42.
- Xác minh tên ca trong suite, đọc test mới và chạy đích danh: **4/4 replay** `001-timeout`, `001-win-1`, `001-win-0`, `001-double-ko` (599→600, ba ca đặt ở 584, hai bước muộn); **3/3 lifecycle** (TTL riêng 599/600, đọc gia hạn waiting/over nhưng không closed, leave loại input chờ; tick tay, core giả); **1/1 harness** (loopback, core/server thật, interval giả tiến 100 ms, hai ghế khớp replay, thắng 1, input muộn 409 rồi đóng). Timer và GET thật kiểm riêng dưới đây.

## Đối chiếu ID cũ

| ID / owner | Tái hiện và kỳ vọng | Thực tế r1 |
|---|---|---|
| CR-1 / 10 | Kiểm `client/{index.html,style.css,main.mjs,test/client.test.mjs}` phải có thật | Đủ 4 file thường; HTML trỏ đúng CSS/module. Không tái hiện thiếu file. |
| CQ-1 / 10 | `start({port:0})`, GET tài nguyên theo CONTRACT: 200 đúng MIME, charset, byte; đường ngoài bảng 404 | Đạt 4/4 và 404 như bảng dưới. Không còn ba GET 500 của r2. |
| CQ-2 / 10 | `node --check boomba/client/main.mjs` và chạy test client đích danh lẫn glob; phải exit 0 và thực chạy >0 | Cú pháp exit 0, 11/11 mỗi lệnh, không bỏ qua. |
| CR-2 / 11 | Tài liệu phải nêu `tick`/`step` được giả định không ném, không hứa app bắt lỗi timer. Bọc `createRooms` thật, ném sentinel sau `tick` đầu bằng `start({port:0,server})` riêng. | `once(process,'uncaughtException')` nhận đúng sentinel; `finally await app.close()`, sau 230 ms vẫn chỉ 1 tick. Khớp `server/HANDOFF.md` và `app/start.mjs:50`. Đây là lỗi tiêm, không phải core thật tự ném. |

## Kiểm độc lập qua `node --input-type=module` trên stdin

**Core.** `node:assert/strict`, `create` và `step` thật. Hai nhánh cùng seed, một nhánh round-trip JSON mỗi bước, đóng băng sâu state và cặp lệnh trước bước, so sâu từng tick. Ngoài lệnh nêu dưới dùng idle. Mỗi kết quả thử tiếp toàn bộ 6×6 cặp lệnh; 216/216 giữ nguyên khung cuối, trả state và bốn mảng mới.

| Seed · tick lệnh | Lệnh 0/1 | `over` kỳ vọng = thực tế: tick / kết quả / ô tia |
|---|---|---|
| 0 · 1 | bomb/idle | 17 / thắng 1 / 5 |
| 42 · 1 | idle/bomb | 17 / thắng 0 / 5 |
| 4294967295 · 1 | bomb/bomb | 17 / cả hai chết, hòa / 10 |
| 11 · 1 | right/left | 600 / cả hai sống, hòa / 0 |
| 701 · 584 | idle/bomb | 600 / thắng 0 / 5 |
| 32 · 584 | bomb/bomb | 600 / cả hai chết, hòa / 10 |

**HTTP.** `import {start} from './boomba/app/start.mjs'`, `const {url,close}=await start({port:0})`, chỉ `http://127.0.0.1:<cổng>`, timer thật, `fetch`, `assert/strict`, `finally { await close() }`. Không tiêm fixture. So `Buffer.from(await res.arrayBuffer())` với `readFile` và giải mã UTF-8 nghiêm ngặt.

| GET | Kỳ vọng = thực tế | Byte khớp |
|---|---|---:|
| `/` → `client/index.html` | 200 `text/html; charset=utf-8` | 2649 |
| `/client/style.css` | 200 `text/css; charset=utf-8` | 3161 |
| `/client/main.mjs` | 200 `text/javascript; charset=utf-8` | 11008 |
| `/core/index.mjs` | 200 `text/javascript; charset=utf-8` | 4219 |
| `/client/index.html` | 404 | — |

1. POST JSON `/api/create` hai lần → hai phòng khác nhau, ghế 0 `waiting/null`. `/api/join` A ghế 1; ghế thứ ba 409 `{error}`, B vẫn chờ. Join B. Poll `/api/state` song song hai ghế, tối đa 160 vòng mỗi điều kiện, nghỉ 25 ms, timeout 2 s/request. So sâu toàn bộ phản hồi cùng tick và đối chiếu replay `create(1)` + `step`, bù idle. **79 cặp bằng nhau, 0 lệch tick**.
2. A đồng bộ tick 1. Cả hai ghế gửi `/api/input` bắt đầu sai seq 2 → 409. Seq 1 rồi 2 `right/left`, seq 3 `bomb/bomb` đều 200 `{ok:true}`. Lặp mỗi seq bằng `down/up` đều bị từ chối 409 ở cả hai ghế. Tick 2/3 có x `[2,10]`/`[3,9]`; tick 4 có bom chủ 0 và 1.
3. B vẫn khớp replay idle; B seq 1 `down/up` → tick 5 y `[2,6]`. B ghế 1 `/api/leave` giữa trận → cả hai `closed/null`. A tiếp tục đến tick 20, `over` hòa, cả hai chết, 12 ô tia; input seq 4 cả hai 409, sau 230 ms khung không đổi. B vẫn đóng. A ghế 0 leave → hai ghế đóng. Không thấy lẫn phòng.

## INFRA-BROWSER và phạm vi FALLBACK

Kỳ vọng `--dump-dom` xuất trang có menu để kiểm sau đó bằng hai tab. `/opt/meta-chromium/chrome --version` → `Muse Browser 158.0.8127.123`. Dùng `spawn` bất đồng bộ trong khi app thật đang chạy, GET `/` 200 ngay trước và sau:

```sh
timeout 30s /opt/meta-chromium/chrome --headless --no-sandbox --disable-gpu --dump-dom <url-loopback>
```

Thoát **13**, signal `null`, không phải timeout. Stdout **0 byte**, không quan sát được DOM. Stderr 125 byte, lỗi sau lọc: `Hatch WebGL domain policy is required for browser startup`. Dừng ở một lần khởi động; tiến trình đã đóng, có nhánh dọn con và đóng app trong `finally`. Không thử vượt chính sách hoặc điều khiển tab khi chưa khởi động được. Không lưu ảnh, profile hoặc mã phòng.

**Fixture độc lập**, không lấy helper test của tác giả: Node stdin import `mount` thật từ `boomba/client/main.mjs`, tạo hai `EventTarget` window, lấy ID/tag/hidden từ HTML GET thật, mô phỏng focus, sự kiện, Canvas 2D ghi lệnh vẽ và interval thủ công (kiểm chu kỳ 100 ms, tối đa một interval/phiên). Nạp core thật qua callback. `win.fetch` bọc POST đến cùng app loopback với timer server thật, có thể giữ phản hồi sau khi đọc JSON hoặc ném lỗi mạng. Không coi lệnh vẽ là pixel trình duyệt.

- **Local:** menu → local, focus status, Canvas 832×576, tường/gạch/đồ và hai nhãn. D/← đổi tâm từ x 96/736 sang 160/672. Blur xóa hướng đang giữ và hai bom chờ; chạm A/→ về vị trí cũ. Enter tick 4, ngòi 16→1, tick 20 còn 58.0 s, 5 ô tia, dấu ×, ghế 0 thắng. Khung dừng. Chơi lại tick 0 không tia, Space + Enter → hòa tick 17 với 10 ô tia; chơi lại idle → 0.0 s, hòa tick 600 không tia. Về menu, 0 request, 0 timer.
- **Hai phiên:** mã trống và phòng không tồn tại có báo lỗi. A tạo/chờ, B vào ghế 1, A ghế 0. Phím sai ghế bị bỏ qua, blur trước poll không gửi lệnh. D/← rồi Space/→ gửi seq 1,2 ở mỗi ghế, đều 200. Thấy bom; 16 cặp khung cùng nhịp trong vòng chờ có lệnh vẽ bằng nhau. Hai bên cùng tick 18, 58.2 s, 6 ô tia, ghế 1 thắng. Không leave sớm; không vẽ hay gửi thêm sau dừng.
- **Vòng đời:** A chơi lại tạo phòng mới, B vào. Giữ phản hồi state A, gọi thêm hai nhịp không chồng poll. A nhấn hướng rồi rời, signal bị abort; chuyển local và trả state cũ, không vẽ đè, không phát input cũ. B thấy đóng, ẩn sân. `pagehide` khi chờ gửi leave 200. Trận khác mô phỏng mất mạng ở state B → B báo lỗi về menu, A nhận đóng. Trả create muộn sau khi chuyển local không ghi đè hoặc tạo interval thứ hai. Cuối cùng 0 timer, 0 fetch đang chờ ở cả hai; đóng app trong `finally`.

## Nguồn, rủi ro và bước tiếp

- Nguồn local: `AGENTS.md`, `boomba/{app,client,core,server}/HANDOFF.md`, `boomba/app/{CONTRACT,README}.md`, `boomba/gates/r2/code-qa.md`, bốn entry, HTML/CSS, ba file test mới, kết quả runner và đo độc lập trên. Không xem review song song, không QA spec/evidence.
- Chưa kiểm tải ESM tự động, CSS/pixel, focus/phím và chuyển tab thật, timer nền, khả năng nhìn thấy tia một tick trên browser. Rời trước khi nhận create/join có thể để phòng tồn tại đến TTL; một tab còn poll có thể gia hạn phòng. Chỉ dùng loopback tin cậy.
- Orchestrator đối chiếu P với review độc lập trước quyết định gate. Muse hỗ trợ môi trường browser được phép cho loopback; chạy lại menu/local và hai tab thật, kể cả lỗi, đổi focus và dừng poll/timer khi có môi trường. Không cần nghiên cứu Internet/YouTube cho QA kỹ thuật này.
