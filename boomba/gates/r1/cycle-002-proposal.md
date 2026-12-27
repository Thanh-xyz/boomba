# 002 · Đề xuất thử luật, replay và điều khiển local

**PROPOSE · READ/PROPOSE ngoại tuyến · worker12 · 2026-12-26.** File duy nhất: `boomba/gates/r1/cycle-002-proposal.md`. Tư vấn theo snapshot đầu phiên, **không phải gate, không đưa vào commit 001**. Không đọc kết luận gate, không duyệt scaffold. Trạng thái PASS 001 và mọi kết quả chạy 002: **UNKNOWN**. Chỉ kiểm tài liệu; chưa triển khai, chạy game, đo hay hỏi người thử.

## Điều kiện mở và trách nhiệm

- Chỉ mở 002 khi orchestrator cung cấp **PASS 001 độc lập** gắn đúng bản đã ghép, gồm xác minh giao diện thật và hai tab, không chỉ fixture (RM:5–7,18). Thiếu thì dừng trước triển khai. Không sửa hợp đồng để làm ca thử qua.
- Phân công đề nghị, chưa giao phiên: **worker9** tác giả bảng luật chi tiết, fixture và phương tiện đo; **worker10** review độc lập, tự tính bảng trạng thái kỳ vọng trước khi xem output; **worker11** QA độc lập trên bản đã khóa, giữ dữ liệu thô và sai lệch. Orchestrator quyết định sau review và QA; worker12 không nghiệm thu. Tách cả ba người; phiên mới, kiểm rảnh, một việc/worker, bàn giao bản và băm trước mỗi lượt (AG:3–6).
- Trước khi thử: duyệt luật, mã hóa state, seed, bảng kỳ vọng từng tick độc lập với code, kịch bản nhập, cách xác nhận khung hiển thị và sai số đồng hồ. Khóa hash của bản ghép, fixture, bảng chuẩn và công cụ đo. Nếu không tạo được fixture qua giao diện đã duyệt, trả về xin quyết định; không tiêm state qua HTTP/CLI (CT:7–9,41). Không mở rộng sang luồng phòng, PvE, vật phẩm hay kinh tế.

## Dữ kiện tư liệu và giới hạn lịch sử

Đây là **ghi nhận qua chữ**, không phải quan sát media mới. `ID:dòng` tính từ 1 theo bảng băm cuối file. P/S là hai đề xuất chưa duyệt; JP/JS là hàng GAOS đã ghi, phân biệt `O01` của JP với `O3` của JS. Tên nhóm dưới đây dùng để khử trùng, không đếm số dòng làm số nhân chứng. Mốc phát là **mẫu danh nghĩa**, không phải lúc bấm, PTS hay HUD (R3:7; R4:7). Ngày đăng không xác nhận ngày quay, phiên chơi, bản chạy hay độ trễ; các trường đó **UNKNOWN**.

| ID · nhóm gốc | Ghi nhận và locator | Mức hỗ trợ, đối chứng và UNKNOWN |
|---|---|---|
| H0 · Site | MX:11,15–16; P:86 O10. Hai bản lưu cùng trang `boomba.vn`, `20180620210952` → `2018-06-20T21:09:52Z`, `20180724215603` → `2018-07-24T21:56:03Z`: đích Android khác nhau. | Cao cho khác đích ghi trong hồ sơ; không gộp hai gói vì cùng nhãn phiên bản. Build của clip và ngày chuyển người dùng UNKNOWN. |
| H1 · Ngọc Khôi Channel | P:14 C02,61 O15; R3:9,14,17. `gkmgIfelGXg`, đăng `24/03` năm 2018 giờ VN, bước 2 s, 00:52–54 có hướng trái, bom phải. | Vừa cho bố cục qua mẫu nhỏ; không thấy đầu vào. Cách khóa ô, phím, tốc độ, ưu tiên va chạm UNKNOWN. |
| H2 · HA YEN | P:15 C03,55 O04; JP:43–53 O04 → R4:24,29,33,35; N:7,12,15,24,30,32–33. `4xqF8oYShu0`, đăng `28/11/2017 17:00` UTC+7 → `2017-11-28T10:00:00Z` (độ chính xác phút). F 1 s, 00:58–01:04: vật còn khi người lệch đi, giao điểm sau đó khớp vị trí. | Vừa cho chuỗi mẫu; loại chấm đen sai tâm. F/S cùng cảnh, S không có bước tin cậy. Không chuyển khoảng có điều kiện thành ngòi, tầm, chủ bom hoặc luật 2018: UNKNOWN. |
| H3 · NhoxBoomer | S:20 C8,37 D5; MX:28. `50gZm2Jke68`, đăng `19/08/2018`, ≈09:10 và ≈27:00 có tia theo trục. Cùng kênh với `5M0Er2tCzj4`, đăng `21/05/2018` (P:56; R4:39,41–42). JS:30–40 O3 → R2:16,103; R3:41: ảnh `hq3` của clip tháng 5 ghi bóng, cờ, HELP, HUD 0:17. | Cao cho hướng tia trong mô tả, vừa cho chữ nhỏ. Không ghép ảnh tĩnh với đoạn khác làm một lượt; 0:17 không phải vị trí phát. Chặn/xuyên, dây chuyền, cứu thành công UNKNOWN. |
| H4 · Cường Trịnh | P:22 C10,54; JP:4–14 O01,17–27 O02,30–40 O03 → R4:11,15–16,18,20. `hkW80JDeLAA`, đăng `28/05/2018`, bước 2 s: nón và nút bom hiện lại sau bóng ở 00:16–30 và 03:22–32; 03:34–38 có bóng nhưng nút vẫn là bom. | Vừa cho thay đổi hình, ba đoạn một nguồn. Không suy bóng là bị loại, được cứu hay tự hồi; danh tính và điều kiện kết thúc UNKNOWN. |
| H5 · NhoxBoomer / tai phan | P:23 C11,56–57,64 O18; JP:56–66 O05,69–79 O06,82–92 O07 → R4:39–46. Bước 10 s: tháng 5 22:40–23:00 và tháng 8 22:00–22:20 có dải nâu (cùng nhóm H3). `9CNARB9knhw`, đăng `12/06/2018`, 53:20–40 sân khác vẫn xanh lúc HUD 0:05; 00:00 thuộc tìm trận. R3:11,21: cùng ID nhưng đoạn khác 18:20–19:40 có một thẻ/bên rồi Win một hàng/bên. | Vừa cho thứ tự mẫu, thấp cho giả thuyết chặn biên. Không ghép Win với mốc tìm trận. S:15 C3 nêu câu hỏi chốt kết quả, không cung cấp luật. Trần, hòa, gia hạn và đòn quyết định UNKNOWN. |
| H6 · TN / B-Tam | P:25–26 C13/C14,98 O42,102 O46: Ngô Giang dẫn ý kiến khó theo dõi trên giả lập, Thanh Niên `07/06/2017 07:43 GMT+7` → `2017-06-07T00:43:00Z` (phút). P:88 O14 bài `09/06/2017`,101 O45: Tamiel_XIII, 2Game, nhận xét dễ nhập cuộc. P:109,111. | Cao cho sự tồn tại hai lời kể khác bối cảnh 2017; O42/O46 một bài, O14/O45 một bài. Không lấy trung bình hoặc coi là cùng phép thử; cảm giác và input→frame năm 2018 UNKNOWN. |

H0–H6 chỉ giải thích **vì sao nên thử**, không xác lập kỳ vọng. Mỗi video nhận diện bằng `https://www.youtube.com/watch?v=` + ID nguyên văn; URL có tham số mốc, bài và bản lưu theo locator trong hồ sơ. Không mở URL; hash media, tính độc lập giữa người quay và quyền tái dùng **UNKNOWN**. Không có hai kiểm chứng cùng luật trên cùng build. R3/R4 và bản báo cáo tương ứng trùng byte; N, MX, P/S, JP/JS kể lại cùng gốc không thêm phiếu. JP dựa R4, JS dựa R2 (P:35,113; S:54–55,131). Không lấy dữ liệu thiếu làm bằng chứng phủ định (MX:3,5,63).

## Giả định thử mới, chưa duyệt

**Mục tiêu từ RM:12–14,16–22:** 20/20 ca đúng luật **và** hai replay không lệch state; p95 của 100 thao tác hợp lệ local ≤ 250 ms; ít nhất 4/5 người chấm dễ điều khiển ≥ 4/5. Ba tiêu chí độc lập, phải cùng đạt. Không phải số đo, thông số lịch sử hay yêu cầu tái tạo. Nhịp phòng 100 ms chỉ là cấu hình 001 (CT:13), không phải bằng chứng đạt p95.

**F — fixture tự thiết kế.** Mỗi ca bắt đầu lại từ `create(202)`, tick 0, `play`, `winner=null`, `limit=600`, lưới 7×7, tọa độ `xy` là (x,y) từ 0 đến 6, phải và xuống tăng. Chỉ tường `23`; ghế 0=A ở `22`, ghế 1=B ở `62`, đều sống, không bom/tia. Đây là điều kiện đề xuất để duyệt, không khẳng định seed hiện có sinh ra F. Không dùng cảnh, bản đồ hoặc tài sản cũ.

1. Mỗi `step` khi `play` tăng một tick. Cặp ký tự theo A,B: `.` idle, `U/D/L/R` up/down/left/right, `*` bomb (CT:7–9). Cách trắng tách tick; `..×n` là n cặp idle. Đi một ô theo trục; xét đồng thời từ đầu tick. Ngoài biên, tường, ô có bom hoặc người khác lúc đầu tick đều chặn; cùng nhắm ô trống thì cả hai đứng. Được rời ô bom của mình.
2. Sau di chuyển, `*` đặt tại chân nếu ô chưa có bom và chủ chưa có bom đang chờ; tối đa một bom mỗi ghế. Bom đặt tick t nổ tại t+30, không nổ sớm. Xóa tia cũ, gỡ bom đến hạn, hợp các tâm và tối đa hai ô mỗi hướng thẳng, dừng trước tường/biên, không kích dây chuyền. Tia chỉ có hiệu lực tick đó; người trúng kể cả chủ bị loại đồng thời.
3. Xét loại trước hạn giờ: còn một người thì `over`, `winner` là số ghế còn sống; cả hai bị loại hoặc cả hai sống hết tick 600 thì `over`, `winner=null` (hòa). Trước đó `play`, `winner=null`. Sau `over`, `step` giữ nguyên toàn bộ state kể cả tick. Không dùng `waiting/closed` làm phase (CT:26). Đề xuất này không thêm trường vào API.

**Cách đo chung M cho từng dòng:** hai lần khởi tạo độc lập, cùng seed, cùng cặp lệnh kể cả idle; ghi trạng thái ban đầu và sau **từng lần gọi** kể cả sau `over`. So JSON sâu mọi trường `tick,limit,grid,players,bombs,blasts,phase,winner`, bỏ qua thứ tự khóa object, giữ thứ tự mảng đã khóa. Kiểm cả hai với bảng chuẩn độc lập rồi so chéo; kiểm đối số không bị sửa. Ghi ID, lần, bước, tick, input, state kỳ vọng/thực, trường lệch đầu tiên và tổng đạt/20. Cột đo dưới là điểm phân biệt bổ sung cho M, không chỉ so trạng thái cuối. Tất cả ca dùng F; cột đầu chỉ nhấn mạnh điều kiện liên quan. Nguồn chung RM:18–20, CT:7–9; cột cuối là bối cảnh, **luật cụ thể trong mọi dòng là giả định, lịch sử UNKNOWN**.

| Ca · tiền điều kiện | Chuỗi đầu vào từ F | Đo thêm | Kỳ vọng thử | Rủi ro | Bối cảnh |
|---|---|---|---|---|---|
| 01 · F trống bom | `..` | tick, vị trí | t1 chỉ tick đổi | tự trôi | H1 |
| 02 · F phải trống | `R. L.` | x A từng bước | 32 → 22 | lệnh cũ lặp | H1 |
| 03 · F trên trống | `U. D.` | y A từng bước | 21 → 22 | đảo trục | H1 |
| 04 · F cách biên trái 2 ô | `L. L. L.` | x A và biên | 12 → 02 → 02 | cuộn sang mép kia | UNKNOWN |
| 05 · F hai ghế rảnh | `UL` | vị trí theo ghế | A21, B52 tại t1 | đảo ghế | H1 |
| 06 · F ô 22 rỗng bom | `*.` | đếm, chủ, hạn | một bom A22 hạn t31, chưa tia | lệch một tick | H2 |
| 07 · F lối lên trống | `*. U. *.` | bom sau lần đặt thứ hai | A21, chỉ bom 22 hạn t31 | làm mới ngòi | UNKNOWN |
| 08 · F đường né 21→11 | `*. U. L. ..×27` | tâm, tia đến t30 | A11 sống, bom vẫn 22, chưa tia | bom đi theo người | H2 |
| 09 · F cùng đường né | `*. U. L. ..×29` | bom/tia t30–32 | t31 hết bom, có tâm 22; t32 hết tia, vẫn chơi | tia tồn dư | H2 |
| 10 · F hai tâm cách 4 | `** UU LL ..×28` | hợp tia t31 | A11 B51 sống, 13 ô tia, 42 chỉ một lần | đếm trùng | H3 |
| 11 · F tường 23 | `D.` | A và grid | A22, tường nguyên | xuyên tường | UNKNOWN |
| 12 · F đích chung 42 | `RL RL` | hai đích t1,t2 | A32 B52 rồi giữ nguyên cả hai | ưu tiên ghế | UNKNOWN |
| 13 · F đường ngang thông | `.L .L .L RL` | vị trí trước/sau t4 | A22 B32 không đổi chỗ | cập nhật tuần tự | UNKNOWN |
| 14 · F ô 22 sẽ có bom | `*. U. D.` | ô A t2,t3 | rời được, không vào lại, A21 | khóa cả lối ra | H2 |
| 15 · F tường sát tâm | `*. U. L. ..×28` | tập tia t31 | đúng 22,12,02,32,42,21,20; không 23/24 | xuyên hoặc chặn sai tia | H3 |
| 16 · F A ở tâm | `*. ..×30 R*` | loại, winner, state sau lệnh muộn | t31 A bị loại, B thắng `1`; `R*` không đổi state | nhận lệnh sau kết thúc | H4 |
| 17 · F B vào tầm đúng hạn | `*. UL L. ..×27 .L` | B t30→31, winner | 52→42 rồi bị loại, A11 thắng `0` | nổ trước di chuyển | H4 |
| 18 · F cả hai sẽ trong tia | `*. .L .L ..×28` | số sống và kết quả t31 | A22 B42 cùng bị loại, hòa | xử từng ghế | H4 |
| 19 · F không tác động | `..×600 **` | phase t599,600 và sau `**` | chơi → hòa, đứng t600, không bom | chốt sớm hoặc mở lại | H5 |
| 20 · F nổ trùng hạn | `..×569 *. ..×30` | phase t599, winner t600 | còn chơi t599; A bị loại, B thắng `1`, không hòa | hết giờ che kết quả | H5 |

## Hai ca đo riêng, không cộng vào 20

**L · Phản hồi** (RM:18–21; CT:13,21–26; P:26,171; H6). Tiền điều kiện: F đã duyệt chạy local qua client và phòng thật, tab đo có tiêu điểm và nhìn thấy, B idle, thiết bị và tần số quét cố định. Xác minh trước khả năng nối duy nhất `(lượt,ghế,seq)` với tick áp dụng và khung trình chiếu. API không hứa trả seq trong state. Không nối chắc thì **BLOCKED**.

- Đầu vào: 20 lượt mới × 5 lệnh A `right,left,up,down,bomb` (32,22,21,22,bom tại 22); seq từ 1 tăng theo ghế. Một lệnh chờ tại một thời điểm, cách ít nhất 1 s, chênh pha bắt đầu giữa lượt theo lịch khóa trước để tránh chỉ trúng một pha tick. Không tính khởi động. Ghi riêng lệnh bị từ chối, không loại mẫu chậm.
- Đo từng lệnh bằng cùng trục thời gian đơn điệu đã hiệu chuẩn: `t0` nhận sự kiện nhập tại client trước gửi, `t1` khung **đã trình chiếu đầu tiên** có đúng thay đổi vị trí/bom đã áp dụng, theo dấu trình chiếu gắn nội dung khung. Lưu mốc gửi, ACK, tick áp dụng, ID khung, t0, t1, Δ ms, độ phân giải và sai số. ACK, tick, phản hồi dự đoán hoặc callback trước vẽ không thay được t1. Không trừ hai đồng hồ khác gốc. Chỉ đo từ sự kiện client, không đo hành trình phím vật lý.
- Kỳ vọng: đủ 100 cặp hợp lệ; xếp Δ tăng dần, p95 là phần tử **95** đếm từ 1, không nội suy, ≤ 250 ms. Báo cả danh sách, min/trung vị/max và số quá ngưỡng. Rủi ro: tab nền, lệch đồng hồ, mất khung; mất tiêu điểm, thiếu mốc hoặc sai số không phân định được ngưỡng thì giữ log, dừng, không bù mẫu đẹp. Lệnh hợp lệ bị mất/không hiển thị trong cửa sổ đề xuất 5 s là lỗi, không bỏ khỏi báo cáo.

**U · Cảm nhận** (RM:19–21; P:166–171; H1,H6). Tiền điều kiện: 5 người khác nhau tự nguyện, không tham gia làm hoặc duyệt bản thử, cùng máy, cùng hướng dẫn trung tính và một lượt làm quen. Mỗi người thử F mới với B idle: đi phải rồi quay lại, đặt bom, né lên rồi trái, mô tả dấu hiệu lệnh đã nhận. Không gợi ý điểm, không công bố độ trễ trước hỏi. Hỏi riêng: “Bạn thấy điều khiển dễ đến mức nào?” 1 rất khó, 2 khó, 3 trung bình, 4 dễ, 5 rất dễ. Mỗi mã ẩn danh một điểm; ghi số lần bấm lại, nhầm hướng, cần trợ giúp và nhận xét tùy chọn tách khỏi điểm. Kỳ vọng **ít nhất 4 trong đúng 5 điểm ≥4**, không dùng trung bình hay suy ra ms. Rủi ro: học thao tác, thiên lệch tuyển mẫu, cỡ nhỏ; thiếu đồng thuận thì không thu, thiếu 5 phiếu thì chưa kết luận, không thay người vì điểm thấp.

## Dừng và bàn giao kỳ sau

QA lưu theo bản: phiên bản/hash, ngày chạy, máy/OS/trình duyệt/Node, thiết bị nhập, Hz, tải, trạng thái tab, cấu hình local, lịch nhập, bảng chuẩn, log từng ca và sai lệch; tách phiếu ẩn danh khỏi trace kỹ thuật. **BLOCKED** nếu thiếu PASS 001, người độc lập, bản chuẩn, quyền thử, dữ liệu bắt buộc hoặc phép đo hợp lệ. Sai luật, lệch replay, sửa đối số, mất lệnh hợp lệ hay không đạt bất kỳ ngưỡng nào: dừng chuyển mốc, lưu ca tái hiện, không chỉnh kỳ vọng theo kết quả. Trả tác giả sửa ở phiên mới; review và QA lại đúng bản mới, không trộn các lượt. Đủ tiêu chí cũng chỉ trình orchestrator quyết định. Rủi ro còn lại: một seed và một máy không đại diện mọi trận/mạng; lịch sử vẫn UNKNOWN dù thử đạt.

## Snapshot và kiểm tra tài liệu

Đọc cục bộ ngày 2026-12-26. Phiên bản là **SHA-256 toàn bộ byte từng file** bên dưới; Markdown trừ JP/JS là JSON. AG/RM/CT là chỉ dẫn kỹ thuật; P (worker7), S (worker8) là đề xuất ngày `26/12/2026` và `2026-12-26 UTC`; JP/JS là dữ liệu dẫn xuất, MX là ma trận GAOS O14-a2, R2–4 là báo cáo, N là ghi chú R4-A. Tác giả, ngày xuất bản hoặc instant UTC không ghi đủ: UNKNOWN, không thêm giờ cho ngày đơn. `known-permitted` chỉ đọc/đề xuất nội bộ theo nhiệm vụ; quyền sao chép/phát hành khác UNKNOWN, riêng Thanh Niên `known-restricted` theo P:44. Không nhúng, tải hay cấp quyền media.

| ID | Đường dẫn | SHA-256 |
|---|---|---|
| AG | `AGENTS.md` | `12c34e4b29c69857de43eee9d072e558c98f9773a9c03bf5ad1a6959d57a5d7f` |
| RM | `boomba/app/ROADMAP.md` | `453bceb11dba6bb3806835a7ea888105cafa2098fda1f91eff364b5ece76ac0b` |
| CT | `boomba/app/CONTRACT.md` | `e288dced063174471f740e5384b59bf9726998a6585cf4c782570649beafec24` |
| P | `boomba/evidence-play/proposal.md` | `a2c043a9c96d321c9d7c10cd4cec292f59e988506452cdb743f7c5ccfc4397d9` |
| S | `boomba/evidence-systems/proposal.md` | `de1ca10de64f074d5bd8e8062c6e18ed352c21d549236428bccff4869e6efff9` |
| JP | `boomba/evidence-play/rows.json` | `458b9438569c9f2b0b2cf45070d8f0183046ccb018cdf236d3aaa2663d1b9e4c` |
| JS | `boomba/evidence-systems/rows.json` | `51bce6f3cbe8763bf84dae10091842dfca2c558b19560b929f11ae5cfe6e52c0` |
| R4 | `docs/research/gameplay-events-r4.md` | `e92600da4b5db608a65080eaee6a84f625eb78662475b4a9e2e778c17d10b10a` |
| R3 | `docs/research/youtube-gameplay-r3.md` | `cd64061aa3eb036c36fa5cfce3fb174654c854018efb3f9ab0448fd5be2de7e5` |
| MX | `docs/research/feature-evidence-matrix.md` | `6381a1220736e9e94b10e45318b79bed18bd4ee4bd6f3381d32bf2995ed62c84` |
| R2 | `reports/Boom Bá qua khung hình.md` | `f0fbdd90d681cff41fe7fd079c046346c3a81b313b2412c755b6888a03c37e76` |
| R4b | `reports/Giải mã diễn biến trận Boom Bá.md` | `e92600da4b5db608a65080eaee6a84f625eb78662475b4a9e2e778c17d10b10a` |
| R3b | `reports/Gameplay Boom Bá trên YouTube.md` | `cd64061aa3eb036c36fa5cfce3fb174654c854018efb3f9ab0448fd5be2de7e5` |
| N | `research_notes/Giải mã diễn biến trận Boom Bá/A-bombs.md` | `2abab2540d8680979c158e86735cacdda66b916194ef753b62b0f53321eaefc7` |

- `sha256sum` trên 14 đường dẫn trên; `cmp` R3/R3b và R4/R4b: hai cặp trùng. `rg -n '002|20/20|p95|4/5' boomba/app/ROADMAP.md`: dòng 7,16,20,26,34,42,50; ngưỡng ở dòng 20.
- `sha256sum -c -` từ bảng: 14/14 khớp. `python3 -B -` (kiểm văn bản trong bộ nhớ): 46 cụm dòng trong phạm vi, 25 ID đúng dòng, 8 hàng JP/JS khớp ID video tại locator R4/R2 và quyền UNKNOWN; 20 dòng đủ 6 cột, đúng cú pháp cặp lệnh, có L/U. Đã đối chiếu nội dung, nhóm trùng và UNKNOWN ở H0–H6, soát tiền điều kiện, đầu vào, cách đo, kỳ vọng, rủi ro và nguồn hoặc UNKNOWN cho từng ca. **PROPOSE chỉ về độ đầy đủ của đề xuất**, không phải kết quả QA.

## Chuyển Muse · chưa tra cứu

- Internet: `"Boom Bá Online" "myG" "GrepGame" 2018 cập nhật phiên bản Android luật hết giờ hòa` — cần thông báo có ngày hiệu lực, mã gói và chế độ, không lấy ngày kho làm build.
- YouTube: `"Boom Bá Online" Việt Nam 2018 1vs1 hiện thao tác chạm đặt bom né nổ hết giờ kết quả` — tìm cảnh liên tục từ dấu bấm qua cùng người, cùng tâm tia đến kết quả; kiểm quanh `9CNARB9knhw` 18:20–19:40 và 53:20–40 như hai đoạn riêng, phân biệt HUD với tìm trận.
- Internet/YouTube: `"Boom Bá Online" 2018 "điều khiển" đổi hướng khó bấm giật giả lập điện thoại` — cần hai lời kể độc lập, thiết bị/mạng và phản ví dụ. Chỉ dùng nguồn công khai được phép; ghi URL, kênh/tác giả, ngày đăng, dấu hiệu bản chạy, timestamp phát và HUD riêng, chỗ cắt, nhóm đăng lại và quyền. Không tải media; thiếu bằng chứng thì giữ UNKNOWN. Không dùng lời kể thay phép đo local.
