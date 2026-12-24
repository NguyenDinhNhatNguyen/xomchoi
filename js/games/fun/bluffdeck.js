// Bài nói dối, BN1-BN6 in docs/fun-rules.md. Card ids 0..19: 0-5 K, 6-11 Q, 12-17 A, 18-19 Joker.
import { shuffle, fail } from './util.js';
import { newTraps, spring, trapView } from './trap.js';

export const id = 'bluffdeck', name = 'Bài nói dối', MIN = 2, MAX = 4;
export const FACES = ['K', 'Q', 'A'];
export const faceOf = (c) => (c >= 18 ? 'J' : FACES[Math.floor(c / 6)]);
export const isTrue = (c, table) => faceOf(c) === 'J' || faceOf(c) === table; // BN3: Joker counts as the table card
const DECK = Array.from({ length: 20 }, (_, i) => i);

const alive = (g) => g.seats.filter((u) => !g.out.includes(u));
const done = (g) => alive(g).length <= 1;
// Next seat after index i (never i itself) that is still in, and holds cards when `cards` is set; -1 if none.
function nextFrom(g, i, cards) {
  for (let k = 1; k < g.seats.length; k++) {
    const j = (i + k) % g.seats.length, u = g.seats[j];
    if (!g.out.includes(u) && (!cards || g.hands[u].length)) return j;
  }
  return -1;
}

function deal(g, starter, rng) { // BN1, BN4
  const d = shuffle(DECK, rng);
  for (const u of g.seats) g.hands[u] = [];
  alive(g).forEach((u, k) => { g.hands[u] = d.slice(k * 5, k * 5 + 5).sort((a, b) => a - b); });
  g.table = FACES[Math.floor(rng() * 3)];
  g.last = null;
  g.pile = 0;
  g.must = false;
  g.turn = g.seats.indexOf(starter);
}

export function create(seats, _opts, rng) {
  const g = { seats: [...seats], hands: {}, out: [], traps: newTraps(seats, rng), reveal: null };
  deal(g, seats[0], rng);
  return g;
}

export const waitingOn = (g) => (done(g) ? [] : [g.seats[g.turn]]);

export function apply(g, u, act, rng) {
  if (done(g) || u !== g.seats[g.turn]) fail('Chưa tới lượt bạn');
  if (act?.kind === 'play') {
    if (g.must) fail('Không ai còn bài, bạn phải bắt'); // BN5
    const ids = act.ids;
    if (!Array.isArray(ids) || ids.length < 1 || ids.length > 3 || new Set(ids).size !== ids.length || !ids.every((c) => g.hands[u].includes(c))) fail('Chọn 1-3 lá trên tay');
    g.hands[u] = g.hands[u].filter((c) => !ids.includes(c));
    g.last = { u, cards: [...ids] };
    g.pile += ids.length;
    let j = nextFrom(g, g.turn, true);
    if (j === -1) { j = nextFrom(g, g.turn, false); g.must = true; } // BN5: nobody else holds cards
    g.turn = j;
    return { g, text: `úp ${ids.length} lá, nói ${ids.length > 1 ? 'đều ' : ''}là ${g.table}` };
  }
  if (act?.kind !== 'call') fail('Úp 1-3 lá hoặc bắt');
  if (!g.last) fail('Chưa ai đánh để bắt');
  const liar = !g.last.cards.every((c) => isTrue(c, g.table)); // BN3
  const loser = liar ? g.last.u : u;
  const caught = spring(g.traps, loser);
  if (caught) g.out.push(loser);
  g.reveal = { caller: u, by: g.last.u, cards: g.last.cards, table: g.table, liar, loser, caught, left: g.traps[loser].left };
  if (!done(g)) deal(g, caught ? g.seats[nextFrom(g, g.seats.indexOf(loser), false)] : loser, rng); // BN4
  return { g, text: `bắt! ${liar ? 'Bắt đúng' : 'Bắt sai'}, ${loser === u ? 'người bắt' : 'người úp'} bóp cò${caught ? ' và trúng đạn' : ', thoát'}` };
}

export function timeout(g, rng) { // BN6
  const u = g.seats[g.turn];
  return g.must ? apply(g, u, { kind: 'call' }, rng) : apply(g, u, { kind: 'play', ids: [g.hands[u][0]] }, rng);
}

export function end(g) {
  if (!done(g)) return null;
  const [w] = alive(g);
  return { winners: [w], losers: g.seats.filter((x) => x !== w), text: 'Người cuối cùng thoát' };
}

export function view(g, u) {
  return {
    turn: g.seats[g.turn], table: g.table, hand: u && !g.out.includes(u) ? g.hands[u] : null,
    counts: Object.fromEntries(g.seats.map((x) => [x, g.hands[x].length])),
    last: g.last ? { u: g.last.u, n: g.last.cards.length } : null, pile: g.pile, must: g.must,
    traps: trapView(g.traps), out: g.out, reveal: g.reveal,
  };
}
