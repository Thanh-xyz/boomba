PASS 2d059c2f9eeb6e01119ca3b0b05efdfbcc8e602701ea2dd7d425996ad9d5ef5f

worker11 · 001b r2 · 2026-12-26 · QA độc lập `gaos-evidence` READ/PROPOSE offline. Hai tệp READY / PROPOSE, không có lỗi QA mở. Chỉ ghi `boomba/gates/001b/r2/spec-qa.md`. Không xem review cùng đợt, không kiểm code/runtime, truy cập web/media hay phê duyệt chính thức.

## Khóa phiên bản và biên nhận

S trước = S sau = S dòng đầu. SHA-256 nguyên byte trước = sau:

```text
1243da45e43242180bf8d09f6fe535e5f29e841644d483726a608588e21e1e71  boomba/spec-001b/flows.md
291674def1fa2ec0ff67a9a1ba8ac34e4134d743b504df99a0e788253567ad97  boomba/spec-001b/gaps.md
```

`boomba/gates/001b/` · SHA-256:

```text
882528f41cb7a65a7642b7428049b7030e30d253b1b67e92fa48a5828a1ebf27  r1/spec-review.md
e946ff73a2f3322c3c1fca379bb024aab42b9ca2fee95ba4f3caa74e94af0656  r1/spec-qa.md
88aa088108ef80cc4372290029d03f79b6ac9e14d8168dc6093099f9810bcabd  fix/flows.md
ce9e282ecce0833f045ab7c9d9d6a6e7f39d6fa2391642e84989afd4dab6af4a  fix/gaps.md
```

R1:1–14 cả hai CLEAN cùng S gốc, đúng hai hash. 0 SRB, 0 SQB nên tập FIXED phải rỗng và thực tế rỗng. `fix/flows.md` worker7 và `fix/gaps.md` worker8 cùng dẫn đúng S và hai hash R1; NOOP từng tệp khớp trước, sau và byte hiện tại. Kiểm lại toàn bộ hai NOOP, không lấy CLEAN thay cho kiểm tra.

Từ gốc repo, lặp hai phép băm spec đầu/cuối:

```sh
find boomba/spec-001b -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum
sha256sum boomba/spec-001b/{flows,gaps}.md
sha256sum boomba/gates/001b/{r1/spec-{review,qa},fix/{flows,gaps}}.md
find boomba/spec-001b -printf '%y %p\n'
git diff --check -- boomba/spec-001b
git ls-files --others --exclude-standard -- boomba/spec-001b
```

Diff exit 0 nhưng cả hai **untracked**. `python3 -B -` stdin kiểm trực tiếp thư mục và từng tệp: đúng hai tệp thường, không symlink/tệp lạ, UTF-8, không CR hay khoảng trắng cuối dòng, đúng một LF cuối. Tái tạo S bằng SHA-256 của các dòng `hash␠␠path\n` theo thứ tự tên, khớp pipeline.

## worker7 · flows.md

`python3 -B -` stdin exit 0. Lõi tái hiện đồ thị và đối chiếu `boomba/app/CONTRACT.md:7–9,13,15,19–26,30,41`:

```python
import re
from pathlib import Path
f=Path('boomba/spec-001b/flows.md').read_text()
def table(k):
    return [[c.strip() for c in l[1:-1].split('|')] for l in f.splitlines() if re.match(r'^\| '+k+r'\d',l)]
v,t,b=map(table,'STB')
ids=[a[0] for a in v+t+b+table('[OK]')]+[a[-1] for a in t]+re.findall(r'\*\*([ID]\d\d)\b',f)
assert len(ids)==len(set(ids))==153
for k,n in zip('STABOKID',[12,57,57,8,10,3,2,4]):
    assert sorted(i for i in ids if i.startswith(k))==[f'{k}{j+(k!="S"):02}' for j in range(n)]
V={a[0] for a in v}
assert all(len(a)==4 and all(a) for a in b)
for a in t: assert len(a)==8 and all(a) and {a[1],a[4]}<=V and a[-1]=='A'+a[0][1:]
for i,j in [(1,4),(4,1)]:
    d={'S00'}
    while (z:=d|{a[j] for a in t if a[i] in d})!=d: d=z
    assert d==V
for k,_,st,ph,_ in v:
    assert (st,ph)=={'S01':('—','core / play'),'S02':('—','core / over'),'S06':('waiting','null / —'),'S07':('play','core / play'),'S08':('over','core / over'),'S10':('closed','null / —')}.get(k,('—','—'))
```

153 ID duy nhất; S00–11 đủ đích, đi và về menu 12/12 mỗi chiều, status/phase 12/12 đúng. T01–57 ↔ A01–57 một đối một, B01–08 đủ trường: **65 ca đặc tả**, không phải test chạy ứng dụng. Đối chiếu tay:

- K01–03/D01–04: đúng năm POST, ghế theo phản hồi, input trận chỉ S01/S07. X:35,64–68 (X = `boomba/gates/r1/cycle-002-proposal.md`): K03 là đề xuất, không suy hòa từ `play`; thiếu nối input–tick–khung thì đo L bị chặn, không lấy ACK hay 100 ms thay độ trễ.
- T01–11/B04: `[right,idle]`, mất focus xóa hướng, replay cần nhấn mới. Lỗi bước về menu, lỗi replay giữ kết quả trước; winner ngoài tập không đoán.
- T12–32/B01,B08: 12→17→23→29 và 13→15→18→24 nhận ghế 1/0; mã rỗng không POST. Chờ/đóng bắt buộc null; lỡ poll được đi thẳng tới over/closed; cặp sai qua T27 tới S11.
- T33–45/B02,B05,B07: ACK 4 muộn không mở khóa 5; tick 12→9 liên tiếp 5 s qua 42→45, waiting hồi quy qua 27 về S11. Play tại hạn không chốt, over khóa nhập, closed không gán thua. T44 đồng bộ trước nhập lại.
- T46–57/B03,B06: 48→52→12→17 bỏ phản hồi cũ dù trùng ghế; 50→52→13→15 không rematch ngầm, bộ đếm mới từ 1 theo ghế/phòng. T51→53 thoát tại máy, không xác nhận dọn phòng. T56–57 không đảo kết quả đã xác nhận.
- O01–10/I01–02: N1:34,40 không định build; NV:19,27/R2:91,114 không nối ảnh khác tên hoặc biến lời kể thành phòng riêng. R3:14,21,23 và P:54–59,64,69,93 phân biệt mẫu với thao tác, bảng với quyết định chơi lại. R4:15–20,39–44 và R3:25 không thiết lập luật.

## Truy vết và worker8 · gaps.md

Sổ ID, đường dẫn và SHA-256 kế thừa đúng `flows.md:178–201`, `gaps.md:70–93` tại hai hash trên. `python3 -B -` stdin tách hàng có 64 hex, mở `N/` thành `research_notes/Đối chiếu Boom Bá 2018/`, kiểm từng thành phần đường dẫn và gọi `sha256sum` từng tệp: 24/24 + 24/24, 31 đường dẫn, 27 hash. `cmp` exit 0 cả R2/R2b, R3/R3b, R4/R4b (`docs/research/` ↔ `reports/`) và F/NF (`research_notes/`); không cộng bản sao. `boomba/gates/r2/evidence-{review,qa}.md:1` cùng PASS `4fc40dedd0d32b465dcc6dd3bc3b06c71ff7db92c557eee620c46835b82a9c6e`; P/S/JP/JS khớp X:85–88. Không nghiệm thu lại gói.

Tách `Mã:dòng` theo từng sổ, mở dấu phẩy và dải inclusive từ 1: 60/60 + 109/109 cụm trong phạm vi. Với JP/JS (`boomba/evidence-{play,systems}/rows.json`), bỏ dấu phẩy cuối đoạn, chỉ bọc ngoặc khi thiếu trong bộ nhớ, `json.loads` so toàn object và ID dẫn: 13/13. Từng hàng A1 mở dải L trước `;` bỏ chú giải cột, tìm URL trong hợp dòng R4/R2: 8/8 + 14/14 lượt; JP `t=` khớp đầu mẫu 8/8. 19 ID theo từng gói, 4 + 6 nhóm, gộp NhoxBoomer và tai phan (P:56–58/S:115,117/D:37) còn 8 nhóm, không phải 8 xác nhận độc lập. `datetime` khớp 6/6 UTC tại G01–03,08,10, giữ độ chính xác phút và ngày không giờ. 19/19 rights UNKNOWN độc lập confidence; P:44/S:50 giữ hạn chế TN/DL; chỉ đọc/đề xuất nội bộ.

`gaps.md:15–24,36–45,49–62` ↔ X:H0–6: cả ba bảng cùng 10 ID duy nhất dù khác thứ tự. 20 truy vấn riêng Internet/YouTube phù hợp từng câu hỏi, chưa chạy. Kiểm dấu phân định và điểm dừng:

| ID | Nguồn và giới hạn |
|---|---|
| G01 | N1:34,40/S:109: khác đích lưu, trùng nhãn chưa định build; thiếu nối mã bản tới trận thì dừng ở niên biểu. |
| G02 | R3:14,17/C:27: hướng và bom không phải lần bấm; thiếu nghỉ–nhấn–nhả đồng bộ thì không đo. |
| G03 | JP:O04/A:24/R4:29: tâm khớp không định chủ/ngòi; thiếu ô trống và input liền tới giao điểm thì chỉ giữ vị trí. |
| G04 | JS:O3/R3:41: HUD 0:17 không phải giây phát; thiếu dấu động duy nhất giữa mẫu 14:50–15:00 thì không gán mốc. |
| G05 | JP:O01–03/R4:15–20: nón trở lại, bóng khác không đổi nút; thiếu cùng người, can thiệp và đối chứng thì không kết luận cứu. |
| G06 | JP:O07/B:16/R4:44: 53:40 là tìm trận 00:00; không ghép Win 19:40, cần đoạn liền qua kết thúc. |
| G07 | JP:O05–06/B:25/R4:39–44: dải dài thêm, hai lượt một kênh; thiếu lệnh cùng đường trước/sau thì không suy chặn. |
| G08 | P:98–102: ý kiến khó theo dõi và dễ nhập cuộc khác tiêu chí, không phải phép đo; cần bối cảnh máy/mạng và đồng hồ chung để đo. |
| G09 | JS:O7↔O8/F:29/R2:77: hai ô lộ hình so với bốn bụi mất tính cả hai đầu dọc. Cần đếm mù đủ trục F07/08/15–19, không tính vòng lặp. |
| G10 | JS:O10↔O11/F:36/R2:99/R3:25: chỉ chắc dấu so với −8 cũ; −6 ở ảnh lớn cùng bảng ngoài A1. JP:O08 chỉ phụ kiện. Thiếu nét số hoặc số dư trước/sau thì dừng riêng từng kết luận. |

Hai cặp conflict đối xứng cùng gốc, giữ unresolved đúng phạm vi, không phải lỗi QA. Build, ngày quay, quyền dùng lại và hành vi lịch sử chưa đủ chứng cứ vẫn UNKNOWN.

## Bàn giao

Orchestrator đối chiếu review độc lập cùng S, chốt K03, tick, seq khuyết, tái cấp ghế/mã và lệnh đang bay trước triển khai. Nếu phát hiện lỗi mới, giao 001c cho worker7 (flows) hoặc worker8 (gaps) kèm ID và cách tái hiện rồi review + QA phiên mới. Muse khi được phép: dùng `gaps.md:49–62` G01–06 trước, sau đó G07/09/10 và G08; bổ sung `flows.md:213–214` về mất kết nối, hết giờ và tìm lại. Thiếu quyền, chỉ có bản lặp hoặc thiếu dấu phân định thì dừng và ghi UNKNOWN. Không phát hành hay cập nhật GAOS.
