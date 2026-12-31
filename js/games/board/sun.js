// Cờ Mặt Trời (Ninh Quang Trường), rules MT1-MT7 in docs/board-rules.md. i = y * 7 + x, y = 0 is side 1's back row.
import { cellName } from './coords.js';
export const id = 'sun', name = 'Cờ Mặt Trời', SIDES = ['Đỏ', 'Đen'];
export const W = 7, LIMIT = 200;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const at = (i) => cellName(i, W, W), nameOf = (n) => (n ? `quân ${n} chấm` : 'Mặt Trời');
const posKey = (g) => g.turn + g.cells.map((c) => (c ? (c.s ? 'sabcd' : 'SABCD')[c.n] : '.')).join('');

// S is the sun, A-D have 1-4 dots; upper case is side 0.
export function parse(rows, turn = 0) {
  const cells = rows.flatMap((row) => [...row].flatMap((ch) => (/\d/.test(ch) ? Array(+ch).fill(null) : [{ s: ch < 'a' ? 0 : 1, n: 'sabcd'.indexOf(ch.toLowerCase()) }])));
  if (cells.length !== W * W) throw new Error('bad position');
  const g = { cells, turn, ply: 0, last: null, hist: [] };
  g.hist.push(posKey(g));
  return g;
}
export const create = () => parse(['dcbsbcd', 'abcdcba', '7', '7', '7', 'ABCDCBA', 'DCBSBCD']); // MT2

const reach = (g, i) => { // MT3: exactly as many squares as dots, over anything
  const c = g.cells[i], n = c.n || 1;
  return DIRS.map(([a, b]) => [(i % W) + a * n, Math.floor(i / W) + b * n]).filter(([x, y]) => x >= 0 && y >= 0 && x < W && y < W).map(([x, y]) => y * W + x).filter((to) => g.cells[to]?.s !== c.s);
};
export const list = (g, side) => g.cells.flatMap((c, i) => (c?.s === side ? reach(g, i).map((to) => ({ key: `${i}-${to}`, from: i, to, cap: !!g.cells[to] })) : []));
const sunAt = (g, s) => g.cells.findIndex((c) => c && c.s === s && !c.n);
const hit = (g, s) => { const k = sunAt(g, s); return k >= 0 && g.cells.some((c, i) => c?.s === 1 - s && reach(g, i).includes(k)); };
export const total = (g, s) => g.cells.reduce((n, c) => n + (c?.s === s ? c.n : 0), 0);

export const toMove = (g) => (end(g) ? [] : [g.turn]);
export const moves = (g, side) => (side !== g.turn || end(g, true) ? [] : list(g, side));
export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const cells = [...g.cells], c = cells[m.from], t = cells[m.to];
  cells[m.to] = c; cells[m.from] = null;
  const s = { ...g, cells, turn: 1 - side, ply: g.ply + 1, last: { from: m.from, to: m.to } };
  s.hist = t ? [posKey(s)] : [...g.hist, posKey(s)];
  return { g: s, cap: !!t, check: hit(s, 1 - side), text: `${nameOf(c.n)} ${at(m.from)} → ${at(m.to)}${t ? `, ăn ${nameOf(t.n)}` : ''}` };
}
export function end(g, quick = false) {
  for (const s of [0, 1]) if (sunAt(g, s) < 0) return { winner: 1 - s, reason: 'sun' }; // MT4
  if (g.ply >= LIMIT) { const [a, b] = [total(g, 0), total(g, 1)]; return { winner: a === b ? null : a > b ? 0 : 1, reason: 'count' }; } // MT5
  if (g.hist.filter((k) => k === g.hist.at(-1)).length >= 3) return { winner: null, reason: 'repeat' }; // MT6
  return !quick && !list(g, g.turn).length ? { winner: 1 - g.turn, reason: 'nomoves' } : null; // MT7
}
export const material = (g, side) => total(g, side) - total(g, 1 - side) + 0.6 * g.cells.reduce((n, c) => n + (c ? (c.s === side ? 1 : -1) : 0), 0);
export const view = (g) => ({
  w: W, h: W, grid: 'sun', cells: g.cells.map((c) => (c ? { t: String(c.n), s: c.s } : null)), last: g.last, check: hit(g, g.turn) ? sunAt(g, g.turn) : null,
  sideNames: SIDES.map((n, s) => `${n}, còn ${total(g, s)} chấm`), outcome: `Số chấm còn lại: ${SIDES[0]} ${total(g, 0)}, ${SIDES[1]} ${total(g, 1)}.`,
  note: g.ply >= LIMIT - 30 ? `Còn ${LIMIT - g.ply} nước nữa là đếm chấm.` : 'Quân có mấy chấm thì đi đúng bấy nhiêu ô, thẳng hoặc chéo, nhảy qua đầu quân khác. Mặt Trời đi 1 ô.',
});
