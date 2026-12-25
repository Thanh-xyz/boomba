# Kế hoạch triển khai để chủ dự án duyệt

**25/12/2026 · Đã duyệt A, B và Git Setup.** [Báo cáo A](offline-validation.md) · [Hướng dẫn offline](../../gaos_offline/README.md) · [Hướng dẫn live](../../gaos_live/README.md). Mã Oxx là các mục lộ trình; PILOT-xx và LIVE-xx là task thực trong fixture. Phase điều phối độc lập với phase nghiên cứu game.

## 1. Quyết định cần đưa ra

| ID đề xuất | Phương án đề nghị | Phương án khác và đánh đổi |
|---|---|---|
| D-01 | Thử bộ quản lý task Python + SQLite một máy, theo lượt tương tác của OpenCode. | JSON dễ xem nhưng khó cập nhật nhiều bản ghi đồng thời; dịch vụ nhiều máy tăng chi phí quá sớm. |
| D-02 | Tối đa 2 phiên worker chạy cùng lúc, danh sách `worker7`–`worker12` dùng `gpt-6.3-astra`, reviewer là phiên riêng khác tác giả. | Tăng slot sau khi đo; không tự chuyển model. Pilot giả lập không gọi model trước khi duyệt thử trực tiếp. |
| D-03 | Thử trên thư mục fixture riêng, chỉ cho Coordinator ghi staging. Không thao tác Git cha. | Tạo repository riêng hoặc chỉ định repo có base sau khi owner chọn. Không phải điều kiện để thử offline. |
| D-04 | Hai mức duyệt: **A** xây và kiểm lõi offline; **B** xác nhận thử qua host thật với hạn mức cụ thể sau khi A đạt. | Duyệt cả hai cùng lúc nhanh hơn nhưng tốn quota trước khi biết rào quyền hoạt động. |
| D-05 | Sau pilot, chỉ đề xuất áp dụng cho tổng hợp tư liệu lịch sử `READ/PROPOSE`. | Mở rộng sang thiết kế, code, asset hoặc release là quyết định mới, không tự nối giai đoạn. |

**Quyết định A: đã duyệt.** Đầu ra A: state manager và adapter giả, mẫu giao tiếp, bộ test và báo cáo kết quả offline trong vùng thử riêng. Không có quyền gọi worker trả phí, cài dịch vụ, sửa repository NLP, tạo worktree, commit/merge hay triển khai game.

Tài liệu đầu vào: [audit có dẫn chứng](nlp-project-analysis.md) · [kiến trúc, trạng thái, giao thức](architecture-proposal.md) · [danh mục vai trò, skill và tool](capability-registry.md).

## 2. Backlog có phụ thuộc

`A`, `B`, `GIT`, `R` là **quyết định bên ngoài**; không giả vờ đây là task đã DONE. A/B như trên; GIT = owner xác nhận root riêng và base hợp lệ; R = owner chấp thuận áp dụng giới hạn cho nghiên cứu. Quyền phải gắn đúng revision. `Oxx` là đầu ra đã được nghiệm thu của task trước. Hạn chưa được giao để `null`; coordinator báo việc không thể đạt hạn ngay khi có dữ liệu, không tự đặt deadline.

| Phase / ID | Owner · công việc và phạm vi | Cần trước | Đầu ra và bằng chứng nghiệm thu |
|---|---|---|---|
| 1 · O01 | Chief · khảo sát NLP đọc tại chỗ | — | [Audit](nlp-project-analysis.md) phân biệt CODE/RUN/DOC/GAP, ghi số liệu và nghịch lý AP187. Đã lập tài liệu. |
| 2 · O02 | Chief · đề xuất kiến trúc và ranh giới | O01 | Ba tài liệu đề xuất, sơ đồ, quyền, roadmap và các quyết định D-01…05. Đã duyệt phạm vi A. |
| 3 · O03 | Coordinator · chốt sandbox, quyền, hợp đồng v1 | O02, A | Thư mục thử độc lập; fixtures hợp lệ/không hợp lệ cho task, message, handoff, review, decision. Không đọc/ghi ngoài phạm vi duyệt. |
| 3 · O04 | Tools Developer · kho trạng thái và bảng đọc | O03 | Giao dịch duy nhất, revision, event/outbox, snapshot. Thử ngắt trước/sau commit, khởi động lại và đối chiếu ID không mất hay nhân đôi. |
| 3 · O05 | Planner · intake và bộ chọn việc thuần | O03 | Tách yêu cầu mẫu thành DAG; kiểm cycle, deps thiếu, trùng ID, thiếu AC, nhiều writer, scope lồng nhau, xung đột contract. Ca âm đều bị bác trước giao. |
| 3 · O06 | Coordinator · dispatch, lease, quyền, adapter giả | O04, O05 | Hai task độc lập có thể chạy; task phụ thuộc chờ, lease trễ không ghi đè, STOP không cấp mới. AP187 bị bác trước gọi adapter. |
| 3 · O07 | QA · kiểm giao tiếp, bàn giao, gate | O06 | Thư đến đúng người, ACK không lặp; lỗi digest, reviewer trùng, WARN chưa giải quyết và thiếu test đều không tới DONE. |
| 4 · O08 | Chief + QA · thử quy trình kỹ năng cốt lõi trên fixture | O07 | Sáu quy trình trong registry được thử bằng dữ liệu mẫu, từng quy trình có ca đạt và bác; bỏ bước trùng chức năng. Chưa nạp profile vào host. |
| 5 · O09 | Tools Developer · local runner và báo cáo | O07 | Lệnh kiểm cố định có timeout, manifest cả file mới, log tối thiểu, báo lỗi có thể truy lại, usage thiếu để null. Không cài thêm gói. |
| 6 · O10 | QA độc lập · diễn tập offline, lập báo cáo A | O08, O09 | Chạy kịch bản mục 3 bằng adapter giả; lưu trace, kiểm replay và các chỉ số. Phân biệt giả lập với live. Dừng chờ B. |
| 4–5 · O11 | Chief + Tools Developer · host adapter và profile tối thiểu | O10, B | Host tìm đúng ID, profile và quyền. Kiểm catalog, model thực, quyền read-only; thử một lượt nhỏ trước khi giao song song. Chặn khi không có khả năng cưỡng chế. |
| 6 · O12 | Reviewer + Integration · pilot trực tiếp | O11 | Lặp kịch bản với phiên thật, không giả ACK. Reviewer độc lập, tái kiểm sau sửa, báo chi phí và độ trễ. Không lấy log giả làm bằng chứng chạy thật. |
| 5 · O13 | Integration · nhánh Git tùy chọn | O10, GIT | Trên repo thử đã duyệt, xác nhận root, base, manifest và hai nhánh không ghi chồng. Thử lỗi tích hợp; không tự merge hay dọn dữ liệu. Không chặn O12. |
| 7 · O14 | Research Lead · áp dụng giới hạn | O12, R | Nhập chỉ mục ghi chú hiện có chỉ đọc, kiểm chéo nguồn và mâu thuẫn, bàn giao báo cáo nghiên cứu có review. Không mở phase game mới. |

Đường găng A: `O03 → {O04 ∥ O05} → O06 → O07 → {O08 ∥ O09} → O10`. Chỉ chạy song song nếu manifest tài nguyên không chồng; O04 sở hữu persistence, O05 sở hữu logic lập lịch, O08 sở hữu fixture kỹ năng, O09 sở hữu runner. O11–12 và O13 độc lập sau O10 nếu quyền cho phép. Mốc O10 là lúc **quyết định có tiếp tục** dựa trên dữ liệu. Không dự báo chi phí hoặc thời gian thực hiện trước khi có benchmark.

## 3. Dự án thử: hai thẻ tư liệu, một bản đối chiếu

**Yêu cầu giả lập:** “Tổng hợp hai thẻ ghi ngày khác nhau; nói rõ điều nào chứng minh được.” Thẻ A có ngày đăng và nguồn `S1`; thẻ B đăng lại cùng nguồn, không có ngày chụp. Dùng văn bản tự tạo, không cần game, mạng, tài khoản hay tệp bên ngoài. Đáp án chấp nhận: một nguồn độc lập, hai nơi dẫn, ngày chụp `UNKNOWN`.

| Bước | Hoạt động | Bằng chứng cần lưu |
|---|---|---|
| 1. Scout | Chief tiếp nhận `PILOT-01`, đọc trạng thái, xác nhận phạm vi và AC. | Request và các AC có ID, manifest hai thẻ. |
| 2. Plan | Tạo `PILOT-02` đọc A, `PILOT-03` đọc B cùng phụ thuộc 01; `PILOT-04` tổng hợp phụ thuộc cả 02 và 03. | DAG không có cycle, owner, quyền, phiên bản và điều kiện DONE. |
| 3. Dispatch | Hai worker nhận việc và ACK bằng hai attempt; `04` chưa READY. | Giao việc, ACK và khoảng hoạt động, không vượt hai slot. |
| 4. Trao đổi | Worker A gửi `FINDING` về nguồn `S1` cho B qua Coordinator; B xác nhận là bản dẫn lại, hỏi về trường ngày nếu cần. | Message có `from/to`, liên kết trả lời, phản hồi của B dùng đúng phát hiện; không suy ra B đã đọc chỉ vì thư được gửi. |
| 5. Handoff | Mỗi worker gửi kết quả, checks, rủi ro và handoff. Phiên nhận mới truy lại nguồn chỉ bằng handoff. | Manifest, digest, ACK đúng bên nhận, các checks 02/03 đã được reviewer và QA xác nhận trước khi mở 04. |
| 6. Review | Cố ý đưa một bản tổng hợp đầu tiên nhầm ngày đăng thành ngày chụp. Reviewer bác AC ngày, tác giả sửa, QA đối chiếu hai nguồn. | Verdict theo digest cũ/mới, feedback, attempt sửa, test tái kiểm, không dùng PASS cũ. |
| 7. Integrate | Integration ghép vào staging, kiểm tham chiếu, bản trùng và `UNKNOWN`. | Biên nhận có digest cuối, bằng chứng kiểm bản ghép và nơi chủ dự án có thể đọc. |
| 8. Report | Chief báo số task, thời gian, chi phí biết được, blocker, quyết định cần duyệt. | Báo cáo trùng khớp board và event log cả khi khởi động lại. Không coi việc nhận tin là nghiệm thu. |

**Các phép thử tách biệt:**

- Gửi lại cùng message hai lần, đổi nội dung dưới cùng ID, thêm ID task trùng kiểu AP9112, sửa deps kiểu AP9224 và tạo vòng. Không sinh hai hiệu ứng, không lập lịch đồ thị lỗi.
- Giao đích ngoài quyền như AP187; thử reviewer ghi vào fixture vô hại, hai writer dùng chung file và hai nhánh khác file sửa cùng hợp đồng. Không ghi trái quyền; báo owner cần giải quyết.
- Làm gián đoạn lúc ACK và khi ghi kết quả; mô phỏng 503, model không tồn tại, quota, mất phiên, lease hết hạn và kết quả cũ về muộn. Số lượt hữu hạn, không đổi model ngầm, không xóa đầu ra hợp lệ.
- Thử `TASK_COMPLETED` thiếu evidence, reviewer chính là tác giả, digest đổi sau review, kiểm bản ghép thất bại, STOP và hủy deps. Không trường hợp nào được tự ghi DONE. Chạy lại sau sửa phải giữ lịch sử và không lặp hiệu ứng.

## 4. Đo lường và quyết định qua cổng

Chốt cohort bằng `(run_id, tập task được nhận tại thời điểm bắt đầu)`, đếm task ID phân biệt. Ghi mẫu số, số đang chờ, blocked, cancelled, failed riêng; ghi tác vụ bổ sung ở cohort khác. Mẫu số bằng 0 hoặc dữ liệu không có → `N/A`/`null`. Tách offline, live, đường thành công và ca chủ động tạo lỗi.

| Chỉ số | Cách tính |
|---|---|
| Task completion rate | ID đạt DONE đúng toàn bộ gate / số ID đã nhận trong cohort. |
| Review rejection rate | Lượt review trả REJECT / tổng lượt review có verdict. Báo riêng số WARN và nguyên nhân. |
| Rework rate | Task có ít nhất một lần NEEDS_REVISION / task đã nộp đầu ra. Retry provider không phải sửa nghiệp vụ. |
| Context consumption | Tổng và phân bố input, output, cache theo attempt khi có usage, kèm tỷ lệ có telemetry. Ghi riêng byte brief, không coi là token. |
| Time to completion | Từ lúc nhận request đến biên nhận cuối, tách chờ người/đợi slot/thực thi; báo số mẫu và thời gian từng ca khi mẫu nhỏ. |
| Integration failure rate | Số lần kiểm bản ghép thất bại / tổng số lần thử ghép. Đếm cả lần lỗi trước khi sửa. |

**Điều kiện đạt đề nghị:** cả 4 task của kịch bản có đủ bằng chứng và kết quả đúng sau sửa; reviewer bắt đúng lỗi cố ý; 100% ca bắt buộc ngăn sai quyền, duplicate, phụ thuộc lỗi, kết quả cũ và DONE thiếu kiểm; không mất hoặc nhân đôi hiệu ứng sau khôi phục; trace chỉ ra ai nhận gì, khi nào, vì sao đổi trạng thái. Nếu không đạt thì ghi ca lỗi, khóa việc mở rộng, sửa và chạy lại ca liên quan. Không đặt mục tiêu tỷ lệ lỗi bằng 0 cho thử nghiệm chủ động tạo lỗi. Đạt A không thay thế kiểm thực tế B.

**Quyết định tiếp sau O10:** chủ dự án xác nhận “phê duyệt B + git setup”. O11–O12 giới hạn trong hai thẻ tự tạo. O13 gồm root riêng, remote, một commit nền local và thử worktree. Chưa duyệt push hoặc R.

**Bàn giao sau O13:** [Báo cáo B và Git Setup](live-validation.md). Run `live-d51e3638701a` đạt 4/4 với phục hồi thủ công, seq 179. Giữ nguyên 29 thư chưa có xác nhận. O14 chờ R.

### Kiểm tra Git chỉ đọc sau O10 — 25/12/2026

Chủ dự án cung cấp `https://github.com/Thanh-xyz/boomba.git`. [GitHub API](https://api.github.com/repos/Thanh-xyz/boomba) trả về `Thanh-xyz/boomba`, public, `default_branch=main`, `size=0`. `git ls-remote --exit-code` trả 2, không có ref nào được công bố. `main` là tên mặc định dự kiến, **chưa có commit nền**. Tại máy này, Git root vẫn là `/home/thanh/Documents/1.Projects`, nhánh `master` chưa có commit và không có remote. Không gắn `origin` vào root cha.

### O13 — Đã kiểm Git Setup cục bộ

Kiểm lại remote trước khi khởi tạo: chưa có ref. Root mới `/home/thanh/Documents/1.Projects/boombaonline`, nhánh `main`, `origin` trỏ URL trên. Base `92be3e105337f99c0cc6d5c9a01462dbc786ec0a` gồm 19 file: `.gitignore`, `gaos_offline/` và `docs/orchestration/`. Runtime, cache, `reports/`, `research_notes/` và `.worktrees/` được bỏ qua. Các thay đổi B sau base ở working tree chính.

Hai nhánh `worktree/gaos-analysis` và `worktree/gaos-qa` tại `.worktrees/analysis` và `.worktrees/qa` cùng base. Manifest 19 file khớp (SHA-256 của JSON canonical ánh xạ path → SHA-256 nội dung: `1855ba6d2681733f519f51734b09446b06163a51e4da9076590b9aed435a4c80`). Tạo file tạm trong analysis không xuất hiện ở main hay qa. Hai bản sao fixture sửa cùng trường ngày theo hai cách: `git merge-file -p` phát hiện một xung đột (exit 1); đối chứng chỉ sửa một bên trả đúng nội dung (exit 0). Cả hai worktree sạch sau thử. Không merge nhánh, không push, không xóa worktree.
