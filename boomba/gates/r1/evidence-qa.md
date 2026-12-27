CLEAN 4fc40dedd0d32b465dcc6dd3bc3b06c71ff7db92c557eee620c46835b82a9c6e

Worker11 · 2026-12-26 · QA độc lập offline, READ/PROPOSE. Hai HANDOFF.md:1 đều READY. H trước = H sau = dòng đầu. Không có EQ cần trả worker7/8. Chỉ ghi `boomba/gates/r1/evidence-qa.md`; không duyệt tri thức hay cấp quyền sử dụng.

## Tái hiện từ gốc repo (Bash)

```bash
find boomba/evidence-play boomba/evidence-systems -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum
python3 -B -m gaos_skills list
python3 -B -m gaos_skills evidence-validation docs/research/gameplay-events-r4.md --params - < boomba/evidence-play/rows.json
python3 -B -m gaos_skills evidence-validation docs/research/visual-evidence-r2.md --params - < boomba/evidence-systems/rows.json
cmp docs/research/visual-evidence-r2.md 'reports/Boom Bá qua khung hình.md'
git diff --check -- boomba/evidence-{play,systems}
git ls-files -o --exclude-standard -- boomba/evidence-{play,systems}
# Lặp lại lệnh H đầu khối sau kiểm tra.
```

Các lệnh trên exit 0. `list` có gaos-evidence và evidence-check. `cmp` trùng byte. Git diff không bao phủ 6 file untracked; kiểm riêng `python3 -B` trên bytes cả 6: không CR, không khoảng trắng cuối dòng, kết thúc đúng một LF. `namei -l`, `find -type l` và `Path.is_symlink()` kiểm đường dẫn và thành phần cha: không symlink đầu vào. `sha256sum` nguyên byte: khớp 8/8 mục mỗi bảng nguồn ở proposal.md và 4/4 proposal.md, rows.json ở HANDOFF.md. Hash HANDOFF play `11f2a96d32e522f1ce3825fd69104e64d41ec4f26888ea8a28862548789b0844`, systems `fd8fc36972b385ba6b48b1e08d552668ff6ea25200af4104d1e5211d86f358c0`. Skill `.agents/skills/research/gaos-evidence/SKILL.md` khớp CLI `952ce42b228f62098c138eb88e305487e80e923395a4202598e6a3cecb6b7dbc`.

| File:ID | CLI PROPOSE, một brief.inputs.A1 mỗi tập, groups_with_origin=1 | result.proposal_digest khớp HANDOFF |
|---|---|---|
| boomba/evidence-play/rows.json:O01–O08 | 8 records; unresolved=[] | `243cfd1f38a37a1250142d537952125035e85dc97481b0ddf59b8bc229ba94dc` |
| boomba/evidence-systems/rows.json:O1–O11 | 11 records; unresolved=[O7,O8,O10,O11] | `fe5d5ef965e3dc67eb19225f89252710c9ad34c22b0a7eb92460d71c7b3b37fc` |

Đối chiếu Python theo ID thay vì so nguyên JSON: phép so nguyên ban đầu không khớp vì CLI thêm `publication`, `sha256`; không đổi trường gốc. ID duy nhất trong từng tập; tách dải dòng locator trước `;`, kiểm mọi URL trong hợp các dòng A1 tương ứng, ngày ISO khác null theo văn bản, liên kết conflicts hai chiều, rights=UNKNOWN: đạt 19/19. Không dùng digest ngoài thay proposal_digest.

## Đối chiếu nguồn và giới hạn

- `boomba/evidence-play/proposal.md:C01–C15` dùng O01–O49. A1 `docs/research/gameplay-events-r4.md:11–20,24,29,33,39–46,73` khớp tám ngày đăng và tám mốc `t=60×phút+giây`; O01–03 cùng clip, O05–06 cùng kênh/sân, O07–08 cùng kênh, tổng bốn nhãn kênh. O07 HUD 0:05 khác 00:00 tìm trận. `docs/research/youtube-gameplay-r3.md:21,23,25` hỗ trợ C05 hai bố cục khác cảnh, không hai chứng thực mỗi thể thức. C12/O39–40: R3 và R4:55 đọc −6 từ bản lớn, không phải nguồn mới so với hq2.
- `boomba/evidence-systems/proposal.md:C1–C11,D1–D14,W1–W20`. A1 `docs/research/visual-evidence-r2.md:15–17,53,63,67–77,88–89,95–96,99,103,105,110`; A1b `reports/Boom Bá qua khung hình.md` không thêm nhân chứng. Sáu nhãn origin; O2–4 cùng Nhox Boomer; O5–6 chung bộ ảnh. Chín ngày null; O7–8 ngày bài 02/06/2017, cùng GIF: bốn bụi mất, hai ô lộ đồ; vòng GIF không là lượt mới. O10–11 cùng hq2: R2 chắc dấu trừ, chưa chắc chữ số; `docs/research/feature-evidence-matrix.md:36` ghi −8. Giữ cả hai cặp mở, không lấy C12 play sửa A1 systems.
- `docs/research/historical-sources.md:13–24`, `reports/Đối chiếu Boom Bá 2018.md:9–15`, `research_notes/Đối chiếu Boom Bá 2018/R01-history.md:15,20,34` và `R02-systems.md:11–17`: tách sự kiện Closed Beta 06/06/2017, nhãn NPH, đích Android lưu tháng 6/7/2018 và trải nghiệm kể lại. Hai giờ báo GMT+7 quy về 11:00Z và 00:43Z đúng ngày; mã lưu UTC không định ngày đổi bản. Không cộng bài chung tác giả/video, tin GameK/Helino, trailer lặp hoặc hồ sơ dẫn lại. Không cộng chéo hai tập.
- Theo `AGENTS.md`, `gaos_skills/README.md` và `docs/orchestration/capability-registry.md:evidence-validation`, QA chỉ tái lập hồ sơ local. Không xác minh lại web, oEmbed, media hay tính độc lập ngoài hồ sơ. Không suy quyền từ độ tin cậy; giữ hạn chế sao chép Thanh Niên/Download.com.vn. Mẫu thưa không chứng minh thao tác, luật cứu/hết giờ, build, giao dịch hoặc nhận thưởng.

## Bước tiếp

Orchestrator đối chiếu review độc lập trước quyết định. Muse tra Internet `"boomba.vn" "không đồ" 2018 myG`, `"SohaPlay" "Boom Bá Online" 2018 thể lệ đổi quà`; YouTube `"Boom Bá Online" 2018 "cứu" "hết giờ"`, `"Boom Bá Online" 2018 "boss" -trailer`. Ưu tiên lời người chơi cùng kỳ, cảnh liền mạch, `50gZm2Jke68` 02:00–03:00 và 22:00–23:00, `IQczrfzP6Rk` 00:50–01:20 (phụ kiện; mốc bảng thua chưa biết). Chỉ tư liệu được phép; ghi riêng nguồn, phiên bản, mốc phát, HUD, quyền và đối chiếu trước/sau.
