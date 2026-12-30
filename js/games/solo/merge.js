// Ghép số 2048, SO16-SO17 in docs/solo-rules.md.
import { fail } from './cards.js';

export const id = 'merge', name = 'Ghép số 2048', undo = true, best = 'score';
export const MODES = [['4', 'Bàn 4x4'], ['5', 'Bàn 5x5, dễ hơn']];

function spawn(s, rng) {
  const free = s.cells.flatMap((c, i) => (c ? [] : [i]));
  if (free.length) { s.last = free[Math.floor(rng() * free.length)]; s.cells[s.last] = rng() < 0.9 ? 2 : 4; }
}
export function create(mode, rng) {
  const n = mode === '5' ? 5 : 4, s = { n, cells: Array(n * n).fill(0), points: 0, last: null };
  spawn(s, rng); spawn(s, rng);
  return s;
}
// Each line is read from the side the tiles slide to.
const lines = (n, dir) => Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => {
  const k = dir === 'left' || dir === 'up' ? b : n - 1 - b;
  return dir === 'left' || dir === 'right' ? a * n + k : k * n + a;
}));
function slide(s, dir) {
  const cells = [...s.cells];
  let points = 0;
  for (const line of lines(s.n, dir)) {
    const v = line.map((i) => s.cells[i]).filter(Boolean), out = [];
    while (v.length) { const a = v.shift(); if (v[0] === a) { v.shift(); out.push(a * 2); points += a * 2; } else out.push(a); } // SO16: a tile merges once per move
    line.forEach((i, k) => { cells[i] = out[k] ?? 0; });
  }
  return { cells, points, moved: cells.some((c, i) => c !== s.cells[i]) };
}
const DIRS = ['left', 'right', 'up', 'down'];
export function act(state, a, rng) {
  if (!DIRS.includes(a.dir)) fail('Vuốt theo một hướng');
  const r = slide(state, a.dir);
  if (!r.moved) fail('Hướng này không trượt được');
  const s = { ...state, cells: r.cells, points: state.points + r.points };
  spawn(s, rng);
  return s;
}
export const top = (s) => Math.max(...s.cells);
export const score = (s) => s.points;
export const status = (s) => (DIRS.some((d) => slide(s, d).moved) ? null : 'over');
