READY

# worker10 · Ý định local hai ghế · chờ review và QA độc lập

Thử nghiệm nguyên bản offline. Chỉ thêm `intent.mjs`, `intent.test.mjs`, `HANDOFF.md` trong `boomba/next-002/intent/`. Không nối DOM, runtime, mạng hay đồng hồ. READY là bàn giao của tác giả, không phải nghiệm thu.

## Hợp đồng ESM

`createIntent()` tạo state mới: bốn cờ đều `false`, `pending: [null, null]`. `reduceIntent(state, event)` trả state kế tiếp; bỏ qua có thể trả cùng tham chiếu. Dùng state do module trả về như dữ liệu chỉ đọc. Cập nhật theo thứ tự nhận, không phát lại sự kiện cũ.

| Sự kiện / lời gọi | Hiệu lực |
|---|---|
| `{type:'focus', value}` | Focus thuộc vùng chơi. |
| `{type:'visible', value}` | Tab đang hiện. |
| `{type:'play', value}` | Local đang chơi; gửi `false` ngay khi `over`, bất kể kết quả. |
| `{type:'active', value}` | Người dùng chủ động điều khiển lượt hiện tại. |
| `{type:'press', seat, action, repeat}` | Chỉ nhận khi cả bốn cờ bật, `repeat === false`, ghế số `0` hoặc `1`, lệnh `up/down/left/right/bomb`. Giữ lần hợp lệ đầu tiên mỗi ghế, không có hàng đợi. |
| `{type:'navigate'}` hoặc loại khác | Bỏ qua. Bên gọi phải tách điều hướng UI khỏi `press`, không biến lần chọn chơi lại thành lệnh trận. |
| `{type:'restart'}` | Đổi lượt kể cả giữa khi chơi: xóa cả hai ghế, đặt lại cả bốn cờ. Cần báo lại điều kiện, gồm `active:true` qua sự kiện `active` mới, rồi nhấn mới. |
| `takeTick(state)` | Trả `{state, actions}`. `actions` là cặp mới theo thứ tự ghế 0, 1; ghế trống là `idle`. State trả về giữ cờ và đã xóa cả hai ghế. |

Chỉ `value === true` bật cờ. Mất bất kỳ điều kiện nào xóa cả hai ý định; bật lại không khôi phục chúng. Báo lặp cùng giá trị không làm mất lệnh. `idle` không phải lần nhấn. Bên gọi phải dùng **state trả về** sau mỗi sự kiện và tick; lấy lại từ state cũ sẽ cho cùng kết quả cũ.

```js
import { createIntent, reduceIntent, takeTick } from './intent.mjs';

let s = createIntent();
for (const type of ['play', 'focus', 'visible', 'active']) {
  s = reduceIntent(s, { type, value: true });
}
s = reduceIntent(s, { type: 'press', seat: 0, action: 'right', repeat: false });
const first = takeTick(s);            // actions: ['right', 'idle']
const second = takeTick(first.state); // actions: ['idle', 'idle']
```

## Kiểm tra của tác giả từ gốc boombaonline · Node v24.22.1

| Lệnh | Quan sát |
|---|---|
| `node --check boomba/next-002/intent/intent.mjs` | exit 0, không lỗi cú pháp |
| `node --check boomba/next-002/intent/intent.test.mjs` | exit 0, không lỗi cú pháp |
| `timeout 60s node --test boomba/next-002/intent/intent.test.mjs` | exit 0, 1 suite, 15/15 đạt; fail/cancelled/skipped/todo đều 0; `duration_ms 114.736426` của runner |

1/16 tổ hợp cờ nhận lệnh. Replay 001c với seed 1 nhận trực tiếp 3 cặp từ 3 tick, trả 4 trạng thái (tick 0–3); hai ghế di chuyển, ghế 1 đặt một bom, tick trống không lặp. Chạy lại cùng đầu vào cho trace bằng nhau. Không đo input → hình.

SHA-256 (`sha256sum`) của hai file đã chạy:

```text
817ed62af1a6dc91c401388f38deeff8b13fc3bed7cfdb928deb6dd575021383  intent.mjs
b6ae3c2e9c2a2ddedf9a5dc11104725b512d9d8c057e65653977b2d899b47adc  intent.test.mjs
```

## Nguồn cục bộ · đường dẫn từ boomba/

`sha256sum -c -` khớp 2/2 mục EP và CT từ `spec-001b/flows.md:182,184`. Các hash còn lại là mốc quan sát, không phải chứng nhận. PASS truy vết không duyệt luật.

| Nguồn, dòng / ID | SHA-256 |
|---|---|
| `app/CONTRACT.md:7–9` · cặp ghế | `e288dced063174471f740e5384b59bf9726998a6585cf4c782570649beafec24` |
| `core/index.mjs:24–31,42–65,107–129` · bước local | `5c1b21bd08d27c43e03765c8bb4eea2cde2515ac7b7306383d698e00d2ad5210` |
| `next-001c/core/replay.mjs:1–25` · replay | `0424245bea457baf4083e2aba3a8695277958467cc40006a555894160453134a` |
| `spec-001b/flows.md:41,45–47,84–88` · K01, D01, T01–05 | `1243da45e43242180bf8d09f6fe535e5f29e841644d483726a608588e21e1e71` |
| `spec-001b/gaps.md:16,24,54,62` · G02/G08 | `291674def1fa2ec0ff67a9a1ba8ac34e4134d743b504df99a0e788253567ad97` |
| `evidence-play/proposal.md:26` · C14 | `a2c043a9c96d321c9d7c10cd4cec292f59e988506452cdb743f7c5ccfc4397d9` |

**Rủi ro và bước tiếp:** reducer không tự phát hiện focus, ẩn tab, trạng thái core hay ý định UI bị gắn nhầm loại. Chuyển đúng phiên bản cho review/QA độc lập, kiểm riêng thứ tự mất điều kiện → đổi lượt → chủ động lại. Không suy phím hoặc độ trễ lịch sử. Nếu cần bổ sung G02/G08/C14, Muse kiểm tra Internet/YouTube: có tài liệu đúng phiên bản và bản ghi được phép cho thấy nhấn, nhả, đổi hướng cùng người chơi và khung hiển thị trên cùng đồng hồ không? Chưa tự tra; không cần nguồn lịch sử để chạy thử nghiệm này.
