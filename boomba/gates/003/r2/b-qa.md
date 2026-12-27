PASS 70bcc7952bf3f3d035b24d7ad407b8f71959ed2e270cc6de0a119ea3a6eb734f

**003-qa-b · worker8 · 2026-12-27 · READ/PROPOSE**. QA độc lập runtime9, HUD10, practice12; không ký A/app8 hay sync. Chỉ tạo `boomba/gates/003/r2/b-qa.md` (G = `boomba/gates/003`). Không sửa sản phẩm. **Blocker phép đo QA8**: probe bổ sung duy nhất exit 1 do đếm input xuyên lượt. Không có cơ sở quy lỗi mới cho runtime. Không dùng số dở để đóng ID, không chạy lại, không chuyển tiếp như PASS.

## Kết quả từ gốc repo · Node v24.22.1

Đã kiểm riêng `head -1 boomba/gates/003/r2/b-review.md` = `PASS` + khoảng trắng + M2 dòng đầu, SHA-256 riêng dòng gồm LF `87ac67ec7ae31ff420b060729e4da4ed64964443a9edfacd5c6bc94e8f46b362`. Không đọc thân review B r2. Không chạy lại A. Mỗi pipeline `set -eo pipefail`.

1. `timeout 60s node --test boomba/client/test/*.test.mjs boomba/next-001c/client/*.test.mjs boomba/next-002/{intent,drill}/*.test.mjs 2>&1 | grep -E '^(ℹ|#) (tests|suites|pass|fail|skipped|todo|cancelled|duration_ms) [0-9.]+$'` → **exit 0, 108/108**, 5 suites, fail/skipped/todo/cancelled **0/0/0/0**, 1725.042021 ms. 92 = 14 client (3 CRB-1 :374,407,430) + 8 runtime + 9 HUD + 10 practice + 14 sync + 10 result + 15 intent + 12 drill; thêm 16 runtime (03 fix: 4+5+7). `sha256sum` trên cùng glob theo thứ tự lệnh rồi `| sha256sum` = `e23bf9795311782539e72612dcf7d556f539b872a61c237b7e6f9ea5e8aab2ab`.
2. Probe riêng P1 **exit 0**. Đã đọc G/r1/b-qa.md:51,54–215, kiểm duy nhất fence JS :53–216, chạy nguyên lệnh :51: ``sed -n '/^```js$/,/^```$/p' boomba/gates/003/r1/b-qa.md | sed '1d;$d' | timeout 60s node --input-type=module -``. HTML GET, mount thật trên DOM/Canvas mô phỏng; HTTP, interval và core thật, `127.0.0.1:0`, cleanup `finally`. Số check lũy kế, không cộng vào test:

```text
lobby 238
D01 242
bomb/over 251
fresh 258
practice/local 290
quick B [ '/api/join', '/api/leave' ] true 200 true 339.6 0 A closed/null true
CRB-1 520
peer announce/status writes/roster live true 1 false
repeat /api/lobby/create/menu/200 0 true true
{ done: 6, checks: 525, bad: [] }
```

CRB-1 :188–198 giữ join nhanh 200, back, thả phản hồi → đúng một leave POST khớp cả cặp, đọc ACK 200 `{ok:true}`, chờ 339.6 ms, 0 state ở khách, chủ 200 closed/null. :127–187 lobby 1/0, 0 input chờ/blur/ẩn/sai ghế/giữ, mỗi ghế move seq 1, bom seq 2; HUD ngòi/tia, over chưa xác định, tab chậm cùng khung, 0 leave khi over, phòng mới seq 1. Luyện ghế 1 trái ×3 sống k=3, xem tick 17, reset khi vào local; local over rồi replay tick 0. K03 tắt.

3. Probe bổ sung P2 **exit 1**, không phải test runner. FALLBACK DOM/HTTP thật; lịch thủ công và lỗi được tiêm chỉ trong fixture, mã tái hiện bên dưới. Dừng `visibility`, `stdin:148:127` (`check` :8:31), 1118 check trước assertion lỗi. `finally` khôi phục mock, thả gate, pagehide, drain và close; kiểm không còn interval/deadline → 8 tab, 1119 check đã qua kể cả cleanup, 110 POST, busy 0. Không dùng 1119 làm số test đạt.

### Đối chiếu r1 · owner runtime9 · chưa ký đóng

Nguồn `G/r1/b-review.md:7–18,27–30`, `G/r1/b-qa.md:3–27`. Dòng mã dưới `boomba/client/`, R = `test/runtime003.test.mjs`. P2 trước lỗi chỉ là trace chẩn đoán, không phải kết quả một probe đạt.

| ID | Chứng cứ và giới hạn |
|---|---|
| B-REVIEW-003-01 | `main.mjs:87,175–191,484–508,561–563`, R:631,660 (2 chế độ). P2 cả hai tab nhanh over sau bom + 17 bước, 0 leave, Enter replay → menu, sau 410 ms repeat tạo/join 0/0, nhập sẵn rồi repeat 0, Enter mới 1/1 HTTP 200; Tab không bị chặn. |
| B-QA-003-2 → 01 | R:644,680. P1 :202–209 back lobby về focus hostLobby, giữ 410 ms rồi chờ thêm 240 ms → 0 create thêm, menu hiện. P2 back lobby hai tab focus hostLobby/joinLobby, repeat 410 ms 0/0, thêm repeat khi có dữ liệu 0, nhấn mới 1/1. Cả hai cùng rời: leave chủ ACK, khách 409 sau đóng; không coi là hai ACK. |
| B-REVIEW-003-02 | `main.mjs:142–156,288–303,373–427`, R:335,387,423. Suite đạt nhưng **P2 chưa chạy pha stale** (12 → 49×9, 4999/5000 ms, key 6000, poll 13 muộn 8000, retry cùng ghế, seq). Không có số độc lập cho pha này. |
| B-REVIEW-003-03 | `main.mjs:282–286,520–532`, R:443. P2 tick 10: ẩn, rồi hiện khi giữ state cùng ghế → sân và identity ẩn, clock/roster/HUD trống, phím không nhận; thả → hiện lại. **Không đo được delta input** sau repeat + tick 11 do lỗi bộ đếm dưới đây. |
| B-REVIEW-003-04 | `main.mjs:175–200,255–280,459–482,557–560`, R:486,521 mỗi ca ×2. P2 nhanh và lobby: mỗi loại 1 join 409, giữ nguyên bản nhập gồm khoảng trắng, focus code, liên kết error. Mỗi loại hủy 2 create khi chưa trả cho client: 2 cảnh báo dừng cục bộ/chưa xác nhận cấp phòng; 200 đến muộn không đổi cảnh báo, mô phỏng mất phản hồi muộn không ghi lỗi lên local mới; 0 state/leave. |
| B-REVIEW-003-05 | `main.mjs:217–225,236–253,561–577`, R:555. P1 chỉ xác nhận replay thành công; **P2 chưa đến** ca loadCore lần 2 reject sau 17 bước, giữ chữ/khung rồi thử lại. |
| B-REVIEW-003-06 | `main.mjs:305–341,409–450`, `index.html:56–60`, `hud.mjs:23–32`, R:711 ×2. P2 chủ 0 rồi 1: mỗi phòng chủ nhận đúng 1 ghi status khi khách vào, khách thấy đúng câu cả hai ghế (không tách đếm ghi ban đầu của khách). Mỗi phòng 2 phía × bật/hủy × 2 tab = 8 thay đổi đúng câu, mỗi thay đổi 1 ghi, 20 lượt đọc trùng 0 ghi thêm, giữ focus; không input. |
| B-QA-003-1 → 06 | P1 :134–142,199–201 A1 bật → B0 `announce=true`, 1 ghi status, roster không live. P2 chủ 1/khách 0 và ngược lại: cả người bấm và người kia nhận bật/hủy như trên; khi giữ ACK, focus ready, `aria-disabled=true`, repeat bị chặn; xác nhận xong `aria-pressed` đúng, peer giữ back. Đây là ghi DOM, không phải nghe AT. |

**Nguyên nhân và bước tiếp:** P2 dùng cùng A cho hai phòng nhanh. Trước replay, `A.key('Space')` và `ack(A.last('input'))` đã xác nhận ít nhất một POST input. `t.of` lọc toàn bộ `calls` suốt đời tab (`G/r1/b-qa.md:106,116` và phần ghi tương ứng P2), không reset khi đổi phòng. Tại :148:127 `check(!A.of('input').length)` bắt buộc sai ngay cả khi phòng mới gửi 0; không log delta nên không suy số mới. Kiểm cột bằng Node `s.indexOf('check(!A.of')+1` trên dòng lỗi → 127, exit 0. Cùng vấn đề ở các so sánh độ dài và danh sách seq pha stale chưa chạy. **Muse chuyển orchestrator quyết định phiên QA mới** với quyền ghi riêng: chốt chỉ số `calls.length` ngay trước Enter tạo mới trong `held`, lọc input từ mốc đó cho cả visibility và stale (hoặc cặp tab mới), giữ đối chứng bomb cũ và mọi oracle, đo đủ từ đầu. Nên đặt gate ngay state đầu khách để đếm riêng ghi occupancy sau đồng bộ; không gán `hidden` trong probe. Không sửa tại chỗ, không dùng kết quả này cho recheck/READY/Git.

## Khóa đầu vào · SHA-256 toàn byte

Từ gốc, lệnh tĩnh M/I/H/D như `G/repair-r2-plan.json` snapshot, `owners` theo đúng thứ tự từng danh sách; `sha256sum` 17 đường dẫn `| diff -u <(sed -n '62,78p' boomba/gates/003/fix/controls.md) -` không khác. Trước/sau đo exit 0, 61 file ngoài gates và 59 gate cũ theo `pr-merge-plan.json:13–27`. Một lệnh xem nhanh `grep | cut | head -65` ban đầu exit 141 do ngắt ống, không dùng làm kiểm hash; đối chiếu riêng đầy đủ bằng danh sách tĩnh, không có test/probe trong lệnh xem nhanh.

```text
M2 70bcc7952bf3f3d035b24d7ad407b8f71959ed2e270cc6de0a119ea3a6eb734f
I  df5f8820f00d859eb07570f640cb6961e4d79c2ad2bde8100a5b236974bcab35
H  01c64941e4262523581a15de26bf3450bbc528522917a50fa3292dc764741ffe
59 091af3113f404857c1853126f9c57ee961a4ee1b334149cbb75dc0d9cc3b4ece
D server7    d58aff11a164ab410e64139e49bb820ee8ec5e0b08f6f7812d1dc544bd5cd614
D app8       a07a8403487e1952e5b47eab1a49f382d61b0ba3e82b6a2414294fd840b1ae15
D runtime9   1ce29a30943e220c4d7220c3eacec0a5fa8fbbe083c36dd011a13975639ea101
D hud10      03fe6500c9ba51fa752b126b0806548129ff03397ad956446a7fcbf2210165cc
D sync11     12abc80e925934b97019428d8c68a974a4f55457087b912e2fbcab7bcee6e2f6
D practice12 5cad9ef162eb862726b21db1c595f27de1807e4ee176a0bf89e921de445598c0
```

Kiểm Node 24 stdin exit 0: 7/7 immutable của resume, dựng lại M và D từ các dòng `SHA  path` + LF với 59 SHA bất biến và 2 SHA trước/sau từng fix, so hai đầu từng cặp; 6 READY khớp owner, D và 17 SHA build → 3 FIXED worker9 sync-ui/recovery/controls (báo cáo tác giả 59/64/71 test, không cộng). Đổi đúng main và runtime003.test; 15 SHA, 5 D giữ nguyên. SHA và đường dẫn nguồn dùng chung bảng đã đối chiếu `G/fix/controls.md:35–78,86–106` (gồm build 6 file, M0→M2 và SHA mã sản phẩm); lịch sử hai SHA/D runtime tại `G/fix/sync-ui.md:22–31`, `recovery.md:22–33`, `controls.md:35–51`. `G/r2/a-review.md:1–7` worker10 và `a-qa.md:1–7` worker12 PASS M2 đúng SHA, không lấy làm số QA B.

```text
c3ed2689ef5e0168676c34d50cb8ff69ee746ce42e17dc4818455ce8dd2ad57e G/pr-merge-plan.json:13–28,40–49
3a08f0128f40aebd37f09ad635f8f31ef00788dc99210bdfac7371111fe0df8c G/resume-plan.json baseline
f60a5f19c5406f2aae11a887de5b039e7278f9f3e2c60258b7f232035fcb49d2 G/repair-plan.json
ba0409dd8d8b2e25df3a84828fcf901ccea09c4aa5b3a08497b1517dc60f84fc G/repair-r2-plan.json common/snapshot/owners/issues
e5ddbf3f9211c1c1c2fbaaea1871f3e0a090c0d8bdb92dd57d06260185c31618 G/fix/sync-ui.md
0dcccc448cb8d0d7be6d781b3b5cd13e82e3a0864010fefc62d6aab02fc9a00d G/fix/recovery.md
a4b10f584e9f89bc3b949dff530fc84903858ea15c25d54175bbb73940290889 G/fix/controls.md
9176117ba87ef819d7912e81d94daed39d931aed71aa026debe0af043c446261 G/r2/a-review.md
57d8f88350a2e40c9b369626653f4cf85511fdbe92ebd3d604a08f8061a791da G/r2/a-qa.md
8d35597fc6ba64ff8576f0d2139d4f72c00c98c6b099e052576386d79217af35 G/r1/b-review.md
56b68ea46ea1c4f3344f84d342961066bdc1bb351d7a5a41c75f264170add6e2 G/r1/b-qa.md
6d1a18ca447b49a42004e9be7a74d9a1b6f7e2b9961334bfbc305ed04cefa5e5 G/r1/a-qa.md
3c96f98a303666eea69d6a74d1c4d02bfc3fdd5deee7616c92487b39f6b06161 G/build/runtime.md
```

**Nguồn và giới hạn.** Tin cậy cao cho giao kèo local `boomba/app/CONTRACT.md:7–76`, `spec-001b/flows.md:41–59,84–170` D01–04, T10/20/22/28/37/42/44/45/47/52, B06–08, `gates/002/integration.md:33–53` mốc CRB-1. `app/start.mjs:25–77`, `server/index.mjs:31–149`, `client/sync.mjs:59–72`. HANDOFF client:5–13,22–34, server:10–16, next-001c/client:7–17, next-002/intent:9–22, drill:7–9 (SHA đã đối chiếu bảng G/build/runtime.md:33–54). Nhanh 0/1, lobby theo ghế chọn; D01 thay giữ hướng cũ, 003 ưu tiên không leave khi over, lượt mới qua menu. Không suy xác thực ghế, độ trễ, pixel, phím mặc định thực, reflow hay AT; không thử lại browser.

`G/r1/a-qa.md:39–53`, `G/r1/b-qa.md:43–47`, `G/build/runtime.md:33–54`: `docs/research/feature-evidence-matrix.md:20–35` và `gameplay-events-r4.md:7–48` chỉ hỗ trợ hình phòng, hướng/tia và mô tả mẫu; bản reports và ghi chú cùng clip không độc lập. Cường Trịnh đăng 28/05/2018 UTC+7, hai lượt cùng clip không cho thấy thao tác cứu; tai phan 12/06/2018 thiếu đoạn HUD qua 0. Ngày đăng không xác định bản hay ngày quay. Tin cậy thấp cho suy luật lịch sử; luật và quyền media UNKNOWN. Không thiếu nguồn kỹ thuật, không cần Muse tra Internet/YouTube cho gate này.

## P2 · tái hiện nguyên lỗi đo, không phải lệnh đã sửa

Đọc trước các đoạn đã kiểm của P1. Dưới đây ghép stdin từ fixture DOM của QA r1 và logic riêng; không dùng fixture tác giả. `start` nhận server qua tham số test để gọi tick thật bằng tay. HTTP thật, giữ JSON sau đọc, cố ý không chuyển abort xuống fetch để có thể trả muộn, cho phép thay state bằng snapshot cũ đã nhận. Interval/deadline phía client là tập callback thủ công. Chỉ mô phỏng click/submit mặc định nếu key chưa bị chặn. Đo writes của DOM, không dựng tiếng đọc. Phần sau assertion lỗi là **lịch dự kiến**, không phải số đo.

```bash
set -eo pipefail; {
sed -n '54,58p;60,62p;65,100p;111,119p' boomba/gates/003/r1/b-qa.md
cat <<'JS'
  w.setInterval=(f,ms)=>{check(ms===100&&!timers.size);timers.add(f);return f};w.clearInterval=f=>timers.delete(f);
  w.setTimeout=(f,ms)=>{const h={f,ms};deadlines.add(h);return h};w.clearTimeout=h=>deadlines.delete(h);
  t.hold=()=>{const g={in:Promise.withResolvers(),out:Promise.withResolvers()};gates.push(g);return t.next=g};
  w.fetch=async(path,opt)=>{
    const g=t.next;t.next=null;
    const c={path,body:JSON.parse(opt.body),signal:opt.signal};calls.push(c);busy++;
    try{
      const r=await fetch(app.url+path,{...opt,signal:undefined});c.http=r.status;c.raw=await r.json();
      g?.in.resolve(c);if(g&&await g.out.promise==='drop'){c.dropped=true;throw Error()}
      return {ok:r.ok,status:r.status,json:async()=>c.data=path==='/api/state'&&t.old?t.old:c.raw};
    }finally{busy--}
  };
  t.loads=0;t.steps=[];
  mount(d,w,async()=>{if(++t.loads===t.reject)throw Error();return {create,step:(s,a)=>{t.steps.push(a);return step(s,a)}}});
  check(t.clean()&&ui.status.attrs.role==='status');return t;
}
JS
sed -n '122,125p' boomba/gates/003/r1/b-qa.md
cat <<'JS'
import {createRooms} from './boomba/server/index.mjs';
import {create,step} from './boomba/core/index.mjs';
import {mock} from 'node:test';
let tick,busy=0,now=0;
const tabs=[],gates=[],app=await start({port:0,server:{createRooms(core){const r=createRooms(core);tick=r.tick;return {...r,tick(){}}}}});
const drain=async()=>{do{await new Promise(resolve=>setImmediate(resolve))}while(busy)};
const pulse=t=>{check(t.timers.size===1);[...t.timers][0]()};
const poll=async(...ts)=>{ts.forEach(pulse);await drain()};
const go=async(t,k)=>{t.go(k);await drain()};
const active=(t,k)=>t.d.activeElement===t.ui[k];
const enter=(t,rep=false)=>{const n=t.d.activeElement,allow=t.key('Enter',rep);if(allow){if(n===t.ui.code)t.ui.join.fire('submit',{preventDefault(){}});else n.click()}return allow};
const memberCalls=t=>t.calls.filter(c=>/\/(create|join)$/.test(c.path)).length;
async function held(A,B,lop){
  const pair=[A,B],orig=lop?['hostLobby','joinLobby']:['create','code'];
  const n=pair.map(memberCalls),k=lop?'back':'replay',p=lop?'lobby/':'';
  for(const t of pair){t.ui[k].focus();check(enter(t));check(t.clean())}
  await drain();if(lop)check(ack(A.last('leave'))&&ack(B.last('leave'))===false&&B.last('leave').http===409);else check(pair.every(t=>!t.of('leave').length));
  await sleep(410);
  for(const [i,t] of pair.entries())check(active(t,orig[i])&&!enter(t,true)&&t.clean()&&memberCalls(t)===n[i]&&t.key('Tab'));
  check(enter(A));await drain();check(memberCalls(A)===n[0]+1&&A.last(p+'create').http===200);
  B.ui.code.value=A.last(p+'create').data.room;
  check(!enter(B,true)&&B.ui.menu.shown&&memberCalls(B)===n[1]);check(enter(B));await drain();
  check(memberCalls(B)===n[1]+1&&B.last(p+'join').http===200);
  console.log(k,'410ms repeat 0/0 + prefilled 0; fresh 1/1');
}
async function refusal(A,lobby){
  const X=await tab(),u=X.ui,p=lobby?'lobby/':'',draft=' '+A.last(p+'create').data.room+' ';
  u.seat.value='0';u.code.value=draft;u[lobby?'joinLobby':'code'].focus();check(enter(X));await drain();
  check(X.calls.length===1&&X.last(p+'join').http===409&&active(X,'code')&&u.code.value===draft&&u.menu.shown&&u.code.attrs['aria-describedby'].includes('error')&&/không còn trống/.test(X.txt('error')));
  for(const lost of [false,true]){
    const g=X.hold(),origin=lobby?'hostLobby':'create';X.go(origin);const c=await g.in.promise;check(c.http===200);X.go('back');
    const warn=X.txt('error');check(X.clean()&&active(X,origin)&&/Chỉ dừng chờ trên máy này.*chưa xác nhận việc cấp phòng/.test(warn)&&c.signal.aborted);
    if(lost)X.go('local');g.out.resolve(lost?'drop':'ok');await drain();
    check(lost?c.dropped&&playing(X)&&!X.txt('error'):same(c.data,c.raw)&&!!c.data&&X.txt('error')===warn&&X.clean());
  }
  check(X.calls.length===3&&X.of(p+'create').length===2);await go(X,'back');console.log('409 + cancel',lobby,'draft/focus ok; 2 warnings; state/leave 0/0');
}
try{
  for(const host of [0,1]){
    stage='roster'+host;const A=await tab(),B=await tab(),ts=[A,B],seats=[host,1-host];
    ts.forEach((t,i)=>t.ui.seat.value=String(seats[i]));await go(A,'hostLobby');
    check(A.txt('status')===`Đang chờ · Ghế ${host} đã vào phòng`);A.ui.back.focus();
    B.ui.code.value=A.last('lobby/create').data.room;
    const g=B.hold();B.go('joinLobby');await g.in.promise;B.ui.ready.hidden=true;
    const initial=A.ui.status.writes;g.out.resolve();await drain();await poll(A);
    check(active(A,'back')&&A.ui.status.writes===initial+1&&A.txt('status')===`Đang chờ · Ghế ${1-host} đã vào phòng`);
    check(active(B,'status')&&B.txt('status')==='Đang chờ · Ghế 0 đã vào phòng. Ghế 1 đã vào phòng');
    const flags=[false,false];
    async function duplicate(){const base=ts.map(t=>[t.ui.status.writes,t.d.activeElement]);await poll(A,B);await poll(A,B);
      ts.forEach((t,i)=>check(wait(t,flags)&&t.ui.status.writes===base[i][0]&&t.d.activeElement===base[i][1]))}
    await duplicate();
    for(const i of [0,1])for(const on of [true,false]){
      const actor=ts[i],peer=ts[1-i],s=seats[i];actor.ui.ready.focus();peer.ui.back.focus();
      const n=ts.map(t=>t.ui.status.writes);flags[s]=on;
      const q=actor.hold();actor.go('ready');await q.in.promise;
      check(active(actor,'ready')&&actor.ui.ready.attrs['aria-disabled']==='true'&&!enter(actor,true));q.out.resolve();await drain();await poll(peer);
      check(ack(actor.last('ready'))&&active(actor,'ready')&&active(peer,'back')&&actor.ui.ready.attrs['aria-pressed']===String(on));
      ts.forEach((t,j)=>check(t.ui.status.writes===n[j]+1&&t.txt('status')===`Đang chờ · Ghế ${s} đã ${on?'':'hủy '}sẵn sàng`));await duplicate();
    }
    check(ts.every(t=>t.of('ready').length===2&&!t.of('input').length));console.log(stage,'peer entry 1; ready/cancel 8x1; duplicates 20x0; focus ok');
    if(!host)await refusal(A,true);
    if(host)await held(A,B,true);
    await go(A,'back');await poll(B);await go(B,'back');
  }
  stage='quick';const A=await tab(),B=await tab(),u=A.ui;
  await go(A,'create');B.ui.code.value=A.last('create').data.room;B.ui.code.focus();check(enter(B));await drain();await poll(A);check(pair(A,B));await refusal(A,false);
  A.key('Space');await poll(A);check(ack(A.last('input')));for(let i=0;i<17;i++)tick();await poll(A,B);
  check([A,B].every(t=>t.txt('status')===end));await held(A,B,false);await poll(A);check(pair(A,B));
  stage='visibility';mock.method(performance,'now',()=>now);
  for(let i=0;i<9;i++)tick();await poll(A);const old=A.snap();check(old.state.tick===9);tick();await poll(A);
  check(A.snap().state.tick===10&&playing(A)&&!!A.txt('hud'));A.key('KeyD');A.hide(true);
  const blank=()=>u.arena.hidden&&u.identity.hidden&&['clock','roster','hud'].every(k=>!A.txt(k));
  check(blank()&&!A.timers.size);const g=A.hold();A.hide(false);const c=await g.in.promise;
  check(blank()&&A.txt('status')==='Đang đồng bộ…'&&same(c.body,A.last('create').data)&&A.key('KeyD'));
  g.out.resolve();await drain();check(playing(A)&&!u.identity.hidden&&!!A.txt('hud'));A.key('KeyD',true);tick();await poll(A);check(!A.of('input').length);
  console.log(stage,'10 hidden + pending blank; 11 repeat 0');
  stage='stale';tick();A.key('KeyD');await poll(A);check(A.snap().state.tick===12&&ack(A.last('input'))&&A.last('input').body.seq===1);tick();
  const frame=t=>[...['clock','status','hud','roster'].map(t.txt),t.ui.arena.ops.length,t.ui.arena.width,t.ui.arena.height];
  const base=frame(A);A.old=old;
  for(let i=1;i<=49;i++){now=i*100;await poll(A);check(A.snap().state.tick===9&&same(frame(A),base)&&u.retry.hidden)}
  A.old=null;now=4999;check(u.retry.hidden&&A.deadlines.size===1);const late=A.hold();now=5000;pulse(A);const l=await late.in.promise;
  check(l.signal.aborted&&l.raw.state.tick===13&&u.retry.shown&&/đã cũ/.test(A.txt('status'))&&!A.timers.size&&u.arena.hidden);
  const locked=frame(A);now=6000;check(A.key('KeyD',false,u.arena));now=8000;late.out.resolve();await drain();
  check(l.data===l.raw&&same(frame(A),locked)&&u.retry.shown&&A.of('input').length===1);
  const n=A.calls.length;await go(A,'retry');check(A.calls.length===n+1&&A.last('state')===A.calls[n]&&same(A.calls[n].body,c.body)&&playing(A));
  A.key('KeyD',true);tick();await poll(A);check(A.of('input').length===1);A.key('KeyD');tick();await poll(A);
  check(same(A.of('input').map(x=>x.body.seq),[1,2])&&ack(A.last('input')));mock.restoreAll();console.log(stage,'49x9, 4999 open, 5000 aborted, 6000 key ignored, 8000 delivered 13 locked, state only, seq 1/2');
  await go(A,'back');await poll(B);await go(B,'back');
  stage='replay';const L=await tab();L.reject=2;await go(L,'local');L.key('Space');for(let i=0;i<17;i++)pulse(L);
  const f=frame(L);check(L.txt('status')===end&&L.steps.length===17&&L.ui.arena.ops.some(o=>o[1]==='×'));await go(L,'replay');
  check(L.loads===2&&same(f,frame(L))&&L.ui.arena.shown&&L.ui.replay.shown&&L.ui.back.shown&&active(L,'replay')&&/Không thể chơi lại/.test(L.txt('error'))&&!L.timers.size);
  check(L.key('KeyD',false,L.ui.arena));await go(L,'replay');check(playing(L)&&!L.txt('error')&&/Nhịp 0\//.test(L.txt('clock')));L.key('Space',true);pulse(L);
  check(same(L.steps.at(-1),['idle','idle'])&&!L.calls.length);await go(L,'back');check(L.clean());console.log(stage,'17 kept, reject 2, load 3 tick 0 then idle/idle');
}catch(e){console.log('failed',stage,checks,e.stack.split('\n').slice(1,4));process.exitCode=1}
finally{mock.restoreAll();for(const g of gates)g.out.resolve();for(const t of tabs)t.w.fire('pagehide');try{await drain()}finally{await app.close()}}
check(tabs.every(t=>!t.timers.size&&!t.deadlines.size));console.log('tabs checks POST busy',tabs.length,checks,tabs.reduce((n,t)=>n+t.calls.length,0),busy);
JS
} | timeout 60s node --input-type=module -
```

## 003-qa-b-v2 · worker8 · 2026-12-27 · PASS · READ/PROPOSE

QA-B độc lập runtime9/HUD10/practice12 trên M2 dòng 1. Cả ba phép đo **mới** exit 0, đã dọn sạch. Đóng blocker bộ đếm QA8 và xác nhận 01–06 cùng hai alias bên dưới; không còn finding mở trong phạm vi B. Không ký A, review B, sync, recheck hay tích hợp. Dòng 2–210 chỉ là lịch sử, kể cả trace dở và kết luận BLOCKED.

- Quyền: `G/qa-pr-plan-v2.json:3–49`, SHA-256 `5c26a8f5e5e565e4e0c67b1cd29d7f4d021e9f52fc1342784576927e76fdca6e` (G = `boomba/gates/003`). Chỉ đổi dòng 1 và nối phụ lục này trong `G/r2/b-qa.md`.
- Dòng 1 cũ: `BLOCKED 70bcc7952bf3f3d035b24d7ad407b8f71959ed2e270cc6de0a119ea3a6eb734f`. SHA-256 cũ `3f44a5bb17e46ca6a5e0e2449cfa57f27cba8dd73cf0bbffa513e037cca3d728` = băm dòng cũ + LF + byte dòng 2–210 gồm LF cuối (riêng phần 2–210: `c9baed903a16b569b6a25381d3a32ccdd7396a73e6b87935b371b204a97000f1`).
- Kiểm từ gốc với `set -eo pipefail`: `find` + `LC_ALL=C sort -z` + `xargs -0 sha256sum | sha256sum` theo `G/repair-r2-plan.json:snapshot` M/I, `sha256sum` build/r1 theo H, `G/manifest.json:prior_gates` và `baseline.frozen_command` của v2. 146 file thường = 61 + 59 + 26, không liên kết. M2/I/H/59 đo khớp cả bốn SHA :51–54; frozen 141 `f6ca3b91644331ce4f3ca1a59f8767b992ff20b14368824bd4181ab2ef2dae0e`. Cùng pipeline cho toàn bộ `boomba` trừ đúng `G/r2/b-qa.md`: 145 file `a9fa48a02e2015a4d61d712853d46a0939a39661cf23891ed902f945ea4afd38`. Ba PASS M2 đầu vào `G/r2/{a-review,a-qa,b-review}.md:1–3` (10/12/7), không đo lại. Bốn SHA `blocked_before_sha256` khớp trước ghi.

### Kết quả đo mới · Node v24.22.1 · mỗi phép một lần

1. Lệnh suite nguyên :9, cùng SHA glob `e23bf9795311782539e72612dcf7d556f539b872a61c237b7e6f9ea5e8aab2ab` → pipeline **0/0**, 5 suites, **108/108**, fail/skipped/todo/cancelled **0/0/0/0**, 1801.87303 ms.
2. Lệnh P1 nguyên :10, duy nhất fence JS `G/r1/b-qa.md:53–216` (file SHA :76) → pipeline **0/0/0**, **done=6, checks=525, bad=[]**. Lũy kế lobby 238, D01 242, bomb/over 251, fresh 258, practice/local 290, CRB-1 520. Hai ghế đúng hướng seq 1, bom seq 2, HUD ngòi/tia, tab chậm cùng kết thúc, leave khi over 0, lượt mới seq 1 (:127–175). Ghế 1 trái ×3 sống k=3, khung 17, reset khi vào local, replay tick 0, không thêm POST (:176–187). CRB-1 (:188–198): giữ join 200 rồi back và thả → log khách đúng `[POST /api/join, POST /api/leave]`, **1 leave** khớp phòng/ghế, **ACK 200 `{ok:true}`**, sau 339.8 ms **0 state**, peer 200 **closed/null**, dừng poll. `finally` thả gate, pagehide, xóa interval/deadline, đóng app (:212–215).
3. P2 lệnh bên dưới → pipeline **0/0**. **9 tab, 1388 check, 166 POST, busy 0**; `finally` restore mock, thả gate, pagehide, drain, đóng app, xác nhận mọi tab 0 interval/deadline (:205–207). Không cộng check của hai probe vào 108 test.

### Delta theo lượt · đối chiếu :35–44, số mới, owner runtime9

| ID | Bằng chứng và kết quả |
|---|---|
| B-REVIEW-003-01 | P2 :124–136,176–179. Nhanh: trước replay A có **1 input bomb ACK**, 17 tick → cả hai over, leave 0/0. Enter replay → menu, focus create/code. Sau 410 ms repeat tạo/join **0/0**, Tab không chặn; mốc calls A/B **6/3**. Khách nhập sẵn rồi repeat thêm **0**; Enter mới **+1/+1**, 200/200. Không xóa log cũ. |
| B-QA-003-2 → 01 | P2 back lobby cùng lịch: leave chủ ACK 200, khách 409 (không tính ACK), focus hostLobby/joinLobby, repeat 410 ms **0/0**, Tab qua, mốc **20/19**, repeat nhập sẵn **0**, mới **+1/+1** 200/200. P1 :202–209 back chủ, 410 + 240 ms: thêm **0** create, menu hiện, create trước 200. |
| B-REVIEW-003-02 | P2 :188–198. Tick 12 **+1** input ACK seq 1. 100…4900 ms đưa **49 × tick 9**, khung 12 không đổi; 4999 ms còn chơi, retry ẩn, 1 deadline. 5000 ms poll state 200 tick 13 bị abort, báo cũ, sân ẩn, retry hiện, 0 interval. 6000 ms KeyD không nhận; thả 13 lúc 8000 ms, đã đọc JSON nhưng vẫn khóa, khung không đổi, **+0** input. Retry **+1 state duy nhất** cùng phòng/ghế, tick 13 chơi lại, input **+0**. Repeat **+0**, nhấn mới **+1**. Tổng lượt mới A/B **2/0**, seq **[1,2]**, ACK **[true,true]**. |
| B-REVIEW-003-03 | P2 :180–187. Tick 10 ẩn khi có KeyD → dừng poll; khi ẩn và lúc hiện còn giữ state cùng ghế: sân/identity ẩn, clock/roster/HUD trống; đang đồng bộ không nhận phím. Thả → hiện lại, repeat và tick **11**: delta input A/B **0/0** từ mốc 6/3, không tính bom lượt trước. |
| B-REVIEW-003-04 | P2 :137–148,172,177. Mỗi chế độ lobby và nhanh: **1 join 409** giữ nguyên draft có khoảng trắng, focus code, liên kết error; **2 create** đã 200 nhưng hủy chờ, cả hai abort và cảnh báo chỉ dừng cục bộ/chưa xác nhận cấp phòng, focus gốc. Thả muộn giữ cảnh báo; mất phản hồi muộn không ghi lỗi lên local mới. Mỗi chế độ state/leave **0/0**. |
| B-REVIEW-003-05 | P2 :200–204. Local bom 17 bước, over có ×. Load 2 reject: giữ chữ và khung, sân/replay/back hiện, focus replay, có thông báo, 0 interval, không nhận KeyD. Load 3 phục hồi tick 0, xóa lỗi, Space repeat → idle/idle, **0 POST**, back sạch. |
| B-REVIEW-003-06 | P2 :150–171. Chủ/khách **0/1**: occupancy **+1/+1**; **1/0**: **+1/+1**. Chủ nhận câu ghế mới, khách một câu đủ hai ghế sau dòng đồng bộ; focus back/status. Trong **từng phòng**, chủ bật, chủ hủy, khách bật, khách hủy: mỗi lần delta status **+1/+1** đúng ghế và câu, tức **8×1**; sau occupancy và sau mỗi lần đổi, 2 poll trùng × 2 tab, tổng **20×0** ghi, focus không đổi. Mỗi tab 2 ready, 0 input. |
| B-QA-003-1 → 06 | P1 :134–142,199–201 chủ 1 bật → khách 0 `announce=true`, delta status **1**, roster live false. P2 hai cấu hình trên: đang giữ ACK, actor focus ready, `aria-disabled=true`, repeat bị chặn; ACK xong `aria-pressed` đúng bật/hủy, focus ready/back ở actor/peer. Đếm ghi DOM, không suy ra tiếng đọc. |

### Tái hiện P2 v2 · chỉ biến đổi stdin

Từ gốc, dùng lại các lát P1 :91,110 và P2 :93–108,112–207 (số dòng cũ, chỉ số Python bắt đầu từ 1 nhờ phần tử đệm). Trong `held` chốt riêng từng tab ngay trước :131; :178 giữ nguyên đối chứng ACK. Lọc cả count, last/ACK, seq :186–198 theo mốc mới. Giữ state đầu khách sau khi thả join để đo từ lúc đã ghi “Đang đồng bộ…”, không đặt `ready.hidden`. SHA-256 stdin Node gồm LF cuối `aba489db00012d62f953565a1969cc421477be5ded89a50844c4940b7c952de2`.

```bash
set -eo pipefail; python3 -B - <<'PY' | timeout 60s node --input-type=module -
from pathlib import Path
from hashlib import sha256
import sys
G=Path('boomba/gates/003')
r=['']+(G/'r1/b-qa.md').read_text().splitlines(); b=['']+(G/'r2/b-qa.md').read_text().splitlines()
b[131]="  for(const t of pair)t.mark=t.calls.length;console.log(k,'marks',A.mark,B.mark);\n"+b[131]
b[155]="    const g=B.hold();B.go('joinLobby');await g.in.promise;const first=B.hold();g.out.resolve();const state=await first.in.promise;"
b[156]="    check(state.path==='/api/state'&&state.http===200&&B.of('state').length===1&&B.txt('status')==='Đang đồng bộ…');const initial=A.ui.status.writes,guest=B.ui.status.writes;first.out.resolve();await drain();await poll(A);"
b[158]+="check(B.ui.status.writes===guest+1);console.log(stage,'occupancy',A.ui.status.writes-initial,B.ui.status.writes-guest);"
b[178]+="check(A.last('input').body.action==='bomb'&&A.of('input').length===1);"
b[186]="  const inputs=t=>t.calls.slice(t.mark).filter(x=>x.path==='/api/input');\n"+b[186]+"check(A.snap().state.tick===11&&!inputs(B).length);"
for i in range(186,199):
    b[i]=b[i].replace("A.of('input')","inputs(A)").replace("A.last('input')","inputs(A).at(-1)")
b[188]+="check(inputs(A).length===1);"
b[192]=b[192].replace('check(u.retry.hidden','check(playing(A)&&same(frame(A),base)&&u.retry.hidden')
b[193]+="check(l.path==='/api/state'&&l.http===200&&inputs(A).length===1);"
b[195]+="check(!A.timers.size&&u.arena.hidden);"
b[196]+="check(inputs(A).length===1&&A.snap().state.tick===13);"
b[198]+="check(!inputs(B).length);console.log('new input A/B',inputs(A).length,inputs(B).length,'seq',inputs(A).map(x=>x.body.seq),'ack',inputs(A).map(ack));"
b[204]+="check(L.loads===3);"
s='\n'.join(r[54:59]+r[60:63]+r[65:101]+r[111:120]+b[93:109]+r[122:126]+b[112:208])+'\n'
print('P2 sha256',sha256(s.encode()).hexdigest(),file=sys.stderr);print(s,end='')
PY
```

**Giới hạn và chuyển tiếp.** FALLBACK DOM/Canvas và thao tác phím mô phỏng, GET HTML, mount, HTTP thật `127.0.0.1:0` (`boomba/app/start.mjs:51–68`), core thật. P1 interval thật; P2 tick thủ công, mock đồng hồ và giữ/thay phản hồi như :87. Độ tin cậy cao cho các delta trong fixture; không xác nhận browser, AT, pixel, mạng ngoài hay độ trễ thực. Không thiếu nguồn kỹ thuật, không cần Muse tra Internet/YouTube. Muse kiểm chuỗi và SHA rồi giao task 2 recheck runtime9 độc lập theo v2.
