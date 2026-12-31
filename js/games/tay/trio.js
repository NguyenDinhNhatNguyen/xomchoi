// Bộ ba, BB1-BB8 in docs/fun-rules.md (Trio / Nana). 36 cards: 1-12 three times.
import { shuffle, pick, fail } from '../fun/util.js';
import { mk } from './lib.js';

export const id = 'trio', name = 'Bộ ba', MIN = 3, MAX = 6;
export const MODES = [['simple', 'Dễ: 3 bộ bất kỳ'], ['spicy', 'Khó: 2 bộ có số liên quan tới 7']];
export const RULES = [['teams', 'Chơi theo đội (4 hoặc 6 người)', false]]; // BB8
const HAND = { 3: 9, 4: 7, 5: 6, 6: 5 };
export const linked = (a, b) => a + b === 7 || Math.abs(a - b) === 7; // BB7
export const cardOf = (n, k) => mk(n, [3, 2, 1][k % 3]); // drawn as a normal card

const cur = (g) => g.seats[g.turn];
const teamOf = (g, u) => (g.teams ? g.seats.indexOf(u) % g.teams : g.seats.indexOf(u));
const mates = (g, u) => g.seats.filter((x) => teamOf(g, x) === teamOf(g, u));
const sets = (g, u) => mates(g, u).flatMap((x) => g.sets[x]);
// What is left of a hand this turn: the cards already turned up are out of it
const left = (g, u) => { const h = [...g.hands[u]]; for (const o of g.open) if (o.from === u) h.splice(h.indexOf(o.n), 1); return h; };

export function create(seats, opts, rng) {
  const n = seats.length, teams = opts?.rules?.teams && n % 2 === 0 ? n / 2 : 0;
  const d = shuffle(Array.from({ length: 36 }, (_, i) => (i % 12) + 1), rng), k = teams ? 36 / n : HAND[n];
  const g = { mode: opts?.mode === 'spicy' ? 'spicy' : 'simple', teams, seats: [...seats], hands: {}, sets: Object.fromEntries(seats.map((u) => [u, []])), open: [], last: null, seen: {}, peek: {}, turn: 0, swap: teams ? {} : null, swappers: [...seats], won: null };
  for (const u of seats) g.hands[u] = d.splice(0, k).sort((a, b) => a - b);
  g.mid = d;
  return possible(g) || teams ? g : create(seats, opts, rng); // BB9: never start on a dead table
}
// BB9: is there still a number whose three copies can all be turned up? In a hand only the two ends can be reached.
export const possible = (g) => Array.from({ length: 12 }, (_, i) => i + 1).some((n) => g.mid.filter((x) => x === n).length + g.seats.reduce((k, u) => { const h = g.hands[u]; return k + (h[0] === n || h.at(-1) === n ? h.filter((x) => x === n).length : 0); }, 0) === 3);
function dead(g) { // nobody can go on: most sets wins
  if (g.won || g.swap || possible(g)) return;
  const best = Math.max(...g.seats.map((u) => sets(g, u).length));
  g.won = g.seats.filter((u) => sets(g, u).length === best); g.stuck = true;
}
export const waitingOn = (g) => (g.won ? [] : g.swap ? g.swappers.filter((u) => !(u in g.swap)) : [cur(g)]);

export function choices(g) {
  const out = g.mid.flatMap((n, i) => (n && !g.open.some((o) => o.from === 'mid' && o.i === i) ? [{ kind: 'mid', i }] : []));
  for (const u of g.seats) if (left(g, u).length) out.push({ kind: 'low', u }, { kind: 'high', u });
  return out;
}
function won(g, u) {
  const s = sets(g, u);
  return s.includes(7) || (g.mode === 'simple' ? s.length >= 3 : s.some((a) => s.some((b) => linked(a, b))));
}
export function apply(g, u, act) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  if (g.swap) { // BB8: both partners pick a card, or either one declines
    const i = act?.kind === 'keep' ? null : act?.i;
    if (i !== null && !(act?.kind === 'swap' && Number.isInteger(i) && i >= 0 && i < g.hands[u].length)) fail('Chọn một lá để đổi');
    g.swap[u] = i;
    if (waitingOn(g).length) return { g, text: 'đã chọn xong' };
    for (const a of g.swappers) {
      const b = mates(g, a).find((x) => x !== a);
      if (g.seats.indexOf(a) > g.seats.indexOf(b) || g.swap[a] === null || g.swap[b] === null) continue;
      [g.hands[a][g.swap[a]], g.hands[b][g.swap[b]]] = [g.hands[b][g.swap[b]], g.hands[a][g.swap[a]]];
      for (const x of [a, b]) g.hands[x].sort((m, n) => m - n);
    }
    for (const a of g.swappers) delete g.peek[a];
    g.swap = null; dead(g);
    return { g, text: 'đã chọn xong. Bắt đầu lật' };
  }
  const o = act?.kind === 'mid' ? { from: 'mid', i: act.i } : { from: act?.u, side: act?.kind };
  if (!choices(g).some((c) => c.kind === act?.kind && c.i === act.i && c.u === act.u)) fail('Không lật được lá đó');
  if (o.from === 'mid') { o.n = g.mid[o.i]; g.seen[o.i] = o.n; } else { const h = left(g, o.from); o.n = o.side === 'low' ? h[0] : h.at(-1); if (!g.open.some((x) => x.from === o.from && x.side === o.side)) (g.peek[o.from] ??= {})[o.side] = o.n; }
  g.open.push(o);
  const where = o.from === 'mid' ? 'giữa bàn' : 'trên tay';
  if (o.n !== g.open[0].n) { // BB4
    g.last = { by: u, open: g.open, ok: false }; g.open = [];
    g.turn = (g.turn + 1) % g.seats.length;
    return { g, text: `lật số ${o.n} ${where}, không khớp` };
  }
  if (g.open.length < 3) return { g, text: `lật số ${o.n} ${where}` };
  for (const x of g.open) if (x.from === 'mid') { g.mid[x.i] = 0; delete g.seen[x.i]; } else { g.hands[x.from].splice(g.hands[x.from].indexOf(x.n), 1); delete g.peek[x.from]; }
  g.sets[u].push(o.n);
  g.last = { by: u, open: g.open, ok: true }; g.open = [];
  if (won(g, u)) g.won = mates(g, u).filter((x) => g.teams || x === u);
  else if (g.teams) { g.swappers = g.seats.filter((x) => teamOf(g, x) !== teamOf(g, u) && mates(g, x).every((y) => g.hands[y].length)); g.swap = g.swappers.length ? {} : null; }
  dead(g);
  g.turn = (g.turn + 1) % g.seats.length;
  return { g, text: `gom đủ bộ ba số ${o.n}` };
}
export function timeout(g, rng) {
  if (g.swap) { let r; for (const u of waitingOn(g)) r = apply(g, u, { kind: 'keep' }); return r; }
  return apply(g, cur(g), pick(choices(g), rng));
}
export function end(g) {
  if (!g.won) return null;
  const s = sets(g, g.won[0]);
  if (g.stuck) return { winners: g.won, losers: g.seats.filter((u) => !g.won.includes(u)), text: `Không còn bộ nào lật được, ai nhiều bộ nhất thắng (${s.length} bộ)` };
  return { winners: g.won, losers: g.seats.filter((u) => !g.won.includes(u)), text: s.includes(7) ? 'Gom được bộ ba số 7' : g.mode === 'simple' ? 'Gom đủ 3 bộ' : `Gom được hai bộ liên quan: ${s.find((a) => s.some((b) => linked(a, b)))} và ${s.findLast((a) => s.some((b) => linked(a, b)))}` };
}
export const view = (g, u) => ({
  mode: g.mode, teams: g.teams, seats: g.seats, turn: cur(g), hand: g.hands[u] ? left(g, u) : null, counts: Object.fromEntries(g.seats.map((x) => [x, left(g, x).length])),
  mid: g.mid.map((n) => (n ? 1 : 0)), open: g.open, last: g.last, sets: g.sets, seen: g.seen, peek: g.peek, swap: !!g.swap, swapping: g.swap ? g.swappers : [], swapped: g.swap ? Object.keys(g.swap) : [], over: !!g.won,
});
