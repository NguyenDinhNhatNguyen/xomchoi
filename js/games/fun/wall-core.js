// One player's wall for Xây tường, XT1-XT7 in docs/fun-rules.md. Runs on that player's own device; no DOM here.
export const W = 9, H = 16, KINDS = 8, JUNK = 9;
const BASE = [ // our own set: 3 to 5 bricks, turning inside a square box
  ['...', 'XXX', '...'], ['X.', 'XX'], ['XX', 'XX'], ['X..', 'XXX', '...'], ['..X', 'XXX', '...'], ['XX.', 'XXX', '...'], ['.XX', 'XXX', '...'], ['X.X', 'XXX', '...'],
];
const spin = (m) => m[0].map((_, x) => m.map((r) => r[x]).reverse());
export const SHAPES = BASE.map((rows) => {
  let m = rows.map((r) => [...r]); const out = [];
  for (let k = 0; k < 4; k++) { out.push(m.flatMap((r, y) => r.flatMap((c, x) => (c === 'X' ? [[x, y]] : [])))); m = spin(m); }
  return out;
});
const BAG = [0, 0, 1, 1, 2, 3, 4, 5, 6, 7];
const rngOf = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// XT1: the n-th piece depends only on the seed, so every wall gets the same order.
export function pieceAt(seed, n) {
  const r = rngOf(seed + Math.floor(n / BAG.length) * 7919), b = [...BAG];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b[n % BAG.length];
}
const blank = () => Array(W).fill(0);
export const encode = (w) => w.board.flat().join('');
export const decode = (s) => Array.from({ length: H }, (_, y) => [...s.slice(y * W, (y + 1) * W)].map(Number));
export const EMPTY = '0'.repeat(W * H);

export const cells = (p) => SHAPES[p.k][p.r].map(([x, y]) => [x + p.x, y + p.y]);
export const fits = (w, p) => cells(p).every(([x, y]) => x >= 0 && x < W && y >= 0 && y < H && !w.board[y][x]);

function spawn(w) {
  const k = pieceAt(w.seed, w.n), top = Math.min(...SHAPES[k][0].map(([, y]) => y));
  w.piece = { k, r: 0, x: 3, y: -top };
  w.acc = 0; w.slides = 0;
  if (!fits(w, w.piece)) { w.out = true; w.piece = null; }
}
export function newWall(seed, last = false, saved = {}) {
  const w = { seed, last, n: 0, score: 0, lines: 0, sent: 0, took: 0, out: false, pend: 0, cleared: [], ...saved, board: decode(saved.b ?? EMPTY) };
  delete w.b;
  if (w.out) w.piece = null; else spawn(w);
  return w;
}

const live = (w) => !w.out && w.piece;
function to(w, p) {
  if (!fits(w, p)) return false;
  const low = !fits(w, { ...w.piece, y: w.piece.y + 1 });
  w.piece = p;
  if (low && w.slides < 8) { w.acc = 0; w.slides++; } // XT3
  return true;
}
export const move = (w, dx) => !!live(w) && to(w, { ...w.piece, x: w.piece.x + dx });
export function turn(w) {
  if (!live(w)) return false;
  const r = (w.piece.r + 1) % 4;
  for (const dy of [0, -1]) for (const dx of [0, 1, -1, 2, -2]) if (to(w, { ...w.piece, r, x: w.piece.x + dx, y: w.piece.y + dy })) return true;
  return false;
}
export function restY(w, p = w.piece) { let y = p.y; while (fits(w, { ...p, y: y + 1 })) y++; return y; }

const POINTS = [0, 100, 250, 450]; // XT4
function lock(w) {
  for (const [x, y] of cells(w.piece)) w.board[y][x] = w.piece.k + 1;
  const full = w.board.flatMap((r, y) => (r.every(Boolean) ? [y] : [])), c = full.length;
  w.cleared = full;
  w.board = w.board.filter((r) => !r.every(Boolean));
  while (w.board.length < H) w.board.unshift(blank());
  w.score += POINTS[c]; w.lines += c;
  if (w.last) w.sent += Math.max(0, c - 1); // XT7
  const up = Math.min(w.pend, 4);
  if (up) {
    const hole = Math.floor(rngOf(w.seed + w.took * 31 + w.n)() * W);
    if (w.board.slice(0, up).some((r) => r.some(Boolean))) w.out = true;
    for (let i = 0; i < up; i++) { w.board.shift(); w.board.push(blank().map((_, x) => (x === hole ? 0 : JUNK))); }
    w.pend -= up; w.took += up;
  }
  w.n++;
  if (w.out) w.piece = null; else spawn(w);
}
export function soft(w) {
  if (!live(w) || !fits(w, { ...w.piece, y: w.piece.y + 1 })) return false;
  w.piece = { ...w.piece, y: w.piece.y + 1 }; w.acc = 0;
  return true;
}
export function drop(w) {
  if (!live(w)) return false;
  const y = restY(w);
  w.score += y - w.piece.y;
  w.piece = { ...w.piece, y };
  lock(w);
  return true;
}
export const level = (w) => (w.last ? Math.floor(w.n / 12) : Math.floor(w.lines / 6)); // XT5, XT6
export const interval = (w) => Math.max(120, 800 - 70 * level(w));
const LOCK = 450;
// Let time pass. Returns true when the picture changed.
export function tick(w, ms) {
  if (!live(w)) return false;
  w.acc += ms;
  let changed = false;
  while (live(w)) {
    const step = interval(w), low = !fits(w, { ...w.piece, y: w.piece.y + 1 }), need = low ? Math.max(LOCK, step) : step;
    if (w.acc < need) break;
    const left = w.acc - need;
    changed = true;
    if (low) { lock(w); break; }
    w.piece = { ...w.piece, y: w.piece.y + 1 }; w.acc = left;
  }
  return changed;
}
export const report = (w) => ({ kind: 'state', b: encode(w), n: w.n, score: w.score, lines: w.lines, sent: w.sent, took: w.took, out: w.out });

// XT9: put the current piece where the wall stays low, flat and without holes; slip = chance of a poor choice.
export function autoplay(w, slip = 0, rng = Math.random) {
  if (!live(w)) return;
  const tries = [];
  for (let r = 0; r < 4; r++) for (let x = -2; x < W; x++) {
    const p = { ...w.piece, r, x };
    if (!fits(w, p)) continue;
    p.y = restY(w, p);
    const b = w.board.map((row) => [...row]);
    for (const [cx, cy] of cells(p)) b[cy][cx] = 1;
    const c = b.filter((row) => row.every(Boolean)).length, left = b.filter((row) => !row.every(Boolean));
    const h = Array.from({ length: W }, (_, i) => { const t = left.findIndex((row) => row[i]); return t < 0 ? 0 : left.length - t; });
    const holes = h.reduce((s, hi, i) => s + hi - left.reduce((q, row) => q + (row[i] ? 1 : 0), 0), 0);
    let across = 0, down = 0; // changes between brick and gap along rows and columns: ragged walls score badly
    left.forEach((row, y) => { if (row.some(Boolean)) for (let i = 0; i <= W; i++) across += !!(row[i - 1] ?? 1) !== !!(row[i] ?? 1); for (let i = 0; i < W; i++) down += !!row[i] !== !!(left[y + 1] ?? [])[i] && y + 1 < left.length; });
    const wells = h.reduce((s, v, i) => { const d = Math.min(h[i - 1] ?? H, h[i + 1] ?? H) - v; return s + (d > 0 ? (d * (d + 1)) / 2 : 0); }, 0);
    tries.push([3.4 * c - 4.5 * (H - p.y) / 2 - 3.2 * across - 9.3 * down - 7.9 * holes - 3.4 * wells, p]);
  }
  tries.sort((a, b) => b[0] - a[0]);
  if (tries.length) w.piece = (rng() < slip ? tries[Math.floor(rng() * Math.min(12, tries.length))] : tries[0])[1];
  lock(w);
}
