// Trật tự và hỗn loạn, rules TT1-TT4 in docs/paper-rules.md. 6x6, cells hold 0 = X, 1 = O, 2 = blocked. Side 0 is Trật tự.
import { cellName } from '../coords.js';
export const id = 'order', name = 'Trật tự và hỗn loạn', SIDES = ['Trật tự', 'Hỗn loạn'];
export const MODES = [['even', 'Cân bằng: 6x6, một góc bị chặn, Hỗn loạn đi trước'], ['standard', 'Bàn 6x6, cần 5 dấu liền'], ['big', 'Bàn 8x8, Trật tự cần 3 hàng 5 dấu'], ['hard', 'Bàn 8x8, Trật tự cần 4 hàng 5 dấu']];
const WINDOWS = {}; // by board size: one row of five on 6x6, several on 8x8
for (const [N, len] of [[6, 5], [8, 5]]) {
  WINDOWS[N] = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) for (const [a, b] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const y = r + (len - 1) * a, x = c + (len - 1) * b;
    if (y < N && x >= 0 && x < N) WINDOWS[N].push(Array.from({ length: len }, (_, k) => (r + k * a) * N + c + k * b));
  }
}
const lines = (g) => WINDOWS[g.n].filter((w) => g.cells[w[0]] != null && g.cells[w[0]] !== 2 && w.every((i) => g.cells[i] === g.cells[w[0]])).length;
export function create(opts = {}, rng = Math.random) {
  const g = start(opts);
  if (opts.mode === 'even') { g.cells[[0, 5, 30, 35][Math.floor(rng() * 4)]] = 2; g.turn = 1; } // TT4
  return g;
}
const start = (opts) => ({ need: { big: 3, hard: 4 }[opts.mode] ?? 1, n: ['big', 'hard'].includes(opts.mode) ? 8 : 6, cells: Array(['big', 'hard'].includes(opts.mode) ? 64 : 36).fill(null), turn: 0, last: null });
export function end(g) {
  if (lines(g) >= g.need) return { winner: 0, reason: g.need === 1 ? 'five' : 'lines' };
  return g.cells.every((x) => x != null) ? { winner: 1, reason: 'filled' } : null;
}
export const toMove = (g) => (end(g) ? [] : [g.turn]);
export const moves = (g, side) => (side !== g.turn || end(g) ? [] : g.cells.flatMap((x, i) => (x == null ? ['X', 'O'].map((t) => ({ key: t + i, from: null, to: i, label: `Viết ${t} vào ${cellName(i, g.n, g.n)}` })) : [])));

export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const cells = [...g.cells];
  cells[m.to] = key[0] === 'X' ? 0 : 1;
  return { g: { ...g, cells, turn: 1 - side, last: { from: null, to: m.to } }, cap: false, check: false, text: `${SIDES[side]} viết ${key[0]} vào ${cellName(m.to, g.n, g.n)}` };
}
// For the bot: rows of five that can still be finished, worth more the fuller they are.
export const material = (g, side) => (side === 0 ? 1 : -1) * WINDOWS[g.n].reduce((n, w) => {
  const x = w.filter((i) => g.cells[i] === 0).length, o = w.filter((i) => g.cells[i] === 1).length;
  return (x && o) || w.some((i) => g.cells[i] === 2) ? n : n + 5 ** (x + o);
}, 0);
export const view = (g) => ({
  w: g.n, h: g.n, k: 5, grid: 'paper', ...(g.need > 1 && { sideNames: [`Trật tự, ${lines(g)}/${g.need} hàng`, SIDES[1]] }), noflip: true, last: g.last, cells: g.cells.map((x) => (x == null ? null : x === 2 ? { k: 'cross', s: 2, t: 'Ô bị chặn' } : { k: 'xo', s: x })),
  hint: 'Chạm ô trống rồi chọn viết X hay O.', note: g.need > 1 ? `Mỗi hàng 5 dấu giống nhau liền nhau tính một hàng, 6 dấu liền tính hai. Trật tự cần ${g.need} hàng trước khi đầy bàn.` : 'Trật tự muốn có 5 dấu giống nhau liền nhau. Hỗn loạn muốn lấp đầy bàn mà không để điều đó xảy ra.',
});
