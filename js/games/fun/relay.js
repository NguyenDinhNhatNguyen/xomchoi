// Tam sao thất bản, TS1-TS10 in docs/fun-rules.md. Write, draw, guess, draw... then open every chain together.
import { fail, shuffle } from './util.js';

export const id = 'relay', name = 'Tam sao thất bản', MIN = 4, MAX = 12, noBots = true;
export const shared = true; // the table is public; view(g, u) holds only this player's own task
export const MODES = [['full', 'Đủ vòng: ai cũng góp vào mọi chuỗi'], ['short', 'Ván nhanh: mỗi chuỗi 5 người']];
export const SECONDS = [60, 90, 120, 180];
export const roundClock = true;
export const clockKey = (g) => (g.phase === 'make' ? `m${g.step}` : g.at ? `s${g.at.c}.${g.at.k}` : 'done');
export const clockSec = (g) => (g.phase === 'show' ? 20 : g.step % 2 ? null : 45); // null: the drawing time chosen in the lobby
export const TEXT = 70, COLORS = ['#1b1b1f', '#e5484d', '#3e7bfa', '#2fb37a', '#f0b429', '#8a5cf6', '#9a6237', '#ffffff'], WIDTHS = [5, 14, 34];
export const MAX_STROKES = 150, MAX_POINTS = 160;

// One drawing is one short text (the inbox takes 8000 characters): a letter for colour and width, then 4 characters a point.
const two = (v) => v.toString(36).padStart(2, '0');
export const INK = 5000, OK = /^[0-9a-n](?:[0-9a-z]{4})+(?:,[0-9a-n](?:[0-9a-z]{4})+)*$/;
export function pack(strokes) {
  let list = strokes;
  for (let keep = MAX_POINTS; ; keep = Math.floor(keep * 0.8)) { // too long: thin every stroke evenly, then drop the oldest
    if (keep < 2) { keep = 2; list = list.slice(1); }
    const ink = list.map(({ c, w, pts }) => (c * 3 + w).toString(36) + (pts.length <= keep ? pts : Array.from({ length: keep }, (_, i) => pts[Math.round((i * (pts.length - 1)) / (keep - 1))])).map(([x, y]) => two(x) + two(y)).join('')).join(',');
    if (ink.length <= INK) return ink;
  }
}
export const unpack = (ink) => (!ink ? [] : ink.split(',').map((s) => { const n = parseInt(s[0], 36); return { c: Math.floor(n / 3), w: n % 3, pts: s.slice(1).match(/.{4}/g).map((p) => [parseInt(p.slice(0, 2), 36), parseInt(p.slice(2), 36)]) }; }));

export const IDEAS = ['Con mèo lái xe máy đi chợ', 'Ông già Noel bị kẹt trong ống khói', 'Con gà đá bóng với con vịt', 'Khủng long ăn phở', 'Bà ngoại nhảy dù', 'Con voi trốn sau cây nấm',
  'Người ngoài hành tinh bán trà đá', 'Cá mập đi học trễ', 'Siêu nhân quên mặc quần', 'Con khỉ cắt tóc cho sư tử', 'Trái đất bị cảm lạnh', 'Ma sợ người', 'Chim cánh cụt tắm biển ở Nha Trang',
  'Cô giáo biến thành robot', 'Con rùa thắng cuộc đua xe', 'Hai con ma cãi nhau vì cái chăn', 'Bánh mì đánh nhau với bánh bao', 'Con chó đi làm văn phòng', 'Mặt trăng đeo kính râm', 'Cướp biển bị say sóng',
  'Người tuyết ngồi trong phòng xông hơi', 'Con bò nhảy qua cầu vồng', 'Ninja trượt vỏ chuối', 'Nàng tiên cá đi xe đạp', 'Con ốc sên giao hàng nhanh', 'Cả nhà chen nhau trên một chiếc xe máy',
  'Con hổ sợ con gián', 'Vua ngủ gật trên ngai vàng', 'Con bạch tuộc rửa chén', 'Xác ướp hết giấy quấn', 'Phi hành gia câu cá trên mặt trăng', 'Con muỗi tập tạ', 'Bác sĩ khám răng cho cá sấu',
  'Con heo bay bằng bong bóng', 'Củ cà rốt rượt con thỏ', 'Ma cà rồng uống nước cà chua', 'Con cú ngủ quên buổi tối', 'Hai ông cụ thi ăn cay', 'Cái tủ lạnh bỏ nhà đi', 'Con kiến vác cái bánh chưng'];

const size = (g) => g.seats.length;
const chainOf = (g, u) => (((g.seats.indexOf(u) - g.step) % size(g)) + size(g)) % size(g); // TS3: every chain moves one person on
const clean = (t) => String(t ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, TEXT);
const lastText = (chain) => chain.findLast((e) => e.text)?.text;

export function create(seats, opts, rng = Math.random) {
  const n = seats.length;
  return { seats: shuffle([...seats], rng), host: opts?.host, steps: opts?.mode === 'short' ? Math.min(5, n) : n, step: 0, chains: seats.map(() => []), put: {}, phase: 'make', at: null };
}

export const waitingOn = (g) => (g.phase === 'make' ? g.seats.filter((u) => !g.put[u]) : g.phase === 'show' ? [g.seats[g.at.c]] : []);

function turnOver(g) { // everyone's page goes into its chain
  for (const u of g.seats) g.chains[chainOf(g, u)].push({ u, ...g.put[u] });
  g.put = {}; g.step++;
  if (g.step >= g.steps) { g.phase = 'show'; g.at = { c: 0, k: 0 }; }
}
function next(g) {
  if (++g.at.k < g.steps) return;
  g.at = { c: g.at.c + 1, k: 0 };
  if (g.at.c >= size(g)) { g.phase = 'done'; g.at = null; }
}

export function apply(g, u, act) {
  if (g.phase === 'done') fail('Ván đã xong');
  if (g.phase === 'show') { // TS8: the one who started the chain turns the pages, the host can help
    if (act?.kind !== 'next' || (u !== g.seats[g.at.c] && u !== g.host)) fail('Chờ chủ chuỗi lật trang');
    if (act.c !== g.at.c || act.k !== g.at.k) fail('Trang này lật rồi');
    next(g);
    return { g, text: null };
  }
  if (act?.kind !== 'put' || act.step !== g.step) fail('Lượt này đã qua'); // a late page must not land in the next step
  if (g.step % 2) {
    if (typeof act.ink !== 'string' || act.ink.length > INK || !OK.test(act.ink)) fail('Hãy vẽ ít nhất một nét');
    g.put[u] = { ink: act.ink };
  } else {
    const text = clean(act.text);
    if (!text) fail('Gõ một câu trước đã');
    g.put[u] = { text };
  }
  if (!waitingOn(g).length) turnOver(g);
  return { g, text: null };
}

export function timeout(g, rng = Math.random) { // TS7
  if (g.phase === 'show') { next(g); return { g, text: null }; }
  for (const u of waitingOn(g)) g.put[u] = g.step % 2 ? { ink: '', late: true } : { text: lastText(g.chains[chainOf(g, u)]) ?? IDEAS[Math.floor(rng() * IDEAS.length)], late: true };
  turnOver(g);
  return { g, text: null };
}

export const end = (g) => (g.phase === 'done' ? { winners: [], losers: [], text: 'Đã mở hết các chuỗi!' } : null);

export function view(g, u) {
  if (u != null) {
    if (g.phase !== 'make') return {};
    return { type: g.step === 0 ? 'write' : g.step % 2 ? 'draw' : 'guess', see: g.chains[chainOf(g, u)].at(-1) ?? null };
  }
  const base = { phase: g.phase, step: g.step, steps: g.steps, order: g.seats };
  if (g.phase === 'make') return { ...base, done: Object.keys(g.put) };
  if (g.phase === 'done') return { ...base, chains: g.chains };
  return { ...base, at: g.at, pages: g.chains[g.at.c].slice(Math.max(0, g.at.k - 1), g.at.k + 1), first: g.chains[g.at.c][0].text };
}
