// Chuỗi số, rules CS1-CS5 in docs/paper-rules.md. 6x6, cells hold { s: side, n: number }.
import { cellName } from '../coords.js';
export const id = 'chain', name = 'Chuỗi số', SIDES = ['Xanh', 'Đỏ'];
export const RULES = [['sum', 'Tính tổng tất cả các số của mình để phân thắng thua (bình thường là so số lớn nhất)', false]];
export const MODES = [['standard', 'Bàn 6x6'], ['big', 'Bàn 8x8, ván dài hơn']];
const around = (N, i) => { const r = Math.floor(i / N), c = i % N, out = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if ((a || b) && r + a >= 0 && r + a < N && c + b >= 0 && c + b < N) out.push((r + a) * N + c + b); return out; };
const ways = (g, s) => g.cells.flatMap((x, from) => (x?.s === s ? around(g.w, from).filter((to) => !g.cells[to]).map((to) => ({ key: `${from}-${to}`, from, to })) : []));
const top = (g, s) => Math.max(...g.cells.map((x) => (x?.s === s ? x.n : 0)));
const total = (g, s) => g.cells.reduce((n, x) => n + (x?.s === s ? x.n : 0), 0);

export function create(opts = {}) {
  const w = opts.mode === 'big' ? 8 : 6, cells = Array(w * w).fill(null), z = w * w - 1, d = w + 1;
  [[0, d, 2 * d], [z, z - d, z - 2 * d]].forEach((l, s) => l.forEach((i, k) => { cells[i] = { s, n: k + 1 }; }));
  return { w, cells, from: { [d]: 0, [2 * d]: d, [z - d]: z, [z - 2 * d]: z - d }, sum: !!opts.rules?.sum, turn: 0, last: null };
}
export function end(g) {
  if (ways(g, 0).length || ways(g, 1).length) return null;
  const [a, b] = [0, 1].map((s) => (g.sum ? total : top)(g, s));
  return a === b ? { winner: null, reason: 'tie' } : { winner: a > b ? 0 : 1, reason: g.sum ? 'sum' : 'highest' };
}
export const toMove = (g) => (end(g) ? [] : [g.turn]);
export const moves = (g, side) => (side === g.turn ? ways(g, side) : []);
export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const n = g.cells[m.from].n + 1, cells = [...g.cells];
  cells[m.to] = { s: side, n };
  const s = { ...g, cells, from: { ...g.from, [m.to]: m.from }, turn: 1 - side, last: { from: null, to: m.to } };
  if (!ways(s, 1 - side).length) s.turn = side; // CS5
  return { g: s, cap: false, check: false, text: `${SIDES[side]} viết ${n} vào ${cellName(m.to, g.w, g.w)}, nối từ ${cellName(m.from, g.w, g.w)}` };
}
// For the bot: the highest number, and empty squares next to it.
const reachOf = (g, s) => { const t = top(g, s); let best = 0; g.cells.forEach((x, i) => { if (x?.s === s && x.n === t) best = Math.max(best, around(g.w, i).filter((j) => !g.cells[j]).length); }); return t + (best ? 0.5 + best * 0.1 : 0); };
export const material = (g, side) => (g.sum ? 0.3 * (total(g, side) - total(g, 1 - side)) : 0) + reachOf(g, side) - reachOf(g, 1 - side);
export const view = (g) => ({
  w: g.w, h: g.w, grid: 'paper', noflip: true, last: g.last, cells: g.cells.map((x) => (x ? { k: 'num', t: String(x.n), s: x.s } : null)),
  sideNames: SIDES.map((x, s) => `${x}, ${g.sum ? `tổng ${total(g, s)}` : `cao nhất ${top(g, s)}`}`),
  links: Object.entries(g.from).map(([b, a]) => ({ a, b: +b, s: g.cells[b]?.s })),
  hint: 'Chạm một số của bạn rồi chạm ô trống bên cạnh.', note: `Số mới lớn hơn số bạn chọn 1 đơn vị. Hết chỗ viết thì ai có ${g.sum ? 'tổng các số lớn hơn' : 'số lớn nhất'} thắng.`,
});
