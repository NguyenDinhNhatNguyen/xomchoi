// Gọi hàng, rules GH1-GH5 in docs/paper-rules.md. 4x4. The side whose mark is placed calls a line, the other side picks the square.
import { cellName } from '../coords.js';
export const id = 'callrow', name = 'Gọi hàng', SIDES = ['X', 'O'];
export const MODES = [['standard', 'Bàn 4x4, 3 dấu liền là thắng'], ['big', 'Bàn 6x6, 4 dấu liền là thắng']];
const lineCells = (N, key) => { const k = +key.slice(1); return Array.from({ length: N }, (_, j) => (key[0] === 'r' ? k * N + j : j * N + k)); };
const KEYS = {}, WINDOWS = {}; // by board size
for (const N of [4, 6]) {
  KEYS[N] = ['r', 'c'].flatMap((x) => Array.from({ length: N }, (_, k) => x + k));
  WINDOWS[N] = KEYS[N].flatMap((k) => { const l = lineCells(N, k), n = N === 4 ? 3 : 4; return l.slice(n - 1).map((_, a) => l.slice(a, a + n)); });
}
const lineName = (N, key) => (key[0] === 'r' ? `hàng ${N - +key.slice(1)}` : `cột ${'abcdef'[+key.slice(1)]}`);

export const create = (opts = {}) => ({ n: opts.mode === 'big' ? 6 : 4, cells: Array(opts.mode === 'big' ? 36 : 16).fill(null), turn: 0, line: null, last: null }); // turn: whose mark goes down next
export function end(g) {
  for (const s of [0, 1]) if (WINDOWS[g.n].some((w) => w.every((i) => g.cells[i] === s))) return { winner: s, reason: g.n === 4 ? 'three' : 'four' };
  return g.cells.every((x) => x != null) ? { winner: null, reason: 'full' } : null;
}
export const toMove = (g) => (end(g) ? [] : [g.line ? 1 - g.turn : g.turn]);
export function moves(g, side) {
  if (toMove(g)[0] !== side) return [];
  if (g.line) return lineCells(g.n, g.line).filter((i) => g.cells[i] == null).map((i) => ({ key: String(i), from: null, to: i }));
  return KEYS[g.n].filter((k) => lineCells(g.n, k).some((i) => g.cells[i] == null)).map((key) => ({ key, from: null, to: lineCells(g.n, key).at(key[0] === 'r' ? 0 : -1), button: true, ask: true, label: lineName(g.n, key).replace(/^./, (x) => x.toUpperCase()) }));
}
export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  if (!g.line) { const l = lineCells(g.n, key); return { g: { ...g, line: key }, cap: false, check: false, text: `${SIDES[side]} gọi ${lineName(g.n, key)} (${cellName(l[0], g.n, g.n)} tới ${cellName(l.at(-1), g.n, g.n)})` }; }
  const cells = [...g.cells];
  cells[m.to] = g.turn;
  return { g: { ...g, cells, turn: 1 - g.turn, line: null, last: { from: null, to: m.to } }, cap: false, check: false, text: `${SIDES[side]} bắt ${SIDES[g.turn]} viết vào ${cellName(m.to, g.n, g.n)}` };
}
export const material = (g, side) => WINDOWS[g.n].reduce((n, w) => { const a = w.filter((i) => g.cells[i] === side).length, b = w.filter((i) => g.cells[i] === 1 - side).length; return a && b ? n : n + a * a - b * b; }, 0);
export const view = (g) => ({
  w: g.n, h: g.n, grid: 'paper', noflip: true, last: g.last, cells: g.cells.map((x) => (x == null ? null : { k: 'xo', s: x })),
  terrain: g.cells.map((x, i) => (g.line && x == null && lineCells(g.n, g.line).includes(i) ? 'play' : null)),
  hint: g.line ? `Chọn một ô vàng để đặt dấu ${SIDES[g.turn]} của đối thủ.` : 'Chạm mũi tên ở đầu hàng hoặc đầu cột, chạm lần nữa để chốt.',
  heads: KEYS[g.n].map((k) => ({ key: k, cells: lineCells(g.n, k) })),
  note: `Bạn chọn hàng hoặc cột, đối thủ chọn ô cho dấu của bạn. ${g.n === 4 ? 3 : 4} dấu liền nhau ngang hoặc dọc là thắng, chéo không tính.`,
});
