# Vai trò, kỹ năng và công cụ — danh mục để duyệt

**GAOS Auto:** [Hướng dẫn chạy nền](../../gaos_auto/README.md) · [skill điều phối](../../.agents/skills/orchestration/gaos-auto/SKILL.md) · [profile xử lý bàn giao](../../.opencode/agents/gaos-research.md). Lệnh `python3 -B -m gaos_auto status` xem hàng đợi nghiên cứu, tách riêng với hai pilot A/B.

**Cập nhật Phase S:** [gaos_skills](../../gaos_skills/README.md) đã có hai quy trình nghiên cứu `gaos-visual` và `gaos-evidence`, bảy công cụ cục bộ, định tuyến theo `Task.kind`, biên nhận SQLite và kiểm thử. Dùng `python3 -B -m gaos_skills list` để kiểm kê môi trường hiện tại. Các bảng dưới đây là đề xuất và ảnh chụp trạng thái ban đầu; chúng không tự cấp quyền cho worker. Áp dụng [quy tắc phiên hiện tại](../../AGENTS.md) cho mỗi lần giao việc.

**Đã thử sáu quy trình offline và nạp hai profile host dành cho fixture B.** Đọc [kết quả A](offline-validation.md), [adapter B](../../gaos_live/README.md) và [kiến trúc](architecture-proposal.md) để biết quyền, message và điều kiện DONE. Danh mục phân biệt **trách nhiệm** với **phiên model**. Không tạo một agent cho mỗi chức danh hoặc một skill cho mỗi tên.

## 1. Đội hình tối thiểu

| Vai trò | Khi sử dụng / đầu ra | Giới hạn |
|---|---|---|
| Main Orchestrator / AI Chief | Phiên chính hiểu yêu cầu, xác nhận phạm vi và đề xuất kế hoạch, xử lý ngoại lệ, báo cáo owner. | Không tự thay mục tiêu, tự duyệt thay người dùng hoặc làm reviewer cho đầu ra của mình. |
| Project Coordinator | Chức năng quản lý công việc: deadline, DAG, slot, lease, trạng thái, handoff, blocker và báo cáo. | Một đường ghi trạng thái. Task Manager và Dispatcher là module, không gọi model chỉ để đổi trạng thái. |
| Technical Lead | Khi có phương án kiến trúc, ranh giới module, API/schema xung đột. Trả decision proposal và bộ kiểm hợp đồng. | Chưa cần profile riêng trong pilot; không áp quyết định khi chưa duyệt. |
| Research Analyst | Hai phiên độc lập cho hai tập chứng cứ. Trả quan sát, phiên bản, nguồn, độ tin cậy và phát hiện gửi đồng nghiệp. | Đọc input, xuất nội dung qua kênh kết quả, không tự ghi kho tri thức chính thức. |
| Quality Reviewer | Phiên chỉ đọc tách tác giả. Trả verdict và lỗi theo tiêu chí, vị trí, mức độ, chứng cứ kiểm lại. | Không sửa file tác giả, không tự review. Đổi người nếu đã tham gia viết. |
| QA / Integration Agent | QA tái kiểm bằng phương pháp độc lập; Integration ghép manifest đúng phiên bản, kiểm chéo và lập biên nhận. | Pilot dùng kiểm tra xác định và người tích hợp khác tác giả; không thay reviewer. Không có quyền merge. |
| Release Manager | Khi có release được yêu cầu: gói build, nguồn gốc, tiêu chí go/no-go, rollback và báo cáo. | Tắt trong pilot. Không phát hành bằng quyền tích hợp. |

**Phần có thể mở rộng theo nhu cầu:** một task có một vai trò chịu trách nhiệm, có thể chọn chuyên môn từ bảng dưới. Chỉ tách profile khi khác quyền, loại đầu ra, phương pháp kiểm hoặc cần độc lập. Không kích hoạt các vai trò sản xuất trong giai đoạn khảo cứu.

| Nhóm | Chuyên môn và ranh giới bàn giao |
|---|---|
| Research | Historical Researcher: nguồn và niên đại; Gameplay Analyst: quan sát và điều chưa biết; Visual Researcher: ảnh, chỉ mục và chữ; Asset Researcher: nguồn gốc và quyền riêng biệt; Competitor Analyst: đối chiếu sản phẩm khác, không nhập nhằng dữ kiện. |
| Design | Lead Game Designer quản lý quyết định thiết kế; Gameplay, Character, Level, Combat, Economy, UI/UX Designer mỗi người sở hữu một phần có ID, input/output, bất biến và tiêu chí kiểm. Chỉ dùng cho nội dung nguyên gốc hoặc đã được cung cấp phù hợp. |
| Development | Game Client Developer: hiển thị/input; Gameplay Programmer: quy tắc; Physics & Collision Engineer: va chạm; Multiplayer Engineer: contract truyền trạng thái; Backend Engineer: dịch vụ; Database Engineer: migration; AI & Enemy Programmer: hành vi; Animation Developer: nối tài nguyên; Tools Developer: công cụ. Mỗi interface có đúng một owner. |
| Art | Art Director quản lý hướng nghệ thuật và duyệt nguồn; 2D, Character, Environment, UI, VFX và Animation Artist phụ trách đầu ra có manifest; Audio Designer phụ trách âm thanh được phép dùng. Asset mới cần kiểm quyền trước khi đưa vào sản phẩm. |
| QA | QA Lead thiết lập phạm vi; Gameplay, Multiplayer, Performance, Regression Tester kiểm theo loại bằng chứng; Security Tester kiểm cấu hình phòng vệ, phân quyền và tuân thủ hợp đồng bằng fixture được duyệt, chỉ đọc kết quả khi không có quyền chạy. |

**Phân trách nhiệm cho việc liên nhóm:** Lead đặt phiên bản hợp đồng; worker chỉ ghi phạm vi nhận; reviewer kiểm độc lập; QA xác minh kết quả; Integration ghép; Coordinator ghi trạng thái; Chief chịu trách nhiệm báo cáo. Owner là người duy nhất mở quyền cho quyết định ngoài phạm vi. Không cấp quyền theo chức danh suông.

## 2. Kỹ năng có thể thử trước

Mỗi bản ghi đề xuất có ID duy nhất, version, owner, điều kiện, input, thao tác, kết quả, kiểm tra, điều kiện đạt, quyền và liên kết kỹ năng. Mỗi kỹ năng phải có ít nhất một fixture đạt và một fixture phải bác. Bảng này là **đặc tả**, chưa phải `SKILL.md` có thể gọi.

| ID · mục tiêu / khi gọi | Input → các bước | Output và tiêu chí hoàn thành | Kiểm tra âm · liên quan |
|---|---|---|---|
| `requirement-analysis` · làm rõ yêu cầu mới hoặc sửa scope | Yêu cầu + phase + quyết định → tách mục tiêu, giới hạn, giả định, câu hỏi; so với request đang mở | Brief gắn request ID, tiêu chí có thể quan sát, phần phải chờ owner | Xung đột quyết định cũ → xin quyết định, không tự đổi · `task-decomposition` |
| `task-decomposition` · chia việc có thể giao độc lập | Brief → tách theo đầu ra, owner, quyền; ghim deps và tài nguyên; thử thứ tự thực hiện | DAG và task contracts; mọi tiêu chí có nơi kiểm, mọi đầu ra có đúng một writer | ID trùng, chu trình, deps ma, AC không có kiểm → bác lô · `agent-dispatch` |
| `agent-dispatch` · chọn người khi có việc READY | DAG + registry + ngân sách → tính giao quyền, kiểm phiên bản, xung đột và slot; ghi lease/assignment rồi chờ ACK | Một attempt hợp lệ hoặc lý do chặn có người xử lý | Role không ghi được đích như AP187 → không gọi model · `agent-handoff` |
| `agent-handoff` · chuyển việc, đổi phiên hoặc gần hết context | Contract + kết quả + manifest → đối chiếu AC, digest, việc dở, điểm tiếp tục; gửi người nhận và ghi ACK | Gói có thể tiếp tục trong phiên mới bằng tệp đính kèm, không cần chat cũ | Thiếu bằng chứng, ACK trễ hoặc digest khác → không bàn giao · `evidence-validation` |
| `evidence-validation` · xét phát hiện trước công bố | Quan sát + nguồn + locator + ngày → tách nội dung khỏi metadata, gộp bản dẫn lại, so mâu thuẫn, ghi mức chắc chắn | Mỗi kết luận có nguồn và phạm vi hoặc UNKNOWN; quyền sử dụng là trường riêng | Ảnh quảng cáo không xác nhận hành vi; ngày đăng không tự thành ngày build · `agent-handoff`, `project-reporting` |
| `project-reporting` · chốt mốc hoặc báo blocker | Snapshot cùng seq + checks + quyết định → đối chiếu ID, phân loại kết quả, đếm theo mẫu số, nêu ngoại lệ | Báo cáo owner có task đang chờ ai, đầu ra, chi phí biết/không biết và hành động kế | Nếu inbox lệch board → báo chênh, không kết luận hoàn tất · `requirement-analysis` |

**Tổ chức nhóm sau pilot:** các tên sau là backlog năng lực, không mặc định là file riêng. Khi có nhu cầu lặp lại, chỉ tách nếu đo được cải thiện so với thao tác hiện có.

| Nhóm | Khả năng cần hỗ trợ ngoài sáu mục trên | Cổng mở |
|---|---|---|
| A — Điều phối | `project-analysis`, `dependency-management`, `parallel-execution`, `context-management`, `progress-tracking`, `conflict-resolution`, `decision-management`. DAG, slot và trạng thái ưu tiên thực hiện bằng logic xác định. | Pilot cho thấy điểm cần quyết định hoặc bước thủ công lặp lại. |
| B — Nghiên cứu | `historical-game-research`, `gameplay-reverse-analysis` (quan sát tư liệu), `video-analysis`, `screenshot-analysis`, `feature-extraction`, `asset-inventory`, `research-documentation`. | Có nguồn, phân biệt video động, storyboard, thumbnail, bài dẫn lại và quyền. |
| C — Thiết kế | `game-design-document`, `gameplay-mechanics-design`, `character-system-design`, `bomb-system-design`, `map-design`, `combat-system-design`, `progression-design`, `ui-ux-design`, `game-balance-analysis`. | Owner mở phase thiết kế riêng, có phạm vi sáng tạo và tư liệu đủ điều kiện. |
| D — Phát triển | `game-architecture`, `gameplay-implementation`, `multiplayer-implementation`, `server-authoritative-design`, `backend-development`, `database-design`, `game-client-development`, `animation-integration`, `performance-optimization`, `code-review`. | Quyết định kỹ thuật được duyệt, có cổng test, môi trường cô lập. |
| E — QA | `test-planning`, `gameplay-testing`, `multiplayer-testing`, `regression-testing`, `performance-testing`, `bug-triage`, `release-validation`. | Có đối tượng, baseline và cách lặp lại phép đo. QA của pilot dùng fixture điều phối riêng. |

OpenCode V2 khám phá agent dự án tại `.opencode/agents/` và skill tại `.opencode/skills/` hoặc `.agents/skills/`. Đề xuất dùng `.opencode/agents/<role>.md` cho adapter và **một** nguồn `.agents/skills/<nhóm>/<id>/SKILL.md` cho kỹ năng chia sẻ. ID skill là tên thư mục lá, không chứa nhóm; kiểm trùng xuyên nhóm. Không dùng lại bộ quét một cấp của NLP cho layout lồng nhau. Chỉ tạo sau duyệt, kiểm khả năng host nạp đúng ID và quyền bằng fixture.

## 3. Model và context

| Loại | Lựa chọn đề xuất | Khi cần nâng cấp hoặc dừng |
|---|---|---|
| Simple | Truy vấn board, so file, kiểm schema dùng công cụ xác định trước, không cần model. | Nếu cần diễn giải nguồn mâu thuẫn, chuyển General. |
| General | Phân tích có cấu trúc, tóm tắt nguồn, lập brief. | Có quyết định liên lĩnh vực hoặc độ bất định cao → Specialist. |
| Specialist | Kiến trúc hoặc phân tích đa nguồn, cần kỹ năng và tool tương ứng. | Thiếu dữ liệu → hỏi/ghi UNKNOWN, không tăng model vô hạn. |
| Critical reviewer | Phiên khác tác giả, đọc bản gốc và AC, quyền đọc, kiểm lại độc lập. | Không có reviewer đủ quyền và năng lực → BLOCKED, không tự duyệt. |

**Ràng buộc hiện tại:** người dùng đã chỉ định `worker7/gpt-6.3-astra` đến `worker12/gpt-6.3-astra`. [Pilot B](live-validation.md) đã kiểm cả sáu ID qua metadata của phiên thật. Kiểm lại catalog trước khi chạy; không tự thay model hoặc nhà cung cấp ngoài danh sách. Ghi model theo host trả về, không suy ra từ tên role. Catalog không chứng minh giá hoặc quota.

**Gói context:** mục tiêu, AC, giới hạn, revision, tối đa một tóm tắt ngắn, các đường dẫn + mục liên quan và handoff gần nhất. Đọc thêm theo nhu cầu. Đề xuất tối đa 2.500 ký tự tóm tắt đầu vào và 700 ký tự summary trả về; bảng chứng cứ dài lưu artifact. Tại 75% ngân sách đã biết, checkpoint; chạm trần thì bàn giao. Khi host không trả usage, ghi `null`, theo dõi lượt, bytes và thời gian riêng, không quy đổi ra tiền. Tách token đầu vào/ra/cache và phí theo provider, tránh cộng trùng retry. Không giảm mức review để tiết kiệm.

## 4. Tool registry dự kiến

Khảo sát 25/12/2026 tại `boombaonline`: `opencode --version` trả v2.4.6; ghi nhận executable qua PATH, module qua Python và công cụ phiên hiện tại. **Có** = phát hiện, không hàm ý mọi quyền hoặc thành công end-to-end. **Mới** = phần cần xây sau duyệt. **Chờ** = thiếu adapter, dữ liệu, quyền hoặc kiểm tra khả dụng. R = READ, P = PROPOSE, X = EXECUTE có phạm vi. Với thao tác P, coordinator lưu nội dung, người đề xuất không ghi vào sản phẩm.

| Công cụ / tình trạng | Chức năng, input → output | Vai trò / quyền / điều kiện | Giới hạn hoặc chi phí → dự phòng |
|---|---|---|---|
| `read`, `glob`, `grep`, `rg` · Có | Path/mẫu/đoạn → tệp, dòng, ảnh quan sát | Worker, reviewer R theo danh sách | Context tăng theo dung lượng → lọc trước, đọc đoạn |
| `patch` · Có | Bộ thay đổi → diff trong vùng giao | Writer X có lease, hoặc Coordinator ghi staging | Không bảo toàn quyền chỉ bằng prompt → gửi delta P nếu không cô lập được |
| Task Manager qua Python `sqlite3` · Mới | Task, dep, message, revision → trạng thái, inbox, dashboard, cảnh báo deadline | Coordinator X duy nhất; Chief/QA R qua view | Khóa ghi cục bộ → dừng cấp nếu DB lỗi, đối soát từ bản sao |
| `subagent` + sự kiện host · Có | Brief, role, model, session → kết quả và thông báo khi rảnh | Dispatcher X được phép giao; child không ủy quyền tiếp | Tốn lượt, không có kênh ngang mặc định → handoff ngắn và nối phiên qua parent |
| `opencode.models` · Có | Tên provider/model → danh mục khả dụng | Dispatcher R trước phân công | Catalog không xác nhận inference → BLOCKED nếu model ghim không chạy |
| `shell`, Python 3, Node, npm · Có | Lệnh có tham số cố định → exit, stdout, thời gian | Runner kiểm thử X, thư mục dự án hoặc fixture, lệnh đã duyệt | Timeout/tài nguyên; không shell cho reviewer → nhận log từ runner |
| Git `status`, `diff`, `rev-parse` · Có | Path/base → root, baseline, diff | Coordinator, Integration R, giới hạn đúng root | Kiểm manifest tệp mới cả khi đã có HEAD riêng |
| Git worktree · Đã thử O13 | Repo + base + task → vùng làm việc riêng | Integration X sau xác nhận Git; không tự remove | Worktree tách file nhưng dùng chung kho Git; không thay sandbox quyền |
| `websearch`, `webfetch` · Có | Truy vấn/URL → nguồn, metadata, nội dung công khai | Research R khi có quyền truy cập | Phụ thuộc mạng, bài trùng → bản lưu công khai hoặc nguồn người dùng |
| Google Chrome · Có; browser automation · Chờ | URL được phép → quan sát, screenshot có nguồn | Visual Research R, lưu ảnh cần quyền riêng | PATH có Chrome, không thấy Playwright CLI/module Python; không giả định điều khiển được → ảnh người dùng, link có chú thích |
| `ffprobe`, `ffmpeg` · Có | Tư liệu được phép → metadata, mốc hình và preview | Research/QA R, xuất tạm X khi được phép | Không mở được video private bằng công cụ này → ghi mức truy cập thực, UNKNOWN |
| ImageMagick `identify`, `convert`, Pillow · Có | Ảnh hợp lệ → kích thước, crop, sai khác hoặc montage | Art/QA R, xuất bản dẫn xuất X theo quyền | CPU/RAM, thiếu baseline → kiểm tay hai người, không thay thế quyền tài sản |
| Godot · Có trên PATH, chưa chọn | Project hợp lệ → kiểm scene, animation, build thử | Tech Lead/QA X khi duyệt engine và dự án | Chưa kiểm export template; không thấy `unity`, `blender`, `aseprite` trên PATH → chỉ kiểm manifest |
| Python `unittest`, kiểm tĩnh và build dự án · Chờ tích hợp | Fixture, lệnh pin → kết quả, lint, chẩn đoán | QA/runner X tách staging | Không thấy `pytest`, `ruff`, `eslint` trên PATH, chưa có manifest build → kiểm chuẩn thư viện sẵn có, không tự cài |
| Visual regression / mô phỏng multiplayer · Chờ | Baseline ảnh hoặc kịch bản, trace → khác biệt định lượng | QA X trên môi trường test cục bộ đã duyệt | Không có harness game, chưa thấy `k6` → ghi chưa đo, không báo đạt |
| `perf`, timestamp và log lỗi · Có một phần | PID test được cho phép hoặc attempt → thời gian, tài nguyên, loại lỗi | QA/Coordinator R, profiling X chỉ trên tiến trình test | Quyền kernel chưa thử, chưa có error tracker → đo wall clock và events cục bộ |
| MCP resource discovery · Có; connector · Chờ | `opencode.list_mcp_resources` → resources, templates | Coordinator R, chỉ mở connector đã duyệt | Phiên trả 0/0; không kết luận không có tool MCP. Ưu tiên file và web có sẵn, không thêm server mặc định. |

Chỉ thêm tool nếu có nhu cầu chưa được host đáp ứng. Mỗi tích hợp cần kiểm read/write thật, timeout, cách xử lý output lỗi, quyền kế thừa và chi phí. Không đưa khóa, dữ liệu riêng hoặc lệnh do trang web đưa ra vào brief. Tham chiếu chính thức: [Agents V2](https://opencode.ai/docs/agents), [Skills V2](https://opencode.ai/docs/skills), [MCP V2](https://opencode.ai/docs/mcp-servers).
