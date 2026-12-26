// Drawings for Trận giấu quân: upright blocks, own emblems (24x20 boxes).
import { svg } from './ui.js';

const EMBLEM = {
  F: 'M5 0h2v20H5zM8 1c4-2 7 2 12 0v9c-5 2-8-2-12 0z',
  B: 'M11 6a7 7 0 100 14 7 7 0 000-14zM13 5.500l2-2.500 2 1.500-2 2.500zM17.500 2.500C18 .5 20 0 22 1l-.6 1.500c-1.400-.6-2.300-.2-2.500 1z',
  S: 'M6 0h12l1.500 5H23v2H1V5h3.500zM4 9h7v3.500a3.500 3.500 0 01-7 0zM13 9h7v3.500a3.500 3.500 0 01-7 0zM10 9.500h4V11h-4z',
  3: 'M2 7C7 1 17 1 22 7l-1.600 1.500C18.500 6.300 16 5.100 13.500 4.800V20h-3V4.800C8 5.100 5.500 6.300 3.600 8.500z',
  2: 'M1 7l13-5 1.500 4L2.500 11zM15.500 1.200l5-1.900 2.200 6-5 1.900zM8 10l3-1.200 1 2.600L15 20h-2l-2.600-6L8 20H6l3-8z',
  T: 'M2 4l5 5 5-8 5 8 5-5-2 12H4zM4 17.500h16V20H4z',
};
export function hidePiece(c, cx, cy, S) {
  const w = S * 0.76, h = S * 0.86, x = cx - w / 2, y = cy - h / 2;
  // the block and its three battlements
  const d = `M${x} ${y + 5}V${y}h${w * 0.22}v3h${w * 0.17}v-3h${w * 0.22}v3h${w * 0.17}v-3H${x + w}V${y + h}H${x}Z`;
  const out = [svg('path', { d, class: `hd-block p${c.s}${c.hid ? ' back' : ''}` })];
  if (c.hid) return [...out, svg('path', { d: `M${cx - w * 0.28} ${cy - h * 0.16}L${cx + w * 0.28} ${cy + h * 0.32}M${cx + w * 0.28} ${cy - h * 0.16}L${cx - w * 0.28} ${cy + h * 0.32}`, class: 'hd-cross' })];
  const num = c.t === 'T' ? '10' : /\d/.test(c.t) ? c.t : null, art = EMBLEM[c.t];
  const draw = (k, ax, ay) => svg('path', { d: art, transform: `translate(${ax} ${ay}) scale(${k})`, class: 'hd-emblem', 'fill-rule': 'evenodd' });
  if (num) out.push(svg('text', { x: cx, y: art ? cy + S * 0.02 - 2 : cy + 3, class: 'ptext hd-num', 'font-size': art ? 17 : 21 }, num));
  if (art) out.push(num ? draw(0.42, cx - 5, cy + S * 0.17) : draw(0.85, cx - 10.2, cy - 6));
  if (c.seen) out.push(svg('path', { d: `M${x + w - 9} ${y + h - 9}h9v9z`, class: 'hd-seen' })); // this one is known to the other side
  return out;
}
