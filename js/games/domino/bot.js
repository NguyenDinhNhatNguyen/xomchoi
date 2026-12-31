// Bots for the domino games. They see only the view their seat gets.
import { pick } from '../fun/util.js';
import { isTrump, suitOf, inSuit, best, worth, longest } from './forty.js';

const sum = ([a, b]) => a + b;
// longest run this hand could add to a train ending in v
function run(hand, v) {
  let top = 0;
  hand.forEach((t, i) => { if (t.includes(v)) top = Math.max(top, 1 + run(hand.filter((_, k) => k !== i), t[0] === v ? t[1] : t[0])); });
  return top;
}
export function train(v, me, level, rng) {
  if (!v.can.length) return { kind: v.pile ? 'draw' : 'pass' };
  if (level === 'easy') { const [tile, to] = pick(v.can, rng); return { kind: 'play', tile, to }; }
  const own = v.trains[me], at = own.t.at(-1)?.[1] ?? v.hub;
  const value = ([i, to]) => {
    const t = v.hand[i], rest = v.hand.filter((_, k) => k !== i), next = to === me ? (t[0] === at ? t[1] : t[0]) : at;
    return sum(t) * 0.5 + 5 * (level === 'hard' ? run(rest, next) : 0) + (to === me && own.open ? 6 : 0) + (to !== me ? 2 : 0) + (t[0] === t[1] && rest.some((x) => x.includes(t[0])) ? 6 : 0);
  };
  const [tile, to] = v.can.reduce((b, c) => (value(c) > value(b) ? c : b));
  return { kind: 'play', tile, to };
}

// How many of the 7 tricks this hand may lose with that trump
function losers(hand, tr) {
  const trumps = hand.filter((t) => t.includes(tr)), dbl = trumps.some(([a, b]) => a === b), top = Math.max(-1, ...trumps.filter(([a, b]) => a !== b).map((t) => sum(t) - tr));
  let n = trumps.length < 3 || !dbl ? 2 : trumps.length === 3 ? 1 : 0;
  if (dbl && top < (tr === 6 ? 5 : 6)) n += trumps.length > 4 ? 0 : 1;
  for (const t of hand) if (!t.includes(tr) && t[0] !== t[1]) n += hand.some(([a, b]) => a === b && a === Math.max(...t)) ? 0.5 : 1;
  return n;
}
export function forty(v, me, level, rng) {
  if (v.phase === 'bid') {
    const n = Math.min(...[0, 1, 2, 3, 4, 5, 6].map((t) => losers(v.hand, t))) + (level === 'easy' ? rng() * 2 - 1 : 0);
    const cap = n <= 0 ? (v.mode === 'marks' ? 84 : 42) : n <= 1 ? 35 : n <= 2 ? 32 : n <= 3 ? 30 : 0;
    const need = v.canBid[0];
    if (!need || need > cap) return { kind: 'pass' };
    return { kind: 'bid', n: n <= 0 ? Math.max(need, 42) : need };
  }
  if (v.phase === 'trump') return { kind: 'trump', t: level === 'easy' ? longest(v.hand) : [6, 5, 4, 3, 2, 1, 0].reduce((b, t) => (losers(v.hand, t) < losers(v.hand, b) ? t : b)) };
  const can = v.can, tr = v.trump, play = (i) => ({ kind: 'play', tile: i }), my = v.seats.indexOf(me);
  if (level === 'easy' && rng() < 0.5) return play(pick(can, rng));
  const by = (f) => can.reduce((b, i) => (f(v.hand[i]) > f(v.hand[b]) ? i : b));
  const cheap = (t) => -10 * worth(t) - (isTrump(t, tr) ? 20 : 0) - (t[0] === t[1] ? 8 : 0) - sum(t) / 2;
  if (tr === 'N') { // the bidder ducks, the others duck too so that the bidder is stuck with the trick
    if (!v.trick.length) return play(by((t) => -sum(t)));
    const s = suitOf(v.trick[0].t, tr);
    const wins = (i) => best([...v.trick.map((x) => x.t), v.hand[i]], tr) === v.trick.length;
    const safe = can.filter((i) => !wins(i));
    return play((safe.length ? safe : can).reduce((b, i) => (sum(v.hand[i]) > sum(v.hand[b]) === (safe.length > 0 || !inSuit(v.hand[i], s, tr)) ? i : b)));
  }
  if (!v.trick.length) {
    const lead = v.high && v.seats.indexOf(v.high.u) % 2 === my % 2;
    return play(by((t) => (isTrump(t, tr) ? (lead && v.high.u === me ? 40 + (t[0] === t[1] ? 9 : sum(t) - tr) : -20) : t[0] === t[1] ? 30 + t[0] / 10 : cheap(t))));
  }
  const tiles = v.trick.map((x) => x.t), top = best(tiles, tr), mate = v.seats.indexOf(v.trick[top].u) % 2 === my % 2;
  const strong = isTrump(tiles[top], tr) || tiles[top][0] === tiles[top][1];
  const lastSeat = v.trick.length === 3;
  if (mate && (lastSeat || strong)) return play(by((t) => 10 * worth(t) - (isTrump(t, tr) ? 15 : 0) - (t[0] === t[1] ? 5 : 0)));
  const win = can.filter((i) => best([...tiles, v.hand[i]], tr) === tiles.length);
  if (win.length && !mate) return play(win.reduce((b, i) => ((lastSeat ? worth(v.hand[i]) - (isTrump(v.hand[i], tr) ? 1 : 0) > worth(v.hand[b]) - (isTrump(v.hand[b], tr) ? 1 : 0) : sum(v.hand[i]) > sum(v.hand[b])) ? i : b)));
  return play(by(cheap));
}
