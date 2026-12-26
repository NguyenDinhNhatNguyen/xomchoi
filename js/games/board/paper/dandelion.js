// Bồ công anh, rules BC1-BC4 in docs/paper-rules.md. 6x6 or 5x5 (g.n), cells hold 1 = flower, 2 = seed. Side 0 plants, side 1 is the wind.
import { cellName } from '../coords.js';
export const id = 'dandelion', name = 'Bồ công anh', SIDES = ['Bồ công anh', 'Gió'];
export const MODES = [['standard', 'Bàn 6x6'], ['small', 'Bàn 5x5, dễ hơn cho Bồ công anh']];
const ROUNDS = 7;
// key: [row step, col step, label]
export const WIND = { N: [-1, 0, 'Lên ↑'], NE: [-1, 1, 'Lên phải ↗'], E: [0, 1, 'Phải →'], SE: [1, 1, 'Xuống phải ↘'], S: [1, 0, 'Xuống ↓'], SW: [1, -1, 'Xuống trái ↙'], W: [0, -1, 'Trái ←'], NW: [-1, -1, 'Lên trái ↖'] };

// The rim square a wind points to, so the board and the move list can name it.
const rim = (n, [dr, dc]) => { const at = (d) => (d < 0 ? 0 : d > 0 ? n - 1 : Math.floor((n - 1) / 2)); return at(dr) * n + at(dc); };

export const create = (opts = {}) => { const n = opts.mode === 'small' ? 5 : 6; return { n, cells: Array(n * n).fill(null), used: [], turn: 0, last: null }; };
export function end(g) {
  if (g.cells.every((x) => x != null)) return { winner: 0, reason: 'covered' };
  return g.used.length >= ROUNDS ? { winner: 1, reason: 'gaps' } : null;
}
export const toMove = (g) => (end(g) ? [] : [g.turn]);
export function moves(g, side) {
  if (side !== g.turn || end(g)) return [];
  if (side === 0) return g.cells.flatMap((x, i) => (x == null ? [{ key: String(i), from: null, to: i }] : []));
  return Object.entries(WIND).filter(([k]) => !g.used.includes(k)).map(([key, w]) => ({ key, from: null, to: rim(g.n, w), label: w[2], button: true, ask: true }));
}
function blow(cells, [dr, dc]) {
  const out = [...cells], N = Math.sqrt(cells.length);
  cells.forEach((x, i) => {
    if (x !== 1) return;
    for (let r = Math.floor(i / N) + dr, c = (i % N) + dc; r >= 0 && c >= 0 && r < N && c < N; r += dr, c += dc) out[r * N + c] ??= 2;
  });
  return out;
}
export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  if (side === 1) return { g: { ...g, cells: blow(g.cells, WIND[key]), used: [...g.used, key], turn: 0, last: null }, cap: false, check: false, text: `Gió thổi ${m.label.toLowerCase()} về phía ${cellName(m.to, g.n, g.n)}` };
  const cells = [...g.cells];
  cells[m.to] = 1;
  return { g: { ...g, cells, turn: 1, last: { from: null, to: m.to } }, cap: false, check: false, text: `Trồng hoa ở ${cellName(m.to, g.n, g.n)}` };
}
// For the bot: squares covered now, and how many more each wind still unused would cover.
export const material = (g, side) => {
  const full = (c) => c.filter((x) => x != null).length;
  let n = 3 * full(g.cells);
  for (const [k, w] of Object.entries(WIND)) if (!g.used.includes(k)) n += full(blow(g.cells, w)) - full(g.cells);
  return side === 0 ? n : -n;
};
export const view = (g) => ({
  w: g.n, h: g.n, grid: 'paper', noflip: true, last: g.last, cells: g.cells.map((x) => (x == null ? null : { k: x === 1 ? 'flower' : 'seed', s: 0 })),
  sideNames: [SIDES[0], `${SIDES[1]}, vòng ${Math.min(ROUNDS, g.used.length + 1)}/${ROUNDS}`],
  hint: g.turn === 0 ? 'Chạm một ô trống để trồng hoa.' : 'Chọn một hướng gió chưa dùng.',
  note: `Gió thổi hạt từ mọi bông hoa tới tận mép bàn, mỗi hướng chỉ dùng một lần. Phủ kín bàn trong 7 vòng thì Bồ công anh thắng.${g.used.length ? ` Hướng đã dùng: ${g.used.map((k) => WIND[k][2]).join(', ')}.` : ''}`,
});
