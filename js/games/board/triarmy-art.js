// Drawings for Cờ Tư Lệnh: the coast map and the piece emblems (own art, 24x20 boxes).
import { svg } from './ui.js';
import { W, H } from './triarmy.js';

const EMBLEM = {
  C: 'M12 0l2.9 6.2 6.8.8-5 4.6 1.3 6.7L12 15l-6 3.3 1.3-6.7-5-4.6 6.8-.8z',
  H: 'M11 0h8l-2.5 2.2L19 4.5h-6.5V7L22 18H2L11 7zM9.5 18h5v-5h-5z',
  I: 'M12 0a5 5 0 015 5h1.5v1.8h-13V5H7a5 5 0 015-5zM8.5 7.8h7v1.7a3.5 3.5 0 01-7 0zM4 19c0-3.8 3-5.4 8-5.4s8 1.6 8 5.4z',
  M: 'M12 0l10.5 6.8h-21zM8.5 7.8h7v1.7a3.5 3.5 0 01-7 0zM4 19c0-3.8 3-5.4 8-5.4s8 1.6 8 5.4z',
  E: 'M2 7c5.5-6.5 14.5-6.5 20 0l-1.7 1.7C18 6.5 15.7 5.4 13.5 5.1V19h-3V5.1C8.3 5.4 6 6.5 3.7 8.7z',
  T: 'M7.5 3.5h7.5l1.2 1.8H24v1.9h-7.5V9h-10zM3 10h18l2 3.5-2.5 4.5h-17L1 13.5zM6 12.5a1.7 1.7 0 100 3.4 1.7 1.7 0 000-3.4zm6 0a1.7 1.7 0 100 3.4 1.7 1.7 0 000-3.4zm6 0a1.7 1.7 0 100 3.4 1.7 1.7 0 000-3.4z',
  A: 'M3 10.5L20 0l2.2 3.5L13 9.6a5 5 0 11-7.3 2.6L4.5 13zM10.3 11.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5zM15.5 14.5L23 17v2l-8.5-2z',
  F: 'M5 0h2.4l4 9H8.6zM12 0h2.4l2 9h-2.9zM6 10h13l2.5 4.5h-18zM6.5 15.5h12V19h-12z',
  L: 'M12 0c2.3 2 3 4.2 3 6.5V12l3.5 3.5V19h-13v-3.5L9 12V6.5C9 4.2 9.7 2 12 0z',
  P: 'M12 0c1.2 0 1.8 1.5 1.8 3.3V7L23 12.2v2.3l-9.2-2.4v4l2.8 1.9V20L12 18.7 7.4 20v-2l2.8-1.9v-4L1 14.5v-2.3L10.2 7V3.3C10.2 1.5 10.8 0 12 0z',
  N: 'M1 12h22l-3.5 7H4.5zM6.5 7.5h10V11h-10zM10 1h3v5.5h-3zM17.5 8.8H23v1.7h-5.5z',
};
const TAG = { C: 'Tư lệnh', H: 'Chỉ huy', I: 'Bộ binh', M: 'Dân quân', E: 'Công binh', T: 'Xe tăng', A: 'Pháo', F: 'Cao xạ', L: 'Tên lửa', P: 'Máy bay', N: 'Tàu' };
const emblem = (t, cx, cy, w) => svg('path', { d: EMBLEM[t], transform: `translate(${cx - w / 2} ${cy - w * 0.4}) scale(${w / 24})`, class: 'tri-emblem', 'fill-rule': 'evenodd' });

export function triPiece(c, cx, cy, S) {
  const tag = TAG[c.t], w = 5 + tag.length * 4.1, out = [];
  out.push(svg('circle', { cx, cy, r: S * 0.45, class: `tri-disc p${c.s}${c.hero ? ' hero' : ''}` }), emblem(c.t, cx, cy - S * 0.1, S * 0.5));
  out.push(svg('rect', { x: cx - w / 2, y: cy + S * 0.17, width: w, height: 11, rx: 2, class: `tri-tag p${c.s}` }), svg('text', { x: cx, y: cy + S * 0.17 + 5.8, class: 'ptext tri-t' }, tag));
  (c.on ?? []).forEach((q, k) => { // who is on board
    const x = cx + S * 0.34 - k * S * 0.68, y = cy - S * 0.34;
    out.push(svg('circle', { cx: x, cy: y, r: S * 0.21, class: `tri-disc rider p${c.s}${q.hero ? ' hero' : ''}` }), emblem(q.t, x, y, S * 0.27));
  });
  return out;
}

// pos(i) gives the point of a cell; the map is linear in it, so it also follows a turned board.
export function triMap(pos, S) {
  const o = pos(0), ux = pos(1)[0] - o[0], uy = pos(W)[1] - o[1], p = (x, y) => `${o[0] + ux * x} ${o[1] + uy * y}`, out = [];
  const add = (d, cls) => out.push(svg('path', { d, class: cls }));
  const far = W - 0.35, low = H - 0.35, up = -0.65;
  add(`M${p(up, up)}L${p(far, up)}L${p(far, low)}L${p(up, low)}Z`, 'tri-land');
  let shore = `L${p(2.15, up)}`;
  for (let y = 0; y < H; y++) shore += `Q${p(y % 2 ? 2.4 : 1.95, y - 0.1)} ${p(2.15, y + 0.35)}`;
  shore += `L${p(2.15, low)}`;
  add(`M${p(up, up)}${shore}L${p(up, low)}Z`, 'tri-sea'); add(`M${p(2.15, up)}${shore}`, 'tri-bank');
  // the river: wide where ships may go (files c to e), narrow after the first ford
  const north = `${p(2.15, 4.78)}Q${p(3.2, 4.85)} ${p(4.35, 4.8)}Q${p(4.75, 5.1)} ${p(5.5, 5.17)}Q${p(6.6, 5.05)} ${p(7.6, 5.18)}T${p(far, 5.15)}`;
  const south = `${p(far, 5.85)}Q${p(9, 5.95)} ${p(7.6, 5.82)}T${p(5.5, 5.83)}Q${p(4.75, 5.9)} ${p(4.35, 6.2)}Q${p(3.2, 6.15)} ${p(2.15, 6.22)}`;
  add(`M${north}L${south}L${p(1.7, 6.22)}L${p(1.7, 4.78)}Z`, 'tri-sea'); add(`M${north}M${south}`, 'tri-bank');
  for (const x of [5, 7]) for (const [dx, dy, r] of [[-0.2, 0.28, 5], [0.15, 0.36, 6], [-0.12, 0.52, 6.5], [0.2, 0.6, 5], [-0.05, 0.75, 5.5]]) { const [cx, cy] = p(x + dx, 5 + dy).split(' '); out.push(svg('ellipse', { cx, cy, rx: r, ry: r * 0.7, class: 'tri-stone' })); }
  for (let y = 0; y < H; y++) add(`M${p(0, y)}L${p(W - 1, y)}`, 'tri-line');
  for (let x = 0; x < W; x++) add(`M${p(x, 0)}L${p(x, H - 1)}`, 'tri-line');
  const [bx, by] = p(0.5, 5.5).split(' '); out.push(svg('text', { x: bx, y: by, class: 'ptext tri-word' }, 'BIỂN'));
  return out;
}
export const triZone = (b, pos, S) => b.zones.flatMap((z, s) => z.map((i) => { const [x, y] = pos(i); return svg('rect', { x: x - S / 2 + (s ? 3 : 0), y: y - S / 2 + (s ? 3 : 0), width: S - (s ? 6 : 0), height: S - (s ? 6 : 0), class: `tri-zone p${s}` }); }));
