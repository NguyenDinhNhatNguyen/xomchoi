// Siêu caro, rules SC1-SC5 in docs/paper-rules.md. 9x9 squares, i = row * 9 + col; small boards are numbered 0-8.
import { cellName } from '../coords.js';
export const id = 'superxo', name = 'Siêu caro', SIDES = ['X', 'O'];
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const boardOf = (i) => Math.floor(i / 27) * 3 + Math.floor((i % 9) / 3), spotOf = (i) => (Math.floor(i / 9) % 3) * 3 + (i % 3);
const cell = (b, c) => (Math.floor(b / 3) * 3 + Math.floor(c / 3)) * 9 + (b % 3) * 3 + (c % 3);
const small = (cells, b) => Array.from({ length: 9 }, (_, c) => cells[cell(b, c)]);
const winner = (nine) => { for (const [a, b, c] of LINES) if ((nine[a] === 0 || nine[a] === 1) && nine[a] === nine[b] && nine[a] === nine[c]) return nine[a]; return null; };

export const create = () => ({ cells: Array(81).fill(null), won: Array(9).fill(null), forced: null, turn: 0, last: null });
export function end(g) {
  const w = winner(g.won);
  if (w != null) return { winner: w, reason: 'three' };
  return g.won.every((x) => x != null) ? { winner: null, reason: 'full' } : null;
}
export const toMove = (g) => (end(g) ? [] : [g.turn]);
const open = (g, i) => g.cells[i] == null && g.won[boardOf(i)] == null && (g.forced == null || g.forced === boardOf(i));
export const moves = (g, side) => (side !== g.turn || end(g) ? [] : g.cells.flatMap((_, i) => (open(g, i) ? [{ key: String(i), from: null, to: i }] : [])));

export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const cells = [...g.cells], won = [...g.won], b = boardOf(m.to), next = spotOf(m.to);
  cells[m.to] = side;
  const nine = small(cells, b);
  won[b] = winner(nine) ?? (nine.every((x) => x != null) ? '-' : null);
  return { g: { ...g, cells, won, forced: won[next] == null ? next : null, turn: 1 - side, last: { from: null, to: m.to } }, cap: won[b] === side, check: false, text: `${SIDES[side]} đánh ${cellName(m.to, 9, 9)}${won[b] === side ? ', thắng một bàn nhỏ' : ''}` };
}

const pull = (nine, s) => LINES.reduce((n, l) => { const mine = l.filter((k) => nine[k] === s).length; return l.some((k) => nine[k] != null && nine[k] !== s) ? n : n + [0, 1, 4, 20][mine]; }, 0);
export const material = (g, side) => {
  let sum = 12 * (pull(g.won, side) - pull(g.won, 1 - side));
  for (let b = 0; b < 9; b++) if (g.won[b] == null) { const n = small(g.cells, b); sum += pull(n, side) - pull(n, 1 - side); }
  return sum;
};
export const view = (g) => ({
  w: 9, h: 9, grid: 'paper', noflip: true, thick: 3, last: g.last, cells: g.cells.map((x) => (x == null ? null : { k: 'xo', s: x })),
  big: g.won.flatMap((s, b) => (s == null ? [] : [{ x: (b % 3) * 3, y: Math.floor(b / 3) * 3, n: 3, s }])),
  terrain: g.cells.map((_, i) => (!end(g) && open(g, i) ? 'play' : null)),
  hint: g.forced == null ? 'Đánh vào bàn nhỏ nào còn trống cũng được.' : 'Chỉ được đánh trong bàn nhỏ đang tô vàng.',
  note: 'Ô bạn đánh trong bàn nhỏ quyết định đối thủ phải đánh bàn nhỏ nào. Thắng 3 bàn nhỏ thẳng hàng là thắng.',
});
