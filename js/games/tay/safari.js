// Đi săn ảnh, SA1-SA7 in docs/fun-rules.md (Botswana). A card is species * 6 + value, values 0-5.
import { shuffle, pick, fail, topOf } from '../fun/util.js';

export const id = 'safari', name = 'Đi săn ảnh', MIN = 2, MAX = 5;
export const MODES = [['std', 'Mỗi người mở đầu một vòng'], ['long', 'Mỗi người mở đầu hai vòng'], ['one', 'Chỉ một vòng']];
export const ANIMAL = ['Hươu cao cổ', 'Hà mã', 'Voi', 'Chồn đất', 'Sư tử'];
export const kindOf = (c) => Math.floor(c / 6), num = (c) => c % 6, card = (k, n) => k * 6 + n;
const ASIDE = { 2: 2, 3: 3, 4: 2, 5: 0 }; // SA2

function deal(g, rng) {
  const d = shuffle(Array.from({ length: 30 }, (_, i) => i), rng), n = g.seats.length;
  d.splice(0, ASIDE[n]);
  const each = d.length / n;
  Object.assign(g, { hands: Object.fromEntries(g.seats.map((u) => [u, d.splice(0, each).sort((a, b) => a - b)])), stacks: ANIMAL.map(() => []), left: ANIMAL.map(() => 5), mine: Object.fromEntries(g.seats.map((u) => [u, [0, 0, 0, 0, 0]])), turn: (g.no - 1) % n, move: null });
}
export function create(seats, opts, rng) {
  const n = seats.length, g = { seats: [...seats], rounds: opts?.mode === 'one' ? 1 : opts?.mode === 'long' ? 2 * n : n, no: 1, scores: Object.fromEntries(seats.map((u) => [u, 0])), last: null, bonus: false, over: false };
  deal(g, rng);
  return g;
}
export const waitingOn = (g) => (g.over ? [] : [g.seats[g.turn]]);
export const worth = (stacks) => stacks.map((s) => (s.length ? num(s.at(-1)) : 0)); // SA5
export function apply(g, u, act, rng) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  const h = g.hands[u], any = g.left.some((n) => n > 0), t = act?.take;
  if (act?.kind !== 'play' || !h.includes(act.c)) fail('Bạn không có lá đó');
  if (any ? !(Number.isInteger(t) && g.left[t] > 0) : t != null) fail('Chọn một con thú còn trên bàn');
  const k = kindOf(act.c);
  h.splice(h.indexOf(act.c), 1); g.stacks[k].push(act.c);
  if (any) { g.left[t]--; g.mine[u][t]++; }
  g.move = { u, c: act.c, take: any ? t : null };
  let text = `đặt ${num(act.c)} lên ${ANIMAL[k]}${any ? `, lấy một ${ANIMAL[t]}` : ''}`;
  if (g.stacks[k].length < 6) { g.turn = (g.turn + 1) % g.seats.length; return { g, text }; }
  const w = worth(g.stacks), gain = Object.fromEntries(g.seats.map((x) => [x, g.mine[x].reduce((s, n, i) => s + n * w[i], 0)]));
  for (const x of g.seats) g.scores[x] += gain[x];
  g.last = { no: g.no, worth: w, mine: g.mine, gain };
  text += `. ${ANIMAL[k]} đủ 6 lá, hết vòng`;
  if (g.no >= g.rounds && (topOf(g.scores).length === 1 || g.bonus)) g.over = true;
  else { if (g.no >= g.rounds) { g.bonus = true; text += '. Bằng điểm nên thêm một vòng'; } g.no++; deal(g, rng); } // SA7
  return { g, text };
}
export function timeout(g, rng) {
  const u = g.seats[g.turn], open = g.left.flatMap((n, i) => (n ? [i] : []));
  return apply(g, u, { kind: 'play', c: pick(g.hands[u], rng), take: open.length ? pick(open, rng) : null }, rng);
}
export function end(g) {
  if (!g.over) return null;
  const w = topOf(g.scores);
  return { winners: w, losers: g.seats.filter((u) => !w.includes(u)), text: `Cao nhất ${g.scores[w[0]]} điểm` };
}
export const view = (g, u) => ({ seats: g.seats, hand: g.hands[u] ?? null, stacks: g.stacks, left: g.left, mine: g.mine, scores: g.scores, no: g.no, rounds: Math.max(g.rounds, g.no), last: g.last, move: g.move, turn: g.seats[g.turn], over: g.over, counts: Object.fromEntries(g.seats.map((x) => [x, g.hands[x].length])) });
