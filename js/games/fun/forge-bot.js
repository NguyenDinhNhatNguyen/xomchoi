// Bots of Vẽ bài nói dối. They paint with the same strokes a person has, and judge only from the picture on the table.
import { pack } from './relay.js';
import { W, H, glyph, fromText, oddness } from './forge-art.js';

const HAND_SHAKE = { easy: 17, medium: 13, hard: 9 }, SHARP = { easy: 0.55, medium: 0.8, hard: 0.95 };
const pts = (line) => line.map(([x, y]) => [Math.round(Math.min(1000, Math.max(0, (x / W) * 1000))), Math.round(Math.min(1000, Math.max(0, (y / H) * 1000)))]);
const near = (p, lines, d) => lines.some((l) => l.some((q, i) => { const a = l[Math.max(0, i - 1)], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (q[0] - a[0]) + (p[1] - a[1]) * (q[1] - a[1])) / ((q[0] - a[0]) ** 2 + (q[1] - a[1]) ** 2 || 1))); return Math.hypot(p[0] - a[0] - t * (q[0] - a[0]), p[1] - a[1] - t * (q[1] - a[1])) < d; }));
const dense = (l) => l.flatMap((p, i) => { if (!i) return [p]; const a = l[i - 1], n = Math.ceil(Math.hypot(p[0] - a[0], p[1] - a[1]) / 5); return Array.from({ length: n }, (_, k) => [a[0] + ((p[0] - a[0]) * (k + 1)) / n, a[1] + ((p[1] - a[1]) * (k + 1)) / n]); });
// The parts of `line` that are not already covered by `others`.
function parts(line, others, d) { const out = []; let cur = null; for (const p of dense(line)) { if (near(p, others, d)) cur = null; else { if (!cur) out.push((cur = [])); cur.push(p); } } return out.filter((l) => l.length > 1); }

export function forged(card, target, level, rng) {
  const have = glyph(card.v, card.s), want = glyph(target, Math.floor(rng() * 1e6), HAND_SHAKE[level] ?? 9);
  const extra = (x, y) => x.reduce((n, l) => n + parts(l, y, 7).reduce((k, p) => k + p.length, 0), 0), work = extra(have, want) + extra(want, have);
  const list = [...have.map((l) => ({ c: 1, w: 0, pts: pts(dense(l)) })), ...want.map((l) => ({ c: 0, w: 0, pts: pts(dense(l)) }))]; // white out the old number, ink the new one
  return { list, work };
}

export function forgeBot(v, me, level, rng) {
  if (v.phase === 'paint') {
    const real = v.hand.findIndex((c) => c.v === v.target);
    if (real >= 0) { // now and then touch up a true card, to draw a false call
      const l = rng() < 0.35 ? glyph(v.target, v.hand[real].s)[0].slice(0, 5) : null;
      return { kind: 'put', round: v.round, i: real, ink: l ? pack([{ c: 0, w: 1, pts: pts(l.map(([x, y]) => [x + 5, y])) }]) : '' };
    }
    const best = v.hand.map((c, i) => ({ i, ...forged(c, v.target, level, rng) })).sort((a, b) => a.work - b.work)[0];
    return { kind: 'put', round: v.round, i: best.i, ink: pack(best.list) };
  }
  if (v.phase !== 'judge') return null;
  const odd = oddness(fromText(v.card.bits), v.target), held = v.hand.filter((c) => c.v === v.target).length;
  const fake = odd > 0.07 - held * 0.01;
  return { kind: 'vote', round: v.round, k: v.k, doubt: rng() < (SHARP[level] ?? 0.8) ? fake : rng() < 0.4 };
}
