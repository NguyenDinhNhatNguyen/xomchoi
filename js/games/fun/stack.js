// Xây tháp, TH1-TH5 in docs/fun-rules.md: drop the sliding block on the tower, what hangs over is cut off.
import { arcade, isInt } from './arcade.js';

export const FIELD = 1000, WIDE = 400, SNAP = 16, GROW = 32, SHOWN = 14;
export const speed = (floors) => Math.min(1100, 430 + 16 * floors); // TH3: units per second
const START = [(FIELD - WIDE) / 2, WIDE];

export function make(_seed, mode, run, limit) {
  const tower = run ? run.tower.map((b) => [...b]) : [[...START]];
  return { mode, limit, t: run?.t ?? 0, floors: run?.floors ?? 0, perfect: run?.perfect ?? 0, streak: run?.streak ?? 0, out: false, tower, wide: tower.at(-1)[1], since: 0, cut: null, miss: false, snap: false };
}
// left edge of the moving block; every other floor comes from the other side
export function at(w) {
  const span = FIELD - w.wide, p = (speed(w.floors) * w.since / 1000) % (2 * span), x = p < span ? p : 2 * span - p;
  return Math.round(w.floors % 2 ? span - x : x);
}
export function tick(w, ms) {
  if (w.out) return;
  w.t = Math.min(w.limit, w.t + ms); w.since += ms;
  if (w.t >= w.limit) w.out = true;
}
export function press(w) {
  if (w.out || w.since < 150) return false; // a double tap must not drop two blocks
  land(w, at(w));
  return true;
}
export function land(w, x) {
  const [tx, tw] = w.tower.at(-1), off = x - tx;
  w.cut = null; w.miss = w.snap = false; w.since = 0;
  if (Math.abs(off) < SNAP) { // TH2
    w.snap = true; w.perfect++; w.streak++;
    const wide = w.streak % 3 ? tw : Math.min(WIDE, tw + GROW);
    w.tower.push([Math.max(0, Math.min(FIELD - wide, Math.round(tx - (wide - tw) / 2))), wide]);
  } else {
    w.streak = 0;
    const a = Math.max(x, tx), b = Math.min(x + w.wide, tx + tw);
    if (b <= a) { // TH4, TH5
      w.miss = true; w.cut = [x, w.wide];
      if (w.mode === 'last') { w.out = true; return; }
      for (let k = 0; k < 3 && w.floors > 0; k++) { w.floors--; if (w.tower.length > 1) w.tower.pop(); }
      if (!w.floors) w.tower = [[...START]];
      w.wide = w.tower.at(-1)[1];
      return;
    }
    w.cut = off > 0 ? [b, x + w.wide - b] : [x, a - x];
    w.tower.push([a, b - a]);
  }
  w.floors++;
  w.wide = w.tower.at(-1)[1];
}
export const report = (w) => ({ kind: 'state', t: Math.round(w.t), floors: w.floors, perfect: w.perfect, streak: w.streak, tower: w.tower.slice(-SHOWN).map((b) => [...b]), out: w.out });

const goodTower = (t) => Array.isArray(t) && t.length >= 1 && t.length <= SHOWN && t.every((b) => Array.isArray(b) && b.length === 2 && isInt(b[0], 0, FIELD) && isInt(b[1], 1, WIDE));
export const game = arcade({
  id: 'stack', name: 'Xây tháp', SECONDS: [60, 90, 120], MODES: [['race', 'Đua cao: hết giờ ai cao nhất'], ['last', 'Trụ lại: thả trượt là dừng']],
  fresh: () => ({ t: 0, floors: 0, perfect: 0, streak: 0, tower: [[...START]], out: false }),
  pick: ({ t, floors, perfect, streak, tower, out }) => ({ t, floors, perfect, streak, tower, out }),
  ok(a, b) {
    const most = (b.t - a.t) / 150 + 2;
    return isInt(b.floors, 0, a.floors + most) && isInt(b.perfect, a.perfect, a.perfect + most) && isInt(b.streak, 0, b.perfect) && goodTower(b.tower);
  },
  rank: (r, g) => (g.mode === 'last' ? [r.floors, r.perfect] : [r.floors]),
  settled: (g, left) => g.mode === 'last' && left.length === 1 && g.outs.every((u) => g.runs[u].floors < g.runs[left[0]].floors),
  score: (r) => r.floors,
  told: (r, g) => (g.mode === 'last' && r.t < g.limit ? `thả trượt, dừng ở tầng ${r.floors}` : `hết giờ, tháp ${r.floors} tầng`),
  result: (r) => `Tháp ${r.floors} tầng, ${r.perfect} lần khớp`,
});

// how far off a bot drops, as the spread of a bell curve
export function botPlay(v, u, lv, rng = Math.random) {
  const run = v?.runs?.[u];
  if (!run || v.outs.includes(u)) return null;
  const w = make(v.seed, v.mode, run, v.limit), spread = { easy: 46, hard: 15 }[lv] ?? 28;
  tick(w, 1000);
  if (!w.out && rng() < 0.75) land(w, Math.max(0, Math.min(FIELD - w.wide, Math.round(w.tower.at(-1)[0] + (rng() + rng() + rng() + rng() - 2) * 1.73 * spread))));
  return report(w);
}
