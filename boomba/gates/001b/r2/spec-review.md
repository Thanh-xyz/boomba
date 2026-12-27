PASS 2d059c2f9eeb6e01119ca3b0b05efdfbcc8e602701ea2dd7d425996ad9d5ef5f

worker9 · 001b r2 · 2026-12-26 · review lại độc lập · `gaos-evidence` READ/PROPOSE ngoại tuyến

Hai đặc tả **READY / PROPOSE**. R1 có 0 SRB, 0 SQB; r2 không phát hiện lỗi mở. PASS chỉ cho đặc tả tại S này, không phê duyệt chính thức, không xác nhận lịch sử, quyền dùng lại hay phần mềm. Chỉ ghi `boomba/gates/001b/r2/spec-review.md`. Không xem QA 001b r2, code, web hay media.

## Đối chiếu R1 → biên nhận → r2

S trước = S sau = S gốc ở dòng đầu. Đúng hai tệp thường, không liên kết. SHA-256 **nguyên byte** trong cả hai R1 = trước/sau trong biên nhận = trước/sau review này:

| Owner · file:ID | SHA-256 | Kiểm biên nhận dưới `boomba/gates/001b/` |
|---|---|---|
| worker7 · `boomba/spec-001b/flows.md:1–5,O01–10,I01–02,K01–03,D01–04,S00–11,T01–57,A01–57,B01–08` | `1243da45e43242180bf8d09f6fe535e5f29e841644d483726a608588e21e1e71` | `fix/flows.md:1,5,11–14` NOOP, không đổi |
| worker8 · `boomba/spec-001b/gaps.md:1–7,G01–10` | `291674def1fa2ec0ff67a9a1ba8ac34e4134d743b504df99a0e788253567ad97` | `fix/gaps.md:1,3,7–10` NOOP, không đổi |

`r1/spec-review.md:1–12` (worker9) và `r1/spec-qa.md:1–14` (worker11) đều CLEAN cùng S. Đọc cả hai báo cáo: không có ID giao sửa; tập FIXED kỳ vọng và thực tế đều rỗng. Hai NOOP đều ghi đúng S và hash của **cả hai** R1. Đã kiểm lại nội dung cả hai NOOP, không lấy CLEAN làm kết quả r2. Bốn tệp đối chiếu cũng không đổi:

```text
882528f41cb7a65a7642b7428049b7030e30d253b1b67e92fa48a5828a1ebf27  boomba/gates/001b/r1/spec-review.md
e946ff73a2f3322c3c1fca379bb024aab42b9ca2fee95ba4f3caa74e94af0656  boomba/gates/001b/r1/spec-qa.md
88aa088108ef80cc4372290029d03f79b6ac9e14d8168dc6093099f9810bcabd  boomba/gates/001b/fix/flows.md
ce9e282ecce0833f045ab7c9d9d6a6e7f39d6fa2391642e84989afd4dab6af4a  boomba/gates/001b/fix/gaps.md
```

## Lệnh và kiểm tra tại gốc repo

```bash
set -eo pipefail
find boomba/spec-001b -printf '%y %p\n'
find boomba/spec-001b -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum
sha256sum boomba/spec-001b/{flows,gaps}.md boomba/gates/001b/{r1/spec-{review,qa},fix/{flows,gaps}}.md
rg -n '^(CLEAN|NOOP|FIXED)|SRB|SQB' boomba/gates/001b/{r1/spec-{review,qa},fix/{flows,gaps}}.md
for n in flows gaps; do
  awk -F'\x60' '/^\| [A-Z0-9]+b? \| / && length($4)==64 {sub("^N/","research_notes/Đối chiếu Boom Bá 2018/",$2); print $4 "  " $2}' boomba/spec-001b/"$n".md | sha256sum -c -
done
rg -n '^' boomba/app/CONTRACT.md boomba/gates/r1/cycle-002-proposal.md
rg -n 'PASS |O7|O10|UTC|quyền|rights' boomba/gates/r2/evidence-{review,qa}.md
```

- Sổ đầu vào được dẫn nguyên theo ID, đường dẫn, loại và SHA-256 tại `flows.md:174–201`, `gaps.md:66–93` theo hai bản khóa trên. `sha256sum` từng nguồn và `-c` trước/sau: 24/24 + 24/24, hợp 31 đường dẫn, 27 hash. `cmp -s` trùng 4/4: R2–4 trong `docs/research/` với `reports/`, F với NF trong `research_notes/`. Không cộng bản sao. Hai PASS evidence cũ cùng H `4fc40dedd0d32b465dcc6dd3bc3b06c71ff7db92c557eee620c46835b82a9c6e`; P/S/JP/JS khớp X:85–88. Không coi H là S, không tái nghiệm thu evidence.
- `python3 -B -` qua stdin, chỉ trong bộ nhớ: đọc `rg -n '^'` từng nguồn, tách `ID:dòng` theo sổ, mở rộng dải và dấu phẩy, kiểm từ dòng 1 rồi so nội dung tại đích: flows 60/60, gaps 109/109 cụm trong phạm vi. Đối chiếu 13/13 đoạn JP/JS trích theo ID với object JSON đầy đủ (bỏ dấu phẩy cuối, chỉ bọc nếu thiếu ngoặc). Lần đầu phép kiểm URL bắt nhầm số trong tiền tố `R4`; chạy lại tách sau `L` đầu, trước `;`, chia dấu phẩy rồi mới bỏ chú thích cột. Exit 0: 8/8 + 14/14 lượt URL có trong hợp dòng A1 (R4/R2), 8/8 `t=` JP bằng giây đầu mẫu. Không mở URL.
- Tách bảng `|`: 153 ID định nghĩa duy nhất, 57/57 T đủ 8 cột ghép A cùng số, 8/8 B đủ 4 cột. Duyệt cạnh Given → Then và ngược từ S00 đạt 12/12 mỗi chiều. 21 chuỗi nối cạnh từ menu về menu phủ 57/57 T, chỉ kiểm cấu trúc. Đi tay **65 ca đặc tả** (57 A + 8 B) dưới đây. Ba bảng gaps khớp 10/10 ID; 20 truy vấn riêng và hai truy vấn flows, chưa chạy.

## worker7 · thử tay `flows.md:41–78,84–157,163–170`

Chuẩn CT = `boomba/app/CONTRACT.md:3,7–9,13,15,19–26,30,41`; X = `boomba/gates/r1/cycle-002-proposal.md:3,17–25,35,56–60,64–68`. K01–03 đúng hai action theo ghế, năm POST và phạm vi local. Cả 12 cặp đúng: S01/S02 chỉ core play/over; S06/S10 waiting/closed với state null; S07/S08 play/over với core cùng phase; sáu trạng thái khác chưa có cặp hiện hành, không gửi dấu `—` như JSON. K03 là giả định cần duyệt, không phải quy ước đã có trong CT.

| T/A, B · tái hiện (số là T) | Điều cần kiểm → kết quả trên giấy |
|---|---|
| 01–11 · 01→02→03→10→05→04→07; thử 06,08,09,11 | Local không gọi phòng → `[right,idle]`, không lặp phím; over khóa nhập, đọc kết quả; lỗi replay giữ kết quả và focus chơi lại, thành công cần nhấn mới. Lỗi tạo/bước về menu tại Local; winner=2 không gán hòa. |
| 12–22, B01/B08 · A 12→17; B 13→14→15→20→15→18; thử 16,19,21,22 | Không nhập trận khi gõ mã → trống không POST, bị từ chối giữ mã cho sửa, tạo lỗi về lựa chọn tạo. Mỗi lần gửi một yêu cầu, có bỏ chờ; timeout đúng 5 s hay hủy không tự gửi lại, không nhận ghế muộn. A ghế 1, B ghế 0 do phản hồi. |
| 23–32 · A 23→28→29, B 24; rẽ 25/26/27 hoặc 30/31/32 | Đợi có chữ và lối rời, không đọc lặp hay tự nhập. Không buộc qua waiting. Lỡ play vẫn tới kết quả hoặc đóng. Waiting có state khác null, lỗi đọc hoặc đứt mạng → S11, không suy closed. |
| 33–37,42–45, B02/B07 · gửi 4→43→45→24→33, ACK 4 về khi 5 đang chờ; tick 12 rồi 9 suốt 5 s | ACK không đổi sân hay mở khóa 5; bận không xếp lệnh, poll vẫn tiếp tục. Bỏ tick thấp, đủ hạn hoặc lệch status/phase → S11. Chỉ kiểm lại đúng ghế, giữ mốc; waiting sau play →27, play hợp lệ →24. Không còn ghế thì về menu theo D03. |
| D01,29,44, B04/B08 · giữ hướng, chuyển focus ra ngoài, ẩn rồi trở lại | Phím điều hướng không thành lệnh, local idle, phòng qua S05 đồng bộ trước nhập. Chỉ nhận lệnh khi chủ động, vùng chơi có focus, tab hiện trong S01/S07. Focus mặc định chịu ngoại lệ :47; không cướp focus còn dùng được, thông báo đọc được khi đổi ý nghĩa. |
| 38–41,56–57, B05 · play tại hạn rồi over/closed, kiểm tra lại | HUD và null khi play không phân xử. Over hợp lệ khóa lệnh, vô hiệu ACK; chỉ giải mã thắng/hòa theo K03, chưa duyệt thì chưa biết kết quả. Sai khác khi đọc lại giữ bản đầu có nhãn; closed chỉ giữ lịch sử nếu đã có, không gán thua. |
| 46–55, B03/B06 · 48→52→12→17; 39→50→52→13→15 | Rời từ S05/06/07/08/11 đều có đường về. Một leave, ACK input không thay ACK leave; lỗi/hủy chỉ thoát cục bộ. Poll cũ không đổi lượt mới dù trùng cặp. S10 về menu không leave. B06 dừng ở S04, không mang bộ đếm cũ; nối 18→24→33 thì **seq=1** của ghế trong phòng mới theo CT:25, D03, B01. |

`flows.md:11–35` O01–10 → I01–02: N1:34,40/NH:22 chỉ khoanh đổi đích; R3:11–14,21,23 phân biệt mẫu sảnh, thẻ, bảng; N3:36/NV:27/R2:91,114 và EP:93/ES:106 không nối ảnh khác tên hoặc xác quyết phòng riêng. R4:15–20,39–46,55 và R3:25 không cho thao tác hay luật. Không sao chép UI. L thiếu nối input–tick–khung trình chiếu thì BLOCKED, không thay bằng ACK hoặc nhịp 100 ms.

## worker8 · `gaps.md:15–24 ↔ 36–45 ↔ 53–62`

Đọc theo ID, không ghép theo thứ tự dòng. Mã nguồn theo sổ gaps; JP/JS là hai `rows.json`, P/S là hai `proposal.md` tương ứng. Đã so H0–H6 của X. Mỗi ID có hướng thuận, đối chứng hoặc giới hạn, điều kiện dừng và cặp truy vấn Internet/YouTube.

| ID | Căn cứ thuận ↔ nghịch và điểm dừng |
|---|---|
| G01 | N1:34–36,40/F:15–17/S:109 đổi đích nhưng trùng nhãn 1.4.9 khác gói/nền tảng; R2:45–46,57 cảnh đền lặp. Thiếu mã bản nối tới trận thì chỉ giữ niên biểu. |
| G02 | R3:14,17/N2:14/D:27 có dấu hướng, bom và người đổi chỗ; Q/W khác cảnh. Không có nghỉ–nhấn–nhả đồng bộ thì không suy lệnh hay ms. |
| G03 | JP:O04/A:24,30–33/R4:29,33,35 đúng tâm, loại chấm lệch. F/S một cảnh; >2 và <4 giây phát có điều kiện. Thiếu ô trống → input → vật → tâm liên tục thì không xác định ngòi hay chủ. |
| G04 | JS:O3/R2:103/R3:41 HUD 0:17 nằm giữa hai số khả dĩ nhưng mẫu 14:50/15:00 thiếu cờ rõ đúng góc. Không gán vị trí phát khi chưa khớp động duy nhất. |
| G05 | JP:O01–03/C:11–25/R2:69–73 nón trở lại, bóng khác không đổi nút, mất chữ còn cờ. Cần cùng người, có tác động xác nhận và đối chứng không chạm; chưa kết luận cứu. |
| G06 | JP:O07/B:9,16/R3:21,56/R4:44 HUD 0:05 rồi 00:00 tìm trận; không ghép bảng 09:40 hay 19:40. Trailer nhảy giờ không định trần. Thiếu đoạn liền tới bảng hoặc log khi đồng thời thì không phân xử. |
| G07 | JP:O05–06/B:20,24–27/R4:39–46 dải dài thêm nhưng hai lượt cùng kênh; sân khác còn xanh. Cần lệnh cùng đường trước/sau; đi xuyên bác chặn ở ca đó, đứng cạnh không chứng minh. |
| G08 | P:88,98–102,109,111/N1:56/N3:60 hai lời kể khác tiêu chí năm 2017. Dễ học không bác giật; Ping không đo input→hình. Cần lời kể khác gốc có thiết bị/mạng và đo riêng cùng đồng hồ. |
| G09 | JS:81–106 O7↔O8/F:29/N2:15/R2:63,67–77 cùng GIF. Hai ô ngang lộ đồ; tính hai đầu dọc mới ra bốn mất. Đếm mù đủ trục F07/08/15–19, không nối vòng thành sự kiện. Giữ mở cả hai. |
| G10 | JS:120–145 O10↔O11/F:36/R2:17,99 chỉ chắc dấu ở `hq2`, cũ −8; R3:25 nghiêng −6 **ngoài A1**, R4:55 dẫn lại. JP:O08 chỉ phụ kiện. Kiểm nét số riêng với số dư trước/sau; thiếu thì giữ mở. |

19 hàng: 4 + 6 nhóm, gộp Nhox Boomer và tai phan giữa hai gói theo P:56–58/S:115,117/D:37 còn **8 nhóm**, không phải 8 xác nhận độc lập. Cả hai cặp xung đột đối xứng, cùng gốc từng cặp. `datetime` khớp 6/6 mốc UTC (N1:34 hai mã lưu; C:27, A:7,12, P:98, D:32,37 bốn mốc đăng), giữ độ chính xác nguồn. JS có hai ngày bài GIF, chín null; ngày đăng/kiểm không định ngày quay/build. Hai ngày kiểm chỉ là ngày, không thêm giờ. `rights=UNKNOWN` 19/19, khác độ chắc nội dung. P:44/S:50, `flows.md:11,28`, `gaps.md:26,49`: chỉ đọc/đề xuất nội bộ; giữ hạn chế sao chép Thanh Niên và Download.com.vn. Không lấy lỗi truy cập hay riêng tư làm phủ định.

## Rủi ro và bước tiếp

Orchestrator đối chiếu QA độc lập cùng S trước quyết định. Chưa thử runtime, khả năng tiếp cận hay độ trễ. Chốt K03, tính đơn điệu tick, seq khuyết, tái cấp ghế/mã và lệnh đang bay trước triển khai; lọc phản hồi ở client không bảo đảm dọn phòng. Nếu phát sinh lỗi hoặc đổi bản, đề nghị mở **001c**: ghi file:ID, hash, bước tái hiện, kỳ vọng/thực tế; worker7 sửa flows hoặc worker8 sửa gaps, rồi review và QA độc lập bằng phiên mới trên cùng S mới. Hiện không có lỗi cần giao sửa.

Muse khi được phép: ưu tiên G01–06, sau đó G07/G09/G10 và G08; bổ sung `flows.md:213–214` về mất kết nối và chơi lại. Internet: `"boomba.vn" "com.grepgame.boom.online.myg" 2018 chuyển ứng dụng`; YouTube: `"Boom Bá Online" 2018 "tìm trận" "hết giờ" "chơi lại"`. Chỉ tư liệu công khai được phép, ẩn danh, ghi mốc phát tách HUD, bản chạy, vết cắt, phản ví dụ, nhóm lặp và quyền. Thiếu quyền hoặc dấu phân định thì dừng và giữ UNKNOWN kèm lý do.
