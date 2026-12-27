READY

## worker7 · 002/rules · 2026-12-26 · chờ review và QA độc lập

Chỉ ghi `boomba/next-002/rules/{cases.test.mjs,HANDOFF.md}`. Kiểm tra tác giả từ gốc boombaonline, Node v24.22.1, ESM offline, không mở mạng:

- `node --check boomba/next-002/rules/cases.test.mjs` → exit 0.
- `timeout 60s node --test boomba/next-002/rules/cases.test.mjs` → exit 0, 20/20 pass (5/5 mỗi nhóm), fail/cancelled/skipped/todo đều 0, 141.595233 ms cho lệnh test theo runner. `suites 0` vì dùng đúng 20 `test()` cấp cao, không bọc `describe`.

### Hợp đồng và phạm vi

- Baseline kỹ thuật: `boomba/app/CONTRACT.md:3,7–9` và `boomba/next-001c/core/replay.mjs:1–25`. `replay(seed,frames)` gọi `create`, rồi `step` với cặp action theo ghế 0/1. Trace gồm state tick 0 đến hết input hoặc **gồm cả** `over` đầu tiên. Mỗi ca parse JSON mới hai lần, đối chiếu input sau từng lượt với bản gốc, so sâu toàn trace (`tick,limit,grid,players,bombs,blasts,phase,winner`), kiểm độ dài và mốc đặt tay trước khi chạy. 40 lượt, không thấy lệch trace hay đổi input.
- Bảng dưới đặc tả hành vi hiện có của `boomba/core/index.mjs:2–32,42–66,68–103,107–129`. Giữ các hành vi này làm luật là **PROPOSE**, chưa duyệt. `boomba/spec-001b/flows.md:41,45,84–88` K01/D01/T01–05 chỉ liên hệ phần state local: mới, idle, thắng, hòa, khởi tạo lại; không kiểm giao diện hay focus. PASS truy vết spec/evidence không duyệt luật.

### Bảng luật thử và kết quả quan sát

Seed = số thập phân sau R. Mỗi cặp là hai ghế: `-` idle, `U D L R B` up/down/left/right/bomb; `×n` lặp cặp n lần; `M` = `DU×3 RL×4`. Tọa độ `(x,y)` từ 0, `/` phân ghế. `t` là tick. Mọi tick có `limit=600`, `play`, cả hai sống, `winner=null` trừ mốc ghi `over`; khi loại đơn chỉ ghế thắng sống. `f` = fuse.

| ID | Frames | Mốc → kỳ vọng | Kết quả |
|---|---|---|---|
| R01 | `R- --×2 L-` | t0 (1,1)/(11,7) không bom/tia; t1–3 ghế 0 (2,1); t4 về (1,1) | Đạt |
| R02 | `DU×7 RL` | t6–7 (1,7)/(11,1); t8 (2,7)/(10,1) | Đạt |
| R03 | `RL×11 DU` | t10–11 (11,1)/(1,7); t12 (11,2)/(1,6) | Đạt |
| R04 | `LU DR UD` | t1 (1,1)/(11,6); t2 (1,2)/(11,6); t3 về hai điểm đầu | Đạt |
| R05 | `D-×3 R-×6 L-` | t7–8 (6,4) `*`→`.`; tầm ghế 0 từ 2 lên 3; t10 quay lại vẫn 3 | Đạt |
| R06 | `RL×2 -L DU RL` | t3–4 (3,1)/(8,7), bị `+` và `#` chặn; t5 (4,1)/(7,7) | Đạt |
| R07 | `M RL -L` | t8 tranh ô, vẫn (5,4)/(7,4), còn `*`; t9 chỉ ghế 1 tăng tầm lên 3 | Đạt |
| R08 | `M R- RL` | t8–9 (6,4)/(7,4), không đổi chỗ | Đạt |
| R09 | `M R- RR LL` | t9 theo nhau đến (7,4)/(8,4); t10 trở về (6,4)/(7,4) | Đạt |
| R10 | `M R- B- L- -L R-` | t9 bom (6,4) f16; t10–12 (5,4)/(7,4), cả hai bị cản khi vào ô bom, t12 f13 | Đạt |
| R11 | `B-×2 R- B-` | t2 chỉ một bom f15; t4 (1,1) f13 và (2,1) f16 | Đạt |
| R12 | `B- R-×2 --×13 R- --` | t16 (3,1) f1; t17 (4,1) sống, 5 ô tia; t18 hết tia | Đạt |
| R13 | `B- R-×2 --×13 D-` | t16 `+` ở (3,2); t17 ghế 0 kẹt (3,1) trúng tia, over/1 | Đạt |
| R14 | `R-×2 B- R-×3 --×13 L-×3 D-` | t18→19 (3,2) `+`→`*`, tia dừng tại đó; t23 nhặt, ô `.`, tầm 3 | Đạt |
| R15 | `B- R-×2 B- R-×3 --×10` | t16 f1/f4; t17 không còn bom, 8 ô tia khác nhau, ghế 0 (6,1) sống | Đạt |
| R16 | `M B- L-×3 --×13` | t23 bom (5,4) f1; t24 (2,4)/(7,4), chỉ ghế 1 trúng, over/0 | Đạt |
| R17 | `M -L LB LR -R×3 --×12 BB` | t8 ghế 1 tầm 3; t25 (3,4)/(10,4), over/1; không có t26; lượt hai t0 sạch, tầm 2 | Đạt |
| R18 | `M B- L-×2 --×14` | t23 một bom (5,4); t24 cả hai chết ở (3,4)/(7,4), over/null | Đạt |
| R19 | `--×599 RL BB` | t599 play; t600 (2,1)/(10,7) cả hai sống, over/null; không có t601 | Đạt |
| R20 | `--×583 -B --×15 -U` | t584 f16; t599 f1; t600 ghế 1 trúng ở (11,6), over/0 thay vì hòa | Đạt |

### Giới hạn nguồn · READ/PROPOSE

`boomba/spec-001b/gaps.md:17,20,41` G03/G06 và `boomba/evidence-play/proposal.md:23` C11: không suy ngòi, hạn hay phân xử từ hình. `sha256sum` nguyên byte `docs/research/gameplay-events-r4.md` và `reports/Giải mã diễn biến trận Boom Bá.md` (đều :37–46) cùng `e92600da4b5db608a65080eaee6a84f625eb78662475b4a9e2e778c17d10b10a` → **một nguồn**. `research_notes/Giải mã diễn biến trận Boom Bá/B-endgame.md:9,16` (`7569bf023f050b469ba6c8d9d7799dcb4d00f4f7979ddbce796a9a3d93a98c69`) ghi cùng clip, không phải xác nhận độc lập. Mẫu phát 53:30 ghi HUD 0:05; 53:40 ghi 00:00 trong hộp tìm trận, thiếu chuyển tiếp. Bảng 09:40 thuộc đoạn khác. Chắc chắn cao về giới hạn văn bản; không có oracle đồng hồ trận từ đó. Quyền tái dùng UNKNOWN.

**Rủi ro và bước tiếp:** phụ thuộc lưới, tầm, ngòi và hạn của baseline. Chỉ kiểm phần replay của `boomba/app/ROADMAP.md:16–22` §002, không đo phản hồi hay cảm nhận, không kết luận cả mốc. Chuyển reviewer/QA độc lập kiểm oracle, chạy lại hai lệnh và trình duyệt luật. Nếu cần giải quyết khoảng trống nguồn, hỏi Muse: có tư liệu liên tục cùng lượt cho thấy từ input đặt, né, nổ đến HUD cuối và bảng kết quả, không mất chuyển tiếp không?
