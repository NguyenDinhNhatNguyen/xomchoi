// Poker nói dối, PN1-PN6 in docs/fun-rules.md. A bid is { type, r, r2? }: type indexes HAND_NAME
// (0 mậu thầu ... 8 thùng phá sảnh), r and r2 are poker ranks 2..14.
import { shuffle, fail } from './util.js';
import { newTraps, spring, trapView } from './trap.js';
import { suit, pokerRank } from '../deck/cards.js';
import { HAND_NAME } from '../deck/poker.js';

export const id = 'bluffpoker', name = 'Poker nói dối', MIN = 2, MAX = 6;
export { HAND_NAME };
const DECK = Array.from({ length: 52 }, (_, i) => i);
const TWO = [2, 6]; // types that name a second rank: hai đôi, cù lũ

export function valid(b) {
  const ok = (x) => Number.isInteger(x) && x >= 2 && x <= 14;
  if (!b || !Number.isInteger(b.type) || b.type < 0 || b.type > 8 || !ok(b.r)) return false;
  if ([4, 8].includes(b.type) && b.r < 5) return false; // a straight runs at least to 5 (A-2-3-4-5)
  if (b.type === 5 && b.r < 7) return false; // a flush's top card is at least 7
  if (TWO.includes(b.type)) return ok(b.r2) && b.r2 !== b.r && (b.type !== 2 || b.r > b.r2);
  return true;
}
export const key = (b) => b.type * 400 + b.r * 20 + (b.r2 ?? 0);
export const beats = (b, prev) => !prev || key(b) > key(prev); // PN3

const run = (has, top) => [0, 1, 2, 3, 4].every((k) => has(top - k === 1 ? 14 : top - k)); // ace plays low under 5
// PN2: is the bid's hand inside the pooled cards?
export function exists(b, pool) {
  const n = {};
  for (const c of pool) n[pokerRank(c)] = (n[pokerRank(c)] ?? 0) + 1;
  const bySuit = [0, 1, 2, 3].map((s) => new Set(pool.filter((c) => suit(c) === s).map(pokerRank)));
  const at = (r) => n[r] ?? 0;
  switch (b.type) {
    case 0: return at(b.r) >= 1;
    case 1: return at(b.r) >= 2;
    case 2: return at(b.r) >= 2 && at(b.r2) >= 2;
    case 3: return at(b.r) >= 3;
    case 4: return run((r) => at(r) >= 1, b.r);
    case 5: return bySuit.some((s) => s.has(b.r) && [...s].filter((r) => r < b.r).length >= 4);
    case 6: return at(b.r) >= 3 && at(b.r2) >= 2;
    case 7: return at(b.r) >= 4;
    default: return bySuit.some((s) => run((r) => s.has(r), b.r));
  }
}

const alive = (g) => g.seats.filter((u) => !g.out.includes(u));
const done = (g) => alive(g).length <= 1;
function nextFrom(g, i) {
  for (let k = 1; k < g.seats.length; k++) { const j = (i + k) % g.seats.length; if (!g.out.includes(g.seats[j])) return j; }
  return -1;
}
function deal(g, starter, rng) { // PN1, PN5
  const d = shuffle(DECK, rng);
  for (const u of g.seats) g.hands[u] = [];
  alive(g).forEach((u, k) => { g.hands[u] = d.slice(k * 5, k * 5 + 5).sort((a, b) => pokerRank(a) - pokerRank(b)); });
  g.bid = null;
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
  if (act?.kind === 'bid') {
    const b = { type: Number(act.type), r: Number(act.r), ...(TWO.includes(Number(act.type)) ? { r2: Number(act.r2) } : {}) };
    if (!valid(b)) fail('Tay hô không hợp lệ');
    if (!beats(b, g.bid)) fail('Phải hô tay cao hơn người trước');
    g.bid = { ...b, u };
    g.turn = nextFrom(g, g.turn);
    return { g, text: `hô ${bidText(b)}` };
  }
  if (act?.kind !== 'call') fail('Hô một tay hoặc bắt');
  if (!g.bid) fail('Chưa ai hô để bắt');
  const pool = alive(g).flatMap((x) => g.hands[x]);
  const ok = exists(g.bid, pool); // PN4
  const loser = ok ? u : g.bid.u;
  const caught = spring(g.traps, loser);
  if (caught) g.out.push(loser);
  g.reveal = { hands: Object.fromEntries(alive(g).concat(caught ? [loser] : []).map((x) => [x, g.hands[x]])), bid: g.bid, exists: ok, caller: u, loser, caught, left: g.traps[loser].left };
  if (!done(g)) deal(g, caught ? g.seats[nextFrom(g, g.seats.indexOf(loser))] : loser, rng);
  return { g, text: `bắt! ${ok ? 'Có tay đó, bắt sai' : 'Không có tay đó, bắt đúng'}, ${loser === u ? 'người bắt' : 'người hô'} bóp cò${caught ? ' và trúng đạn' : ', thoát'}` };
}

export function timeout(g, rng) { // PN6
  const u = g.seats[g.turn];
  if (g.bid) return apply(g, u, { kind: 'call' }, rng);
  return apply(g, u, { kind: 'bid', type: 0, r: Math.max(...g.hands[u].map(pokerRank)) }, rng);
}

export function end(g) {
  if (!done(g)) return null;
  const [w] = alive(g);
  return { winners: [w], losers: g.seats.filter((x) => x !== w), text: 'Người cuối cùng thoát' };
}

const R = (r) => ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' })[r] ?? String(r);
export function bidText(b) {
  switch (b.type) {
    case 0: return `mậu thầu có lá ${R(b.r)}`;
    case 2: return `hai đôi ${R(b.r)} và ${R(b.r2)}`;
    case 4: return `sảnh tới ${R(b.r)}`;
    case 5: return `thùng có lá cao ${R(b.r)}`;
    case 6: return `cù lũ ba ${R(b.r)} đôi ${R(b.r2)}`;
    case 8: return `thùng phá sảnh tới ${R(b.r)}`;
    default: return `${HAND_NAME[b.type]} ${R(b.r)}`;
  }
}

export function view(g, u) {
  return {
    turn: g.seats[g.turn], hand: u && !g.out.includes(u) ? g.hands[u] : null, bid: g.bid,
    counts: Object.fromEntries(g.seats.map((x) => [x, g.hands[x].length])), total: alive(g).length * 5,
    traps: trapView(g.traps), out: g.out, reveal: g.reveal,
  };
}
