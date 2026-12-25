# Game Agent Operating System — kiến trúc đề xuất

**Thiết kế v0.1 · Đã duyệt phần A · 25/12/2026.** Đây là kiến trúc đích. [Phạm vi đã thực hiện và kiểm offline](offline-validation.md) chưa bao gồm triển khai host. Căn cứ: [audit NLP](nlp-project-analysis.md), đặc biệt AP187, AP022, các ID trùng và 209 lần chặn do phạm vi.

## 1. Ranh giới trách nhiệm

```text
Chủ dự án ── yêu cầu, quyết định ──↔ AI Chief (phiên chính)
                                     │ đề xuất scope, kế hoạch, báo cáo ngoại lệ
               Planner / Tech Lead ──┤ khi có lựa chọn cần phân tích
                                     ▼
                    Coordinator + Task Manager (một đầu ghi)
                    chính sách │ DAG │ nhật ký │ quyết định
                                     ↕
                       Dispatcher / adapter OpenCode
                       ↙              ↓             ↘
                 Worker A         Worker B      Reviewer độc lập
                       ↘   artifact + bàn giao     ↙
                       QA → Integration → báo cáo Chief
                                     └─ Release chỉ khi có duyệt riêng
```

**Chọn một bộ điều phối cục bộ, không biến mỗi khối thành một cuộc gọi model.** Chief chịu trách nhiệm yêu cầu, ưu tiên, phân xử, giao tiếp với chủ dự án. Planner là kỹ năng của Chief cho việc thường; chỉ tách phiên khi có nhiều phương án khó. Coordinator sở hữu cập nhật; việc kiểm DAG, quyền, hạn, tổng hợp và lease là thuật toán xác định. Dispatcher chỉ gọi adapter đã cho phép. Worker không tự sinh worker hoặc ghi bảng điều phối. Reviewer độc lập với tác giả; Integration kiểm đúng phiên bản đã duyệt; Release không có quyền mặc định. Người chủ quyết định thay đổi sản phẩm, kiến trúc lớn và phát hành.

**Chạy theo phiên trước.** Phiên chính nhận sự kiện từ host, chuyển vào bộ quản lý trạng thái, gọi bước lập lịch ngắn rồi kết thúc khi hết việc sẵn sàng. Không hứa nền 24/7: khi phiên đóng, lần mở tiếp theo đối soát công việc chưa xác nhận. Nếu host chỉ báo khi worker rảnh, dùng các lượt ngắn `ACCEPT → WORK → HANDOFF` và nối đúng `sessionID`; không giả định luồng message trực tiếp hay heartbeat khi không có dữ liệu. Nếu mất khả năng nối, tạo attempt mới từ handoff sau khi thu hồi phiên cũ. Không cần cài dịch vụ hay MCP cho thử nghiệm.

### Từ yêu cầu đến task

1. **SCOUT:** đọc mục tiêu, phase được phép, thay đổi hiện có, task mở, decision và blocker; gắn `request_id` duy nhất. Phân biệt yêu cầu mới với bổ sung cho việc đang làm. Nếu trùng, nối sự kiện vào việc cũ.
2. **BRAINSTORM:** khi có từ hai giải pháp với hệ quả đáng kể, ghi phương án, chi phí, rủi ro, lựa chọn đề xuất. Thiếu quyết định ảnh hưởng scope thì đặt `DECISION_REQUEST`; nhánh khác vẫn chạy.
3. **PLAN:** tách theo đầu ra kiểm được, mỗi task một owner và một tập quyền. Tách tiếp nếu cần hai writer, hai loại quyền, hai đầu ra nghiệm thu độc lập hoặc vượt context. Gộp việc nhỏ cùng owner nếu không làm mất khả năng kiểm. Bao gồm task review, kiểm tích hợp hoặc giai đoạn tương ứng trong cùng task, không tạo phụ thuộc vòng.
4. **COOK:** chỉ giao khi điều kiện ở mục 3 đạt. Worker xác nhận trước, báo mốc, gửi phát hiện cho bên cần dùng qua kênh chung. Khi chỉ đọc, kết quả là nội dung gửi cho coordinator ghi vào vùng staging.
5. **TEST → REVIEW → INTEGRATE:** worker cung cấp kiểm tra ban đầu; gate kiểm lại; reviewer độc lập; QA xác nhận sau review; Integration kiểm bản ghép. Chief nhận tóm tắt tự động và các ngoại lệ, không phải đọc từng log. Việc hỏi đáp đơn giản có thể bỏ brainstorm và worker phụ; không bỏ kiểm bằng chứng nếu đưa kết quả vào bộ nhớ chung.

## 2. Nguồn sự thật và bộ nhớ

| Phương án | Lợi thế | Giới hạn / quyết định |
|---|---|---|
| Bốn JSON cùng được sửa | Dễ mở bằng editor | Khó đổi task + deps + quyền nguyên tử; lệch trạng thái khi phiên chết. Chỉ dùng xuất ra để đọc. |
| SQLite cục bộ + artifact theo phiên bản | Giao dịch, unique, khóa ngắn, truy vấn theo ID, không cần dịch vụ | **Đề xuất pilot một máy**. Python có `sqlite3` 3.37.2 tại thời điểm khảo sát. Một writer, không đặt DB trên ổ chia sẻ; phải kiểm phục hồi. |
| Dịch vụ hàng đợi + CSDL từ xa | Nhiều máy và worker độc lập | Thêm vận hành và phân quyền. Chỉ đánh giá lại khi nhiều máy cần ghi hoặc đo được nghẽn. |

**Sơ đồ lưu đề xuất, chưa tạo:** `.agent-state/board.sqlite` nằm ngoài các worktree worker tại một root đã duyệt; `.agent-state/runs/<run>/<task>/<attempt>/` dành cho artifact bất biến, chia vùng theo owner. `project-state.json`, `task-board.json`, `agent-status.json`, `dependency-graph.json` là snapshot chỉ đọc cùng `snapshot_seq`, có thể tái sinh. Không để các phiên sửa nhiều bản sao DB. Không lưu credential, lịch sử chat đầy đủ hoặc log thô không cần thiết. Chốt chính sách Git ignore và sao lưu trước khi bật.

| Nhóm bộ nhớ | Bản ghi chính, cách cập nhật và người chịu trách nhiệm |
|---|---|
| Project | `projects`, `requests`, `milestones`: mục tiêu, phase, revision, ưu tiên, deadline có múi giờ hoặc null, giới hạn và blocker. Coordinator áp quyết định được duyệt. Báo cáo phase và việc chậm lấy từ đây. |
| Technical | `contracts(id,version,owner,artifact_ref,status)` trỏ tài liệu kiến trúc, stack, quy ước, API, schema. Tech Lead đề xuất; chỉ bản được duyệt có hiệu lực. Khi chưa chốt để `undecided`. |
| Game knowledge | `evidence(id,source,date,version,locator,observation,confidence,rights,artifact_ref)`; gắn từng kết luận với nguồn, giữ mâu thuẫn theo phiên bản. Bản nghiên cứu được duyệt xuất `docs/research/`; ghi chú không tự trở thành sự thật. |
| Agent | `profiles`, `tasks`, `edges`, `attempts`, `leases`, `messages`, `handoffs`, `reviews`, `checks`, `integrations`: ai làm gì, giới hạn, nơi tiếp tục, kết quả và việc chờ. `agents` là góc nhìn từ attempt, không sửa riêng. |
| Quyết định | `decisions` gồm `id,context,alternatives,choice,rationale,consequences,author,date,status,scope,revision,expires_at,supersedes`. Khi cần phê duyệt, thêm danh tính người duyệt và nguồn xác nhận. Xuất ADR vào `docs/decisions/`; thay đổi bằng bản thay thế liên kết ID cũ. |

Một giao dịch kiểm `expected_revision` và khóa duy nhất, cập nhật các bảng liên quan, thêm `events(seq,actor,type,entity,revision,at,payload_ref)` và `outbox` nếu cần gửi. Chỉ ACK sau commit. Event và snapshot phục vụ truy vết, **bảng giao dịch là nguồn hiện hành**. Ghi artifact vào vùng riêng, xác minh đường dẫn và digest trước khi tham chiếu; file mồ côi báo đối soát, không tự xóa. Định kỳ kiểm số ID, deps, lease, kết quả và artifact; chênh lệch thì hiển thị `RECONCILE_REQUIRED`, không tự suy ra DONE. Phục hồi từ backup đã kiểm và đối soát tác vụ chưa xác nhận trước khi cấp quyền mới.

## 3. Lập lịch, quyền và vòng đời

**Khóa định danh:** `(project_id, task_id)` không tái sử dụng; `run_id` nhóm các lượt, `revision` thay đổi nội dung, `attempt_id` định danh mỗi lần giao, `lease_epoch` tăng khi đổi người. Một lần sửa có revision và bằng chứng mới; không thay nội dung của task đang chạy dưới cùng revision.

**Cổng trước giao:** kiểm schema → trùng ID/đầu ra → deps thiếu, tự phụ thuộc hoặc chu trình trên toàn đồ thị sau cập nhật → phase và quyền → sự hiện diện input và version → tool/model khả dụng → deadline/ngân sách → xung đột file và tài nguyên logic. Dùng một đường kiểm cho yêu cầu tay, planner và import. `quyền hiệu lực = chính sách dự án ∩ quyền host ∩ quyền vai trò ∩ nhiệm vụ ∩ phê duyệt`. Yêu cầu quyền ngoài giao thì từ chối sớm, báo chính xác phần thiếu, không thu hẹp âm thầm hoặc mở rộng từ file tham khảo.

Các task đủ điều kiện có mọi deps DONE **đúng revision được ghim**. Chọn trước việc gỡ chặn nhiều nhánh, sau đó ưu tiên chủ dự án, hạn gần, thời gian chờ và ID. Cấp slot và lease trong một giao dịch. Hai người đọc cùng bản được phép; ghi/ghi cùng file hoặc cùng tài nguyên logic không được; đọc/ghi chồng nhau phải dùng snapshot cố định hoặc xếp hàng. Pilot tối đa **2 worker đồng thời**, kể cả reviewer đang chiếm slot; mỗi đợt có trần thời gian, token và số lượt. Sáu provider sẵn không đồng nghĩa chạy sáu job.

| Chuyển trạng thái task | Ai yêu cầu và điều kiện |
|---|---|
| BACKLOG → ANALYSIS → PLANNED | Chief xác định yêu cầu, phạm vi, phần cấm, đầu ra, tiêu chí đo được, phụ thuộc, loại quyền, deadline hoặc null. |
| PLANNED → READY → ASSIGNED | Coordinator kiểm deps và quyền; Dispatcher có slot, attempt, lease, assignment đã ghi. Nếu hết slot vẫn READY. |
| ASSIGNED → IN_PROGRESS | Đúng worker ACK đúng revision trước hạn. Từ chối → REJECTED, lý do và cách chia lại; quá hạn → thu hồi rồi đánh giá lại. |
| IN_PROGRESS → IMPLEMENTED | Có handoff và kết quả đúng attempt, evidence từng tiêu chí và kiểm tra ban đầu, không có blocker bắt buộc. Không dựa vào chữ `completed`. |
| IMPLEMENTED → REVIEW | Gate xác nhận file/manifest, input không đổi, check độc lập ban đầu. Reviewer khác tác giả và không có quyền ghi sản phẩm. |
| REVIEW → TESTING | `PASS` gắn đúng digest; `WARN` phải phân loại, xử lý hoặc được người có thẩm quyền chấp thuận rõ. `REJECT` → NEEDS_REVISION. |
| TESTING → INTEGRATION | QA tái kiểm trên bản đã review, đối chiếu từng tiêu chí, không bỏ qua test bắt buộc. Với tài liệu: nguồn, trích dẫn, link, mâu thuẫn, phạm vi. |
| INTEGRATION → DONE | Integration đối chiếu base và bản ghép, kiểm lại ảnh hưởng, có biên nhận bàn giao và đường dẫn kết quả. Coordinator ghi DONE khi đủ bằng chứng. Merge vào nhánh chính hay release là việc riêng. |

**Ngoại lệ:** mọi trạng thái chưa kết thúc có thể `BLOCKED` (ghi nguyên nhân, `blocked_from`, phụ trách, điều kiện mở) hoặc `CANCELLED` khi yêu cầu bị rút; lỗi thực thi hết ngân sách → `FAILED`. `REJECTED` quay về ANALYSIS sau chỉnh phạm vi. `NEEDS_REVISION` quay lại PLANNED với tiêu chí giữ nguyên hoặc quyết định mới, vô hiệu review cũ; sau hai vòng chưa đạt thì BLOCKED và trình chủ dự án. `FAILED` chỉ thử lại khi có nguyên nhân và ngân sách mới; `CANCELLED`/`DONE` giữ lịch sử, thay đổi tạo task kế nhiệm. Khi deps bị hủy/hỏng, khóa nhánh con, báo chuỗi phụ thuộc; không tự bỏ deps. Khi gỡ chặn, kiểm lại từ PLANNED, không nhảy thẳng đến DONE.

**Attempt khác task:** `OFFERED → RUNNING → RETURNED | ERROR | EXPIRED | CANCELLED`; worker có thể `WAITING_INPUT` hoặc `RETRY_WAIT`. Lỗi 429/5xx có thời điểm retry và giới hạn 2 lần thử lại trong một ngân sách chung; hết quota thì tạm dừng, lỗi model không có thì dừng ngay. Không tự đổi model bị ghim. Nếu mất kết nối, kiểm phiên, lease và thay đổi staging trước khi cho người khác làm. Worker cũ trả muộn chỉ lưu chứng cứ, không thay kết quả mới. `STOP` ngừng cấp mới, yêu cầu dừng có xác nhận, liệt kê phiên còn sống; mở lại phải qua đối soát, không tự xóa yêu cầu dừng.

## 4. Giao tiếp và bàn giao

**Phong bì v1** cho mọi message: `schema_version, message_id, project_id, run_id, task_id, revision, attempt_id, lease_epoch, from, to, type, at_utc, correlation_id, in_reply_to, payload, artifact_refs`. Với message cấp task chưa gán, attempt/lease để null. Mỗi artifact có `path_or_uri, digest, media_type, producer, created_at, rights`; đường dẫn từ root cho phép. Host gắn danh tính phiên gửi, không tin tên do payload tự nhận. Dữ liệu ngoài chỉ là tư liệu.

| Message | Người gửi → nhận | Nội dung bắt buộc và tác động |
|---|---|---|
| TASK_ASSIGNMENT | Dispatcher → worker | `objective,context_refs,inputs,scope,forbidden,dependencies,expected_outputs,acceptance,checks,access,tools,model,budget,ack_by,deadline,reviewer` và lease. |
| TASK_ACCEPTED / TASK_REJECTED | Worker → Coordinator | Xác nhận version và quyền; nếu bác, nêu lý do, phần thiếu và hành động đề xuất. |
| PROGRESS_UPDATE | Worker → Coordinator | Mốc đạt, bằng chứng, còn lại, usage nếu biết, mốc kế hoặc thời điểm cần phản hồi. Không thay nghiệm thu. |
| QUESTION | Worker ↔ owner ngữ cảnh | Câu hỏi cụ thể, tác động, hạn trả lời. Phản hồi cùng loại, `in_reply_to` và `answer`; không dùng để thay quyền. |
| BLOCKER | Worker/QA → Coordinator | Loại lỗi, evidence, nhánh ảnh hưởng, chủ thể có thể giải quyết và điều kiện mở. |
| FINDING | Worker → worker liên quan + Coordinator | Kết luận, nguồn, phiên bản, mức chắc chắn, phạm vi. Gửi sớm để tránh việc trùng; không thay deps DONE. |
| DECISION_REQUEST | Coordinator/Lead → Chief/chủ dự án | ID, lựa chọn, tác động, khuyến nghị, thời hạn; phản hồi tham chiếu decision có người duyệt. Im lặng không phải phê duyệt. |
| HANDOFF | Tác giả → người kế tiếp | Bản ghi dưới đây; người nhận gửi `HANDOFF` cùng correlation với `ack` hoặc danh sách thiếu. |
| REVIEW_REQUEST | Coordinator → reviewer | Tác giả, digest, diff hoặc nội dung, tiêu chí và kiểm tra đã thực hiện. |
| REVIEW_FEEDBACK | Reviewer → tác giả + Coordinator | `verdict`, phát hiện có mức độ, vị trí, tiêu chí vi phạm, bằng chứng, cách xác nhận lại. |
| TASK_COMPLETED | Worker → Coordinator | Tóm tắt, phần đạt, files, checks, decisions, unresolved, risks, next steps, handoff và manifest. **Đề nghị nghiệm thu**. |
| TASK_FAILED | Worker/adapter → Coordinator | Bước lỗi, loại lỗi, bằng chứng, đầu ra dở, có thể thử lại không, số lượt, đề xuất phục hồi. |

**Vận chuyển:** mọi thư đi qua inbox/outbox bền vững theo `to`, không cần Chief viết lại nội dung. Host chuyển thư công việc vào phiên đích ở lượt kế tiếp. Có thể giao lại nhiều lần nhưng `message_id` chỉ có hiệu lực một lần; cùng ID khác nội dung bị cách ly. ACK giao nhận kỹ thuật khác `TASK_ACCEPTED` và ACK bàn giao. Không tự phản hồi ACK. Giới hạn hai lượt hỏi cùng một blocker rồi chuyển Coordinator. Quá hạn phản hồi đánh dấu chờ, trả slot khi chắc chắn đã dừng ghi. Ghi `seq` máy chủ để sắp thứ tự, không tin thời gian máy worker.

**Ví dụ dữ liệu minh họa, chưa chạy** — payload `HANDOFF` từ một pilot chỉ xử lý hai thẻ nguồn giả lập:

```yaml
task_id: PILOT-02
revision: 1
attempt_id: try-01
from: evidence-analyst
to: quality-reviewer
status: ready_for_handoff
summary: Đã phân biệt ngày đăng với ngày chụp.
inputs: [fixture-A@1, fixture-B@1]
dependencies: [PILOT-01@1]
completed: [Đối chiếu hai nhãn ngày]
files: [staging/PILOT-02/observations.md]
manifest_ref: manifest-PILOT-02-v1
decisions: []
known_issues: [Thẻ B không ghi ngày chụp]
risks: [Không dùng ngày đăng làm ngày chụp]
verification:
  - criterion: AC-1
    method: đối chiếu trường ngày trong cả hai thẻ
    result: pass
    evidence_ref: check-PILOT-02-01
next_steps: [Kiểm tra nhãn UNKNOWN tại thẻ B]
resume_from: observations.md mục B
accept_by: null
```

Khi chạy, các tham chiếu phải phân giải tới artifact thật và digest đã kiểm. Handoff thiếu bằng chứng, `from=to` với review, hoặc `ack` sai revision đều không hợp lệ. Bàn giao giữa hai worker không có quyền thay đổi quyết định kỹ thuật.

## 5. Cô lập, tích hợp và phê duyệt

**Hiện trạng Git:** `git rev-parse --show-toplevel` tại `boombaonline` trả `/home/thanh/Documents/1.Projects`; không có HEAD, worktree cha là `master` chưa có commit. Không dùng repo cha làm gốc phát hành. Pilot dùng thư mục mẫu tách biệt. Trước worktree thật, chủ dự án xác nhận repo riêng hoặc ranh giới khác và base commit. Không tự `init`, stage, commit, merge, dọn worktree hay tác động dự án bên cạnh.

| Xung đột | Phòng ngừa | Khi phát hiện |
|---|---|---|
| Cùng file, thư mục con, rename, liên kết ra ngoài | Chuẩn hóa đường dẫn, kiểm root thật, khóa cả nguồn và đích. Một writer cho file chung; worker khác nộp delta. | Dừng tích hợp, lưu diff hai phía và trạng thái có sẵn, nhờ owner phân giải. Không reset thay đổi người dùng. |
| API dùng chung nhưng khác file | Khóa `contract:<id>@version`, chốt tài liệu trước consumer. | Lead chốt phiên bản, tách việc chuyển đổi; kiểm cả bên gửi và nhận. |
| Schema dữ liệu | Một owner migration, thứ tự phụ thuộc và bản nền rõ. | Phát hiện hai migration cùng base thì chặn, kiểm trên dữ liệu giả và diễn tập phục hồi. |
| Nhiều nhánh | Khi đủ điều kiện, worktree ngắn hạn theo `<domain>/<task>-<attempt>` từ cùng base; không cần sáu nhánh thường trực. | Integration ghép vào staging theo DAG, kiểm trên kết quả ghép; base hoặc digest đổi thì review lại phần ảnh hưởng. |
| Kiểm bản ghép lỗi | Bảo toàn manifest đã đạt gần nhất, ghi rõ input và thứ tự. | Cô lập tập gây lỗi, tạo việc sửa liên kết, chặn nhánh phụ thuộc và không tự merge. |

| Mức | Cho phép | Rào chắn |
|---|---|---|
| READ | Đọc nguồn hợp lệ, kiểm chứng, báo lại qua host. | Không ghi sản phẩm, không shell tùy ý. |
| PROPOSE | Đề xuất brief, diff, phương án, quyết định hoặc nội dung qua kênh staging của Coordinator. | Không áp dụng lên sản phẩm hay cấu hình. |
| EXECUTE | Chỉ thao tác đã được giao rõ trong vùng cho phép, có thể kiểm và phục hồi. | Phê duyệt ghi cụ thể actor, action, target, revision/digest, hạn và điều kiện. Từ chối khi thiếu, hết hạn hoặc phạm vi thay đổi. |

Phê duyệt pilot không bao gồm thay đổi yêu cầu sản phẩm, kiến trúc đã duyệt, xóa dữ liệu, cài dịch vụ, thay đổi production, Git commit/push/merge hoặc release. Những việc này cần quyết định riêng đúng đối tượng; Release Manager chỉ chuẩn bị biên bản và kế hoạch rollback cho đến khi có quyền. Không dùng prompt để thay cơ chế quyền kỹ thuật.

Xem [registry đề xuất](capability-registry.md) và [kế hoạch kiểm chứng](implementation-roadmap.md).
