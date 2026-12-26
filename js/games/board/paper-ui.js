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
  if (c.k === 'pawn') return [el('circle', { cx, cy, r: S * 0.27, class: `pawn i${c.s}` }), el('circle', { cx: cx - S * 0.08, cy: cy - S * 0.09, r: S * 0.06, class: 'shine' })];
  if (c.k === 'juice') return [el('circle', { cx, cy, r: S * 0.43, class: 'juice' }), el('path', { class: 'hatch', d: [-0.24, -0.08, 0.08, 0.24].map((o) => `M${cx + S * (o - 0.14)} ${cy + S * 0.24}L${cx + S * (o + 0.14)} ${cy - S * 0.24}`).join('') })];
  if (c.k === 'hole') return [el('circle', { cx, cy, r: S * 0.45, class: 'hole' }), el('path', { class: 'swirl', d: `M${cx} ${cy}q${S * 0.1} ${-S * 0.12} ${S * 0.17} ${S * 0.03}t${-S * 0.2} ${S * 0.2}t${-S * 0.28} ${-S * 0.22}t${S * 0.3} ${-S * 0.33}` })];
  if (c.k === 'stick') return [el('path', { class: `stick${c.by == null ? '' : ' gone'}`, d: `M${cx + wob(k)} ${cy - S * 0.36}L${cx - wob(k)} ${cy + S * 0.36}` }), ...(c.by == null ? [] : [el('path', { class: ink(c.by), d: `M${cx - S * 0.26} ${cy + S * 0.2}L${cx + S * 0.26} ${cy - S * 0.2 + wob(k + 1)}` })])];
  if (c.k === 'seed') return [el('path', { class: 'rays', d: `M${cx} ${cy + 6}V${cy - 3}M${cx} ${cy - 3}L${cx - 5} ${cy - 8}M${cx} ${cy - 3}V${cy - 9}M${cx} ${cy - 3}L${cx + 5} ${cy - 8}` }), el('ellipse', { cx, cy: cy + 7, rx: 1.8, ry: 3.2, class: 'seed' })];
  return [];
}

// A smooth line through the points, touching the middle of each piece.
export const trace = (p) => `M${p[0]}` + p.slice(1, -1).map((q, i) => { const n = p[i + 2]; return `Q${q} ${i === p.length - 3 ? n : [(q[0] + n[0]) / 2, (q[1] + n[1]) / 2]}`; }).join('') + (p.length === 2 ? `L${p[1]}` : '');

// What a dot or a region looks like on its own.
export function paperCell(b, i, cls) {
  const [cx, cy] = b.at[i];
  if (b.polys) return [el('polygon', { points: b.polys[i].join(' '), class: `${cls} region${b.cells[i] ? ` t${b.cells[i].s}` : ''}` })];
  const out = [el('circle', { cx, cy, r: 20, class: `${cls} hit` }), el('circle', { cx, cy, r: 5, class: `node${b.caught[i] || b.starts[i] > 1 ? ' spent' : ''}` })];
  if (b.starts[i] === 1) out.push(el('path', { class: 'tick', d: `M${cx - 5} ${cy + 10}h10` })); // one start used
  return out;
}

// Boards that are not squares: a pyramid, a bunch of grapes (upside-down pyramid) or six dots in a ring.
export function paperShape(b, S) {
  if (b.at) return { W: b.size[0], H: b.size[1], pos: (i) => b.at[i] };
  const n = b.w, row = S * 0.87;
  if (b.shape === 'ring') { const R = 92; return { W: 240, H: 220, pos: (i) => [120 + R * Math.cos((i * Math.PI) / 3), 110 + R * Math.sin((i * Math.PI) / 3)] }; }
  const top = b.shape === 'bunch' ? S * 1.3 : 0; // room for the stalk
  return { W: n * S + 8, H: (n - 1) * row + S + 8 + top, pos: (i) => { const r = Math.floor(i / n), c = i % n; return [4 + S / 2 + (b.shape === 'bunch' ? c + r / 2 : c + (n - 1 - r) / 2) * S, 4 + S / 2 + top + r * row]; } };
}

// The page and the ruled lines under the squares.
export function paperLines(b, S, W, H, pos) {
  const out = [], M = 22;
  let d = '';
  for (let p = -M + 10; p < W + M; p += 10) d += `M${p} ${-M}V${H + M}`;
  for (let p = -M + 10; p < H + M; p += 10) d += `M${-M} ${p}H${W + M}`;
  out.push(el('path', { d, class: 'oly' }));
  if (b.shape === 'bunch') { // the stalk and two leaves above the first row
    const x = W / 2, y = pos(0)[1] - S * 0.95;
    out.push(el('path', { class: 'stalk', d: `M${x} ${y + S * 0.5}q-3 -20 4 -44` }), el('path', { class: 'leaf', d: `M${x} ${y - 6}q-14 -24 -46 -16q8 10 2 16q18 10 44 0z` }), el('path', { class: 'leaf', d: `M${x + 2} ${y - 6}q12 -24 44 -18q-6 10 0 16q-20 12 -44 2z` }), el('path', { class: 'vein', d: `M${x} ${y - 6}q-20 -6 -36 -8M${x + 2} ${y - 6}q18 -6 34 -8` }));
  }
  for (const c of b.curves ?? []) out.push(el('path', { class: ink(c.s), d: trace(c.pts) }), el('circle', { class: ink(c.s), cx: b.at[c.b][0], cy: b.at[c.b][1], r: 11 }));
  for (const l of b.lines ?? []) { const [x1, y1] = pos(l.a), [x2, y2] = pos(l.b); out.push(el('path', { class: `${ink(l.s)}${l.s ? ' dash' : ''}${l.bold ? ' bold' : ''}`, d: `M${x1} ${y1}L${x2} ${y2}` })); }
  return out;
}
// Drawn over the squares: the player's own ruled lines and the large marks of small boards already won.
export function paperTop(b, S, pad) {
  if (b.bridges) return [el('g', { class: 'over' }, ...b.bridges.flatMap(({ s, pts }) => ['deck', 'plank', ink(s)].map((cls) => el('path', { class: `span ${cls}`, d: trace(pts) })).concat([pts[0], pts.at(-1)].map(([cx, cy]) => el('circle', { cx, cy, r: 5, class: `pawn i${s}` })))))];
  if (b.shape || b.plain) return [];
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
