READY

## Kết quả và API

Chỉ tạo `boomba/next-001c/core/{replay.mjs,replay.test.mjs,HANDOFF.md}`. Sẵn sàng cho review và QA độc lập, chưa nghiệm thu.

`import { replay } from './replay.mjs'` — `replay(seed, frames)` đồng bộ trả mảng state biểu diễn được bằng JSON. Phần tử 0 là `create(seed)` (seed `undefined` dùng mặc định của core). Mỗi cặp `[action0, action1]` theo ghế 0, 1 thêm một state do `step` trả về. Hết input hoặc gặp `phase === 'over'` thì dừng, giữ state kết thúc và không đọc phần dư.

`frames` phải là mảng. Mỗi cặp được đọc phải là mảng dài đúng 2, mỗi action là một trong `idle`, `up`, `down`, `left`, `right`, `bomb`. Sai kiểu `frames` hoặc sai cặp/action gây `TypeError`; lỗi cặp/action có chỉ số khung từ 0 và xảy ra trước `step` của khung đó. Không sửa input, không I/O, không dùng đồng hồ, chỉ import `create` và `step` từ `../../core/index.mjs`.

## Ca thử và kỳ vọng

R01–R05 đều chạy hai lần từ JSON cùng seed và lệnh, so toàn bộ trace và kiểm tra trace qua vòng ghi/đọc JSON. Kỳ vọng dưới đây đặt trực tiếp, không gọi `step` để sinh đáp án.

| ID | Đầu vào và kỳ vọng |
| --- | --- |
| R01 | Seed 1, rỗng: chỉ tick 0, `play`, `winner=null`, ghế tại (1,1) và (11,7). |
| R02 | Seed 37, mảng và từng cặp đóng băng: `right/idle`, `idle/left`, `left/right`, `down/up` lần lượt tới (2,1)/(11,7), (2,1)/(10,7), (1,1)/(11,7), (1,2)/(11,6); tick 0–4. |
| R03 | Seed 8, `up/right` vào tường: giữ cả hai vị trí, vẫn tăng tick lên 1. |
| R04 | Seed 21, `idle/bomb`, 16 bước chờ rồi lệnh dư: bom ghế 1 tại (11,7), fuse 16 ở tick 1 và 1 ở tick 16; tick 17 nổ, `over`, `winner=0`. Đúng 18 state; kiểm tra thêm bằng getter báo lỗi nếu đọc lệnh dư. |
| R05 | Seed 12, `bomb/bomb` rồi 16 bước chờ: tick 17 cả hai bị loại, `over`, `winner=null`; gọi mới cùng seed bắt đầu ở tick 0, `play`, cả hai còn sống, không còn vụ nổ. |
| R06 | `frames` không phải mảng hoặc cặp sai kiểu/độ dài: `TypeError`. |
| R07 | Sau một bước hợp lệ, action lạ, sai hoa thường, thiếu hoặc sai kiểu ở một trong hai ghế: `TypeError` tại `frames[1]`. |

## Kiểm tra của tác giả

Từ gốc dự án, Node v24.22.1:

- `node --check boomba/next-001c/core/replay.mjs` — mã thoát 0.
- `node --test boomba/next-001c/core/replay.test.mjs` — 7 ca, 7 đạt theo Node, 0 fail, 0 skipped, 0 todo, 0 cancelled.

## Nguồn, giới hạn và bước tiếp

Nguồn cục bộ: `boomba/app/CONTRACT.md:5–9` (API), `boomba/core/index.mjs:1–129` (core đang dùng), `boomba/spec-001b/flows.md` K01, D01, T01–T05 (lượt local), `boomba/app/ROADMAP.md:12–21` (phạm vi thử độc lập). Không suy luật lịch sử; không cần Muse tra cứu ngoài cho phạm vi này.

Tọa độ và mốc nổ phụ thuộc core hiện tại. Bộ thử không đo độ trễ, cảm nhận điều khiển hay xác nhận mục tiêu 20 ca của 002. Bước tiếp: orchestrator giao người khác review API, đối chiếu kỳ vọng với core và chạy lại hai lệnh trên để QA độc lập.
