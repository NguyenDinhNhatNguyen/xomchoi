// Truy đuổi quân mã, rules QM1-QM4 in docs/paper-rules.md. 8x8, i = row * 8 + col. Squares left behind are gone for both.
import { cellName } from '../coords.js';
export const id = 'knights', name = 'Truy đuổi quân mã', SIDES = ['Xanh', 'Đỏ'];
const JUMP = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const reach = (g, from) => JUMP.map(([a, b]) => [(from >> 3) + a, (from % 8) + b]).filter(([r, c]) => r >= 0 && c >= 0 && r < 8 && c < 8 && !g.gone[r * 8 + c]).map(([r, c]) => r * 8 + c);

export const create = () => ({ at: [56, 7], gone: Array(64).fill(false), turn: 0, last: null });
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
  return { g: { at, gone, turn: 1 - side, last: { from: m.from, to: m.to } }, cap: m.cap, check: false, text: `${SIDES[side]} ${cellName(m.from, 8, 8)}-${cellName(m.to, 8, 8)}${m.cap ? ', bắt được mã kia' : ''}` };
}
export const material = (g, side) => reach(g, g.at[side]).length - reach(g, g.at[1 - side]).length;
export const view = (g) => ({
  w: 8, h: 8, grid: 'paper', noflip: true, last: g.last, cells: g.gone.map((x, i) => (i === g.at[0] ? { k: 'knight', s: 0 } : i === g.at[1] ? { k: 'knight', s: 1 } : x ? { k: 'cross', s: 'x' } : null)),
  hint: 'Chạm quân mã của bạn rồi chạm ô sáng.', note: 'Ô vừa rời đi bị gạch bỏ, không ai vào lại được. Bắt được mã kia, hoặc làm bên kia hết nước đi, là thắng.',
});
