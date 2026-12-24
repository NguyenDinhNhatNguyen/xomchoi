// Cờ caro, rules K1-K4 in docs/board-rules.md. Pure functions, a move key is "row,col".
import { stoneName } from './coords.js';
export const id = 'caro';
export const name = 'Cờ caro';
export const SIDES = ['X', 'O'];
// K5: where the marks sit. The rules are the same, only the board drawing changes.
export const MODES = [['standard', 'Đánh trong ô (15x15)'], ['cross', 'Đánh ở giao điểm (15x15)'], ['three', 'Bàn 3x3, 3 quân liền là thắng']];

export function create(opts = {}) {
  const three = opts.mode === 'three'; // K6
  const n = opts.size ?? (three ? 3 : 15);
  return { n, k: three ? 3 : 5, cross: opts.mode === 'cross', block: opts.block ?? true, cells: Array(n * n).fill(null), turn: 0, last: null, win: null, line: null };
}

export const toMove = (g) => (g.win || !g.cells.includes(null) ? [] : [g.turn]);

export function moves(g, side) {
  if (!toMove(g).includes(side)) return [];
  const out = [];
  g.cells.forEach((c, i) => { if (c == null) out.push({ key: `${Math.floor(i / g.n)},${i % g.n}`, to: i }); });
  return out;
}

const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];

// K2/K3: the longest run through cell i, and whether it wins.
function winLine(g, i) {
  const n = g.n, side = g.cells[i], r0 = Math.floor(i / n), c0 = i % n;
  const at = (r, c) => (r < 0 || c < 0 || r >= n || c >= n ? 'edge' : g.cells[r * n + c]);
  for (const [dr, dc] of DIRS) {
    const run = [i];
    let r = r0 + dr, c = c0 + dc;
    while (at(r, c) === side) { run.push(r * n + c); r += dr; c += dc; }
    const endA = at(r, c);
    r = r0 - dr; c = c0 - dc;
    while (at(r, c) === side) { run.push(r * n + c); r -= dr; c -= dc; }
    const endB = at(r, c);
    const blocked = (e) => e !== null && e !== 'edge';
    if (run.length >= (g.k ?? 5) && !((g.k ?? 5) === 5 && g.block && blocked(endA) && blocked(endB))) return run;
  }
  return null;
}

export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const s = { ...g, cells: [...g.cells] }, n = Math.sqrt(g.cells.length);
  s.cells[m.to] = side;
  s.last = { to: m.to };
  s.line = winLine(s, m.to);
  if (s.line) s.win = side;
  s.turn = 1 - side;
  return { g: s, cap: false, check: false, text: `${SIDES[side]} ${stoneName(m.to, n, n)}` };
}

export function end(g) {
  if (g.win != null) return { winner: g.win, reason: 'five' };
  if (!g.cells.includes(null)) return { winner: null, reason: 'full' };
  return null;
}

// Nothing is hidden in caro: everyone sees the same board.
export function view(g) {
  return {
    w: g.n, h: g.n, grid: g.cross ? 'go' : 'squares',
    cells: g.cells.map((c) => (c == null ? null : { t: SIDES[c], s: c })),
    last: g.last, mark: g.line,
  };
}
