PASS 9805e2666c1a126bd8f63c27e7d9b01d38cecadf98accaebf1a11f815c41838e

## worker8 · 002 · QA độc lập CRB-1

**Đóng CRB-1 ở QA trên P này.** B về menu khi Response join 200 còn bị giữ. Sau khi thả, chỉ client gửi đúng một leave khớp cả phòng và ghế của membership join. Không có request state của B. Client nhận ACK, chờ thêm 325,885 ms rồi A đọc HTTP 200 `closed/null`. **FALLBACK DOM+HTTP theo INFRA-BROWSER r1, không phải browser E2E.** Chỉ ghi `boomba/gates/002/code/qa.md`.

### Thứ tự hoàn thành từ gốc boombaonline

1. Băm trước, exit 0, P đầu `9805e2666c1a126bd8f63c27e7d9b01d38cecadf98accaebf1a11f815c41838e` khớp P giao.
2. `timeout 60s node --test boomba/client/test/client.test.mjs boomba/app/test/loopback.test.mjs` kết thúc exit 0: **15/15**, client 14 (3 CRB-1: join trễ, từ chối/mất xác nhận, đổi lượt), loopback 1; fail/cancelled/skipped/todo đều 0.
3. `timeout 60s node --input-type=module` qua stdin đúng một lần, Node v24.22.1, exit 0. `start({port:0})` thật tại 127.0.0.1, A dùng fetch riêng; B `mount` DOM tối thiểu, timer thật. Mỗi chốt dùng `cap` giới hạn 5 s. Đã thả chốt, dọn timer và đợi app đóng trước khi kết thúc probe. Không retry.
4. Băm sau, exit 0, P cuối `9805e2666c1a126bd8f63c27e7d9b01d38cecadf98accaebf1a11f815c41838e`.

Lệnh chung cho 1 và 4:

```sh
set -eo pipefail; find boomba/app boomba/client boomba/core boomba/server -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum
```

### Trích mã đo đã chạy

Một `win.fetch` của B lưu cả yêu cầu bất ngờ hoặc bị hủy trước khi gọi transport. Bản sao body JSON chỉ trong RAM. Trả Response gốc sau khi đọc clone.

```js
  async fetch(path,options={}){
    calls.push({path,method:options.method??"GET",body:structuredClone(options.body)});
    const url=new URL(path,app.url);check(url.origin===app.url);
    const response=await fetch(url,{...options,redirect:"error"});
    if(path==="/api/join"){
      const member=await response.clone().json();
      held.resolve({http:response.status,member});
      await cap(release.promise);
      options.signal?.throwIfAborted();
    }
    if(path==="/api/leave"){
      const data=await response.clone().json();
      ackResponse=response;ackRead=true;
      ack.resolve({http:response.status,ok:data.ok,exact:Object.keys(data).length===1});
    }
    return response;
  }
```

Chốt `handled` quan sát client xóa thông báo đang xác nhận sau ACK; kiểm tra thêm `bodyUsed` trên Response gốc. `delay` và `flush` là `setTimeout` và `setImmediate` từ `node:timers/promises`.

```js
async function cap(p){
  let id;
  try {return await Promise.race([p,new Promise((_,reject)=>{id=setTimeout(()=>reject(new Error("limit")),5000)})]);}
  finally {clearTimeout(id);}
}
// …
Object.defineProperty(doc.getElementById("error"),"textContent",{get(){return message},set(v){message=v;if(ackRead && v==="") handled.resolve()}});
// …
    const a=await cap(postA("/api/create",{}));
    check(a.http===200 && a.data.seat===0 && typeof a.data.room==="string" && a.data.room.trim().length>0);
    stage="mount+join";
    mount(doc,win);ui.code.value=a.data.room;check(ui.join.fire("submit"));
    const {http,member}=await cap(held.promise);
    const joinBody=JSON.parse(calls.find(c=>c.path==="/api/join").body);
    const roomNonempty=typeof member.room==="string" && member.room.trim().length>0;
    const sameA=member.room===a.data.room,sameJoinBody=member.room===joinBody.room;
    check(http===200 && member.seat===1 && roomNonempty && sameA && sameJoinBody);
    stage="back";
    const inMatch=ui.menu.hidden===true;
    ui.back.fire("click");await cap(flush());
    const menu=ui.menu.hidden===false && ui.match.hidden===true;
    const beforeLeave=calls.filter(c=>c.path==="/api/leave").length;
    check(inMatch && menu && beforeLeave===0 && calls.length===1 && message.length>0);
    stage="leave";
    release.resolve();
    const confirmed=await cap(ack.promise);
    check(confirmed.http===200 && confirmed.ok===true && confirmed.exact);
    stage="client-ack";
    await cap(handled.promise);
    const clientAck=ackResponse.bodyUsed && message==="";check(clientAck);
    stage="wait";
    const t=performance.now();await cap(delay(325));
    const ms=performance.now()-t;check(ms>=300);
    stage="state-A";
    const end=await cap(postA("/api/state",a.data));
    check(end.http===200 && end.data.status==="closed" && end.data.state===null);
    stage="trace-B";
    const state=calls.filter(c=>c.path==="/api/state").length;
    const join=calls.filter(c=>c.path==="/api/join").length;
    const leave=calls.filter(c=>c.path==="/api/leave").length;
    const paths=calls.map(c=>`${c.method} ${c.path}`);
    check(join===1 && leave===1 && state===0 && paths.length===2 && paths[0]==="POST /api/join" && paths[1]==="POST /api/leave");
    const leaveBody=JSON.parse(calls.find(c=>c.path==="/api/leave").body);
    const sameRoom=leaveBody.room===member.room,sameSeat=leaveBody.seat===member.seat;
    check(sameRoom && sameSeat);
    // …
  } finally {
    release.resolve();for(const id of timers)clearInterval(id);timers.clear();
    if(app)await app.close();
  }
```

Output probe, không in mã phòng hay body:

```text
{"node":"v24.22.1","createHTTP":200,"A":0,"joinHTTP":200,"B":1,"roomNonempty":true,"sameA":true,"sameJoinBody":true,"inMatch":true,"menu":true,"beforeLeave":0,"paths":["POST /api/join","POST /api/leave"],"join":1,"leave":1,"state":0,"leaveSeat":1,"sameRoom":true,"sameSeat":true,"ack":{"http":200,"ok":true,"exact":true},"clientAck":true,"ms":325.88491700000003,"stateA":{"http":200,"status":"closed","state":null}}
cleanup complete
```

### Nguồn, giới hạn và bàn giao

- Dưới `boomba/`: `gates/001b/r1/code-qa.md:1–16` (INFRA-BROWSER); `gates/001c/integration.md:3–7,33–37`, `gates/001c/code/qa.md:15–30` (thiếu bằng chứng trước đây). Kết luận dùng phép đo mới, không suy số poll từ interval vì `online` còn gọi `poll()` ngay.
- CRB-1: `client/test/client.test.mjs:1–89,309–333`, `client/main.mjs:98–163,207–269,306–316`; HTTP: `app/CONTRACT.md:11–30`, `app/start.mjs:18–70`, `app/test/loopback.test.mjs:25–77`.
- Giới hạn: một lịch race trên Node, quan sát đến khi A đọc state; chưa kiểm hành vi trình duyệt thật. Không thiếu nguồn cần Muse. Orchestrator qua supervisor giao worker12 phiên checkpoint mới kiểm lại từ bước 1 trên cùng P; biên bản này không nghiệm thu toàn gate.
