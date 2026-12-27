BLOCKED 5250bac48eb5ddad1a95cca0f83bab6713490072610db58a0d398a46e2b4b54b

# worker8 · QA độc lập 001 · r2

**3/4 READY, 3/4 bộ có test, 0/2 luồng trình duyệt hoàn tất.** Client vẫn chỉ có HANDOFF. Không có trang để chơi: GET `/` trả 500. Trình duyệt cũng không khởi động được trong phiên này. Hai ghế HTTP không thay cho hai tab. Chỉ ghi `boomba/gates/r2/code-qa.md`; không sửa mã, Git hay cấu hình, không lưu ảnh hoặc ID phòng.

## Mốc kiểm tra và lệnh từ gốc repo

P trước = P sau = dòng 1. D đo trước và sau QA đều bằng D sau của từng biên nhận `boomba/gates/fix/<phần>.md`, kể cả client BLOCKED. Không dùng D trước sửa server làm mốc sau sửa.

| Phần / owner | HANDOFF · biên nhận | D trước = sau QA | Test riêng đạt / chạy |
|---|---|---|---|
| app / worker12 | READY · NOOP | `53e96ae18befec6c497e80e3fc0a5be710e8831439e1d4edff17474d425047a2` | 7/7 |
| client / worker10 | BLOCKED · BLOCKED | `8786dbea2eaf9bd47222ec24d95ed57d0db6b1824382d883ffc9637d68cba7ad` | 0/0, không đạt |
| core / worker9 | READY · NOOP | `37ed4871d67a4aa80cfa249e54381b7cc994580cf9b396caceaee74509665455` | 11/11 |
| server / worker11 | READY · FIXED | `4ecb6e38af73b0bc36e8dc42c4f0fd423cede722b283abfc7dba21b90f711e43` | 5/5 |

```sh
for dir in boomba/{app,client,core,server}; do
  find "$dir" -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum
done
find boomba/app boomba/client boomba/core boomba/server -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum
node --test boomba/{app,client,core,server}/test/*.test.mjs
for d in app client core server; do node --test boomba/$d/test/*.test.mjs; done
git diff --check -- boomba/{app,client,core,server}
```

- Node `v24.22.1`, Git `2.43.0`. Lệnh gộp exit 0, 23/23, không fail/skip/cancelled/todo. Từng lệnh riêng cũng exit 0, không bỏ qua; client thực tế **0 test**. `node --check` đạt cho `app/start.mjs`, `core/index.mjs`, `server/index.mjs`; client xem CQ-2.
- `git diff --check` exit 0, không xét 13 file `??` theo `git --no-optional-locks status --porcelain=v1 -uall -- boomba/{app,client,core,server}`. `git --no-optional-locks ls-files --others --exclude-standard -z` cùng phạm vi + Node đọc 13/13: không rỗng, không space/tab cuối dòng, đúng một LF cuối file.

## CR/CQ và chặn trình duyệt

**CR-1 / CQ-1 — mở, worker10 (client).** `stat -c '%F %n' boomba/client/{index.html,style.css,main.mjs,test/*.test.mjs}` không thấy cả bốn mục. Chạy `node boomba/app/start.mjs` hai lần độc lập. `fetch` từ origin `http://127.0.0.1:<cổng>` vừa in, kết quả giống nhau cả hai lần:

| GET | Kỳ vọng theo CONTRACT (UTF-8) | Thực tế |
|---|---|---|
| `/` | 200 text/html | 500 application/json |
| `/client/style.css` | 200 text/css | 500 application/json |
| `/client/main.mjs` | 200 text/javascript | 500 application/json |
| `/core/index.mjs` | 200 text/javascript | 200, đúng MIME, UTF-8 và nội dung file |
| `/client/index.html` | 404 | 404 |

Ba lỗi đều `{"error":"Internal server error"}`. `app/start.mjs:5–10,32–40` đọc đúng đường dẫn nhưng file thiếu. Test app dùng tài nguyên giả, không chứng minh GET thật. `Permission denied: edit` là ghi nhận của worker10 trong biên nhận, QA không thử ghi client và không suy nguyên nhân quyền.

**CQ-2 — mở, worker10 (client).** Kỳ vọng entry hợp lệ và bộ test có ít nhất một test chạy. `node --check boomba/client/main.mjs` exit 1 `MODULE_NOT_FOUND`; `node --test boomba/client/test/*.test.mjs` exit 0 nhưng `tests 0`.

**CR-2 — đã đối chiếu đúng, worker11 (server).** `node --input-type=module` qua stdin: `start({port:0,server})`, bọc `createRooms` thật, sau `tick()` thật đầu tiên ném một lỗi đánh dấu. Với timer thật, `once(process,'uncaughtException')` nhận đúng đối tượng lỗi; đóng app trong `finally`. Khớp `server/HANDOFF.md:11` đã sửa và `app/start.mjs:50`: giả định `tick`/`step` không ném, app không bắt lỗi timer. Không kết luận core thật tự ném hoặc app đã phục hồi lỗi.

**INFRA-BROWSER — chặn, orchestrator / Muse.** `/opt/meta-chromium/chrome --version` → Muse Browser `158.0.8127.123`. Khởi động headless qua `--remote-debugging-pipe` bằng Node `spawn`, chưa tạo được tab, exit 13: `Hatch WebGL domain policy is required for browser startup`. Không có công cụ browser/Playwright trong catalog phiên này. Không đổi chính sách, không thay bằng mock. Loopback HTTP hoạt động; lỗi khởi động browser độc lập với GET 500.

| Luồng cần thử | Kỳ vọng | Thực tế |
|---|---|---|
| Hai người local | Mở menu, chọn local, phím cả hai người, mất focus, bom, tia nổ, đồng hồ, kết quả và chơi lại | Chặn trước menu; chưa quan sát DOM/Canvas hay thao tác |
| Hai tab cùng origin | A tạo và chờ, B vào, đổi focus, di chuyển/đặt bom, so snapshot cùng tick, đồng hồ và kết quả; phòng mới, rời giữa trận, đóng/lỗi rồi kiểm không còn poll/input/timer | Chặn trước tab A; chưa kiểm đồng bộ hiển thị hay cleanup client |

## Hồi quy NOOP, LB CLEAN và kết quả thật không qua UI

`node --input-type=module` qua stdin với `node:assert/strict`, `fetch`, `start({port:0})`, `create` và `step` thật. Chỉ `127.0.0.1`; dừng trong `finally`. LB R1 không có ID lỗi. Kết quả dưới đây đạt kỳ vọng của các bước đã chạy, không phải nghiệm thu E2E.

1. **Core NOOP.** Bốn replay `0: bomb/idle`, `42: idle/bomb`, `4294967295: bomb/bomb`, `11: right/left`, sau đó idle. Từng bước khớp nhánh qua JSON, đầu vào đóng băng không đổi, state và bốn mảng mới. `over` tick 17 thắng 1, 0, hòa (có tia); tick 600 hòa (không tia). Thử đủ 36 cặp hành động sau mỗi kết quả, giữ nguyên khung cuối.
2. **LB / server.** POST JSON `/api/create` hai lần → A/B khác nhau, ghế 0 `waiting/null`. `/api/join` A → ghế 1, B vẫn chờ; ghế thứ ba A 409 `{error}`. Join B → cả hai `play` tick 0. Đọc song song hai ghế `/api/state`, so sâu cùng tick và với `create(1)` + `step` bù idle. A `/api/input` `right/left` seq 1 rồi 2 → tick 1 và 2, x `[2,10]` rồi `[3,9]`; chen `bomb` lặp seq 1 ghế 0 bị 409. B tick 2 vẫn idle. A ghế 1 `/api/leave` giữa trận → cả hai `closed/null`; B `down/up` seq 1 tick 3 y `[2,6]`. A vẫn đóng, B leave → cả hai ghế B đóng. Không lẫn phòng.
3. **Trận mới qua HTTP.** Ba phòng mới lần lượt `bomb/idle`, `bomb/left`, `right/bomb` seq 1. Poll hai ghế cách khoảng 50 ms, so sâu khung cùng tick với replay: đúng chủ bom và di chuyển từ tick 1, 31/31/32 lần đọc cặp tương ứng, nổ và `over` tick 17, thắng 1/1/0, mỗi khung cuối 5 ô tia. Sau kết quả, input 409, khung không đổi sau 230 ms; ghế 0 leave → hai ghế `closed/null`.
4. **App NOOP.** `close()` đồng thời hai lần rồi gọi lại → hoàn tất, GET sau đóng lỗi transport `UND_ERR_SOCKET`, `start` bind lại cùng cổng rồi đóng được. Hai CLI trên được gửi lần lượt `SIGINT` và `SIGTERM` trong `finally`, cả hai tự thoát mã 0; `node:net` bind lại từng cổng rồi đóng. Bộ test app còn kiểm nhịp 99/100 ms và dừng timer; không suy ra cleanup client.

## Nguồn, rủi ro và bước tiếp

- Nguồn local: `AGENTS.md`, `boomba/{app,client,core,server}/HANDOFF.md`, `boomba/app/{CONTRACT,README}.md`, `boomba/gates/r1/{code-review,code-qa,loopback}.md`, `boomba/gates/fix/{core,client,server,app}.md`, ba entry hiện có, runner và phép đo trên. Không QA evidence, không xem review r2.
- Rủi ro: chưa kiểm được gameplay và vòng đời UI. Một tab còn poll có thể giữ phòng mở; poll chậm có thể bỏ lỡ tia một tick. Chỉ dùng loopback tin cậy. Không có kết luận về xử lý lỗi UI hoặc đồng hồ trình duyệt.
- Orchestrator chuyển qua supervisor: xác nhận quyền tạo đúng file và thư mục test client, giao worker10 **phiên sửa mới** cho CR-1/CQ-1/CQ-2. Muse hỗ trợ đường chạy browser được cấp phép cho loopback trong phiên QA; không cần nghiên cứu Internet/YouTube cho các lỗi này. Sau sửa chốt D/P mới, giao **review mới và QA mới độc lập** chạy lại toàn bộ, gồm hai luồng browser thật và kiểm dừng poll/timer. Không nghiệm thu bản này.
