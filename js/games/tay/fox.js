// Cáo trong rừng, CR1-CR9 in docs/fun-rules.md (The Fox in the Forest). A card is suit * 11 + rank - 1, three suits, ranks 1-11.
import { shuffle, pick, fail } from '../fun/util.js';

export const id = 'fox', name = 'Cáo trong rừng', MIN = 2, MAX = 2;
export const MODES = [['m21', 'Tới 21 điểm'], ['m16', 'Ván ngắn, tới 16 điểm'], ['m35', 'Ván dài, tới 35 điểm']];
export const SUIT = ['Chuông', 'Chìa khóa', 'Mặt trăng'];
export const WHO = { 1: 'Thiên nga', 3: 'Cáo', 5: 'Tiều phu', 7: 'Kho báu', 9: 'Phù thủy', 11: 'Quốc vương' };
export const POWER = { 1: 'Thua lượt này thì được đánh trước lượt sau', 3: 'Được đổi lá chủ với một lá trên tay', 5: 'Rút một lá rồi úp một lá xuống đáy', 7: 'Ai thắng lượt được 1 điểm', 9: 'Chỉ có một số 9 thì tính như chất chủ', 11: 'Đánh trước: đối thủ phải ra số 1 hoặc lá lớn nhất cùng chất' };
export const suitOf = (c) => Math.floor(c / 11), rankOf = (c) => (c % 11) + 1;
export const card = (s, r) => s * 11 + r - 1;
export const cardName = (c) => `${rankOf(c)} ${SUIT[suitOf(c)]}`;
const GOAL = { m16: 16, m21: 21, m35: 35 };
export const trickPoints = (n) => (n <= 3 ? 6 : n === 4 ? 1 : n === 5 ? 2 : n === 6 ? 3 : n <= 9 ? 6 : 0); // CR7
const sort = (h) => h.sort((a, b) => a - b);

function deal(g, rng) {
  const d = shuffle(Array.from({ length: 33 }, (_, i) => i), rng), [a, b] = g.seats;
  Object.assign(g, { hands: { [a]: sort(d.splice(0, 13)), [b]: sort(d.splice(0, 13)) }, decree: d.shift(), deck: d, table: [], won: { [a]: 0, [b]: 0 }, gold: { [a]: 0, [b]: 0 }, turn: 1 - g.dealer, phase: 'play', trick: null });
}
export function create(seats, opts, rng) {
  const g = { goal: GOAL[opts?.mode] ?? 21, seats: [...seats], dealer: 1, scores: { [seats[0]]: 0, [seats[1]]: 0 }, no: 1, last: null, over: null };
  deal(g, rng);
  return g;
}
const cur = (g) => g.seats[g.turn];
export const waitingOn = (g) => (g.over ? [] : [cur(g)]);
export function legal(hand, lead) { // CR3, CR4
  if (lead == null) return [...hand];
  const same = hand.filter((c) => suitOf(c) === suitOf(lead));
  if (!same.length) return [...hand];
  if (rankOf(lead) !== 11) return same;
  const top = Math.max(...same);
  return same.filter((c) => c === top || rankOf(c) === 1);
}
// CR5: 0 when the leader wins the trick, 1 when the follower does
export function winner(a, b, trump) {
  const nines = [a, b].filter((c) => rankOf(c) === 9).length;
  const T = (c) => suitOf(c) === trump || (nines === 1 && rankOf(c) === 9);
  if (T(a) !== T(b)) return T(a) ? 0 : 1;
  if (!T(a) && suitOf(a) !== suitOf(b)) return 0;
  return rankOf(a) > rankOf(b) ? 0 : 1;
}
function next(g, rng) {
  g.phase = 'play';
  if (g.table.length === 1) { g.turn = 1 - g.turn; return ''; }
  const [x, y] = g.table, w = winner(x.c, y.c, suitOf(g.decree)), W = g.table[w], L = g.table[1 - w];
  const sevens = g.table.filter((t) => rankOf(t.c) === 7).length;
  g.won[W.u]++; g.gold[W.u] += sevens;
  g.trick = { cards: g.table, w: W.u, decree: g.decree };
  g.table = [];
  g.turn = g.seats.indexOf(rankOf(L.c) === 1 ? L.u : W.u); // CR6
  const text = `${W.u === y.u ? '. Thắng lượt' : '. Đối thủ thắng lượt'}${sevens ? `, được ${sevens} điểm kho báu` : ''}`;
  if (g.hands[W.u].length) return text;
  const gain = Object.fromEntries(g.seats.map((u) => [u, trickPoints(g.won[u]) + g.gold[u]]));
  for (const u of g.seats) g.scores[u] += gain[u];
  g.last = { no: g.no, won: g.won, gold: g.gold, gain };
  const [a, b] = g.seats;
  if (Math.max(g.scores[a], g.scores[b]) >= g.goal) {
    const d = g.scores[a] - g.scores[b] || gain[a] - gain[b]; // CR8
    g.over = { u: d ? (d > 0 ? a : b) : null };
  } else { g.no++; g.dealer = 1 - g.dealer; deal(g, rng); }
  return `${text}. Hết vòng`;
}
export function apply(g, u, act, rng) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  const h = g.hands[u];
  if (g.phase === 'fox') {
    if (act?.kind === 'keep') return { g, text: `giữ nguyên lá chủ${next(g, rng)}` };
    if (act?.kind !== 'swap' || !h.includes(act.c)) fail('Chọn một lá trên tay để đổi, hoặc giữ nguyên');
    h.splice(h.indexOf(act.c), 1, g.decree); sort(h); g.decree = act.c;
    return { g, text: `đổi lá chủ thành ${cardName(act.c)}${next(g, rng)}` };
  }
  if (g.phase === 'wood') {
    if (act?.kind !== 'bury' || !h.includes(act.c)) fail('Chọn một lá để úp xuống đáy');
    h.splice(h.indexOf(act.c), 1); g.deck.push(act.c);
    return { g, text: `úp một lá xuống đáy${next(g, rng)}` };
  }
  if (act?.kind !== 'play' || !h.includes(act.c)) fail('Bạn không có lá đó');
  if (!legal(h, g.table[0]?.c).includes(act.c)) fail(rankOf(g.table[0].c) === 11 ? 'Gặp Quốc vương thì phải ra số 1 hoặc lá lớn nhất cùng chất' : 'Phải ra lá cùng chất');
  h.splice(h.indexOf(act.c), 1);
  if (!g.table.length) g.trick = null;
  g.table.push({ u, c: act.c });
  const text = `đánh ${cardName(act.c)}`;
  if (rankOf(act.c) === 3 && h.length) { g.phase = 'fox'; return { g, text }; }
  if (rankOf(act.c) === 5) { h.push(g.deck.shift()); sort(h); g.phase = 'wood'; return { g, text }; }
  return { g, text: text + next(g, rng) };
}
export function timeout(g, rng) {
  const u = cur(g);
  if (g.phase === 'fox') return apply(g, u, { kind: 'keep' }, rng);
  if (g.phase === 'wood') return apply(g, u, { kind: 'bury', c: pick(g.hands[u], rng) }, rng);
  return apply(g, u, { kind: 'play', c: pick(legal(g.hands[u], g.table[0]?.c), rng) }, rng);
}
export function end(g) {
  if (!g.over) return null;
  const w = g.over.u;
  return w ? { winners: [w], losers: g.seats.filter((x) => x !== w), text: `${g.scores[w]} - ${g.scores[g.seats.find((x) => x !== w)]}` } : { winners: [], losers: [], text: 'Hòa' };
}
export const view = (g, u) => ({
  seats: g.seats, hand: g.hands[u] ?? null, decree: g.decree, deck: g.deck.length, table: g.table, trick: g.trick, won: g.won, gold: g.gold, scores: g.scores, goal: g.goal, no: g.no, last: g.last, turn: cur(g), phase: g.phase, over: !!g.over,
  can: g.hands[u] && !g.over && cur(g) === u && g.phase === 'play' ? legal(g.hands[u], g.table[0]?.c) : [], counts: Object.fromEntries(g.seats.map((x) => [x, g.hands[x].length])),
});
