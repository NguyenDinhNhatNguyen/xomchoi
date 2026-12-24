// Cờ lục giác, rules LG1-LG4 in docs/board-rules.md. A rhombus of hexagons, i = row * n + col.
// Neighbours of (r, c): (r, c±1), (r±1, c), (r-1, c+1), (r+1, c-1).
export const id = 'hex';
export const name = 'Cờ lục giác';
export const SIDES = ['Đỏ', 'Xanh'];
export const MODES = [['standard', 'Bàn 11x11'], ['small', 'Bàn 9x9']];
const STEPS = [[0, 1], [0, -1], [1, 0], [-1, 0], [-1, 1], [1, -1]];

export function create(opts = {}) {
  const n = opts.mode === 'small' ? 9 : 11;
  return { n, cells: Array(n * n).fill(null), turn: 0, plies: 0, last: null };
}

export const neighbours = (n, i) => {
  const r = Math.floor(i / n), c = i % n;
  return STEPS.map(([dr, dc]) => [r + dr, c + dc]).filter(([y, x]) => y >= 0 && x >= 0 && y < n && x < n).map(([y, x]) => y * n + x);
};

// LG4: side 0 joins row 0 to row n-1, side 1 joins column 0 to column n-1.
function joined(g, s) {
  const { n, cells } = g;
  const start = [], seen = new Set();
  for (let k = 0; k < n; k++) { const i = s === 0 ? k : k * n; if (cells[i] === s) { start.push(i); seen.add(i); } }
  while (start.length) {
    const i = start.pop();
    if ((s === 0 ? Math.floor(i / n) : i % n) === n - 1) return true;
    for (const j of neighbours(n, i)) if (cells[j] === s && !seen.has(j)) { seen.add(j); start.push(j); }
  }
  return false;
}

export function end(g) {
  for (const s of [0, 1]) if (joined(g, s)) return { winner: s, reason: 'connect' };
  return null;
}
export const toMove = (g) => (end(g) ? [] : [g.turn]);

export function moves(g, side) {
  if (g.turn !== side || end(g)) return [];
  const out = g.cells.flatMap((x, i) => (x == null ? [{ key: String(i), from: null, to: i }] : []));
  if (side === 1 && g.plies === 1) out.push({ key: 'swap', from: null, to: null, label: 'Đổi bên (lấy nước đầu của Đỏ)' }); // LG3
  return out;
}

const label = (n, i) => `${String.fromCharCode(97 + (i % n))}${Math.floor(i / n) + 1}`;
export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const { n } = g, cells = [...g.cells];
  if (key === 'swap') {
    const i = cells.findIndex((x) => x === 0), r = Math.floor(i / n), c = i % n, j = c * n + r;
    cells[i] = null; cells[j] = 1;
    return { g: { ...g, cells, turn: 0, plies: g.plies + 1, last: { from: null, to: j } }, cap: false, check: false, text: `${SIDES[1]} đổi bên, lấy ô ${label(n, j)}` };
  }
  cells[m.to] = side;
  return { g: { ...g, cells, turn: 1 - side, plies: g.plies + 1, last: { from: null, to: m.to } }, cap: false, check: false, text: `${SIDES[side]} đặt ${label(n, m.to)}` };
}

// Two-distance for the bot: fewest empty cells side s still has to fill to join its edges (0-1 BFS).
export function distance(g, s) {
  const { n, cells } = g, INF = 1e9, dist = Array(n * n).fill(INF), dq = [];
  for (let k = 0; k < n; k++) {
    const i = s === 0 ? k : k * n;
    if (cells[i] === 1 - s) continue;
    dist[i] = cells[i] === s ? 0 : 1;
    if (dist[i] === 0) dq.unshift(i); else dq.push(i);
  }
  while (dq.length) {
    const i = dq.shift();
    for (const j of neighbours(n, i)) {
      if (cells[j] === 1 - s) continue;
      const d = dist[i] + (cells[j] === s ? 0 : 1);
      if (d < dist[j]) { dist[j] = d; if (cells[j] === s) dq.unshift(j); else dq.push(j); }
    }
  }
  let best = INF;
  for (let k = 0; k < n; k++) best = Math.min(best, dist[s === 0 ? (n - 1) * n + k : k * n + n - 1]);
  return best;
}

export function view(g) {
  return {
    w: g.n, h: g.n, grid: 'hex', cells: g.cells.map((x) => (x == null ? null : { t: '', s: x })), last: g.last,
    note: 'Đỏ nối cạnh trên với cạnh dưới. Xanh nối cạnh trái với cạnh phải. Ở nước đầu tiên, Xanh được đổi bên.',
  };
}
