READY

Sẵn sàng chuyển review/QA độc lập. Chỉ tạo hai file trong `boomba/next-001c/harness/`: `resync.test.mjs` (harness Node ESM) và `HANDOFF.md` (bàn giao). Không sửa app, không ghi Git.

## Trace mỗi lượt

App thật `start({port:0})`, `fetch` HTTP trên `127.0.0.1`. Chỉ điều khiển interval, mỗi bước 100 ms. Mỗi mốc play đọc cả hai ghế khi đồng hồ đứng yên, kiểm tick và so sâu toàn bộ phản hồi. Mỗi ca dùng phòng riêng, ghế 1 leave → cả hai đọc `closed/null`. Hook sau ca đóng app và reset clock kể cả khi assertion lỗi. Không ghi mã phòng.

- **R01** — t0 ghế 0 gửi `1/right`; transport nhận 200 `{ok:true}` nhưng giữ lại ACK, logic ghế thấy kết quả chưa rõ. Ý định khi bận và khi khóa không gửi. Quan sát t0 không đổi. t1 đồng bộ bằng `state`, x: 1→2; t2 idle vẫn 2, chỉ có một input. Chủ động `2/left` nhận ACK, vẫn t2; t3 x về 1. **19 POST**: create 1, join 1, input 2 `[1,2]`, state 14, leave 1.
- **R02** — t0 `1/right` nhận 200; t1 x: 1→2; cố ý gửi lại `1/right` → 409 `invalid sequence`; t2 x vẫn 2. **13 POST**: create 1, join 1, input 2 `[1,1]`, state 8, leave 1.

## Kiểm tra từ gốc repo — Node v24.22.1

- `node --check boomba/next-001c/harness/resync.test.mjs` → exit 0.
- `timeout 45s node --test boomba/next-001c/harness/resync.test.mjs` × 2 → cả hai exit 0; mỗi lượt 2 ca, 0 fail, 0 skipped, 0 todo, 0 cancelled. Thời gian lần lượt 313.204718 ms và 302.763779 ms.

## Nguồn, giới hạn và bước tiếp

Nguồn nội bộ: `boomba/app/CONTRACT.md` (API và nhịp), `boomba/app/test/loopback.test.mjs` (loopback và clock), `boomba/server/index.mjs` (seq, pending và tick), `boomba/spec-001b/flows.md` (D03, T33–36, T43–45). Không cần nguồn ngoài.

Đây là kiểm tra tích hợp HTTP với logic ghế mô phỏng, không phải E2E hay mất mạng thật. Không kiểm client thật, timeout 5 giây, đổi tab, ACK muộn hay poll nhảy tick. ACK chỉ xác nhận tiếp nhận; snapshot không chứng minh quan hệ với một seq cụ thể. Kiểm tra tọa độ dựa trên đường đi ban đầu hiện tại.

Bước tiếp: orchestrator chuyển review/QA độc lập, chạy lại hai lệnh và đối chiếu trace; kiểm hành vi client riêng trước khi kết luận về UI.
