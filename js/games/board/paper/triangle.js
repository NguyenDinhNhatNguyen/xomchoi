// Né tam giác, rules NT1-NT3 in docs/paper-rules.md. Six dots 0-5 around a circle, edge key 'a-b' with a < b.
export const id = 'triangle', name = 'Né tam giác', SIDES = ['Xanh', 'Đỏ'];
export const MODES = [['standard', '6 đinh'], ['big', '8 đinh, ván dài hơn']];
const DOT = 'ABCDEFGH', E = {}, T = {};
for (const n of [6, 8]) {
  E[n] = []; T[n] = [];
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { E[n].push(`${a}-${b}`); for (let c = b + 1; c < n; c++) T[n].push([`${a}-${b}`, `${b}-${c}`, `${a}-${c}`]); }
}

export const create = (opts = {}) => ({ n: opts.mode === 'big' ? 8 : 6, edges: {}, turn: 0, last: null });
const closed = (g) => T[g.n].find((t) => g.edges[t[0]] != null && t.every((e) => g.edges[e] === g.edges[t[0]]));
export const end = (g) => { const t = closed(g); return t ? { winner: 1 - g.edges[t[0]], reason: 'triangle' } : null; }; // with six dots or more someone always closes one
export const toMove = (g) => (end(g) ? [] : [g.turn]);
export const quick = (g, side) => (side !== g.turn || end(g) ? [] : E[g.n].filter((e) => g.edges[e] == null).map((key) => ({ key, from: +key[0], to: +key[2] })));
export const moves = (g, side) => quick(g, side).flatMap((m) => [m, { ...m, from: m.to, to: m.from }]); // either dot may be tapped first
export function apply(g, side, key) {
  const m = quick(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  return { g: { ...g, edges: { ...g.edges, [key]: side }, turn: 1 - side, last: key }, cap: false, check: false, text: `${SIDES[side]} nối ${DOT[m.from]} với ${DOT[m.to]}` };
}
// For the bot: free lines a side could still draw without closing its own triangle.
const safe = (g, s) => E[g.n].filter((e) => g.edges[e] == null && !T[g.n].some((t) => t.includes(e) && t.every((x) => x === e || g.edges[x] === s))).length;
export const material = (g, side) => safe(g, side) - safe(g, 1 - side);
export const view = (g) => ({
  w: g.n, h: 1, grid: 'paper', shape: 'ring', noflip: true, last: null, cells: Array(g.n).fill(null),
  lines: Object.entries(g.edges).map(([e, s]) => ({ a: +e[0], b: +e[2], s, bold: closed(g)?.includes(e) || g.last === e })),
  hint: 'Chạm hai cái đinh để căng dây.', note: 'Ai tạo ra tam giác có cả 3 cạnh màu của mình trước thì thua. Chỉ tính tam giác có đỉnh là các đinh.',
});
