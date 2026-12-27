CLEAN 2d059c2f9eeb6e01119ca3b0b05efdfbcc8e602701ea2dd7d425996ad9d5ef5f

worker11 · r1 · 2026-12-26 · QA độc lập 001b · gaos-evidence READ/PROPOSE offline

Hai tài liệu READY / PROPOSE; không có SQB. Chỉ kiểm đặc tả, không nghiệm thu code, lịch sử trò chơi, quyền tái sử dụng hay phê duyệt đề xuất. Chỉ ghi `boomba/gates/001b/r1/spec-qa.md`.

## Đóng băng và tái hiện từ gốc repo

S trước = S sau = `2d059c2f9eeb6e01119ca3b0b05efdfbcc8e602701ea2dd7d425996ad9d5ef5f`. SHA-256 nguyên byte:

```text
1243da45e43242180bf8d09f6fe535e5f29e841644d483726a608588e21e1e71  boomba/spec-001b/flows.md
291674def1fa2ec0ff67a9a1ba8ac34e4134d743b504df99a0e788253567ad97  boomba/spec-001b/gaps.md
```

```sh
find boomba/spec-001b -printf '%y %p\n'
find boomba/spec-001b -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum
sha256sum boomba/spec-001b/{flows,gaps}.md
git diff --check -- boomba/spec-001b
```

Kỳ vọng đúng hai tệp thường, không liên kết, không tệp lạ, không đổi byte. Thực tế đúng; diff exit 0. `python3 -B -` stdin kiểm trực tiếp cả untracked bằng `iterdir/is_file/is_symlink`, `read_bytes`, UTF-8, từng dòng bằng `rstrip()`, không CR, đúng một LF cuối: 2/2 đạt. Lặp S và hai hash sau QA.

## Luồng — worker7

`flows.md:61–74,82–155,161–170` · Kỳ vọng ID duy nhất, không đích treo, menu đi và về được, mọi cạnh có ca và đường xử lý lỗi. Thực tế 153 ID định nghĩa S/T/A/B/O/K/I/D riêng biệt; 12/12 đi, 12/12 về; T01–57 ↔ A01–57 đủ điều kiện, phản hồi, focus/khôi phục; B01–08 đủ trường. Tổng 65 ca **trên giấy**. Tái hiện lõi phép kiểm bằng stdin:

```sh
python3 -B - <<'PY'
import re
from pathlib import Path
f=Path('boomba/spec-001b/flows.md').read_text()
def rows(k):
    return [[c.strip() for c in l[1:-1].split('|')] for l in f.splitlines() if re.match(r'^\| '+k+r'\d',l)]
s,t,b=map(rows,'STB')
ids=[r[0] for r in s+t+b+rows('[OK]')]+[r[-1] for r in t]+re.findall(r'\*\*([ID]\d\d)\b',f)
assert len(ids)==len(set(ids))==153 and (len(s),len(t),len(b))==(12,57,8)
assert all(len(r)==4 and all(r) for r in b)
v={r[0] for r in s}; e=[]
for r in t:
    assert len(r)==8 and all(r) and r[1] in v and r[4] in v and r[-1]=='A'+r[0][1:]
    e.append((r[1],r[4]))
for edges in (e,[(y,x) for x,y in e]):
    z={'S00'}
    for _ in v: z|={y for x,y in edges if x in z}
    assert z==v
for k,_,st,ph,_ in s:
    assert (st,ph)=={'S01':('—','core / play'),'S02':('—','core / over'),'S06':('waiting','null / —'),'S07':('play','core / play'),'S08':('over','core / over'),'S10':('closed','null / —')}.get(k,('—','—'))
PY
```

- `flows.md:K01–03,D01–04` vs `boomba/app/CONTRACT.md:7–9,13,15,19–26,30,41`: đúng năm POST, hai ghế, seq từ 1, input trận chỉ S01/S07; waiting/closed không làm phase, ACK không thay snapshot. `gates/r1/cycle-002-proposal.md:35,64–68` (dưới boomba): winner=null khi over chỉ là đề xuất, không phải bảo đảm của contract; chưa có phép đo trễ.
- Đối chiếu đích lỗi: T08/09/19/21/53 → S00, T10 → S02, T14/20 → S03, T27/32/42/43 → S11, T57 → S08. T11/40 không đoán hòa; T22/54 bỏ chờ không xác nhận phía phòng. B02/03/07 giữ mốc seq, bỏ phản hồi cũ, không hạ play thành waiting; S11 có T45 kiểm lại hoặc T51 → T52/53/54 về menu. Không thấy đường cụt trong bảng.

## Truy vết chung và khoảng trống — worker8

- Sổ nguồn bất biến theo `flows.md:178–201` và `gaps.md:70–93` (kế thừa nguyên đường dẫn, ID, SHA-256 tại hai hash trên). `python3 -B -` tách hàng có 64 hex giữa backtick, thay tiền tố `N/` bằng `research_notes/Đối chiếu Boom Bá 2018/`, gọi `sha256sum` từng đường dẫn: 24/24 + 24/24 khớp, hợp 31 đường dẫn, 27 hash. `cmp` exit 0 cho R2/RB, R3/RC, R4/RD giữa `docs/research/` và `reports/`, cả F/NF giữa docs và phụ lục `research_notes/`. Không cộng bản sao. Hai `boomba/gates/r2/evidence-*.md:1` cùng PASS `4fc40dedd0d32b465dcc6dd3bc3b06c71ff7db92c557eee620c46835b82a9c6e`; P/S/JP/JS khớp X:85–88. Không tái nghiệm thu evidence.
- Tách `Mã:dòng` theo từng sổ, mở rộng dấu phẩy và khoảng `–`, kiểm 1..số dòng: 60/60 cụm flows, 109/109 gaps. Đối chiếu `flows.md:O01–10` với EP/ES, N1–3, R2–4, RP và `gaps.md:G01–10` với bảng dòng 36–45, X:H0–6. JP/JS = `boomba/evidence-{play,systems}/rows.json`. Cắt đoạn inclusive, bỏ dấu phẩy cuối, chỉ bọc `{}` nếu thiếu, `json.loads` so object theo ID: 13/13 khớp. Lần đầu bọc cả đoạn JS đã có ngoặc gây lỗi parser QA; sửa cách đọc trong bộ nhớ, không sửa nguồn.
- Với 19 ID, tách locator trước `;`, mở rộng L và khoảng dòng trên R4 (JP), R2 (JS), tìm URL trong hợp dòng: 8/8 + 14/14 lượt. JP 8/8 `t=` bằng 60×phút + giây đầu mẫu. JP 4 nhóm, JS 6, gộp hai alias NhoxBoomer và TaiPhan/IQczrfzP6Rk còn **8 nhóm** đúng `gaps.md:98`, không phải 8 xác nhận độc lập. Không cộng cảnh lặp, ảnh lớn/nhỏ hay hai lần kiểm.
- `gaps.md:G01–03,G08,G10`: sáu quy đổi UTC khớp `datetime` theo offset, giữ độ chính xác nguồn. Hai lần lưu khác đích Android không xác định ngày chuyển; nhãn 1.4.9 không định build. Ngày bài GIF không phải ngày tệp; ngày quay UNKNOWN. G04/R3:41 HUD 0:17 không phải giây phát; G06/R4:44 mẫu 53:40 là tìm trận 00:00, không chứng minh qua 0. G05/G07 không suy cứu hoặc chặn từ mẫu rời. G08 hai lời kể, không phải hai phép đo.
- `gaps.md:G09/G10`, `flows.md:28,O10`, JS:81–106,120–145: xung đột đối xứng, cùng gốc, chưa giải quyết. R2:77 bốn bụi mất/hai ô lộ hình so với O8 đếm hai; O10 chỉ chắc dấu, O11 đọc −8, R3:25 nghiêng −6 ngoài A1, không có số dư trước/sau. JP O08 là phụ kiện, không xác nhận cúp. 19/19 rights UNKNOWN tách khỏi confidence; TN/DL có hạn chế sao chép, quyền đọc nội bộ không cấp quyền media.
- `gaps.md:15–24,36–45,49–62`: 10 ID duy nhất mỗi bảng, khớp cả ba; 10/10 có câu hỏi, đối chứng, thiếu gì và điều kiện dừng, 20 truy vấn Internet/YouTube chưa chạy. Thiếu quyền, cảnh liền hoặc dấu phân định thì giữ UNKNOWN kèm lý do.

## Rủi ro và chuyển tiếp

Orchestrator đối chiếu review độc lập cùng S; quyết định K03, tick, seq khuyết, tái cấp ghế và lệnh đang bay trước triển khai. Chưa xác minh runtime, media, build hay quyền phát hành. Muse nếu được giao: dùng truy vấn G01–06 trước (bản chạy, thao tác đồng bộ, kết thúc không cắt), rồi G07/G09/G10 và G08; bổ sung `flows.md:213–214` về mất kết nối và tìm lại. Không mở web hoặc cập nhật GAOS trong lượt này.
