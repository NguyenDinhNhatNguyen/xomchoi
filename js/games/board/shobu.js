// Shōbu, rules SB1-SB6 in docs/board-rules.md. Pure functions.
// The four 4x4 boards are kept as one 8x8 grid, i = row * 8 + col. Đen (side 0) sits at the bottom and moves first.
// A turn is two moves: the quiet one, kept in g.lead, then the push. Keys "from-to", and "back" to choose the first one again.
import { cellName } from './coords.js';
export const id = 'shobu';
export const name = 'Shōbu';
export const SIDES = ['Đen', 'Trắng'];
const N = 8, QUIET = 60; // SB6 (mình tự quyết): turns of both sides together
const DIRS = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const boardOf = (i) => (i >> 5) * 2 + ((i % N) >> 2); // 0 1 on top, 2 3 at the bottom
const isDark = (b) => b === 0 || b === 3; // boards on one diagonal share a colour
const home = (s, b) => (s === 0 ? b >= 2 : b < 2);
// The square k steps away on the same small board, or null.
function step(i, [dr, dc], k) {
  const r = (i >> 3) + dr * k, c = (i % N) + dc * k, j = r * N + c;
  return r >= 0 && c >= 0 && r < N && c < N && boardOf(j) === boardOf(i) ? j : null;
}

export function create() {
  const cells = Array(N * N).fill(null);
  for (let c = 0; c < N; c++) { cells[c] = cells[4 * N + c] = 1; cells[3 * N + c] = cells[7 * N + c] = 0; }
  return { cells, turn: 0, lead: null, quiet: 0, last: null };
}
export const toMove = (g) => (end(g) ? [] : [g.turn]);

// SB4: where a push with this stone ends, or null when it is not allowed.
function push(cells, s, i, d, k) {
  const to = step(i, d, k);
  if (to == null) return null;
  let foe = null;
  for (let q = 1; q <= k; q++) {
    const j = step(i, d, q);
    if (cells[j] == null) continue;
    if (cells[j] === s || foe != null) return null;
    foe = j;
  }
  if (foe == null) return { to, foe };
  const out = step(i, d, k + 1);
  return out != null && cells[out] != null ? null : { to, foe, out };
}
const pushes = (cells, s, { b, d, k }) => cells.flatMap((x, i) => { // SB3
  if (x !== s || isDark(boardOf(i)) === isDark(b)) return [];
  const p = push(cells, s, i, DIRS[d], k);
  return p ? [{ key: `${i}-${p.to}`, from: i, to: p.to, cap: p.foe != null && p.out == null, p }] : [];
});
function leads(g, s) { // SB2
  const out = [];
  g.cells.forEach((x, i) => {
    if (x !== s || !home(s, boardOf(i))) return;
    DIRS.forEach((dir, d) => { for (const k of [1, 2]) {
      const to = step(i, dir, k);
      if (to == null || g.cells[to] != null) break;
      const lead = { b: boardOf(i), d, k };
      if (pushes(g.cells, s, lead).length) out.push({ key: `${i}-${to}`, from: i, to, lead });
    } });
  });
  return out;
}
const raw = (g, s) => (g.turn !== s || won(g) ? [] : g.lead ? pushes(g.cells, s, g.lead) : leads(g, s));
export const quick = (g, s) => (end(g) ? [] : raw(g, s)); // for bots: no taking back
export const moves = (g, s) => { const list = quick(g, s).map(({ key, from, to, cap }) => ({ key, from, to, cap: !!cap })); return g.lead && list.length ? [...list, { key: 'back', label: 'Chọn lại bước 1' }] : list; };

export function apply(g, side, key) {
  if (key === 'back' && g.lead && side === g.turn) return { g: { ...g, cells: g.lead.before, lead: null, last: g.lead.last }, cap: false, check: false, text: 'chọn lại bước chuẩn bị' };
  const m = raw(g, side).find((x) => x.key === key), at = (i) => cellName(i, N, N);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const cells = [...g.cells], last = { from: m.from, to: m.to }, where = `${at(m.from)} → ${at(m.to)}`;
  cells[m.from] = null;
  if (!g.lead) { cells[m.to] = side; return { g: { ...g, cells, lead: { ...m.lead, before: g.cells, last: g.last }, last }, cap: false, check: false, text: `chuẩn bị ${where}` }; }
  if (m.p.foe != null) cells[m.p.foe] = null;
  cells[m.to] = side;
  if (m.p.out != null) cells[m.p.out] = 1 - side;
  return { g: { cells, turn: 1 - side, lead: null, quiet: m.cap ? 0 : g.quiet + 1, last }, cap: m.cap, check: false,
    text: `tấn công ${where}${m.cap ? ', đẩy một quân rơi khỏi bàn' : m.p.foe != null ? `, đẩy quân tới ${at(m.p.out)}` : ''}` };
}

const left = (g, s, b) => g.cells.reduce((n, x, i) => n + (x === s && boardOf(i) === b ? 1 : 0), 0);
function won(g) { for (const s of [0, 1]) for (let b = 0; b < 4; b++) if (!left(g, 1 - s, b)) return { winner: s, reason: 'board' }; return null; } // SB5
export function end(g) {
  const w = won(g);
  if (w) return w;
  if (g.quiet >= QUIET) return { winner: null, reason: 'nopush' };
  return g.lead || raw(g, g.turn).length ? null : { winner: 1 - g.turn, reason: 'nomoves' };
}
// The board where a side is closest to losing matters most.
export const material = (g, side) => { let n = 0; for (const s of [0, 1]) for (let b = 0; b < 4; b++) n += (s === side ? -1 : 1) * [40, 9, 4, 1.5, 0][left(g, s, b)]; return n; };

export function view(g) {
  const open = (b) => (g.lead ? isDark(b) !== isDark(g.lead.b) : home(g.turn, b));
  return {
    w: N, h: N, grid: 'shobu', cells: g.cells.map((x) => (x == null ? null : { t: '', s: x })), last: g.last,
    terrain: g.cells.map((_, i) => `${isDark(boardOf(i)) ? 'deep' : 'pale'}${end(g) || open(boardOf(i)) ? '' : ' off'}`),
    hint: g.lead ? `Bước 2, tấn công: chọn một quân ở bàn ${isDark(g.lead.b) ? 'sáng' : 'tối'}, đi ${g.lead.k} ô cùng hướng vừa rồi.` : 'Bước 1, chuẩn bị: đi một quân 1 hoặc 2 ô ở một trong hai bàn gần bạn. Bước này không được đẩy.',
  };
}
