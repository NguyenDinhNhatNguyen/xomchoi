// Mười ba ô, XX5-XX8 in docs/dice-rules.md.
import { fail } from '../fun/util.js';
import { roll, sum, each, byScore } from './lib.js';

export const id = 'yacht', name = 'Mười ba ô', MIN = 1, MAX = 6;
export const RULES = [['bonus', 'Năm viên giống nhau lần nữa được thêm 100 điểm', true]];
export const CATS = { n1: 'Số 1', n2: 'Số 2', n3: 'Số 3', n4: 'Số 4', n5: 'Số 5', n6: 'Số 6', three: 'Bộ ba', four: 'Bộ bốn', house: 'Cù lũ', small: 'Sảnh nhỏ', large: 'Sảnh lớn', five: 'Năm viên giống nhau', any: 'Cơ hội' };
export const UPPER = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6'];
const run = (d, len) => [1, 2, 3].some((a) => a + len <= 7 && Array.from({ length: len }, (_, i) => a + i).every((n) => d.includes(n)));

export function points(cat, d, joker = false) {
  const top = Math.max(...d.map((x) => d.filter((y) => y === x).length));
  if (UPPER.includes(cat)) { const n = Number(cat[1]); return n * d.filter((x) => x === n).length; }
  if (cat === 'any') return sum(d);
  if (cat === 'three') return top >= 3 ? sum(d) : 0;
  if (cat === 'four') return top >= 4 ? sum(d) : 0;
  if (cat === 'five') return top === 5 ? 50 : 0;
  if (cat === 'house') return joker || (new Set(d).size === 2 && top === 3) ? 25 : 0;
  if (cat === 'small') return joker || run(d, 4) ? 30 : 0;
  return joker || run(d, 5) ? 40 : 0;
}
// XX8: what the rule lets this card write now -> { cat: points }
export function options(card, d, bonus) {
  const free = Object.keys(CATS).filter((c) => card[c] == null);
  const again = bonus && card.five != null && new Set(d).size === 1, up = `n${d[0]}`;
  if (again && card[up] == null) return { [up]: points(up, d) };
  return Object.fromEntries(free.map((c) => [c, points(c, d, again)]));
}
export const upper = (card) => sum(UPPER.map((c) => card[c] ?? 0));
export const total = (card) => sum(Object.keys(CATS).map((c) => card[c] ?? 0)) + (upper(card) >= 63 ? 35 : 0) + (card.extra ?? 0);

export function create(seats, opts) {
  return { seats: [...seats], bonus: opts?.rules?.bonus !== false, turn: 0, dice: [], rolls: 0, cards: each(seats, () => ({})), last: null, n: 0 };
}
const done = (g) => g.seats.every((u) => Object.keys(CATS).every((c) => g.cards[u][c] != null));
export const waitingOn = (g) => (done(g) ? [] : [g.seats[g.turn]]);
export function apply(g, u, act, rng) {
  if (u !== waitingOn(g)[0]) fail('Chưa tới lượt bạn');
  if (act?.kind === 'roll') {
    if (g.rolls >= 3) fail('Đã đổ 3 lần, hãy ghi điểm');
    const keep = g.rolls ? act.keep ?? [] : [];
    if (!Array.isArray(keep) || keep.some((i) => !Number.isInteger(i) || i < 0 || i > 4)) fail('Chọn viên để giữ');
    if (g.rolls && new Set(keep).size === 5) fail('Bạn đang giữ cả 5 viên');
    const fresh = roll(5, rng);
    g.dice = g.rolls ? g.dice.map((d, i) => (keep.includes(i) ? d : fresh[i])) : fresh;
    g.kept = keep; g.rolls++; g.n++;
    return { g, text: null };
  }
  if (act?.kind !== 'score' || !g.rolls) fail('Đổ xúc xắc trước');
  const card = g.cards[u], opt = options(card, g.dice, g.bonus);
  if (!Object.hasOwn(opt, act.cat)) fail('Không ghi vào ô này được');
  const again = g.bonus && card.five === 50 && new Set(g.dice).size === 1;
  if (again) card.extra = (card.extra ?? 0) + 100;
  card[act.cat] = opt[act.cat];
  g.last = { u, cat: act.cat, pts: opt[act.cat], dice: g.dice };
  Object.assign(g, { turn: (g.turn + 1) % g.seats.length, dice: [], rolls: 0, kept: [] });
  return { g, text: `ghi ${g.last.pts} điểm vào ${CATS[act.cat]}${again ? ', thêm 100 điểm thưởng' : ''}` };
}
export function timeout(g, rng) {
  const u = g.seats[g.turn];
  if (!g.rolls) apply(g, u, { kind: 'roll' }, rng);
  const [cat] = Object.entries(options(g.cards[u], g.dice, g.bonus)).sort((a, b) => b[1] - a[1])[0];
  return apply(g, u, { kind: 'score', cat }, rng);
}
export const end = (g) => (done(g) ? byScore(g, each(g.seats, (u) => total(g.cards[u]))) : null);
export const view = (g) => ({ turn: g.seats[g.turn], dice: g.dice, rolls: g.rolls, cards: g.cards, bonus: g.bonus, last: g.last, n: g.n, scores: each(g.seats, (u) => total(g.cards[u])) });
