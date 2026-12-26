// Mạt chược cờ tướng, rules MX1-MX6 in docs/fun-rules.md. A tile is a kind number, as in Tam Cúc: colour * 7 + type.
import { shuffle, fail } from './util.js';
import { cardName, fullSet } from './tamcuc.js';

export const id = 'xqmahjong', name = 'Mạt chược cờ tướng', MIN = 2, MAX = 4;
export const MODES = [['h4', '4 ván'], ['h1', '1 ván'], ['h8', '8 ván']];
export const SETS = [0, 7].flatMap((c) => [[c, c + 1, c + 2], [c + 3, c + 4, c + 5], [c + 6, c + 6, c + 6]]);

// MX2: { trio, pair } or null
export function split(tiles) {
  for (const trio of SETS) {
    const rest = [...tiles];
    if (trio.every((k) => { const i = rest.indexOf(k); return i >= 0 && rest.splice(i, 1); }) && rest.length === 2 && rest[0] === rest[1]) return { trio, pair: rest };
  }
  return null;
}
export const isWin = (tiles) => tiles.length === 5 && !!split(tiles);

export function create(seats, opts = {}, rng) {
  const mode = MODES.some(([k]) => k === opts.mode) ? opts.mode : 'h4';
  const g = { seats: [...seats], hands: Number(mode.slice(1)), handNo: 0, first: 0, scores: Object.fromEntries(seats.map((u) => [u, 0])), last: null, done: false };
  deal(g, rng);
  return g;
}
function deal(g, rng) { // MX1
  Object.assign(g, { stock: shuffle(fullSet(), rng), hand: {}, discards: {}, open: null, claim: null, turn: g.first });
  for (const u of g.seats) { g.hand[u] = g.stock.splice(0, 4); g.discards[u] = []; }
  draw(g);
}
const cur = (g) => g.seats[g.turn];
function draw(g) { g.drawn = g.stock.pop(); g.hand[cur(g)].push(g.drawn); g.phase = 'discard'; }

export const waitingOn = (g) => (g.done ? [] : g.phase === 'claim' ? g.claim.who.filter((u) => !g.claim.said[u]) : [cur(g)]);

function finishHand(g, winner, tiles, from, rng) {
  g.last = winner ? { winner, from, ...split(tiles) } : { winner: null };
  if (winner) { g.scores[winner]++; g.first = g.seats.indexOf(winner); } else g.first = (g.first + 1) % g.seats.length;
  g.handNo++;
  if (g.handNo >= g.hands) Object.assign(g, { done: true, claim: null }); else deal(g, rng);
  return { g, text: winner ? `ù! ${g.last.trio.map(cardName).join(', ')} và đôi ${cardName(g.last.pair[0])}` : 'Hết quân để bốc, ván hòa', by: winner ?? null };
}
function next(g, rng) { // MX3, MX6
  g.discards[g.open.from].push(g.open.card);
  Object.assign(g, { open: null, claim: null });
  if (!g.stock.length) return finishHand(g, null, null, null, rng);
  g.turn = (g.turn + 1) % g.seats.length;
  draw(g);
  return null;
}

export function apply(g, u, act, rng) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  if (g.phase === 'claim') {
    if (!['win', 'pass'].includes(act?.kind)) fail('Chọn Ù hoặc Bỏ qua');
    g.claim.said[u] = act.kind;
    if (waitingOn(g).length) return { g, text: null };
    const w = g.claim.who.find((x) => g.claim.said[x] === 'win'); // MX5: listed from the next seat on
    return w ? finishHand(g, w, [...g.hand[w], g.open.card], g.open.from, rng) : next(g, rng) ?? { g, text: null };
  }
  if (act?.kind === 'win') {
    if (!isWin(g.hand[u])) fail('Bài chưa ù được');
    return finishHand(g, u, g.hand[u], null, rng);
  }
  const card = Number(act?.card), i = g.hand[u].lastIndexOf(card);
  if (act?.kind !== 'discard' || i < 0) fail('Chọn một quân trên tay để bỏ');
  g.hand[u].splice(i, 1);
  Object.assign(g, { drawn: null, open: { card, from: u } });
  const who = g.seats.map((_, d) => g.seats[(g.turn + 1 + d) % g.seats.length]).filter((x) => x !== u && isWin([...g.hand[x], card])); // MX4
  if (who.length) Object.assign(g, { phase: 'claim', claim: { who, said: {} } });
  const r = who.length ? null : next(g, rng);
  return r ?? { g, text: `bỏ ${cardName(card)}` };
}

export function timeout(g, rng) {
  if (g.phase === 'claim') { let r; for (const u of waitingOn(g)) r = apply(g, u, { kind: 'win' }, rng); return r; }
  const u = cur(g);
  return apply(g, u, isWin(g.hand[u]) ? { kind: 'win' } : { kind: 'discard', card: g.drawn }, rng);
}

export function end(g) {
  if (!g.done) return null;
  const top = Math.max(...Object.values(g.scores)), w = top ? g.seats.filter((u) => g.scores[u] === top) : [];
  return { winners: w, losers: g.seats.filter((u) => !w.includes(u)), text: top ? `Ù ${top} ván, nhiều nhất bàn` : 'Hết quân mà chưa ai ù, hòa' };
}

export function view(g, u) {
  const mine = g.seats.includes(u), my = mine && waitingOn(g).includes(u);
  return {
    seats: g.seats, hand: mine ? [...g.hand[u]].sort((a, b) => a - b) : null, counts: Object.fromEntries(g.seats.map((s) => [s, g.hand[s].length])), drawn: mine && cur(g) === u ? g.drawn : null,
    discards: g.discards, stockLeft: g.stock.length, turn: cur(g), phase: g.phase, open: g.open, canWin: my && (g.phase === 'claim' || isWin(g.hand[u])),
    scores: g.scores, handNo: g.handNo, hands: g.hands, last: g.last,
  };
}
