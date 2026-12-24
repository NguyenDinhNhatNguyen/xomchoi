// How each piece moves: a small position per piece. The marked points come from the real engine, so the pictures cannot disagree with the rules.
import * as xiangqi from './xiangqi.js';
import * as chess from './chess.js';
import * as shogi from './shogi.js';
import * as jungle from './jungle.js';

// { name, say, at: { 'x,y': piece }, who: the pieces explained, crop: [x, y, w, h] }. Upper case is my side, which moves up.
const mid = (p) => ({ at: { '2,2': p }, who: ['2,2'], crop: [0, 0, 5, 5] });
const koma = (p) => ({ at: { '4,5': p }, who: ['4,5'], crop: [2, 3, 5, 5] });
export const HOWTO = {
  xiangqi: [
    { name: 'Tướng', say: 'Đi 1 bước ngang hoặc dọc, không ra khỏi cung (ô vuông có gạch chéo).', at: { '4,8': 'K' }, who: ['4,8'], crop: [2, 6, 5, 4] },
    { name: 'Sĩ', say: 'Đi chéo 1 bước, không ra khỏi cung.', at: { '4,8': 'A' }, who: ['4,8'], crop: [2, 6, 5, 4] },
    { name: 'Tượng', say: 'Đi chéo đúng 2 bước, không qua sông. Có quân đứng ở giữa đường chéo thì bị cản.', at: { '4,7': 'E', '5,6': 'P' }, who: ['4,7'], crop: [1, 4, 7, 6] },
    { name: 'Mã', say: 'Đi 1 bước thẳng rồi 1 bước chéo ra ngoài. Có quân đứng sát ở bước thẳng thì bị cản hướng đó.', at: { '4,6': 'H', '4,5': 'P' }, who: ['4,6'], crop: [2, 4, 5, 5] },
    { name: 'Xe', say: 'Đi ngang hoặc dọc bao xa cũng được, không nhảy qua quân khác.', at: { '4,6': 'R', '6,6': 'p' }, who: ['4,6'], crop: [1, 4, 7, 5] },
    { name: 'Pháo', say: 'Đi như Xe. Muốn ăn quân thì phải nhảy qua đúng một quân đứng giữa.', at: { '2,6': 'C', '4,6': 'P', '6,6': 'h' }, who: ['2,6'], crop: [1, 4, 7, 5] },
    { name: 'Tốt', say: 'Chưa qua sông: tiến 1 bước. Qua sông rồi: tiến hoặc sang ngang 1 bước. Không bao giờ lùi.', at: { '2,6': 'P', '5,3': 'P' }, who: ['2,6', '5,3'], crop: [1, 2, 6, 5] },
  ],
  chess: [
    { name: 'Vua', say: 'Đi 1 ô theo mọi hướng, không được vào ô đang bị địch nhắm tới.', ...mid('K') },
    { name: 'Hậu', say: 'Đi ngang, dọc hoặc chéo bao xa cũng được.', ...mid('Q') },
    { name: 'Xe', say: 'Đi ngang hoặc dọc bao xa cũng được.', ...mid('R') },
    { name: 'Tượng', say: 'Đi chéo bao xa cũng được, nên luôn ở nguyên một màu ô.', ...mid('B') },
    { name: 'Mã', say: 'Đi chữ L: 2 ô thẳng rồi 1 ô ngang. Nhảy qua được quân khác.', at: { '2,2': 'N', '2,1': 'P', '3,2': 'P' }, who: ['2,2'], crop: [0, 0, 5, 5] },
    { name: 'Tốt', say: 'Tiến 1 ô, nước đầu được tiến 2 ô. Chỉ ăn chéo lên 1 ô. Tới hàng cuối thì đổi thành Hậu, Xe, Tượng hoặc Mã.', at: { '1,6': 'P', '4,4': 'P', '3,3': 'p', '5,3': 'p' }, who: ['1,6', '4,4'], crop: [0, 2, 6, 5] },
    { name: 'Nhập thành', say: 'Vua đi 2 ô về phía Xe, Xe nhảy sang bên kia Vua. Cần: cả hai chưa đi lần nào, giữa hai quân trống, Vua không bị chiếu và không đi qua ô bị nhắm tới.', at: { '4,7': 'K', '0,7': 'R', '7,7': 'R' }, who: ['4,7'], crop: [0, 6, 8, 2], cas: 'KQ', castle: true },
    { name: 'Bắt tốt qua đường', say: 'Tốt địch vừa tiến 2 ô tới đứng sát bên Tốt của bạn thì được ăn nó bằng nước đi chéo, chỉ ngay lượt đó.', at: { '3,3': 'P', '4,3': 'p' }, who: ['3,3'], crop: [1, 1, 5, 4], ep: 'e6' },
  ],
  shogi: [
    { name: 'Vua (王, 玉)', say: 'Đi 1 ô theo mọi hướng.', ...koma('K') },
    { name: 'Xe (飛)', say: 'Đi ngang hoặc dọc bao xa cũng được.', ...koma('R') },
    { name: 'Tượng (角)', say: 'Đi chéo bao xa cũng được.', ...koma('B') },
    { name: 'Kim (金)', say: 'Đi 1 ô mọi hướng, trừ chéo lùi. Không phong cấp.', ...koma('G') },
    { name: 'Ngân (銀)', say: 'Đi 1 ô thẳng lên hoặc 1 ô chéo.', ...koma('S') },
    { name: 'Mã (桂)', say: 'Nhảy 2 ô lên rồi 1 ô ngang, chỉ nhảy về phía trước. Nhảy qua được quân khác.', ...koma('N') },
    { name: 'Hương (香)', say: 'Chỉ đi thẳng lên, bao xa cũng được.', ...koma('L') },
    { name: 'Tốt (歩)', say: 'Tiến 1 ô và ăn cũng thẳng lên 1 ô.', ...koma('P') },
    { name: 'Xe phong cấp (龍)', say: 'Đi như Xe, thêm 1 ô chéo.', ...koma('+R') },
    { name: 'Tượng phong cấp (馬)', say: 'Đi như Tượng, thêm 1 ô ngang hoặc dọc.', ...koma('+B') },
    { name: 'Ngân, Mã, Hương, Tốt phong cấp (chữ đỏ)', say: 'Đi giống hệt Kim.', ...koma('+P') },
  ],
  jungle: [
    { name: 'Mọi con thú', say: 'Đi 1 ô ngang hoặc dọc, không xuống nước, không vào hang của mình.', at: { '3,6': 'D' }, who: ['3,6'], crop: [1, 5, 5, 3] },
    { name: 'Chuột, Chó', say: 'Đi như trên và được bơi xuống nước. Đang ở dưới nước thì không ăn được con trên bờ, kể cả Voi. Lên bờ rồi mới ăn được.', at: { '0,4': 'R' }, who: ['0,4'], crop: [0, 3, 4, 3] },
    { name: 'Sư tử, Hổ', say: 'Được nhảy thẳng qua hồ sang bờ bên kia. Có con đang bơi trên đường nhảy thì không nhảy được.', at: { '3,4': 'L', '1,4': 'r' }, who: ['3,4'], crop: [0, 2, 7, 5] },
  ],
};

const SIZE = { xiangqi: [9, 10], chess: [8, 8], shogi: [9, 9], jungle: [7, 9] };
// Kings the engine needs, kept outside every picture (a black pawn stops the two generals facing each other).
const HIDDEN = { xiangqi: { K: '8,9', k: '3,0', p: '3,1' }, chess: { K: '7,7', k: '7,0' }, shogi: { K: '8,8', k: '8,0' }, jungle: {} };

export function howtoBoard(kind, card) {
  const [w, h] = SIZE[kind], at = { ...card.at };
  for (const [p, sq] of Object.entries(HIDDEN[kind])) if (p !== 'K' || !Object.values(at).includes('K')) at[sq] ??= p;
  const rows = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => at[`${x},${y}`] ?? '1').join(''));
  const g = kind === 'xiangqi' ? xiangqi.parse(rows) : kind === 'jungle' ? jungle.parse(rows) : kind === 'shogi' ? shogi.parse(`${rows.join('/')} b - 1`) : chess.parse(`${rows.join('/')} w ${card.cas ?? '-'} ${card.ep ?? '-'}`);
  const E = { xiangqi, chess, shogi, jungle }[kind], from = card.who.map((s) => { const [x, y] = s.split(',').map(Number); return y * w + x; });
  const marks = new Map();
  for (const m of E.moves(g, 0)) if (from.includes(m.from) && (!card.castle || m.castle != null)) marks.set(m.to, !!g.cells[m.to]);
  return { w, h, view: E.view(g, 0), marks }; // marks: square -> does it take a piece
}
