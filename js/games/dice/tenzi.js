// Gom mười viên, XX44-XX47 in docs/dice-rules.md: everyone rolls at once, each device rolls its own dice and reports.
import { arcade, isInt, seedRng } from '../fun/arcade.js';

export const GAP = 300, N = 10; // GAP: ms between two rolls
export const teamOf = (seats, u) => seats.indexOf(u) % 2; // XX46
export const teamNum = (seed, team) => 1 + Math.floor(seedRng(seed + team * 77)() * 6);
const count = (d, n) => d.filter((x) => x === n).length;
// the dice worth holding: one number, two numbers of five, or the team's number
export function held(d, mode, nums) {
  const left = { [nums[0]]: mode === 'split' ? 5 : N, ...(mode === 'split' && nums[1] ? { [nums[1]]: 5 } : {}) };
  return d.map((x) => (left[x] > 0 ? (left[x]--, true) : false));
}
export const complete = (d, mode, num) => (mode === 'split' ? new Set(d).size === 2 && count(d, d[0]) === 5 : new Set(d).size === 1 && d[0] > 0 && (mode !== 'team' || d[0] === num));
const reach = (d, mode, num) => { const c = [1, 2, 3, 4, 5, 6].map((n) => count(d, n)); if (mode === 'team') return c[num - 1]; const s = [...c].sort((a, b) => b - a); return mode === 'split' ? Math.min(5, s[0]) + Math.min(5, s[1]) : s[0]; };

export function make(seed, mode, run, limit, num, rng = Math.random) {
  const w = { mode, limit, num, t: run?.t ?? 0, ms: run?.ms ?? 0, rolls: run?.rolls ?? 0, dice: run?.dice ? [...run.dice].map(Number) : Array(N).fill(0), nums: [], last: -GAP, out: false, rng };
  if (mode === 'team') w.nums = [num];
  return w;
}
export function tick(w, ms) { if (w.out) return; w.t = Math.min(w.limit, w.t + ms); if (w.t >= w.limit) w.out = true; }
export function press(w) { // roll everything that is not held
  if (w.out || w.t - w.last < GAP) return false;
  const keep = w.rolls ? held(w.dice, w.mode, w.nums) : Array(N).fill(false);
  w.last = w.t; w.rolls++;
  w.dice = w.dice.map((x, i) => (keep[i] ? x : 1 + Math.floor(w.rng() * 6)));
  w.fresh = keep.map((k) => !k);
  if (complete(w.dice, w.mode, w.num)) { w.ms = Math.max(1, Math.round(w.t)); w.out = true; }
  return true;
}
export function choose(w, n) { // hold or let go of a number
  if (w.out || !w.rolls || w.mode === 'team' || !n) return;
  if (w.nums.includes(n)) w.nums = w.nums.filter((x) => x !== n);
  else w.nums = w.mode === 'split' ? [...w.nums, n].slice(-2) : [n];
}
export const report = (w) => ({ kind: 'state', t: Math.round(w.t), ms: w.ms, rolls: w.rolls, dice: w.dice.join(''), out: w.out });

const secs = (ms) => (ms / 1000).toFixed(1).replace('.', ',');
const who = (g, r) => g.seats.find((u) => g.runs[u] === r);
const numOf = (g, u) => (g.mode === 'team' ? teamNum(g.seed, teamOf(g.seats, u)) : 0);
const mates = (g, u) => g.seats.filter((x) => teamOf(g.seats, x) === teamOf(g.seats, u));
const doneAt = (g, u) => (g.mode === 'team' ? Math.max(...mates(g, u).map((x) => g.runs[x].ms || Infinity)) : g.runs[u].ms || Infinity);
export const game = arcade({
  id: 'tenzi', name: 'Gom mười viên', SECONDS: [120], MODES: [['ten', 'Mười viên giống nhau'], ['split', 'Năm viên một số, năm viên số khác'], ['team', 'Chia hai đội, cả đội gom một số']],
  fresh: () => ({ t: 0, ms: 0, rolls: 0, dice: '0'.repeat(N), out: false }),
  pick: ({ t, ms, rolls, dice, out }) => ({ t, ms, rolls, dice, out }),
  ok(a, b, g) {
    if (typeof b.dice !== 'string' || !/^[0-6]{10}$/.test(b.dice) || !isInt(b.rolls, a.rolls, a.rolls + (b.t - a.t) / GAP + 2)) return false;
    const u = who(g, a), full = complete([...b.dice].map(Number), g.mode, numOf(g, u));
    return b.ms ? full && b.out && isInt(b.ms, 1, b.t) : !full && (!b.out || b.t >= g.limit);
  },
  rank(r, g) { const u = who(g, r), t = doneAt(g, u); return [t < Infinity ? 1 : 0, t < Infinity ? -t : g.mode === 'team' ? mates(g, u).reduce((n, x) => n + reach([...g.runs[x].dice].map(Number), 'team', numOf(g, x)), 0) : reach([...r.dice].map(Number), g.mode)]; },
  settled(g, left) { const best = Math.min(...g.seats.map((u) => doneAt(g, u))); return best < Infinity && left.every((u) => g.runs[u].t >= best); },
  score: (r) => r.rolls,
  told: (r) => (r.ms ? `gom đủ sau ${secs(r.ms)} giây` : 'hết giờ'),
  result: (r, g) => { const t = doneAt(g, who(g, r)); return t < Infinity ? `Gom đủ sau ${secs(t)} giây` : 'Hết giờ, ai gom được nhiều nhất thắng'; },
});
const inner = game.view;
game.view = (g, u) => { const v = inner(g, u); if (!u) { v.have = Object.fromEntries(g.seats.map((x) => [x, reach([...g.runs[x].dice].map(Number), g.mode, numOf(g, x))])); v.nums = g.mode === 'team' ? Object.fromEntries(g.seats.map((x) => [x, numOf(g, x)])) : null; } return v; };

export function botPlay(v, u, lv, rng = Math.random) {
  const run = v?.runs?.[u];
  if (!run || v.outs.includes(u)) return null;
  const w = make(v.seed, v.mode, run, v.limit, v.nums?.[u], rng), rate = { easy: 0.7, hard: 1.5 }[lv] ?? 1.05;
  const plan = () => { if (w.mode === 'team') return; const by = [1, 2, 3, 4, 5, 6].sort((a, b) => count(w.dice, b) - count(w.dice, a)); w.nums = by.slice(0, w.mode === 'split' ? 2 : 1); };
  if (w.rolls) plan();
  for (let k = 0; k < 4 && !w.out; k++) { tick(w, 250); if (rng() < rate / 4) { press(w); plan(); } }
  return report(w);
}
