// Domino 42, BH1-BH12 in docs/fun-rules.md. Two teams: seats 0 and 2 against seats 1 and 3.
import { shuffle, fail } from '../fun/util.js';
import { TILES } from '../fun/domino.js';

export const id = 'forty', name = 'Domino 42', MIN = 4, MAX = 4, GOAL = 7;
export const MODES = [['one', 'Một ván'], ['marks', 'Đội nào được 7 vạch trước']];
export const RULES = [
  ['follow', 'Được chọn Không chủ', false], // BH9
  ['doubles', 'Được chọn quân đôi làm chủ', false], // BH10
  ['nello', 'Được chọn Thua sạch khi hô từ 42', false], // BH11
];
export const worth = ([a, b]) => ((a + b) % 5 || !(a + b) ? 0 : a + b); // BH5
const dbl = ([a, b]) => a === b;
export const isTrump = (t, tr) => (typeof tr === 'number' ? t.includes(tr) : tr === 'D' && dbl(t));
const ownDoubles = (tr) => tr === 'D' || tr === 'N';
// BH6: which suit a lead calls for
export const suitOf = (t, tr) => (typeof tr === 'number' && t.includes(tr) ? tr : ownDoubles(tr) && dbl(t) ? 'D' : Math.max(...t));
export function inSuit(t, s, tr) {
  if (s === 'D') return dbl(t);
  if (ownDoubles(tr) && dbl(t)) return false;
  return t.includes(s) && (s === tr || !isTrump(t, tr));
}
const rank = (t, s) => (s === 'D' ? t[0] : dbl(t) ? 7 : t[0] + t[1] - s);
// BH7: index of the winning tile of a trick
export function best(tiles, tr) {
  const led = suitOf(tiles[0], tr), top = typeof tr === 'number' || tr === 'D' ? tr : null;
  const s = top !== null && tiles.some((t) => isTrump(t, tr)) ? top : led;
  let b = -1;
  tiles.forEach((t, i) => { if (inSuit(t, s, tr) && (b < 0 || rank(t, s) > rank(tiles[b], s))) b = i; });
  return b;
}
const cur = (g) => g.seats[g.turn];
export const teamOf = (g, u) => g.seats.indexOf(u) % 2;

function deal(g, rng) {
  const bag = shuffle(TILES.map((t) => [...t]), rng);
  g.hands = Object.fromEntries(g.seats.map((u, k) => [u, bag.slice(k * 7, k * 7 + 7)]));
  Object.assign(g, { phase: 'bid', bids: {}, high: null, trump: null, trick: [], lastTrick: null, pts: [0, 0], tricks: [0, 0], turn: (g.dealer + 1) % 4 });
}
export function create(seats, opts, rng) {
  const g = { mode: opts?.mode === 'marks' ? 'marks' : 'one', rules: opts?.rules ?? {}, seats: [...seats], dealer: 3, no: 1, marks: [0, 0], last: null, won: null };
  deal(g, rng);
  return g;
}
export const waitingOn = (g) => (g.won === null ? [cur(g)] : []);

// BH3: 30-42, then 2 marks, then one mark more than the last bid
export function bidsFor(g) {
  const h = g.high?.n ?? 29, out = [];
  for (let n = Math.max(30, h + 1); n <= 42; n++) out.push(n);
  if (g.mode === 'marks') { if (h < 84) out.push(84); else out.push(h + 42); }
  return out;
}
export const trumpsFor = (g) => [0, 1, 2, 3, 4, 5, 6, ...(g.rules.follow ? ['F'] : []), ...(g.rules.doubles ? ['D'] : []), ...(g.rules.nello && g.high.n >= 42 ? ['N'] : [])];
export const trumpName = (t) => ({ F: 'không chủ', D: 'quân đôi làm chủ', N: 'thua sạch' })[t] ?? `chủ là số ${t}`;
export const bidName = (n) => (n > 42 ? `${n / 42} vạch` : String(n));
export function legal(g, u) {
  const hand = g.hands[u];
  if (!g.trick.length) return hand.map((_, i) => i);
  const s = suitOf(g.trick[0].t, g.trump), f = hand.flatMap((t, i) => (inSuit(t, s, g.trump) ? [i] : []));
  return f.length ? f : hand.map((_, i) => i);
}
function step(g) {
  g.turn = (g.turn + 1) % 4;
  if (g.trump === 'N' && g.turn === (g.seats.indexOf(g.high.u) + 2) % 4) g.turn = (g.turn + 1) % 4; // BH11: the partner sits out
}
function closeHand(g, ok, rng) {
  const t = teamOf(g, g.high.u), w = ok ? t : 1 - t, m = g.high.n > 42 ? g.high.n / 42 : 1;
  g.marks[w] += m;
  g.last = { ok, u: g.high.u, n: g.high.n, got: g.pts[t], trump: g.trump, marks: m, team: w };
  if (g.mode === 'one' || g.marks[w] >= GOAL) { g.won = w; return; }
  g.dealer = (g.dealer + 1) % 4; g.no++;
  deal(g, rng);
}

export function apply(g, u, act, rng) {
  if (u !== cur(g)) fail('Chưa tới lượt bạn');
  if (g.phase === 'bid') {
    if (act?.kind === 'pass') g.bids[u] = 0;
    else if (act?.kind === 'bid' && bidsFor(g).includes(act.n)) { g.bids[u] = act.n; g.high = { u, n: act.n }; }
    else fail('Mức hô không hợp lệ');
    step(g);
    const text = act.kind === 'pass' ? 'bỏ hô' : `hô ${bidName(act.n)}`;
    if (Object.keys(g.bids).length < 4) return { g, text };
    if (!g.high) { g.dealer = (g.dealer + 1) % 4; deal(g, rng); return { g, text: 'bỏ hô. Cả bàn bỏ nên chia lại' }; } // BH4
    g.phase = 'trump'; g.turn = g.seats.indexOf(g.high.u);
    return { g, text };
  }
  if (g.phase === 'trump') {
    if (act?.kind !== 'trump' || !trumpsFor(g).includes(act.t)) fail('Chọn chất chủ');
    g.trump = act.t; g.phase = 'play';
    return { g, text: `chọn ${trumpName(act.t)}` };
  }
  const i = Number(act?.tile);
  if (act?.kind !== 'play' || !legal(g, u).includes(i)) fail('Phải đánh theo chất dẫn');
  const [t] = g.hands[u].splice(i, 1);
  g.trick.push({ u, t });
  step(g);
  if (g.trick.length < (g.trump === 'N' ? 3 : 4)) return { g, text: `đánh ${t[0]}-${t[1]}` };
  const w = g.trick[best(g.trick.map((x) => x.t), g.trump)].u, team = teamOf(g, w), p = 1 + g.trick.reduce((n, x) => n + worth(x.t), 0);
  g.pts[team] += p; g.tricks[team]++;
  g.lastTrick = { tiles: g.trick, w, p };
  g.trick = []; g.turn = g.seats.indexOf(w);
  const mine = teamOf(g, g.high.u), left = Object.values(g.hands).some((h, k) => h.length && !(g.trump === 'N' && k === (g.seats.indexOf(g.high.u) + 2) % 4));
  const lost = g.trump === 'N' ? team === mine : g.high.n >= 42 && team !== mine; // BH8: one trick is enough to fail these
  const text = `ăn lượt với ${best2(g.lastTrick)}, được ${p} điểm`;
  if (!lost && left) return { g, by: w, text };
  const ok = !lost && (g.trump === 'N' || g.pts[mine] >= Math.min(42, g.high.n)), bidder = g.high.u, n = bidName(g.high.n), got = g.pts[mine];
  closeHand(g, ok, rng);
  return { g, by: bidder, text: `${ok ? 'giữ được' : 'không giữ được'} cam kết ${n} (đội được ${got} điểm)` };
}
const best2 = (l) => l.tiles.find((x) => x.u === l.w).t.join('-');

// The suit this hand is longest in, the double breaking ties
export function longest(hand) {
  const v = (n) => hand.filter((t) => t.includes(n)).length * 2 + (hand.some((t) => dbl(t) && t[0] === n) ? 1 : 0);
  return [6, 5, 4, 3, 2, 1, 0].reduce((b, n) => (v(n) > v(b) ? n : b));
}
export function timeout(g, rng) {
  const u = cur(g);
  if (g.phase === 'bid') return apply(g, u, { kind: 'pass' }, rng);
  if (g.phase === 'trump') return apply(g, u, { kind: 'trump', t: longest(g.hands[u]) }, rng);
  return apply(g, u, { kind: 'play', tile: legal(g, u)[0] }, rng);
}
export function end(g) {
  if (g.won === null) return null;
  const team = (k) => g.seats.filter((_, i) => i % 2 === k);
  return { winners: team(g.won), losers: team(1 - g.won), text: g.mode === 'one' ? `${g.last.ok ? 'Giữ được' : 'Phá được'} cam kết ${bidName(g.last.n)}` : `${g.marks[g.won]} vạch` };
}
export const view = (g, u) => ({
  hand: g.hands[u] ?? null, counts: Object.fromEntries(g.seats.map((v) => [v, g.hands[v].length])), seats: g.seats, dealer: g.seats[g.dealer], no: g.no,
  phase: g.phase, bids: g.bids, high: g.high, trump: g.trump, trick: g.trick, lastTrick: g.lastTrick, pts: g.pts, tricks: g.tricks, marks: g.marks, mode: g.mode,
  last: g.last, turn: cur(g), can: g.won === null && g.phase === 'play' && cur(g) === u ? legal(g, u) : [],
  canBid: g.phase === 'bid' ? bidsFor(g) : [], canTrump: g.phase === 'trump' ? trumpsFor(g) : [],
});
