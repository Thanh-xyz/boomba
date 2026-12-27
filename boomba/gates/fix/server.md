FIXED 4ecb6e38af73b0bc36e8dc42c4f0fd423cede722b283abfc7dba21b90f711e43

worker11 · R1 · CR-2. Không có CQ/LB thuộc server. Chỉ sửa mô tả tại `boomba/server/HANDOFF.md:11` (giữ READY) và ghi `boomba/gates/fix/server.md`. Không đổi mã, test hay contract. Chưa nghiệm thu.

- D trước: `3dd8e9d56efff287f64cd16d045b88e27a5575f8b674d691b28e3935b4edd3ca` (khớp gốc).
- D sau: `4ecb6e38af73b0bc36e8dc42c4f0fd423cede722b283abfc7dba21b90f711e43`.
- Cả hai lần: `find boomba/server -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum`.

## Tái hiện và hồi quy (Node v24.22.1)

- Trước sửa, `node --input-type=module` qua stdin, `node:test` 1/1 đạt: bật `t.mock.timers.enable({apis:['setInterval']})`, gọi `start({server,port:0})` với `server.createRooms()` trả `handle`, `close` rỗng và `tick(){throw err}`. `assert.throws(()=>t.mock.timers.tick(100),e=>e===err)` xác nhận ngoại lệ thoát khỏi callback, trái mô tả cũ. Đóng app và reset timer trong finally.
- `node --check boomba/server/index.mjs` đạt. `node --test boomba/server/test/*.test.mjs` đạt 5/5, fail/skip/cancelled/todo 0: hai ghế, cách ly phòng, input/seq, tick, snapshot, over, schema, hết hạn, leave/close.
- `git diff --check -- boomba/server` exit 0. `git --no-optional-locks status --short -uall -- boomba/server` báo cả ba file untracked. `git diff --no-index --check -- /dev/null "$f"` từng file exit 1 do khác file rỗng, không báo lỗi whitespace.

Nguồn local: `AGENTS.md`, `boomba/gates/r1/{code-review,code-qa,loopback}.md`, `boomba/server/{HANDOFF.md,test/rooms.test.mjs}`, `boomba/app/start.mjs` qua test riêng. Vẫn giả định `step`/`tick` không ném lỗi; fixture không chứng minh core thật ném lỗi. Điều phối chốt snapshot mới và giao review/QA độc lập. Muse không cần tra Internet/YouTube cho CR-2.
