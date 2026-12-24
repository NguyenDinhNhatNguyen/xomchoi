// Mậu binh, MB1-MB7 in docs/deck-rules.md. An arrangement is 13 cards in order: front 3, middle 5, back 5.
import { deck, pokerRank, suit } from './cards.js';
import { score5, cmp, HAND_NAME } from './poker.js';

export const id = 'maubinh', name = 'Mậu binh', MIN = 2, MAX = 4;
const UNIT = 10;
export const split = (a) => [a.slice(0, 3), a.slice(3, 8), a.slice(8, 13)];

// MB2
export function score(cs) {
  if (cs.length === 5) return score5(cs);
  const r = cs.map(pokerRank).sort((a, b) => b - a);
  if (r[0] === r[2]) return [3, r[0]];
  if (r[0] === r[1]) return [1, r[0], r[2]];
  if (r[1] === r[2]) return [1, r[1], r[0]];
  return [0, ...r];
}
export const isFoul = (a) => { const [f, m, b] = split(a).map(score); return cmp(b, m) < 0 || cmp(m, f) < 0; }; // MB1

const isFlush = (cs) => cs.every((c) => suit(c) === suit(cs[0]));
const isRun = (cs) => { const r = cs.map(pokerRank).sort((a, b) => a - b), ok = (x) => x.every((v, i) => !i || v === x[i - 1] + 1); return ok(r) || (r.at(-1) === 14 && ok([1, ...r.slice(0, -1)])); };
export function instant(a) { // MB6
  const n = {}; for (const c of a) n[pokerRank(c)] = (n[pokerRank(c)] ?? 0) + 1;
  if (Object.keys(n).length === 13) return [13, 'sảnh rồng'];
  if (Object.values(n).reduce((s, k) => s + Math.floor(k / 2), 0) === 6) return [6, '6 đôi'];
  if (split(a).every(isFlush)) return [6, 'ba thùng'];
  if (split(a).every(isRun)) return [6, 'ba sảnh'];
  return null;
}
const BONUS = [{ 3: 3 }, { 6: 2, 7: 8, 8: 10 }, { 7: 4, 8: 5 }]; // MB4
// Units a wins from b (negative: loses).
export function duel(a, b) {
  const ia = instant(a)?.[0] ?? 0, ib = instant(b)?.[0] ?? 0;
  if (ia || ib) return Math.sign(ia - ib) * Math.max(ia, ib);
  const fa = isFoul(a), fb = isFoul(b);
  if (fa || fb) return fa && fb ? 0 : fa ? -6 : 6; // MB5
  const A = split(a).map(score), B = split(b).map(score);
  const won = A.map((s, i) => { const d = Math.sign(cmp(s, B[i])); return d * (BONUS[i][(d > 0 ? s : B[i])[0]] ?? 1); });
  const all = won.every((x) => x > 0) || won.every((x) => x < 0); // MB3
  return won.reduce((s, x) => s + x, 0) * (all ? 2 : 1);
}

// MB7: tries every legal split and keeps the one likely to win the most rows.
const BACK = [0.02, 0.05, 0.14, 0.24, 0.42, 0.6, 0.76, 1.6, 2], MID = [0.08, 0.28, 0.58, 0.7, 0.8, 0.88, 1.4, 4, 5];
export function arrange(hand) {
  const fives = [];
  for (let a = 0; a < 9; a++) for (let b = a + 1; b < 10; b++) for (let c = b + 1; c < 11; c++) for (let d = c + 1; d < 12; d++) for (let e = d + 1; e < 13; e++) {
    const s = score5([hand[a], hand[b], hand[c], hand[d], hand[e]]);
    fives.push({ m: (1 << a) | (1 << b) | (1 << c) | (1 << d) | (1 << e), n: [0, 1, 2, 3, 4, 5].reduce((v, i) => v * 15 + (s[i] ?? 0), 0), k: s[0], r: s[1] / 15 });
  }
  // strongest rows first, so each loop stops once even the best front could not catch up
  for (const f of fives) { f.b = BACK[f.k] + f.r * 0.12; f.v = MID[f.k] + f.r * 0.15; }
  const backs = [...fives].sort((x, y) => y.b - x.b), mids = [...fives].sort((x, y) => y.v - x.v);
  const n = {}; for (const c of hand) n[pokerRank(c)] = (n[pokerRank(c)] ?? 0) + 1;
  const room = Math.max(...Object.values(n)) >= 3 ? 2.5 : 0.95; // the most a front row can add below
  let best = null, top = -1;
  for (const b of backs) for (const m of mids) {
    const v = b.b + m.v;
    if (v + room <= top) break;
    if (b.m & m.m || m.n > b.n) continue;
    const front = hand.filter((_, i) => !((b.m | m.m) & (1 << i))), f = score(front);
    if ([0, 1, 2, 3, 4, 5].reduce((x, i) => x * 15 + (f[i] ?? 0), 0) > m.n) continue;
    const w = v + (f[0] === 3 ? 2.5 : f[0] === 1 ? 0.45 + f[1] * 0.035 : f[1] * 0.02);
    if (w > top) { top = w; best = [b.m, m.m]; }
  }
  const pick = (mask) => hand.filter((_, i) => mask & (1 << i));
  return [...pick(8191 & ~(best[0] | best[1])), ...pick(best[1]), ...pick(best[0])];
}

export function create(seats, opts = {}, rng = Math.random) {
  const d = deck(rng);
  return { seats: [...seats], hands: opts.hands ?? Object.fromEntries(seats.map((u, i) => [u, d.slice(i * 13, i * 13 + 13).sort((a, b) => pokerRank(a) - pokerRank(b) || a - b)])), set: {} };
}
export const waitingOn = (g) => g.seats.filter((u) => !g.set[u]);
export function apply(g, u, act) {
  if (!waitingOn(g).includes(u)) throw new Error('Bạn đã xếp xong');
  const a = act?.cards;
  if (act?.kind !== 'set' || !Array.isArray(a) || a.length !== 13 || new Set(a).size !== 13 || !a.every((c) => g.hands[u].includes(c))) throw new Error('Phải xếp đủ 13 lá của bạn');
  g.set[u] = [...a];
  return { g, text: 'xếp xong' };
}
export const timeout = (g) => { const u = waitingOn(g)[0]; return apply(g, u, { kind: 'set', cards: arrange(g.hands[u]) }); };

export function end(g) {
  if (waitingOn(g).length) return null;
  const transfers = [], net = Object.fromEntries(g.seats.map((u) => [u, 0]));
  g.seats.forEach((a, i) => g.seats.slice(i + 1).forEach((b) => {
    const n = duel(g.set[a], g.set[b]);
    net[a] += n; net[b] -= n;
    if (n) transfers.push(n > 0 ? [b, a, n * UNIT] : [a, b, -n * UNIT]);
  }));
  const top = Math.max(...Object.values(net)), first = g.seats.filter((u) => net[u] === top);
  return { winner: top > 0 && first.length === 1 ? first[0] : null, transfers, text: top > 0 ? `hơn ${top} phần` : 'Hòa cả bàn' };
}
export const names = (a) => (instant(a) ? instant(a)[1] : isFoul(a) ? 'binh lủng' : split(a).map((c, i) => `${['Đầu', 'giữa', 'cuối'][i]} ${HAND_NAME[score(c)[0]]}`).join(', '));
export function view(g, u) {
  const over = !waitingOn(g).length, of = (f) => (over ? Object.fromEntries(g.seats.map((x) => [x, f(g.set[x])])) : null);
  return { hand: g.hands[u] ?? null, mine: g.set[u] ?? null, ready: Object.keys(g.set), rows: of(split), totals: of(names) };
}
