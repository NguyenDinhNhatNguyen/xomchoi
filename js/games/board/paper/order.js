// Trật tự và hỗn loạn, rules TT1-TT3 in docs/paper-rules.md. 6x6, cells hold 0 = X, 1 = O. Side 0 is Trật tự.
import { cellName } from '../coords.js';
export const id = 'order', name = 'Trật tự và hỗn loạn', SIDES = ['Trật tự', 'Hỗn loạn'];
const N = 6, WINDOWS = [];
for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) for (const [a, b] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
  const y = r + 4 * a, x = c + 4 * b;
  if (y < N && x >= 0 && x < N) WINDOWS.push([0, 1, 2, 3, 4].map((k) => (r + k * a) * N + c + k * b));
}
export const create = () => ({ cells: Array(36).fill(null), turn: 0, last: null });
export function end(g) {
  if (WINDOWS.some((w) => g.cells[w[0]] != null && w.every((i) => g.cells[i] === g.cells[w[0]]))) return { winner: 0, reason: 'five' };
  return g.cells.every((x) => x != null) ? { winner: 1, reason: 'filled' } : null;
}
export const toMove = (g) => (end(g) ? [] : [g.turn]);
export const moves = (g, side) => (side !== g.turn || end(g) ? [] : g.cells.flatMap((x, i) => (x == null ? ['X', 'O'].map((t) => ({ key: t + i, from: null, to: i, label: `Viết ${t} vào ${cellName(i, N, N)}` })) : [])));

export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const cells = [...g.cells];
  cells[m.to] = key[0] === 'X' ? 0 : 1;
  return { g: { ...g, cells, turn: 1 - side, last: { from: null, to: m.to } }, cap: false, check: false, text: `${SIDES[side]} viết ${key[0]} vào ${cellName(m.to, N, N)}` };
}
// For the bot: rows of five that can still be finished, worth more the fuller they are.
export const material = (g, side) => (side === 0 ? 1 : -1) * WINDOWS.reduce((n, w) => {
  const x = w.filter((i) => g.cells[i] === 0).length, o = w.filter((i) => g.cells[i] === 1).length;
  return x && o ? n : n + 5 ** (x + o);
}, 0);
export const view = (g) => ({
  w: N, h: N, grid: 'paper', noflip: true, last: g.last, cells: g.cells.map((x) => (x == null ? null : { k: 'xo', s: x })),
  hint: 'Chạm ô trống rồi chọn viết X hay O.', note: 'Trật tự muốn có 5 dấu giống nhau liền nhau. Hỗn loạn muốn lấp đầy bàn mà không để điều đó xảy ra.',
});
