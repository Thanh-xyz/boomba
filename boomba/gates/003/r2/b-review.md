PASS 70bcc7952bf3f3d035b24d7ad407b8f71959ed2e270cc6de0a119ea3a6eb734f

**review-b-003-r2 · worker7 · 2026-12-26 · READ/PROPOSE**. Gate độc lập, chỉ B: runtime worker9, HUD worker10, practice worker12. Không ký A/server. Không sửa sản phẩm; file duy nhất được tạo là báo cáo này. Đầu vào ba biên bản FIXED: `fix/sync-ui.md` SHA-256 `e5ddbf3f9211c1c1c2fbaaea1871f3e0a090c0d8bdb92dd57d06260185c31618`, `fix/recovery.md` `0dcccc448cb8d0d7be6d781b3b5cd13e82e3a0864010fefc62d6aab02fc9a00d`, `fix/controls.md` `a4b10f584e9f89bc3b949dff530fc84903858ea15c25d54175bbb73940290889`. Chuỗi đầu vào đúng; kết luận tác giả không được dùng thay phép đo review.

## Kết quả và ID

| ID | Test/probe | Thực tế đo được | Trạng thái |
|---|---|---|---|
| B-REVIEW-003-01 | `runtime003.test.mjs:631–642,660–678`; P2 Enter mặc định mô phỏng | Repeat bị prevent; giữ menu, không POST create/join thêm; lần Enter mới được xử lý. Không phải native browser. | Đạt phép đo DOM |
| B-REVIEW-003-02 | `runtime003.test.mjs:335–441`; P2 | 49 tick lùi mỗi 100 ms giữ tick 12; poll mốc 5000 ms bị abort, retry hiện, KeyD và poll trả tick 13 muộn không tạo input/paint; waiting hợp lệ >5 s không timeout. | Đạt |
| B-REVIEW-003-03 | `runtime003.test.mjs:443–481`; P2 | Ẩn tab xóa/ẩn sân, identity, clock, roster, HUD; poll cũ và tick lùi không hiện lại; chỉ snapshot hợp lệ mới xác nhận lại trước input. | Đạt |
| B-REVIEW-003-04 | `runtime003.test.mjs:483–553`; P2 | Nhanh và lobby: 409 giữ nguyên draft/focus, không lộ nội dung lỗi; bỏ create báo chưa xác nhận phía server, phản hồi muộn không state/leave và không ghi đè lượt mới. | Đạt |
| B-REVIEW-003-05 | `runtime003.test.mjs:555–600`; P2 | `loadCore` reject khi replay giữ frame/HUD/clock và kết quả chưa xác định; lỗi hiện rõ; vẫn replay hoặc menu được, không nhận input. | Đạt |
| B-REVIEW-003-06 | `runtime003.test.mjs:710–790`; P2 announce | Hai cấu hình chủ 0/chủ 1: thông báo ghế vào, ready và hủy đúng một lần ở hai tab; poll trùng không lặp thông báo có nghĩa; giữ focus. P2 riêng xác nhận occupancy hai phía một lần, duplicate 0. | Đạt phép đo DOM |
| B-QA-003-1 | `runtime003.test.mjs:710–790`; P2 announce | Cả hai chiều ready/hủy: một thông báo cho mỗi đổi ở mỗi tab, không ghi trước ACK, không lặp khi poll trùng; focus ready/back được giữ. | Đạt phép đo DOM |
| B-QA-003-2 | `runtime003.test.mjs:644–708`; P2 Enter | Enter qua back lobby, repeat 410/820 ms không tạo/join/khởi động; click/Enter mới, Tab, Enter trận và luyện tiếp tục hoạt động. | Đạt phép đo DOM |

**P3 còn blocker:** fixture riêng đã import `create,step` trực tiếp, không `Function`; `projectRoom` xác nhận T18 seat 0 waiting/locked, `resultView` xác nhận S08 khóa input và unknown khi K03 tắt. Nhưng B02 trong probe này chỉ kiểm fixture dữ liệu ACK/seq tĩnh, không đưa ACK cũ qua runtime/mount đang có lệnh mới. Vì vậy không đo được assertion quan trọng “ACK seq 4 muộn không mở khóa seq 5/không đổi state” độc lập với regression suite; không lấy test của tác giả hoặc fixture tĩnh làm bằng chứng thay thế. Đây là blocker chứng cứ, chưa phải finding sản phẩm mới.

## Lệnh và snapshot

Node v24.22.1. `set -eo pipefail; timeout 60s node --test boomba/client/test/*.test.mjs` → exit 0, **71 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo**. Gồm 55 ca gốc (14 client, trong đó 3 CRB-1; 8 runtime; 9 HUD; 10 practice; 14 sync) và 16 regression. K03 off được kiểm tại runtime result và sync tests; không đổi oracle.

- P1 `timeout 60s node --input-type=module -` → exit 0: `start({port:0})`, hai `mount` độc lập, 8 HTTP POST loopback; create/join thật, input seq 1, leave và state peer `closed`; app/mount dọn trong `finally`. Hai harness trước đó dừng do lỗi harness (destructure sai; sau đó sai phím ghế 1), không tính là số đo; lần cuối dùng Enter ghế 1 đạt.
- P2 `timeout 60s node --input-type=module -` → đo 01–05 và hai alias trong DOM mô phỏng. Probe announce độc lập cùng lệnh → host 0 và host 1, mỗi tab một thông báo occupancy, duplicate 0. Focus/ready/hủy được đo trong suite DOM, không phải accessibility tree thật.
- P3 `timeout 60s node --input-type=module -` → exit 0 cho fixture tĩnh đã nêu; B02 runtime ACK assertion còn thiếu nên gate không PASS.

M trước = sau = M2 `70bcc7952bf3f3d035b24d7ad407b8f71959ed2e270cc6de0a119ea3a6eb734f`, 61 file. I trước = sau `df5f8820f00d859eb07570f640cb6961e4d79c2ad2bde8100a5b236974bcab35`; H trước = sau `01c64941e4262523581a15de26bf3450bbc528522917a50fa3292dc764741ffe`. D runtime `1ce29a30943e220c4d7220c3eacec0a5fa8fbbe083c36dd011a13975639ea101`; D HUD `03fe6500c9ba51fa752b126b0806548129ff03397ad956446a7fcbf2210165cc`; D practice `5cad9ef162eb862726b21db1c595f27de1807e4ee176a0bf89e921de445598c0`. Runtime/HUD/practice D và SHA file khớp `fix/controls.md:61–79`; 17 SHA B/R2 cùng 61 file đúng M2. Lệnh practice: `sha256sum boomba/client/practice.mjs boomba/client/test/practice.test.mjs | sha256sum` → hash trên.

### Nguồn local · SHA-256 byte nguồn

`repair-plan.json` `f60a5f19c5406f2aae11a887de5b039e7278f9f3e2c60258b7f232035fcb49d2`; `repair-r2-plan.json` `ba0409dd8d8b2e25df3a84828fcf901ccea09c4aa5b3a08497b1517dc60f84fc`; `r1/b-review.md` `8d35597fc6ba64ff8576f0d2139d4f72c00c98c6b099e052576386d79217af35`; `r1/b-qa.md` `56b68ea46ea1c4f3344f84d342961066bdc1bb351d7a5a41c75f264170add6e2`; `app/CONTRACT.md` `8ae793c9400b74db5f5025d61c77d1c379b29a6edd6eeac2adb878eb988c4e5b`; `spec-001b/flows.md` `1243da45e43242180bf8d09f6fe535e5f29e841644d483726a608588e21e1e71`; `client/main.mjs` `f77dd5fecc6bfc0b9dc26f34f7336706d2ba4c8064f30fe8b142ce9e311ffc85`; `client/test/runtime003.test.mjs` `f1ff8dd2c99920d28d581f7a80304b5887649ed087c0a783ae68880290b74660`.

Nguồn kỹ thuật local là CONTRACT 003 và flows D01–D04/T10/T18/T20/T22/T44/T47/T52/B02/S08. Tài liệu nghiên cứu r1 mô tả mẫu gián đoạn; report trùng không phải nguồn độc lập, mốc đăng không xác nhận phiên bản, quyền media và luật lịch sử UNKNOWN. Không cần Muse tra Internet/YouTube cho gate kỹ thuật này.

**Giới hạn/rủi ro:** probe P1 dùng HTTP server thật loopback nhưng DOM/Canvas và event dispatch mô phỏng; P2 DOM mô phỏng, không phải browser/AT. Không đo native default action hay screen reader thật; không retry hạ tầng browser. K03 vẫn tắt. Không có finding sản phẩm mới; blocker là thiếu phép đo P3 B02 qua runtime.

**Bước tiếp:** gate độc lập mới cần đo B02 ACK cũ qua mount/runtime (seq 4 muộn khi seq 5 đang chờ, 0 mở khóa/đổi state) trước khi xem xét PASS. Muse chuyển orchestrator; không tự mở vòng sửa.

## Phụ lục B02 · 003-b02-mount · worker7 · 2026-12-27 · READ/PROPOSE

**PASS review B trên M2.** Đã bù duy nhất P3 B02 của runtime worker9. Blocker ở dòng 18, 26, 36, 38 là lịch sử, không phải finding mở. Giữ kết quả trước cho 01–06, hai alias, T18, S08, P1/P2 và suite trên đúng M2; không chạy lại. Không ký QA, A/server hay tích hợp. Chỉ sửa `boomba/gates/003/r2/b-review.md`. Đây là một gate với một lần bổ sung, không phải hai phiếu PASS.

**Bảo toàn bản cũ:** dòng 1 cũ là `BLOCKED 70bcc7952bf3f3d035b24d7ad407b8f71959ed2e270cc6de0a119ea3a6eb734f`. SHA-256 nguyên 7214 byte cũ `57f467bdcf170c2497ede3b24600649b4e8da1e114e7059d4d2a82e7bdae6b2a` khớp trước patch. Khôi phục trong RAM bằng cách ghép dòng cũ + LF với nguyên byte dòng 2–38 (gồm LF cuối dòng 38); bỏ từ dòng trống 39 trở đi. Dòng 1 hiện hành là verdict cuối.

### Quan sát trực tiếp · 1 probe độc lập đạt, exit 0

Node v24.22.1, 1 pass, 0 fail/skip/todo/cancel; 0 suite chạy mới. `C` tạo nhanh ghế 0; `Sn` là POST state nhận tick n; `In` là POST input seq n; `An` đánh dấu runtime đọc JSON ACK của đúng promise n (không thêm seq vào ACK); `X` là abort theo ms từ lúc gửi; `R` là POST state khi retry, trả lại tick 4 cũ làm đối chứng mốc tick. Trace đã assert toàn chuỗi, viết gọn đoạn liên tiếp:

```text
C S0 S1 I1 A1 S2 I2 A2 S3 I3 A3 S4 I4 S5 … S53 X4@5000 R S54 S55 S56 I5 A4 S57 A5 S58 S59 I6 A6 S60
POST 69 = 1 create + 62 state + 6 input; draws 61
```

- **T43:** KeyD mới + poll 100 ms cho từng lệnh 1–4. Sau 4999 ms của I4, còn chờ ở tick 53. Đúng 5000 ms, abort 4 nhưng promise fetch chưa resolve; 0 timer, ẩn sân, xóa clock/HUD, cảnh báo chưa rõ, focus retry. Phím bị bỏ và 100 ms không có POST.
- **T45 → T24:** retry chỉ state đúng cặp ban đầu, không nhận phím khi đang kiểm lại. Tick 4 lùi không vẽ/mở sân. Tick 54 hợp lệ khôi phục ghế 0 và focus sân; đến tick 55 vẫn chỉ 4 input. KeyA mới + S56 mới có I5 `left`; số 4 xuất hiện đúng một lần.
- **B02:** giữ promise 5. Dù signal 4 đã abort, transport chủ động resolve promise 4 thành response có `json()` trả `{ok:true}`. Kiểm `.then` fulfilled, đúng 1 lần runtime gọi `json()`, `await` promise và flush qua `setImmediate`. Trước/sau A4: 57 lần vẽ, cùng lệnh Canvas, kích thước, focus, clock nhịp 56/600, roster, HUD `Bom: 1 · Ngòi (nhịp): 15 · Tia: 0 ô · Đồ ◆: 1`, status, retry, hint `Đang gửi lệnh…`; không thêm POST, còn timer poll và hạn I5, promise 5 vẫn chưa đọc/resolve/abort. KeyD mới báo `Lệnh trước đang gửi. Hãy nhấn lại sau.`; S57 đổi frame và HUD từ snapshot core, **0 seq 6**.
- **Đối chứng:** A5 đổi hint thành `Máy chủ đã nhận lệnh.` nhưng không vẽ/đổi sân, tick 57, HUD hay roster. S58 không phát phím bận đã bỏ. KeyD mới + S59 gửi đúng một I6 `right`; A6, S60 vẫn tổng 6 input. Không suy tác dụng lệnh từ poll.

### Tái hiện từ gốc repo · stdin tĩnh

```bash
set -eo pipefail; timeout 60s node --input-type=module - <<'JS'
import a from 'node:assert/strict';
import {mount} from './boomba/client/main.mjs';
import {create,step} from './boomba/core/index.mjs';
const flush=()=>new Promise(r=>setImmediate(r)), eq=a.deepStrictEqual;
const events=()=>{const m=new Map(); return {
  addEventListener(k,f){m.set(k,f)}, emit(k,e){m.get(k)?.(e)}
}};
const nodes=new Map(), doc={...events(),hidden:false,visibilityState:'visible',
  createElement:id=>({...events(),id,ownerDocument:doc,hidden:false,textContent:'',
    setAttribute(){},appendChild(){},focus(){doc.activeElement?.emit('blur');doc.activeElement=this}}),
  getElementById:id=>{if(!nodes.has(id))nodes.set(id,doc.createElement(id));return nodes.get(id)}};
const $=doc.getElementById, arena=$('arena'), ctx={}; let draws=0, frame=[];
for(const k of ['fillRect','beginPath','arc','fill','fillText'])ctx[k]=(...xs)=>frame.push([k,ctx.fillStyle,...xs]);
arena.getContext=()=>{draws++;frame=[];return ctx};
const board=()=>JSON.stringify([draws,frame,arena.width,arena.height,doc.activeElement.id,
  ...'arena clock status hud roster retry match error'.split(' ').map(k=>[$(k).hidden,$(k).textContent])]);
const hint=()=>$('hint').textContent, busy='Đang gửi lệnh…', accepted='Máy chủ đã nhận lệnh.';
const timers=new Set(), real=globalThis.performance; let now=0;
function schedule(f,ms,repeat){const t={f,at:now+ms,period:repeat?ms:0};timers.add(t);return t}
async function advance(ms){const end=now+ms;for(;;){
  const t=[...timers].sort((x,y)=>x.at-y.at||x.period-y.period)[0];
  if(!t||t.at>end)break;
  now=t.at;if(t.period)t.at+=t.period;else timers.delete(t);t.f();await flush();
}now=end;await flush()}
let state=create(1),old,hold=false,retry;
const member={room:String(1),seat:0}, trace=[], inputs=[], requests=[], ack={ok:true};
const response=data=>({ok:true,json:async()=>structuredClone(data)});
const win={...events(),setTimeout:(f,m)=>schedule(f,m,false),setInterval:(f,m)=>schedule(f,m,true),
  clearInterval:t=>timers.delete(t),clearTimeout:t=>timers.delete(t),
  fetch(path,{method,body,signal}){
    const b=JSON.parse(body), route=path.slice(5);
    requests.push([route,method==='POST'&&path.startsWith('/api/')&&(route==='create'?
      body==='{}':b.room===member.room&&b.seat===0&&Object.keys(b).sort().join()===
      (route==='input'?'action,room,seat,seq':'room,seat'))]);
    if(route==='create'){trace.push('C');return Promise.resolve(response(member))}
    const q={...Promise.withResolvers(),signal,at:now,read:0,done:false};
    if(route==='state'){
      if(hold){hold=false;retry=q;trace.push('R');return q.promise}
      if(trace.length>1)state=step(state,['idle',state.tick===54?'bomb':'idle']);
      if(state.tick===4)old=state;
      trace.push('S'+state.tick);return Promise.resolve(response({status:'play',state}));
    }
    if(route!=='input')throw Error('unexpected route');
    inputs.push([b.seq,b.action,q]);trace.push('I'+b.seq);
    signal.addEventListener('abort',()=>trace.push('X'+b.seq+'@'+(now-q.at)));
    q.promise.then(()=>{q.done=true});return q.promise;
  }};
function key(code,expected=true){let used=false;
  win.emit('keydown',{target:doc.activeElement,code,repeat:false,preventDefault(){used=true}});eq(used,expected)}
function count(n){eq(inputs.map(x=>x[0]),Array.from({length:n},(_,i)=>i+1))}
function live(t){eq([state.tick,arena.hidden,doc.activeElement===arena,$('retry').hidden],[t,false,true,true]);
  a($('clock').textContent.endsWith(`Nhịp ${t}/600`));a.match($('roster').textContent,/Ghế 0 .*\(bạn\)/);a($('hud').textContent)}
async function reply(n){const q=inputs[n-1][2],before=board(),size=requests.length;
  eq([q.done,q.read,q.signal.aborted],[false,0,n===4]);
  q.resolve({ok:true,json:async()=>{q.read++;trace.push('A'+n);return ack}});
  await q.promise;await flush();eq([q.done,q.read,requests.length],[true,1,size]);
  a(board()===before);eq(hint(),n===4?busy:accepted);
}
try{
  globalThis.performance={now:()=>now};mount(doc,win);$('create').emit('click');await flush();live(0);
  for(let n=1;n<=4;n++){key('KeyD');count(n-1);await advance(100);live(n);count(n);
    eq(inputs[n-1][1],'right');eq(hint(),busy);if(n<4)await reply(n)}
  const four=inputs[3][2];await advance(4999);live(53);eq(now-four.at,4999);eq(four.signal.aborted,false);eq(hint(),busy);
  await advance(1);count(4);eq([now-four.at,four.signal.aborted,four.done,timers.size],[5000,true,false,0]);
  eq([arena.hidden,$('clock').textContent,$('hud').textContent,$('retry').hidden,doc.activeElement.id],[true,'','',false,'retry']);
  a.match(hint(),/Chưa rõ/);const size=requests.length,paints=draws;key('KeyA',false);await advance(100);eq(requests.length,size);
  hold=true;$('retry').emit('click');await flush();key('KeyA',false);eq(requests.slice(size),[['state',true]]);
  retry.resolve(response({status:'play',state:old}));await flush();eq([draws,arena.hidden],[paints,true]);count(4);
  await advance(100);live(54);await advance(100);live(55);count(4);eq(requests.slice(size),Array(3).fill(['state',true]));
  key('KeyA');count(4);await advance(100);live(56);count(5);eq(inputs[4][1],'left');eq(hint(),busy);
  const five=inputs[4][2], image=JSON.stringify(frame),hud=$('hud').textContent,watch=[...timers];
  eq([five.done,five.signal.aborted,watch.length],[false,false,2]);await reply(4);live(56);count(5);
  a(watch.every(t=>timers.has(t)));eq([five.done,five.signal.aborted,five.read],[false,false,0]);
  console.log('A4 resolved+read+flushed; draws',draws,'tick',state.tick,hud,hint());
  key('KeyD');a.match(hint(),/Lệnh trước đang gửi/);await advance(100);live(57);count(5);
  a(JSON.stringify(frame)!==image);a($('hud').textContent!==hud);eq(five.done,false);
  console.log('pending 5 tick',state.tick,'seq6=0',hint());await reply(5);live(57);count(5);
  await advance(100);live(58);count(5);key('KeyD');count(5);await advance(100);live(59);count(6);eq(inputs[5][1],'right');
  await reply(6);await advance(100);live(60);count(6);a(requests.every(x=>x[1]));
  const expected=['C','S0'];for(let i=1;i<=53;i++){expected.push('S'+i);if(i<=4)expected.push('I'+i);if(i<4)expected.push('A'+i)}
  eq(trace,expected.concat('X4@5000 R S54 S55 S56 I5 A4 S57 A5 S58 S59 I6 A6 S60'.split(' ')));
  eq(requests.length,69);console.log(trace.join(' '),'POST',requests.length,'draws',draws);
}finally{try{doc.hidden=true;doc.emit('visibilitychange');await flush()}finally{timers.clear();nodes.clear();globalThis.performance=real}}
JS
```

### Đầu vào, kiểm tra và giới hạn

- `G = boomba/gates/003`. SHA-256 byte: `G/pr-merge-plan.json:13–38` `c3ed2689ef5e0168676c34d50cb8ff69ee746ce42e17dc4818455ce8dd2ad57e`; `G/resume-plan.json:11–33` `3a08f0128f40aebd37f09ad635f8f31ef00788dc99210bdfac7371111fe0df8c`. `G/repair-r2-plan.json:11–50`, `boomba/app/CONTRACT.md:7–26,49,59,76`, `boomba/spec-001b/flows.md:49–53,112,136–138,164`, `boomba/client/main.mjs:19–125,208–233,282–296,343–428,484–508,554–556`: SHA dòng 32. `boomba/core/index.mjs:24–32,107–129` `5c1b21bd08d27c43e03765c8bb4eea2cde2515ac7b7306383d698e00d2ad5210`; `boomba/next-002/intent/intent.mjs:15–46` `817ed62af1a6dc91c401388f38deeff8b13fc3bed7cfdb928deb6dd575021383`. SHA `client/hud.mjs:23–33`, `client/sync.mjs:43–72`, `client/practice.mjs:6–39,111–130` dưới `boomba/` theo `G/fix/controls.md:71,75,77` (SHA biên bản dòng 3).
- `set -eo pipefail` + các pipeline M/I/H tại `repair-r2-plan.json:23–28` và prior tại `pr-merge-plan.json:20` → exit 0. 140 file, 61 sản phẩm; M trước/sau = M2, I/H và D B đúng dòng 28. 59 gate cũ `091af3113f404857c1853126f9c57ee961a4ee1b334149cbb75dc0d9cc3b4ece`. Node stdin kiểm SHA và băm lại `SHA␠␠path LF` theo owners, đảo trong RAM 2 SHA runtime của từng fix theo `controls:43–47`, `recovery:28–33`, `sync-ui:26–31` để khớp M/D từng mốc về M0, 17 SHA/6 READY → 3 FIXED, 6 D cuối theo `controls:49–54`; exit 0. `timeout 60s sed -n '62,78p' boomba/gates/003/fix/controls.md | sha256sum -c -` → 17 OK. Hai PASS A khớp `resume-plan.json:25–26`, không chạy lại. Lệnh xem văn bản ban đầu `grep | cut | head -100` dừng 141 do head đóng pipe; không lấy kết quả đó làm số đo, các pipeline hash chạy riêng.
- Độ chắc chắn cao cho trace này trên M2: `mount`, `create`, `step` thật, quan sát từ DOM và POST; đồng hồ đơn điệu giả ưu tiên timeout trước interval nếu trùng hạn. Transport giả cố ý không hủy promise theo abort; không HTTP, trình duyệt, pixel hay AT thật. Core tạo dữ liệu độc lập với input, không đo xử lý server. K03 vẫn tắt. Không suy thêm luật hay quyền media. Không thiếu nguồn cần Muse tra Internet/YouTube. Muse chuyển QA B độc lập rồi đối chiếu lại theo plan; không dùng review này thay QA.
