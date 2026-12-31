// Xếp số, XS1-XS11 in docs/fun-rules.md (Rummikub). A tile is copy * 52 + colour * 13 + number - 1; 104 and 105 are the jokers.
import { shuffle, fail, topOf } from '../fun/util.js';

export const id = 'rummi', name = 'Xếp số', MIN = 2, MAX = 4;
export const MODES = [['one', 'Một ván bài'], ['full', 'Mỗi người mở đầu một ván']];
export const COLOR = ['Đen', 'Đỏ', 'Lam', 'Cam'];
export const joker = (t) => t > 103, col = (t) => Math.floor((t % 52) / 13), num = (t) => (t % 13) + 1, tile = (k, n, copy = 0) => copy * 52 + k * 13 + n - 1;
const sort = (h) => h.sort((a, b) => joker(a) - joker(b) || col(a) - col(b) || num(a) - num(b));
export const worth = (h) => h.reduce((n, t) => n + (joker(t) ? 30 : num(t)), 0);

// XS2, XS3: {kind, tiles in order, value} or null. Jokers go where they are worth most.
export function check(set) {
  const n = set.length, J = set.filter(joker), N = set.filter((t) => !joker(t));
  if (n < 3 || !N.length || new Set(set).size !== n) return null;
  let run = null, group = null;
  if (n <= 4 && N.every((t) => num(t) === num(N[0])) && new Set(N.map(col)).size === N.length) group = { kind: 'group', tiles: [...sort([...N]), ...J], value: num(N[0]) * n };
  const ns = N.map(num).sort((a, b) => a - b);
  if (n <= 13 && N.every((t) => col(t) === col(N[0])) && new Set(ns).size === ns.length && ns.at(-1) - ns[0] < n) {
    const lo = Math.min(ns[0], 14 - n), left = [...J];
    run = { kind: 'run', tiles: Array.from({ length: n }, (_, i) => N.find((t) => num(t) === lo + i) ?? left.shift()), value: ((lo + lo + n - 1) * n) / 2 };
  }
  return run && group ? (run.value > group.value ? run : group) : run ?? group;
}
function deal(g, rng) {
  const d = shuffle(Array.from({ length: 106 }, (_, i) => i), rng);
  Object.assign(g, { hands: Object.fromEntries(g.seats.map((u) => [u, sort(d.splice(0, 14))])), pool: d, table: [], open: Object.fromEntries(g.seats.map((u) => [u, false])), turn: (g.no - 1) % g.seats.length, idle: 0, move: null });
}
export function create(seats, opts, rng) {
  const g = { rounds: opts?.mode === 'full' ? seats.length : 1, seats: [...seats], no: 1, scores: Object.fromEntries(seats.map((u) => [u, 0])), wins: Object.fromEntries(seats.map((u) => [u, 0])), last: null, over: false };
  deal(g, rng);
  return g;
}
export const waitingOn = (g) => (g.over ? [] : [g.seats[g.turn]]);
// XS4-XS7: is this new table allowed? {used, sets} or an error text
export function judge(old, hand, open, next) {
  if (!Array.isArray(next) || next.some((s) => !Array.isArray(s))) return 'Bàn không hợp lệ';
  const all = next.flat(), before = new Set(old.flat()), mine = new Set(hand);
  if (new Set(all).size !== all.length || [...before].some((t) => !all.includes(t))) return 'Quân đang có trên bàn phải còn đủ';
  const used = all.filter((t) => !before.has(t));
  if (used.some((t) => !mine.has(t))) return 'Bạn không có quân đó';
  if (!used.length) return 'Phải đánh ít nhất một quân trên tay';
  const sets = next.filter((s) => s.length).map(check);
  if (sets.some((s) => !s)) return 'Còn bộ chưa hợp lệ trên bàn';
  if (!open) {
    const key = (s) => [...s].sort((a, b) => a - b).join(), keep = new Set(old.map(key)), fresh = next.filter((s) => s.length && !keep.has(key(s)));
    if (fresh.some((s) => s.some((t) => before.has(t)))) return 'Lần đầu chỉ được dùng quân trên tay';
    const sum = fresh.reduce((n, s) => n + check(s).value, 0);
    if (sum < 30) return `Lần đầu phải đủ 30 điểm, đang có ${sum}`;
  }
  return { used, sets };
}
function finish(g, w, rng) { // XS9, XS10
  const rest = Object.fromEntries(g.seats.map((u) => [u, worth(g.hands[u])])), gain = {};
  for (const u of g.seats) gain[u] = u === w ? g.seats.reduce((n, x) => n + rest[x] - rest[w], 0) : rest[w] - rest[u];
  for (const u of g.seats) g.scores[u] += gain[u];
  g.wins[w]++; g.last = { no: g.no, w, gain, hands: g.hands };
  if (g.no >= g.rounds) g.over = true; else { g.no++; deal(g, rng); }
}
export function apply(g, u, act, rng) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  const h = g.hands[u], step = () => { g.turn = (g.turn + 1) % g.seats.length; };
  if (act?.kind === 'draw') { // XS8
    if (g.pool.length) { h.push(g.pool.pop()); sort(h); g.move = { u, used: [] }; step(); return { g, text: 'rút một quân' }; }
    g.idle++; g.move = { u, used: [] };
    if (g.idle < g.seats.length) { step(); return { g, text: 'bỏ lượt vì hết quân để rút' }; }
    const low = Math.min(...g.seats.map((x) => worth(g.hands[x]))), w = g.seats.find((x) => worth(g.hands[x]) === low);
    finish(g, w, rng);
    return { g, by: w, text: 'còn ít điểm nhất khi hết nước đi nên thắng ván bài' };
  }
  if (act?.kind !== 'lay') fail('Đánh quân hoặc rút một quân');
  const r = judge(g.table, h, g.open[u], act.table);
  if (typeof r === 'string') fail(r);
  g.table = r.sets.map((s) => s.tiles); g.hands[u] = h.filter((t) => !r.used.includes(t)); g.idle = 0; g.move = { u, used: r.used };
  const text = `${g.open[u] ? '' : 'mở bài, '}đánh ${r.used.length} quân`;
  g.open[u] = true;
  if (g.hands[u].length) { step(); return { g, text }; }
  finish(g, u, rng);
  return { g, by: u, text: `${text}, hết quân và thắng ván bài` };
}
export const timeout = (g, rng) => apply(g, g.seats[g.turn], { kind: 'draw' }, rng);
export function end(g) { // XS11
  if (!g.over) return null;
  const key = Object.fromEntries(g.seats.map((u) => [u, g.wins[u] * 1e6 + g.scores[u]])), w = topOf(key);
  return { winners: w, losers: g.seats.filter((u) => !w.includes(u)), text: `${g.rounds > 1 ? `Thắng ${g.wins[w[0]]} ván bài, ` : ''}${g.scores[w[0]]} điểm` };
}
export const view = (g, u) => ({ seats: g.seats, hand: g.hands[u] ?? null, table: g.table, pool: g.pool.length, open: g.open, turn: g.seats[g.turn], move: g.move, scores: g.scores, wins: g.wins, no: g.no, rounds: g.rounds, last: g.last, over: g.over, counts: Object.fromEntries(g.seats.map((x) => [x, g.hands[x].length])) });

// Every set of 3 or more that can be made from these tiles alone, one copy each (used by the bot and the hint button)
export function setsIn(tiles) {
  const J = tiles.filter(joker), at = {}, out = [];
  for (const t of tiles) if (!joker(t)) at[col(t) * 13 + num(t)] ??= t;
  const add = (N, n) => { const w = n - N.length; if (N.length && w <= J.length && (w === 0 || N.length > 1)) out.push([...N, ...J.slice(0, w)]); };
  for (let k = 0; k < 4; k++) for (let a = 1; a <= 11; a++) for (let b = a + 2; b <= 13; b++) add(Array.from({ length: b - a + 1 }, (_, i) => at[k * 13 + a + i]).filter((t) => t !== undefined), b - a + 1);
  for (let n = 1; n <= 13; n++) { const g = [0, 1, 2, 3].map((k) => at[k * 13 + n]).filter((t) => t !== undefined); if (g.length > 2) add(g, g.length); if (g.length === 4) for (const x of g) add(g.filter((t) => t !== x), 3); if (g.length === 2) add(g, 3); if (g.length === 3 && J.length) add(g, 4); }
  return out;
}
