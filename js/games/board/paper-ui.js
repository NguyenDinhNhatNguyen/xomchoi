// Drawings for the small two-player games that began on paper. Each has a table of its own: a meadow, a vine, matches, stars, nails and bands, islands, ropes, wooden tiles.
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v); e.append(...kids); return e; };
const wob = (k) => ((Math.sin(k * 127.1) * 43758.5453) % 1) * 1.4; // the same small shake every time a thing is redrawn
const rnd = (k) => { const x = Math.sin(k * 91.7 + 3.1) * 43758.5453; return x - Math.floor(x); };
const ink = (s) => `ink i${s}`;
const click = (fn) => (e) => { e.stopPropagation(); fn(); };

// The screen is redrawn often; a move must not replay its motion each time, so motions start "ms ago".
let since = 0;
export const setSince = (ms) => { since = Math.round(ms); };
const moving = (cls, dx, dy, wait = 0) => ({ class: cls, style: `--dx:${dx.toFixed(1)}px;--dy:${dy.toFixed(1)}px;animation-delay:${wait - since}ms` });

const cross = (cx, cy, r, s, k, cls = '') => el('path', { class: `${ink(s)} ${cls}`, d: `M${cx - r} ${cy - r}L${cx + r} ${cy + r}M${cx + r} ${cy - r}L${cx - r} ${cy + r}` });
const ring = (cx, cy, r, s, k, cls = '') => el('circle', { class: `${ink(s)} ${cls}`, cx, cy, r });
const mark = (s, ...a) => (s === 0 ? cross(...a) : ring(...a));

function bloom(cx, cy, S, big = 1) { // a dandelion in flower, seen from above
  const petals = (n, r, w, cls) => Array.from({ length: n }, (_, k) => el('ellipse', { cx, cy: cy - r * 0.62, rx: w, ry: r * 0.42, class: cls, transform: `rotate(${(k * 360) / n + wob(k)} ${cx} ${cy})` }));
  const R = S * 0.42 * big;
  return [el('path', { class: 'dleaf', d: [20, 140, 260].map((a) => { const t = (a * Math.PI) / 180, x = cx + Math.cos(t) * S * 0.48, y = cy + Math.sin(t) * S * 0.48, nx = -Math.sin(t) * 6, ny = Math.cos(t) * 6; return `M${cx} ${cy}Q${(cx + x) / 2 + nx} ${(cy + y) / 2 + ny} ${x} ${y}Q${(cx + x) / 2 - nx} ${(cy + y) / 2 - ny} ${cx} ${cy}Z`; }).join('') }),
    ...petals(14, R, 3.1, 'petal'), ...petals(10, R * 0.68, 2.6, 'petal in'), el('circle', { cx, cy, r: 3.4, class: 'heart' })];
}
function parachute(cx, cy) {
  const top = cy - 5, hairs = [-60, -36, -12, 12, 36, 60].map((a) => { const t = (a * Math.PI) / 180; return `M${cx} ${top}L${(cx + Math.sin(t) * 9).toFixed(1)} ${(top - Math.cos(t) * 8).toFixed(1)}`; }).join('');
  return [el('path', { class: 'hair', d: `M${cx} ${cy + 7}V${top}${hairs}` }), el('path', { class: 'hair rim', d: `M${cx - 8} ${top - 4}Q${cx} ${top - 13} ${cx + 8} ${top - 4}` }), el('ellipse', { cx, cy: cy + 9, rx: 2, ry: 3.8, class: 'seed' })];
}
function bee(cx, cy, s) {
  return [el('ellipse', { cx: cx - 7, cy: cy - 9, rx: 7, ry: 4.5, class: 'wing', transform: `rotate(-35 ${cx - 7} ${cy - 9})` }), el('ellipse', { cx: cx + 7, cy: cy - 9, rx: 7, ry: 4.5, class: 'wing', transform: `rotate(35 ${cx + 7} ${cy - 9})` }),
    el('ellipse', { cx, cy: cy + 2, rx: 10, ry: 8, class: `bee i${s}` }), el('path', { class: 'stripe', d: `M${cx - 3} ${cy - 5.500}v15M${cx + 2.500} ${cy - 5.500}v15` }), el('circle', { cx: cx - 9, cy, r: 4.2, class: 'stripe-fill' }), el('circle', { cx: cx - 10.5, cy: cy - 1, r: 1.2, class: 'eye' }), el('path', { class: 'feeler', d: `M${cx - 11} ${cy - 4}q-3 -4 -6 -3M${cx - 9} ${cy - 4}q-1 -5 -4 -6` })];
}

// at: the board, this square, and pos() to find another square.
export function paperPiece(c, cx, cy, S, kind, at = {}) {
  const { b, i, pos } = at;
  if (c.k === 'xo') return [mark(c.s, cx + 1, cy + 2, S * 0.24, 'shade', 0), mark(c.s, cx, cy, S * 0.24, c.s, 0)];
  if (c.k === 'cross') return [el('path', { class: 'burnt', d: `M${cx - 11} ${cy - 11}L${cx + 11} ${cy + 11}M${cx + 11} ${cy - 11}L${cx - 11} ${cy + 11}` })];
  if (c.k === 'num' && kind === 'blackhole') {
    const r = S * (0.26 + (0.17 * +c.t) / (b?.top ?? 10)), k = cx + cy, hole = b?.cells.findIndex((x) => x?.k === 'hole') ?? -1, pulled = hole >= 0 && b.mark.includes(i);
    const [hx, hy] = pulled ? pos(hole) : [cx, cy];
    return [el('g', pulled ? moving('sucked', hx - cx, hy - cy, 500 + 90 * +c.t) : {}, el('circle', { cx, cy, r, class: `planet i${c.s}` }),
      el('path', { class: 'band', d: `M${cx - r * 0.9} ${cy - r * 0.35 + wob(k)}Q${cx} ${cy - r * 0.05} ${cx + r * 0.9} ${cy - r * 0.42}M${cx - r * 0.86} ${cy + r * 0.45}Q${cx} ${cy + r * 0.8} ${cx + r * 0.84} ${cy + r * 0.38}` }),
      ...(c.s ? [el('ellipse', { cx, cy, rx: r * 1.32, ry: r * 0.36, class: 'saturn', transform: `rotate(-18 ${cx} ${cy})` })] : []), el('text', { x: cx, y: cy + 1, class: 'ptext pnum', 'font-size': 15 }, c.t))];
  }
  if (c.k === 'num') return [el('rect', { x: cx - 16, y: cy - 14, width: 32, height: 32, rx: 3, class: 'tile-side' }), el('rect', { x: cx - 16, y: cy - 16, width: 32, height: 31, rx: 3, class: `tile i${c.s}` }), el('path', { class: 'grain', d: `M${cx - 13} ${cy - 9}q12 ${3 + wob(cx)} 26 0M${cx - 13} ${cy + 9}q14 ${-3 + wob(cy)} 26 1` }), el('text', { x: cx, y: cy, class: `ptext tnum i${c.s}`, 'font-size': 19 }, c.t)];
  if (c.k === 'flower') return bloom(cx, cy, S);
  if (c.k === 'seed') {
    if (b?.bloom) return [el('g', moving('opening', 0, 0, 300 + 40 * i), ...bloom(cx, cy, S, 0.8))];
    const src = b?.wind?.src[i], art = parachute(cx, cy);
    if (src == null) return art;
    const [sx, sy] = pos(src), far = Math.hypot(cx - sx, cy - sy) / S;
    return [el('g', moving('flying', sx - cx, sy - cy, 90 * far), ...art)];
  }
  if (c.k === 'pawn') return [el('g', at.from != null ? moving('buzz', ...pos(at.from).map((v, k) => v - [cx, cy][k])) : {}, el('circle', { cx, cy, r: S * 0.42, class: `halo i${c.s}` }), ...bee(cx, cy, c.s))];
  if (c.k === 'juice') return [el('circle', { cx, cy, r: S * 0.49, class: 'nograpes' }), el('path', { class: 'raisin', d: `M${cx - 9} ${cy + 1}q-1 -9 8 -10q10 -1 10 8q1 9 -8 10q-10 1 -10 -8z` }), el('path', { class: 'wrinkle', d: `M${cx - 5} ${cy - 3}q4 3 2 8M${cx + 1} ${cy - 6}q3 5 0 12M${cx + 6} ${cy - 3}q-1 4 -4 8` })];
  if (c.k === 'hole') return [el('circle', { cx, cy, r: S * 0.62, class: 'glow' }), el('ellipse', { cx, cy, rx: S * 0.66, ry: S * 0.2, class: 'disk', transform: `rotate(-14 ${cx} ${cy})` }), el('circle', { cx, cy, r: S * 0.33, class: 'hole' }), el('path', { class: 'disk front', d: `M${cx - S * 0.62} ${cy + S * 0.16}Q${cx} ${cy + S * 0.36} ${cx + S * 0.64} ${cy - S * 0.14}` })];
  return [];
}

// A smooth line through the points, touching the middle of each piece.
export const trace = (p) => `M${p[0]}` + p.slice(1, -1).map((q, i) => { const n = p[i + 2]; return `Q${q} ${i === p.length - 3 ? n : [(q[0] + n[0]) / 2, (q[1] + n[1]) / 2]}`; }).join('') + (p.length === 2 ? `L${p[1]}` : '');

// What a post or an island looks like on its own.
export function paperCell(b, i, cls) {
  const [cx, cy] = b.at[i];
  if (b.polys) return [el('polygon', { points: b.polys[i].join(' '), class: `${cls} region${b.cells[i] ? ` t${b.cells[i].s}` : ''}` })];
  const done = b.caught[i] || b.starts[i] > 1;
  const out = [el('circle', { cx, cy, r: 20, class: `${cls} hit` }), el('ellipse', { cx: cx + 3, cy: cy + 4, rx: 8, ry: 6, class: 'post-shade' }), el('circle', { cx, cy, r: 7.5, class: `post${done ? ' spent' : ''}` }), el('path', { class: 'post-ring', d: `M${cx - 3.5} ${cy}a3.500 3.500 0 1 1 3.500 3.500M${cx - 0.5} ${cy}a1.200 1.200 0 1 1 1 1` })];
  if (b.starts[i] === 1) out.push(el('path', { class: 'tick', d: `M${cx - 6} ${cy + 12}h12` })); // one start used
  return out;
}

// Boards that are not squares: a pyramid, a bunch of grapes (upside-down pyramid) or six nails in a ring.
export function paperShape(b, S) {
  if (b.at) return { W: b.size[0], H: b.size[1], pos: (i) => b.at[i] };
  const n = b.w, row = S * 0.87;
  if (b.shape === 'ring') { const R = 92; return { W: 240, H: 220, pos: (i) => [120 + R * Math.cos((i * 2 * Math.PI) / n), 110 + R * Math.sin((i * 2 * Math.PI) / n)] }; }
  const top = b.shape === 'bunch' ? S * 1.3 : 0; // room for the stalk
  return { W: n * S + 8, H: (n - 1) * row + S + 8 + top, pos: (i) => { const r = Math.floor(i / n), c = i % n; return [4 + S / 2 + (b.shape === 'bunch' ? c + r / 2 : c + (n - 1 - r) / 2) * S, 4 + S / 2 + top + r * row]; } };
}

const ball = (id, stops) => el('radialGradient', { id, cx: '35%', cy: '30%', r: '75%' }, ...stops.map(([o, c]) => el('stop', { offset: o, 'stop-color': c })));

// The table itself, under the squares.
export function paperLines(b, S, W, H, pos, kind) {
  const M = 22, out = [], w = W + 2 * M, h = H + 2 * M, spot = (k) => [rnd(k) * w - M, rnd(k + 500) * h - M];
  if (kind === 'dandelion') { let d = ''; for (let k = 0; k < 46; k++) { const [x, y] = spot(k); d += `M${x} ${y}q-2 -4 -4 -6M${x} ${y}q0 -5 1 -8M${x} ${y}q2 -4 5 -5`; } out.push(el('path', { d, class: 'tuft' })); }
  if (kind === 'blackhole') for (let k = 0; k < 90; k++) { const [x, y] = spot(k); out.push(el('circle', { cx: x, cy: y, r: 0.4 + rnd(k + 9) * 1.1, class: 'star-dot', opacity: 0.35 + rnd(k + 77) * 0.65 })); }
  if (kind === 'triangle' || kind === 'chain') { let d = ''; for (let y = -M + 9; y < H + M; y += 13) d += `M${-M} ${y}q${w / 4} ${wob(y) * 5} ${w / 2} 0t${w / 2} 0`; out.push(el('path', { d, class: 'plank-grain' })); }
  if (kind === 'bridges') { let d = ''; for (let k = 0; k < 40; k++) { const [x, y] = spot(k); d += `M${x} ${y}q4 -4 8 0t8 0`; } out.push(el('path', { d, class: 'wave' })); }
  if (kind === 'lasso') { for (let k = 0; k < 130; k++) { const [x, y] = spot(k); out.push(el('circle', { cx: x, cy: y, r: 0.5 + rnd(k) * 0.9, class: 'grit' })); } }
  if (b.shape === 'bunch') { // the stalk, two leaves and a tendril above the first row
    const x = W / 2, y = pos(0)[1] - S * 0.95;
    out.push(el('path', { class: 'tendril', d: `M${x + 3} ${y - 14}q30 -26 44 -8q6 12 -7 12q-9 -2 -3 -9` }), el('path', { class: 'stalk', d: `M${x} ${y + S * 0.5}q-3 -20 4 -44` }), el('path', { class: 'leaf', d: `M${x} ${y - 6}l-10 -16l-9 4l-6 -10l-10 9l-13 -3l3 12l-9 8l13 4l1 11l12 -5l10 6l4 -11z` }), el('path', { class: 'leaf', d: `M${x + 2} ${y - 6}l8 -15l10 5l6 -9l9 9l12 -2l-3 11l8 9l-12 3l-2 10l-11 -5l-10 5l-4 -11z` }), el('path', { class: 'vein', d: `M${x} ${y - 6}q-20 -8 -40 -8M${x + 2} ${y - 6}q18 -6 38 -6` }));
  }
  out.unshift(el('defs', {}, ball('grape', [['0%', '#c9a3e6'], ['45%', '#7b45a6'], ['100%', '#47206b']]), ball('grapeLit', [['0%', '#fbe7ff'], ['45%', '#b86fe0'], ['100%', '#6f2f9c']]), ball('planet0', [['0%', '#b9e3ff'], ['50%', '#2f7fd6'], ['100%', '#0f2f66']]), ball('planet1', [['0%', '#ffd9b0'], ['50%', '#d9572b'], ['100%', '#6b1d10']]), ball('nail', [['0%', '#ffffff'], ['40%', '#aeb6c0'], ['100%', '#4e5661']])));
  for (const c of b.curves ?? []) { const d = trace(c.pts), [cx, cy] = b.at[c.b]; for (const cls of ['rope-under', `rope-body i${c.s}`, 'rope-twist']) out.push(el('path', { class: cls, d }), el('circle', { class: cls, cx, cy, r: 13 })); }
  for (const l of b.links ?? []) { const [x1, y1] = pos(l.a), [x2, y2] = pos(l.b); out.push(el('path', { class: `cord i${l.s}`, d: `M${x1} ${y1}L${x2} ${y2}` })); }
  for (const l of b.lines ?? []) { // a rubber band goes round both nails, so it shows as two close strands
    const [x1, y1] = pos(l.a), [x2, y2] = pos(l.b), n = Math.hypot(x2 - x1, y2 - y1), ox = (-(y2 - y1) / n) * 3, oy = ((x2 - x1) / n) * 3;
    out.push(el('path', { class: `rubber i${l.s}${l.bold ? ' bold' : ''}`, d: `M${x1 + ox} ${y1 + oy}L${x2 + ox} ${y2 + oy}M${x1 - ox} ${y1 - oy}L${x2 - ox} ${y2 - oy}` }));
  }
  return out;
}
// Drawn over the squares: grooves between them, bridges, and the large marks of small boards already won.
const XO = ['superxo', 'order', 'callrow'];
export function paperTop(b, S, pad, kind) {
  if (b.bridges) return [el('g', { class: 'over' }, ...b.bridges.flatMap(({ s, pts }) => ['under', 'deck', 'plank', `rail i${s}`].map((cls) => el('path', { class: `span ${cls}`, d: trace(pts) })).concat([pts[0], pts.at(-1)].flatMap(([cx, cy]) => [el('rect', { x: cx - 6, y: cy - 6, width: 12, height: 12, class: `pier i${s}` })]))))];
  if (b.shape || b.plain || !XO.includes(kind)) return [];
  const out = [], w = b.w * S, h = b.h * S, rule = (x1, y1, x2, y2, fat) => out.push(el('path', { class: `rule${fat ? ' fat' : ''}`, d: `M${x1} ${y1}L${x2} ${y2}` }));
  for (let i = 0; i <= b.w; i++) rule(pad + i * S, pad, pad + i * S, pad + h, b.thick && i % b.thick === 0);
  for (let i = 0; i <= b.h; i++) rule(pad, pad + i * S, pad + w, pad + i * S, b.thick && i % b.thick === 0);
  for (const { x, y, n, s } of b.big ?? []) {
    out.push(el('rect', { x: pad + x * S + 2, y: pad + y * S + 2, width: n * S - 4, height: n * S - 4, class: `veil v${s}` }));
    if (s !== '-') { const a = [pad + (x + n / 2) * S, pad + (y + n / 2) * S, n * S * 0.3]; out.push(mark(s, a[0] + 2, a[1] + 3, a[2], 'shade', 0, 'big'), mark(s, ...a, s, 0, 'big')); }
  }
  return [el('g', { class: 'over' }, ...out)];
}

// ---------- controls drawn as things ----------
const ARROW = 'M0 -27L11 -10H4.500V13H-4.500V-10H-11Z';
const TURN = { N: 0, NE: 45, E: 90, SE: 135, S: 180, SW: 225, W: 270, NW: 315 };
const SAY = { N: 'lên', NE: 'lên phải', E: 'sang phải', SE: 'xuống phải', S: 'xuống', SW: 'xuống trái', W: 'sang trái', NW: 'lên trái' };
export const windName = (k) => SAY[k];
// A compass with eight big arrows. left: how many times each wind can still blow.
export function compass({ left, aim, mine, onPick }) {
  const g = Object.entries(TURN).map(([k, a]) => {
    const t = (a * Math.PI) / 180, x = 120 + Math.sin(t) * 84, y = 120 - Math.cos(t) * 84, ok = mine && left[k] > 0;
    return el('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})`, class: `wind${left[k] ? '' : ' used'}${aim === k ? ' on' : ''}${ok ? ' can' : ''}`, role: 'button', tabindex: ok ? 0 : null, 'aria-disabled': String(!ok), 'aria-label': `Gió thổi ${SAY[k]}${left[k] ? '' : ', đã dùng'}` },
      el('circle', { r: 29, class: 'disc' }), el('path', { d: ARROW, transform: `rotate(${a})`, class: 'arrow' }), ...(left[k] > 1 ? [el('text', { x: 20, y: 24, class: 'twice' }, '2')] : []), ...(left[k] ? [] : [el('path', { d: 'M-17 -17L17 17', class: 'gone' })]));
  });
  Object.keys(TURN).forEach((k, n) => { if (mine && left[k] > 0) { g[n].addEventListener('click', click(() => onPick(k))); g[n].addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(k); } }); } });
  return el('svg', { viewBox: '0 0 240 240', class: 'compass' }, el('circle', { cx: 120, cy: 120, r: 118, class: 'rim' }), el('circle', { cx: 120, cy: 120, r: 46, class: 'hub' }), el('path', { class: 'gust', d: 'M96 112h30q9 0 9 -7t-8 -6M92 122h48q9 0 9 8t-9 7M100 132h22q8 0 8 6t-7 6' }), ...g);
}

// Arrows at the head of each row and column of Gọi hàng.
export function rowHeads(b, S, pos, moves, aim, onPick) {
  return b.heads.map(({ key, cells }) => {
    const row = key[0] === 'r', [x, y] = pos(cells[row ? cells.length - 1 : 0]), ok = moves.some((m) => m.key === key), px = row ? x + S * 0.5 + 19 : x, py = row ? y : y - S * 0.5 - 19;
    const g = el('g', { transform: `translate(${px} ${py})`, class: `head${ok ? ' can' : ''}${aim === key ? ' on' : ''}`, role: 'button', 'aria-disabled': String(!ok), 'aria-label': row ? `Gọi hàng ${b.h - +key[1]}` : `Gọi cột ${'abcdef'[+key[1]]}` }, el('circle', { r: 15, class: 'disc' }), el('path', { d: ARROW, transform: `rotate(${row ? 270 : 180}) scale(.38) translate(0 7)`, class: 'arrow' }));
    if (ok) g.addEventListener('click', click(() => onPick(key)));
    return g;
  });
}

// Matches on a table. picked: { r, js } sticks chosen but not taken yet.
export function matchTable(b, picked, mine, onPick) {
  const W = 350, y = (r) => 46 + r * 76, gap = Math.min(41, 290 / b.w), H = 26 + b.rows.length * 76, x = (n, j) => 201 + (j - (n - 1) / 2) * gap;
  const match = (r, n, j, attrs = {}) => el('g', attrs, el('path', { class: 'm-shade', d: `M${x(n, j) + 4} ${y(r) - 20}v50` }), el('path', { class: 'm-stick', d: `M${x(n, j) + wob(r * 9 + j)} ${y(r) - 22}L${x(n, j) - wob(r * 9 + j)} ${y(r) + 28}` }), el('ellipse', { cx: x(n, j) + wob(r * 9 + j), cy: y(r) - 24, rx: 5, ry: 7.5, class: 'm-head' }), el('ellipse', { cx: x(n, j) - 1.5 + wob(r * 9 + j), cy: y(r) - 27, rx: 1.5, ry: 2.5, class: 'm-shine' }));
  const out = [el('rect', { width: W, height: H, class: 'table' }), el('path', { class: 'plank-grain', d: [40, 82, 118, 160, 199, 240, 281, 322, 371].map((v) => `M0 ${v}q80 ${wob(v) * 6} 175 0t175 0`).join('') }), el('path', { class: 'seam', d: b.rows.slice(1).map((_, r) => `M0 ${84 + r * 76}H350`).join('') })];
  b.rows.forEach((n, r) => {
    out.push(el('text', { x: 10, y: y(r) - 2, class: 'm-row' }, `Hàng ${r + 1}`), el('text', { x: 10, y: y(r) + 15, class: 'm-count' }, `${n} que`));
    for (let j = 0; j < n; j++) {
      const on = picked?.r === r && picked.js.has(j), g = match(r, n, j, { class: `match${on ? ' on' : ''}${mine ? ' can' : ''}`, role: 'button', 'aria-pressed': String(on), 'aria-label': `Que ${j + 1} ở hàng ${r + 1}` });
      g.prepend(el('rect', { x: x(n, j) - gap / 2, y: y(r) - 37, width: gap, height: 74, class: 'm-hit' }));
      if (mine) g.addEventListener('click', click(() => onPick(r, j)));
      out.push(g);
    }
  });
  if (b.took) for (let j = 0; j < b.took.k; j++) out.push(match(b.took.r, b.took.k, j, moving('taken', 60 + j * 14, b.took.s ? -190 : 190, j * 70)));
  return el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'bsvg v-sticks' }, ...out);
}
