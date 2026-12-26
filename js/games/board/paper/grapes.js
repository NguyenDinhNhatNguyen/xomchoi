// Chùm nho, rules CN1-CN4 in docs/paper-rules.md. Row r of an upside-down triangle holds n - r grapes, i = row * n + col.
import { cellName } from '../coords.js';
export const id = 'grapes', name = 'Chùm nho', SIDES = ['Xanh', 'Đỏ'];
export const MODES = [['standard', '21 quả'], ['small', 'Chùm nhỏ 15 quả'], ['big', 'Chùm to 28 quả']];
const real = (n, r, c) => r >= 0 && c >= 0 && r < n && c < n - r;
const touch = (n, i) => { const r = Math.floor(i / n), c = i % n; return [[r, c - 1], [r, c + 1], [r - 1, c], [r - 1, c + 1], [r + 1, c], [r + 1, c - 1]].filter(([y, x]) => real(n, y, x)).map(([y, x]) => y * n + x); };
const free = (g, i) => !g.at.includes(i) && !g.gone.includes(i);
const steps = (g, s, from = g.at[s]) => touch(g.n, from).filter((i) => free(g, i));

export const create = (opts = {}) => ({ n: { small: 5, big: 7 }[opts.mode] ?? 6, at: [null, null], gone: [], turn: 0, last: null });
const placing = (g) => g.at[1] == null;
export const end = (g) => (placing(g) || steps(g, g.turn).length ? null : { winner: 1 - g.turn, reason: 'nomoves' });
export const toMove = (g) => (end(g) ? [] : [g.turn]);
export function moves(g, side) {
  if (side !== g.turn || end(g)) return [];
  if (placing(g)) return Array.from({ length: g.n * g.n }, (_, i) => i).filter((i) => real(g.n, Math.floor(i / g.n), i % g.n) && free(g, i)).map((i) => ({ key: String(i), from: null, to: i }));
  return steps(g, side).map((to) => ({ key: `${g.at[side]}-${to}`, from: g.at[side], to }));
}
export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const at = [...g.at], nm = (i) => cellName(i, g.n, g.n);
  at[side] = m.to;
  if (m.from == null) return { g: { ...g, at, turn: 1, last: { from: null, to: m.to } }, cap: false, check: false, text: `${SIDES[side]} đứng ở ${nm(m.to)}` }; // CN2: the second to choose also moves first
  return { g: { ...g, at, gone: [...g.gone, m.from], turn: 1 - side, last: { from: m.from, to: m.to } }, cap: false, check: false, text: `${SIDES[side]} ${nm(m.from)}-${nm(m.to)}` };
}
// For the bot: grapes each side reaches sooner than the other, plus steps open right now.
export function material(g, side) {
  if (placing(g)) return 0;
  const dist = [0, 1].map((s) => { const d = new Map([[g.at[s], 0]]), q = [g.at[s]]; while (q.length) { const i = q.shift(); for (const j of steps(g, s, i)) if (!d.has(j)) { d.set(j, d.get(i) + 1); q.push(j); } } return d; });
  let n = 0;
  for (const [i, d] of dist[side]) if (d < (dist[1 - side].get(i) ?? 99)) n++;
  for (const [i, d] of dist[1 - side]) if (d < (dist[side].get(i) ?? 99)) n--;
  return n + 0.3 * (steps(g, side).length - steps(g, 1 - side).length);
}
export const view = (g) => ({
  w: g.n, h: g.n, grid: 'paper', shape: 'bunch', noflip: true, last: g.last,
  skip: Array.from({ length: g.n * g.n }, (_, i) => !real(g.n, Math.floor(i / g.n), i % g.n)),
  cells: Array.from({ length: g.n * g.n }, (_, i) => (g.at.includes(i) ? { k: 'pawn', s: g.at.indexOf(i) } : g.gone.includes(i) ? { k: 'juice', s: 'x' } : null)),
  hint: placing(g) ? 'Chạm một quả nho để đứng vào.' : 'Chạm quả bạn đang đứng rồi chạm quả sáng bên cạnh.',
  note: 'Quả vừa rời đi bị tô kín, không ai vào lại được. Tới lượt mà hết chỗ đi thì thua.',
});
