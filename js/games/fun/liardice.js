// Xúc xắc nói dối, XN1-XN5 in docs/fun-rules.md. Each player's dice are private.
import { fail } from './util.js';
import { newTraps, spring, trapView } from './trap.js';

export const id = 'liardice', name = 'Xúc xắc nói dối', MIN = 2, MAX = 6;
export const MODES = [['dice', 'Thua thì mất 1 xúc xắc'], ['trap', 'Thua thì bóp cò khẩu súng']];
const roll = (n, rng) => Array.from({ length: n }, () => 1 + Math.floor(rng() * 6));
const alive = (g) => g.seats.filter((u) => g.dice[u].length);
const total = (g) => alive(g).reduce((n, u) => n + g.dice[u].length, 0);

function newRound(g, starter, rng) {
  for (const u of alive(g)) g.dice[u] = roll(g.dice[u].length, rng).sort();
  g.turn = g.seats.indexOf(starter);
  g.bid = null;
}
export function create(seats, opts, rng) {
  const g = { seats: [...seats], dice: Object.fromEntries(seats.map((u) => [u, Array(5).fill(1)])), turn: 0, bid: null, reveal: null };
  if (opts?.mode === 'trap') g.traps = newTraps(seats, rng); // XN6
  newRound(g, seats[0], rng);
  return g;
}
const done = (g) => alive(g).length <= 1;
const nextAlive = (g, i) => { for (let k = 1; k <= g.seats.length; k++) { const j = (i + k) % g.seats.length; if (g.dice[g.seats[j]].length) return j; } return i; };
export const waitingOn = (g) => (done(g) ? [] : [g.seats[g.turn]]);
// XN2: a bid beats another with more dice, or the same number of a higher face.
export const beats = (b, prev) => !prev || b.count > prev.count || (b.count === prev.count && b.face > prev.face);

export function apply(g, u, act, rng) {
  if (done(g) || u !== g.seats[g.turn]) fail('Chưa tới lượt bạn');
  if (act?.kind === 'bid') {
    const b = { count: Number(act.count), face: Number(act.face) };
    if (!Number.isInteger(b.count) || !Number.isInteger(b.face) || b.face < 1 || b.face > 6 || b.count < 1 || b.count > total(g)) fail('Cược không hợp lệ');
    if (!beats(b, g.bid)) fail('Phải cược cao hơn người trước');
    g.bid = { ...b, u };
    g.turn = nextAlive(g, g.turn);
    return { g, text: `cược có ít nhất ${b.count} con mặt ${b.face}` };
  }
  if (act?.kind !== 'call' || !g.bid) fail('Chưa có ai cược');
  const all = Object.fromEntries(alive(g).map((x) => [x, g.dice[x]]));
  const have = Object.values(all).flat().filter((d) => d === g.bid.face).length; // XN3
  const loser = have >= g.bid.count ? u : g.bid.u;
  g.reveal = { dice: all, bid: g.bid, have, caller: u, loser };
  if (g.traps) { // XN6: the loser opens a trap slot instead of losing a die
    g.reveal.caught = spring(g.traps, loser);
    g.reveal.left = g.traps[loser].left;
    if (g.reveal.caught) g.dice[loser] = [];
  } else g.dice[loser] = g.dice[loser].slice(1); // XN4
  const starter = g.dice[loser].length ? loser : g.seats[nextAlive(g, g.seats.indexOf(loser))];
  if (!done(g)) newRound(g, starter, rng);
  return { g, text: `bắt nói dối: có ${have} con mặt ${g.reveal.bid.face}, ${loser === u ? 'bắt sai' : 'bắt đúng'}${g.traps ? (g.reveal.caught ? ', trúng đạn' : ', bóp cò và thoát') : ''}` };
}

export function timeout(g, rng) {
  const u = g.seats[g.turn];
  if (g.bid && g.bid.count >= total(g)) return apply(g, u, { kind: 'call' }, rng);
  const b = g.bid ? { count: g.bid.count + 1, face: g.bid.face } : { count: 1, face: 2 };
  return apply(g, u, { kind: 'bid', ...b }, rng);
}

export function end(g) {
  if (!done(g)) return null;
  const [w] = alive(g);
  return { winners: [w], losers: g.seats.filter((u) => u !== w), text: 'Người cuối cùng còn xúc xắc' };
}

export function view(g, u) {
  return { counts: Object.fromEntries(g.seats.map((x) => [x, g.dice[x].length])), total: total(g), bid: g.bid, turn: g.seats[g.turn], reveal: g.reveal, dice: u ? g.dice[u] : null, traps: g.traps ? trapView(g.traps) : null };
}
