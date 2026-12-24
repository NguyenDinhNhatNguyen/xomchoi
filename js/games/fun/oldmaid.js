// Rút Joker (was Rút con ma), RM1-RM6 in docs/fun-rules.md. Cards use the Bài lá numbering (rank = c >> 2, Q = 9).
import { deck, rank, JOKER } from '../deck/cards.js';
import { shuffle, fail } from './util.js';

export const id = 'oldmaid', name = 'Rút Joker', MIN = 2, MAX = 8;
const QC = 9 * 4 + 1; // Q♣ leaves the deck, so one queen never finds a pair (RM1)
// RM6: the lobby's default adds a Joker to the full deck instead; a call without a mode keeps RM1.
export const MODES = [['joker', 'Thêm lá Joker, ai giữ Joker cuối thì thua'], ['queen', 'Bỏ một lá Q, ai giữ lá Q lẻ cuối thì thua']];

// RM2: drop every pair of the same rank, keep the odd card.
function dropPairs(hand) {
  const by = {};
  for (const c of hand) (by[rank(c)] ??= []).push(c);
  return Object.values(by).flatMap((cs) => (cs.length % 2 ? [cs[cs.length - 1]] : [])).sort((a, b) => a - b);
}

export function create(seats, opts, rng) {
  const hands = Object.fromEntries(seats.map((u) => [u, []]));
  const joker = opts?.mode === 'joker';
  const cards = joker ? deck(rng) : deck(rng).filter((c) => c !== QC);
  if (joker) cards.splice(Math.floor(rng() * (cards.length + 1)), 0, JOKER);
  cards.forEach((c, i) => hands[seats[i % seats.length]].push(c));
  for (const u of seats) hands[u] = dropPairs(hands[u]);
  const g = { seats: [...seats], hands, turn: 0, joker };
  if (!hands[seats[0]].length) g.turn = after(g, 0);
  return g;
}

const active = (g) => g.seats.filter((u) => g.hands[u].length);
// Next seat after index i that still holds cards.
function after(g, i) {
  for (let k = 1; k <= g.seats.length; k++) { const j = (i + k) % g.seats.length; if (g.hands[g.seats[j]].length) return j; }
  return i;
}
const done = (g) => active(g).length <= 1;
export const waitingOn = (g) => (done(g) ? [] : [g.seats[g.turn]]);
export const target = (g) => g.seats[after(g, g.turn)];

export function apply(g, u, act, rng) {
  if (done(g) || u !== g.seats[g.turn]) fail('Chưa tới lượt bạn');
  const from = target(g);
  const t = shuffle(g.hands[from], rng); // RM3: the cards are mixed before every draw
  const i = Number(act?.i);
  if (act?.kind !== 'draw' || !Number.isInteger(i) || i < 0 || i >= t.length) fail('Chọn một lá úp');
  const [c] = t.splice(i, 1);
  g.hands[from] = t;
  const before = g.hands[u].length;
  g.hands[u] = dropPairs([...g.hands[u], c]);
  g.turn = after(g, g.turn);
  return { g, text: `rút 1 lá của người kế${g.hands[u].length < before ? ' và bỏ được một đôi' : ''}` };
}

export function timeout(g, rng) { // RM5
  return apply(g, g.seats[g.turn], { kind: 'draw', i: Math.floor(rng() * g.hands[target(g)].length) }, rng);
}

export function end(g) {
  if (!done(g)) return null;
  const [loser] = active(g);
  return { winners: g.seats.filter((u) => u !== loser), losers: loser ? [loser] : [], text: g.joker ? 'Người cuối cùng giữ lá Joker' : 'Người cuối cùng giữ lá Q lẻ' };
}

export function view(g, u) {
  const counts = Object.fromEntries(g.seats.map((x) => [x, g.hands[x].length]));
  return { counts, turn: g.seats[g.turn], from: done(g) ? null : target(g), hand: u ? g.hands[u] : null, reveal: done(g) ? Object.fromEntries(active(g).map((x) => [x, g.hands[x]])) : null };
}
