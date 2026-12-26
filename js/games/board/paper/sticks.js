// Gạch que, rules GQ1-GQ4 in docs/paper-rules.md. Rows of 1, 3, 5, 7 sticks drawn centred on a board 7 wide, 4 high.
import { cellName } from '../coords.js';
export const id = 'sticks', name = 'Gạch que', SIDES = ['Xanh', 'Đỏ'];
export const RULES = [['last', 'Gạch que cuối cùng thì thắng (bình thường là thua)', false]];
const FULL = [1, 3, 5, 7], at = (r, k) => r * 7 + 3 - r + k;

export const create = (opts = {}) => ({ rows: [...FULL], struck: Array(28).fill(null), last1: !!opts.rules?.last, turn: 0, last: null });
export const end = (g) => (g.rows.some((n) => n) ? null : { winner: g.last1 ? 1 - g.turn : g.turn, reason: 'laststick' });
export const toMove = (g) => (end(g) ? [] : [g.turn]);
// Tapping a stick strikes it and every stick after it in the row, so each stick stands for one count.
export const moves = (g, side) => (side !== g.turn ? [] : g.rows.flatMap((n, r) => Array.from({ length: n }, (_, k) => ({ key: `${r}-${n - k}`, from: null, to: at(r, k), ask: true, label: `Gạch ${n - k} que ở hàng ${4 - r}` }))));
export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const [r, k] = key.split('-').map(Number), rows = [...g.rows], struck = [...g.struck];
  for (let j = 0; j < k; j++) struck[m.to + j] = side;
  rows[r] -= k;
  return { g: { ...g, rows, struck, turn: 1 - side, last: { from: null, to: m.to } }, cap: false, check: false, text: `${SIDES[side]} gạch ${k} que ở hàng ${4 - r} (${cellName(m.to, 7, 4)}${k > 1 ? ` tới ${cellName(m.to + k - 1, 7, 4)}` : ''})` };
}
// For the bot: the known answer, but only near the end, so a careful player can still get ahead early on.
export function material(g, side) {
  if (g.rows.reduce((a, b) => a + b) > 9) return 0;
  const x = g.rows.reduce((a, b) => a ^ b, 0), ones = g.rows.every((n) => n <= 1), win = ones && !g.last1 ? x === 0 : x !== 0;
  return win === (g.turn === side) ? 1 : -1;
}
export const view = (g) => ({
  w: 7, h: 4, grid: 'paper', plain: true, noflip: true, last: null,
  skip: Array.from({ length: 28 }, (_, i) => Math.abs((i % 7) - 3) > Math.floor(i / 7)),
  cells: g.struck.map((s, i) => (Math.abs((i % 7) - 3) > Math.floor(i / 7) ? null : { k: 'stick', s: 'x', by: s })),
  hint: 'Chạm một que để gạch từ que đó tới hết hàng.', note: `Mỗi lượt chỉ gạch trong một hàng. Ai gạch que cuối cùng thì ${g.last1 ? 'thắng' : 'thua'}.`,
});
