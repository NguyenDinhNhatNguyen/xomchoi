// Drawings for the pen-and-paper games: a squared notebook page, blue ink for side 0, red ink for side 1.
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v); e.append(...kids); return e; };
const wob = (k) => ((Math.sin(k * 127.1) * 43758.5453) % 1) * 1.4; // the same small shake every time a line is redrawn
const ink = (s) => `ink i${s}`;

const cross = (cx, cy, r, s, k, cls = '') => el('path', { class: `${ink(s)} ${cls}`, d: `M${cx - r} ${cy - r}Q${cx + wob(k) * 2} ${cy + wob(k + 1)} ${cx + r} ${cy + r}M${cx + r} ${cy - r + wob(k)}Q${cx - wob(k)} ${cy + wob(k + 2)} ${cx - r + wob(k + 3)} ${cy + r}` });
const ring = (cx, cy, r, s, k, cls = '') => el('path', { class: `${ink(s)} ${cls}`, d: `M${cx + 2} ${cy - r}C${cx - r * 1.3} ${cy - r * 1.1} ${cx - r * 1.3} ${cy + r + wob(k)} ${cx} ${cy + r}C${cx + r * 1.35} ${cy + r} ${cx + r * 1.3 + wob(k + 1)} ${cy - r * 1.1} ${cx - 3} ${cy - r + 1}` });
const mark = (s, ...a) => (s === 0 ? cross(...a) : ring(...a));

export function paperPiece(c, cx, cy, S) {
  const k = cx * 3 + cy;
  if (c.k === 'xo') return [mark(c.s, cx, cy, S * 0.27, c.s, k)];
  if (c.k === 'num') return [el('text', { x: cx, y: cy + 1, class: `ptext hand-num i${c.s}`, 'font-size': S * 0.55 }, c.t)];
  if (c.k === 'cross') return [cross(cx, cy, S * 0.3, 'x', k)];
  if (c.k === 'knight') return [el('g', { transform: `translate(${cx - S * 0.45} ${cy - S * 0.47}) scale(${S * 0.0375})` }, el('path', { class: `horse i${c.s}`, d: 'M6.5 20c0-4.500 3.500-5 4-7.800l-3.200 1.500L5.600 11.300 10.400 7l.9-3.500 1.900 2.600C16.600 7.100 18.300 10.300 17.900 14.200L17.600 20Z' }), el('circle', { class: 'horse-eye', cx: 11.6, cy: 9, r: 0.9 }))];
  if (c.k === 'flower') { // a dandelion clock on its stem
    const y = cy - S * 0.08, rays = Array.from({ length: 10 }, (_, n) => { const a = (n * Math.PI) / 5, x2 = cx + Math.cos(a) * S * 0.27, y2 = y + Math.sin(a) * S * 0.27; return [`M${cx} ${y}L${x2} ${y2}`, el('circle', { cx: x2, cy: y2, r: 1.7, class: 'puff' })]; });
    return [el('path', { class: 'stem', d: `M${cx} ${y}Q${cx + 3} ${cy + S * 0.2} ${cx - 1} ${cy + S * 0.42}` }), el('path', { class: 'rays', d: rays.map((r) => r[0]).join('') }), ...rays.map((r) => r[1]), el('circle', { cx, cy: y, r: 3, class: 'heart' })];
  }
  if (c.k === 'seed') return [el('path', { class: 'rays', d: `M${cx} ${cy + 6}V${cy - 3}M${cx} ${cy - 3}L${cx - 5} ${cy - 8}M${cx} ${cy - 3}V${cy - 9}M${cx} ${cy - 3}L${cx + 5} ${cy - 8}` }), el('ellipse', { cx, cy: cy + 7, rx: 1.8, ry: 3.2, class: 'seed' })];
  return [];
}

// The page and the ruled lines under the squares.
export function paperLines(b, S, pad) {
  const out = [], M = 22, W = b.w * S + pad * 2, H = b.h * S + pad * 2;
  let d = '';
  for (let p = -M + 10; p < W + M; p += 10) d += `M${p} ${-M}V${H + M}`;
  for (let p = -M + 10; p < H + M; p += 10) d += `M${-M} ${p}H${W + M}`;
  out.push(el('path', { d, class: 'oly' }));
  return out;
}
// Drawn over the squares: the player's own ruled lines and the large marks of small boards already won.
export function paperTop(b, S, pad) {
  const out = [], w = b.w * S, h = b.h * S;
  const rule = (x1, y1, x2, y2, k, fat) => out.push(el('path', { class: `rule${fat ? ' fat' : ''}`, d: `M${x1} ${y1}Q${(x1 + x2) / 2 + wob(k)} ${(y1 + y2) / 2 + wob(k + 5)} ${x2} ${y2}` }));
  for (let i = 0; i <= b.w; i++) rule(pad + i * S, pad, pad + i * S, pad + h, i, b.thick && i % b.thick === 0);
  for (let i = 0; i <= b.h; i++) rule(pad, pad + i * S, pad + w, pad + i * S, i + 20, b.thick && i % b.thick === 0);
  for (const { x, y, n, s } of b.big ?? []) {
    out.push(el('rect', { x: pad + x * S + 2, y: pad + y * S + 2, width: n * S - 4, height: n * S - 4, class: 'veil' }));
    if (s !== '-') out.push(mark(s, pad + (x + n / 2) * S, pad + (y + n / 2) * S, n * S * 0.34, s, x + y, 'big'));
  }
  return [el('g', { class: 'over' }, ...out)];
}
