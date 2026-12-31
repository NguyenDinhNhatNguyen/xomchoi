// Coordinates as printed on each board. The move list uses the same labels, so a move can be found on the board.
const abc = (k) => 'abcdefghijklmnopqrstuvwxyz'[k];
const LETTERS = 'ABCDEFGHJKLMNOPQRST'; // board-game letters skip I
const CN_NUM = ['九', '八', '七', '六', '五', '四', '三', '二', '一'];
export const JP_NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];

export const cellName = (i, w, h) => `${abc(i % w)}${h - Math.floor(i / w)}`;
export const stoneName = (i, w, h) => `${LETTERS[i % w]}${h - Math.floor(i / w)}`;

// Endless caro paper: the first sheet reads A-P and 15-1, and squares keep their name however far the paper grows.
const letters = (k) => (k < 0 ? `-${letters(-k - 1)}` : (k >= 25 ? letters(Math.floor(k / 25) - 1) : '') + 'ABCDEFGHJKLMNOPQRSTUVWXYZ'[k % 25]);
const sheetX = (c) => letters(c - 42), sheetY = (r) => String(57 - r);
export const sheetName = (c, r) => sheetX(c) + sheetY(r);

// [axis, side, label(k)]: 'model-bottom' / 'model-top' put file labels on that model side, whichever way the board is turned.
export function coordsFor(kind, b) {
  const fromBottom = (k) => String(b.h - k);
  switch (kind) {
    case 'xiangqi': return [['x', 'model-bottom', (k) => CN_NUM[k + 9 - b.w]], ['x', 'model-top', (k) => String(k + 1)]];
    case 'shogi': return [['x', 'top', (k) => String(b.w - k)], ['y', 'right', (k) => JP_NUM[k]]];
    case 'caro': if (b.box) return [['x', 'bottom', sheetX], ['x', 'top', sheetX], ['y', 'left', sheetY], ['y', 'right', sheetY]]; // falls through
    case 'go': return [['x', 'bottom', (k) => LETTERS[k]], ['x', 'top', (k) => LETTERS[k]], ['y', 'left', fromBottom], ['y', 'right', fromBottom]];
    case 'dongson': return [['x', 'bottom', (k) => 'abcdefghk'[k]], ['y', 'left', fromBottom]]; // this game writes k, not i
    case 'hex': return [['x', 'top', abc], ['y', 'left', (k) => String(k + 1)]];
    case 'walls': return [['x', 'bottom', (k) => (k % 2 ? '' : abc(k / 2))], ['y', 'left', (k) => (k % 2 ? '' : String((b.h + 1) / 2 - k / 2))]];
    case 'sticks': return [['x', 'bottom', () => ''], ['y', 'left', (k) => `hàng ${k + 1}`]]; // rows are named, matches are not
    case 'triangle': return [['x', 'top', (k) => 'ABCDEFGH'[k]], ['y', 'left', () => '']]; // six dots, letters only
    case 'bridges': return [['x', 'top', (k) => String(k + 1)], ['y', 'left', () => '']]; // regions carry a number
    default: return [['x', 'bottom', abc], ['y', 'left', fromBottom]];
  }
}
