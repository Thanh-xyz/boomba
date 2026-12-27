PASS 70bcc7952bf3f3d035b24d7ad407b8f71959ed2e270cc6de0a119ea3a6eb734f

**review-a-003-r2 · worker10 · 2026-12-26 · READ/PROPOSE · local.** Đóng **003-R1-A-REVIEW-01** (`G/r1/a-review.md:5–10`): phiên mới kiểm tĩnh đủ hash, review, suite và probe độc lập, không còn blocker/finding trong review A. G = `boomba/gates/003`. Chỉ tạo `G/r2/a-review.md`; không sửa sản phẩm. Chỉ ký review server7/app8/sync11, không ký B/HUD, không dùng kết luận QA. `A-QA-003-01` thuộc phép đo riêng của worker12, không đóng tại đây.

## Kết quả và căn cứ

Từ gốc repo, `node -v` → v24.22.1. `set -eo pipefail; timeout 60s node --test boomba/server/test/*.test.mjs boomba/app/test/*.test.mjs boomba/client/test/sync.test.mjs | grep -E '^(ℹ|✔|✖|⚠|﹣|# (tests|suites|pass|fail|cancelled|skipped|todo|duration_ms))'` → exit 0. **44/44 pass** (19 server, 11 app, 14 sync), fail/skip/todo/cancel = **0/0/0/0**, 3743.816086 ms. Probe bên dưới riêng **1/1**, exit 0, 204 POST, 11 GET hợp lệ + 4 ngoài danh sách. HTTP thật 127.0.0.1:0, hai Agent, app/server thật, đồng hồ interval mô phỏng; core thật bọc đếm và ném lỗi có chủ đích đúng một lần qua tham số test. Không phải trình duyệt.

- **A1 · server** `boomba/server/index.mjs:5–22,36–49,51–129`; `test/lobby.test.mjs:73–222`. Sau đọc body không có await giữa kiểm ghế và công bố. Chỉ ready khi ghế có người trong lobby chờ; ghi giá trị, không đảo cờ. `start` tạo trước khi thay status/state và xóa lobby. Hai lượt chủ 1/0: hai ready trùng cùng ghế đều 200, hủy về cờ cũ, không step/start khi chờ. Chủ 1: ready cuối gặp lỗi 500, sau 1 nhịp cả hai vẫn occupied, ready `[false,true]`, 0 start thành công, 0 step. Hai yêu cầu cuối trùng sau đó → đúng 200 + 409, một start. Chủ 0: ready trái ghế đồng thời → 200 + 200, một start. Cả hai `create(1)` thành công ở tick 0, ready sau start 409. Nhanh 001 tạo 0/join 1 giữ waiting/null không lobby, không ready, không trộn loại. Mỗi ghế nhận seq 1; mở bằng 2 hoặc lặp 1 bị 409. Không dùng ACK làm state.
- **A2 · vòng đời** `server/index.mjs:103–149`, `server/test/lobby.test.mjs:224–284`, `app/test/loopback.test.mjs:25–76`. Lượt chủ 1, chủ 0 và nhanh đều khớp core hai ghế ở t0, sau 99 ms vẫn t0, tiếp theo 17 cặp tick mỗi lượt, tổng 51 bước; over t17, input 409, sau 599 tick đọc lại cùng khung, không tự leave. Leave → closed/null ở cả hai sau 599 tick; đọc closed không gia hạn, tick 600 → 404. Kiểm riêng rời khi chờ và rời sau input trước step: đóng cả phòng, 0 bước thêm; ready sau 599 tick gia hạn waiting, join ghế bận không gia hạn, 600 → 404. Tổng 5 lần gọi create (1 lỗi + 3 lượt hoàn tất + 1 nhanh rời sớm), 4 thành công. CRB-1 `gates/002/integration.md:33–53` chỉ là mốc cleanup join trễ; không suy từ đó đã kiểm runtime B.
- **A3 · app** `app/CONTRACT.md:7–76`, `README.md:3–37`, `start.mjs:5–17,25–77`, `test/assets003.test.mjs:29–95`, `test/start.test.mjs:26–123`. Map cố định, GET riêng, chuyển nguyên req/res `/api/`, timer 100 ms, close dùng chung promise. Suite kiểm HEAD 404, chuyển nguyên ba POST, lỗi listen và dọn cổng. Probe: 11/11 HTTP 200 bằng byte file, UTF-8 strict, MIME HTML/CSS/9 JS có charset; byte theo thứ tự trong mã: **4401, 3870, 22662, 4219, 3213, 1540, 4939, 1991, 853, 1357, 1306**. 4/4 khác 404 kể cả hai reference Node. Đóng Agent, app (gọi close hai lần), reset mock trong finally → `cleanup ok`.
- **A4 · sync** `client/sync.mjs:1–72`, `client/test/sync.test.mjs:23–144`. So JSON theo giá trị, không theo thứ tự khóa object, giữ thứ tự mảng; validate trước duplicate; cùng tick khác dữ liệu phải resync, stale chỉ play lùi. Mỗi lượt 20 snapshot thật (waiting, t0…17, closed); lấy một waiting đủ hai ghế cho lobby, không trộn lượt. Tích 20×20×2 ghế×3 = **2400/2400** khớp decision `classify` và toàn bộ `project(...,false)`, tham chiếu snapshot đúng, 0 lệch: accept 1140, duplicate 120, stale 816, resync 324. So riêng phần mở rộng ngoài oracle hai poll: 16 kiểm tra poll đầu/ready/hủy/trùng ở hai lobby, 6 xung đột cùng tick sửa bản sao → resync báo và khóa giữ mốc, 6 poll đầu over thật → khóa `unknown`, “Đã kết thúc; chưa xác định kết quả”. K03 tắt cả khi `winner` có giá trị; không diễn giải kết quả từ lịch sử. Chỉ kiểm cấu trúc poll cùng lượt đã lọc, không xác thực toàn bộ schema core hay quyền nhập ở lớp runtime.

## Nhận dạng trước = sau

`G/repair-plan.json:11–50,83–90`; trước và sau test/probe chạy từ gốc, exit 0. SHA-256 byte file; M, I, H, D băm stdout `sha256sum` gồm tên và LF. 61 → 61 file ngoài gates; không băm biên bản mới vào snapshot. Đo 17 SHA bằng `sha256sum` với danh sách tĩnh ghép theo thứ tự sáu dòng D dưới (hoặc đọc stdout trước pipe cuối từng dòng). Không dùng hàm shell.

```sh
set -eo pipefail
find boomba -type f ! -path 'boomba/gates/*' | wc -l
find boomba -type f ! -path 'boomba/gates/*' -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum
find boomba -type f ! -path 'boomba/gates/*' ! -path boomba/client/main.mjs ! -path boomba/client/test/runtime003.test.mjs -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum
sha256sum boomba/gates/003/build/*.md boomba/gates/003/r1/*.md | sha256sum
sha256sum boomba/server/index.mjs boomba/server/test/lobby.test.mjs | sha256sum
sha256sum boomba/app/CONTRACT.md boomba/app/README.md boomba/app/start.mjs boomba/app/test/assets003.test.mjs | sha256sum
sha256sum boomba/client/main.mjs boomba/client/test/client.test.mjs boomba/client/test/runtime003.test.mjs | sha256sum
sha256sum boomba/client/hud.mjs boomba/client/index.html boomba/client/style.css boomba/client/test/hud.test.mjs | sha256sum
sha256sum boomba/client/sync.mjs boomba/client/test/sync.test.mjs | sha256sum
sha256sum boomba/client/practice.mjs boomba/client/test/practice.test.mjs | sha256sum
```

6/6 READY đúng owner, 3/3 FIXED worker9 nối đầu ra → đầu vào, 17/17 SHA và 6/6 D khớp `fix/controls.md:35–54,62–78`. So build: 15 SHA và 5 D giữ nguyên, chỉ `main.mjs`, `test/runtime003.test.mjs` và D runtime thay đổi. B chỉ kiểm nhận dạng.

```text
M2          70bcc7952bf3f3d035b24d7ad407b8f71959ed2e270cc6de0a119ea3a6eb734f
I           df5f8820f00d859eb07570f640cb6961e4d79c2ad2bde8100a5b236974bcab35
H           01c64941e4262523581a15de26bf3450bbc528522917a50fa3292dc764741ffe
D server7   d58aff11a164ab410e64139e49bb820ee8ec5e0b08f6f7812d1dc544bd5cd614
D app8      a07a8403487e1952e5b47eab1a49f382d61b0ba3e82b6a2414294fd840b1ae15
D runtime9  1ce29a30943e220c4d7220c3eacec0a5fa8fbbe083c36dd011a13975639ea101
D hud10     03fe6500c9ba51fa752b126b0806548129ff03397ad956446a7fcbf2210165cc
D sync11    12abc80e925934b97019428d8c68a974a4f55457087b912e2fbcab7bcee6e2f6
D practice12 5cad9ef162eb862726b21db1c595f27de1807e4ee176a0bf89e921de445598c0

f0c45f98f7f7a68d4c536b584cbd056b58311e776d01f718448bfa95bac53cc9  boomba/server/index.mjs
b15c327f54d36962a457a85c068d74506e1423c9983e94abb3f255d2b1bbd8f3  boomba/server/test/lobby.test.mjs
8ae793c9400b74db5f5025d61c77d1c379b29a6edd6eeac2adb878eb988c4e5b  boomba/app/CONTRACT.md
0d7307878f300f1d7debf93a0bc619a873a3cb5112ea226bee35f2ae4178a0e3  boomba/app/README.md
ee2d881c3931796ed60beb718eabc1fb9c9071532105895881d739f9b7c60df9  boomba/app/start.mjs
157e8eb52a70081a37443aa962665e2eed3a1f4aeb69f2cd0092c608fbd0e45f  boomba/app/test/assets003.test.mjs
f77dd5fecc6bfc0b9dc26f34f7336706d2ba4c8064f30fe8b142ce9e311ffc85  boomba/client/main.mjs
d6bbb5aa681545010e61f17cb03aa3c7ac211aec0d6644c4394cf4c5888559ef  boomba/client/test/client.test.mjs
f1ff8dd2c99920d28d581f7a80304b5887649ed087c0a783ae68880290b74660  boomba/client/test/runtime003.test.mjs
e3ad5b1f5a9c54d2a8b22456aa4766013455baa94a7ef046e387a50b6ae05bb9  boomba/client/hud.mjs
fce7ec28ef32ed859fd3c2c2988b57ab5579f6f9c51506f930924ecd37893053  boomba/client/index.html
338bf20d91c1e246785d19dbd471a5018dec2dc4ced7acbb8d492c1d5b20a6eb  boomba/client/style.css
8ecaa66f1dd61dcddbe67abebcd1c3f8777b78a5eb8a88d25c2b28c01ec1424d  boomba/client/test/hud.test.mjs
fc76c8f845efcd051a93820b2f4c9d1a1be4c9b16c3425de5e1ca87c8f20b9fb  boomba/client/sync.mjs
9978c4e8c417241372247ff0250ce8c23996708bbf2b7b510dee7b6c197c2faa  boomba/client/test/sync.test.mjs
6f243b3275e87c0383b8d4ee69d2466d403a215ae60cc56cd62d388421ba3a92  boomba/client/practice.mjs
a8f235abff2024f7b12bd8e0075465633e24bf4eac03b65dada2d9264aad55bb  boomba/client/test/practice.test.mjs
```

Kiểm bổ sung chuỗi lịch sử trong RAM: pipeline M đến `xargs -0 sha256sum` chuyển vào `timeout 60s node --input-type=module -e` mã tĩnh. Theo thứ tự controls → recovery → sync-ui, băm chuỗi 61 dòng và tập con 3 dòng runtime theo owners bằng `node:crypto` SHA-256, so FIXED/D sau, kiểm hai dòng SHA sau rồi thay bằng SHA trước ở đúng path, băm lại so M/D trước từng fix và M0 plan. Lần đầu exit 1 do trình đọc nhãn tìm `M trước` ở sync-ui:22 (nhãn thực `M0 trước`); chỉ sửa lựa chọn nhãn cho sync-ui, exit 0 đủ chuỗi, không đổi oracle. Không phải lỗi hạ tầng hay test. Đây là tái lập từ digest, không khẳng định đã đọc byte phiên bản cũ. Thứ tự M / D runtime / SHA main / SHA runtime003:

```text
build
12d7bb6fb42c50dbab75d9a89ae24a6a453763592e67046a23c8497bb1b440dd
cf1211f64a4a1002537f908ddeeded7ae1c2928c4e19ed83ac592c019596b0c8
7d389267c7b3cd219ef54a8fdff16f3ed86be76ddce7a94b7ce03cd87e8ec96f
b25d408410340ab12a2c1ad666f4f0eeed0b6072fb5ed132e17cba290c70b8dd
sync-ui
6b26f307fe9396bbf02d9deb11caa1c68d8ec2169945521ce728a449acfefceb
798fec7a5a9005870c537fc9b2d03a84b50671e5d5bbafe3da870e6ae826bb36
875775ee2cef93b38d3bfe00b367cba83815eef2cfc7e48782e37bbe5b725a88
31e82c8a58b23a62d053555ec89f9fa53635667597b52bb0b4c4af2d7260da10
recovery
2396c284fa34e34ddeaeea925e7680c812656f0a53bb131d69d199fe316a2540
55a60c556542ee83e723949dcc154b4c93ec413ca76fb9c818fa737c4de5c0db
d3c13fa0adf8b06cc247507eb8ac31e7904eb13c4ed95d674b13b1a904fdc891
abc45c52c8bdf11405413f0aadc577af0c3a32ea0ff9f8ae946cddd6b3ea23dd
controls = M2 / D runtime9 / hai SHA M2 ở trên
```

## Probe độc lập tái hiện từ gốc (stdin)

```sh
set -eo pipefail; timeout 60s node --input-type=module - <<'JS'
import a from 'node:assert/strict';
import {isDeepStrictEqual as same} from 'node:util';
import {Agent,request} from 'node:http';
import {readFileSync as read} from 'node:fs';
import {mock} from 'node:test';
import {start} from './boomba/app/start.mjs';
import {create,step} from './boomba/core/index.mjs';
import {projectRoom as P} from './boomba/client/sync.mjs';
import {project} from './boomba/next-002/projection/project.mjs';
import {classify} from './boomba/next-001c/rooms/transition.mjs';
const agents=[0,1].map(()=>new Agent({keepAlive:true}));
let app,fail=false,tries=0,starts=0,steps=0,posts=0,parity=0;
const stats={accept:0,duplicate:0,stale:0,resync:0};
const core={create(s){a.equal(s,1);tries++;if(fail){fail=false;throw Error('fixture')}starts++;return create(s)},step(s,p){steps++;return step(s,p)}};
const tick=n=>mock.timers.tick(n*100);
const wire=(path,data,i=0)=>new Promise((resolve,reject)=>{
 const opts=data?{method:'POST',headers:{'Content-Type':'application/json'}}:{};
 const q=request(app.url+path,{agent:agents[i],...opts},r=>{
  const b=[];r.on('data',x=>b.push(x)).on('error',reject).on('end',()=>resolve([r.statusCode,r.headers,Buffer.concat(b)]));
 });q.on('error',reject).end(JSON.stringify(data));
});
const text=b=>new TextDecoder('utf-8',{fatal:true}).decode(b);
async function post(route,d,c=200,i=d.seat??0){
 const [s,h,b]=await wire('/api/'+route,d,i);posts++;
 a.equal(h['content-type'],'application/json');a.equal(h['cache-control'],'no-store');
 let v;try{v=JSON.parse(text(b))}catch{a.fail('JSON')}
 a([c].flat().includes(s),route+': '+s);
 if(s!==200)a(typeof v.error==='string'&&same(v,{error:v.error}));
 else if(/create|join/.test(route))a(typeof v.room==='string'&&v.room.trim()&&same(v,{seat:d.seat??Number(route==='join'),room:d.room??v.room}));
 else if(route!=='state')a(same(v,{ok:true}));
 return Array.isArray(c)?s:v;
}
const state=m=>post('state',m),ready=(m,r=true,c,i)=>post('ready',{...m,ready:r},c,i);
const closed={status:'closed',state:null},waiting={status:'waiting',state:null};
const pair=async (ms,expected)=>{const [x,y]=await Promise.all(ms.map(state));a(same(x,expected)&&same(y,x),'pair');return x};
try{
 mock.timers.enable({apis:['setInterval']});app=await start({port:0,core});a.match(app.url,/^http:\/\/127\.0\.0\.1:\d+$/);
 const sizes=[];
 for(const f of ['client/index.html','client/style.css','client/main.mjs','core/index.mjs','client/sync.mjs','client/hud.mjs','client/practice.mjs','next-001c/client/result.mjs','next-001c/core/replay.mjs','next-002/intent/intent.mjs','next-002/drill/drill.mjs']){
  const [s,h,b]=await wire(f.endsWith('html')?'/':'/'+f);a.equal(s,200);
  a.equal(h['content-type'],'text/'+(f.endsWith('html')?'html':f.endsWith('css')?'css':'javascript')+'; charset=utf-8');
  a(b.equals(read('boomba/'+f)));text(b);sizes.push(b.length);
 }
 for(const p of ['/client/','/next-001c/rooms/transition.mjs','/next-002/projection/project.mjs','/app/start.mjs'])a.equal((await wire(p))[0],404);
 console.log('GET',sizes);
 for(const mode of [1,0,'quick']){
  const quick=mode==='quick',h=quick?0:mode;
  const host=quick?await post('create',{}):await post('lobby/create',{seat:h});
  const {room}=host,peer={room,seat:1-h},ms=h?[peer,host]:[host,peer];
  const base=starts,before=steps;let w;
  if(quick){
   w=await state(host);a(same(w,waiting));await post('lobby/join',peer,409);await ready(host,true,409);await post('join',{room},200,1);
  }else{
   await post('join',{room},409);await ready(peer,true,409);
   await post('lobby/join',peer);
   const roster=b=>({...waiting,lobby:{occupied:[true,true],ready:[!h&&b,!!h&&b]}});
   w=await pair(ms,roster(false));await Promise.all([ready(host,true,200,0),ready(host,true,200,1)]);
   const on=await pair(ms,roster(true));await ready(host,false);const off=await pair(ms,w);
   for(const i of [0,1])for(const [x,y,d] of [[null,w,'accept'],[w,on,'accept'],[on,off,'accept'],[w,off,'duplicate']]){
    const z=P(x,y,i);a.equal(z.decision,d);a(z.inputLocked);a.equal(z.announce,d==='accept');
   }
   tick(1);a.deepEqual([starts,steps],[base,before]);await post('input',{...host,seq:1,action:'bomb'},409);
   if(h===1){
    await ready(host);fail=true;await ready(peer,true,500);tick(1);await pair(ms,on);
    a.deepEqual([tries,starts,steps],[1,0,0]);
    const codes=await Promise.all([0,1].map(i=>ready(peer,true,[200,409],i)));a.deepEqual(codes.sort(),[200,409]);
   }else await Promise.all([ready(host),ready(peer)]);
   await ready(peer,false,409);
  }
  a.deepEqual([starts,steps],[base+1,before]);let s=create(1);
  const poll=()=>pair(ms,{status:s.phase,state:s});const frames=[w,await poll()];
  const first=quick?['bomb','bomb']:h?['bomb','left']:['right','bomb'];
  const input=(i,seq,c)=>post('input',{...ms[i],seq,action:first[i]},c);
  await input(0,2,409);await Promise.all([input(0,1),input(1,1)]);await input(1,1,409);
  mock.timers.tick(99);await poll();a.equal(steps,before);
  for(let t=1;t<=17;t++){
   mock.timers.tick(t===1?1:100);s=step(s,t===1?first:['idle','idle']);frames.push(await poll());
  }
  a.equal(s.phase,'over');await input(0,2,409);tick(599);await poll();a.equal(steps,before+17);
  await post('leave',host);tick(599);frames.push(await pair(ms,closed));tick(1);await post('state',peer,404);
  const copy=structuredClone(frames);
  for(const i of [0,1]){
   const z=P(null,frames[18],i);a(z.inputLocked&&z.view.kind==='unknown'&&z.view.message==='Đã kết thúc; chưa xác định kết quả');
   for(const x of frames)for(const y of copy){
    const v=P(x,y,i);a.equal(v.decision,classify(x,y));a(same(v,project(x,y,i,false)));a(v.snapshot===(v.decision==='accept'?y:x));
    stats[v.decision]++;parity++;
   }
   const c=structuredClone(frames[2]);c.state.players[0].x++;
   const bad=P(frames[2],c,i);a(bad.decision==='resync'&&bad.inputLocked&&bad.snapshot===frames[2]&&bad.announce);
  }
  a(same(copy,frames));console.log(mode,frames.length,s.tick,parity);
 }
 const left=await post('lobby/create',{seat:0}),other=await post('lobby/join',{room:left.room,seat:1});
 await ready(other);await post('leave',other);a(same(await state(left),closed));
 const idle=await post('lobby/create',{seat:1});tick(599);await ready(idle);tick(599);await post('lobby/join',idle,409);tick(1);await post('state',idle,404);
 const q=await post('create',{}),j=await post('join',{room:q.room},200,1);
 await post('input',{...q,seq:1,action:'bomb'});await post('leave',j);tick(1);a(same(await state(q),closed));
 a.deepEqual([tries,starts,steps,parity],[5,4,51,2400]);console.log({tries,starts,steps,posts,parity,stats});
}finally{
 for(const agent of agents)agent.destroy();try{await app?.close();await app?.close()}finally{mock.timers.reset()}
}
console.log('cleanup ok');
JS
```

## Nguồn và giới hạn

SHA-256 nguyên byte đo bằng `sha256sum` từ gốc. Ngoài G và docs, path dưới `boomba/`. `r1/*qa` chỉ dẫn nguồn theo common, không lấy số hay verdict; bản ghi build và fix là khai báo tác giả, không phải đo độc lập.

```text
f60a5f19c5406f2aae11a887de5b039e7278f9f3e2c60258b7f232035fcb49d2 G/repair-plan.json:11–50,83–90
e327ffdb9d6159b97fbc16fa6f9bc37aca92a5ff5285d30bc20129e2226a5255 G/r1/a-review.md:5–10
6d1a18ca447b49a42004e9be7a74d9a1b6f7e2b9961334bfbc305ed04cefa5e5 G/r1/a-qa.md:39–53
56b68ea46ea1c4f3344f84d342961066bdc1bb351d7a5a41c75f264170add6e2 G/r1/b-qa.md:43–47
2e22ded8b498cbd220fa5ceab726353f2d07869bcabb613e25de9c48a94e2e60 G/build/server.md:1–16 worker7
532270b437ade4b267b06a16177d7b6abf4c4f2a87eb0c6664dc739f9eff15a4 G/build/app.md:1–16 worker8
3c96f98a303666eea69d6a74d1c4d02bfc3fdd5deee7616c92487b39f6b06161 G/build/runtime.md:1–12,33–54 worker9
b04c80daf8680e03e1af1fb1e2d27abcd480725b9ff68b6928b0cfff8ea078c2 G/build/hud.md:1–18 worker10
934eed28ef62323e6be0a1c46492540e4e8462651e335505ade1dbc1a23ff902 G/build/sync.md:1–14 worker11
bf09d9892bcf16e055d5d5914331268b855dd65869a3cfbae00084ba53a642b8 G/build/practice.md:1–11 worker12
e5ddbf3f9211c1c1c2fbaaea1871f3e0a090c0d8bdb92dd57d06260185c31618 G/fix/sync-ui.md:1–36 worker9
0dcccc448cb8d0d7be6d781b3b5cd13e82e3a0864010fefc62d6aab02fc9a00d G/fix/recovery.md:1–38,45 worker9
a4b10f584e9f89bc3b949dff530fc84903858ea15c25d54175bbb73940290889 G/fix/controls.md:1–78,86–88 worker9
1243da45e43242180bf8d09f6fe535e5f29e841644d483726a608588e21e1e71 spec-001b/flows.md:41–59,84–170 K01–03 D01–04 T23–42/46–48
4a3307f9cd28d57e48ba368d6c68a692f75e8876c2ebd0405c8a5c474290e89e gates/002/integration.md:33–53
5548a656fc81f25060c78fd9149b84e1cce855f232039abc643451eabb6f94d9 app/HANDOFF.md:5–15
91197da3ef5019e1633b7960cb675bf5480612332bb99d54617d0c974f80ba1c client/HANDOFF.md:32–34
28301e01e5aeb1d760cd61fd51b269588c7123260b068c8f0d14ecc7ade708f6 core/HANDOFF.md:36–44
d220cf3c04243d223074667493df4b24511d2c7a494662ca298cc7c6bebda1ac server/HANDOFF.md:10–16
1944e3e1772898b71a707c47e76ceb68d42a6cd4842d8dfb5ece1090f289f2a3 next-001c/client/HANDOFF.md:11–17
3839707001cd48251dd527c23e14809c613d3b967811cef0fedca4574a18982e next-001c/rooms/HANDOFF.md:7–20
f165684da4c8eb50767bdf6fb23912b19c24dd7c2308e46b8dd60f2a3f74115f next-002/projection/HANDOFF.md:7–11
cecd96c0dac19418d407ef5c39b10404c33a2d9c485bbf4ddb84cc7220fccad7 server/test/lifecycle.test.mjs:40,57,85
358963d0a5655dc284f1a8834edc01470a59116bd7929ef0926099e5a3014f47 server/test/rooms.test.mjs:46,68,91,111,120
d054d581fe296515579a43426d615b5d9a895aa3b77f3c57af507076e963420e app/test/start.test.mjs:26–123
4c34259f3acec73e3b784dfbb775abec3a0df2473a25968d3e0ee7b2639b2d57 app/test/loopback.test.mjs:25–76
5c1b21bd08d27c43e03765c8bb4eea2cde2515ac7b7306383d698e00d2ad5210 core/index.mjs:24–31,107–129
5a2495839048f67bf71dbd3735b96be42dd7b09c693e9e402baffd244043b2f6 next-001c/rooms/transition.mjs:7–31
724aee3d37be2accbb6b1d98e6a97333dc8a1dda6124d92103f20b01f4d5d1c3 next-001c/client/result.mjs:16–56
c68ca248535ab4469fea301f9b0433dc61f2889199ce526245fd1d14ee199841 next-002/projection/project.mjs:5–19
0424245bea457baf4083e2aba3a8695277958467cc40006a555894160453134a next-001c/core/replay.mjs GET
817ed62af1a6dc91c401388f38deeff8b13fc3bed7cfdb928deb6dd575021383 next-002/intent/intent.mjs GET
5b89ebf0c72e546815daede914adbc3fd74e40e4cb733b8945219fe01512f98b next-002/drill/drill.mjs GET
6381a1220736e9e94b10e45318b79bed18bd4ee4bd6f3381d32bf2995ed62c84 docs/research/feature-evidence-matrix.md:20–35
e92600da4b5db608a65080eaee6a84f625eb78662475b4a9e2e778c17d10b10a docs/research/gameplay-events-r4.md:7–48
```

Tin cậy cao cho các phép đo local trên M2 theo CONTRACT 003, không ngoại suy mọi lịch xen kẽ. Matrix và R4 là mô tả dẫn xuất, tin cậy vừa cho hình phòng/tia rời rạc, thấp cho luật; bản reports trùng và ghi chú cùng clip không tính độc lập. Mốc phát khác HUD; Cường Trịnh đăng 28/05/2018 UTC+7 không xác nhận ngày quay/bản. Giờ UTC, trường tác giả/ngày không nêu, luật lịch sử và quyền media UNKNOWN; không dùng media. Không cần Muse tra Internet/YouTube cho gate kỹ thuật này.

**Rủi ro và tiếp theo:** chỉ loopback tin cậy, ghế không xác thực; poll có thể giữ phòng lâu; giả định core đồng bộ hợp lệ, không đo browser/AT hay độ trễ thực. Muse chuyển qua supervisor cho orchestrator đối chiếu riêng các gate r2 trên cùng M2; recheck chỉ khi đủ điều kiện plan. Không nghiệm thu toàn sản phẩm hay đề nghị tích hợp.
