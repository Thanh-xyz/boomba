CLEAN 2d059c2f9eeb6e01119ca3b0b05efdfbcc8e602701ea2dd7d425996ad9d5ef5f

worker9 · 001b r1 · 2026-12-26 · review độc lập `gaos-evidence` READ/PROPOSE ngoại tuyến. Không có SRB. Hai tài liệu READY/PROPOSE, không phải phê chuẩn triển khai hay xác nhận lịch sử. Chỉ ghi `boomba/gates/001b/r1/spec-review.md`. Không đọc QA 001b, duyệt code, chạy ứng dụng, mở media/web hay nghiệm thu lại evidence.

## Phiên bản và tái hiện

S trước = S sau = dòng đầu. Đúng hai tệp thường, không symlink; SHA-256 nguyên byte trước/sau:

| Owner · file:ID | SHA-256 |
|---|---|
| worker7 · `boomba/spec-001b/flows.md:1–5,O01–10,K01–03,D01–04,S00–11,T01–57,B01–08` | `1243da45e43242180bf8d09f6fe535e5f29e841644d483726a608588e21e1e71` |
| worker8 · `boomba/spec-001b/gaps.md:1–7,G01–10` | `291674def1fa2ec0ff67a9a1ba8ac34e4134d743b504df99a0e788253567ad97` |

Từ gốc repo, lặp phép băm cây và hai tệp trước/sau:

```bash
set -eo pipefail
find boomba/spec-001b -type l
find boomba/spec-001b -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum
sha256sum boomba/spec-001b/{flows,gaps}.md
for n in flows gaps; do
  awk -F'\x60' '/^\| [A-Z0-9]+b? \| / && length($4)==64 {sub("^N/","research_notes/Đối chiếu Boom Bá 2018/",$2); print $4 "  " $2}' boomba/spec-001b/"$n".md | sha256sum -c -
done
rg -n '^(READY|# PROPOSE|PASS )' boomba/spec-001b/*.md boomba/gates/r2/evidence-*.md
rg -n 'seq|phase|winner|/api/' boomba/app/CONTRACT.md
rg -n '^\| (S|T|B|G)[0-9]|^\*\*D0' boomba/spec-001b/{flows,gaps}.md
```

- Sổ nguồn dùng nguyên ID, đường dẫn và hash `flows.md:178–201`, `gaps.md:70–93`. Kiểm từng thành phần đường dẫn, `sha256sum` từng mục và `-c`: 24/24 + 24/24, 31 đường dẫn, 27 hash. `cmp -s` trùng 4/4 cặp: R2/R3/R4 với bản `reports/` và F với NF. Không cộng bản lặp. Hai PASS `boomba/gates/r2/evidence-{review,qa}.md:1–3` cùng `4fc40dedd0d32b465dcc6dd3bc3b06c71ff7db92c557eee620c46835b82a9c6e`; bốn tệp proposal/rows khớp `cycle-002-proposal.md:85–88`. Đây là mốc tham chiếu, không phải S hay nhân chứng mới.
- `python3 -B -` qua stdin: tách `ID:dòng` theo sổ, mở rộng dấu phẩy và dải, tra `rg -n '^' "$file"` theo số dòng từ 1, đọc nội dung tại đích. 60/60 + 109/109 cụm trong phạm vi. So đoạn JSON với object theo ID: 13/13. Lần đầu thêm ngoặc cả cho đoạn JS đã có ngoặc gây lỗi parse; chạy lại chỉ bao đoạn thiếu ngoặc, bỏ dấu phẩy cuối object trong bộ nhớ, exit 0. Tách dải L trước `;` của locator A1, tìm URL trong hợp dòng R4/R2: 8/8 + 14/14 lượt, 8/8 `t=` đúng đầu mẫu. Không xác minh URL trực tuyến.
- Tách bảng theo `|`: 57 T đủ 8 cột, khớp 57 A cùng số, 8 B đủ 4 cột. Duyệt cột Given → Then và ngược từ S00: 12/12 mỗi chiều; 20 chuỗi nối cạnh phủ 57/57 T (chỉ cấu trúc). Đi tay **65 ca đặc tả**, không phải kết quả chạy phần mềm. G01–10 có đủ ba bảng, 20 truy vấn riêng; thêm hai truy vấn `flows.md:213–214`, chưa chạy.

## worker7 · kỳ vọng → thực tế trên giấy

Chuẩn: `boomba/app/CONTRACT.md:3,7–9,13,15,19–26,30,41` (CT), `boomba/gates/r1/cycle-002-proposal.md:3,17–25,35,56–60,64–68` (X). Số dưới đây là ID T/A trong `flows.md:84–157`, B tại :163–170. Đi từng nhánh từ trạng thái nguồn, kèm D01–04, không ghép dữ liệu ví dụ khác ghế thành một phiên.

| File:ID · tái hiện | Kỳ vọng | Thực tế đặc tả |
|---|---|---|
| flows:T01–11 · 01→02→03→05→04→07; thử 06,08–11 | Hai ghế đúng thứ tự, không gọi phòng; kết thúc khóa nhập | `[right,idle]`, nhấn mới sau replay; lỗi tạo/bước về menu, lỗi replay giữ kết quả trước. K03 là giả định; hòa chỉ khi over và quy ước được duyệt, ngoài tập không đoán. |
| flows:T12–32,B01,B08 · A 12→17→23→28→29; B 13→15→18→24 | Dùng ghế trả về; không nhập khi gõ mã/chờ | A ghế 1, B ghế 0. Mã trống không POST, từ chối cho sửa hoặc thử mới; hủy/quá hạn không tự gửi lại. `waiting`/`closed` bắt buộc state null; `play`/`over` mới có core cùng phase. Có đường thẳng tới kết quả hoặc đóng nếu lỡ poll. |
| flows:T33–37,42–45,B02,B07 · ACK 4 sau khi gửi 5; tick 12→9 liên tiếp 5 s | ACK không phải snapshot, không lùi tick, không hồi quy về chờ | Một input chờ, vẫn poll; bỏ tick thấp, hết hạn hoặc sai cặp → S11. 45→S05 chỉ đọc lại đúng ghế; waiting sau play →27, play hợp lệ →24, giữ mốc seq. ACK 4 không giải phóng 5. |
| flows:D01,T29,44,B04,B08 · giữ hướng, chuyển focus/ẩn rồi trở lại | Không đưa phím UI vào trận hoặc giật focus còn dùng được | Xóa ý định, local idle, phòng đồng bộ lại trước nhập, cần lần nhấn mới. Chữ và trạng thái đọc được, không đọc lặp từng poll. Focus đích mặc định chịu ngoại lệ D01:47. |
| flows:T38–41,56–57,B05 · play tại hạn, sau đó over hoặc closed; kiểm lại | Không chốt từ HUD, `winner=null` khi play, ACK hay mất mạng | S08 khóa nhập, bỏ ACK cũ, giữ kết quả đầu có nhãn khi mâu thuẫn. S10 không tự gán thua; closed sau over chỉ giữ lịch sử. |
| flows:T46–55,B03,B06 · 48→52→12→17; 39→50→52→13→15 | Một leave, không rematch ngầm, phản hồi cũ không sống lại | Từ S05/06/07/08/11 đều rời được. Lỗi/timeout/bỏ chờ chỉ thoát tại máy. B03 chặn poll cũ dù trùng mã/ghế. B06 dừng ở S04, không mang lệnh hay bộ đếm cũ; nối 18→24→33 thì **seq=1 của ghế phòng mới** theo CT:25/D03/B01, không phải cấm trùng trị số giữa hai phòng. |

`flows.md:11–35` O01–10 → I01–02: N1:34,40/NH:22 đổi đích, không định build; R3:11–14,21,23 phân biệt sảnh, thẻ và bảng của hai kênh. N3:29,36/NV:19,27/R2:91,114 và EP:93/ES:106 không nối ảnh khác tên hay biến phỏng đoán thành phòng riêng. R4:15–20,39–46 và R3:25 chỉ hỗ trợ dấu hình, đồng hồ và bảng trong mẫu. Không dùng làm luật hay API. Đo L thiếu liên kết input–tick–khung thì BLOCKED, không coi 100 ms hay ACK là độ trễ.

## worker8 · đối chiếu hai chiều và phép phân định

Đọc chéo `gaps.md:15–24 ↔ 36–45 ↔ 53–62` theo **ID**, không theo thứ tự hàng. Mã nguồn theo sổ gaps; P/JP = play, S/JS = systems, X như trên. Kỳ vọng mỗi gap có dấu thuận, giới hạn hoặc đối chứng, điều kiện dừng và câu hỏi Muse. Thực tế 10/10:

| File:ID | Dấu thuận ↔ giới hạn · cần gì để phân định |
|---|---|
| gaps:G01 | N1:34–36,40/F:15–17/S:109: hai đích, cùng nhãn 1.4.9 khác gói/nền tảng; R2:45–46,57 cảnh đền dùng lại. Cần mã bản nối liền tới trận, không lấy ngày lưu/kho/đăng làm build. |
| gaps:G02 | R3:14,17/N2:14/D:27: hướng, bom và đổi vị trí không phải lần bấm; ảnh Q/W khác cảnh. Cần nghỉ–nhấn–nhả đồng bộ cùng người. |
| gaps:G03 | JP:O04/A:24,30–33/R4:29,33,35: tâm khớp, chấm lệch bị loại. F/S một cảnh; >2 và <4 s chỉ có điều kiện, không đo ngòi. Cần ô trống, input, vật mới và tâm liên tục. |
| gaps:G04 | JS:O3/R2:103/R3:41: HUD 0:17 nằm giữa hai số khả dĩ nhưng không thấy rõ cờ đúng góc ở mẫu 14:50/15:00. Cần khớp động duy nhất, không seek theo HUD. |
| gaps:G05 | JP:O01–03/C:11–25/R2:69–73: nón trở lại nhưng bóng khác không đổi nút, mất chữ còn cờ. Cần cùng người, tác động xác nhận và đối chứng không chạm. |
| gaps:G06 | JP:O07/B:9,16/R3:21,33,56: HUD 0:05 rồi 00:00 tìm trận; 09:40 và 19:40 khác đoạn. Trailer lặp/nhảy giờ không đặt trần. Cần cùng đội qua mốc cuối đến bảng, log nếu đồng thời. |
| gaps:G07 | JP:O05–06/B:20,24–27/R4:39–46: dải dài thêm trên một kiểu sân, hai lượt một kênh; sân khác còn xanh. Cần lệnh đi cùng đường trước/sau; đi xuyên bác chặn tại ca đó. |
| gaps:G08 | P:88,98–102,109,111/N1:56/N3:60: TN và B-Tam khác tiêu chí năm 2017; dễ học không bác giật, Ping không đo input→hình. Cần lời kể khác gốc có thiết bị/mạng; đo riêng cùng đồng hồ. |
| gaps:G09 | JS:O7↔O8/F:29/N2:15/R2:63,67–77: một GIF, hai ô ngang lộ hình, đếm cả đầu dọc mới ra bốn mất. Đếm mù đủ trục F07/08/15–19, không dùng nối vòng làm sự kiện. Giữ mở cả hai. |
| gaps:G10 | JS:O10↔O11/F:36/R2:17,99/R3:25/R4:55: `hq2` chỉ chắc dấu, cũ −8, ảnh lớn cùng bảng nghiêng −6 **ngoài A1**; JP:O08 chỉ phụ kiện. Kiểm nét số khác kiểm số dư trước/sau; cả hai ID vẫn mở. |

Đối chiếu ngược 19 hàng: 4 + 6 nhóm, gộp Nhox Boomer và tai phan giữa hai gói còn 8 nhóm, không phải 8 xác nhận độc lập. Hai cặp conflict đối xứng cùng gốc. Kiểm UTC bằng `datetime`: hai mã lưu và bốn instant đăng khớp, kể cả C:27 đổi ngày; giữ độ chính xác phút, thiếu múi/giờ không tự bù. `rights=UNKNOWN` 19/19; `flows.md:11,28`, `gaps.md:26,49`, P:44/S:50 giới hạn đọc/đề xuất nội bộ, giữ hạn chế sao chép Thanh Niên và Download.com.vn. Lỗi/riêng tư không phủ định nội dung. Không cấp quyền hay sao chép tài sản.

## Rủi ro và bước tiếp

Orchestrator đối chiếu QA độc lập cùng S trước quyết định. Chốt K03, tick, seq bị khuyết, tái cấp ghế/mã và lệnh đang bay trước triển khai; lọc phản hồi cũ phía client không bảo đảm dọn phòng. Khi được phép, thử hai tab, focus với công cụ đọc trạng thái, trễ đúng hạn 5 s và lệnh đầu sau B06. Chưa xác nhận runtime, độ trễ, build, media hay quyền dùng lại.

Muse ưu tiên G01–06 rồi G07/09/10 và G08, chỉ tư liệu công khai được phép, ẩn danh. Internet: `"boomba.vn" "com.grepgame.boom.online.myg" 2018 chuyển ứng dụng`, `"Boom Bá Online" "myG" 2018 "phòng" "mất kết nối"`. YouTube: `"Boom Bá Online" 2018 "tìm trận" "hết giờ" "chơi lại"`, `"Boom Bá Online" 2018 hiện điểm chạm đặt bom né nổ -trailer`. Ghi URL, kênh, thời gian đăng, bản chạy nếu thấy, mốc phát riêng HUD, cắt cảnh, phản ví dụ, nhóm trùng và quyền. Thiếu dấu phân biệt thì giữ UNKNOWN.
