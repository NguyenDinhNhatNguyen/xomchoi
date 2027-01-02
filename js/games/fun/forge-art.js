// The number cards of Vẽ bài nói dối as 1-bit pictures. Pure, so the host, every screen and the tests draw the same card.
// Only the finished picture leaves the host: the original number and the strokes cannot be told apart in it.
import { unpack } from './relay.js';

export const W = 120, H = 160, PEN = [7, 3], ERASE = [9, 4];
const arc = (cx, cy, rx, ry, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
const six = [...arc(66, 62, 32, 38, -50, -180), ...arc(60, 102, 26, 30, 180, -180, 22)];
const GLYPH = [null,
  [[[42, 46], [64, 28], [64, 132]]],
  [[...arc(60, 56, 27, 28, -170, 35), [34, 132], [90, 132]]],
  [[...arc(56, 54, 27, 26, -160, 90), ...arc(56, 106, 31, 26, -90, 160)]],
  [[[74, 132], [74, 28], [30, 100], [94, 100]]],
  [[[86, 28], [42, 28], [38, 76], ...arc(58, 100, 30, 32, -130, 150)]],
  [six],
  [[[32, 28], [90, 28], [52, 132]]],
  [arc(60, 53, 24, 25, -90, 270, 22), arc(60, 105, 30, 27, -90, 270, 22)],
  [six.map(([x, y]) => [W - x, H - y])],
  // 10, J, Q, K, A for Tiến lên vẽ bài
  [[[22, 44], [36, 30], [36, 132]], arc(80, 80, 21, 51, -90, 270, 22)],
  [[[46, 28], [90, 28]], [[70, 28], [70, 100], ...arc(50, 102, 20, 29, 0, 165)]],
  [arc(58, 76, 31, 48, -90, 270, 24), [[64, 102], [94, 136]]],
  [[[38, 28], [38, 132]], [[90, 28], [38, 88]], [[56, 70], [94, 132]]],
  [[[28, 132], [60, 28], [92, 132]], [[41, 94], [79, 94]]],
];
// A small repeatable random number from a seed and a position.
const noise = (s, i) => { let t = (Math.imul(s | 0, 374761393) + Math.imul(i, 668265263)) | 0; t = Math.imul(t ^ (t >>> 13), 1274126177); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };

// The printed number: every card of the deck is inked by hand, so no two look quite the same (VB3).
export function glyph(v, seed = 0, wobble = 3) {
  return GLYPH[v].map((line, k) => line.map(([x, y], i) => [x + (noise(seed, k * 200 + i * 2) - 0.5) * wobble + (noise(seed, 991) - 0.5) * Math.min(wobble, 3) * 2, y + (noise(seed, k * 200 + i * 2 + 1) - 0.5) * wobble + (noise(seed, 992) - 0.5) * Math.min(wobble, 3) * 2]));
}

export const blank = () => new Uint8Array(W * H);
// Stamp discs along a line. The rough edge depends only on the place, so ink added by a player looks like the printed ink.
export function line(grid, pts, r, on) {
  const dot = (cx, cy) => {
    const rr = r + (noise(7, Math.round(cx) * 181 + Math.round(cy)) - 0.5) * 1.2;
    for (let y = Math.max(0, Math.ceil(cy - rr)); y <= Math.min(H - 1, cy + rr); y++) for (let x = Math.max(0, Math.ceil(cx - rr)); x <= Math.min(W - 1, cx + rr); x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= rr * rr) grid[y * W + x] = on;
  };
  dot(...pts[0]);
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 1.5));
    for (let k = 1; k <= n; k++) dot(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n);
  }
  return grid;
}
export const print = (card) => { const g = blank(); for (const l of glyph(card.v, card.s)) line(g, l, PEN[0], 1); return g; };
// A stroke: c 0 ink, 1 white paint; w 0 wide, 1 thin; points 0..1000 across the card.
export const stroke = (grid, s) => line(grid, s.pts.map(([x, y]) => [(x * W) / 1000, (y * H) / 1000]), (s.c ? ERASE : PEN)[s.w] ?? PEN[0], s.c ? 0 : 1);
export function raster(card, ink) { const g = print(card); for (const s of unpack(ink)) stroke(g, s); return g; }

export function toText(grid) {
  let t = '';
  for (let i = 0; i < grid.length; i += 8) { let b = 0; for (let k = 0; k < 8; k++) b = b * 2 + grid[i + k]; t += String.fromCharCode(b); }
  return btoa(t);
}
export const fromText = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0)).reduce((g, b, i) => { for (let k = 0; k < 8; k++) g[i * 8 + k] = (b >> (7 - k)) & 1; return g; }, blank());

// How far a picture is from a clean number: ink where none belongs, and gaps in the line. 0 is perfect.
const ideal = [];
export function oddness(grid, v) {
  if (!ideal[v]) { ideal[v] = [blank(), blank()]; for (const l of GLYPH[v]) { line(ideal[v][0], l, 11, 1); line(ideal[v][1], l, 3, 1); } }
  const [fat, thin] = ideal[v];
  let bad = 0, all = 0;
  for (let i = 0; i < grid.length; i++) { all += thin[i]; if (grid[i] ? !fat[i] : thin[i]) bad++; }
  return bad / all;
}
