// Tam Cúc, rules TC1-TC10 in docs/fun-rules.md. A card is a kind number: colour * 7 + type; colour 0 is red, 1 is black.
import { shuffle, fail } from './util.js';

export const id = 'tamcuc', name = 'Tam Cúc', MIN = 2, MAX = 4;
export const MODES = [['h1', '1 ván'], ['h4', '4 ván'], ['h8', '8 ván']];
export const RULES = [['ban', 'Lượt gọi đầu cấm ra Tướng, Sĩ (3 người cấm cả Tượng)', false], ['close', 'Kết đôi Tốt đen cộng 2, kết ba Xe Pháo Mã đen cộng 3, bị đè thì gấp đôi', false], ['four', 'Trình tứ tử, ngũ tử (4 hoặc 5 Tốt cùng màu)', false]];
export const TYPES = ['Tướng', 'Sĩ', 'Tượng', 'Xe', 'Pháo', 'Mã', 'Tốt'];
export const typeOf = (k) => k % 7, isRed = (k) => k < 7;
export const cardName = (k) => `${TYPES[typeOf(k)]} ${isRed(k) ? 'đỏ' : 'đen'}`;
export const fullSet = () => [0, 7].flatMap((c) => [c, ...[1, 2, 3, 4, 5].flatMap((t) => [c + t, c + t]), ...Array(5).fill(c + 6)]);

// TC3, TC4: how strong a play is among plays of the same size, or null when it is no proper set.
export function power(cards) {
  const [a] = cards, one = (k) => (6 - typeOf(k)) * 2 + (isRed(k) ? 1 : 0);
  if (cards.length === 1) return one(a);
  if (cards.length === 2) return a === cards[1] ? one(a) : null;
  if (cards.length !== 3 || !cards.every((k) => isRed(k) === isRed(a))) return null;
  const t = cards.map(typeOf).sort().join('');
  return t === '012' ? 2 + (isRed(a) ? 1 : 0) : t === '345' ? (isRed(a) ? 1 : 0) : null;
}
// Helper table, strongest first
export const SINGLES = Array.from({ length: 14 }, (_, k) => k).sort((a, b) => power([b]) - power([a]));
export const TRIOS = [[0, 1, 2], [7, 8, 9], [3, 4, 5], [10, 11, 12]];
export function setsOf(hand) { // every proper set in a hand, once each
  const has = (k) => hand.includes(k), kinds = [...new Set(hand)];
  return [...kinds.map((k) => [k]), ...kinds.filter((k) => hand.filter((x) => x === k).length > 1).map((k) => [k, k]),
    ...[0, 7].flatMap((c) => [[c, c + 1, c + 2], [c + 3, c + 4, c + 5]]).filter((s) => s.every(has))];
}
const take = (hand, cards) => { const h = [...hand]; for (const k of cards) { const i = h.indexOf(k); if (i < 0) fail('Bạn không có lá này trên tay'); h.splice(i, 1); } return h; };

export function create(seats, opts = {}, rng) {
  const mode = MODES.some(([k]) => k === opts.mode) ? opts.mode : 'h1';
  const g = { seats: [...seats], rules: opts.rules ?? {}, hands: Number(mode.slice(1)), handNo: 0, first: 0, scores: Object.fromEntries(seats.map((u) => [u, 0])), last: null, past: null, done: false };
  deal(g, rng);
  return g;
}
function deal(g, rng) { // TC1
  const deck = fullSet();
  if (g.seats.length === 3) for (const k of [6, 13]) deck.splice(deck.indexOf(k), 1);
  const mixed = shuffle(deck, rng);
  const n = deck.length / g.seats.length;
  Object.assign(g, { hand: {}, taken: {}, plays: {}, need: 0, trick: 0, lead: g.first, phase: 'lead', shows: [], show: null });
  g.seats.forEach((u, s) => { g.hand[u] = mixed.slice(s * n, (s + 1) * n); g.taken[u] = 0; });
  if (g.rules.four) g.shows = around(g, g.first).filter((u) => sons(g, u));
  if (g.shows.length) g.phase = 'show';
}
const around = (g, s) => g.seats.map((_, d) => g.seats[(s + d) % g.seats.length]);
const sons = (g, u) => [6, 13].map((k) => g.hand[u].filter((x) => x === k)).find((l) => l.length >= 4) ?? null; // TC10

const banned = (g, k) => typeOf(k) < (g.seats.length === 3 ? 3 : 2);
// TC8: is this lead allowed? A hand with nothing else may break the rule.
const leadOk = (g, u, cards) => power(cards) != null && (!g.rules.ban || g.trick > 0 || !cards.some((k) => banned(g, k)) || g.hand[u].every((k) => banned(g, k)));

export function waitingOn(g) {
  if (g.done) return [];
  if (g.phase === 'show') return [g.shows[0]];
  const owner = g.phase === 'dump' ? g.show : g.seats[g.lead];
  return g.phase === 'lead' ? [owner] : g.seats.filter((u) => u !== owner && !g.plays[u]);
}

export function apply(g, u, act, rng) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  if (g.phase === 'show') { // TC10
    if (act?.kind !== 'show') fail('Chọn trình bài hay không');
    g.shows.shift();
    if (!act.yes) { nextShow(g); return { g, text: null }; }
    const four = sons(g, u);
    g.hand[u] = take(g.hand[u], four);
    g.taken[u] += four.length;
    if (four.length === 5 || g.seats.length === 3) g.lead = g.seats.indexOf(u);
    Object.assign(g, { phase: 'dump', show: u, need: four.length, plays: {} });
    return { g, text: `trình ${four.length === 5 ? 'ngũ tử' : 'tứ tử'}, ${four.length} ${cardName(four[0])}` };
  }
  if (act?.kind !== 'play' || !Array.isArray(act.cards)) fail('Chọn lá để đánh');
  const cards = act.cards.map(Number), left = take(g.hand[u], cards);
  if (g.phase === 'lead') {
    if (!leadOk(g, u, cards)) fail(power(cards) == null ? 'Gọi một lá, một đôi giống nhau, hoặc một bộ ba cùng màu' : 'Lượt gọi đầu chưa được ra lá lớn này');
    g.hand[u] = left;
    Object.assign(g, { need: cards.length, plays: { [u]: cards }, phase: 'follow' });
    return { g, text: `gọi ${['', 'một', 'đôi', 'ba'][cards.length]}` };
  }
  if (cards.length !== g.need) fail(`Cần đúng ${g.need} lá`);
  g.hand[u] = left;
  g.plays[u] = cards;
  if (waitingOn(g).length) return { g, text: null };
  if (g.phase === 'dump') { g.plays = {}; nextShow(g); return finishHand(g, rng) ?? { g, text: null }; }
  return settle(g, rng);
}
function nextShow(g) {
  g.shows = g.shows.filter((u) => sons(g, u));
  Object.assign(g, { show: null, need: 0, phase: g.shows.length ? 'show' : 'lead' });
}

// TC5, TC6: the strongest proper set of the called size takes every card; on a tie whoever sits closer to the caller.
function settle(g, rng) {
  const order = around(g, g.lead), caller = order[0], call = g.plays[caller];
  let w = caller;
  for (const u of order) if ((power(g.plays[u]) ?? -1) > (power(g.plays[w]) ?? -1)) w = u;
  const got = g.need * g.seats.length;
  g.taken[w] += got;
  g.last = { winner: w, n: g.need, plays: order.map((u) => ({ u, cards: power(g.plays[u]) == null ? null : g.plays[u], n: g.need })), note: null };
  let text = `ăn ${got} quân bằng ${g.plays[w].map(cardName).join(', ')}`;
  if (g.rules.close && !g.hand[caller].length) { // TC9
    const pts = call.length === 2 && call[0] === 13 ? 2 : call.length === 3 && power(call) === 0 ? 3 : 0;
    if (pts) { g.taken[w] += w === caller ? pts : pts * 2; g.last.note = w === caller ? `Kết ${pts === 2 ? 'đôi' : 'ba'}, cộng ${pts}` : `Đè kết ${pts === 2 ? 'đôi' : 'ba'}, cộng ${pts * 2}`; text += `. ${g.last.note}`; }
  }
  Object.assign(g, { lead: g.seats.indexOf(w), trick: g.trick + 1, plays: {}, need: 0, phase: 'lead' });
  finishHand(g, rng);
  return { g, text, by: w };
}
function finishHand(g, rng) { // TC7
  if (g.hand[g.seats[0]].length) return null;
  for (const u of g.seats) g.scores[u] += g.taken[u];
  g.past = { taken: { ...g.taken } };
  g.handNo++;
  g.first = (g.first + 1) % g.seats.length;
  if (g.handNo >= g.hands) g.done = true; else deal(g, rng);
  return { g, text: null };
}

const low = (hand, n) => [...hand].sort((a, b) => power([a]) - power([b])).slice(0, n);
export function timeout(g, rng) {
  const u = waitingOn(g)[0];
  if (g.phase === 'show') return apply(g, u, { kind: 'show', yes: true }, rng);
  if (g.phase === 'lead') return apply(g, u, { kind: 'play', cards: [low(g.hand[u], 99).find((k) => leadOk(g, u, [k]))] }, rng);
  return apply(g, u, { kind: 'play', cards: low(g.hand[u], g.need) }, rng);
}

export function end(g) {
  if (!g.done) return null;
  const top = Math.max(...Object.values(g.scores)), w = g.seats.filter((u) => g.scores[u] === top);
  return { winners: w, losers: g.seats.filter((u) => !w.includes(u)), text: `Thu được ${top} quân, nhiều nhất bàn` };
}

export function view(g, u) {
  const mine = g.seats.includes(u), sorted = (h) => [...h].sort((a, b) => a - b);
  return {
    seats: g.seats, hand: mine ? sorted(g.hand[u]) : null, counts: Object.fromEntries(g.seats.map((s) => [s, g.hand[s].length])),
    phase: g.phase, lead: g.phase === 'dump' || g.phase === 'show' ? g.show ?? g.shows[0] : g.seats[g.lead], need: g.need, put: g.seats.filter((s) => g.plays[s]), own: mine ? g.plays[u] ?? null : null,
    sets: mine && g.phase === 'lead' && g.seats[g.lead] === u ? setsOf(g.hand[u]).filter((s) => leadOk(g, u, s)) : null, sons: mine && g.phase === 'show' && g.shows[0] === u ? sons(g, u) : null,
    taken: g.taken, scores: g.scores, handNo: g.handNo, hands: g.hands, last: g.last, past: g.past,
  };
}
