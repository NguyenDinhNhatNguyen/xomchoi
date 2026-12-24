// Drawings for the one-button games. Everything is painted on a canvas: a wooden tower in a village yard, a dirt track, a bamboo road.
import { FIELD, at } from './stack.js';

const TAU = Math.PI * 2;
const poly = (c, pts, fill) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = fill; c.fill(); };
const oval = (c, x, y, rx, ry, fill, a = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fillStyle = fill; c.fill(); };
const line = (c, pts, col, w) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); };

// ---------- the six animals, side view, facing right. (x, y) is the ground under the belly, s the body length, p the stride 0..1 ----------
const COAT = ['#5a5560', '#c4552d', '#f1ead8', '#b98247', '#8a8d93', '#eda0a4'];
export function runner(c, i, x, y, s, p, up = 0) {
  const col = COAT[i % 6], k = i % 6, swing = Math.sin(p * TAU) * s * 0.2;
  c.save(); c.translate(x, y - up);
  const leg = (lx, d, w, cc, len) => line(c, [[lx, -len], [lx + d * 0.4, -len * 0.45], [lx + d, 0]], cc, w);
  if (k === 1 || k === 2) { // rooster, duck
    const b = -s * 0.5;
    leg(-s * 0.05, swing, s * 0.06, '#e09a2b', s * 0.32); leg(s * 0.05, -swing, s * 0.06, '#e09a2b', s * 0.32);
    if (k === 1) for (const [a, cc] of [[-0.95, '#1f5a4a'], [-0.7, '#2f7a5a'], [-0.45, '#17483c']]) oval(c, -s * 0.42, b - s * 0.16, s * 0.27, s * 0.07, cc, a + 1.6);
    else poly(c, [[-s * 0.3, b], [-s * 0.6, b - s * 0.2], [-s * 0.32, b + s * 0.12]], col);
    oval(c, 0, b, s * 0.36, s * 0.25, col); oval(c, -s * 0.06, b + s * 0.01, s * 0.2, s * 0.12, k === 1 ? '#8d3517' : '#d9cfb5', 0.25);
    const hy = b - s * (k === 1 ? 0.44 : 0.38);
    poly(c, [[s * 0.1, b - s * 0.05], [s * 0.2, hy], [s * 0.36, hy + s * 0.05], [s * 0.34, b + s * 0.05]], k === 1 ? '#e0913a' : col);
    oval(c, s * 0.3, hy, s * 0.14, s * 0.13, k === 1 ? '#e0913a' : col);
    if (k === 1) { for (const d of [0.2, 0.29, 0.38]) oval(c, s * d, hy - s * 0.14, s * 0.055, s * 0.08, '#d3222a'); oval(c, s * 0.38, hy + s * 0.15, s * 0.04, s * 0.08, '#d3222a'); poly(c, [[s * 0.42, hy - s * 0.04], [s * 0.57, hy + s * 0.02], [s * 0.42, hy + s * 0.06]], '#e8b23a'); } else oval(c, s * 0.5, hy + s * 0.04, s * 0.13, s * 0.05, '#ee9a22');
    oval(c, s * 0.34, hy - s * 0.02, s * 0.025, s * 0.03, '#1a1410');
  } else {
    const dark = ['#3d3a44', '', '', '#8c5d2c', '#63666c', '#cf7b82'][k], big = k === 0 ? 1.12 : 1, b = -s * 0.46 * big, L = s * 0.36 * big;
    leg(-s * 0.26, -swing, s * 0.1, dark, L); leg(s * 0.2, swing, s * 0.1, dark, L);
    if (k === 0) line(c, [[-s * 0.42, b - s * 0.06], [-s * 0.55, b + s * 0.12], [-s * 0.52, b + s * 0.26]], dark, s * 0.045);
    if (k === 3) line(c, [[-s * 0.36, b - s * 0.08], [-s * 0.52, b - s * 0.26], [-s * 0.46, b - s * 0.38]], col, s * 0.09);
    if (k === 4) line(c, [[-s * 0.38, b - s * 0.04], [-s * 0.6, b - s * 0.14], [-s * 0.56, b - s * 0.42]], col, s * 0.07);
    if (k === 5) { c.beginPath(); c.arc(-s * 0.48, b - s * 0.08, s * 0.07, 0, 5); c.strokeStyle = dark; c.lineWidth = s * 0.035; c.stroke(); }
    oval(c, 0, b, s * 0.44, s * (k === 5 || k === 0 ? 0.26 : 0.19) * big, col);
    leg(-s * 0.18, swing, s * 0.11, col, L); leg(s * 0.28, -swing, s * 0.11, col, L);
    const hx = s * 0.47, hy = b - s * (k === 0 ? 0.08 : k === 5 ? 0.04 : 0.2);
    if (k !== 5) poly(c, [[s * 0.2, b - s * 0.14], [hx - s * 0.02, hy - s * 0.1], [hx, hy + s * 0.12], [s * 0.3, b + s * 0.12]], col);
    if (k === 0) { c.beginPath(); c.arc(hx - s * 0.05, hy - s * 0.22, s * 0.2, 0.1 * Math.PI, 1.05 * Math.PI); c.strokeStyle = '#d8cba8'; c.lineWidth = s * 0.07; c.stroke(); }
    oval(c, hx, hy, s * 0.17, s * 0.15, col);
    if (k === 3) { oval(c, hx + s * 0.15, hy + s * 0.05, s * 0.11, s * 0.07, col); oval(c, hx - s * 0.08, hy + s * 0.03, s * 0.06, s * 0.13, dark); oval(c, hx + s * 0.25, hy + s * 0.02, s * 0.035, s * 0.03, '#1a1410'); }
    if (k === 4) { for (const d of [-0.1, 0.07]) poly(c, [[hx + s * (d - 0.06), hy - s * 0.08], [hx + s * d, hy - s * 0.27], [hx + s * (d + 0.08), hy - s * 0.09]], col); line(c, [[hx + s * 0.1, hy + s * 0.05], [hx + s * 0.28, hy + s * 0.02]], '#e8e6e0', s * 0.02); line(c, [[hx + s * 0.1, hy + s * 0.07], [hx + s * 0.28, hy + s * 0.1]], '#e8e6e0', s * 0.02); }
    if (k === 5) { poly(c, [[hx - s * 0.1, hy - s * 0.08], [hx - s * 0.02, hy - s * 0.25], [hx + s * 0.06, hy - s * 0.1]], dark); oval(c, hx + s * 0.17, hy + s * 0.03, s * 0.06, s * 0.08, dark); }
    if (k === 0) { oval(c, hx + s * 0.13, hy + s * 0.07, s * 0.1, s * 0.09, '#7d7783'); oval(c, hx - s * 0.17, hy - s * 0.02, s * 0.1, s * 0.05, dark, 0.4); }
    oval(c, hx + s * 0.05, hy - s * 0.04, s * 0.026, s * 0.032, k === 0 ? '#f4ead2' : '#1a1410');
  }
  c.restore();
}

// ---------- Xây tháp ----------
const WOOD = ['#b06a35', '#c98a4a', '#8f4f2a', '#d3a062', '#a45a3c', '#bd7b3a'];
function block(c, x, y, w, hh, n) {
  const col = WOOD[n % WOOD.length];
  c.fillStyle = col; c.fillRect(x, y, w, hh);
  c.save(); c.beginPath(); c.rect(x, y, w, hh); c.clip();
  c.strokeStyle = 'rgb(60 25 5 / .28)'; c.lineWidth = 1;
  for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(x, y + hh * k / 4); c.bezierCurveTo(x + w * 0.3, y + hh * (k / 4 - 0.1), x + w * 0.6, y + hh * (k / 4 + 0.12), x + w, y + hh * k / 4); c.stroke(); }
  c.fillStyle = 'rgb(255 235 190 / .35)'; c.fillRect(x, y, w, Math.max(1.5, hh * 0.12));
  c.fillStyle = 'rgb(40 15 0 / .4)'; c.fillRect(x, y + hh * 0.86, w, hh * 0.14);
  c.restore();
  if (w > 14) for (const px of [x + 5, x + w - 5]) oval(c, px, y + hh / 2, 1.8, 1.8, '#4a2410');
}
function hall(c, w, y, s) { // the village hall behind, sinking as the tower grows
  const m = w / 2;
  c.fillStyle = '#8a5a3a'; c.fillRect(m - s * 0.8, y - s * 0.42, s * 1.6, s * 0.42);
  for (let k = 0; k < 6; k++) { c.fillStyle = '#5c3420'; c.fillRect(m - s * 0.76 + k * s * 0.3, y - s * 0.42, s * 0.05, s * 0.42); }
  c.beginPath(); c.moveTo(m - s * 1.12, y - s * 0.52); c.quadraticCurveTo(m - s * 0.8, y - s * 0.42, m - s * 0.6, y - s * 0.78); c.lineTo(m + s * 0.6, y - s * 0.78); c.quadraticCurveTo(m + s * 0.8, y - s * 0.42, m + s * 1.12, y - s * 0.52); c.lineTo(m + s * 0.85, y - s * 0.34); c.lineTo(m - s * 0.85, y - s * 0.34); c.closePath(); c.fillStyle = '#9a4a34'; c.fill();
  line(c, [[m - s * 0.6, y - s * 0.79], [m + s * 0.6, y - s * 0.79]], '#6f3022', s * 0.05);
}
export function stackScene(c, w, e) {
  const u = e.w / FIELD, bh = e.h * 0.062, fx = e.fx, top = e.h * 0.4;
  const want = Math.max(0, w.floors * bh - (e.h * 0.84 - top)); // camera
  fx.cam = fx.cam == null || e.calm ? want : fx.cam + (want - fx.cam) * 0.14;
  const ground = e.h * 0.84 + fx.cam, high = Math.min(1, fx.cam / (e.h * 3));
  const g = c.createLinearGradient(0, 0, 0, e.h); g.addColorStop(0, high > 0.5 ? '#27436e' : '#6fa3c4'); g.addColorStop(1, high > 0.5 ? '#6f94b8' : '#f3d9a6'); c.fillStyle = g; c.fillRect(0, 0, e.w, e.h);
  for (let k = 0; k < 7; k++) { const y = (k * 137 + fx.cam * 0.5) % (e.h * 1.4) - e.h * 0.2, x = (k * 211) % e.w; oval(c, x, y, e.w * 0.09, e.h * 0.018, 'rgb(255 255 255 / .35)'); oval(c, x + e.w * 0.05, y - e.h * 0.012, e.w * 0.05, e.h * 0.018, 'rgb(255 255 255 / .35)'); }
  if (ground - fx.cam * 0.4 < e.h * 1.6) hall(c, e.w, ground - fx.cam * 0.4, e.w * 0.36);
  if (ground < e.h) { c.fillStyle = '#b5764b'; c.fillRect(0, ground, e.w, e.h - ground); c.strokeStyle = '#8f5534'; c.lineWidth = 1; for (let y = ground, r = 0; y < e.h; y += 12, r++) { line(c, [[0, y], [e.w, y]], '#8f5534', 1); for (let x = (r % 2) * 16; x < e.w; x += 32) line(c, [[x, y], [x, y + 12]], '#8f5534', 1); } }
  const yOf = (floor) => ground - (floor + 1) * bh, first = w.floors - w.tower.length + 1;
  w.tower.forEach(([x, wide], k) => { const f = first + k, y = yOf(f); if (y < e.h && y > -bh) block(c, x * u, y, wide * u, bh, f); });
  if (first > 0) { const [x, wide] = w.tower[0]; for (let f = first - 1; f >= 0 && yOf(f) < e.h; f--) block(c, x * u, yOf(f), wide * u, bh, f); } // after a reload only the top is known
  if (!w.out) {
    const y = yOf(w.floors + 1) - bh * 0.35, x = at(w) * u;
    line(c, [[x + w.wide * u / 2, 0], [x + w.wide * u / 2, y - bh * 0.5]], '#4b3a2a', 2); line(c, [[x + 4, y], [x + w.wide * u / 2, y - bh * 0.5], [x + w.wide * u - 4, y]], '#4b3a2a', 2);
    block(c, x, y, w.wide * u, bh, w.floors + 1);
  }
  if (fx.cut && e.mark - fx.cut.at < 700) { // the piece that fell off
    const t = (e.mark - fx.cut.at) / 700, [x, wide] = fx.cut.box;
    c.save(); c.globalAlpha = 1 - t; c.translate((x + wide / 2) * u, yOf(fx.cut.floor) + bh / 2 + t * t * e.h * 0.5); c.rotate(e.calm ? 0 : t * 1.4 * (x > w.tower.at(-1)[0] ? 1 : -1)); block(c, -wide * u / 2, -bh / 2, wide * u, bh, fx.cut.floor); c.restore();
  }
  if (fx.snap && e.mark - fx.snap < 450) { const t = (e.mark - fx.snap) / 450, [x, wide] = w.tower.at(-1), d = t * 16; c.strokeStyle = `rgb(255 248 214 / ${1 - t})`; c.lineWidth = 3; c.strokeRect(x * u - d, yOf(w.floors) - d / 2, wide * u + 2 * d, bh + d); }
}
export function stackMini(c, tower, floors) {
  c.fillStyle = '#7fa9c0'; c.fillRect(0, 0, 72, 84);
  const bh = 5.5, n = tower.length, base = floors >= n ? 84 : 78;
  if (floors < n) { c.fillStyle = '#b5764b'; c.fillRect(0, 78, 72, 6); }
  tower.forEach(([x, w], k) => { c.fillStyle = WOOD[(floors - n + 1 + k) % WOOD.length] ?? WOOD[0]; c.fillRect(x * 0.072, base - (k + 1) * bh, Math.max(1, w * 0.072), bh - 0.7); });
}

// ---------- shared background ----------
function bamboo(c, x, y, hh, tone) {
  line(c, [[x, y], [x + 2, y - hh]], tone, 5);
  for (let k = 1; k < 6; k++) line(c, [[x - 2.5 + k * 0.35, y - hh * k / 6], [x + 3 + k * 0.35, y - hh * k / 6]], 'rgb(0 0 0 / .3)', 1.2);
  for (let k = 0; k < 6; k++) oval(c, x + (k % 2 ? 11 : -8), y - hh * (0.55 + k * 0.075), 11, 2.8, tone, k % 2 ? 0.45 : -0.45);
}

// ---------- Đua bấm ----------
const LAMP = { red: ['#ff3b30', '#4a1512'], yellow: ['#ffc928', '#4a3a0c'], green: ['#35d06a', '#0f3d20'] };
export function dashScene(c, w, e, field, light) {
  const top = e.h * 0.3, lane = (e.h - top) / field.length, x0 = Math.min(74, e.w * 0.2), x1 = e.w - Math.max(24, e.w * 0.07);
  const g = c.createLinearGradient(0, 0, 0, top); g.addColorStop(0, '#8cc4dd'); g.addColorStop(1, '#e9efc9'); c.fillStyle = g; c.fillRect(0, 0, e.w, top);
  for (let k = 0; k * 26 < e.w + 20; k++) bamboo(c, k * 26 + (k * 7) % 11, top + 2, top * (0.6 + (k * 37 % 30) / 100), k % 3 ? '#4f7f3a' : '#6a9646');
  field.forEach((r, i) => {
    const y = top + lane * i;
    c.fillStyle = i % 2 ? '#c99a63' : '#d3a670'; c.fillRect(0, y, e.w, lane);
    if (r.me) { c.fillStyle = 'rgb(255 240 190 / .35)'; c.fillRect(0, y, e.w, lane); }
    c.fillStyle = 'rgb(110 66 28 / .28)'; for (let k = 0; k < 9; k++) c.fillRect((k * 97 + i * 41) % e.w, y + lane * (0.72 + (k % 3) * 0.08), 10, 2);
    line(c, [[0, y], [e.w, y]], '#8a5a30', 1.5);
  });
  const q = Math.max(4, lane / 6); // finish: two columns of squares
  for (let y = top, r = 0; y < e.h; y += q, r++) for (const k of [0, 1]) { c.fillStyle = (r + k) % 2 ? '#fff' : '#2a211a'; c.fillRect(x1 + k * q, y, q, Math.min(q, e.h - y)); }
  field.forEach((r, i) => {
    const y = top + lane * (i + 0.9), s = Math.min(lane * 0.92, 58), x = x0 + (x1 - x0) * (r.pos / w.len) - s * 0.35;
    c.fillStyle = '#3a2413'; c.font = `${r.me ? 800 : 600} ${Math.max(11, Math.min(14, lane * 0.28))}px system-ui, sans-serif`; c.textAlign = 'left'; c.textBaseline = 'top';
    c.fillText(r.name.length > 9 ? r.name.slice(0, 8) + '…' : r.name, 5, top + lane * i + 3);
    if (r.down) { c.save(); c.translate(x, y - s * 0.2); c.rotate(1.35); runner(c, r.i, 0, s * 0.3, s, 0); c.restore(); } else runner(c, r.i, x, y, s, (r.pos * 0.25) % 1);
  });
  if (w.mode === 'lights') {
    const s = Math.min(top * 0.8, 74), x = e.w / 2 - s * 1.35, y = top * 0.1;
    c.fillStyle = '#2a2622'; c.fillRect(e.w / 2 - 4, y + s * 0.5, 8, top - y - s * 0.5); c.fillRect(x, y, s * 2.7, s * 0.86); c.strokeStyle = '#e7c25a'; c.lineWidth = 2; c.strokeRect(x, y, s * 2.7, s * 0.86);
    ['red', 'yellow', 'green'].forEach((k, i) => { const on = k === light, cx = x + s * (0.45 + i * 0.9), cy = y + s * 0.43; if (on) oval(c, cx, cy, s * 0.42, s * 0.42, `${LAMP[k][0]}55`); oval(c, cx, cy, s * 0.32, s * 0.32, LAMP[k][on ? 0 : 1]); });
  }
}

// ---------- Nhảy né ----------
export function hopScene(c, w, e, me) {
  const u = e.w / Math.max(620, Math.min(820, e.w * 1.25)), gy = e.h * 0.8, ax = 90, d = w.dist;
  const g = c.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, '#f2b56b'); g.addColorStop(1, '#fbe6b8'); c.fillStyle = g; c.fillRect(0, 0, e.w, gy);
  oval(c, e.w * 0.8, e.h * 0.22, e.h * 0.09, e.h * 0.09, '#fff3cf');
  const far = (d * 0.12) % 240; for (let k = -1; k * 240 * u < e.w + 240 * u; k++) { const x = (k * 240 - far + 120) * u; oval(c, x, gy, 170 * u, 105 * u, '#b9bf7f'); }
  const mid = (d * 0.4) % 46, n0 = Math.floor(d * 0.4 / 46); for (let k = 0; (k - 1) * 46 * u < e.w + 40; k++) { const id = n0 + k; bamboo(c, (k * 46 - mid) * u, gy, (120 + (id * 53) % 70) * u, id % 3 ? '#5b8a42' : '#79a251'); }
  c.fillStyle = '#c4935c'; c.fillRect(0, gy, e.w, e.h - gy); c.fillStyle = '#8f6236'; c.fillRect(0, gy, e.w, 3);
  c.fillStyle = 'rgb(90 52 20 / .35)'; for (let k = 0; k < 14; k++) c.fillRect((((k * 73 - d) % 1022) + 1022) % 1022 * u, gy + 10 + (k % 4) * (e.h - gy) * 0.2, 16 * u, 3);
  for (const o of w.course.slice(Math.max(0, w.i - 1), w.i + 6)) {
    const x = (o.x - d + ax) * u, wd = o.w * u, hh = o.h * u;
    if (x > e.w + 10 || x + wd < -10) continue;
    if (o.k === 'fence') { for (const k of [0.12, 0.88]) line(c, [[x + wd * k, gy + 2], [x + wd * k, gy - hh]], '#6b4526', 5 * u + 1); for (const k of [0.3, 0.7]) line(c, [[x - 5 * u, gy - hh * k], [x + wd + 5 * u, gy - hh * k]], '#a87542', 5 * u + 1); }
    if (o.k === 'puddle') { oval(c, x + wd / 2, gy + 7 * u, wd / 2, 9 * u, '#3f7fa3'); oval(c, x + wd * 0.42, gy + 5 * u, wd * 0.24, 3 * u, '#9fd0e4'); }
    if (o.k === 'straw') { c.beginPath(); c.moveTo(x - 4 * u, gy + 2); c.quadraticCurveTo(x, gy - hh * 1.02, x + wd / 2, gy - hh); c.quadraticCurveTo(x + wd, gy - hh * 1.02, x + wd + 4 * u, gy + 2); c.closePath(); c.fillStyle = '#e2b74a'; c.fill(); for (let k = 0; k < 7; k++) line(c, [[x + wd * (0.14 + k * 0.12), gy - 3], [x + wd * (0.3 + k * 0.065), gy - hh * (0.75 - Math.abs(k - 3) * 0.06)]], '#b98a2a', 1.3); line(c, [[x + wd / 2, gy - hh], [x + wd / 2, gy - hh * 1.18]], '#7a5426', 3 * u + 1); }
  }
  oval(c, (ax + 22) * u, gy + 4, 24 * u, 4 * u, 'rgb(60 30 10 / .28)');
  const blink = w.t < w.safe && w.lives > 0 && Math.floor(w.t / 110) % 2 && !e.calm;
  if (!blink || w.out) { c.save(); if (w.out && !w.lives) { c.translate((ax + 22) * u, gy - 12 * u); c.rotate(1.3); runner(c, me, 0, 18 * u, 58 * u, 0); } else runner(c, me, (ax + 22) * u, gy + 2, 58 * u, w.y > 0 ? 0.25 : (d / 95) % 1, w.y * u); c.restore(); }
  if (w.mode === 'three') for (let k = 0; k < 3; k++) { const x = 18 + k * 24, y = 20; c.beginPath(); c.moveTo(x, y + 8); c.bezierCurveTo(x - 14, y - 2, x - 6, y - 12, x, y - 4); c.bezierCurveTo(x + 6, y - 12, x + 14, y - 2, x, y + 8); c.fillStyle = k < w.lives ? '#d3222a' : 'rgb(0 0 0 / .25)'; c.fill(); }
}
// everyone on one line, the leader at the right end
export function hopLine(c, list) {
  const best = Math.max(3000, ...list.map((r) => r.d));
  line(c, [[10, 38], [330, 38]], '#8f6236', 4);
  for (const r of [...list].sort((a, b) => a.d - b.d)) { c.globalAlpha = r.out ? 0.45 : 1; runner(c, r.i, 22 + 296 * r.d / best, 37, 26, 0.12); }
  c.globalAlpha = 1;
}
