// Gọi hàng, rules GH1-GH5 in docs/paper-rules.md. 4x4. The side whose mark is placed calls a line, the other side picks the square.
import { cellName } from '../coords.js';
export const id = 'callrow', name = 'Gọi hàng', SIDES = ['X', 'O'];
const N = 4, lineCells = (key) => { const k = +key.slice(1); return [0, 1, 2, 3].map((j) => (key[0] === 'r' ? k * N + j : j * N + k)); };
const KEYS = ['r0', 'r1', 'r2', 'r3', 'c0', 'c1', 'c2', 'c3'], WINDOWS = KEYS.flatMap((k) => { const l = lineCells(k); return [l.slice(0, 3), l.slice(1)]; });
const lineName = (key) => (key[0] === 'r' ? `hàng ${N - +key.slice(1)}` : `cột ${'abcd'[+key.slice(1)]}`);

export const create = () => ({ cells: Array(16).fill(null), turn: 0, line: null, last: null }); // turn: whose mark goes down next
export function end(g) {
  for (const s of [0, 1]) if (WINDOWS.some((w) => w.every((i) => g.cells[i] === s))) return { winner: s, reason: 'three' };
  return g.cells.every((x) => x != null) ? { winner: null, reason: 'full' } : null;
}
export const toMove = (g) => (end(g) ? [] : [g.line ? 1 - g.turn : g.turn]);
export function moves(g, side) {
  if (toMove(g)[0] !== side) return [];
  if (g.line) return lineCells(g.line).filter((i) => g.cells[i] == null).map((i) => ({ key: String(i), from: null, to: i }));
  return KEYS.filter((k) => lineCells(k).some((i) => g.cells[i] == null)).map((key) => ({ key, from: null, to: key[0] === 'r' ? lineCells(key)[0] : lineCells(key)[3], button: true, ask: true, label: lineName(key).replace(/^./, (x) => x.toUpperCase()) }));
}
export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  if (!g.line) { const l = lineCells(key); return { g: { ...g, line: key }, cap: false, check: false, text: `${SIDES[side]} gọi ${lineName(key)} (${cellName(l[0], N, N)} tới ${cellName(l[3], N, N)})` }; }
  const cells = [...g.cells];
  cells[m.to] = g.turn;
  return { g: { cells, turn: 1 - g.turn, line: null, last: { from: null, to: m.to } }, cap: false, check: false, text: `${SIDES[side]} bắt ${SIDES[g.turn]} viết vào ${cellName(m.to, N, N)}` };
}
export const material = (g, side) => WINDOWS.reduce((n, w) => { const a = w.filter((i) => g.cells[i] === side).length, b = w.filter((i) => g.cells[i] === 1 - side).length; return a && b ? n : n + a * a - b * b; }, 0);
export const view = (g) => ({
  w: N, h: N, grid: 'paper', noflip: true, last: g.last, cells: g.cells.map((x) => (x == null ? null : { k: 'xo', s: x })),
  terrain: g.cells.map((x, i) => (g.line && x == null && lineCells(g.line).includes(i) ? 'play' : null)),
  hint: g.line ? `Chọn một ô vàng để đặt dấu ${SIDES[g.turn]} của đối thủ.` : 'Chọn một hàng hoặc một cột bằng nút bên dưới.',
  note: 'Bạn chọn hàng hoặc cột, đối thủ chọn ô cho dấu của bạn. 3 dấu liền nhau ngang hoặc dọc là thắng, chéo không tính.',
});
