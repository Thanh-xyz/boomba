CLEAN 057ee3c5163858064a483a388c4bf1d396fb37bff3b17fb03cd24a878b61b9e0

## Review B độc lập · worker9 · 001c/r1

Không phát hiện lỗi trong phạm vi B; không có BR-n cần đóng. Chỉ ghi `boomba/gates/001c/r1/b-review.md`. Không nối runtime, không sửa nguồn hay ghi Git.

### Tái hiện và kết quả

Từ gốc repo, `node --version` → `v24.22.1`. `find boomba/next-001c/rooms boomba/next-001c/harness -printf '%y %p\n' | LC_ALL=C sort` xác nhận đúng 5 file thường dưới `boomba/next-001c/`: `rooms/{HANDOFF.md,transition.mjs,transition.test.mjs}` và `harness/{HANDOFF.md,resync.test.mjs}`. Hai `HANDOFF.md:1` đều là `READY`.

```sh
find boomba/next-001c/rooms boomba/next-001c/harness -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum
timeout 60s node --test boomba/next-001c/{rooms,harness}/*.test.mjs
```

- B trước = B sau = `057ee3c5163858064a483a388c4bf1d396fb37bff3b17fb03cd24a878b61b9e0` (lặp lệnh hash sau mọi kiểm tra).
- Test exit 0, **47/47** (rooms **45/45**, harness **2/2**), fail/skip/todo/cancel đều 0, 377.719987 ms.
- `node --input-type=module` qua stdin, import `classify`, `assert.equal` thêm **8/8** ngoài bộ test: đảo thứ tự phần tử mảng cùng tick → resync; đảo khóa over và closed → duplicate; over 3 → over 2 hoặc play 3, thêm trường khi lặp waiting hoặc closed, waiting → over/null → resync.

### rooms11 — không lỗi

`rooms/transition.mjs:7–30`, `rooms/transition.test.mjs:13–68`, `rooms/HANDOFF.md:7–20`. Đúng kỳ vọng: kiểm cả hai đầu trước khi so trùng; waiting/closed phải null, play/over phải có phase khớp và tick nguyên không âm. Sai cấu trúc kể cả lặp lại → resync. Giống sâu toàn snapshot hợp lệ → duplicate, không phụ thuộc thứ tự khóa kể cả object lồng. 24 ca chuyển/lặp phủ 16 cặp và 21 ca dữ liệu sai kiểm cả hai phía. Với hai snapshot hợp lệ **khác nhau**:

| Trước / sau | waiting | play | over | closed |
| --- | --- | --- | --- | --- |
| waiting | resync | accept | accept | accept |
| play | resync | tăng accept, lùi stale, bằng resync | tăng accept, còn lại resync | accept |
| over | resync | resync | resync | accept |
| closed | resync | resync | resync | resync |

Cho phép nhảy tick và bỏ lỡ play; kết quả không bị sửa, không mở lại terminal. Không dùng phân loại này làm kiểm tra lần đọc đầu hay toàn bộ schema core.

### harness12 — không lỗi

`harness/resync.test.mjs:5–65` dùng `start({port:0})` và `fetch` POST JSON thật trên `127.0.0.1`, chỉ giả `setInterval` (100 ms/bước). Hai ghế đọc khi clock đứng, kiểm cùng tick và so sâu toàn phản hồi. Leave xong cả hai đọc closed/null; hook `t.after` đóng app, `finally` reset clock. Diagnostic chỉ đếm POST và seq, không log mã phòng.

- R01 (`:73–120`): transport nhận 200 `{ok:true}` nhưng không chuyển ACK 1 cho logic ghế. Lệnh lúc bận/khóa bị chặn, t0 chưa đổi; chỉ đọc state để phục hồi, t1 đi phải, t2 idle không đi thêm, mới gửi chủ động seq 2 đi trái. ACK 2 chưa đổi t2, t3 về vị trí đầu. **19 POST**: create/join/leave mỗi loại 1, state 14, input `[1,2]`; không phát lại ngầm.
- R02 (`:122–135`): phòng riêng, sau t1 cố ý lặp seq 1 → 409 `invalid sequence`, t2 không đi thêm. **13 POST**: create/join/leave mỗi loại 1, state 8, input `[1,1]`. Phù hợp server kiểm seq theo ghế trước khi ghi pending; chỉ tick mới step rồi xóa pending.

### Nguồn, rủi ro và bước tiếp

Nguồn nội bộ: `boomba/app/CONTRACT.md:7–30`, `boomba/server/index.mjs:13–18,60–105`, `boomba/spec-001b/flows.md:49–53,111–138` (D02–03, T23–45) và 5 file B trên. Không cần nguồn ngoài.

Giới hạn: oracle giả định cùng lượt và yêu cầu còn hiệu lực; resync khi play → over không tăng tick là chính sách thận trọng, không phải bảo đảm API. Harness mô phỏng mất ACK ở logic ghế, không chứng minh hành vi client thật, timeout 5 s, đổi tab hay ACK đến muộn; poll không xác nhận riêng một seq. Bàn giao orchestrator đối chiếu B khi tổng hợp gate, tiếp tục QA độc lập; kiểm riêng các tình huống client trước tích hợp.
