// Đua bấm, DB1-DB4 in docs/fun-rules.md: one tap, one step. In the lights mode a tap on red sends you back.
import { arcade, isInt, seedRng } from './arcade.js';

export const LEN = { lights: 60, run: 100 }, GAP = 84, BACK = 5, DOWN = 700, EXTRA = 5000; // GAP: at most 12 steps a second
// DB3: [colour, from, to] in ms of each player's own clock
export function lights(seed) {
  const rng = seedRng(seed), out = [];
  for (let t = 0; t < 62000;) for (const [c, ms] of [['green', 1600 + rng() * 1900], ['yellow', 600], ['red', 1000 + rng() * 1100]]) { const to = t + Math.round(ms); out.push([c, t, to]); t = to; }
  return out;
}
export const lightAt = (w) => (w.mode === 'run' ? 'green' : w.lights.find(([, , to]) => w.t < to)?.[0] ?? 'green');

export function make(seed, mode, run, limit) {
  return { mode, limit, len: LEN[mode], lights: lights(seed), t: run?.t ?? 0, pos: run?.pos ?? 0, ms: run?.ms ?? 0, down: run?.down ?? 0, last: -GAP, out: false, slip: false };
}
export function tick(w, ms) {
  if (w.out) return;
  w.t = Math.min(w.limit, w.t + ms);
  if (w.t >= w.limit) w.out = true;
}
export function press(w) {
  w.slip = false;
  if (w.out || w.t < w.down || w.t - w.last < GAP) return false;
  w.last = w.t;
  if (lightAt(w) === 'red') { w.pos = Math.max(0, w.pos - BACK); w.down = Math.round(w.t + DOWN); w.slip = true; return true; }
  if (++w.pos >= w.len) { w.ms = Math.round(w.t); w.out = true; }
  return true;
}
export const report = (w) => ({ kind: 'state', t: Math.round(w.t), pos: w.pos, ms: w.ms, down: w.down, out: w.out });

const secs = (ms) => (ms / 1000).toFixed(2).replace('.', ',');
export const game = arcade({
  id: 'dash', name: 'Đua bấm', SECONDS: [60], MODES: [['lights', 'Đèn xanh đèn đỏ'], ['run', 'Chạy thẳng, bấm thật nhanh']],
  fresh: () => ({ t: 0, pos: 0, ms: 0, down: 0, out: false }),
  pick: ({ t, pos, ms, down, out }) => ({ t, pos, ms, down, out }),
  ok(a, b, g) {
    const len = LEN[g.mode];
    return isInt(b.pos, 0, Math.min(len, a.pos + (b.t - a.t) / GAP + 1)) && isInt(b.down, 0, b.t + DOWN) &&
      (b.pos === len ? isInt(b.ms, (len - 1) * GAP, b.t) && b.out : b.ms === 0 && (!b.out || b.t >= g.limit));
  },
  rank: (r) => [r.ms ? 1 : 0, r.ms ? -r.ms : r.pos],
  settled(g, left) { // DB4: a slower network may still bring in a faster run, so go by each player's own clock
    const best = Math.min(...g.seats.map((u) => g.runs[u].ms || Infinity));
    return left.every((u) => g.runs[u].t > best + EXTRA);
  },
  score: (r) => r.pos,
  told: (r) => (r.ms ? `về đích sau ${secs(r.ms)} giây` : `hết giờ, chạy được ${r.pos} bước`),
  result: (r) => (r.ms ? `Về đích sau ${secs(r.ms)} giây` : `Chạy xa nhất: ${r.pos} bước`),
});

export function botPlay(v, u, lv, rng = Math.random) {
  const run = v?.runs?.[u];
  if (!run || v.outs.includes(u)) return null;
  const w = make(v.seed, v.mode, run, v.limit), rate = { easy: 4.2, hard: 7 }[lv] ?? 5.5, slip = { easy: 0.3, hard: 0.05 }[lv] ?? 0.14;
  let next = rng() * 1000 / rate, was = lightAt(w);
  for (let k = 0; k < 50 && !w.out; k++) {
    tick(w, 20);
    const now = lightAt(w);
    if (now === 'red' ? was !== 'red' && rng() < slip : now === 'green' && (k + 1) * 20 >= next) { press(w); next = (k + 1) * 20 + 1000 / rate * (0.75 + rng() / 2); }
    was = now;
  }
  return report(w);
}
