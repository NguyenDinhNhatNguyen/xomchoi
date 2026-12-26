// Thả quân, rules TQ1-TQ4 in docs/board-rules.md. i = row * w + col, row 0 on top. A move key is the column.
import { cellName } from './coords.js';
export const id = 'drop', name = 'Thả quân', SIDES = ['Đỏ', 'Vàng'];
export const MODES = [['standard', '5 quân liền, bàn 9x7'], ['four', '4 quân liền, bàn 7x6, ván nhanh']];
const lines = (w, h, k) => { const out = []; for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) for (const [a, b] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { const y = r + a * (k - 1), x = c + b * (k - 1); if (y < h && x >= 0 && x < w) out.push(Array.from({ length: k }, (_, j) => (r + a * j) * w + c + b * j)); } return out; };
const LINES = { 5: lines(9, 7, 5), 4: lines(7, 6, 4) };

export function create(opts = {}) { const [w, h, k] = opts.mode === 'four' ? [7, 6, 4] : [9, 7, 5]; return { w, h, k, cells: Array(w * h).fill(null), turn: 0, last: null }; }
const won = (g) => LINES[g.k].find((l) => g.cells[l[0]] != null && l.every((i) => g.cells[i] === g.cells[l[0]]));
export function end(g) { const l = won(g); return l ? { winner: g.cells[l[0]], reason: 'five' } : g.cells.includes(null) ? null : { winner: null, reason: 'full' }; }
export const toMove = (g) => (end(g) ? [] : [g.turn]);
export function moves(g, side) {
  if (side !== g.turn || end(g)) return [];
  const out = [];
  for (let c = 0; c < g.w; c++) for (let r = g.h - 1; r >= 0; r--) if (g.cells[r * g.w + c] == null) { out.push({ key: String(c), from: null, to: r * g.w + c }); break; }
  return out;
}
export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const cells = [...g.cells];
  cells[m.to] = side;
  return { g: { ...g, cells, turn: 1 - side, last: { from: null, to: m.to } }, cap: false, check: false, text: `${SIDES[side]} thả vào ${cellName(m.to, g.w, g.h)}` };
}
// For the bot: rows still open to one side, worth more the fuller they are.
export const material = (g, side) => LINES[g.k].reduce((n, l) => { let a = 0, b = 0; for (const i of l) { if (g.cells[i] === side) a++; else if (g.cells[i] != null) b++; } return a && b ? n : n + (a ? 4 ** a : 0) - (b ? 4 ** b : 0); }, 0);
export const view = (g) => ({ w: g.w, h: g.h, k: g.k, grid: 'drop', noflip: true, last: g.last, mark: won(g) ?? null, cells: g.cells.map((x) => (x == null ? null : { t: '', s: x })), hint: 'Chạm một cột để thả quân.', note: `Quân rơi xuống ô trống thấp nhất của cột. ${g.k} quân liền nhau ngang, dọc hoặc xéo là thắng.` });
