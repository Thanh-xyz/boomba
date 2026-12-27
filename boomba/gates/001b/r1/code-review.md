FINDINGS cab6b1a4a0aadd93ab43576cdc09495c011550da09d1022aeea5c2f3e6d0da51

# worker7 · review độc lập 001b · r1

**CRB-1 mở — client, worker10.** Khách bấm “Rời phòng” khi phản hồi vào phòng bị trễ có thể về menu không cảnh báo, trong khi chủ phòng phải chơi một mình. Đã tái hiện 3/3 qua API thật. Cả 4 HANDOFF ghi READY, 42/42 test đạt, 4/4 GET đạt, P bất biến. CR-1, CQ-1, CQ-2 và CR-2 đều đóng theo phạm vi cũ; không dùng kết quả đó để bỏ qua lỗi mới.

Chỉ ghi `boomba/gates/001b/r1/code-review.md`. Đường dẫn dẫn chứng bên dưới tính từ `boomba/`, lệnh chạy từ gốc repo. Không sửa mã, ghi Git, lưu mã phòng hay xem QA cùng đợt.

## CRB-1 · worker10 · rời lúc join đã thành công nhưng client chưa nhận ghế

- **Vị trí:** `client/index.html:31-42`, `client/main.mjs:121-146,190-197,245-257,290`. Nút “Rời phòng” đã dùng được lúc đang kết nối. `reset()` bỏ `current`, hủy controller và chỉ gửi leave nếu đã có `old.member`. `online()` chỉ gán member sau khi nhận JSON và kiểm `current`; nếu đã rời thì không có nhánh dọn ghế vừa cấp. `server/index.mjs:68-77,80-94` chuyển sang play trước khi gửi phản hồi; ngắt việc đọc phản hồi không hoàn tác join. Đây không phải lỗi xử lý seq hay TTL của server.
- **Tái hiện:** `node --input-type=module` qua stdin, `node:test` mock riêng `setInterval`, `start({port:0})`, HTTP thật tại 127.0.0.1, `finally` đóng app và reset timer. A POST create, state waiting. B gọi `mount` với DOM tối thiểu theo ID HTML, submit mã A. Trong `win.fetch` của B, dùng `const res = await fetch(app.url + path, init)`; riêng `/api/join`, báo cho harness khi `res.status === 200`, đợi một Promise trước khi trả chính `res`. Không sửa body, status hay signal. Trong khoảng đợi, kích hoạt click `back` của B rồi giải phóng Promise, để các handler chạy xong. Đếm POST leave, đọc state A, thử join lại, tiến 599 tick, đọc A, tiến thêm 1 tick và đọc lại.
- **Thực tế 3/3:** signal bị hủy, B về menu lỗi rỗng, **0 leave**, A thấy play tick 0; join lại trả 409. A vẫn play ở 599 và hòa ở 600 nếu không thao tác. Không mất mạng, join đã trả 200. `client/HANDOFF.md:26-27` có nêu giới hạn hủy sớm, nhưng ngay trong ca thành công này nút rời vẫn báo ngầm đã xong và bỏ lại trận. `client/test/client.test.mjs:309-355` có state/create/input/leave chậm, không kiểm join chậm với trạng thái đối phương.
- **Kỳ vọng và kiểm lại:** không để thao tác rời đã nhận trên UI âm thầm bỏ lại một ghế chơi. Tách việc nhận kết quả join khỏi việc khởi động poll: nếu hủy trước khi nhận một join thành công, dọn đúng membership đã cấp, không chạy lượt cũ; A thấy closed/null. Không gửi leave đoán ghế khi join bị từ chối. Nếu không xác nhận được việc rời, cần báo rõ thay vì hiển thị như đã xong. Bổ sung hồi quy có giữ phản hồi 200, thử cả 409 và bắt đầu lượt khác khi đang đợi; không cho phản hồi cũ sửa UI hay dừng timer mới. Không yêu cầu bảo đảm chuyển phát khi mất mạng.

## Snapshot và lệnh kiểm tra

P trước = P sau = `cab6b1a4a0aadd93ab43576cdc09495c011550da09d1022aeea5c2f3e6d0da51`. Đo P và từng D hai lần, trước và sau phép thử. Node v24.22.1, Git 2.43.0.

| Phần · HANDOFF.md:1 | D trước = sau | File | Test riêng đạt/chạy |
|---|---|---:|---:|
| app · worker12 READY | `741b93e7d73dcf29c280d7e8855d7a1d161bfc5f6121630fdc8ece8cf2ceb024` | 7 | 8/8 |
| client · worker10 READY | `711e32bbd073ce3884e9408fb7d8b1fa12f2f0b1d24699591ce40e0e74c2a97a` | 5 | 11/11 |
| core · worker9 READY | `6e500730ed8ab6d2f2309620a5618c4e62abc35113e979f1af74698fc55f066d` | 4 | 15/15 |
| server · worker11 READY | `89fd7209b675b3bc2af53b770364838ac0731efd7d1e2380f7adc08c9b488401` | 4 | 8/8 |

```sh
find boomba/app boomba/client boomba/core boomba/server -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum
for d in app client core server; do find boomba/$d -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum; done
git status --short -uall -- boomba/{app,client,core,server}
git diff --check -- boomba/{app,client,core,server}
git ls-files --others --ignored --exclude-standard -- boomba/{app,client,core,server}
find boomba/{app,client,core,server} -type f -name '*.mjs' -print0 | LC_ALL=C sort -z | while IFS= read -r -d '' f; do node --check "$f"; done
for d in app client core server; do node --test boomba/$d/test/*.test.mjs; done
node --test boomba/app/test/loopback.test.mjs boomba/core/test/replay-boundary.test.mjs boomba/server/test/lifecycle.test.mjs
```

- `find -printf` và Node stdin `readdirSync`/`lstatSync`/`readFileSync` đối chiếu danh sách: 20 file thường không rỗng, chỉ thêm thư mục `test` trong từng phần, không symlink/file thừa/ignored. Git trước/sau chỉ 20 `??`, diff --check exit 0 không bao phủ untracked. Duyệt `git ls-files --others --exclude-standard -z -- boomba/{app,client,core,server}`; `git diff --no-index --check -- /dev/null "$f"` từng file đều exit 1 do khác file rỗng, không chẩn đoán whitespace. Node xác nhận không CR/NUL/space/tab cuối dòng, đúng một LF cuối.
- 11/11 `.mjs` qua `node --check`. Bốn lệnh test riêng đều exit 0, mỗi bộ fail/cancelled/skipped/todo = 0. Ba file hồi quy mới ở lệnh cuối chạy thêm 3 lượt, mỗi lượt 8/8, không cộng lặp vào tổng 42.

## Đối chiếu r2 và HTTP thật

Nguồn lỗi cũ: `gates/r2/code-review.md:9-12`, `gates/r2/code-qa.md:31-54`, không kế thừa kết quả chạy. Chuẩn kỹ thuật: `app/CONTRACT.md:3-41`, `app/README.md:3-21`.

- **CR-1 đóng · worker10.** `client/{index.html,style.css,main.mjs,test/client.test.mjs}` đều hiện diện và có nội dung. HTML:7-8,17-59 trỏ đúng CSS/ESM và có form, sân, hướng dẫn hai ghế. CSS:12,28-39,69-79,96-99 xử lý hidden, focus, canvas co theo chiều rộng và bố cục màn hẹp. `main.mjs:98-104,294` liên kết đúng các ID, import động core từ `/core/index.mjs`, không tự mount trong Node.
- **CQ-1 đóng · worker10.** `node --input-type=module` stdin import `start` từ `./boomba/app/start.mjs`, `await start({port:0})` không fixture, kiểm origin 127.0.0.1, fetch GET, so `arrayBuffer` với `readFile`, giải mã UTF-8 nghiêm ngặt. Bốn phản hồi đều 200 và khớp byte, MIME dưới đây đều có `; charset=utf-8`. GET `/client/index.html`, POST `/`, HEAD `/client/style.css` đều 404. Trong `finally` gọi hai close song song rồi gọi lại; start lại đúng cổng và đóng được. `app/start.mjs:5-10,25-41,43-62`.

| GET | MIME | Byte |
|---|---|---:|
| `/` | text/html | 2649 |
| `/client/style.css` | text/css | 3161 |
| `/client/main.mjs` | text/javascript | 11008 |
| `/core/index.mjs` | text/javascript | 4219 |

- **CQ-2 đóng · worker10.** Entry qua check, `client/test/client.test.mjs:91-355` chạy thật 11 test, không còn bộ rỗng. DOM, Canvas, clock và transport trong suite là giả, không phải bằng chứng trình duyệt.
- **CR-2 giữ đóng · worker11.** `server/HANDOFF.md:12`, `server/index.mjs:97-105`, `app/start.mjs:25-41,50` ghi và thực hiện đúng giả định không ném. Node stdin mock `setInterval`, tiêm `tick()` ném lỗi đánh dấu: 99 ms chưa gọi, thêm 1 ms `assert.throws` nhận đúng lỗi. Chỉ xác nhận tài liệu, không suy ra có phục hồi ngoại lệ timer.

## Mã, test và phép thử bổ sung

- **Core:** `core/index.mjs:7-32,42-65,68-129`, `core/test/core.test.mjs:27-85,103-246`, `core/test/replay-boundary.test.mjs:7-10,41-123`. Bốn ca seed 202 có bảng đích độc lập với `step` cho vị trí, ngòi, tia và thắng/hòa; chỉ lưới lấy từ khung đầu. Hai nhánh đóng băng, so từng bước và qua JSON. Đặt 584, ngòi 16 → 1 ở 599 → nổ 600; ghế 1 từ (4,1) tới (3,1) trước sát thương. Hết giờ hai người sống hòa, loại một người thắng 1 hoặc 0, loại cả hai hòa. Tự chạy thêm seed 37 qua stdin: không đặt/chỉ 0/chỉ 1/cả hai đặt tại spawn ở 584, đối chiếu từng tick với nhánh JSON, bốn mảng mới; tick 600 hòa/1/0/hòa, 0/5/5/10 ô tia. Mỗi kết quả giữ nguyên sau đủ 36 cặp lệnh muộn.
- **App:** `app/test/start.test.mjs:13-124` dùng fixture kiểm import, ánh xạ, chuyển tiếp, lỗi, timer, đóng lặp và bind. `app/test/loopback.test.mjs:25-77` dùng app/core/server và năm POST thật; chỉ giả interval, đợi cả hai input rồi mới tiến 100 ms, đọc song song khi đồng hồ đứng. Replay bằng cùng core là phép kiểm tích hợp, không phải kỳ vọng độc lập về luật. Bom tick 2, sau 16 bước thắng 1, input 409, leave → closed/null cả hai. `t.after` đóng lại nếu assert thất bại. Không thấy phụ thuộc thứ tự hai phản hồi hoặc chờ thời gian tường để khớp tick.
- **Server:** `server/index.mjs:13-18,60-114`, `server/test/rooms.test.mjs:6-141`, `server/test/lifecycle.test.mjs:6-97`. HTTP thật với core giả, tick thủ công, đóng trong finally; join đồng thời chỉ một người thắng, không chọn trước request. Tuổi tính riêng, đọc waiting/over gia hạn, closed không gia hạn, leave bỏ lệnh chờ. Stdin ghép core thật: 99/100 ms khung 0/1; ghế 0 bắt đầu 2 bị 409, 1 rồi 3 hợp lệ, lặp 3/lùi 2 bị 409; ghế 1 bắt đầu 1 độc lập. Hai ghế cùng x `[2,10]`, bước sau tự idle. Closed 599 đọc được, 600 trả 404; play bỏ không hết hạn, waiting được gia hạn. Ghế 1 đặt 584, ngòi 16/1 ở 584/599, hai ghế cùng thấy thắng 0 ở 600; input 409, over giữ 599, đọc rồi ngừng 600 trả 404.
- **Client:** `client/main.mjs:7-29,37-96,156-188,199-243,260-291`, `client/test/client.test.mjs:42-89,101-355`. Kiểm chạm/giữ/nhả/repeat/blur, ưu tiên bom, hai bộ phím, lớp Canvas, đồng hồ theo tick, `winner === null` không nhầm 0. Poll có khóa chờ, giới hạn một input mỗi tick quan sát; đọc lại sau 409 cuối trận, dừng timer khi over/closed/lỗi, bỏ phản hồi cũ. Stdin ghép hai `mount` với DOM/Canvas và lịch giả nhưng fetch/API/core thật: tick 1–16 cùng chữ/tọa độ và đồng hồ; tick 17 ghế 0 thắng, chơi lại trước khi tab chậm đọc vẫn giữ kết quả. Phòng mới seq 1 cả hai, di chuyển đúng. Giữ state rồi rời khi đã có ghế, chuyển local: đối phương thấy closed, không còn timer; phản hồi cũ không ghi đè, local hòa 0.0 s ở 600, timer dừng. Ca chưa nhận ghế khác biệt như CRB-1.

## Nguồn, giới hạn và bước tiếp

- Nguồn local: `AGENTS.md:3-6`, bốn HANDOFF, toàn bộ mã/test và tài liệu app đã dẫn, hai báo cáo **r2** và phép thử Node trên snapshot này. Độ chắc cao cho các phép đo và thứ tự sự kiện tái hiện, chưa đo xác suất ngoài thực tế. Không có kết luận về hai tab trình duyệt thật, p95 hay PASS 002.
- `app/ROADMAP.md:3-22`, `core/HANDOFF.md:19-20,36-44`, `client/HANDOFF.md:23-32`, `server/HANDOFF.md:10-16`: ngòi, nhịp, TTL và điều kiện thắng là lựa chọn thử nghiệm, đề xuất 002 chỉ là giả định. Sân sinh bằng mã, hình học/CSS/Canvas tự vẽ; không thấy file media hay tải tài nguyên ngoài. Không suy luật lịch sử hoặc xác nhận niên đại. Chỉ dùng loopback tin cậy; poll tab nền có thể bỏ tia một tick, một tab đọc tiếp có thể giữ phòng lâu.
- Orchestrator qua supervisor giao **worker10 phiên sửa mới** cho CRB-1, sau đó chốt P/D mới, review và QA độc lập ở phiên mới. QA thử local và hai tab thật, nhất là hủy join trễ, đổi focus, kết quả, rời và chơi lại. Muse hỗ trợ đường chạy browser được phép nếu cần; không cần Internet/YouTube cho lỗi này. Nếu nghiên cứu lịch sử riêng, cần đoạn liền hình có dấu bản Việt Nam 2018, từ chờ tới vào/rời trận, ghi URL, mốc và chỗ cắt; không suy phiên bản từ năm đăng.
