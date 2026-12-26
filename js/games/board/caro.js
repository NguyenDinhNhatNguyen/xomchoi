// Cờ caro, rules K1-K9 in docs/board-rules.md. Pure functions, a move key is "row,col",
// or "row,col>row,col" when a mark moves (K8). Endless paper (K7) is a 99x99 sheet of which only g.box is shown so far;
// its cells are kept as { index: side }, so little data is sent.
import { stoneName, sheetName } from './coords.js';
export const id = 'caro';
export const name = 'Cờ caro';
export const SIDES = ['X', 'O'];
// K5: where the marks sit. The rules are the same, only the board drawing changes.
export const MODES = [['standard', 'Đánh trong ô (15x15)'], ['cross', 'Đánh ở giao điểm (15x15)'], ['three', 'Bàn 3x3, 3 quân liền là thắng'],
  ['endless', 'Giấy không giới hạn, 5 quân liền'], ['shift', 'Bàn 3x3 dời quân']];
const SHEET = 99, NEAR_EDGE = 5, GROW = 5;

export function create(opts = {}) {
  if (opts.mode === 'endless') return { n: SHEET, k: 5, cross: false, block: opts.block ?? true, box: [42, 42, 56, 56], cells: {}, turn: 0, last: null, win: null, line: null };
  const shift = opts.mode === 'shift', three = opts.mode === 'three' || shift; // K6, K8
  const n = opts.size ?? (three ? 3 : 15);
  return { n, k: three ? 3 : 5, cross: opts.mode === 'cross', block: opts.block ?? true, cells: Array(n * n).fill(null), turn: 0, last: null, win: null, line: null, ...(shift && { hist: [] }) };
}

const inBox = (g, i) => { const c = i % g.n, r = Math.floor(i / g.n); return c >= g.box[0] && c <= g.box[2] && r >= g.box[1] && r <= g.box[3]; };
const full = (g) => (g.box ? Object.keys(g.cells).length === g.n * g.n : !g.cells.includes(null));
const repeated = (g) => !!g.hist && g.hist.filter((k) => k === g.hist.at(-1)).length >= 3;
const rc = (g, i) => `${Math.floor(i / g.n)},${i % g.n}`;

export const toMove = (g) => (g.win != null || full(g) || repeated(g) ? [] : [g.turn]);

export function moves(g, side) {
  if (!toMove(g).includes(side)) return [];
  const out = [];
  if (g.box) { for (let r = g.box[1]; r <= g.box[3]; r++) for (let c = g.box[0]; c <= g.box[2]; c++) if (g.cells[r * g.n + c] == null) out.push({ key: `${r},${c}`, to: r * g.n + c }); return out; }
  if (g.hist) { // K8: with three marks down, one of them has to move
    const own = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => g.cells[i] === side);
    if (own.length === 3) return own.flatMap((from) => g.cells.flatMap((c, to) => (c == null ? [{ key: `${rc(g, from)}>${rc(g, to)}`, from, to }] : [])));
  }
  g.cells.forEach((c, i) => { if (c == null) out.push({ key: `${Math.floor(i / g.n)},${i % g.n}`, to: i }); });
  return out;
}

const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];

// K2/K3: the longest run through cell i, and whether it wins.
function winLine(g, i) {
  const n = g.n, side = g.cells[i], r0 = Math.floor(i / n), c0 = i % n;
  const at = (r, c) => (r < 0 || c < 0 || r >= n || c >= n ? 'edge' : g.cells[r * n + c] ?? null);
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
  const s = { ...g, cells: g.box ? { ...g.cells } : [...g.cells] }, { n } = g;
  if (m.from != null) s.cells[m.from] = null;
  s.cells[m.to] = side;
  s.last = m.from == null ? { to: m.to } : { from: m.from, to: m.to };
  if (g.box) { // K7: more paper on every side the mark came close to
    const c = m.to % n, r = Math.floor(m.to / n), [x0, y0, x1, y1] = g.box;
    s.box = [c - x0 < NEAR_EDGE ? Math.max(0, x0 - GROW) : x0, r - y0 < NEAR_EDGE ? Math.max(0, y0 - GROW) : y0, x1 - c < NEAR_EDGE ? Math.min(n - 1, x1 + GROW) : x1, y1 - r < NEAR_EDGE ? Math.min(n - 1, y1 + GROW) : y1];
  }
  s.line = winLine(s, m.to);
  if (s.line) s.win = side;
  s.turn = 1 - side;
  if (g.hist) s.hist = [...g.hist, s.turn + s.cells.map((c) => c ?? '.').join('')];
  return { g: s, cap: false, check: false, text: `${SIDES[side]} ${m.from == null ? '' : `${stoneName(m.from, n, n)}-`}${g.box ? sheetName(m.to % n, Math.floor(m.to / n)) : stoneName(m.to, n, n)}` };
}

export function end(g) {
  if (g.win != null) return { winner: g.win, reason: 'five' };
  if (full(g)) return { winner: null, reason: 'full' };
  if (repeated(g)) return { winner: null, reason: 'repeat' };
  return null;
}

// Nothing is hidden in caro: everyone sees the same board.
export function view(g) {
  return {
    w: g.n, h: g.n, k: g.k, noflip: true, grid: g.cross ? 'go' : 'squares',
    cells: g.box ? {} : g.cells.map((c) => (c == null ? null : { t: SIDES[c], s: c })),
    ...(g.box && { box: g.box, ink: g.cells, hint: 'Chạm một ô trống để đánh. Đánh gần mép thì giấy tự nở thêm.' }),
    ...(g.hist && { note: 'Mỗi bên có 3 quân. Đánh đủ 3 quân thì mỗi lượt dời một quân của mình sang ô trống bất kỳ.' }),
    last: g.last, mark: g.line,
  };
}

// What goes over the network: on endless paper the screen works out the free squares itself.
export const sent = (g, side) => (g.box ? [] : moves(g, side));
// For the bot on the 3x3 board: lines still open to one side.
const L3 = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
export const material = (g, side) => L3.reduce((n, l) => { const a = l.filter((i) => g.cells[i] === side).length, b = l.filter((i) => g.cells[i] === 1 - side).length; return a && b ? n : n + a * a - b * b; }, 0);
