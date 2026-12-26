// Bắc cầu, rules BA1-BA4 in docs/paper-rules.md. A map of 45 regions, new for every game. Key 'a-b-c': b is the middle region.
export const id = 'bridges', name = 'Bắc cầu', SIDES = ['Xanh', 'Đỏ'];
export const W = 340, H = 360;
export const MODES = [['standard', 'Bản đồ 45 vùng'], ['big', 'Bản đồ 70 vùng, ván dài hơn']];
const EDGE = 7; // regions must share at least this much border: touching at a corner is not next to each other
const cut = (poly, p, q, j) => { // keep the part of poly nearer to p than to q; the new border remembers region j
  const out = [], side = ([x, y]) => (x - p[0]) ** 2 + (y - p[1]) ** 2 - (x - q[0]) ** 2 - (y - q[1]) ** 2;
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length], da = side(a), db = side(b), mid = () => { const t = da / (da - db); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
    if (da <= 0) out.push(a);
    if (da <= 0 && db > 0) out.push([...mid(), j]);
    if (da > 0 && db <= 0) out.push([...mid(), a[2]]);
  });
  return out;
};
const cells = (pts, [W, H]) => pts.map((p, i) => pts.reduce((poly, q, j) => (i === j ? poly : cut(poly, p, q, j)), [[0, 0, -1], [W, 0, -1], [W, H, -1], [0, H, -1]]));
const centre = (poly) => { let a = 0, x = 0, y = 0; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], k = p[0] * q[1] - q[0] * p[1]; a += k; x += (p[0] + q[0]) * k; y += (p[1] + q[1]) * k; }); return [x / (3 * a), y / (3 * a)]; };
const r1 = (v) => Math.round(v * 10) / 10;

function draw(rng, N, size) {
  const [W, H] = size;
  let pts = [];
  while (pts.length < N) { // far from the points already there, so no region is tiny
    let best = null, far = -1;
    for (let k = 0; k < 12; k++) { const p = [rng() * W, rng() * H], d = Math.min(1e9, ...pts.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))); if (d > far) { far = d; best = p; } }
    pts.push(best);
  }
  for (let k = 0; k < 2; k++) pts = cells(pts, size).map(centre);
  const polys = cells(pts, size), border = pts.map(() => ({}));
  polys.forEach((poly, i) => poly.forEach((a, k) => { const b = poly[(k + 1) % poly.length]; if (a[2] >= 0 && Math.hypot(a[0] - b[0], a[1] - b[1]) >= EDGE) border[i][a[2]] = [r1((a[0] + b[0]) / 2), r1((a[1] + b[1]) / 2)]; }));
  const near = border.map((b, i) => Object.keys(b).map(Number).filter((j) => border[j][i]));
  return { pts: polys.map((p) => centre(p).map(r1)), polys: polys.map((p) => p.map(([x, y]) => [r1(x), r1(y)])), near, border, size };
}

export const create = (opts = {}, rng = Math.random) => ({ map: opts.mode === 'big' ? draw(rng, 70, [430, 440]) : draw(rng, 45, [W, H]), used: Array(opts.mode === 'big' ? 70 : 45).fill(null), bridges: [], turn: 0, last: null });
const open = (near, used, b) => near[b].filter((a) => used[a] == null);
const any = (near, used) => used.some((u, b) => u == null && open(near, used, b).length >= 2);
const triples = (near, used) => used.flatMap((u, b) => { if (u != null) return []; const l = open(near, used, b); return l.flatMap((a, i) => l.slice(i + 1).map((c) => [a, b, c])); });
export const end = (g) => (any(g.map.near, g.used) ? null : { winner: 1 - g.turn, reason: 'lastbridge' });
export const toMove = (g) => (end(g) ? [] : [g.turn]);
export const moves = (g, side) => (side !== g.turn ? [] : triples(g.map.near, g.used).map((t) => ({ key: t.join('-'), from: t[0], to: t[2] })));
export function apply(g, side, key) {
  const t = String(key).split('-').map(Number), [a, b, c] = t, { near, pts, border } = g.map;
  if (side !== g.turn || t.length !== 3 || a === c || t.some((r) => !(r in g.used) || g.used[r] != null) || !near[b].includes(a) || !near[b].includes(c)) throw new Error('Nước đi không hợp lệ');
  const used = [...g.used];
  for (const r of t) used[r] = side;
  return { g: { ...g, used, bridges: [...g.bridges, { s: side, pts: [pts[a], border[a][b], pts[b], border[b][c], pts[c]] }], turn: 1 - side, last: t }, cap: false, check: false, text: `${SIDES[side]} bắc cầu ${a + 1}-${b + 1}-${c + 1}` };
}
// The bot plays at random until the map is nearly full, then works out the ending exactly.
export function pick(g, side, level, rng) {
  const { near } = g.map, list = triples(near, g.used), any1 = () => list[Math.floor(rng() * list.length)].join('-');
  if (level === 'easy' || list.length > (level === 'hard' ? 60 : 20)) return any1();
  let budget = 40000;
  const memo = new Map(), wins = (used) => { // can the side to move win?
    const k = used.map((u) => (u == null ? 0 : 1)).join('');
    if (memo.has(k)) return memo.get(k);
    if (--budget < 0) return false; // shortcut: out of time, treated as lost
    const w = triples(near, used).some((t) => { const n = [...used]; for (const r of t) n[r] = 2; return !wins(n); });
    memo.set(k, w); return w;
  };
  return list.find((t) => { const n = [...g.used]; for (const r of t) n[r] = 2; return !wins(n); })?.join('-') ?? any1();
}
export const view = (g) => ({
  w: g.used.length, h: 1, grid: 'paper', shape: 'map', noflip: true, trail: true, last: null, mark: g.last ?? [], size: g.map.size, polys: g.map.polys, at: g.map.pts, bridges: g.bridges,
  cells: g.used.map((s) => (s == null ? null : { k: 'taken', s })),
  hint: 'Chạm lần lượt 3 vùng liền nhau còn trống để bắc cầu.', note: 'Cầu xong thì cả 3 vùng đó đóng lại. Ai bắc được cây cầu cuối cùng thì thắng.',
});
