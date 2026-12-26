// Chuỗi số, rules CS1-CS5 in docs/paper-rules.md. 6x6, cells hold { s: side, n: number }.
import { cellName } from '../coords.js';
export const id = 'chain', name = 'Chuỗi số', SIDES = ['Xanh', 'Đỏ'];
const N = 6;
const around = (i) => { const r = Math.floor(i / N), c = i % N, out = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if ((a || b) && r + a >= 0 && r + a < N && c + b >= 0 && c + b < N) out.push((r + a) * N + c + b); return out; };
const ways = (g, s) => g.cells.flatMap((x, from) => (x?.s === s ? around(from).filter((to) => !g.cells[to]).map((to) => ({ key: `${from}-${to}`, from, to })) : []));
const top = (g, s) => Math.max(...g.cells.map((x) => (x?.s === s ? x.n : 0)));

export function create() {
  const cells = Array(36).fill(null);
  [[0, 7, 14], [35, 28, 21]].forEach((l, s) => l.forEach((i, k) => { cells[i] = { s, n: k + 1 }; }));
  return { cells, turn: 0, last: null };
}
export function end(g) {
  if (ways(g, 0).length || ways(g, 1).length) return null;
  const [a, b] = [top(g, 0), top(g, 1)];
  return a === b ? { winner: null, reason: 'tie' } : { winner: a > b ? 0 : 1, reason: 'highest' };
}
export const toMove = (g) => (end(g) ? [] : [g.turn]);
export const moves = (g, side) => (side === g.turn ? ways(g, side) : []);
export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const n = g.cells[m.from].n + 1, cells = [...g.cells];
  cells[m.to] = { s: side, n };
  const s = { cells, turn: 1 - side, last: { from: null, to: m.to } };
  if (!ways(s, 1 - side).length) s.turn = side; // CS5
  return { g: s, cap: false, check: false, text: `${SIDES[side]} viết ${n} vào ${cellName(m.to, N, N)}, nối từ ${cellName(m.from, N, N)}` };
}
// For the bot: the highest number, and empty squares next to it.
const reachOf = (g, s) => { const t = top(g, s); let best = 0; g.cells.forEach((x, i) => { if (x?.s === s && x.n === t) best = Math.max(best, around(i).filter((j) => !g.cells[j]).length); }); return t + (best ? 0.5 + best * 0.1 : 0); };
export const material = (g, side) => reachOf(g, side) - reachOf(g, 1 - side);
export const view = (g) => ({
  w: N, h: N, grid: 'paper', noflip: true, last: g.last, cells: g.cells.map((x) => (x ? { k: 'num', t: String(x.n), s: x.s } : null)),
  sideNames: SIDES.map((x, s) => `${x}, cao nhất ${top(g, s)}`),
  hint: 'Chạm một số của bạn rồi chạm ô trống bên cạnh.', note: 'Số mới lớn hơn số bạn chọn 1 đơn vị. Đầy bàn thì ai có số lớn nhất thắng.',
});
