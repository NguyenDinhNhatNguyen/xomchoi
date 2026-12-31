// Pictures for the "Cách đi từng quân" section of the guides.
import { h } from '../../ui.js';
import { svg, pieceEl } from './ui.js';
import { triMap } from './triarmy-art.js';
import { vietBoard } from './viet-art.js';
import { HOWTO, howtoBoard } from './howto.js';

const S = 40;
function picture(kind, card) {
  const { w, h: H, view, marks } = howtoBoard(kind, card), [x0, y0, cw, ch] = card.crop, out = [];
  const px = (x) => (x - x0 + 0.5) * S, py = (y) => (y - y0 + 0.5) * S, line = (a, b, c, d) => out.push(svg('line', { x1: px(a), y1: py(b), x2: px(c), y2: py(d), class: 'bline' }));
  if (kind === 'triarmy') out.push(...triMap((i) => [px(i % w), py(Math.floor(i / w))], S));
  else if (kind === 'xiangqi') {
    out.push(svg('rect', { width: cw * S, height: ch * S, class: 'bboard' }));
    for (let y = 0; y < H; y++) line(0, y, w - 1, y);
    for (let x = 0; x < w; x++) if (x === 0 || x === w - 1) line(x, 0, x, H - 1); else { line(x, 0, x, 4); line(x, 5, x, H - 1); }
    line(3, 7, 5, 9); line(5, 7, 3, 9); line(3, 0, 5, 2); line(5, 0, 3, 2);
    if (y0 <= 4 && y0 + ch > 5) out.push(svg('text', { x: cw * S / 2, y: py(4.5), class: 'river ptext' }, 'sông'));
  } else if (kind === 'janggi') {
    out.push(svg('rect', { width: cw * S, height: ch * S, class: 'bboard' }));
    for (let y = 0; y < H; y++) line(0, y, w - 1, y);
    for (let x = 0; x < w; x++) line(x, 0, x, H - 1);
    line(3, 7, 5, 9); line(5, 7, 3, 9); line(3, 0, 5, 2); line(5, 0, 3, 2);
  } else {
   out.push(...vietBoard(kind, view, (i) => [px(i % w), py(Math.floor(i / w))], S));
   for (let y = y0; y < y0 + ch; y++) for (let x = x0; x < x0 + cw; x++) out.push(svg('rect', { x: (x - x0) * S, y: (y - y0) * S, width: S, height: S, class: `cell${kind === 'chess' && (x + y) % 2 ? ' dark' : ''} ${view.terrain?.[y * w + x] ?? ''}`, ...(kind === 'chess' ? {} : { stroke: '#3d2a10', 'stroke-width': 1 }) }));
  }
  for (let y = y0; y < y0 + ch; y++) for (let x = x0; x < x0 + cw; x++) {
    const i = y * w + x, c = view.cells[i];
    if (c) out.push(...pieceEl(kind, c, px(x), py(y), S));
    if (marks.has(i)) out.push(marks.get(i) ? svg('circle', { cx: px(x), cy: py(y), r: S * 0.46, class: 'hw-take' }) : svg('circle', { cx: px(x), cy: py(y), r: S * 0.17, class: 'hw-go' }));
  }
  const defs = svg('defs', {}, svg('radialGradient', { id: 'woodDisc' }, svg('stop', { offset: '0%', 'stop-color': '#f8e2b4' }), svg('stop', { offset: '100%', 'stop-color': '#dcb676' })),
    svg('linearGradient', { id: 'koma', x1: '0', y1: '0', x2: '0', y2: '1' }, svg('stop', { offset: '0%', 'stop-color': '#f6dca0' }), svg('stop', { offset: '100%', 'stop-color': '#d8b062' })));
  return svg('svg', { viewBox: `0 0 ${cw * S} ${ch * S}`, class: `bsvg v-${kind} g-${view.grid}`, role: 'img', 'aria-label': `Hình cách đi: ${card.name}` }, defs, ...out);
}

// The list of cards, or null when the game has no piece moves to show.
export function moveCards(kind) {
  if (!HOWTO[kind]) return null;
  return h('div', {}, h('p', { class: 'hw-key' }, h('i', { class: 'go' }), 'đi tới được', h('i', { class: 'take' }), 'ăn được quân ở đó'),
    h('div', { class: 'hw-list' }, HOWTO[kind].map((c) => h('div', { class: 'hw' }, h('div', { class: 'hw-pic', style: `--n:${c.crop[2]}` }, picture(kind, c)), h('div', {}, h('strong', {}, c.name), h('p', {}, c.say))))));
}
