// Ăn gian nói dối, AG1-AG6 in docs/deck-rules.md. Cards are played face down; only their count is public.
import { deck, rank, RANKS } from './cards.js';

export const id = 'cheat';
export const name = 'Ăn gian nói dối';
export const MIN = 3, MAX = 8;
const STAKE = 20;
// AG2: the claimed rank goes A, 2, 3 ... K and round again.
export const CLAIM = [11, 12, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
export const claimLabel = (i) => RANKS[CLAIM[i % 13]];

export function create(seats, opts = {}, rng = Math.random) {
  const d = deck(rng), hands = Object.fromEntries(seats.map((u) => [u, []]));
  d.forEach((c, i) => hands[seats[i % seats.length]].push(c));
  for (const u of seats) hands[u].sort((a, b) => a - b);
  return { seats: [...seats], hands, pile: [], claim: 0, turn: 0, last: null, reveal: null, winner: null };
}
export const waitingOn = (g) => (g.winner ? [] : [g.seats[g.turn]]);
const next = (g) => { g.turn = (g.turn + 1) % g.seats.length; };

// AG5: emptying your hand wins once the next player lets the play stand or calls it wrongly.
function check(g) { if (g.last && !g.hands[g.last.u].length) g.winner = g.last.u; }

export function apply(g, u, act) {
  if (g.winner || u !== g.seats[g.turn]) throw new Error('Chưa tới lượt bạn');
  if (act?.kind === 'call') {
    if (!g.last || g.last.u === u) throw new Error('Không có gì để bắt');
    const honest = g.last.cards.every((c) => rank(c) === CLAIM[g.last.claim % 13]);
    const taker = honest ? u : g.last.u; // AG4
    g.hands[taker].push(...g.pile);
    g.hands[taker].sort((a, b) => a - b);
    g.reveal = { cards: g.last.cards, by: u, liar: g.last.u, honest, taker, n: g.pile.length };
    g.pile = [];
    if (honest) check(g);
    g.last = null; // the caller plays next either way
    return { g, text: `bắt nói dối: ${honest ? 'khai thật, người bắt ôm' : 'nói dối thật, người khai ôm'} ${g.reveal.n} lá` };
  }
  const cards = Array.isArray(act?.cards) ? act.cards : [];
  if (act?.kind !== 'play' || cards.length < 1 || cards.length > 4 || new Set(cards).size !== cards.length || cards.some((c) => !g.hands[u].includes(c))) throw new Error('Úp từ 1 đến 4 lá trên tay');
  check(g);
  if (g.winner) return { g, text: '' };
  g.hands[u] = g.hands[u].filter((c) => !cards.includes(c));
  g.pile.push(...cards);
  g.last = { u, cards, claim: g.claim };
  g.claim++;
  next(g);
  return { g, text: `úp ${cards.length} lá, khai ${cards.length} lá ${claimLabel(g.last.claim)}` };
}

// AG6: on timeout the machine plays one card, a true one if it can.
export function timeout(g) {
  const u = g.seats[g.turn], want = CLAIM[g.claim % 13];
  const c = g.hands[u].find((x) => rank(x) === want) ?? g.hands[u][0];
  return apply(g, u, { kind: 'play', cards: [c] });
}

export function end(g) {
  if (!g.winner) return null;
  return { winner: g.winner, transfers: g.seats.filter((u) => u !== g.winner).map((u) => [u, g.winner, STAKE]), text: 'hết bài trước' };
}

export function view(g, u) {
  return {
    hand: u && g.hands[u] ? g.hands[u] : null,
    counts: Object.fromEntries(g.seats.map((x) => [x, g.hands[x].length])),
    pile: g.pile.length, claim: g.claim, turn: g.seats[g.turn],
    last: g.last && { u: g.last.u, n: g.last.cards.length, claim: g.last.claim },
    reveal: g.reveal && { ...g.reveal },
  };
}
