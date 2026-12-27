FINDINGS 12d7bb6fb42c50dbab75d9a89ae24a6a453763592e67046a23c8497bb1b440dd

**worker8 · qa-b-003 · r1 · READ/PROPOSE** — Chỉ QA runtime9, HUD10, practice12; không ký A hay app của mình. Chỉ ghi `boomba/gates/003/r1/b-qa.md`. Hai lỗi mở, cùng owner **worker9**, file sửa cho từng ID: `boomba/client/main.mjs` + regression `boomba/client/test/runtime003.test.mjs`. Đường dẫn kỹ thuật bên dưới tính từ `boomba/`.

## Lỗi và điều kiện đóng

- **B-QA-003-1 · vừa · runtime9** — D01 `spec-001b/flows.md:45–47`, T28/B08. Khi cả hai đang chờ, A ghế 1 bật ready; B ghế 0 phải được công bố thay đổi có nghĩa một lần, không giật focus. B nhận `announce=true` (`client/sync.mjs:67–71`), roster đổi đúng, nhưng 0 lần ghi `#status`, roster không thuộc vùng live. `client/main.mjs:278–293,330–357` bỏ `announce` và giữ nguyên câu chờ; `client/index.html:56–59`, `client/hud.mjs:23–32` chỉ cập nhật chữ tĩnh. Đo DOM, không khẳng định đã nghe trình đọc màn hình. Đóng khi runtime dùng vùng thông báo sẵn có để báo đúng ghế vào/bật/hủy ở tab kia, mỗi đổi một lần, poll trùng/tick không lặp; test cả hai phía, không đổi focus, không biến HUD thành live theo tick.
- **B-QA-003-2 · cao · runtime9** — D01/D04, T47/T52 `flows.md:45–47,55,145,150`. A tạo lobby, chờ, focus `#back`, Enter → đúng menu, focus `#hostLobby`; 410 ms sau cùng phím `repeat=true`, không nhả. Mong vẫn menu, 0 tạo mới. Mô phỏng mặc định Enter trên button nếu không preventDefault: thêm **1 POST `/api/lobby/create` HTTP 200**, menu bị ẩn. `client/main.mjs:167–180,417–434,459–462,481–487` trả focus rồi bỏ qua keydown ngoài sân, nên nút nhận kích hoạt; đối chứng `client/practice.mjs:31–35`. HTTP thật, mặc định phím mô phỏng, không phải Chrome E2E. Đóng khi giữ Enter qua back/replay không khởi động/create/join mới, menu đứng yên đến nhấn mới; regression keyboard có default action, không chặn lần nhấn mới, Tab, phím trận hoặc practice.

## Kiểm tra · từ gốc, v24.22.1

- `timeout 60s node --test boomba/client/test/*.test.mjs boomba/next-001c/client/*.test.mjs boomba/next-002/{intent,drill}/*.test.mjs` (lọc thống kê, giữ exit Node) → **0, 92/92**, fail/skip/todo/cancel 0, 1507.165842 ms. `client/test/client.test.mjs:374,407,430` CRB-1; `runtime003.test.mjs:116,166,192,298–321` chưa bao phủ hai ca trên. K03 true/false riêng không phải duyệt.
- **INFRA-BROWSER** `gates/001b/r1/code-qa.md:74–84` chỉ làm mốc. `timeout 30s /opt/meta-chromium/chrome --version` → 0, Muse Browser 158.0.8127.123. Một lần `timeout -k 2s 30s /opt/meta-chromium/chrome --headless --disable-background-networking --no-first-run --disable-sync --dump-dom <app.url>/` (profile tạm do browser quản lý, giữ sandbox) → **13**, signal null, stdout 0 B, stderr 125 B, `Hatch WebGL domain policy is required for browser startup`; không đo được DOM sau mount. Wrapper `timeout 60s node --input-type=module -` exit 0, GET `/` 200 trước/sau, đã đợi tiến trình đóng và `finally await app.close()`. Không retry.
- **FALLBACK DOM/HTTP** lệnh và mã bên dưới, một lần, exit **1** do 2 lỗi bổ sung; 6/6 nhóm bắt buộc hoàn tất, 0 lỗi trong 6 nhóm. HTML GET thật, mỗi cặp hai cửa sổ độc lập, mount thủ công, timer thật, canvas ghi lệnh, loopback `start({port:0})`. Không đo pixel, auto-mount browser, reflow hay AT. A1/B0 waiting → bật/hủy/đổi phía → play; 0 input khi chờ/sai ghế/blur/ẩn/nhấn lặp; hai ghế move seq 1, A bomb seq 2, HUD ngòi/tia. A over chưa xác định → menu không leave; B ẩn về sau thấy cùng snapshot và kết quả. Phòng nhanh mới khác phòng cũ, sạch, seq 1; luyện ghế 1 trái ×3 sống k=3 đến tick 17, reset khi vào local, local over chưa xác định → replay tick 0. CRB-1 dùng cặp mới C/D (vai A/B), giữ Response join 200, back rồi thả, đếm mọi request trước fetch, leave đúng hai trường, ACK được đọc. `checks` lũy kế gồm cả cấu trúc DOM, không phải số test.

```text
lobby 238
D01 242
bomb/over 251
fresh 258
practice/local 290
quick B [ '/api/join', '/api/leave' ] true 200 true 338.0 0 A closed/null true
CRB-1 520
peer announce/status writes/roster live true 0 false
repeat /api/lobby/create/menu/200 1 false true
{ done: 6, checks: 527, bad: [ 'B-QA-003-1', 'B-QA-003-2' ] }
```

## Khóa đầu vào · SHA-256 nguyên byte

Trước = sau, exit 0, 61 file, M dòng đầu: `set -eo pipefail; find boomba -type f ! -path 'boomba/gates/*' -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum`. D từng owner thay find bằng `printf '%s\0' "$@"` trên đúng danh sách 003. So `head -1` và `grep -Fq` từng SHA sau: 6/6 READY, 17/17 đúng ở cả hai mốc. SHA nguồn kỹ thuật cũ trong build không thay thế SHA sản phẩm sau.

```text
gates/003/build/*.md (dòng SHA)    D trước = sau
server7   :1,9–10   d58aff11a164ab410e64139e49bb820ee8ec5e0b08f6f7812d1dc544bd5cd614
app8      :1,13–16  a07a8403487e1952e5b47eab1a49f382d61b0ba3e82b6a2414294fd840b1ae15
runtime9  :1,9–11   cf1211f64a4a1002537f908ddeeded7ae1c2928c4e19ed83ac592c019596b0c8
hud10     :1,13–16  03fe6500c9ba51fa752b126b0806548129ff03397ad956446a7fcbf2210165cc
sync11    :1,6–7    12abc80e925934b97019428d8c68a974a4f55457087b912e2fbcab7bcee6e2f6
practice12:1,10–11  5cad9ef162eb862726b21db1c595f27de1807e4ee176a0bf89e921de445598c0
```

**Nguồn cục bộ.** Đã băm độc lập, dùng chung manifest `gates/003/build/runtime.md:33–54` (file SHA `3c96f98a303666eea69d6a74d1c4d02bfc3fdd5deee7616c92487b39f6b06161`), `practice.md:32` và `app.md:14` cho replay HANDOFF, CONTRACT hiện tại. Tin cậy cao cho yêu cầu local 003: `app/CONTRACT.md:19–30,43–76`, `spec-001b/flows.md:41–55,T01–07,T28–45,B01/04/06/08`, `gates/002/integration.md:33–53` chỉ mốc CRB-1. HANDOFF: app:5, server:12–16, client:5,22–34 (giữ hướng 001 bị D01 thay), core:36–44, next-001c/{client:7–17,core:7–9,rooms:7–11}, next-002/{intent:9–22,projection:7–11,drill:7–9}.

`docs/research/feature-evidence-matrix.md:20–35` chỉ hỗ trợ hình phòng và tia; `docs/research/gameplay-events-r4.md:7–48` = `reports/Giải mã diễn biến trận Boom Bá.md` trùng byte, một nguồn. `research_notes/Giải mã diễn biến trận Boom Bá/{A-bombs,B-endgame,C-rescue}.md:1–7` cùng nhóm. R4:28–35 vật–tia; :39–46 thiếu đoạn qua 0; :11–20 hai lượt cùng clip không thấy thao tác cứu. Tin cậy vừa cho mô tả mẫu, thấp cho suy luật. Mẫu không liên tục, mốc phát khác HUD; Cường Trịnh đăng 28/05/2018 UTC+7, giờ UTC, ngày quay, bản và luật 2018, quyền dùng media UNKNOWN. Ghế/ready, tầm, ngòi, dây chuyền, đồ, hòa là local/suy luận; không thêm kẹt/cứu, kinh tế, thưởng, không lấy tài sản.

**Tiếp:** orchestrator giao runtime9 sửa hai ID rồi review/QA độc lập r2, giữ suite và CRB-1. Rủi ro còn lại: loopback không xác thực ghế; cần browser được phép để xác nhận phím thật và công bố trợ năng. **Muse** (riêng lịch sử, không chặn local): có đoạn liền hình hợp quyền rõ bản Việt 2018 từ chọn ghế/ready, thao tác cứu tới HUD qua 0 và kết quả không?

## Probe tái chạy từ gốc · Node 24, không dùng helper tác giả

`sed -n '/^```js$/,/^```$/p' boomba/gates/003/r1/b-qa.md | sed '1d;$d' | timeout 60s node --input-type=module -`

```js
import {start} from './boomba/app/start.mjs';
import {mount} from './boomba/client/main.mjs';
import {projectRoom} from './boomba/client/sync.mjs';
import {setTimeout as sleep} from 'node:timers/promises';
import {isDeepStrictEqual as same} from 'node:util';
const app=await start({port:0}), tabs=[], bad=[];
const end='Đã kết thúc; chưa xác định kết quả';
let stage='init', checks=0, done=0;
function check(x){if(!x)throw Error();checks++}
function mark(s){console.log(stage,checks);done++;stage=s}
async function until(f){const t=performance.now();while(!f()){if(performance.now()-t>4200)throw Error();await sleep(5)}}
class Target {
  handlers={};
  addEventListener(k,f){(this.handlers[k]??=[]).push(f)}
  fire(k,e={}){for(const f of this.handlers[k]||[])f(e)}
}
async function tab(){
  const r=await fetch(app.url+'/'), html=await r.text();
  check(r.status===200 && html.split('src="/client/main.mjs"').length===2);
  const d=new Target(), w=new Target(), ui={}, calls=[], timers=new Set(), deadlines=new Set();
  const t={d,w,ui,calls,timers,deadlines};tabs.push(t);
  d.hidden=false;d.visibilityState='visible';
  class El extends Target {
    attrs={};children=[];ops=[];value='';writes=0;txt='';hidden=false;disabled=false;
    constructor(tag){super();this.tag=tag;this.ownerDocument=d}
    appendChild(n){n.parent=this;this.children.push(n);return n}
    setAttribute(k,v){this.attrs[k]=v}
    set textContent(v){this.writes++;this.txt=v} get textContent(){return this.txt}
    get shown(){return !this.hidden && (!this.parent||this.parent.shown)}
    focus(){if(this.disabled||!this.shown||this===d.activeElement)return;
      d.activeElement?.fire('blur');d.activeElement=this;this.fire('focus')}
    click(){check(this.shown&&!this.disabled);this.focus();this.fire('click')}
    getContext(k){if(k!=='2d')throw Error();return Object.fromEntries(
      ['beginPath','arc','fill','fillRect','fillText'].map(op=>[op,(...args)=>this.ops.push([op,...args])]))}
  }
  d.createElement=tag=>new El(tag);d.getElementById=id=>ui[id];
  const stack=[new El('root')];
  for(const [,slash,tag,attrs] of html.matchAll(/<(\/?)([a-z][\w-]*)([^>]*)>/g)){
    if(slash){check(stack.pop().tag===tag);continue}
    const n=stack.at(-1).appendChild(new El(tag));
    for(const [,key,v] of attrs.matchAll(/([\w-]+)="([^"]*)"/g))n.setAttribute(key,v);
    if(n.attrs.id){check(!ui[n.attrs.id]);ui[n.attrs.id]=n}
    n.hidden=/\bhidden\b/.test(attrs.replace(/aria-hidden/g,''));n.disabled=/\bdisabled\b/.test(attrs);
    if(!['input','meta','link','br'].includes(tag))stack.push(n);
  }
  check(stack.length===1&&ui.arena.attrs.tabindex==='0'&&ui.practice.parent===ui.menu);
  check(ui.seat.children.map(n=>n.attrs.value).join()==='0,1'&&['hostLobby','joinLobby'].every(k=>ui[k].attrs.type==='button'));
  w.setInterval=(f,ms)=>{if(ms!==100||timers.size)throw Error();const h=setInterval(f,ms);timers.add(h);return h};
  w.clearInterval=h=>{timers.delete(h);clearInterval(h)};
  w.setTimeout=(f,ms)=>{const h=setTimeout(f,ms);deadlines.add(h);return h};
  w.clearTimeout=h=>{deadlines.delete(h);clearTimeout(h)};
  w.fetch=async(path,opt)=>{
    const c={path,method:opt.method,body:JSON.parse(opt.body)};calls.push(c);
    const res=await fetch(app.url+path,opt);c.http=res.status;
    if(t.gate&&path==='/api/join'){c.granted=await res.clone().json();await t.gate.promise}
    const read=res.json.bind(res);res.json=async()=>{c.data=await read();c.at=performance.now();return c.data};return res;
  };
  t.key=(code,repeat=false,n=d.activeElement)=>{
    const e={target:n,key:code,code,repeat,preventDefault(){this.blocked=true}};
    n.fire('keydown',e);w.fire('keydown',e);return !e.blocked;
  };
  t.hide=h=>{d.hidden=h;d.visibilityState=h?'hidden':'visible';d.fire('visibilitychange')};
  t.of=k=>calls.filter(c=>c.path==='/api/'+k);t.last=k=>t.of(k).at(-1);
  t.snap=()=>t.of('state').findLast(c=>c.data)?.data;
  t.txt=k=>ui[k].textContent;t.go=k=>ui[k].click();
  t.clean=()=>ui.menu.shown&&!ui.match.shown&&!ui.code.value&&['identity','clock','hud','roster','status','hint'].every(k=>!t.txt(k))&&!timers.size;
  mount(d,w);check(t.clean()&&ui.practice.children.length===1);return t;
}
const ack=c=>c?.http===200&&same(c.data,{ok:true});
const playing=t=>t.txt('status')==='Đang đấu'&&t.ui.arena.shown;
const pair=(a,b)=>[a,b].every(playing);
const wait=(t,flags)=>t.snap()?.status==='waiting'&&t.snap().state===null&&same(t.snap().lobby,{occupied:[true,true],ready:flags})&&t.ui.ready.shown;
try{
  stage='lobby';const A=await tab(),B=await tab(),u=A.ui,v=B.ui;
  u.seat.value='1';A.go('hostLobby');await until(()=>u.ready.shown);
  const m=A.last('lobby/create').data;
  check(m.seat===1&&A.txt('identity').includes(m.room)&&same(A.snap().lobby,{occupied:[false,true],ready:[false,false]}));
  check(A.txt('roster').includes('Trống'));v.code.value=m.room;v.seat.value='0';B.go('joinLobby');
  await until(()=>tabs.every(t=>wait(t,[false,false])));
  check(same(B.last('lobby/join').data,{room:m.room,seat:0}));
  const before=B.snap(),writes=v.status.writes,roster=B.txt('roster');
  A.go('ready');await until(()=>tabs.every(t=>wait(t,[false,true])));
  const delta=v.status.writes-writes,ann=projectRoom(before,B.snap(),0).announce;
  check(ann&&roster!==B.txt('roster')&&/Vuông: Sẵn sàng/.test(B.txt('roster'))&&u.ready.attrs['aria-pressed']==='true');
  for(const t of tabs){t.ui.back.focus();t.key(t===A?'ArrowLeft':'KeyD');check(t.d.activeElement===t.ui.back)}
  await sleep(240);check(tabs.every(t=>!t.of('input').length&&t.ui.arena.hidden&&wait(t,[false,true])));
  A.go('ready');await until(()=>tabs.every(t=>wait(t,[false,false])));
  B.go('ready');await until(()=>tabs.every(t=>wait(t,[true,false])));
  check(v.ready.attrs['aria-pressed']==='true'&&/Tròn: Sẵn sàng/.test(A.txt('roster')));
  A.go('ready');await until(()=>pair(A,B));
  check(same(A.of('ready').map(c=>c.body.ready),[true,false,true])&&B.of('ready').length===1&&B.last('ready').body.ready===true);
  check(tabs.every(t=>t.of('ready').every(ack)&&t.ui.ready.hidden&&t.txt('roster').includes('Tầm nổ 2 ô')&&t.ui.arena.ops.some(o=>o[0]==='arc')));
  mark('D01');
  for(const t of tabs)t.ui.arena.focus();
  A.key('Space');B.key('Enter');await sleep(220);
  A.key('Enter');u.back.focus();A.key('ArrowLeft');u.arena.focus();
  B.key('Space');B.w.fire('blur');B.key('KeyD');B.w.fire('focus');await sleep(225);
  const count=B.of('state').length;B.key('Space');B.hide(true);B.key('Space');await sleep(210);
  check(B.of('state').length===count&&!B.timers.size);B.hide(false);B.key('Space');
  await until(()=>playing(B)&&B.of('state').length>count);B.key('Space',true);await sleep(215);
  check(tabs.every(t=>t.of('input').length===0&&t.d.activeElement===t.ui.arena));
  const x=A.snap().state.players[1].x,y=B.snap().state.players[0].x;
  A.key('ArrowLeft');B.key('KeyD');await until(()=>tabs.every(t=>t.snap().state.players[1].x===x-1&&t.snap().state.players[0].x===y+1));
  A.key('ArrowLeft',true);B.key('KeyD',true);await sleep(230);
  check(tabs.every(t=>t.of('input').length===1&&ack(t.last('input'))&&t.last('input').body.seq===1));
  check(A.last('input').body.seat===1&&A.last('input').body.action==='left'&&B.last('input').body.seat===0&&B.last('input').body.action==='right');
  mark('bomb/over');A.key('Enter');await until(()=>tabs.every(t=>/Bom: 1 · Ngòi \(nhịp\): \d+/.test(t.txt('hud'))));
  check(ack(A.last('input'))&&same(A.last('input').body,{...m,action:'bomb',seq:2}));
  B.hide(true);await until(()=>A.txt('status')===end);const final=A.snap();
  check(final.status==='over'&&final.state.phase==='over'&&!A.of('leave').length&&B.snap().status==='play');
  A.go('replay');check(A.clean()&&!A.of('leave').length);await sleep(325);B.hide(false);
  await until(()=>B.txt('status')===end);check(same(final,B.snap())&&!B.timers.size&&B.ui.arena.ops.some(o=>o[1]==='×'));
  check(/Bom: 0 .*Tia: [1-9]/.test(B.txt('hud'))&&B.txt('roster').includes('Đã bị loại'));
  v.arena.focus();B.key('Space');await sleep(220);check(B.of('input').length===1);B.go('back');
  check(tabs.every(t=>t.clean()&&!t.of('leave').length&&t.of('lobby/create').length+t.of('lobby/join').length===1));
  mark('fresh');A.go('create');await until(()=>A.snap()?.status==='waiting');const fresh=A.last('create').data;
  check(fresh.room!==m.room&&fresh.seat===0&&u.ready.hidden&&!A.txt('hud')&&!A.snap().lobby);
  v.code.value=fresh.room;v.join.fire('submit',{preventDefault(){}});await until(()=>pair(A,B));
  check(tabs.every(t=>/Bom: 0 /.test(t.txt('hud'))&&t.snap().state.players.every(p=>p.alive)));
  u.arena.focus();A.key('KeyD');await until(()=>ack(A.last('input'))&&A.of('input').length===3);
  check(same(A.last('input').body,{...fresh,seq:1,action:'right'}));A.go('back');
  await until(()=>ack(A.last('leave'))&&B.snap()?.status==='closed');check(B.snap().state===null);B.go('back');
  mark('practice/local');const n=A.calls.length,p=u.practice.children[0];p.open=true;
  const tree=e=>[e,...e.children.flatMap(tree)],els=tree(p),btn=s=>els.find(e=>e.tag==='button'&&e.txt===s).click();
  const canvas=els.find(e=>e.tag==='canvas'),sel=els.find(e=>e.tag==='select');sel.value='1';
  for(let i=0;i<3;i++)btn('Trái');btn('Chạy thử');check(els.some(e=>/chuỗi: sống sót.*k = 3/.test(e.txt)));
  for(let i=0;i<17;i++)btn('Khung sau');check(els.some(e=>e.txt.startsWith('Tick 17/17'))&&canvas.ops.some(o=>o[0]==='fillRect'));
  A.go('local');await until(()=>playing(A));
  check(!p.open&&canvas.width===0&&sel.value==='0'&&els.some(e=>e.txt.startsWith('0/16'))&&!els.some(e=>/Tick |sống sót/.test(e.txt)));
  check(A.d.activeElement===u.arena);A.key('Space');await until(()=>A.txt('status')===end);
  check(!A.timers.size&&A.txt('roster').includes('Đã bị loại'));A.go('replay');await until(()=>playing(A));
  check(A.txt('clock').includes('Nhịp 0/')&&A.d.activeElement===u.arena);A.key('Space',true);await sleep(230);
  check(A.txt('hud').startsWith('Bom: 0 ')&&!A.txt('roster').includes('Đã bị loại')&&A.calls.length===n);A.go('back');
  check(A.clean()&&!p.open);mark('CRB-1');
  const C=await tab(),D=await tab();C.go('create');await until(()=>C.snap()?.status==='waiting');
  D.gate=Promise.withResolvers();D.ui.code.value=C.last('create').data.room;D.ui.join.fire('submit',{preventDefault(){}});
  await until(()=>D.last('join')?.granted);const j=D.last('join');check(j.http===200&&j.granted.seat===1&&j.granted.room===D.last('join').body.room);
  D.go('back');check(D.clean()&&D.calls.length===1);D.gate.resolve();await until(()=>ack(D.last('leave')));
  const l=D.last('leave');await sleep(335);const ms=performance.now()-l.at;
  await until(()=>C.snap()?.status==='closed');
  check(ms>=300&&D.calls.every(c=>c.method==='POST')&&same(D.calls.map(c=>c.path),['/api/join','/api/leave']));
  check(same(l.body,j.granted)&&D.of('leave').length===1&&D.of('state').length===0&&D.clean()&&!D.txt('error'));
  check(C.last('state').http===200&&C.snap().state===null&&!C.timers.size);
  console.log('quick B',D.calls.map(c=>c.path),same(l.body,j.granted),l.http,ack(l),ms.toFixed(1),D.of('state').length,'A closed/null',true);
  C.go('back');mark('extra');
  const live=e=>e&&(['alert','status'].includes(e.attrs.role)||['polite','assertive'].includes(e.attrs['aria-live'])||!!live(e.parent));
  console.log('peer announce/status writes/roster live',ann,delta,live(v.roster));
  if(ann&&delta===0&&!live(v.roster))bad.push('B-QA-003-1');
  A.go('hostLobby');await until(()=>u.ready.shown);u.back.focus();
  function enter(repeat){const el=A.d.activeElement;check(el.tag==='button');if(A.key('Enter',repeat))el.click()}
  enter(false);check(A.clean()&&A.d.activeElement===u.hostLobby);
  const prev=A.of('lobby/create').length;await sleep(410);enter(true);await sleep(240);
  const extra=A.of('lobby/create').length-prev;
  console.log('repeat /api/lobby/create/menu/200',extra,u.menu.shown,A.last('lobby/create').http===200);
  if(extra||!u.menu.shown)bad.push('B-QA-003-2');
  if(!u.menu.shown)A.go('back');await until(()=>tabs.every(t=>!t.deadlines.size));
  console.log({done,checks,bad});if(bad.length)process.exitCode=1;
}catch{console.log('STOP',stage,checks,done);process.exitCode=2}
finally{
  for(const t of tabs){t.gate?.resolve();t.w.fire('pagehide');for(const h of t.timers)clearInterval(h)}
  try{await app.close()}finally{for(const t of tabs)for(const h of t.deadlines)clearTimeout(h)}
}
```
