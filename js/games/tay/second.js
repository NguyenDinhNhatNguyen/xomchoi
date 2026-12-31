// Về nhì mới thắng, VN1-VN10 in docs/fun-rules.md (Schadenfreude). A card is suit * 12 + index into NUM; 48 is the 0, 49 is the 10.
import { shuffle, pick, fail } from '../fun/util.js';

export const id = 'second', name = 'Về nhì mới thắng', MIN = 3, MAX = 5;
export const MODES = [['m40', 'Ngưỡng 40 điểm'], ['m25', 'Ván ngắn, ngưỡng 25 điểm']];
export const SUIT = ['Đỏ', 'Lam', 'Lục', 'Vàng'];
const NUM = [-3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9];
export const num = (c) => (c === 48 ? 0 : c === 49 ? 10 : NUM[c % 12]), suitOf = (c) => (c > 47 ? null : Math.floor(c / 12));
export const card = (s, n) => s * 12 + NUM.indexOf(n);
export const cardName = (c) => `${num(c)}${c > 47 ? ' Hề' : ` ${SUIT[suitOf(c)]}`}`;

function deal(g, rng) {
  const n = g.seats.length;
  const d = shuffle(Array.from({ length: 50 }, (_, i) => i).filter((c) => n > 3 || c > 47 || ![-2, -1, 9].includes(num(c))), rng), each = n === 5 ? 10 : 12;
  Object.assign(g, { hands: Object.fromEntries(g.seats.map((u) => [u, d.splice(0, each).sort((a, b) => a - b)])), piles: Object.fromEntries(g.seats.map((u) => [u, []])), table: [], trick: null });
}
export function create(seats, opts, rng) {
  const g = { goal: opts?.mode === 'm25' ? 25 : 40, seats: [...seats], turn: 0, no: 1, scores: Object.fromEntries(seats.map((u) => [u, 0])), last: null, over: null };
  deal(g, rng);
  return g;
}
export const waitingOn = (g) => (g.over ? [] : [g.seats[g.turn]]);
export const leadSuit = (table) => { const t = table.find((x) => x.c < 48); return t ? suitOf(t.c) : null; }; // VN4
export function legal(hand, table) {
  const s = leadSuit(table), same = hand.filter((c) => suitOf(c) === s);
  return s === null || !same.length ? [...hand] : hand.filter((c) => c > 47 || suitOf(c) === s);
}
// VN3: the seat with the second highest card of the suit led
export function winner(table) {
  const s = leadSuit(table), inSuit = table.filter((t) => t.c > 47 || suitOf(t.c) === s).sort((a, b) => num(b.c) - num(a.c));
  return inSuit[1] ?? inSuit[0];
}
// VN6: equal values cancel in pairs
export function merge(pile, add) {
  let out = [...pile];
  for (const c of add) { const i = out.findIndex((x) => num(x) === num(c)); if (i >= 0) out.splice(i, 1); else out.push(c); }
  return out.sort((a, b) => num(a) - num(b));
}
// VN8, VN9
export function champions(scores, goal) {
  const us = Object.keys(scores), safe = us.filter((u) => scores[u] <= goal);
  if (!safe.length) { const m = Math.max(...Object.values(scores)); return us.filter((u) => scores[u] === m); }
  for (const s of [...new Set(safe.map((u) => scores[u]))].sort((a, b) => b - a)) { const at = safe.filter((u) => scores[u] === s); if (at.length === 1) return at; }
  return [];
}
function firstNext(g, rng) { // VN7
  for (const s of [...new Set(Object.values(g.scores))].sort((a, b) => a - b)) { const at = g.seats.filter((u) => g.scores[u] === s); if (at.length === 1) return g.seats.indexOf(at[0]); }
  return Math.floor(rng() * g.seats.length);
}
export function apply(g, u, act, rng) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  const h = g.hands[u];
  if (act?.kind !== 'play' || !h.includes(act.c)) fail('Bạn không có lá đó');
  if (!legal(h, g.table).includes(act.c)) fail('Phải ra lá cùng màu, hoặc lá Hề');
  if (!g.table.length) g.trick = null;
  h.splice(h.indexOf(act.c), 1); g.table.push({ u, c: act.c });
  if (g.table.length < g.seats.length) { g.turn = (g.turn + 1) % g.seats.length; return { g, text: `đánh ${cardName(act.c)}` }; }
  const w = winner(g.table), s = leadSuit(g.table), got = [w.c, ...g.table.filter((t) => t !== w && t.c < 48 && suitOf(t.c) !== s).map((t) => t.c)]; // VN5
  g.piles[w.u] = merge(g.piles[w.u], got);
  g.trick = { cards: g.table, w: w.u, got }; g.table = []; g.turn = g.seats.indexOf(w.u);
  let text = `về nhì, lấy ${got.map(num).join(', ')}`;
  if (!g.hands[u].length) {
    const gain = Object.fromEntries(g.seats.map((x) => [x, g.piles[x].reduce((a, c) => a + num(c), 0)]));
    for (const x of g.seats) g.scores[x] = Math.max(0, g.scores[x] + gain[x]);
    g.last = { no: g.no, gain, piles: g.piles };
    text += '. Hết vòng';
    if (g.seats.some((x) => g.scores[x] > g.goal)) g.over = { winners: champions(g.scores, g.goal) };
    else { g.no++; g.turn = firstNext(g, rng); deal(g, rng); }
  }
  return { g, by: w.u, text };
}
export function timeout(g, rng) { const u = g.seats[g.turn]; return apply(g, u, { kind: 'play', c: pick(legal(g.hands[u], g.table), rng) }, rng); }
export function end(g) {
  if (!g.over) return null;
  const w = g.over.winners;
  if (!w.length) return { winners: [], losers: [], text: 'Hòa, ai cũng trùng điểm nên không ai thắng' };
  const out = g.seats.filter((u) => g.scores[u] > g.goal && !w.includes(u)).length;
  return { winners: w, losers: g.seats.filter((u) => !w.includes(u)), text: `${g.scores[w[0]]} điểm, ${out} người vượt ngưỡng ${g.goal}` };
}
export const view = (g, u) => ({ seats: g.seats, hand: g.hands[u] ?? null, table: g.table, trick: g.trick, piles: g.piles, scores: g.scores, goal: g.goal, no: g.no, last: g.last, turn: g.seats[g.turn], over: !!g.over, can: g.hands[u] && !g.over && g.seats[g.turn] === u ? legal(g.hands[u], g.table) : [], counts: Object.fromEntries(g.seats.map((x) => [x, g.hands[x].length])) });
