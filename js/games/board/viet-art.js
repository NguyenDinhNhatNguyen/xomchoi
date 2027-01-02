// Drawings for the three modern Vietnamese boards: Cờ Toán, Cờ Mặt Trời, Cờ Đông Sơn. Fixed shapes, drawn here.
import { svg } from './ui.js';

const ring = (n, cx, cy, R, r, cls, turn = -Math.PI / 2) => Array.from({ length: n }, (_, k) => { const a = turn + (2 * Math.PI * k) / n; return svg('circle', { cx: cx + R * Math.cos(a), cy: cy + R * Math.sin(a), r, class: cls }); });
const text = (cx, cy, t, cls, size) => svg('text', { x: cx, y: cy, class: `ptext ${cls}`, 'font-size': size }, t);
const DOTS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, 1], [0, -1], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]] };

// 24 x 24 signs in the manner of bronze-age drawings
const SIGN = {
  T: 'M12 3l2 6-2 5-2-5zM6 5l3.500 5L10 15 6 11zM18 5l-3.500 5L14 15l4-4zM3 10l4 3 2 4-5-3zM21 10l-4 3-2 4 5-3zM8 18h8v2.500H8z', // feather crown
  L: 'M11 3h2v18h-2zM13 5c5 0 7 2 8 5-3 3-5 3-8 2zM11 6.500H8v3h3z', // bronze axe
  B: 'M4 4c5-2 9-2 12 0v7c0 5-3 8-6 9-3-1-6-4-6-9zM19 2l2 4-1.200 1v14h-1.600V7L17 6z', // shield and spear
  D: 'M12 2l2.500 11h-5zM7 13h10v2H7zM11 15h2v5h-2zM10 20h4v2h-4z', // dagger
  V: 'M3 10c0-4 4-6 9-6 5 0 8 3 8 7l1 7h-2l-1.500-4L16 20h-3v-5H9v5H6v-5c-1 1-1 3-1 5H3zM6.500 9a1 1 0 1 0 .1 0z', // elephant
  N: 'M7 21c0-5 1-7 3-9l-4 1-2-2 4-5 2-4 2 3c5 1 7 5 7 9v7zM10 7.500a.9.9 0 1 0 .1 0z', // horse
  G: 'M4 9l3-1 1-4 1.500 2L11 4l.500 4c1 3 3 4 5 3 1-3 3-5 5-5-1 7-3 11-8 11v3h2v1.500h-5V17C6 16 5 13 5.500 10.500z', // rooster
};
const TAG = { T: 'Thần', L: 'Lạc', B: 'Bộ', D: 'Đinh', V: 'Voi', N: 'Ngựa', G: 'Gà' };
// Cờ Đông Sơn, the water side: its three gifts are sea creatures (DS15)
const SEA = {
  V: ['Cá Voi', 'M2 13C2 8.500 6 7 10 7c4 0 6 2.500 7.500 5.500 1-.5 1.500-2 1.500-4L16 6.500l3-1 1.500 1.500 2-2L22 8l-1.500 1c.5 6-3 10-10 10C5 19 2 17 2 13zM6.500 11.500a1 1 0 1 0 .1 0zM7.300 6C7.300 4 6 3.200 4 3.500 5.500 1.800 8 2.500 8 4c0-1.500 2.500-2.200 4-.5-2-.3-3.300.5-3.300 2.500z'],
  N: ['Cá Ngựa', 'M11 2.500l1 1.500 2-1.500.3 2.500c2.200 1 2.700 3 1.700 5-.8 1.500-.5 2 .5 3.500 1.500 2.500.5 5.500-2 7-2 1.200-5 .5-5-1.800 0-1.700 2-2.200 2.800-1l-1 .6c-.3.8.7 1 1.400.5 1.300-1 1-3-.3-4.300C10 12.500 9.500 11 10.500 9L6 9.500V7.700L10 7c0-1.500.3-3 1-4.500zM12.500 6a.8.8 0 1 0 .1 0zM17 9l3-.5-.5 4.500-2.500-1z'],
  G: ['Cá Gà', 'M2 12c2-4 5-5.500 8.500-5.500 3 0 5.500 1.500 7 4l4.500-4c-.7 3.500-.7 7.500 0 11l-4.500-4c-1.500 2.500-4 4-7 4C7 17.500 4 16 2 12zM6 10.500a1 1 0 1 0 .1 0zM4.500 7.800C3.500 5.500 5 4 6 5.500 6 3 8 2.500 8.500 5 9.500 2.500 11.500 3.500 11 5.500c-2.500-.1-4.700.8-6.500 2.300zM4 15.500c-.5 2 .3 3.500 1.500 4 .8-1 .9-2 .7-2.800z'],
};

export function vietPiece(kind, c, cx, cy, S) {
  const u = S / 40, disc = (r) => [svg('circle', { cx, cy: cy + 1.5 * u, r: r * u, class: 'shadow' }), svg('circle', { cx, cy, r: r * u, class: `vdisc p${c.s}` })];
  if (kind === 'maths') { // the number, and as many dots round the rim as on the real pieces
    const n = +c.t;
    return [...disc(17.5), ...ring(n, cx, cy, 14.2 * u, 1.7 * u, `vdot p${c.s}`), text(cx, cy + 0.5 * u, c.t, `vnum p${c.s}`, 17 * u)];
  }
  if (kind === 'sun') {
    if (c.t === '0') return [...disc(17.5), ...Array.from({ length: 12 }, (_, k) => { const a = (Math.PI * k) / 6; return svg('path', { d: `M${cx + 8 * u * Math.cos(a - 0.2)} ${cy + 8 * u * Math.sin(a - 0.2)}L${cx + 14 * u * Math.cos(a)} ${cy + 14 * u * Math.sin(a)}L${cx + 8 * u * Math.cos(a + 0.2)} ${cy + 8 * u * Math.sin(a + 0.2)}Z`, class: 'vsun' }); }), svg('circle', { cx, cy, r: 6.5 * u, class: 'vsun' })];
    return [...disc(16.5), ...DOTS[c.t].map(([x, y]) => svg('circle', { cx: cx + x * 6 * u, cy: cy + y * 6 * u, r: 3.4 * u, class: `vdot p${c.s}` }))];
  }
  const [tag, sign] = (c.s === 0 && SEA[c.t]) || [TAG[c.t], SIGN[c.t]], tight = tag.length > 5; // a long name in smaller letters stays inside its square
  const w = (tag.length * (tight ? 4.6 : 5.4) + (tight ? 4 : 5)) * u, small = 'BD'.includes(c.t);
  return [...disc(small ? 15.5 : 18), svg('path', { d: sign, class: `vsign p${c.s}`, 'fill-rule': 'evenodd', transform: `translate(${cx - 11 * u} ${cy - 16 * u}) scale(${0.92 * u})` }),
    svg('rect', { x: cx - w / 2, y: cy + 7 * u, width: w, height: 10.5 * u, class: `vtag p${c.s}` }), text(cx, cy + 12.6 * u, tag, `vtag-t p${c.s}`, (tight ? 7.8 : 9) * u)];
}

// What lies on the board under the pieces. pos gives the middle of a square on screen.
export function vietBoard(kind, b, pos, S) {
  if (!['maths', 'sun', 'dongson'].includes(kind)) return [];
  const [[x1, y1], [x2, y2]] = [pos(0), pos(b.w * b.h - 1)], field = svg('rect', { x: Math.min(x1, x2) - S / 2, y: Math.min(y1, y2) - S / 2, width: b.w * S, height: b.h * S, class: 'field' });
  if (kind === 'dongson') { // the drum over the nine palace squares
    const [cx, cy] = pos(40), star = Array.from({ length: 28 }, (_, k) => { const a = (Math.PI * k) / 14, r = k % 2 ? S * 0.16 : S * 0.46; return `${cx + r * Math.sin(a)},${cy - r * Math.cos(a)}`; }).join(' ');
    return [field, svg('rect', { x: cx - 1.5 * S, y: cy - 1.5 * S, width: 3 * S, height: 3 * S, class: 'drum-bed' }), ...[1.47, 1.34, 1.02, 0.9, 0.52].map((k, i) => svg('circle', { cx, cy, r: S * k, class: i % 2 ? 'drum-line' : 'drum-ring' })),
      ...ring(36, cx, cy, S * 1.4, 1.5, 'drum-dot'), ...Array.from({ length: 24 }, (_, k) => { const a = (Math.PI * k) / 12; return svg('path', { d: `M${cx + S * 1.05 * Math.cos(a)} ${cy + S * 1.05 * Math.sin(a)}L${cx + S * 1.3 * Math.cos(a + 0.12)} ${cy + S * 1.3 * Math.sin(a + 0.12)}`, class: 'drum-line' }); }),
      svg('polygon', { points: star, class: 'drum-star' })];
  }
  if (kind === 'maths') return [field, ...[13, 85].map((i) => { const [x, y] = pos(i), d = S / 2; return svg('path', { d: `M${x - d} ${y - d}L${x + d} ${y + d}M${x + d} ${y - d}L${x - d} ${y + d}`, class: 'home-x' }); })];
  return [field];
}
