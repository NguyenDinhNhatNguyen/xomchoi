// Gạch que, rules GQ1-GQ4 in docs/paper-rules.md. Rows of 1, 3, 5, 7 sticks drawn centred on a board 7 wide, 4 high.
export const id = 'sticks', name = 'Gạch que', SIDES = ['Xanh', 'Đỏ'];
export const MODES = [['standard', '4 hàng: 1, 3, 5, 7 que'], ['big', '5 hàng: 1, 3, 5, 7, 9 que']];
export const RULES = [['last', 'Lấy que cuối cùng thì thắng (bình thường là thua)', false]];
const at = (w, r, k) => r * w + (w - 1) / 2 - r + k;

export const create = (opts = {}) => { const rows = opts.mode === 'big' ? [1, 3, 5, 7, 9] : [1, 3, 5, 7], w = rows.at(-1); return { w, rows, struck: Array(w * rows.length).fill(null), last1: !!opts.rules?.last, turn: 0, last: null }; };
export const end = (g) => (g.rows.some((n) => n) ? null : { winner: g.last1 ? 1 - g.turn : g.turn, reason: 'laststick' });
export const toMove = (g) => (end(g) ? [] : [g.turn]);
// Tapping a stick strikes it and every stick after it in the row, so each stick stands for one count.
export const moves = (g, side) => (side !== g.turn ? [] : g.rows.flatMap((n, r) => Array.from({ length: n }, (_, k) => ({ key: `${r}-${n - k}`, from: null, to: at(g.w, r, k), ask: true, label: `Lấy ${n - k} que ở hàng ${r + 1}` }))));
export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const [r, k] = key.split('-').map(Number), rows = [...g.rows], struck = [...g.struck];
  for (let j = 0; j < k; j++) struck[m.to + j] = side;
  rows[r] -= k;
  return { g: { ...g, rows, struck, took: { r, k, s: side }, turn: 1 - side, last: { from: null, to: m.to } }, cap: false, check: false, text: `${SIDES[side]} lấy ${k} que ở hàng ${r + 1}, còn ${rows.reduce((a, b) => a + b)} que` };
}
// For the bot: the known answer, but only near the end, so a careful player can still get ahead early on.
export function material(g, side) {
  if (g.rows.reduce((a, b) => a + b) > 9) return 0;
  const x = g.rows.reduce((a, b) => a ^ b, 0), ones = g.rows.every((n) => n <= 1), win = ones && !g.last1 ? x === 0 : x !== 0;
  return win === (g.turn === side) ? 1 : -1;
}
export const view = (g) => ({
  w: g.w, h: g.rows.length, grid: 'paper', plain: true, noflip: true, last: null,
  skip: g.struck.map((_, i) => Math.abs((i % g.w) - (g.w - 1) / 2) > Math.floor(i / g.w)),
  cells: g.struck.map((s, i) => (Math.abs((i % g.w) - (g.w - 1) / 2) > Math.floor(i / g.w) ? null : { k: 'stick', s: 'x', by: s })),
  rows: g.rows, took: g.took ?? null,
  hint: 'Chạm từng que muốn lấy trong cùng một hàng, rồi bấm nút Lấy.', note: `Mỗi lượt lấy bao nhiêu que cũng được nhưng chỉ trong một hàng. Ai lấy que cuối cùng thì ${g.last1 ? 'thắng' : 'thua'}.`,
});
