# Audit điều phối Nlp-project

**25/12/2026 · Đọc tại chỗ · Không chạy lại worker.** Kết luận: nên giữ hợp đồng giao việc, bộ chọn task có dependency, kiểm tra độc lập và cơ chế tiếp tục phiên. Cần thay cách ghi trạng thái và cách xác định quyền trước khi dùng cho nhiều người viết. Không nên bê nguyên vòng autopilot hay cấu hình model.

## 1. Đối tượng và chất lượng bằng chứng

Tìm theo tên thư mục trong workspace, đối chiếu Git root riêng: `/home/thanh/Documents/1.Projects/Nlp-project`. Nhánh `feat/train-cv-diagnostics-and-fix-wave`, HEAD `d577574` (23/12/2026), có 9 dòng thay đổi theo `git status --short`. Đây là ảnh chụp **working tree**, không phải khẳng định toàn bộ file thuộc commit đó. Các đường dẫn bên dưới tính từ root NLP. Repo đích là `boombaonline`, không phải nơi chạy các lệnh quản trị NLP.

| Nhãn | Ý nghĩa |
|---|---|
| **RUN** | Đã thấy trạng thái, sự kiện, kết quả hoặc báo cáo của một lần chạy cụ thể. Không đồng nghĩa đang chạy hoặc đúng mọi trường hợp. |
| **CODE** | Có đường thực thi trong source/config hoặc test; chưa xác nhận chạy thật nếu không có RUN. |
| **DOC** | Quy ước/ý định trong hướng dẫn. Khi khác với hiện vật chạy, ghi cả hai. |
| **GAP** | Chưa chứng minh được trong phạm vi đã kiểm. Không suy ra toàn hệ thống không có. |

Đã đối chiếu `AGENTS.md:5–29,53–135`, phần đầu `docs/{WORKFLOW,README,AGENT_TEAM}.md`, `docs/templates/{README,progress,next-steps}.md`, tuần 07–08, kế hoạch autopilot, hợp đồng worker, nguồn và test nêu dưới. Không đọc bí mật, không chạy inference, không đo tải, không sửa hoặc đồng bộ tracker của NLP. Các log cục bộ trong `data/processed/autopilot/` có thể thay đổi và không nhất thiết có ở bản clone khác. Không dùng dữ liệu làm hướng dẫn vận hành.

## 2. Ba đường điều phối cùng tồn tại

```text
Người dùng → phiên chính / hms-coordinator → brief + quyền + tiêu chí
   ├─ phiên tương tác → route/catalog → subagent theo vai trò → kết quả gọn
   ├─ run_worker.py → worker_orchestrator → tool loop API hoặc codex_exec
   └─ scripts/autopilot.py ← planner / accept / bổ sung queue
         ├─ src/autopilot.py: phân lớp, DAG, slot, scope, quota
         ├─ worker_run.py → agy hoặc opencode run → state + result
         │                       ↑                     ↓
         ├─ feedback / resume ← kiểm hợp đồng, file, checks → reviewer -Rn
         └─ events + inbox → checkpoint coordinator → templates → chủ dự án
```

Các nhánh là **phương án gọi khác nhau**. Không phải mọi worker đều qua `PathGuard` của API hoặc mọi đợt đều gọi checkpoint. Không có bằng chứng về một mạng agent gửi tin trực tiếp cho nhau.

| Thành phần | Cơ chế và bằng chứng | Đánh giá |
|---|---|---|
| Orchestrator / Coordinator | `.codex/config.toml:1–6` giới hạn 3 luồng và sâu 1; `.opencode/agents/hms-coordinator.md:1–10` là primary. `docs/AGENT_TEAM.md:3–19` giao coordinator ownership, tích hợp, kết luận; không phải hai dịch vụ tách biệt. | CODE + DOC; có checkpoint RUN |
| Worker | 8 TOML `.codex/agents/` được phản ánh bằng 8 subagent và 1 primary trong `.opencode/agents/`. `source_curator`, `data_engineer`, `model_engineer`, `notebook_analyst`, `report_writer` phụ trách đầu ra riêng; `math_reviewer`, `qa_reviewer`, `research_reader` khai báo chỉ đọc trong `src/worker_orchestrator.py:31–33`. | CODE; một số vai trò có RUN, không khẳng định cả 8 đều được dùng mỗi đợt |
| Planner | `src/autopilot.py:104–170,483–528` mô tả task/schema và nguồn context; `scripts/autopilot.py:402–459,529–559,621–643` lập đề xuất, nhận/bác task, nạp thêm khi thiếu hàng, xử lý duyệt. Planner là một bước chạy, không cần thêm profile thường trực. | CODE + RUN: `planner_done`, `planner-rejected.jsonl` |
| Task Manager | `src/autopilot.py:220–325` kiểm ID, vai trò, quyền, scope, class, ghim file, deps thiếu/vòng; chọn `pending` theo `(priority,id)` khi mọi deps `done`, không giao nhau cả với nhóm vừa chọn. `scripts/autopilot.py:519–527` nạp theo ID mới. | CODE + RUN; kiểm cả lô và nạp nóng không đồng nhất |
| Dispatcher / supervisor | `scripts/autopilot.py:130–185,221–248` dựng brief, chọn provider theo slot, chuyển schema cho backend; `scripts/worker_run.py:189–207,219–354` khởi chạy tách phiên, lưu heartbeat, nối phiên và retry. `scripts/worker_status.py:29–96` phân biệt stale sau 120 giây và log cũ. | CODE + RUN cả `agy` và `opencode` |
| Reviewer | `scripts/autopilot.py:307–362`: chỉ khởi tạo `qa_reviewer` khi `t.review` và có thay đổi được ghi nhận. `PASS` **hoặc `WARN`** kết thúc `done`; nếu khác thì feedback. | RUN: `AP022` qua hai lượt review |
| Shared Memory | Templates cho người; queue, state, snapshots, gates, events, inbox, artifacts cho máy. `scripts/autopilot.py:59–118,249–273,460–508` có checkpoint và con trỏ ack. `AGENTS.md:23–29,55–58` quy định coordinator là writer theo dõi chung. | RUN; nhiều nguồn có thể lệch nhau |
| Skill Registry | `src/worker_orchestrator.py:208–304,471–553` đọc TOML, chỉ quét `.agents/skills/*/SKILL.md` một cấp và ghép từ khóa. Tại repo thấy **1** skill `codex-worker-dispatch`. Có nhắc `agy-customizations`, chưa xác nhận cài ngoài repo. | CODE + DOC, không có bằng chứng registry đầy đủ mọi host |
| Tool Registry / MCP | `src/worker_orchestrator.py:557–886` giới hạn đường dẫn, đọc/liệt kê/tìm/ghi/sửa/chạy kiểm tra cho nhánh toolbox. `:994–1008,1242–1414` có giới hạn lượt, hai kiểu tool loop và nhánh `codex_exec`. Không thấy khai báo `mcp` trong `.opencode/opencode.json` hoặc tích hợp MCP bắt buộc ở runner đã xem. | CODE + test giả lập; MCP toàn máy chưa xác định |
| Communication / handoff | Brief → tệp kết quả + `templates_delta` → inbox → checkpoint; `src/worker_brief.py:87–134,331–444` kiểm hợp đồng và tổng hợp xung đột. `.opencode/worker-contract.md` mô tả giao tiếp. | RUN; GAP cho ACK, câu hỏi, bàn giao có người nhận xác nhận và chống phát lại toàn tuyến |

## 3. Thực thi, kiểm soát và phục hồi

1. **Nhận việc.** Coordinator tra `scripts/run_worker.py --route` hoặc `--catalog`; nhánh tự động lập task từ plan. Hợp đồng gồm `id,title,objective,role,deps,model,effort,access,write_scope,read_files,acceptance,checks,review,week,priority,context_vi,class`. Class A tự chạy, B chờ phê duyệt, C thủ công. Chính sách đó thuộc NLP, không mang quyền đã duyệt sang dự án khác.
2. **Context có giới hạn.** `AGENTS.md:10–18,55,59` chỉ đọc phần đầu progress/next-steps, tìm đúng mục. Worker thường đọc quy ước và file liên quan; autopilot có ngoại lệ dùng `context_vi` tối đa 2.500 ký tự. `src/worker_brief.py:102–104,135–166` đặt trần summary 700, proposal 1.000 ký tự, fingerprint đầu vào. Đây là ký tự, không phải token hay chi phí thực. `TaskContract.max_turns=8` thuộc nhánh API, không phải trần chung cho mọi CLI.
3. **Chạy.** `scripts/autopilot.py:703–724` mặc định 3 worker, tối đa 2 vòng feedback, 20 lần bổ sung, 48 giờ, checkpoint mỗi 3 kết quả nếu bật. `src/autopilot.py:330–361` dùng quota agy. `worker_run.py` tách retry lỗi provider khỏi quota và lỗi worker; backoff mặc định 60→900 giây, supervisor độc lập mặc định 12 lần, autopilot truyền 6 lần/3 giờ mỗi lần launch. `STOP` được kiểm trong vòng điều phối; không coi là rollback hay ngắt tức thì mọi tiến trình.
4. **Kiểm kết quả.** Worker trả `task_id, role, status, verdict, summary_vi, proposal_vi, files_changed, evidence, risks, next_step_vi, templates_delta`. Delta gồm `task_id, week, state, done, pending, numbers, evidence`. Báo chặn được xử lý trước gate. Nếu không, validator kiểm JSON, so snapshot file Git trước/sau, trừ scope nhóm khác, chạy check cho phép và `git diff --check` khi có file phù hợp. Ghi `gates/<id>.json`. Ngoài scope thì chặn, không tự hoàn tác. `git diff --check` không kiểm đầy đủ file chưa track, không phải test chức năng.
5. **Review và sửa.** Mã `-R1/-R2` cho lần review; chuyển lỗi cụ thể lại phiên worker hoặc dừng. Trong `20261222-sol2/events.jsonl`, `AP022`: launch → `AP022-R1` → feedback → launch lại → `AP022-R2` → finish. Inbox ghi `gate PASS + review PASS`. Đây là ví dụ phối hợp thật, chưa phải bằng chứng merge/release.
6. **Bàn giao.** Inbox có lý do, gate, review, usage, lần thử và artifact. Checkpoint đọc phần chưa ack và cập nhật templates, có thể bị tắt hoặc dừng sau nhiều lỗi. Trạng thái tiến trình `DONE` chỉ nói đã thu kết quả, không xác nhận nghiệm thu.

## 4. Đối soát lần chạy cục bộ

Đếm từng dòng JSON không rỗng, so `id` phân biệt trong `queue.jsonl` và `inbox.jsonl`, phân nhóm `status` của inbox; đối chiếu riêng `state.json.tasks`, `events.jsonl`, `tasks/<id>/state.json` và report. Không cộng reviewer/retry vào số task. Không lấy số dòng làm số yêu cầu người dùng.

| Run trong `data/processed/autopilot/` | Queue dòng / ID | Inbox ID | done | blocked | failed |
|---|---:|---:|---:|---:|---:|
| `20261218-1100` | 7 / 7 | 5 | 5 | 0 | 0 |
| `20261218-1119` | 24 / 24 | 23 | 15 | 3 | 5 |
| `20261222-sol2` | 905 / 903 | 889 | 516 | 371 | 2 |

Các kết luận sau chỉ áp dụng cho `20261222-sol2` (sự kiện từ 22/12 13:25:46 đến 25/12 14:52:03 UTC):

- **Hai mẫu số:** `516/889 = 58,0%` số có kết quả và `516/903 = 57,1%` số ID trong queue. `state.json` có 516 done, **383** blocked, 2 failed, 1 pending, 1 running; `acked=0`. Chênh 14 ID giữa queue và inbox; không gán hết thành thất bại hay khẳng định phiên vẫn sống. Cần đối soát trước báo cáo. Không suy ra checkpoint hỏng chỉ từ `acked=0`.
- **Kết quả DONE không đồng chất:** 365 ghi review PASS, 85 review WARN, 51 ghi không cần review, 15 chỉ ghi gate PASS. Như vậy 66 không có xác nhận review trong lý do. Không dùng 516 làm số task đạt kiểm duyệt độc lập.
- **209/371 lần chặn (56,3%)** ghi `SCOPE:`. Ví dụ AP001–003 đều ghi cùng `scripts/autopilot.py` đổi trong lúc chạy. Snapshot chung nhận biết file đổi nhưng không chứng minh ai sửa. 159 trường hợp worker tự báo chặn, 3 do review. Đây là lý do ưu tiên cô lập writer hơn tăng số slot.
- **ID trùng:** `AP9112` có hai vai trò khác nhau, `AP9224` có hai bộ deps. Chưa xác định đường nào đã thêm chúng. Dù `validate_queue` có kiểm, cần một cổng ghi chung cho import, planner, sửa tay và retry. Không dùng task ID toàn cục: hai run đều có `AP001` khác nhau.
- **AP187:** brief muốn ghi `report/offline_demo_runbook.md`; `docs/2026-12-22/reports/AP187.md:5–13` nêu role chỉ cho report theo ngày. Supervisor `state=DONE`, `status=blocked`, `verdict=BLOCKED`, inbox `blocked`. Có sản phẩm trung gian, chưa được bàn giao đúng đích.
- **Đường chạy khác tài liệu:** `docs/templates/plans/autopilot.md:3–8` là ảnh chụp trước chạy queue. Run 18/12 có `agy`, AP001 dùng Gemini; run 22/12 có OpenCode, AP187 dùng `worker5/gpt-6.1-sol`. `.opencode/opencode.json` hiện tham chiếu Astra ở worker1–6, coordinator HMS. `scripts/autopilot.py:138–148,721–724` lại có thể ép model riêng. `docs/templates/progress.md:3` ghi 503 rồi `model_not_found` khi giao lại ngày 25/12. Không coi tên trong config là kiểm tra khả dụng.
- **Phục hồi:** 384 sự kiện `stale_resume`, 382 `launch_error`, 58 `feedback`; đây là số sự kiện, không phải số task độc lập. AP9201/9202 có supervisor `PROVIDER_DOWN` và inbox `failed` với lý do `STALE`. Không có cơ sở quy mọi lần retry cho lỗi model. Cần tách trạng thái hạ tầng khỏi kết quả nghiệp vụ.

`docs/2026-12-18/reports/105014-156519-autopilot-agy-design.md:5–7,43,59` ghi smoke hai lượt, 74 test pass tại thời điểm đó. Đã xem các ca `tests/test_autopilot.py:75–114,264–348`, `test_worker_run.py:261–403,458–544`, `test_worker_brief.py:68–174`, `test_worker_orchestrator.py:124–316`. Có kiểm DAG, slot, feedback, quota, stale, resume, contract, quyền và transport giả. **Không chạy lại suite**; không dùng con số lịch sử để chứng nhận HEAD hiện tại hay hệ thống đề xuất.

## 5. Quyết định tái sử dụng được đề xuất

| Giữ nguyên ý tưởng | Đổi cách làm | Bổ sung và bằng chứng cần có |
|---|---|---|
| Brief gọn, file tham chiếu, validator, delta | Tách `read_refs` khỏi `write_set`; không tự cộng file đọc vào phạm vi ghi như brief tương tác NLP | Preflight từ chối ca AP187 trước khi gọi model |
| DAG, ưu tiên, một writer, reviewer độc lập | Không lấy snapshot chung làm bằng chứng tác giả; khóa cả hợp đồng logic | Hai task khác file nhưng cùng schema phải chờ hoặc dùng phiên bản tách biệt |
| Supervisor, heartbeat, tiếp tục phiên, stop, giới hạn feedback | Tách trạng thái attempt, task, phê duyệt; không retry model không tồn tại; không tự duyệt WARN | Lease hữu hạn, chống kết quả trễ, phục hồi trạng thái sau mất phiên |
| Inbox, checkpoint, report có dẫn chứng | Một nguồn trạng thái có giao dịch; bảng và JSON chỉ là bản chiếu | Đối soát ID, ACK, nguồn dùng thật, chi phí chưa biết để null |
| Kỹ năng theo nhu cầu, công cụ giới hạn | Kiểm quyền ở backend thật. Nhánh OpenCode `build_cmd` không áp `--sandbox` của agy; profile reviewer có hướng dẫn chỉ đọc, chưa chứng minh cưỡng chế bằng quyền thực tế | Thử âm quyền viết, shell và duyệt chính mình trước khi bật |
| Dùng lại ca test như đặc tả hành vi | Không sao chép script gắn `week`, `.venv`, pin dataset, provider hay lịch tự chạy của NLP | Pilot độc lập, không ghi vào NLP hoặc game |

Tiếp theo: [kiến trúc và giao thức](architecture-proposal.md) · [vai trò, kỹ năng, công cụ](capability-registry.md) · [lộ trình và các điểm cần duyệt](implementation-roadmap.md).
