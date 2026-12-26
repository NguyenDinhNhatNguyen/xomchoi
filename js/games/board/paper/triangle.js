// Né tam giác, rules NT1-NT3 in docs/paper-rules.md. Six dots 0-5 around a circle, edge key 'a-b' with a < b.
export const id = 'triangle', name = 'Né tam giác', SIDES = ['Xanh', 'Đỏ'];
const DOT = 'ABCDEF', EDGES = [];
for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) EDGES.push(`${a}-${b}`);
const TRI = [];
for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) for (let c = b + 1; c < 6; c++) TRI.push([`${a}-${b}`, `${b}-${c}`, `${a}-${c}`]);

export const create = () => ({ edges: {}, turn: 0, last: null });
const closed = (g) => TRI.find((t) => g.edges[t[0]] != null && t.every((e) => g.edges[e] === g.edges[t[0]]));
export const end = (g) => { const t = closed(g); return t ? { winner: 1 - g.edges[t[0]], reason: 'triangle' } : null; }; // with six dots someone always closes one
export const toMove = (g) => (end(g) ? [] : [g.turn]);
export const quick = (g, side) => (side !== g.turn || end(g) ? [] : EDGES.filter((e) => g.edges[e] == null).map((key) => ({ key, from: +key[0], to: +key[2] })));
export const moves = (g, side) => quick(g, side).flatMap((m) => [m, { ...m, from: m.to, to: m.from }]); // either dot may be tapped first
export function apply(g, side, key) {
  const m = quick(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  return { g: { edges: { ...g.edges, [key]: side }, turn: 1 - side, last: key }, cap: false, check: false, text: `${SIDES[side]} nối ${DOT[m.from]} với ${DOT[m.to]}` };
}
// For the bot: free lines a side could still draw without closing its own triangle.
const safe = (g, s) => EDGES.filter((e) => g.edges[e] == null && !TRI.some((t) => t.includes(e) && t.every((x) => x === e || g.edges[x] === s))).length;
export const material = (g, side) => safe(g, side) - safe(g, 1 - side);
export const view = (g) => ({
  w: 6, h: 1, grid: 'paper', shape: 'ring', noflip: true, last: null, cells: Array(6).fill(null),
  lines: Object.entries(g.edges).map(([e, s]) => ({ a: +e[0], b: +e[2], s, bold: closed(g)?.includes(e) || g.last === e })),
  hint: 'Chạm hai chấm để nối chúng.', note: 'Ai tạo ra tam giác có cả 3 cạnh màu của mình trước thì thua. Chỉ tính tam giác có đỉnh là các chấm.',
});
