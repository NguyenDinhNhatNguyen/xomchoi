// Cờ gánh, rules G1-G7 in docs/board-rules.md. A 5x5 grid of points, i = row * 5 + col.
// Lines run across and down everywhere, and diagonally through points where row + col is even.
import { cellName } from './coords.js';
export const id = 'ganh';
export const name = 'Cờ gánh';
export const SIDES = ['Đỏ', 'Xanh'];
const N = 5, DRAW_PLIES = 100, MAX_PLIES = 400; // G6, G7 (mình tự quyết)
const at = (r, c) => (r < 0 || c < 0 || r >= N || c >= N ? -1 : r * N + c);
const rc = (i) => [Math.floor(i / N), i % N];
const tag = (i) => rc(i).join(',');
const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];
// Directions usable from point i (diagonals only from even points).
const dirsAt = (i) => { const [r, c] = rc(i); return (r + c) % 2 === 0 ? DIRS : DIRS.slice(0, 2); };
export const neighbours = (i) => {
  const [r, c] = rc(i);
  return dirsAt(i).flatMap(([dr, dc]) => [at(r + dr, c + dc), at(r - dr, c - dc)]).filter((x) => x >= 0);
};

export function create() {
  const cells = Array(N * N).fill(null);
  for (let c = 0; c < N; c++) { cells[at(0, c)] = 1; cells[at(4, c)] = 0; } // G1
  cells[at(1, 0)] = cells[at(1, 4)] = cells[at(2, 4)] = 1;
  cells[at(3, 0)] = cells[at(3, 4)] = cells[at(2, 0)] = 0;
  return { cells, turn: 0, quiet: 0, plies: 0, last: null };
}

const count = (g, s) => g.cells.filter((x) => x === s).length;
export const toMove = (g) => (end(g) ? [] : [g.turn]);

export function moves(g, side) {
  if (g.turn !== side || end(g)) return [];
  const out = [];
  g.cells.forEach((x, i) => {
    if (x !== side) return;
    for (const j of neighbours(i)) if (g.cells[j] == null) out.push({ key: `${tag(i)}-${tag(j)}`, from: i, to: j });
  });
  return out;
}

// G3: the moved piece stands between two enemy pieces on one line: both change colour.
function carry(cells, p, side) {
  const [r, c] = rc(p), got = [];
  for (const [dr, dc] of dirsAt(p)) {
    const a = at(r + dr, c + dc), b = at(r - dr, c - dc);
    if (a >= 0 && b >= 0 && cells[a] === 1 - side && cells[b] === 1 - side) got.push(a, b);
  }
  for (const i of got) cells[i] = side;
  return got.length;
}
// G4: an enemy group with no empty point next to it changes colour.
function surround(cells, side) {
  const seen = new Set();
  let n = 0;
  cells.forEach((x, i) => {
    if (x !== 1 - side || seen.has(i)) return;
    const group = [i], stack = [i];
    seen.add(i);
    let free = false;
    while (stack.length) {
      for (const j of neighbours(stack.pop())) {
        if (cells[j] == null) free = true;
        else if (cells[j] === 1 - side && !seen.has(j)) { seen.add(j); group.push(j); stack.push(j); }
      }
    }
    if (!free) { for (const j of group) cells[j] = side; n += group.length; }
  });
  return n;
}

export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const cells = [...g.cells];
  cells[m.from] = null;
  cells[m.to] = side;
  const won = carry(cells, m.to, side) + surround(cells, side);
  const s = { cells, turn: 1 - side, quiet: won ? 0 : g.quiet + 1, plies: (g.plies ?? 0) + 1, last: { from: m.from, to: m.to } };
  return { g: s, cap: won > 0, check: false, text: `${SIDES[side]} ${cellName(m.from, N, N)} → ${cellName(m.to, N, N)}${won ? `, ăn ${won} quân` : ''}` };
}

export function end(g) {
  for (const s of [0, 1]) if (!count(g, s)) return { winner: 1 - s, reason: 'allTaken' }; // G5
  if (g.quiet >= DRAW_PLIES) return { winner: null, reason: 'quiet' };
  if (!g.cells.some((x, i) => x === g.turn && neighbours(i).some((j) => g.cells[j] == null))) return { winner: 1 - g.turn, reason: 'nomoves' };
  if (g.plies >= MAX_PLIES) return { winner: null, reason: 'plies' };
  return null;
}

const EDGES = (() => {
  const e = [];
  for (let i = 0; i < N * N; i++) {
    const [r, c] = rc(i);
    for (const [dr, dc] of dirsAt(i)) { const j = at(r + dr, c + dc); if (j >= 0) e.push([i, j, 'bline']); }
  }
  return e;
})();

export function view(g) {
  return { w: N, h: N, grid: 'ganh', edges: EDGES, cells: g.cells.map((x) => (x == null ? null : { t: '', s: x })), last: g.last, note: 'Đi một bước theo đường kẻ. Đứng giữa 2 quân địch thì gánh cả 2. Vây kín quân địch thì quân đó đổi màu.' };
}
