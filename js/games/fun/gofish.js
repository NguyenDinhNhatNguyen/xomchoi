// Câu cá, CC1-CC7 in docs/fun-rules.md.
import { deck, rank, RANKS } from '../deck/cards.js';
import { fail, topOf, pick } from './util.js';

export const id = 'gofish', name = 'Câu cá', MIN = 2, MAX = 6;

// CC4: lay down any four of a kind.
function books(g, u) {
  const by = {};
  for (const c of g.hands[u]) (by[rank(c)] ??= []).push(c);
  for (const [r, cs] of Object.entries(by)) {
    if (cs.length < 4) continue;
    g.books[u].push(Number(r));
    g.hands[u] = g.hands[u].filter((c) => rank(c) !== Number(r));
  }
  g.hands[u].sort((a, b) => a - b);
}
const done = (g) => g.seats.reduce((n, u) => n + g.books[u].length, 0) === 13;
const fish = (g, u) => { const c = g.pond.pop(); g.hands[u].push(c); books(g, u); return c; };
const next = (g) => { g.turn = (g.turn + 1) % g.seats.length; };

// CC5: before a turn, an empty hand fishes one card; with nobody to ask, the player fishes and passes.
function prepare(g) {
  for (let k = 0; k < 500 && !done(g); k++) {
    const u = g.seats[g.turn];
    if (!g.hands[u].length) { if (!g.pond.length) { next(g); continue; } fish(g, u); }
    if (!g.hands[u].length) { next(g); continue; }
    if (g.seats.some((x) => x !== u && g.hands[x].length)) return;
    if (g.pond.length) fish(g, u);
    next(g);
  }
}

export function create(seats, _opts, rng) {
  const d = deck(rng), per = seats.length <= 3 ? 7 : 5; // CC1
  const g = { seats: [...seats], hands: {}, books: {}, pond: [], turn: 0, asks: [] };
  for (const u of seats) { g.hands[u] = d.splice(0, per); g.books[u] = []; books(g, u); }
  g.pond = d;
  prepare(g);
  return g;
}
export const waitingOn = (g) => (done(g) ? [] : [g.seats[g.turn]]);

export function apply(g, u, act) {
  if (done(g) || u !== g.seats[g.turn]) fail('Chưa tới lượt bạn');
  const r = Number(act?.rank), to = act?.to;
  if (act?.kind !== 'ask' || to === u || !g.seats.includes(to) || !g.hands[to].length) fail('Chọn một người còn bài');
  if (!g.hands[u].some((c) => rank(c) === r)) fail('Chỉ được hỏi số bạn đang cầm');
  g.asks = [...g.asks, { u, r }].slice(-20);
  const got = g.hands[to].filter((c) => rank(c) === r);
  let text;
  if (got.length) { // CC2
    g.hands[to] = g.hands[to].filter((c) => rank(c) !== r);
    g.hands[u].push(...got);
    books(g, u);
    text = `hỏi lá ${RANKS[r]}, được ${got.length} lá`;
  } else if (g.pond.length) { // CC3
    const c = fish(g, u);
    const lucky = rank(c) === r;
    if (!lucky) next(g);
    text = `hỏi lá ${RANKS[r]}, không có, đi câu${lucky ? ' trúng lá vừa hỏi' : ''}`;
  } else {
    next(g);
    text = `hỏi lá ${RANKS[r]}, không có, ao đã cạn`;
  }
  prepare(g);
  return { g, text };
}

export function timeout(g, rng) { // CC7
  const u = g.seats[g.turn];
  const to = pick(g.seats.filter((x) => x !== u && g.hands[x].length), rng);
  return apply(g, u, { kind: 'ask', to, rank: rank(pick(g.hands[u], rng)) });
}

export function end(g) {
  if (!done(g)) return null;
  const score = Object.fromEntries(g.seats.map((u) => [u, g.books[u].length]));
  const winners = topOf(score);
  return { winners, losers: g.seats.filter((u) => !winners.includes(u)), text: `${score[winners[0]]} bộ` };
}

export function view(g, u) {
  return {
    counts: Object.fromEntries(g.seats.map((x) => [x, g.hands[x].length])), books: g.books, pond: g.pond.length,
    turn: g.seats[g.turn], asks: g.asks, hand: u ? g.hands[u] : null,
  };
}
