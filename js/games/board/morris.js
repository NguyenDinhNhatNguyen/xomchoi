// Cờ chín quân, rules CQ1-CQ8 in docs/board-rules.md. The 24 points sit on a 7x7 grid, i = row * 7 + col.
// Cờ ba quân (CQ7) is the same family on a 3x3 grid: its state carries `three`.
export const id = 'morris';
export const name = 'Cờ chín quân';
export const SIDES = ['Trắng', 'Đen'];
export const MODES = [['nine', 'Cờ chín quân'], ['three', 'Cờ ba quân (9 điểm)']];
const N = 7, QUIET = 50; // CQ6 (mình tự quyết)
const at = (r, c) => r * N + c;
// the three squares, each listed clockwise from its top-left corner
const RINGS = [0, 1, 2].map((k) => {
  const a = k, b = 3, z = 6 - k;
  return [at(a, a), at(a, b), at(a, z), at(b, z), at(z, z), at(z, b), at(z, a), at(b, a)];
});
export const POINTS = RINGS.flat();
const ADJ = new Map(POINTS.map((p) => [p, []]));
const link = (a, b) => { ADJ.get(a).push(b); ADJ.get(b).push(a); };
for (const ring of RINGS) ring.forEach((p, i) => link(p, ring[(i + 1) % 8]));
for (const i of [1, 3, 5, 7]) { link(RINGS[0][i], RINGS[1][i]); link(RINGS[1][i], RINGS[2][i]); }
export const MILLS = [
  ...RINGS.flatMap((ring) => [0, 2, 4, 6].map((i) => [ring[i], ring[i + 1], ring[(i + 2) % 8]])),
  ...[1, 3, 5, 7].map((i) => RINGS.map((ring) => ring[i])),
];

// ---------- cờ ba quân ----------
const LINES3 = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]], HOME3 = [2, 0]; // HOME3: index of each side's starting row
const ADJ3 = [[1, 3, 4], [0, 2, 4], [1, 5, 4], [0, 6, 4], [0, 1, 2, 3, 5, 6, 7, 8], [2, 8, 4], [3, 7, 4], [6, 8, 4], [5, 7, 4]];
const row3 = (g, s) => LINES3.find((l, k) => k !== HOME3[s] && l.every((p) => g.cells[p] === s));
const key3 = (g) => g.turn + g.cells.map((x) => x ?? '.').join('');
const steps3 = (g, s) => g.cells.flatMap((x, a) => (x === s ? ADJ3[a].filter((b) => g.cells[b] == null).map((b) => ({ key: `${a}-${b}`, from: a, to: b, cap: false })) : []));
function end3(g) {
  for (const s of [0, 1]) if (row3(g, s)) return { winner: s, reason: 'three' };
  if (g.hist.filter((k) => k === g.hist.at(-1)).length >= 3) return { winner: null, reason: 'repeat' }; // CQ8
  return steps3(g, g.turn).length ? null : { winner: 1 - g.turn, reason: 'nomoves' };
}

export function create(opts = {}) {
  if (opts.mode === 'three') { const g = { three: true, cells: [1, 1, 1, null, null, null, 0, 0, 0], hand: [0, 0], turn: 0, last: null, hist: [] }; g.hist.push(key3(g)); return g; }
  return { cells: Array(N * N).fill(null), hand: [9, 9], turn: 0, take: false, quiet: 0, last: null };
}

const onBoard = (g, s) => POINTS.filter((p) => g.cells[p] === s);
const left = (g, s) => onBoard(g, s).length + g.hand[s];
const inMill = (g, p) => MILLS.some((m) => m.includes(p) && m.every((q) => g.cells[q] === g.cells[p]));
const makesMill = (g, p, s) => MILLS.some((m) => m.includes(p) && m.every((q) => q === p || g.cells[q] === s));
export const toMove = (g) => (end(g) ? [] : [g.turn]);

export function moves(g, side) {
  if (g.turn !== side || end(g)) return [];
  if (g.three) return steps3(g, side);
  if (g.take) { // CQ4
    const theirs = onBoard(g, 1 - side), free = theirs.filter((p) => !inMill(g, p));
    return (free.length ? free : theirs).map((p) => ({ key: `x${p}`, from: null, to: p, cap: true }));
  }
  const empty = POINTS.filter((p) => g.cells[p] == null);
  if (g.hand[side] > 0) return empty.map((p) => ({ key: `p${p}`, from: null, to: p, cap: makesMill(g, p, side) })); // CQ2
  const fly = onBoard(g, side).length === 3; // CQ3
  return onBoard(g, side).flatMap((a) => (fly ? empty : ADJ.get(a).filter((b) => g.cells[b] == null))
    .map((b) => {
      const cells = [...g.cells]; cells[a] = null;
      return { key: `${a}-${b}`, from: a, to: b, cap: makesMill({ cells }, b, side) };
    }));
}

const label = (p, n = N) => `${String.fromCharCode(97 + (p % n))}${n - Math.floor(p / n)}`;
export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  if (g.three) {
    const n = { ...g, cells: [...g.cells], turn: 1 - side, last: { from: m.from, to: m.to } };
    n.cells[m.from] = null; n.cells[m.to] = side; n.hist = [...g.hist, key3(n)];
    return { g: n, cap: false, check: false, text: `${SIDES[side]} ${label(m.from, 3)} → ${label(m.to, 3)}` };
  }
  const s = { ...g, cells: [...g.cells], hand: [...g.hand] };
  if (g.take) {
    s.cells[m.to] = null;
    Object.assign(s, { take: false, turn: 1 - side, quiet: 0, last: { from: null, to: m.to } });
    return { g: s, cap: true, check: false, text: `${SIDES[side]} bắt quân ở ${label(m.to)}` };
  }
  if (m.from != null) s.cells[m.from] = null; else s.hand[side]--;
  s.cells[m.to] = side;
  s.last = { from: m.from, to: m.to };
  const mill = makesMill(s, m.to, side) && left(s, 1 - side) > 0 && onBoard(s, 1 - side).length > 0;
  Object.assign(s, mill ? { take: true } : { turn: 1 - side, quiet: g.quiet + 1 });
  const where = m.from == null ? `đặt ${label(m.to)}` : `${label(m.from)} → ${label(m.to)}`;
  return { g: s, cap: false, check: false, text: `${SIDES[side]} ${where}${mill ? ', thành hàng 3' : ''}` };
}

export function end(g) {
  if (g.three) return end3(g);
  for (const s of [0, 1]) if (left(g, s) < 3) return { winner: 1 - s, reason: 'wiped' }; // CQ5
  if (g.quiet >= QUIET) return { winner: null, reason: 'quiet' };
  if (!g.take && g.hand[g.turn] === 0) {
    const fly = onBoard(g, g.turn).length === 3;
    if (!fly && !onBoard(g, g.turn).some((a) => ADJ.get(a).some((b) => g.cells[b] == null))) return { winner: 1 - g.turn, reason: 'nomoves' };
  }
  return null;
}

const EDGES = [...ADJ].flatMap(([a, bs]) => bs.filter((b) => b > a).map((b) => [a, b, 'bline']));
const EDGES3 = ADJ3.flatMap((bs, a) => bs.filter((b) => b > a).map((b) => [a, b, 'bline']));
export function view(g) {
  if (g.three) return { w: 3, h: 3, grid: 'morris', edges: EDGES3, dots: [0, 1, 2, 3, 4, 5, 6, 7, 8], cells: g.cells.map((x) => (x == null ? null : { t: '', s: x })), last: g.last, mark: row3(g, 0) ?? row3(g, 1) ?? null, note: 'Đi một quân theo đường kẻ sang điểm trống kề bên. Xếp 3 quân thẳng hàng là thắng, hàng xuất phát của mình không tính.' };
  const terrain = Array(N * N).fill('void');
  for (const p of POINTS) terrain[p] = null;
  return {
    w: N, h: N, grid: 'morris', edges: EDGES, dots: POINTS, terrain,
    cells: g.cells.map((x) => (x == null ? null : { t: '', s: x })), last: g.last, reserve: g.hand,
    note: g.take ? 'Thành hàng 3: chọn một quân của đối thủ để bắt.'
      : `Quân chưa đặt: Trắng ${g.hand[0]}, Đen ${g.hand[1]}. Xếp 3 quân thẳng hàng thì bắt 1 quân. Còn 3 quân thì được bay.`,
  };
}
