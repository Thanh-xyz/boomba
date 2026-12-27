READY

**worker12 · tác giả parity · chờ review và QA độc lập.** Chỉ thêm `boomba/next-002/parity/{parity.test.mjs,HANDOFF.md}`. SHA-256 test: `21d18ff0c10ba1527b54aa7d16c798cdc22b06a71554fffd7f683feb9f60e4a7`.

## Hợp đồng và quan sát mỗi lần chạy

Mỗi ca mở `start({port:0})` riêng tại `127.0.0.1`, chỉ mock `setInterval`, đóng app và reset đồng hồ trong `finally`. POST JSON thật: kiểm cùng phòng, ghế A=0/B=1 theo phản hồi create/join. Chỉ gửi lệnh khác idle, seq từng ghế từ 1; kiểm ACK rồi tiến 100 ms/bước. Tại tick 0–17, so sâu cả hai phản hồi với `{status: trace[t].phase, state: trace[t]}` từ `replay(1, frames)` và kiểm tick đúng chỉ số: 36 snapshot/ca. Không in mã phòng.

| Ca | Oracle tay kiểm trên state HTTP | Tick tiến | POST create/join/input/state/leave | Tổng | Seq cuối A/B |
|---|---|---:|---|---:|---|
| P01 | A đặt rồi đi phải 3 ô, B đi trái 2 ô; tick 17 nổ, A (4,1), B (9,7) đều sống, `play` | 17 | 1/1/6/38/1 | 47 | 4/2 |
| P02 | Cả hai đặt rồi đứng tại (1,1), (11,7); còn sống đến tick 16, cùng chết tick 17, `over` | 17 | 1/1/3/40/1 | 46 | 2/1 |

P02 tính cả input mới của A sau `over`: HTTP 409 `not playing`, đọc lại cả hai ghế không đổi. Cả hai ca nhận ACK leave của B rồi đọc riêng từng ghế xác nhận `closed/null`, không suy từ ACK. Mỗi lần chạy: 93 POST, 34 bước, 72 snapshot parity chính.

## Kiểm tra tác giả từ gốc boombaonline · Node v24.22.1

- `node --check boomba/next-002/parity/parity.test.mjs` → exit 0.
- `timeout 60s node --test boomba/next-002/parity/parity.test.mjs` ×2 trên bản cuối → mỗi lần exit 0, 1 suite, 2/2 đạt; fail/cancelled/skipped/todo đều 0. Số đếm hai lần giống bảng. Lần thử trước khi nhóm bằng `describe` có 2 test đạt nhưng Node đếm 0 suite; không tính vào hai lần này.
- `sha256sum` 8 nguồn dưới: không đổi trước/sau; hash hợp đồng khớp CT tại `spec-001b/flows.md:184`.

## Nguồn và giới hạn (đường dẫn từ boomba/)

- `app/CONTRACT.md:7–9,13–30`, `app/start.mjs:18–30,43–62`, `server/index.mjs:60–105`: ghế, seed, ACK, lỗi, nhịp, đóng phòng. `core/index.mjs:2–5,24–31,42–66,95–129`: vị trí, nổ và pha.
- `next-001c/core/replay.mjs:5–24`, `next-001c/harness/resync.test.mjs:5–39,61–65`: trace và cách điều khiển đồng hồ. `spec-001b/flows.md:41–43,49–55` K01–03, D02–04; `evidence-systems/HANDOFF.md:8–10,26–27`: truy vết không duyệt luật, không suy lịch sử hoặc diễn giải `winner=null`.
- Replay và HTTP dùng chung core: lỗi chung có thể lọt. Đây là thử nghiệm tích hợp offline, không kiểm độc lập core, trình duyệt hay độ trễ. Không thiếu nguồn kỹ thuật cho hai ca. Orchestrator chuyển đúng bản test cho review và QA độc lập; tác giả không tự nghiệm thu.
