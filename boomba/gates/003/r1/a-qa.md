BLOCKED 12d7bb6fb42c50dbab75d9a89ae24a6a453763592e67046a23c8497bb1b440dd

**worker12 · qa-a-003 · R1 · 2026-12-26.** Chỉ QA server7/app8/sync11. Chỉ ghi `boomba/gates/003/r1/a-qa.md`. Thiếu 7 lượt hoàn chỉnh do lỗi lịch probe của QA; không quy lỗi sản phẩm, không ký CLEAN, không tự retry. Không nghiệm thu B hay module cũ.

**A-QA-003-01 · chặn đo · owner QA12, chỉ file này.** Probe HTTP nguyên bản bên dưới exit 1: `round:3, t:25, checks:1894, match:false`. Mong đợi R17 `over` ở t25. Lịch `cases[3]` của tôi cho ghế 0 `M+'-LLL'`, thừa left ở t11. Theo `next-002/rules/cases.test.mjs:188–200` và `rules/HANDOFF.md:37` phải idle từ t11: đứng (3,4), cách bom (6,4) đúng 3. Lịch đã chạy đưa ghế 0 tới (2,4), ngoài tia, nên oracle vẫn play (`core/index.mjs:42–65,77–102,113–127`). Đây là suy luận từ lịch và mã, không phải body HTTP t25. Đếm theo probe: 94 check đầu gồm rời chờ, các lượt 0–2 thêm 558+424+422; lượt 3 thêm 91+46+4+9+4+240+1+1 = 396. Check 1894 là điều kiện tick/phase ngay sau `step`, trước `pair` t25. Không có đối chiếu HTTP t25 hoặc số tổng cuối. Giữ nguyên probe làm bằng chứng.

**Đề nghị orchestrator qua supervisor:** cấp phiên mới cho QA sửa lịch trong RAM thành `M+'-LL'` (idle đệm), không đổi oracle/assertion, chạy lại đủ 10/10, chủ 5/5, 1422 cặp tick tiến + t0 và ca rời chờ, GET, regression, M/D không drift trước khi đóng ID. Không dùng số liệu dở thay gate. Ghế không xác thực, chỉ loopback tin cậy; chưa kiểm browser, focus, tab nền, p95. Không phát hành.

### Đo độc lập · Node v24.22.1 · đường kỹ thuật dưới boomba/

`timeout 60s node --test boomba/{app,server,core}/test/*.test.mjs boomba/client/test/sync.test.mjs` → exit 0, 59/59. Riêng từng `timeout 60s node --test boomba/$d/*.test.mjs` với `next-001c/rooms` 45/45, `next-001c/harness` 2/2, `next-002/rules` 20/20, `next-002/projection` 16/16, `next-002/parity` 2/2. Mỗi lệnh exit 0, tổng 144/144, fail/skipped/todo/cancelled đều 0; `set -eo pipefail`, lọc chỉ thống kê runner. Hồi quy gồm nhanh 001, vòng đời, import/clock/close và tái dùng cổng động, concurrent ready/create đúng một lần bằng fixture (`server/test/lobby.test.mjs:73–284`, `app/test/start.test.mjs:26–122`, `app/test/loopback.test.mjs:25–76`, `app/test/assets003.test.mjs:29–cuối`, `client/test/sync.test.mjs:24–cuối`). Không cộng probe vào runner.

| HTTP (chỉ số từ 0) | chủ | tick tiến đã so | seq cuối 0/1 | over.winner thô | lệch cặp đã so |
|---|---:|---:|---|---|---:|
| phụ, leave waiting → closed hai bên | 1 | 0 | — | — | 0 |
| 0, di chuyển, dây chuyền, nhặt | 0 | 38 | 12/1 | 1 | 0 |
| 1, R16 | 1 | 24 | 11/7 | 0 | 0 |
| 2, R18 | 0 | 24 | 10/7 | null | 0 |
| 3, lịch sai | 1 | 24/25 | — | chưa đo | 0 đến t24 |
| 4–9 | — | chưa chạy | — | — | — |

Hai Agent HTTP thật, `start({port:0})`, chỉ mock interval. 3/10 trọn lượt (chủ 0/1 = 2/1), 86 cặp tick tiến hoàn tất + 24 suy theo điểm dừng; thêm t0 và 99 ms. Hai ghế khớp sâu nhau và `create(1)`/`step` mỗi 100 ms trong phần đã đo. T16 fuse 1/4, t17 hết bom, 8 ô tia, khối thành đồ, t21 nhặt tăng tầm 3. Trên các lượt hoàn tất: sai schema 400, lạ 404 (kiểm đầu probe), ghế trống/bận/đầy, trộn join, seq sai, input trước/sau play 409; ready trùng/hủy và 1000 ms chờ không khởi động; ready cuối t0 sạch, seq 1 riêng. Over giữ thêm 300 ms trước leave rồi closed/null. `projectRoom` so poll thật với `project(...,false)` (riêng null/đổi roster dùng kỳ vọng mở rộng); duplicate, stale, resync, over unknown khóa nhập. K03 tắt, true/false trong test không duyệt. `finally` hủy Agent, đóng app, reset mock. Không phải 10 lượt browser.

**GET** stdin exit 0: 11/11 HTTP 200 đúng byte file, MIME và UTF-8 fatal. `/` HTML 4401 B; `/client/style.css` CSS 3870; JS `text/javascript; charset=utf-8`: `/client/{main,sync,hud,practice}.mjs` 18840/3213/1540/4939; `/core/index.mjs` 4219; `/next-001c/{client/result,core/replay}.mjs` 1991/853; `/next-002/{intent/intent,drill/drill}.mjs` 1357/1306. VM link 9/9 module từ main, 9 cạnh tĩnh, 1 import động trỏ đúng core (`client/main.mjs:1–5,80`), không `node:`. 4/4 ngoài danh sách 404, gồm transition/project. Không evaluate UI. Đóng app trong finally.

### Snapshot và căn cứ READ/PROPOSE

M trước = sau = dòng đầu, 61 file. Từ gốc `set -eo pipefail; find boomba -type f ! -path 'boomba/gates/*' -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum`; D thay find bằng `printf '%s\0'` với chính xác các path owner giao. Exit 0. Đối chiếu SHA-256 nguyên byte sau build 17/17, READY và D 6/6 theo `gates/003/build/<owner>.md` dưới đây. D nhóm A không đổi sau đo; B chỉ kiểm nhận dạng.

```text
server:1–11    worker7  d58aff11a164ab410e64139e49bb820ee8ec5e0b08f6f7812d1dc544bd5cd614
app:1–16       worker8  a07a8403487e1952e5b47eab1a49f382d61b0ba3e82b6a2414294fd840b1ae15
sync:1–14      worker11 12abc80e925934b97019428d8c68a974a4f55457087b912e2fbcab7bcee6e2f6
runtime:1–12   worker9  cf1211f64a4a1002537f908ddeeded7ae1c2928c4e19ed83ac592c019596b0c8
hud:1–18       worker10 03fe6500c9ba51fa752b126b0806548129ff03397ad956446a7fcbf2210165cc
practice:1–11  worker12 5cad9ef162eb862726b21db1c595f27de1807e4ee176a0bf89e921de445598c0
```

Giao kèo 003 và `app/CONTRACT.md:7–41,43–76`, `app/README.md:15–37` ưu tiên hơn mô tả cũ. `server/index.mjs:5–22,36–48,80–149`, `app/start.mjs:5–17,25–77`, `client/sync.mjs:24–72`, `next-002/projection/project.mjs:5–19`, `next-001c/client/result.mjs:16–55`. HANDOFF.md: app:5, server:5–16, client:5–13, core:7–16; next-001c/client:7–13, rooms:7–16, harness:7–10; next-002/rules:17–40, projection:7–11, parity:7–14. `spec-001b/flows.md:41–55,111–157,163–170` K01–03 D01–04 T23–31/35–42/47–57 B01/05/06; `gates/002/integration.md:33–53` chỉ baseline. Tin cậy cao trong phạm vi đã so, chưa đủ ký A.

Nguồn local dẫn xuất, SHA-256 toàn byte (tác giả/ngày không ghi: UNKNOWN):

```text
1243da45e43242180bf8d09f6fe535e5f29e841644d483726a608588e21e1e71  spec-001b/flows.md
4a3307f9cd28d57e48ba368d6c68a692f75e8876c2ebd0405c8a5c474290e89e  gates/002/integration.md
6381a1220736e9e94b10e45318b79bed18bd4ee4bd6f3381d32bf2995ed62c84  F docs/research/feature-evidence-matrix.md:20–35
e92600da4b5db608a65080eaee6a84f625eb78662475b4a9e2e778c17d10b10a  R docs/research/gameplay-events-r4.md:7–48 = reports/Giải mã diễn biến trận Boom Bá.md (cmp 0)
2abab2540d8680979c158e86735cacdda66b916194ef753b62b0f53321eaefc7  A A-bombs.md
7569bf023f050b469ba6c8d9d7799dcb4d00f4f7979ddbce796a9a3d93a98c69  B B-endgame.md
b243ee75b5b8f70d842d619339916bcbb36f3883ecd20e34f48377859a066166  C C-rescue.md
```

A/B/C tại `research_notes/Giải mã diễn biến trận Boom Bá/`:1–7, cùng nhóm R, không cộng độc lập. F26–35, R24–35/A thuật lại tâm tia gần vật, không đo ngòi; R39–46/B thiếu qua 0; R11–20/C `hkW80JDeLAA` 00:18–26 và 03:24–32 cùng nguồn Cường Trịnh, không thấy thao tác cứu. Mẫu không liên tục, mốc phát ≠ HUD; đăng 28/05/2018 UTC+7 không phải ngày quay/bản, giờ UTC UNKNOWN. Tin cậy thấp cho suy luật lịch sử 2018: UNKNOWN. Ghế/ready, tầm, ngòi, dây chuyền, vật phẩm, hòa chỉ local/suy luận. Không đủ chứng cứ kẹt/cứu, không thêm cứu, kinh tế hoặc thưởng. Quyền tái dùng media UNKNOWN; chỉ mã/vẽ dự án. **Muse** nếu xét lịch sử riêng: có tư liệu hợp quyền liền hình gắn bản Việt 2018 trên Internet/YouTube cho chọn ghế/ready/hủy, đặt đến tâm tia, tiếp xúc cứu và qua HUD 0 tới kết quả không? Không thiếu nguồn kỹ thuật; blocker là phép đo.

### Probe tái chạy từ gốc

Mỗi khối chạy riêng: `set -eo pipefail; sed -n '/^```js HTTP$/,/^```$/p' boomba/gates/003/r1/a-qa.md | sed '1d;$d' | timeout 60s node --input-type=module - 2>/dev/null`; với `GET` thay `HTTP` bằng `GET` và thêm `--experimental-vm-modules` sau `node`. Chỉ stdout tổng hợp; lỗi trả nonzero.

```js HTTP
import {mock} from 'node:test'
import {Agent,request} from 'node:http'
import {isDeepStrictEqual as eq} from 'node:util'
import {start} from './boomba/app/start.mjs'
import {create,step} from './boomba/core/index.mjs'
import {projectRoom} from './boomba/client/sync.mjs'
import {project} from './boomba/next-002/projection/project.mjs'
import {resultView} from './boomba/next-001c/client/result.mjs'
let app, round=-1, t=0, checks=0, parity=0, projections=0, refs=0
const ids=new Set(), counts={}, decisions={}, seats=[0,1]
const check=x=>{checks++; if(!x) throw Error()}
const agents=seats.map(()=>new Agent({keepAlive:true,maxSockets:1}))
const clock=mock.timers
const tick=(ms=100)=>clock.tick(ms)
function client(i){
  return async (path,body,code=200)=>{
    const res=await new Promise((resolve,reject)=>{
      request(app.url+'/api/'+path,{method:'POST',agent:agents[i],
        headers:{'Content-Type':'application/json'}},resolve).on('error',reject).end(JSON.stringify(body))
    })
    const chunks=[]; for await(const c of res) chunks.push(c)
    const v=JSON.parse(Buffer.concat(chunks).toString())
    check(res.statusCode===code && res.headers['content-type'].startsWith('application/json'))
    if(code!==200) check(eq(Object.keys(v),['error']) && typeof v.error==='string' && v.error.length>0)
    else if(['input','ready','leave'].includes(path)) check(eq(v,{ok:true}))
    const key=path+':'+code; counts[key]=(counts[key]||0)+1
    return v
  }
}
const post=seats.map(client)
function compare(a,b,i,d){
  const p=projectRoom(a,b,i)
  check(p.decision===d)
  if(!a || (d==='accept' && a.lobby && b.lobby)){
    const view=resultView({mode:'room',...b,seat:i,k03Approved:false})
    check(eq(p,{decision:d,snapshot:b,view,announce:true,inputLocked:b.status!=='play'}))
  }else{check(eq(p,project(a,b,i,false))); refs++}
  if(p.snapshot?.status==='over' && d!=='resync') check(p.inputLocked && p.view.kind==='unknown' && p.view.message==='Đã kết thúc; chưa xác định kết quả')
  projections++; decisions[d]=(decisions[d]||0)+1
}
const M='DDD'+'RRRR', N='UUU'+'LLLL'
// [chuỗi ghế 0, chuỗi ghế 1, tick kết thúc, winner thô]; thiếu = idle
const cases=[['BRRBRRR'+'-'.repeat(10)+'LLLDB','L',38,1],
  [M+'BLLL',N,24,0],[M+'BLL',N,24,null],
  [M+'-LLL',N+'LB'+'R'.repeat(4),25,1],
  ['-'.repeat(599)+'R','-'.repeat(599)+'L',600,null]]
const actions={U:'up',D:'down',L:'left',R:'right',B:'bomb','-':'idle'}
async function run(h,k){
  const g=1-h, prev=[null,null], seq=[0,0], both=[true,true], none=[false,false]
  t=0
  const host=await post[h]('lobby/create',{seat:h}), {room}=host
  check(typeof room==='string' && room.trim() && !ids.has(room) && eq(host,{room,seat:h})); ids.add(room)
  const mem=i=>({room,seat:i}), ready=(i,ready,c)=>post[i]('ready',{...mem(i),ready},c)
  const input=(i,seq,action,c)=>post[i]('input',{...mem(i),seq,action},c)
  const wait=(occupied,ready)=>({status:'waiting',state:null,lobby:{occupied,ready}})
  const one=i=>seats.map(j=>i===j)
  const poll=async(i,want)=>{
    const b=await post[i]('state',mem(i)); check(eq(b,want))
    compare(prev[i],b,i,eq(prev[i],b)?'duplicate':'accept'); prev[i]=b; return b
  }
  const pair=async want=>{
    const [a,b]=await Promise.all(seats.map(i=>poll(i,want)))
    check(eq(a,b)); return a.state
  }
  const leave=async()=>{
    await post[g]('leave',mem(g)); await pair({status:'closed',state:null})
    await ready(h,true,409); await post[g]('lobby/join',mem(g),409)
  }
  await poll(h,wait(one(h),none))
  await post[g]('lobby/join',mem(h),409); await post[g]('join',{room},409)
  await post[g]('state',mem(g),409); await ready(g,true,409); await ready(h,1,400)
  await ready(h,true); tick(300); await poll(h,wait(one(h),one(h)))
  check(eq(await post[g]('lobby/join',mem(g)),mem(g)))
  for(const i of seats) await post[g]('lobby/join',mem(i),409)
  await pair(wait(both,one(h))); await ready(h,true); tick(200); await pair(wait(both,one(h)))
  await ready(h,false); await ready(h,false); await pair(wait(both,none))
  await ready(g,true); await input(h,1,'bomb',409); tick(500); await pair(wait(both,one(g)))
  if(k<0) return leave()
  await ready(h,true); await ready(h,true,409)
  let s=create(1); const frame=()=>({status:s.phase,state:s})
  await pair(frame()); const zero=prev.slice()
  for(const i of seats) await input(i,2,'bomb',409)
  const [a,b,end,winner]=cases[k], base=parity
  for(t=1;t<=end;t++){
    const act=[a,b].map(str=>actions[str[t-1]??'-'])
    for(const i of seats) if(act[i]!=='idle'){
      await input(i,++seq[i],act[i]); if(seq[i]===1) await input(i,1,'bomb',409)
    }
    if(t===1){tick(99); await pair(frame()); tick(1)}else tick()
    s=step(s,act); check(s.tick===t && s.phase===(t===end?'over':'play'))
    const x=await pair(frame()); parity++
    if(t===1) for(const i of seats) compare(prev[i],zero[i],i,'stale')
    if(k===0){
      if(t===1) check(x.players[1].x===10 && x.bombs[0].fuse===16)
      if(t===16) check(eq(x.bombs.map(z=>z.fuse),[1,4]) && x.grid[2][3]==='+')
      if(t===17) check(!x.bombs.length && x.blasts.length===8 && x.grid[2][3]==='*' && x.players[0].x===6)
      if(t===21) check(x.players[0].range===3 && x.grid[2][3]==='.' && x.players[0].y===2)
    }
    if(k===3 && t===8) check(x.players[1].range===3 && x.grid[4][6]==='.')
    if(k===4 && t===600) check(x.players.every(p=>p.alive) && x.players[0].x===2 && x.players[1].x===10)
  }
  check(s.winner===winner && seq.every(n=>n>0)); t=end
  for(const i of seats){compare(prev[i],zero[i],i,'resync'); await input(i,seq[i]+1,'bomb',409)}
  tick(300); await pair(frame()); compare(zero[g],prev[g],g,'accept')
  await leave(); console.log({round,h,k,t,winner,seq,pairs:parity-base,match:true})
}
try{
  clock.enable({apis:['setInterval']}); app=await start({port:0})
  check(/^http:\/\/127\.0\.0\.1:\d+$/.test(app.url))
  await post[0]('lobby/create',{seat:'0'},400)
  await post[1]('lobby/join',{room:crypto.randomUUID(),seat:1},404)
  await run(1,-1)
  for(round=0;round<10;round++) await run(round%2,round%5)
  check(ids.size===11 && parity===1422)
  console.log({counts,checks,parity,projections,refs,decisions})
}catch{console.log({round,t,checks,match:false});process.exitCode=1}
finally{for(const agent of agents) agent.destroy(); try{await app?.close()}finally{clock.reset()}}
```

```js GET
import {readFile} from 'node:fs/promises'
import {SourceTextModule} from 'node:vm'
import {start} from './boomba/app/start.mjs'
let app, path, edges=0, dynamic=0
const check=x=>{if(!x) throw Error()}
const modules=new Map(), main='/client/main.mjs'
try{
  app=await start({port:0}); check(/^http:\/\/127\.0\.0\.1:\d+$/.test(app.url))
  for(path of ['/','/client/style.css',main,'/core/index.mjs','/client/sync.mjs','/client/hud.mjs',
    '/client/practice.mjs','/next-001c/client/result.mjs','/next-001c/core/replay.mjs',
    '/next-002/intent/intent.mjs','/next-002/drill/drill.mjs']){
    const r=await fetch(app.url+path,{redirect:'error'}), b=Buffer.from(await r.arrayBuffer())
    const mime=path==='/'?'html':path.endsWith('.css')?'css':'javascript'
    check(r.status===200 && r.headers.get('content-type')===`text/${mime}; charset=utf-8`)
    check(b.equals(await readFile('boomba'+(path==='/'?'/client/index.html':path))))
    const src=new TextDecoder('utf-8',{fatal:true}).decode(b)
    if(mime==='javascript'){
      check(!src.includes('node:'))
      modules.set(path,new SourceTextModule(src,{identifier:path}))
      for(const m of src.matchAll(/\bimport\s*\(/g)){
        check(path===main && src.slice(m.index).startsWith("import('../core/index.mjs')") && new URL('../core/index.mjs',app.url+path).pathname==='/core/index.mjs'); dynamic++
      }
    }
    console.log(path,b.length,true)
  }
  await modules.get(main).link((spec,from)=>{
    check(/^\.\.?\//.test(spec)); const u=new URL(spec,app.url+from.identifier)
    check(u.origin===app.url && !u.search && !u.hash && modules.has(u.pathname)); edges++; return modules.get(u.pathname)
  })
  check(modules.size===9 && edges===9 && dynamic===1 && [...modules.values()].every(m=>m.status==='linked'))
  for(path of ['/next-001c/rooms/transition.mjs','/next-002/projection/project.mjs','/client/','/server/index.mjs']){
    const r=await fetch(app.url+path,{redirect:'error'}); await r.arrayBuffer(); check(r.status===404); console.log(path,404,true)
  }
  console.log({edges,dynamic,linked:modules.size})
}catch{console.log({path,edges,dynamic,match:false});process.exitCode=1}
finally{await app?.close()}
```
