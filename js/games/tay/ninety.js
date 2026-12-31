// Chín mươi chín, CC1-CC10 in docs/fun-rules.md (Ninety-Nine, David Parlett). Card numbers are the ones of deck/cards.js.
import { shuffle, pick, fail, topOf } from '../fun/util.js';
import { suit, pokerRank, label } from '../deck/cards.js';

export const id = 'ninety', name = 'Chín mươi chín', MIN = 3, MAX = 4;
export const MODES = [['m100', 'Tới 100 điểm'], ['m200', 'Tới 200 điểm'], ['one', 'Chỉ một ván bài']];
export const BID = [1, 3, 0, 2]; // CC2: ♠ 1, ♣ 3, ♦ 0, ♥ 2
export const bidOf = (cards) => cards.reduce((n, c) => n + BID[suit(c)], 0);
const PREM = { declare: 30, reveal: 60 }, order = [3, 1, 2, 0]; // shown as ♥ ♣ ♦ ♠
const sort = (h) => h.sort((a, b) => order.indexOf(suit(a)) - order.indexOf(suit(b)) || pokerRank(b) - pokerRank(a));

function deal(g, rng) {
  const n = g.seats.length, d = shuffle(Array.from({ length: 52 }, (_, i) => i).filter((c) => n === 4 || pokerRank(c) >= 6), rng), z = () => Object.fromEntries(g.seats.map((u) => [u, 0]));
  Object.assign(g, { hands: Object.fromEntries(g.seats.map((u) => [u, sort(d.splice(0, n === 4 ? 13 : 12))])), bids: {}, offers: {}, prem: null, table: [], trick: null, won: z(), phase: 'bid', turn: (g.dealer + 1) % n });
}
export function create(seats, opts, rng) {
  const g = { mode: opts?.mode ?? 'm100', seats: [...seats], dealer: seats.length - 1, trump: null, no: 1, scores: Object.fromEntries(seats.map((u) => [u, 0])), last: null, over: false };
  deal(g, rng);
  return g;
}
export const waitingOn = (g) => (g.over ? [] : g.phase === 'bid' ? g.seats.filter((u) => !g.bids[u]) : [g.seats[g.turn]]);
export function legal(hand, lead) { const same = lead == null ? [] : hand.filter((c) => suit(c) === suit(lead)); return same.length ? same : [...hand]; }
export function winner(table, trump) {
  const v = (c) => (suit(c) === trump ? 100 : suit(c) === suit(table[0].c) ? 0 : -100) + pokerRank(c);
  return table.reduce((a, b) => (v(b.c) > v(a.c) ? b : a));
}
export const made = (cards, n) => bidOf(cards) === n || (n === 10 && cards.length === 3 && bidOf(cards) === 0); // CC9: only four players can take 10 tricks
export function settle(seats, won, bids, prem) { // CC6-CC8
  const ok = seats.filter((u) => made(bids[u], won[u])), n = seats.length;
  const each = n === 3 ? [0, 30, 20, 10][ok.length] : [0, 30, 20, 10, 0][ok.length];
  const gain = Object.fromEntries(seats.map((u) => [u, won[u] + (ok.includes(u) ? each : 0)]));
  if (prem) { const p = PREM[prem.kind]; if (ok.includes(prem.u)) gain[prem.u] += p; else for (const u of seats) if (u !== prem.u) gain[u] += p; }
  const trump = n === 4 && ok.length === 4 ? null : [2, 0, 3, 1][ok.length]; // CC5: 0 ♦, 1 ♠, 2 ♥, 3 ♣
  return { ok, gain, trump };
}
export function apply(g, u, act, rng) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  const h = g.hands[u], n = g.seats.length;
  if (g.phase === 'bid') {
    const cs = act?.cards;
    if (act?.kind !== 'bid' || !Array.isArray(cs) || cs.length !== 3 || new Set(cs).size !== 3 || cs.some((c) => !h.includes(c))) fail('Chọn đúng 3 lá để đặt cược');
    g.bids[u] = cs; g.offers[u] = ['declare', 'reveal'].includes(act.offer) ? act.offer : null;
    g.hands[u] = h.filter((c) => !cs.includes(c));
    if (waitingOn(g).length) return { g, text: 'đã đặt cược' };
    const line = g.seats.map((_, i) => g.seats[(g.dealer + 1 + i) % n]); // CC4
    const p = line.find((x) => g.offers[x] === 'reveal') ?? line.find((x) => g.offers[x] === 'declare');
    if (p) g.prem = { u: p, kind: g.offers[p] };
    g.phase = 'play';
    return { g, by: p ?? u, text: p ? (g.prem.kind === 'reveal' ? 'ngửa cả cược lẫn bài' : 'ngửa cược') : 'đặt cược sau cùng, bắt đầu đánh' };
  }
  if (act?.kind !== 'play' || !h.includes(act.c)) fail('Bạn không có lá đó');
  if (!legal(h, g.table[0]?.c).includes(act.c)) fail('Phải ra lá cùng chất');
  if (!g.table.length) g.trick = null;
  h.splice(h.indexOf(act.c), 1); g.table.push({ u, c: act.c });
  if (g.table.length < n) { g.turn = (g.turn + 1) % n; return { g, text: `đánh ${label(act.c)}` }; }
  const w = winner(g.table, g.trump);
  g.won[w.u]++; g.trick = { cards: g.table, w: w.u }; g.table = []; g.turn = g.seats.indexOf(w.u);
  let text = `ăn lượt bằng ${label(w.c)}`;
  if (!h.length) {
    const r = settle(g.seats, g.won, g.bids, g.prem);
    for (const x of g.seats) g.scores[x] += r.gain[x];
    g.last = { no: g.no, ok: r.ok, gain: r.gain, won: g.won, bids: Object.fromEntries(g.seats.map((x) => [x, r.ok.includes(x) || g.prem?.u === x ? g.bids[x] : null])), prem: g.prem };
    text += `. Hết ván bài, ${r.ok.length ? `${r.ok.length} người ăn đúng cược` : 'không ai ăn đúng cược'}`;
    const goal = g.mode === 'one' ? 0 : g.mode === 'm200' ? 200 : 100;
    if (Math.max(...Object.values(g.scores)) >= goal && topOf(g.scores).length === 1) g.over = true; // CC10
    else { g.trump = r.trump; g.no++; g.dealer = (g.dealer + 1) % n; deal(g, rng); }
  }
  return { g, by: w.u, text };
}
export function timeout(g, rng) {
  if (g.phase === 'play') { const u = g.seats[g.turn]; return apply(g, u, { kind: 'play', c: pick(legal(g.hands[u], g.table[0]?.c), rng) }, rng); }
  let r;
  for (const u of waitingOn(g)) r = apply(g, u, { kind: 'bid', cards: shuffle(g.hands[u], rng).slice(0, 3) }, rng);
  return r;
}
export function end(g) {
  if (!g.over) return null;
  const w = topOf(g.scores);
  return { winners: w, losers: g.seats.filter((u) => !w.includes(u)), text: `${g.scores[w[0]]} điểm` };
}
export const view = (g, u) => ({
  seats: g.seats, hand: g.hands[u] ?? null, trump: g.trump, phase: g.phase, table: g.table, trick: g.trick, won: g.won, scores: g.scores, no: g.no, goal: g.mode === 'one' ? null : g.mode === 'm200' ? 200 : 100, last: g.last, turn: g.phase === 'play' ? g.seats[g.turn] : null, ready: Object.keys(g.bids),
  bid: g.bids[u] ?? null, prem: g.prem && { ...g.prem, cards: g.bids[g.prem.u], hand: g.prem.kind === 'reveal' ? g.hands[g.prem.u] : null }, tricks: g.seats.length === 4 ? 10 : 9, over: g.over,
  can: g.hands[u] && !g.over && g.phase === 'play' && g.seats[g.turn] === u ? legal(g.hands[u], g.table[0]?.c) : [], counts: Object.fromEntries(g.seats.map((x) => [x, g.hands[x].length])),
});
