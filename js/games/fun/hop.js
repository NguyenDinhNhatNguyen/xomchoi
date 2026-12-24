// Nhảy né, NN1-NN5 in docs/fun-rules.md: the animal runs by itself, one button jumps. Distance depends only on time, so everyone meets the same course.
import { arcade, isInt, seedRng } from './arcade.js';

const V0 = 300, RAMP = 6, VMAX = 600, FULL = (VMAX - V0) / RAMP; // units per second, reached after FULL seconds
const JUMP = 760, UP = 1700, FALL = 2600, STEP = 1 / 60;
export const BODY = [4, 40], SAFE = 1500; // hit box from the animal's back, ms without a second stumble
export const KIND = { fence: { w: 26, h: 56 }, puddle: { w: 125, h: 6 }, straw: { w: 66, h: 78 } };
const vAt = (s) => Math.min(VMAX, V0 + RAMP * s);
export const distAt = (t) => { const s = t / 1000; return s <= FULL ? V0 * s + RAMP * s * s / 2 : V0 * FULL + RAMP * FULL * FULL / 2 + VMAX * (s - FULL); };
const timeAt = (d) => { const f = distAt(FULL * 1000); return d >= f ? FULL + (d - f) / VMAX : (-V0 + Math.sqrt(V0 * V0 + 2 * RAMP * d)) / RAMP; };

// NN2: the free ground between two obstacles is at least 1.05 seconds of running, a full jump lasts about 0.8
export function course(seed) {
  const rng = seedRng(seed), out = [], end = distAt(190000);
  for (let x = 900; x < end;) {
    const k = out.length < 3 ? 'fence' : ['fence', 'puddle', 'straw'][Math.floor(rng() * 3)], o = { k, x: Math.round(x), ...KIND[k] };
    out.push(o);
    x = o.x + o.w + vAt(timeAt(o.x)) * (1.05 + rng() * 1.1);
  }
  return out;
}
export function make(seed, mode, run, limit) {
  const t = run?.t ?? 0;
  return { mode, limit, t, dist: distAt(t), lives: run?.lives ?? (mode === 'three' ? 3 : 1), out: false, y: 0, vy: 0, held: false, want: 0, safe: run ? t + SAFE : 0, course: course(seed), i: 0, hit: false, left: 0, jumps: 0 };
}
export function press(w) { w.held = true; w.want = 0.12; return !w.out; } // a tap just before landing still counts
export function release(w) { w.held = false; }
export function tick(w, ms) {
  w.left += ms / 1000;
  while (w.left >= STEP - 1e-9 && !w.out) { w.left -= STEP; step(w); }
}
function step(w) {
  w.t = Math.min(w.limit, w.t + STEP * 1000);
  w.dist = distAt(w.t);
  if (w.want > 0 && w.y === 0) { w.vy = JUMP; w.want = 0; w.jumps++; }
  w.want = Math.max(0, w.want - STEP);
  if (w.y > 0 || w.vy > 0) {
    w.vy -= (w.vy > 0 && w.held ? UP : FALL) * STEP;
    w.y = Math.max(0, w.y + w.vy * STEP);
    if (!w.y) w.vy = 0;
  }
  while (w.course[w.i] && w.course[w.i].x + w.course[w.i].w < w.dist + BODY[0]) w.i++;
  const o = w.course[w.i];
  if (o && w.t >= w.safe && o.x < w.dist + BODY[1] && w.y < o.h) {
    w.lives--; w.hit = true; w.safe = w.t + SAFE;
    if (!w.lives) w.out = true;
  }
  if (w.t >= w.limit) w.out = true;
}
// Plays the course perfectly: the test uses it to prove that every course can be run.
export function pilot(w) {
  const o = w.course.slice(w.i).find((c) => c.x + c.w / 2 > w.dist + 22);
  if (w.y === 0 && o && o.x + o.w / 2 - w.dist - 22 <= vAt(w.t / 1000) * 0.415) press(w);
}
export const report = (w) => ({ kind: 'state', t: Math.round(w.t), dist: Math.round(distAt(Math.round(w.t))), lives: w.lives, out: w.out });

const metres = (d) => Math.round(d / 50);
export const game = arcade({
  id: 'hop', name: 'Nhảy né', SECONDS: [180, 60, 120], MODES: [['one', 'Một mạng: vấp là dừng'], ['three', 'Ba mạng']],
  fresh: (mode) => ({ t: 0, dist: 0, lives: mode === 'three' ? 3 : 1, out: false }),
  pick: ({ t, dist, lives, out }) => ({ t, dist, lives, out }),
  ok: (a, b, g) => isInt(b.lives, 0, a.lives) && Number.isInteger(b.dist) && Math.abs(b.dist - distAt(b.t)) <= 2 && b.out === (b.lives === 0 || b.t >= g.limit),
  rank: (r) => [r.dist],
  settled: (g, left) => left.length === 1 && g.outs.every((u) => g.runs[u].dist < g.runs[left[0]].dist),
  score: (r) => metres(r.dist),
  told: (r) => (r.lives ? `chạy hết giờ, ${metres(r.dist)} mét` : `vấp, dừng ở ${metres(r.dist)} mét`),
  result: (r) => `Chạy được ${metres(r.dist)} mét`,
});

// A bot trips over each obstacle by chance; its jumps are not simulated.
export function botPlay(v, u, lv, rng = Math.random) {
  const run = v?.runs?.[u];
  if (!run || v.outs.includes(u)) return null;
  const odds = { easy: 0.07, hard: 0.015 }[lv] ?? 0.035, r = { ...run, kind: 'state', t: Math.min(v.limit, run.t + 1000) };
  for (const o of course(v.seed)) {
    const s = Math.round(timeAt(o.x - BODY[1]) * 1000);
    if (s <= run.t || s > r.t || rng() >= odds) continue;
    if (!--r.lives) { r.t = s; break; }
  }
  return { ...r, dist: Math.round(distAt(r.t)), out: !r.lives || r.t >= v.limit };
}
