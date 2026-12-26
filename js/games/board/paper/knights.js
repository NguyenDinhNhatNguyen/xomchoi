// Truy đuổi quân mã, rules QM1-QM4 in docs/paper-rules.md. 8x8, i = row * 8 + col. Squares left behind are gone for both.
import { cellName } from '../coords.js';
export const id = 'knights', name = 'Truy đuổi quân mã', SIDES = ['Trắng', 'Đen'];
export const MODES = [['standard', 'Bàn 8x8'], ['long', 'Bàn 10x10, không bắt quân, hết đường mới thua']];
const JUMP = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const reach = (g, from) => JUMP.map(([a, b]) => [Math.floor(from / g.n) + a, (from % g.n) + b]).filter(([r, c]) => r >= 0 && c >= 0 && r < g.n && c < g.n).map(([r, c]) => r * g.n + c).filter((i) => !g.gone[i] && !(g.n === 10 && g.at.includes(i)));

export const create = (opts = {}) => (opts.mode === 'long' ? { n: 10, at: [90, 9], gone: Array(100).fill(false), turn: 0, last: null } : { n: 8, at: [56, 7], gone: Array(64).fill(false), turn: 0, last: null });
export function end(g) {
  if (g.at[0] === g.at[1]) return { winner: 1 - g.turn, reason: 'caught' };
  return reach(g, g.at[g.turn]).length ? null : { winner: 1 - g.turn, reason: 'nomoves' };
}
export const toMove = (g) => (end(g) ? [] : [g.turn]);
export const moves = (g, side) => (side !== g.turn || end(g) ? [] : reach(g, g.at[side]).map((to) => ({ key: `${g.at[side]}-${to}`, from: g.at[side], to, cap: to === g.at[1 - side] })));
export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const gone = [...g.gone], at = [...g.at];
  gone[m.from] = true; at[side] = m.to;
  return { g: { ...g, at, gone, turn: 1 - side, last: { from: m.from, to: m.to } }, cap: m.cap, check: false, text: `${SIDES[side]} ${cellName(m.from, g.n, g.n)}-${cellName(m.to, g.n, g.n)}${m.cap ? ', bắt được mã kia' : ''}` };
}
export const material = (g, side) => reach(g, g.at[side]).length - reach(g, g.at[1 - side]).length;
export const view = (g) => ({
  w: g.n, h: g.n, grid: 'paper', noflip: true, last: g.last, cells: g.gone.map((x, i) => (i === g.at[0] ? { k: 'knight', s: 0 } : i === g.at[1] ? { k: 'knight', s: 1 } : x ? { k: 'cross', s: 'x' } : null)),
  hint: 'Chạm một ô có chấm để nhảy tới.', note: `Ô vừa rời đi bị gạch bỏ, không ai vào lại được. ${g.n === 10 ? 'Không được nhảy trúng mã kia. Ai hết nước đi trước thì thua' : 'Bắt được mã kia, hoặc làm bên kia hết nước đi, là thắng'}.`,
});
