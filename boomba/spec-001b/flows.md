READY

# PROPOSE · 001b — Luồng sử dụng nguyên mẫu độc lập

worker7 · 2026-12-26 · READ/PROPOSE ngoại tuyến. **READY để chuyển review và QA độc lập**, không phải PASS. Chỉ soạn `boomba/spec-001b/flows.md`. Không duyệt code, không thử game, không mở web/media, không thay đổi hợp đồng hay GAOS chính thức.

Người dùng chọn **chơi cùng máy** hoặc **hai phiên trình duyệt trên máy tin cậy**. Chỉ cho điều khiển khi đang chơi; kết quả lấy từ trạng thái đã xác nhận, không từ hình, đồng hồ hay biên nhận lệnh. Rời phiên không đồng nghĩa phòng đã đóng. Tất cả đường chơi lại bắt đầu lượt mới. Đây là ý nghĩa hành động và phản hồi, không ấn định màn hình, bố cục, phím, nhãn nguyên văn, asset hay quyết định của nhóm giao diện.

## 1. Căn cứ và ranh giới

`ID:dòng` tính từ 1 theo sổ băm §6. Đây là **ghi nhận qua văn bản**, không phải xem hình trực tiếp. Tên kênh là nhóm gốc bảo thủ; URL video = `https://www.youtube.com/watch?v=` + ID; tham số thời gian và URL ảnh chính xác tại locator. Không cộng các đoạn, cỡ ảnh, báo cáo, proposal hoặc lần kiểm lại cùng gốc. Độc lập giữa người quay UNKNOWN. Ngày clip là **ngày đăng theo hồ sơ**, giờ VN nếu R3:7–9/R4:7 ghi; `mm:ss` là mẫu phát danh nghĩa, không phải PTS, độ trễ, thời điểm bấm hay HUD. Ngày quay, build, tựa/tác giả chưa ghi, instant UTC khi chỉ có ngày và hash media đều UNKNOWN. `U` = quyền dùng lại, biến đổi, phát hành UNKNOWN (không có giấy phép); `I` = known-permitted chỉ đọc/đề xuất nội bộ theo giao việc, quyền khác UNKNOWN. Không suy quyền từ độ chắc.

### Quan sát được thuật lại và metadata

| ID | Nhóm gốc · thời gian có nghĩa | Locator · nội dung giới hạn trong mẫu | Chắc chắn và giới hạn | Quyền |
|---|---|---|---|---|
| O01 | Site `boomba.vn` · lưu UTC `20180620210952` → `2018-06-20T21:09:52Z`, `20180724215603` → `2018-07-24T21:56:03Z` | N1:11,34,40; NH:22; RP:15; EP:86 O10. Hai bản lưu có đích Android khác nhau. | Cao cho trường liên kết được đối chiếu; ngày triển khai và gói của từng clip UNKNOWN. | U |
| O02 | tai phan `9CNARB9knhw` · đăng `12/06/2018`, bước 10 s | R3:11,21; EP:57,59,64 O07/O12/O18; CY:22 H5. Mẫu 12:10 có lựa chọn hoạt động. 18:20–19:40 có một thẻ mỗi bên, sân, sau đó bảng thắng một hàng mỗi bên. | Cao cho số thẻ khớp số hàng; không nối sảnh thành cùng lượt, không biết thao tác chốt. | U |
| O03 | Bộ ảnh 2Game · ngày bài `07/06` năm 2017, thời điểm chụp UNKNOWN | N3:29,36; NV:19,27; R2:83,91; ES:14,36 C2/D4. Ảnh chờ có nhãn sẵn sàng; ảnh đối đầu khác tên. | Cao cho nhãn rõ; không có chứng cứ hai ảnh kế nhau hay tạo phòng tùy chọn. | U |
| O04 | 2Game · Tamiel_XIII · đăng `08/06/2017` | N2:11,16; NG:30; R2:114; EP:93 O29; ES:81,106 W2, đoạn Đấu trường. Tác giả **kể** tự ghép và không chắc về phòng riêng. | Vừa cho lời kể đơn lẻ; không chứng minh có hoặc không có phòng riêng. | U |
| O05 | Hoàng Gia Team `TBRhDXE3Xi8` · đăng `01/11` năm 2018, bước 5 s | R3:12,23; EP:69 O25. 00:00–02:10 có tìm, hai thẻ mỗi bên, sân, bảng hai hàng mỗi bên 02:05 rồi tìm lại 02:10. | Vừa cho thứ tự mẫu thưa; đội thắng và tự động hay do bấm UNKNOWN. | U |
| O06 | Ngọc Khôi Channel `gkmgIfelGXg` · đăng `24/03` năm 2018, bước 2 s | R3:14,17; EP:14,61 C02/O15; CY:18 H1. 00:52–54 có dấu hướng và bom; 02:12 bàn phím ảo che sân. | Vừa vì ảnh nhỏ; phím, focus và độ nhạy thực UNKNOWN. | U |
| O07 | Cường Trịnh `hkW80JDeLAA` · đăng `28/05/2018`, bước 2 s | R4:11,15–16,18,20; EP:22,54 C10/O01–03; CY:21 H4. 00:16–30 và 03:22–32 nón và nút bom hiện lại sau bóng; 03:34–38 có bóng nhưng nút vẫn là bom. | Vừa cho thay đổi hình cùng clip; danh tính, cứu, tự hồi và loại hẳn UNKNOWN. | U |
| O08 | Nhox Boomer `5M0Er2tCzj4`, `50gZm2Jke68` · đăng `21/05/2018`, `19/08/2018`, bước 10 s | R3:31,33; R4:39,41–42; EP:56 O05–06; CY:22 H5. Có dải nâu ở biên trong các khoảng 22:40–23:00 và 22:00–22:20, cùng kiểu sân. | Vừa cho thứ tự, thấp cho suy đoán chặn vì thiếu lượt thử đi xuyên. | U |
| O09 | tai phan · cùng ID, ngày và bước O02, **đoạn khác** | R4:44,46; EP:23,57 C11/O07; CY:22 H5. 53:20–40 còn biên xanh khi HUD 0:05; 00:00 ở mẫu sau là tìm trận. | Cao cho phân biệt hai đồng hồ qua mô tả; hòa, gia hạn và qua 0 trong trận UNKNOWN. Không ghép với thắng O02. | U |
| O10 | tai phan `IQczrfzP6Rk` · đăng `02/07/2018`; `hq2` và `maxres2` cùng bảng, HUD 0:54, mốc phát ảnh UNKNOWN | EP:58,76 O08/O39–40; N2:17; RP:50; NF:36; R2:99,105; R3:25; R4:55; ES:16,133. Bảng thua có dấu trừ; bản cũ đọc −8, R2 chỉ chắc dấu, R3 nghiêng −6 ở ảnh lớn. | Cao cho bảng, vừa cho cách đọc ảnh lớn; không chốt trị số, số dư hay đích sau xác nhận. | U |

**Giới hạn kiểm tra.** GR:1–3,44,46,54–55,62–63 và GQ:1–3,36–43 (worker9 `26/12/2026`, worker11 `2026-12-26`, hai lần kiểm nội bộ, quyền I) cùng ghi PASS `4fc40dedd0d32b465dcc6dd3bc3b06c71ff7db92c557eee620c46835b82a9c6e` cho truy vết/tái lập gói, không phải hai nhân chứng lịch sử. Cao cho hai dòng PASS trùng; không tự băm lại toàn gói. Giữ mở systems O7/O8 (đếm bụi, không dùng) và O10/O11 (O10 ở đây); không chuyển thành luật. Loại khỏi căn cứ cảnh ba ID lỗi/riêng tư ở N3:6,12–14, RP:30,34–36, R3:64 (kiểm `25/12/2026`, `26/12/2026`, quyền U; cao cho ghi chép truy cập, nội dung UNKNOWN). Không suy đã xóa. EP:44, ES:50 ghi hạn chế sao chép Thanh Niên và Download.com.vn (`known-restricted`); không dùng nội dung hai nơi làm mẫu.

### Suy luận, không phải luồng lịch sử

- **I01** · O02–05, O10: vừa cho việc phân biệt lựa chọn, chờ, đang chơi và kết quả vì nhãn và số hàng khác nhau. Tên không khớp, thiếu đoạn bấm và tự thuật dè dặt: chuỗi liên tục, mã phòng, hủy, kết nối lại và tái đấu lịch sử UNKNOWN.
- **I02** · O06–09: thấp nếu dùng hình để đoán quyền nhập hoặc kết thúc vì dấu hiệu có thể trở lại và đồng hồ khác ngữ cảnh. Không dùng biến đổi hình, thời gian mẫu, biên hoặc chạm hạn hiển thị để phân xử. Không có phép đo input → hình lịch sử (EP:26 C14).

I01–02 kế thừa nhóm, ngày, locator, quyền từng O; không thêm nguồn. Từ đây **mọi lựa chọn ngoài CT đều là đề xuất mới**, không có độ chắc lịch sử (UNKNOWN), không suy API hoặc thiết kế từ game cũ.

## 2. Phạm vi kỹ thuật và quy ước mới

| ID | Căn cứ, nhóm, thời gian · quyền | Ràng buộc hoặc đề xuất |
|---|---|---|
| K01 | CT:3,7–9,30,41 · hợp đồng 001, ngày ban hành UNKNOWN · I | Cao cho văn bản, thực thi UNKNOWN. Chỉ loopback `127.0.0.1`. Local dùng `create(seed=1)` và `step(state,[action0,action1])` thuần; state có `tick,limit,grid,players,bombs,blasts,phase,winner`. Ghế `0,1`; mỗi action thuộc `idle,up,down,left,right,bomb`. Không tiêm fixture qua HTTP/CLI. |
| K02 | CT:13,15,19–26 · cùng CT · I | Cao cho giao diện. POST JSON `Content-Type: application/json` dưới `/api/`: `create {}` và `join {room}` → `{room,seat}`; `state {room,seat}` → `{status,state}`; `input {room,seat,seq,action}` và `leave {room,seat}` → `{ok:true}`. Thành công 2xx, non-2xx `{error}`. `room` chuỗi, `seat` số 0 hoặc 1. Nhịp gọi tick phòng 100 ms không phải chu kỳ poll hay cam kết phản hồi. |
| K03 | CY:3,35,56–60,64–68 L · worker12, đề xuất `2026-12-26` · I | Cao cho **nội dung đề xuất**, thực thi UNKNOWN. CT không định nghĩa cách mã hóa hòa. Đề nghị thử `over` + `winner` số 0/1 = ghế thắng, `null` = hòa; chờ duyệt trước áp dụng. Không lấy `null` ở `play` làm hòa. L phân biệt sự kiện nhập, ACK, tick áp dụng và khung đã trình chiếu; CT không hứa trả seq trong state. Thiếu liên kết thì phép đo BLOCKED; không báo đạt p95. |

**D01 · Lượt và focus** (K01–03, I01–02). Một phiên người dùng có một lượt hiện hành. Vào lượt mới, bỏ lượt cũ, không giữ lệnh hay kết quả làm trạng thái mới. Local: hai ghế trên cùng máy, ghế không nhập là `idle`; mỗi bước lấy tối đa một ý định mới mỗi ghế, bỏ lần lặp ngoài ý muốn. Tách phím điều hướng giao diện khỏi lệnh trận. Chỉ nhận lệnh trận trong S01/S07 với vùng chơi có focus, tab hiện và người dùng chủ động điều khiển. Khi mất focus, ẩn tab hoặc đổi trạng thái, xóa ý định chưa gửi, không mô phỏng hành động giữ phím; lấy lại focus cần lần nhấn mới. Không hứa dừng phòng hay thu hồi lệnh đã gửi. Tab trở lại sau khi ẩn cần đồng bộ phòng trước khi nhập.

Mọi phản hồi trong bảng có **chữ nhìn thấy và tên/trạng thái đọc được**; công bố khi đổi ý nghĩa, không đọc lặp từng tick/poll, không chỉ dựa vào màu/âm thanh. Thứ tự điều hướng tới được từng lựa chọn và lối thoát, focus có dấu nhận biết. `Giữ` = không giật focus. Khi chuyển tự động chỉ chuyển focus nếu điểm hiện tại biến mất hoặc không còn dùng được; tab nền không giành focus, báo trạng thái mới nhất khi quay lại. Không kích hoạt hành động mới bằng lần nhấn đã dẫn tới trạng thái đó.

**D02 · Đồng bộ** (K02–03). Dùng định danh lượt, lần đồng bộ và thứ tự yêu cầu **nội bộ**, không thêm trường API. Gắn yêu cầu với lượt và cặp phòng/ghế đã nhận nếu có. Một poll đang chờ mỗi lần đồng bộ; tiếp tục poll khi chờ hoặc chơi, cả khi chờ ACK input. Chỉ xét phản hồi đúng ngữ cảnh và yêu cầu còn hiệu lực; trả muộn sau hủy, timeout, thử lại, sang lượt khác hay rời thì bỏ cả lỗi lẫn thành công. `state` không cần echo danh tính. Không suy ghế từ vai trò tạo/tham gia. Không áp dụng snapshot có tick thấp hơn mốc đã nhận cùng lượt; bằng tick và giống hệt thì không thông báo lặp, bằng tick nhưng mâu thuẫn thì yêu cầu kiểm lại. Không giả định mỗi lần poll tăng một tick.

Đề xuất giới hạn hữu hạn **5 s mỗi yêu cầu** tính từ lúc gửi trên đồng hồ đơn điệu của client, kể cả yêu cầu rời; trước hạn còn chờ, từ hạn trở đi coi hết hạn, hủy hiệu lực trước xử lý phản hồi. Đây là lựa chọn phục hồi mới, không phải ngưỡng đo L hay thuộc tính máy chủ. Chuỗi poll không có snapshot dùng được trong 5 s vì liên tục lùi tick cũng đi đường lỗi. Không có hạn tự xử hòa hay tự hủy khi các poll `waiting` vẫn hợp lệ. Trong cùng lượt, không cho `play → waiting` hoặc `over → play/waiting` mở lại điều khiển; cặp sai, thiếu trường, lỗi JSON hoặc hồi quy trên **yêu cầu còn hiệu lực** đi đường dữ liệu không đáng tin. `closed` hợp lệ không có tick. Không dùng `error` hay mất mạng để tự suy `closed`.

**D03 · Nhập và phục hồi** (K02–03). Mỗi ghế trong phòng gửi `seq` nguyên từ 1, tăng cho từng lệnh mới; giữ mốc lớn nhất đã gửi qua lần kiểm lại, không tái dùng số hay tự phát lại lệnh kể cả khi mất ACK. Chỉ một input chờ; báo bận cho ý định kế tiếp, không xếp hàng phát trễ. ACK đúng yêu cầu chỉ xác nhận đã nhận, không thay state, không hứa hành động thành công. Mất kết nối, input lỗi hoặc quá hạn: khóa nhập, làm mất hiệu lực yêu cầu cũ, giữ mốc tick/seq và cảnh báo lệnh cuối có thể chưa rõ kết quả. Kiểm lại bằng `state`, không `join` lại; chỉ mở sau snapshot dùng được và lần chủ động nhập mới. Không gán thay đổi trong poll cho một seq cụ thể. Nếu không còn ngữ cảnh ghế (ví dụ tải lại), trở về menu, báo không thể xác nhận phiên cũ; không đoán ghế hay tự tiếp quản.

**D04 · Kết thúc và rời** (K01–03). Chỉ kết luận khi `phase=over` từ core local hoặc `status=over` và `state.phase=over` từ phòng. Theo quy ước K03, nêu ghế thắng và tương quan với ghế mình, hoặc hòa. Nếu quy ước chưa duyệt hoặc giá trị ngoài tập, hiển thị “Đã kết thúc; chưa xác định kết quả”, không đoán. Khóa input và hủy hiệu lực ACK cũ ngay khi nhận kết thúc. Có thể đọc lại kết quả đến khi rời; không cộng điểm. `leave` thành công chỉ xác nhận yêu cầu rời; không hứa đóng phòng cho bên khác. Không có API rematch, resume, tra ghế bị mất hoặc bảo đảm idempotency trong CT. Không gọi lại thao tác ghi khi chưa biết kết quả. Mọi lựa chọn chơi lại phòng qua menu, tạo mới hoặc nhập mã do bên kia cấp cho lượt mới.

## 3. Từ điển trạng thái của một người dùng

`—` = không áp dụng hoặc chưa có giá trị xác nhận hiện hành, **không phải** giá trị JSON `null`. `status` của phòng khác `state.phase` của core. Khi mất đồng bộ, thông tin cũ nếu giữ phải ghi “lần xác nhận trước”, không làm căn cứ nhập.

| ID | Ý nghĩa | status | state / phase | Điều khiển khả dụng và focus mặc định |
|---|---|---|---|---|
| S00 | Menu, điểm bắt đầu và trở về | — | — | Local, tạo, tham gia; trả về lựa chọn vừa dùng nếu có, nếu không tới lựa chọn đầu |
| S01 | Local đang chơi | — | core / play | Vùng chơi hai ghế, về menu |
| S02 | Local kết thúc | — | core / over | Đọc kết quả, chơi lại, về menu |
| S03 | Nhập mã tham gia | — | — | Mã phòng, gửi, quay lại; focus mã |
| S04 | Đang tạo hoặc tham gia, chưa nhận ghế | — | — | Trạng thái yêu cầu và bỏ chờ; khóa gửi lặp |
| S05 | Đã có ghế, đang đọc hoặc kiểm lại | — | — | Trạng thái đồng bộ, rời; chưa nhận lệnh |
| S06 | Đang chờ trong phòng | waiting | null / — | Đọc mã phòng và ghế, rời |
| S07 | Phòng đang chơi | play | core / play | Vùng chơi ghế mình, rời |
| S08 | Phòng đã kết thúc | over | core / over | Đọc kết quả, kiểm tra phòng, rời, chọn chơi lượt mới |
| S09 | Đang rời | — | — | Trạng thái rời, bỏ chờ; khóa gọi rời lặp |
| S10 | Phòng đóng đã xác nhận | closed | null / — | Lý do nếu biết, về menu; không gán thắng thua |
| S11 | Không đồng bộ, còn cặp phòng/ghế | — | — | Đọc lỗi, kiểm lại, rời; không nhập trận |

## 4. Chuyển tiếp và ca chấp nhận PROPOSE

Mỗi dòng là **một ca Given/When/Then**: Given = trạng thái nguồn và điều kiện, When = sự kiện, Then = đích **và** tất cả phản hồi, focus, khôi phục trên dòng, kèm D01–04. `poll` = POST `state` theo K02; tên rút gọn `waiting/play/over/closed` trong sự kiện luôn đòi cặp hợp lệ đúng §3 và qua D02. Các giá trị phòng ví dụ chỉ là dữ liệu thử. Các ca phân thắng/hòa giả định K03 được duyệt cho phép thử, không phải quyết định thật. `over` nhận từ bất kỳ đường nào đều áp dụng D04, kể cả thiếu quy ước. Sự kiện ngoài quyền hoặc phản hồi hết hiệu lực là **không chuyển**: không phát yêu cầu mới, không đổi focus, không báo sai; xem kiểm tra âm §5.

### Cùng máy

| ID | Given | When | Điều kiện / dữ liệu ca | Then | Phản hồi nhìn thấy và đọc được | Focus · lỗi / khôi phục | Ca |
|---|---|---|---|---|---|---|---|
| T01 | S00 | Chọn local | `create()` trả play | S01 | Lượt local mới, nhận diện hai ghế và cách nhập | Vùng chơi; cho về menu | A01 |
| T02 | S01 | Bước local | Ghế 0 chọn right, ghế 1 không nhập; còn play | S01 | Bước dùng `[right,idle]`, chỉ báo trạng thái thực trả về | Giữ; không tự lặp right ở bước sau | A02 |
| T03 | S01 | Bước trả over | `winner=0`, K03 được duyệt cho ca | S02 | Ghế 0 thắng, ghế 1 thua, dừng nhập | Kết quả; cho chơi lại | A03 |
| T04 | S01 | Bước trả over | `winner=null`, K03 đã duyệt | S02 | Hòa, không nêu người thắng | Kết quả; cho về menu | A04 |
| T05 | S02 | Chọn chơi lại | `create()` mới trả play | S01 | Lượt mới, hết kết quả và lệnh giữ từ lượt cũ | Vùng chơi; cần nhấn mới | A05 |
| T06 | S01 | Chọn về menu | Đang nhập hướng | S00 | Dừng lượt local, không gọi leave | Local; bỏ hướng cũ | A06 |
| T07 | S02 | Chọn về menu | Vừa hòa | S00 | Không còn điều khiển trận hay kết quả đang hoạt động | Local; có thể chọn phòng | A07 |
| T08 | S00 | Khởi tạo local lỗi | Không có state hợp lệ | S00 | Không thể bắt đầu; không mở điều khiển | Local; thử mới hoặc chọn phòng | A08 |
| T09 | S01 | Bước lỗi | Thiếu phase | S00 | Dừng lượt lỗi, không tuyên bố kết quả | Local; khởi tạo lại | A09 |
| T10 | S02 | Chơi lại lỗi | Không tạo được lượt mới | S02 | Báo lỗi, giữ rõ kết quả lượt trước | Chơi lại; có thể về menu | A10 |
| T11 | S01 | Bước trả over | `winner=2` không giải mã được | S02 | Kết thúc, kết quả chưa xác định; không gọi là hòa | Kết quả; về menu hoặc chơi lại | A11 |

### Cấp ghế và đồng bộ lần đầu hoặc sau lỗi

| ID | Given | When | Điều kiện / dữ liệu ca | Then | Phản hồi nhìn thấy và đọc được | Focus · lỗi / khôi phục | Ca |
|---|---|---|---|---|---|---|---|
| T12 | S00 | Chọn tạo | Không có yêu cầu hiện hành | S04 | Đang tạo; gửi `create {}` một lần | Bỏ chờ; không nhận click lặp | A12 |
| T13 | S00 | Chọn tham gia | Chưa có mã | S03 | Yêu cầu mã phòng | Mã; cho quay lại | A13 |
| T14 | S03 | Gửi mã | Rỗng hoặc chỉ khoảng trắng | S03 | Báo cần mã, không POST | Mã gắn lỗi; sửa tại chỗ | A14 |
| T15 | S03 | Gửi mã | Chuỗi `R7` | S04 | Đang tham gia, `join {room:"R7"}` một lần, không tự đổi kiểu/chữ | Bỏ chờ; chặn gửi lặp | A15 |
| T16 | S03 | Quay lại | Mã nhập dở | S00 | Không tham gia, không gọi leave | Tham gia; cho nhập lại | A16 |
| T17 | S04 | Tạo thành công | Trả phòng `R7`, ghế 1 | S05 | Đã nhận R7, ghế 1; poll đúng cặp, chưa báo đang chơi | Đồng bộ; có thể rời | A17 |
| T18 | S04 | Tham gia thành công | Trả đúng `R7`, ghế 0 | S05 | Đã nhận ghế 0; poll, không suy ghế từ người tạo | Đồng bộ; có thể rời | A18 |
| T19 | S04 | Tạo bị từ chối | non-2xx có error | S00 | Báo không tạo được và lý do an toàn nếu có | Tạo; chỉ thử lại theo lựa chọn mới | A19 |
| T20 | S04 | Tham gia bị từ chối | non-2xx có error, ví dụ phòng đầy | S03 | Báo lỗi gắn mã, giữ mã để sửa; không suy closed | Mã; sửa hoặc quay lại | A20 |
| T21 | S04 | Mất phản hồi hoặc sai dạng | Ví dụ join hết 5 s, không có cặp hợp lệ | S00 | Chưa xác nhận cấp ghế; không tự gửi lại, không hứa đã hủy trên máy chủ | Lựa chọn vừa dùng; cảnh báo trước lượt mới | A21 |
| T22 | S04 | Bỏ chờ | Chưa nhận ghế, phản hồi đến sau | S00 | Dừng chờ tại máy, kết quả phía phòng chưa rõ; bỏ phản hồi muộn | Lựa chọn vừa dùng; không tự tạo lượt khác | A22 |
| T23 | S05 | Poll waiting | Chưa từng xác nhận play trong lượt | S06 | Hiện R7, ghế và đang chờ; tiếp tục poll | Thông tin chờ; cho rời | A23 |
| T24 | S05 | Poll play | Tham gia khi đã đủ người hoặc kiểm lại hợp lệ | S07 | Nêu ghế mình, tick và trạng thái thực, không cần qua chờ | Vùng chơi; chỉ nhận lần nhấn mới | A24 |
| T25 | S05 | Poll over | Bỏ lỡ play, `winner=1` theo K03 | S08 | Kết quả theo D04 ngay, không dựng lại lượt đã lỡ | Kết quả; cho rời | A25 |
| T26 | S05 | Poll closed | `state=null` ngay lần đọc đầu | S10 | Phòng đã đóng; không tạo sân | Về menu; không dùng lại ghế | A26 |
| T27 | S05 | Poll lỗi hoặc không tin cậy | Ví dụ `waiting` kèm state khác null | S11 | Chưa đồng bộ được, không nhận lệnh | Lỗi; kiểm lại hoặc rời | A27 |

### Chờ, chơi, kết thúc phòng

| ID | Given | When | Điều kiện / dữ liệu ca | Then | Phản hồi nhìn thấy và đọc được | Focus · lỗi / khôi phục | Ca |
|---|---|---|---|---|---|---|---|
| T28 | S06 | Poll waiting lặp | Chưa có thay đổi | S06 | Giữ mã và thông báo chờ, không đọc lặp | Giữ; rời luôn khả dụng | A28 |
| T29 | S06 | Poll play | Ghế kia đã tham gia, nhận state play | S07 | Báo bắt đầu và ghế mình; không tự gửi lệnh | Vùng chơi theo D01; cho rời | A29 |
| T30 | S06 | Poll over | Lỡ các poll giữa, `winner=null` theo K03 | S08 | Hòa; không chạy bù hay nhận input | Kết quả; cho rời | A30 |
| T31 | S06 | Poll closed | Bên này còn chờ | S10 | Phòng đóng; dừng poll | Về menu; không kết luận ai rời | A31 |
| T32 | S06 | Poll thất bại | Mất kết nối khi chờ | S11 | Chưa rõ phòng còn chờ không, mã chỉ là lần nhận trước | Lỗi; kiểm lại hoặc rời | A32 |
| T33 | S07 | Nhập lệnh mới | Đúng focus, không bận; ví dụ lệnh đầu ghế 0, R7, bomb | S07 | Gửi input với seq kế theo D03 (ví dụ R7,0,1,bomb); báo đang gửi, chưa thêm bom vào state | Giữ; vẫn poll | A33 |
| T34 | S07 | Nhập tiếp khi bận | seq 1 còn chờ, chọn left | S07 | Báo chưa gửi left, không cấp seq mới | Giữ; cần nhấn lại khi hết bận | A34 |
| T35 | S07 | ACK input | Đúng yêu cầu seq 1, `{ok:true}` | S07 | Báo đã nhận, chưa khẳng định hiệu ứng; không thay tick | Giữ; lần gửi tiếp dùng 2 | A35 |
| T36 | S07 | Poll play mới | Tick 12 sau 10, ACK chưa về | S07 | Hiện snapshot 12, không tự bù 11 hay nhận là ACK | Giữ; tiếp tục poll | A36 |
| T37 | S07 | Poll play cũ | Tick 9 sau 12 trên yêu cầu hiện hành, chưa hết hạn D02 | S07 | Giữ tick 12, không đọc lại hay lùi cảnh | Giữ; poll tiếp, quá hạn đi T42 | A37 |
| T38 | S07 | Poll over | Ghế mình 1, `winner=0` theo K03, input đang chờ | S08 | Ghế 0 thắng, mình thua; khóa lệnh ngay, bỏ ACK muộn | Kết quả; rời hoặc chọn lượt mới | A38 |
| T39 | S07 | Poll over | `winner=null` theo K03, có ý định nhập cùng lúc | S08 | Báo hòa đúng một lần, bỏ lệnh chưa gửi | Kết quả; không mở lại do poll cũ | A39 |
| T40 | S07 | Poll over | `winner` chưa có quy ước giải mã đã duyệt | S08 | Kết thúc nhưng không tự gán thắng hay hòa | Kết quả; cho rời | A40 |
| T41 | S07 | Poll closed | Đang có input chưa nhận ACK | S10 | Báo đóng, dừng nhập và poll, không suy xử thua | Về menu; vô hiệu ACK | A41 |
| T42 | S07 | Poll lỗi, đứt mạng hoặc mất đồng bộ | Ví dụ `status=play` nhưng `phase=over` | S11 | Báo dữ liệu không nhất quán hoặc mất kết nối; không chốt kết quả | Lỗi; khóa lệnh, kiểm lại | A42 |
| T43 | S07 | Input lỗi hoặc hết hạn | seq 4 hết 5 s mà chưa có ACK | S11 | Báo chưa rõ lệnh cuối, giữ mốc 4; không tự gửi lại | Lỗi; kiểm lại trước lệnh mới | A43 |
| T44 | S07 | Tab hiện lại sau khi ẩn | Chưa có kết thúc, giữ hướng từ trước | S05 | Bỏ hướng cũ, khóa nhập và poll mới đúng ghế; nếu còn input chờ, báo chưa rõ kết quả và giữ mốc seq | Đồng bộ; vô hiệu ACK cũ, không phát lại | A44 |
| T45 | S11 | Chọn kiểm lại | Còn R7, ghế 0, đã gửi seq 4 | S05 | Chỉ poll cặp đó; không tạo, join hay gửi lại 4 | Đồng bộ; nếu lỗi lại T27, nếu play thì lệnh mới dùng 5 | A45 |

### Rời, đóng và chơi lại phòng

| ID | Given | When | Điều kiện / dữ liệu ca | Then | Phản hồi nhìn thấy và đọc được | Focus · lỗi / khôi phục | Ca |
|---|---|---|---|---|---|---|---|
| T46 | S05 | Rời | Poll đầu đang chờ | S09 | Dừng poll; gửi leave đúng cặp một lần | Bỏ chờ; poll muộn không mở sân | A46 |
| T47 | S06 | Rời | Đang waiting | S09 | Ngừng chờ, gửi leave một lần | Bỏ chờ; không tự ghép | A47 |
| T48 | S07 | Rời | Input còn chờ | S09 | Khóa nhập, dừng poll, gửi leave một lần | Bỏ chờ; ACK input không thay ACK leave | A48 |
| T49 | S08 | Rời | Kết quả đã đọc | S09 | Báo đang rời, gửi leave một lần | Bỏ chờ; không chốt lại kết quả | A49 |
| T50 | S08 | Chọn chơi lượt mới | Không có API tái đấu | S09 | Giải thích cần phòng mới; chỉ gửi leave, chưa tạo | Bỏ chờ; sau T52 chọn tạo hoặc tham gia | A50 |
| T51 | S11 | Rời khi mất đồng bộ | Còn cặp phòng và ghế | S09 | Thử leave một lần, không cần kết nối lại thành công trước | Bỏ chờ; nếu lỗi T53 | A51 |
| T52 | S09 | ACK leave | Đúng yêu cầu, `{ok:true}` | S00 | Đã rời, bỏ cặp đang dùng; không khẳng định bên kia nhận closed | Lựa chọn phòng; lượt mới cần chủ động | A52 |
| T53 | S09 | Leave lỗi hoặc hết hạn | Mất mạng tới hạn 5 s | S00 | Đã thoát tại máy, chưa xác nhận rời phía phòng; không tự retry | Lựa chọn phòng; cảnh báo phiên cũ có thể còn | A53 |
| T54 | S09 | Bỏ chờ | Chưa có ACK leave | S00 | Báo chỉ dừng chờ cục bộ; không xác nhận máy chủ | Lựa chọn phòng; bỏ ACK sau đó | A54 |
| T55 | S10 | Chọn về menu | Đọc xong thông báo đóng | S00 | Không gửi thêm leave, dọn lượt | Lựa chọn phòng; có thể bắt đầu mới | A55 |
| T56 | S08 | Kiểm tra phòng trả closed | Người dùng yêu cầu kiểm tra sau khi đã có kết quả | S10 | Báo đóng, giữ kết quả đã xác nhận dưới dạng lịch sử lượt vừa xong | Về menu; không đổi kết quả | A56 |
| T57 | S08 | Kiểm tra phòng không trả closed | Ví dụ mạng lỗi, over lặp hoặc play hồi quy | S08 | Giữ kết quả, không đọc lặp; nếu lỗi/hồi quy, báo chưa xác nhận tình trạng phòng | Giữ; có thể rời ngay | A57 |

Trong S08 không cần poll liên tục. Cho kiểm tra thủ công bằng `state` (T56–57); chỉ `closed` hợp lệ thay đổi trạng thái. Nếu nhận over khác kết quả đã chốt, báo mâu thuẫn và giữ bản đầu có nhãn lần xác nhận trước, không tự chọn kết quả mới. Khi rời, vô hiệu cả kiểm tra này. Cùng một lượt xử lý sự kiện theo thứ tự nhận: sau khi rời hoặc chốt kết quả thì chặn lệnh, kể cả phản hồi vào sau trong cùng đợt. Nếu đã gửi trước đó thì không hứa hoàn tác.

## 5. Tình huống kiểm chéo dành cho QA độc lập

| Ca | Given | When | Then |
|---|---|---|---|
| B01 | Hai tab bắt đầu S00 | A: T12,17,23; B: T13,15,18,24; A nhận T29 | Cùng R7, ghế khác nhau theo phản hồi, không bắt buộc B thấy waiting. Lệnh đầu mỗi ghế có seq 1. |
| B02 | S07 đã gửi 4 | T43,45,24, ACK 4 muộn trong lúc lệnh 5 đang chờ | Không phát lại 4, ACK cũ không mở khóa 5, chỉ snapshot hiện hành đổi sân. |
| B03 | S07, poll cũ đang bay | T48,52,12,17 rồi phản hồi play hoặc lỗi cũ về, kể cả trùng mã và ghế | S05 của lượt mới không đổi, không lùi menu hoặc mở nhập. |
| B04 | S01 hoặc S07 có focus trận | Giữ hướng rồi chuyển focus sang rời, nhấn phím hành động, trở lại | Không gửi lệnh trận khi focus ngoài vùng, local dùng idle nếu không có ý định mới, không lặp hướng cũ. |
| B05 | S07 đang play, `winner=null` | Hiển thị tại hạn nhưng poll vẫn play; sau đó over với `winner=1` theo K03 | Không tuyên hòa sớm; hai ghế cùng đọc ghế 1 thắng, không cho input sau over. |
| B06 | S08 sau T39 | T50,52 rồi T13,15 với mã lượt mới; phản hồi cũ và nhấn lặp xen kẽ | Một leave, một join mới chủ động, không sửa kết quả cũ thành play, không dùng lại seq của phòng trước. |
| B07 | S07, đã nhận tick 12 | Poll liên tiếp trả tick thấp hơn suốt 5 s rồi T45 nhận waiting | S11 qua T42, kiểm lại qua S05 nhưng không hạ play thành waiting; T27 về S11, T51 và T53 vẫn về menu được. |
| B08 | S03 đang nhập mã hoặc S06 đang chờ | Nhấn điều khiển trận, rồi dùng bàn phím tới hành động quay lại/rời | Không gửi input, không cướp focus; nhãn lỗi hoặc trạng thái hiện bằng chữ và đọc được, có lối thoát. |

## 6. Sổ đầu vào và bàn giao

Đọc Markdown cục bộ `2026-12-26`, phiên bản = SHA-256 **nguyên byte từng tệp**, không phải URL hoặc media. Mọi dòng quyền I. Tựa đầy đủ theo tiêu đề đầu tệp (gate dùng dòng PASS), tác giả/ngày xuất bản không được nêu là UNKNOWN. AG và SK là thủ tục; GR/GQ kiểm gói; EP/ES là đề xuất worker7/worker8 `26/12/2026` / `2026-12-26 UTC`; CT/CY như K01–03. R2–4 và RP là báo cáo dẫn xuất, N1–3 ghi chú và N* còn lại phụ lục O14-a2; NC/NM chỉ kiểm phạm vi, không dùng nhân vật hay bản đồ. R2:7 và R3:64 ghi kiểm `26/12/2026`, RP:30, N1:11, N3:1 ghi kiểm `25/12/2026`, không phải ngày chơi. `N/` trong bảng = `research_notes/Đối chiếu Boom Bá 2018/`.

| Nguồn | Đường dẫn | SHA-256 |
|---|---|---|
| AG | `AGENTS.md` | `12c34e4b29c69857de43eee9d072e558c98f9773a9c03bf5ad1a6959d57a5d7f` |
| SK | `.agents/skills/research/gaos-evidence/SKILL.md` | `952ce42b228f62098c138eb88e305487e80e923395a4202598e6a3cecb6b7dbc` |
| GR | `boomba/gates/r2/evidence-review.md` | `c19c46a56fc4bcc3a3763738808b49df69c8e4d9656bd535fbdef7c55de5c69e` |
| GQ | `boomba/gates/r2/evidence-qa.md` | `88c4321047fdd832801182bb4ca3b8b7535580057aeee83ea30c6a38fdda1aeb` |
| EP | `boomba/evidence-play/proposal.md` | `a2c043a9c96d321c9d7c10cd4cec292f59e988506452cdb743f7c5ccfc4397d9` |
| ES | `boomba/evidence-systems/proposal.md` | `de1ca10de64f074d5bd8e8062c6e18ed352c21d549236428bccff4869e6efff9` |
| CT | `boomba/app/CONTRACT.md` | `e288dced063174471f740e5384b59bf9726998a6585cf4c782570649beafec24` |
| CY | `boomba/gates/r1/cycle-002-proposal.md` | `79328b694433f395610ed939037a8dbbbd91f7a9cc6ed7c2a7fb508017c43370` |
| R2 | `docs/research/visual-evidence-r2.md` | `f0fbdd90d681cff41fe7fd079c046346c3a81b313b2412c755b6888a03c37e76` |
| R3 | `docs/research/youtube-gameplay-r3.md` | `cd64061aa3eb036c36fa5cfce3fb174654c854018efb3f9ab0448fd5be2de7e5` |
| R4 | `docs/research/gameplay-events-r4.md` | `e92600da4b5db608a65080eaee6a84f625eb78662475b4a9e2e778c17d10b10a` |
| RP | `reports/Đối chiếu Boom Bá 2018.md` | `1d841e3c310ee881ae7d35589e524129893b145ef65865ee2a5c8e9180c506d7` |
| RB | `reports/Boom Bá qua khung hình.md` | `f0fbdd90d681cff41fe7fd079c046346c3a81b313b2412c755b6888a03c37e76` |
| RC | `reports/Gameplay Boom Bá trên YouTube.md` | `cd64061aa3eb036c36fa5cfce3fb174654c854018efb3f9ab0448fd5be2de7e5` |
| RD | `reports/Giải mã diễn biến trận Boom Bá.md` | `e92600da4b5db608a65080eaee6a84f625eb78662475b4a9e2e778c17d10b10a` |
| N1 | `N/R01-history.md` | `186fd5d62aa86b43be9baa1a033c347b1350c59bfa911414ada9d14d47f14f31` |
| N2 | `N/R02-systems.md` | `91edd99f8267c5567d7045bff16459792f9d3273c45a58df52dc3a09faa5b790` |
| N3 | `N/R03-visual.md` | `1cac2a75f2216b5429c158e4913fb99b30af3f672a37bd6ab7867e81b7dbf1cb` |
| NC | `N/proposal/character-analysis.md` | `30e08aaee66f3dd92865f6af0caf14ab00bc78a6f3b61f7953b762daf620709d` |
| NF | `N/proposal/feature-evidence-matrix.md` | `6381a1220736e9e94b10e45318b79bed18bd4ee4bd6f3381d32bf2995ed62c84` |
| NG | `N/proposal/gameplay-analysis.md` | `5466675ed19098d849cbad74455b6aabcfa6a3d46b998e0315f69d0102508255` |
| NH | `N/proposal/historical-sources.md` | `a8946402246eb206112a1f88c51b06c3960af986e296a11ec2fd32bf2a5c7c19` |
| NM | `N/proposal/map-analysis.md` | `391e0c05c0a45bc937f3205b338eaa856c464e258bf81d31d54aba75d247061b` |
| NV | `N/proposal/visual-reference.md` | `14de0a96f9c158fe7bce19fb442e62231af481fd20b4fc4ac40fb0ae4bc86275` |

### Kiểm tra tài liệu của tác giả · không phải nghiệm thu

- `sha256sum` trên các đường dẫn §6 và `sha256sum -c -` từ sổ đã mở rộng `N/`: 24/24 khớp. Kiểm hai dòng PASS cùng H; so byte R2/RB, R3/RC, R4/RD trùng 3/3, không cộng nguồn.
- `python3 -B -` qua stdin, trong bộ nhớ: tách bảng theo `|`, kiểm các định nghĩa S/T/A/B/O/K/I/D duy nhất (153), nguồn và đích T thuộc S, đủ trường, mỗi T có đúng một A cùng số. Duyệt từ S00 đến khi không thêm đỉnh với cạnh Given → Then và chiều ngược: 12/12 mỗi chiều, không mồ côi hay ngõ cụt cấu trúc. 57/57 chuyển tiếp có ca, thêm 8 ca chéo = **65 ca đặc tả**, không phải chạy 65 ca ứng dụng. Kiểm 60 lượt locator theo khoảng dòng trên toàn văn (đã sửa phép đếm cắt trước phần bàn giao, chỉ còn 57 so với kỳ vọng cũ 58).
- Soát tay CT:3,7–9,13,15,19–26,30,41 với K01–03, §3–4: đủ năm POST, đúng tách status/phase, giới hạn input, không thêm endpoint; so O01–10 với dòng nguồn, CY:18,21–22,64–68 và giới hạn hai PASS. Không xác nhận media, hành vi runtime, độ trễ, khả năng tiếp cận hay quyền dùng lại.

### Rủi ro và bước tiếp

- CT không chốt mã hòa, tính đơn điệu tick, chính sách nhận seq bị khuyết, tái cấp mã/ghế hay xử lý lệnh đang bay khi leave. D02–04 chỉ ngăn áp dụng sai tại client, không bảo đảm dọn phòng hoặc áp dụng đúng một lần ở máy chủ. Nếu mã/ghế được tái cấp khi lệnh cũ còn bay thì định danh nội bộ không đủ bảo vệ phía phòng. Không coi thoát cục bộ là xác nhận đã dọn.
- Orchestrator chuyển đúng hash tệp này cho review và QA độc lập (AG:3–6), quyết định K03 và các giả định trên trước triển khai. Kiểm với hai tab, mất mạng, đảo thứ tự phản hồi và công cụ đọc trạng thái khi được phép; đo L riêng. Không tự nghiệm thu.
- **Muse · Internet** (chưa tra): `"Boom Bá Online" "myG" 2018 "phòng" "mất kết nối"` — có thông báo chính chủ ghi rõ chế độ, mã gói, ngày hiệu lực, quy tắc rời/ghép lại và xử hòa không?
- **Muse · YouTube** (chưa tra): `"Boom Bá Online" 2018 "tìm trận" "hết giờ" "chơi lại"` — có đoạn liền cùng đội qua HUD 0 tới bảng kết quả và thao tác tìm lại không? Kiểm riêng `9CNARB9knhw` 53:20–40 và `TBRhDXE3Xi8` quanh 02:05–10; có cắt cảnh hoặc tự tìm không? Chỉ nguồn công khai được phép; ghi URL, kênh, ngày đăng, build nếu thấy, mốc phát thật tách HUD, nhóm trùng, quyền và phản ví dụ; thiếu thì UNKNOWN.
