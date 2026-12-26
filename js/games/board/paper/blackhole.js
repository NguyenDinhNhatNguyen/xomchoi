// Hố đen, rules HD1-HD4 in docs/paper-rules.md. A pyramid of 21 circles: row r holds r + 1, i = row * 6 + col.
import { cellName } from '../coords.js';
export const id = 'blackhole', name = 'Hố đen', SIDES = ['Xanh', 'Đỏ'];
export const MODES = [['standard', 'Tháp 6 tầng, số 1 tới 10'], ['big', 'Tháp 9 tầng, số 1 tới 22']];
const real = (N, r, c) => r >= 0 && r < N && c >= 0 && c <= r;
const near = (N, i) => { const r = Math.floor(i / N), c = i % N; return [[r, c - 1], [r, c + 1], [r - 1, c - 1], [r - 1, c], [r + 1, c], [r + 1, c + 1]].filter(([y, x]) => real(N, y, x)).map(([y, x]) => y * N + x); };
const empty = (g) => g.cells.flatMap((x, i) => (!x && real(g.w, Math.floor(i / g.w), i % g.w) ? [i] : []));
const pull = (g, i, s) => near(g.w, i).reduce((n, j) => n + (g.cells[j]?.s === s ? g.cells[j].n : 0), 0);

export const create = (opts = {}) => { const w = opts.mode === 'big' ? 9 : 6; return { w, cells: Array(w * w).fill(null), plies: 0, turn: 0, last: null }; };
export const sucked = (g) => { const [hole] = empty(g); return [pull(g, hole, 0), pull(g, hole, 1)]; };
export function end(g) {
  if (empty(g).length > 1) return null;
  const [a, b] = sucked(g);
  return { winner: a === b ? null : a < b ? 0 : 1, reason: 'hole' };
}
export const toMove = (g) => (end(g) ? [] : [g.turn]);
export const moves = (g, side) => (side !== g.turn || end(g) ? [] : empty(g).map((i) => ({ key: String(i), from: null, to: i })));
export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const cells = [...g.cells], n = Math.floor(g.plies / 2) + 1;
  cells[m.to] = { s: side, n };
  return { g: { ...g, cells, plies: g.plies + 1, turn: 1 - side, last: { from: null, to: m.to } }, cap: false, check: false, text: `${SIDES[side]} viết ${n} vào ${cellName(m.to, g.w, g.w)}` };
}
// For the bot: what each empty circle would cost if it ended up as the hole.
export const material = (g, side) => { const e = empty(g); return e.reduce((n, i) => n + pull(g, i, 1 - side) - pull(g, i, side), 0) / e.length; };
export const view = (g) => {
  const over = end(g), sums = over && sucked(g), hole = over && empty(g)[0];
  return {
    w: g.w, h: g.w, top: g.w === 9 ? 22 : 10, grid: 'paper', shape: 'pyramid', noflip: true, last: g.last, mark: over ? near(g.w, hole) : [],
    skip: g.cells.map((_, i) => !real(g.w, Math.floor(i / g.w), i % g.w)),
    cells: g.cells.map((x, i) => (x ? { k: 'num', t: String(x.n), s: x.s } : i === hole ? { k: 'hole', s: 'x' } : null)),
    ...(over && { outcome: `Hố đen hút của Xanh ${sums[0]} điểm, của Đỏ ${sums[1]} điểm.`, sideNames: SIDES.map((x, s) => `${x}, bị hút ${sums[s]} điểm`) }),
    hint: `Chạm một vòng tròn trống để viết số ${Math.floor(g.plies / 2) + 1}.`,
    note: 'Viết hết số thì còn đúng một ô trống, đó là hố đen. Ai bị nó hút tổng điểm thấp hơn thì thắng.',
  };
};
