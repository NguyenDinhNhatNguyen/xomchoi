// Thòng lọng, rules TL1-TL4 in docs/paper-rules.md. 25 dots, i = row * 5 + col. Key 'a-b' lets the program find the way,
// 'a-b:x,y;x,y...' is a line drawn by hand. The pen has a width, so a line can really close a gap.
import { cellName } from '../coords.js';
export const id = 'lasso', name = 'Thòng lọng', SIDES = ['Xanh', 'Đỏ'];
export const SIZE = 320, MAX_PTS = 120, LOOP = 11;
export const MODES = [['standard', '25 cọc'], ['big', '36 cọc, ván dài hơn']];
let side0 = SIZE, M = SIZE / 4; // the board being worked on; set by use() before any geometry
const use = (g) => { side0 = g.dots.length === 36 ? 380 : SIZE; M = side0 / STEP; };
const STEP = 4, GAP = 5, FREE_R = 17, USED_R = 9; // GAP: room kept beside a line; *_R: room kept around a dot
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const toSeg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
const turn = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
const crosses = (a, b, c, d) => turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0;
const cellAt = (k) => [(k % M) * STEP + STEP / 2, Math.floor(k / M) * STEP + STEP / 2];

export const create = (opts = {}) => { const n = opts.mode === 'big' ? 6 : 5, c = n * n; return { dots: Array.from({ length: c }, (_, i) => [40 + (i % n) * 60, 40 + Math.floor(i / n) * 60]), starts: Array(c).fill(0), caught: Array(c).fill(false), curves: [], turn: 0, last: null }; };
const wide = (g) => Math.sqrt(g.dots.length);
const fresh = (g, i) => !g.starts[i] && !g.caught[i], canStart = (g, i) => !g.caught[i] && g.starts[i] < 2;
const room = (g, i) => (fresh(g, i) || g.caught[i] ? FREE_R : USED_R);

// Squares of a fine grid the pen may pass, numbered by connected area.
const seen = new WeakMap();
function field(g) {
  use(g);
  if (seen.has(g)) return seen.get(g);
  const area = new Int16Array(M * M).fill(-1); // -1 blocked, 0 open, then the area number
  for (let k = 0; k < M * M; k++) { const [x, y] = cellAt(k); if (x > 5 && y > 5 && x < side0 - 5 && y < side0 - 5 && g.dots.every((d, i) => dist([x, y], d) > room(g, i))) area[k] = 0; }
  for (const c of g.curves) for (let n = 1; n < c.pts.length; n++) {
    const [a, b] = [c.pts[n - 1], c.pts[n]], lo = (v) => Math.max(0, Math.floor((v - GAP) / STEP)), hi = (v) => Math.min(M - 1, Math.floor((v + GAP) / STEP));
    for (let r = lo(Math.min(a[1], b[1])); r <= hi(Math.max(a[1], b[1])); r++) for (let q = lo(Math.min(a[0], b[0])); q <= hi(Math.max(a[0], b[0])); q++) if (area[r * M + q] === 0 && toSeg(cellAt(r * M + q), a, b) < GAP) area[r * M + q] = -1;
  }
  let id2 = 0;
  for (let k = 0; k < M * M; k++) if (area[k] === 0) { id2++; area[k] = id2; const q = [k]; while (q.length) { const i = q.pop(); for (const j of around(i)) if (area[j] === 0) { area[j] = id2; q.push(j); } } }
  // Where each dot can be entered or left: open squares just outside it, not across a line that starts there.
  const doors = g.dots.map((d, i) => {
    const out = [], R = room(g, i) + STEP * 2, a = Math.floor(d[1] / STEP), b = Math.floor(d[0] / STEP), n = Math.ceil(R / STEP) + 1;
    for (let r = a - n; r <= a + n; r++) for (let c = b - n; c <= b + n; c++) { const k = r * M + c; if (r < 0 || c < 0 || r >= M || c >= M || area[k] < 1 || dist(cellAt(k), d) > R) continue; if (!g.curves.some((v) => v.pts.some((p, j) => j && crosses(d, cellAt(k), v.pts[j - 1], p)))) out.push(k); }
    return out;
  });
  const f = { area, doors, lands: doors.map((l) => new Set(l.map((k) => area[k]))) };
  seen.set(g, f);
  return f;
}
const around = (i) => { const c = i % M, out = []; if (c) out.push(i - 1); if (c < M - 1) out.push(i + 1); if (i >= M) out.push(i - M); if (i < M * M - M) out.push(i + M); return out; };
const linked = (f, a, b) => { for (const x of f.lands[a]) if (f.lands[b].has(x)) return true; return false; };

export function moves(g, side) {
  if (side !== g.turn) return [];
  const f = field(g), out = [];
  for (let a = 0; a < g.dots.length; a++) if (canStart(g, a)) for (let b = 0; b < g.dots.length; b++) if (a !== b && fresh(g, b) && linked(f, a, b)) out.push({ key: `${a}-${b}`, from: a, to: b });
  return out;
}
export const end = (g) => (moves(g, g.turn).length ? null : { winner: 1 - g.turn, reason: 'lastlasso' });
export const toMove = (g) => (end(g) ? [] : [g.turn]);

// Shortest way through open squares, keeping off other lines and dots where there is room.
function route(g, a, b) {
  const f = field(g), goal = new Set(f.doors[b]), cost = new Float64Array(M * M).fill(Infinity), from = new Int32Array(M * M).fill(-1), buckets = [];
  const put = (k, c) => { (buckets[Math.round(c)] ??= []).push(k); };
  for (const k of f.doors[a]) { cost[k] = 0; put(k, 0); }
  for (let c = 0; c < buckets.length; c++) for (let n = 0; n < (buckets[c]?.length ?? 0); n++) {
    const k = buckets[c][n];
    if (Math.round(cost[k]) !== c) continue;
    if (goal.has(k)) { const way = []; for (let i = k; i >= 0; i = from[i]) way.unshift(cellAt(i)); return way; }
    for (const [d, w] of [[-1, 5], [1, 5], [-M, 5], [M, 5], [-M - 1, 7], [-M + 1, 7], [M - 1, 7], [M + 1, 7]]) {
      const j = k + d;
      if (j < 0 || j >= M * M || Math.abs((j % M) - (k % M)) > 1 || f.area[j] < 1 || (w === 7 && (f.area[k + (d > 0 ? M : -M)] < 1 || f.area[k + (d % M === 1 || d % M === -(M - 1) ? 1 : -1)] < 1))) continue;
      const tight = around(j).some((x) => f.area[x] < 1) ? 4 : 0, v = cost[k] + w + tight;
      if (v < cost[j]) { cost[j] = v; from[j] = k; put(j, v); }
    }
  }
  return null;
}
const soften = (pts) => pts.map((p, i) => (i < 2 || i > pts.length - 3 ? p : [0, 1].map((k) => (pts[i - 2][k] + pts[i - 1][k] + p[k] + pts[i + 1][k] + pts[i + 2][k]) / 5)));
const fit = (g, a, b, way) => { // tie the ends to the dot and to the loop
  const A = g.dots[a], B = g.dots[b], p = way.at(-1), d = dist(p, B) || 1;
  return [A, ...way, [B[0] + ((p[0] - B[0]) * LOOP) / d, B[1] + ((p[1] - B[1]) * LOOP) / d]].map((q) => q.map((v) => Math.round(v * 10) / 10));
};

// Why a line cannot be drawn, or null when it is fine.
export function problem(g, a, b, pts) {
  use(g);
  for (let i = 1; i < pts.length; i++) {
    const [p, q] = [pts[i - 1], pts[i]];
    if ([p, q].some(([x, y]) => x < 4 || y < 4 || x > side0 - 4 || y > side0 - 4)) return 'Nét vẽ đi ra ngoài bàn';
    for (const [k, d] of g.dots.entries()) if (k !== a && k !== b && toSeg(d, p, q) < room(g, k) - 5) return 'Nét vẽ chạm vào chấm khác';
    for (const c of g.curves) for (let j = 1; j < c.pts.length; j++) {
      if (crosses(p, q, c.pts[j - 1], c.pts[j])) return 'Nét vẽ cắt nét cũ';
      if (toSeg(q, c.pts[j - 1], c.pts[j]) < 2 && dist(q, g.dots[a]) > 12) return 'Nét vẽ chạm nét cũ';
    }
    for (let j = 1; j < i - 1; j++) if (crosses(p, q, pts[j - 1], pts[j])) return 'Nét vẽ tự cắt chính nó';
  }
  return null;
}
export function parse(key) {
  const m = typeof key === 'string' && key.length < 1500 && /^(\d\d?)-(\d\d?)(?::([-\d.,;]+))?$/.exec(key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const pts = m[3]?.split(';').map((p) => p.split(',').map(Number));
  if (pts && (pts.length < 2 || pts.length > MAX_PTS || pts.some((p) => p.length !== 2 || !p.every(Number.isFinite)))) throw new Error('Nét vẽ không hợp lệ');
  return { a: +m[1], b: +m[2], pts };
}
export function apply(g, side, key) {
  const { a, b, pts } = parse(key);
  if (side !== g.turn || !(a in g.dots) || !(b in g.dots) || a === b || !canStart(g, a) || !fresh(g, b) || !linked(field(g), a, b)) throw new Error('Nước đi không hợp lệ');
  let line;
  if (pts) {
    if (dist(pts[0], g.dots[a]) > 16 || dist(pts.at(-1), g.dots[b]) > 22) throw new Error('Nét vẽ phải nối hai chấm');
    line = fit(g, a, b, pts.filter((p) => dist(p, g.dots[a]) > 6 && dist(p, g.dots[b]) > LOOP));
    const why = problem(g, a, b, line);
    if (why) throw new Error(why);
  } else {
    const way = route(g, a, b), soft = way && fit(g, a, b, soften(soften(way)).filter((_, i, l) => i % 3 === 0 || i === l.length - 1));
    line = soft && !problem(g, a, b, soft) ? soft : fit(g, a, b, way.filter((p, i, l) => !i || i === l.length - 1 || turn(l[i - 1], p, l[i + 1]) !== 0)); // the plain way is always clear
  }
  const starts = [...g.starts], caught = [...g.caught];
  starts[a]++; caught[b] = true;
  return { g: { ...g, starts, caught, curves: [...g.curves, { s: side, a, b, pts: line }], turn: 1 - side, last: b }, cap: false, check: false, text: `${SIDES[side]} kéo từ ${cellName(a, wide(g), wide(g))} bắt ${cellName(b, wide(g), wide(g))}` };
}

// If no line ever closes a gap, only two counts matter: dots never used, and dots used once as a start.
const memo = new Map();
const wins = (u, o) => { const k = u * 100 + o; if (!memo.has(k)) memo.set(k, (u >= 2 && !wins(u - 2, o + 1)) || (u >= 1 && o >= 1 && !wins(u - 1, o - 1))); return memo.get(k); };
export function pick(g, side, level, rng) {
  const list = moves(g, side), u = g.dots.filter((_, i) => fresh(g, i)).length, o = g.dots.filter((_, i) => g.starts[i] === 1 && !g.caught[i]).length;
  const near = (l) => { const s = l.map((m) => ({ m, d: dist(g.dots[m.from], g.dots[m.to]) + rng() * 60 })).sort((x, y) => x.d - y.d); return s[0].m.key; }; // short lines look natural
  if (level === 'easy' || u > (level === 'hard' ? 14 : 7)) return near(list);
  const good = list.filter((m) => (fresh(g, m.from) ? !wins(u - 2, o + 1) : !wins(u - 1, o - 1)));
  return near(good.length ? good : list);
}
export const view = (g) => ({
  w: wide(g), h: wide(g), grid: 'paper', shape: 'dots', noflip: true, last: null, mark: g.last == null ? [] : [g.last], size: g.dots.length === 36 ? [380, 380] : [SIZE, SIZE], at: g.dots, curves: g.curves, starts: g.starts, caught: g.caught, dots: g.dots, cells: Array(g.dots.length).fill(null),
  hint: 'Kéo dây từ một cọc tới cọc chưa dùng, hoặc chạm hai cọc để máy quăng giúp.', note: 'Dây không được cắt dây cũ. Cọc có vạch đã làm điểm đầu một lần, cọc mờ thì không dùng được nữa. Ai vẽ thòng lọng cuối cùng thì thắng.',
});
