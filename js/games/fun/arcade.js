// One-button games, TN1-TN4 in docs/fun-rules.md: every device plays its own run and reports it; the host checks the report and ranks.
import { fail } from './util.js';

export const seedRng = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const isInt = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;

// fresh(mode) -> first report, pick(act) -> only the known fields, ok(prev, next, g) -> can this follow, rank(run, g) -> array compared left to right,
// settled(g, alive) -> nobody left can change the result, told(run, g) -> log line when a run ends.
export function arcade({ id, name, MODES, SECONDS, fresh, pick, ok, rank, settled, told, score, result }) {
  const alive = (g) => g.seats.filter((u) => !g.outs.includes(u));
  const over = (g) => g.done || !alive(g).length || (g.seats.length > 1 && settled(g, alive(g)));
  const scores = (g) => Object.fromEntries(g.seats.map((u) => [u, score(g.runs[u])]));
  const beats = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] > b[i]; return false; };
  return {
    id, name, MIN: 1, MAX: 6, MODES, SECONDS,
    roundClock: true, clockKey: () => 'all', shared: true, AWAY: 20000,
    pace: { easy: 1000, medium: 1000, hard: 1000 }, // a bot reports one second of play at a time
    clockSec: (g) => g.limit / 1000 + 10, // the countdown, the network and slow phones; each device stops itself at g.limit
    create(seats, opts, rng) {
      const mode = MODES.some(([k]) => k === opts?.mode) ? opts.mode : MODES[0][0], sec = SECONDS.includes(opts?.sec) ? opts.sec : SECONDS[0];
      return { seats: [...seats], mode, seed: Math.floor(rng() * 1e9), limit: sec * 1000, outs: [], done: false, runs: Object.fromEntries(seats.map((u) => [u, fresh(mode)])) };
    },
    waitingOn: (g) => (over(g) ? [] : alive(g)),
    apply(g, u, act) {
      if (over(g) || g.outs.includes(u)) fail('Bạn đã đứng ngoài');
      if (act?.kind === 'gone') { g.outs.push(u); return { g, text: 'mất kết nối, đứng ngoài' }; }
      const prev = g.runs[u], next = act?.kind === 'state' ? pick(act) : null;
      if (!next || !isInt(next.t, prev.t, g.limit + 1000) || typeof next.out !== 'boolean' || !ok(prev, next, g)) fail('Báo cáo không hợp lệ');
      g.runs[u] = next;
      if (!next.out && next.t < g.limit) return { g, text: null };
      g.outs.push(u);
      return { g, text: told(next, g) };
    },
    timeout(g) { g.done = true; return { g, text: 'Hết giờ!', by: '' }; },
    end(g) {
      if (!over(g)) return null;
      const r = Object.fromEntries(g.seats.map((u) => [u, rank(g.runs[u], g)]));
      const winners = g.seats.filter((u) => !g.seats.some((x) => beats(r[x], r[u])));
      return { winners, losers: g.seats.filter((u) => !winners.includes(u)), text: result(g.runs[winners[0]], g) };
    },
    view: (g, u) => (u ? {} : { mode: g.mode, seed: g.seed, limit: g.limit, runs: g.runs, outs: g.outs, scores: scores(g) }),
  };
}
