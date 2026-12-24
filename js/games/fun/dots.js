// Nối ô vuông, NO1-NO4 in docs/fun-rules.md. Lines are "h,r,c" (dot r,c to r,c+1) or "v,r,c" (dot r,c to r+1,c).
import { fail, pick, topOf } from './util.js';

export const id = 'dots', name = 'Nối ô vuông', MIN = 2, MAX = 4;
export const MODES = [['4', 'Bàn 4x4 ô'], ['5', 'Bàn 5x5 ô'], ['3', 'Bàn 3x3 ô']];

export function allLines(n) {
  const out = [];
  for (let r = 0; r <= n; r++) for (let c = 0; c < n; c++) out.push(`h,${r},${c}`);
  for (let r = 0; r < n; r++) for (let c = 0; c <= n; c++) out.push(`v,${r},${c}`);
  return out;
}
export const sidesOf = (r, c) => [`h,${r},${c}`, `h,${r + 1},${c}`, `v,${r},${c}`, `v,${r},${c + 1}`];
// Boxes touching a line.
export function boxesOf(n, key) {
  const [t, r, c] = key.split(','), R = Number(r), C = Number(c);
  const b = t === 'h' ? [[R - 1, C], [R, C]] : [[R, C - 1], [R, C]];
  return b.filter(([y, x]) => y >= 0 && x >= 0 && y < n && x < n);
}

export function create(seats, opts) {
  const n = ['3', '4', '5'].includes(String(opts.mode)) ? Number(opts.mode) : 4;
  return { seats: [...seats], n, lines: {}, boxes: {}, turn: 0, scores: Object.fromEntries(seats.map((u) => [u, 0])) };
}
const done = (g) => Object.keys(g.lines).length === allLines(g.n).length;
export const waitingOn = (g) => (done(g) ? [] : [g.seats[g.turn]]);

export function apply(g, u, act) {
  if (done(g) || u !== g.seats[g.turn]) fail('Chưa tới lượt bạn');
  const key = String(act?.line ?? '');
  if (act?.kind !== 'line' || !allLines(g.n).includes(key) || g.lines[key] != null) fail('Chọn một đường chưa nối');
  g.lines[key] = g.turn;
  let closed = 0;
  for (const [r, c] of boxesOf(g.n, key)) {
    if (sidesOf(r, c).every((k) => g.lines[k] != null)) { g.boxes[`${r},${c}`] = u; g.scores[u]++; closed++; }
  }
  if (!closed) g.turn = (g.turn + 1) % g.seats.length; // NO2: closing a box keeps the turn
  return { g, text: closed ? `khép ${closed} ô` : null };
}

export function timeout(g, rng) {
  return apply(g, g.seats[g.turn], { kind: 'line', line: pick(allLines(g.n).filter((k) => g.lines[k] == null), rng) });
}

export function end(g) {
  if (!done(g)) return null;
  const winners = topOf(g.scores);
  return { winners, losers: g.seats.filter((u) => !winners.includes(u)), text: `${g.scores[winners[0]]} ô` };
}

export const view = (g) => ({ n: g.n, lines: g.lines, boxes: g.boxes, turn: g.seats[g.turn], scores: g.scores, order: g.seats });
