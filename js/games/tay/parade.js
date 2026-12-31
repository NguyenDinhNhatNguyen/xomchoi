// Đoàn diễu hành, DH1-DH9 in docs/fun-rules.md (Parade). A card is colour * 11 + value, six colours, values 0-10.
import { shuffle, pick, fail } from '../fun/util.js';

export const id = 'parade', name = 'Đoàn diễu hành', MIN = 2, MAX = 6;
export const COLOR = ['Đỏ', 'Lam', 'Tím', 'Lục', 'Xám', 'Cam'];
export const col = (c) => Math.floor(c / 11), num = (c) => c % 11, card = (k, n) => k * 11 + n;
export const cardName = (c) => `${num(c)} ${COLOR[col(c)]}`;
const sort = (h) => h.sort((a, b) => a - b);

export function create(seats, _opts, rng) {
  const d = shuffle(Array.from({ length: 66 }, (_, i) => i), rng);
  const hands = Object.fromEntries(seats.map((u) => [u, sort(d.splice(0, 5))]));
  return { seats: [...seats], hands, line: d.splice(0, 6), deck: d, piles: Object.fromEntries(seats.map((u) => [u, []])), turn: 0, left: null, phase: 'play', keep: {}, last: null, over: null };
}
// DH3, DH4: which cards of the line (front first) leave when c joins its end
export const taken = (line, c) => line.slice(0, Math.max(0, line.length - num(c))).filter((x) => col(x) === col(c) || num(x) <= num(c));
export const waitingOn = (g) => (g.over ? [] : g.phase === 'keep' ? g.seats.filter((u) => !g.keep[u]) : [g.seats[g.turn]]);
// DH7, DH8: {points of each colour, total, cards}; flipped colours count one per card
export function scoreAll(piles) {
  const us = Object.keys(piles), n = (u, k) => piles[u].filter((c) => col(c) === k).length;
  return Object.fromEntries(us.map((u) => {
    const flip = COLOR.map((_, k) => n(u, k) > 0 && us.every((x) => x === u || (us.length === 2 ? n(u, k) >= n(x, k) + 2 : n(u, k) >= n(x, k))));
    const by = COLOR.map((_, k) => (flip[k] ? n(u, k) : piles[u].filter((c) => col(c) === k).reduce((s, c) => s + num(c), 0)));
    return [u, { flip, by, total: by.reduce((a, b) => a + b, 0), cards: piles[u].length }];
  }));
}
export function apply(g, u, act) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  const h = g.hands[u];
  if (g.phase === 'keep') {
    const cs = act?.cards;
    if (act?.kind !== 'drop' || !Array.isArray(cs) || cs.length !== 2 || cs[0] === cs[1] || cs.some((c) => !h.includes(c))) fail('Chọn đúng 2 lá để bỏ');
    g.keep[u] = cs;
    if (waitingOn(g).length) return { g, text: 'đã bỏ 2 lá' };
    for (const x of g.seats) { const add = g.hands[x].filter((c) => !g.keep[x].includes(c)); g.piles[x] = sort([...g.piles[x], ...add]); g.keep[x] = add; g.hands[x] = []; }
    const s = scoreAll(g.piles), key = (x) => s[x].total * 100 + s[x].cards, best = Math.min(...g.seats.map(key)); // DH9
    g.over = { winners: g.seats.filter((x) => key(x) === best), score: s };
    return { g, text: 'bỏ 2 lá. Cả bàn tính điểm' };
  }
  if (act?.kind !== 'play' || !h.includes(act.c)) fail('Bạn không có lá đó');
  const got = taken(g.line, act.c);
  h.splice(h.indexOf(act.c), 1);
  g.line = [...g.line.filter((c) => !got.includes(c)), act.c];
  g.piles[u] = sort([...g.piles[u], ...got]);
  g.last = { u, c: act.c, got };
  let text = `đánh ${cardName(act.c)}${got.length ? `, phải lấy ${got.length} lá` : ', không phải lấy lá nào'}`;
  if (g.left === null) {
    h.push(g.deck.pop()); sort(h);
    const six = new Set(g.piles[u].map(col)).size === 6;
    if (six || !g.deck.length) { g.left = g.seats.length; text += six ? '. Đã đủ 6 màu, mỗi người đánh thêm một lượt cuối' : '. Hết chồng rút, mỗi người đánh thêm một lượt cuối'; }
  } else g.left--;
  g.turn = (g.turn + 1) % g.seats.length;
  if (g.left === 0) g.phase = 'keep';
  return { g, text };
}
export function timeout(g, rng) {
  if (g.phase !== 'keep') { const u = g.seats[g.turn]; return apply(g, u, { kind: 'play', c: pick(g.hands[u], rng) }); }
  let r;
  for (const u of waitingOn(g)) r = apply(g, u, { kind: 'drop', cards: [...g.hands[u]].sort((a, b) => num(b) - num(a)).slice(0, 2) });
  return r;
}
export function end(g) {
  if (!g.over) return null;
  const w = g.over.winners;
  return { winners: w, losers: g.seats.filter((u) => !w.includes(u)), text: `Ít điểm nhất: ${g.over.score[w[0]].total} điểm` };
}
export const view = (g, u) => ({
  seats: g.seats, hand: g.hands[u]?.length ? g.hands[u] : g.over ? null : g.hands[u] ?? null, line: g.line, deck: g.deck.length, piles: g.piles, turn: g.phase === 'play' ? g.seats[g.turn] : null, left: g.left, phase: g.phase, ready: Object.keys(g.keep), last: g.last,
  score: g.over?.score ?? null, counts: Object.fromEntries(g.seats.map((x) => [x, g.hands[x].length])), over: !!g.over,
});
