// Coordinates as printed on each board. The move list uses the same labels, so a move can be found on the board.
const abc = (k) => 'abcdefghijklmnopqrstuvwxyz'[k];
const LETTERS = 'ABCDEFGHJKLMNOPQRST'; // board-game letters skip I
const CN_NUM = ['九', '八', '七', '六', '五', '四', '三', '二', '一'];
export const JP_NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];

export const cellName = (i, w, h) => `${abc(i % w)}${h - Math.floor(i / w)}`;
export const stoneName = (i, w, h) => `${LETTERS[i % w]}${h - Math.floor(i / w)}`;

// [axis, side, label(k)]: 'model-bottom' / 'model-top' put file labels on that model side, whichever way the board is turned.
export function coordsFor(kind, b) {
  const fromBottom = (k) => String(b.h - k);
  switch (kind) {
    case 'xiangqi': return [['x', 'model-bottom', (k) => CN_NUM[k]], ['x', 'model-top', (k) => String(k + 1)]];
    case 'shogi': return [['x', 'top', (k) => String(b.w - k)], ['y', 'right', (k) => JP_NUM[k]]];
    case 'go': case 'caro': return [['x', 'bottom', (k) => LETTERS[k]], ['x', 'top', (k) => LETTERS[k]], ['y', 'left', fromBottom], ['y', 'right', fromBottom]];
    case 'hex': return [['x', 'top', abc], ['y', 'left', (k) => String(k + 1)]];
    case 'walls': return [['x', 'bottom', (k) => (k % 2 ? '' : abc(k / 2))], ['y', 'left', (k) => (k % 2 ? '' : String((b.h + 1) / 2 - k / 2))]];
    case 'triangle': return [['x', 'top', (k) => 'ABCDEF'[k]], ['y', 'left', () => '']]; // six dots, letters only
    case 'bridges': return [['x', 'top', (k) => String(k + 1)], ['y', 'left', () => '']]; // regions carry a number
    default: return [['x', 'bottom', abc], ['y', 'left', fromBottom]];
  }
}
