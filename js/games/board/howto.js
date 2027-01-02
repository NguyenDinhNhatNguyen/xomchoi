// How each piece moves: a small position per piece. The marked points come from the real engine, so the pictures cannot disagree with the rules.
import * as xiangqi from './xiangqi.js';
import * as chess from './chess.js';
import * as shogi from './shogi.js';
import * as jungle from './jungle.js';
import * as triarmy from './triarmy.js';
import * as janggi from './janggi.js';
import * as maths from './maths.js';
import * as sun from './sun.js';
import * as dongson from './dongson.js';

// { name, say, at: { 'x,y': piece }, who: the pieces explained, crop: [x, y, w, h] }. Upper case is my side, which moves up.
const mid = (p) => ({ at: { '2,2': p }, who: ['2,2'], crop: [0, 0, 5, 5] });
const koma = (p) => ({ at: { '4,5': p }, who: ['4,5'], crop: [2, 3, 5, 5] });
const tri = (p, crop = [4, 6, 5, 5]) => ({ at: { [`${crop[0] + 2},${crop[1] + 2}`]: p }, who: [`${crop[0] + 2},${crop[1] + 2}`], crop });
const dong = (p, crop = [0, 4, 5, 5], more = {}) => { const k = `${crop[0] + 2},${crop[1] + 2}`; return { at: { [k]: p, ...more }, who: [k], crop }; };
export const HOWTO = {
  maths: [
    { name: 'Đi quân', say: 'Quân mang số mấy thì đi được tối đa bấy nhiêu ô, ngang, dọc hoặc chéo. Không nhảy qua quân khác. Trong hình là quân 2.', at: { '3,5': 'C' }, who: ['3,5'], crop: [1, 3, 5, 5] },
    { name: 'Ăn bằng phép cộng', say: 'Quân 8 đứng sát sau quân 5. 8 + 5 = 13, lấy số 3, nên quân 8 bay qua đầu quân 5 tới ăn quân địch cách quân 5 đúng 3 ô.', at: { '1,5': 'I', '2,5': 'F', '5,5': 'd' }, who: ['1,5'], crop: [0, 4, 7, 3], takes: true },
    { name: 'Ăn bằng phép chia', say: '7 : 5 = 1 dư 2, nên ăn được quân cách 1 ô hoặc cách 2 ô. Trong hình là quân cách 2 ô.', at: { '1,5': 'H', '2,5': 'F', '4,5': 'g' }, who: ['1,5'], crop: [0, 4, 7, 3], takes: true },
    { name: 'Bị cản', say: 'Có quân nào đứng giữa quân 5 và quân địch thì không ăn được.', at: { '1,5': 'I', '2,5': 'F', '4,5': 'b', '5,5': 'd' }, who: ['1,5'], crop: [0, 4, 7, 3], takes: true },
    { name: 'Quân 0', say: 'Đứng yên cả ván, nhưng vẫn làm bạn để tính: 6 + 0 = 6. Mất quân 0 là thua.', at: { '3,5': 'A' }, who: ['3,5'], crop: [1, 4, 5, 3] },
  ],
  sun: [
    { name: 'Mặt Trời', say: 'Đi 1 ô theo mọi hướng. Mất Mặt Trời là thua.', ...mid('S') },
    { name: 'Quân 1 chấm', say: 'Đi đúng 1 ô, thẳng hoặc chéo.', ...mid('A') },
    { name: 'Quân 2 chấm', say: 'Đi đúng 2 ô, không được dừng ở ô thứ nhất. Nhảy qua đầu mọi quân.', at: { '2,2': 'B', '2,1': 'A', '3,2': 'a', '2,0': 'c' }, who: ['2,2'], crop: [0, 0, 5, 5] },
    { name: 'Quân 3 chấm', say: 'Đi đúng 3 ô, nhảy qua đầu mọi quân.', at: { '3,3': 'C' }, who: ['3,3'], crop: [0, 0, 7, 7] },
    { name: 'Quân 4 chấm', say: 'Đi đúng 4 ô. Đứng giữa bàn thì không đi đâu được, vì bàn chỉ có 7 ô.', at: { '0,6': 'D' }, who: ['0,6'], crop: [0, 0, 7, 7] },
  ],
  dongson: [
    { name: 'Thần', say: 'Đi ngang, dọc hoặc chéo bao xa cũng được, không nhảy qua quân. Không vào ô bị địch kiểm soát. Hai Thần không được nhìn thấy nhau.', ...dong('T') },
    { name: 'Lạc', say: 'Đi ngang hoặc dọc bao xa cũng được, không nhảy qua quân.', ...dong('L') },
    { name: 'Bộ', say: 'Tiến 1 ô, ăn chéo lên 1 ô.', ...dong('B', [0, 4, 5, 4], { '1,5': 'd', '3,5': 'd' }) },
    { name: 'Đinh', say: 'Tiến 1 ô, ăn cũng thẳng lên 1 ô.', ...dong('D', [0, 4, 5, 4]) },
    { name: 'Voi chín ngà, bên Thủy là Cá Voi', say: 'Đi chéo 1 hoặc 2 ô, nhảy qua được quân khác.', ...dong('V', [0, 4, 5, 5], { '1,5': 'B' }) },
    { name: 'Ngựa chín hồng mao, bên Thủy là Cá Ngựa', say: 'Đi chữ L như Mã cờ vua, nhảy qua được quân khác.', ...dong('N') },
    { name: 'Gà chín cựa, bên Thủy là Cá Gà', say: 'Đi đúng 2 ô ngang hoặc dọc, nhảy qua được quân khác.', ...dong('G', [0, 4, 5, 5], { '2,5': 'B' }) },
    { name: 'Sính lễ trong Cung', say: 'Voi, Ngựa, Gà (bên Thủy là ba loài cá) đã vào 9 ô trống đồng thì không ra nữa, và chỉ ăn được quân trong đó. Ngựa hoặc Gà vào ô giữa là đứng yên luôn.', at: { '3,5': 'N' }, who: ['3,5'], crop: [2, 2, 5, 5] },
    { name: 'Hoán quân', say: 'Thần đổi chỗ với Voi. Cần: cả hai chưa đi lần nào, giữa hai quân trống, 4 ô đó không bị địch kiểm soát.', at: { '4,8': 'T', '7,8': 'V' }, who: ['4,8'], crop: [3, 7, 6, 2], swap: true },
  ],
  xiangqi: [
    { name: 'Tướng', say: 'Đi 1 bước ngang hoặc dọc, không ra khỏi cung (ô vuông có gạch chéo).', at: { '4,8': 'K' }, who: ['4,8'], crop: [2, 6, 5, 4] },
    { name: 'Sĩ', say: 'Đi chéo 1 bước, không ra khỏi cung.', at: { '4,8': 'A' }, who: ['4,8'], crop: [2, 6, 5, 4] },
    { name: 'Tượng', say: 'Đi chéo đúng 2 bước, không qua sông. Có quân đứng ở giữa đường chéo thì bị cản.', at: { '4,7': 'E', '5,6': 'P' }, who: ['4,7'], crop: [1, 4, 7, 6] },
    { name: 'Mã', say: 'Đi 1 bước thẳng rồi 1 bước chéo ra ngoài. Có quân đứng sát ở bước thẳng thì bị cản hướng đó.', at: { '4,6': 'H', '4,5': 'P' }, who: ['4,6'], crop: [2, 4, 5, 5] },
    { name: 'Xe', say: 'Đi ngang hoặc dọc bao xa cũng được, không nhảy qua quân khác.', at: { '4,6': 'R', '6,6': 'p' }, who: ['4,6'], crop: [1, 4, 7, 5] },
    { name: 'Pháo', say: 'Đi như Xe. Muốn ăn quân thì phải nhảy qua đúng một quân đứng giữa.', at: { '2,6': 'C', '4,6': 'P', '6,6': 'h' }, who: ['2,6'], crop: [1, 4, 7, 5] },
    { name: 'Tốt', say: 'Chưa qua sông: tiến 1 bước. Qua sông rồi: tiến hoặc sang ngang 1 bước. Không bao giờ lùi.', at: { '2,6': 'P', '5,3': 'P' }, who: ['2,6', '5,3'], crop: [1, 2, 6, 5] },
    { name: 'Kỳ Binh (chỉ có ở Cờ Mãn Châu)', say: 'Mỗi lượt đi như Xe, như Mã, hoặc nhảy qua một quân để ăn như Pháo.', at: { '2,6': 'B', '4,6': 'P', '6,6': 'h' }, who: ['2,6'], crop: [0, 4, 8, 5] },
  ],
  janggi: [
    { name: 'Tướng, Sĩ', say: 'Đi 1 bước theo đường kẻ trong cung, kể cả đường chéo. Không ra khỏi cung.', at: { '4,8': 'K' }, who: ['4,8'], crop: [2, 6, 5, 4] },
    { name: 'Xe', say: 'Đi ngang hoặc dọc bao xa cũng được. Trong cung đi được cả theo đường chéo.', at: { '3,7': 'R', '1,7': 'p' }, who: ['3,7'], crop: [0, 5, 7, 5] },
    { name: 'Pháo', say: 'Phải nhảy qua đúng một quân mới đi được, kể cả khi tới chỗ trống. Không nhảy qua Pháo, không ăn Pháo.', at: { '1,5': 'C', '3,5': 'P', '6,5': 'h', '1,4': 'c' }, who: ['1,5'], crop: [0, 3, 8, 5] },
    { name: 'Mã', say: 'Đi 1 bước thẳng rồi 1 bước chéo ra ngoài. Bước thẳng có quân đứng thì bị cản hướng đó.', at: { '4,5': 'H', '4,4': 'P' }, who: ['4,5'], crop: [2, 3, 5, 5] },
    { name: 'Tượng', say: 'Đi 1 bước thẳng rồi 2 bước chéo ra ngoài. Hai chỗ đi ngang qua đều phải trống.', at: { '4,5': 'E', '5,3': 'P' }, who: ['4,5'], crop: [1, 2, 7, 7] },
    { name: 'Tốt', say: 'Tiến hoặc sang ngang 1 bước ngay từ đầu. Trong cung địch được tiến chéo theo đường kẻ.', at: { '1,4': 'P', '3,2': 'P' }, who: ['1,4', '3,2'], crop: [0, 0, 6, 6] },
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
  triarmy: [
    { name: 'Tư lệnh', say: 'Đi ngang hoặc dọc bao xa cũng được, nhưng chỉ ăn quân đứng sát bên. Hai Tư lệnh không được nhìn thẳng nhau. Vào Sở chỉ huy để được che chở.', at: { '6,8': 'C', '6,7': 'i', '9,8': 'i' }, who: ['6,8'], crop: [3, 6, 7, 5] },
    { name: 'Sở chỉ huy', say: 'Đứng yên, không ăn quân. Tư lệnh ngồi trong thì Bộ binh, Dân quân, Cao xạ, Tên lửa chỉ phá được Sở chỉ huy trước.', ...tri('H') },
    { name: 'Bộ binh, Công binh, Cao xạ', say: 'Đi và ăn 1 bước ngang hoặc dọc. Công binh cõng được Pháo, Cao xạ, Tên lửa qua sông. Cao xạ giữ vùng trời 1 bước quanh nó.', ...tri('I') },
    { name: 'Dân quân', say: 'Đi và ăn 1 bước theo mọi hướng.', ...tri('M') },
    { name: 'Xe tăng', say: 'Đi và ăn 1 hoặc 2 bước ngang, dọc. Chở được một quân nhẹ.', ...tri('T') },
    { name: 'Pháo binh', say: 'Đi tới 3 bước theo mọi hướng. Bắn vượt qua đầu quân khác, nhưng đi thì không vượt được.', at: { '6,8': 'A', '7,8': 'I', '8,8': 't' }, who: ['6,8'], crop: [3, 6, 7, 6] },
    { name: 'Tên lửa', say: 'Đi và ăn 2 bước ngang, dọc hoặc 1 bước chéo. Vùng trời nó giữ cũng rộng như vậy.', ...tri('L') },
    { name: 'Không quân', say: 'Bay tới 4 bước theo mọi hướng, qua đầu mọi quân. Ăn xong được ở lại hoặc bay về. Bay vào vùng phòng không địch thì bị bắn rơi.', at: { '6,7': 'P', '7,7': 'M', '9,7': 't', '6,4': 'i' }, who: ['6,7'], crop: [2, 3, 9, 9] },
    { name: 'Hải quân', say: 'Đi tới 4 bước trên biển, dọc bờ và đoạn sông trước chỗ cạn. Bắn quân trên đất trong 3 bước mà vẫn đứng yên. Giữ vùng trời 1 bước.', at: { '2,6': 'N', '5,9': 'i', '2,9': 't' }, who: ['2,6'], crop: [0, 4, 7, 7] },
    { name: 'Quân nặng qua sông', say: 'Pháo, Cao xạ, Tên lửa chỉ qua sông ở hai chỗ cạn (cột f và h, chỗ có đá), hoặc khi bắn trúng địch bên kia, hoặc được Công binh cõng.', at: { '5,6': 'L' }, who: ['5,6'], crop: [3, 4, 5, 5] },
    { name: 'Anh hùng (viền vàng)', say: 'Quân nào chiếu được Tư lệnh địch thì thành anh hùng tới hết ván: xa thêm 1 bước và đi được chéo. Máy bay anh hùng không bị bắn rơi. Hình là Bộ binh anh hùng.', ...tri('I'), hero: true },
  ],
  jungle: [
    { name: 'Mọi con thú', say: 'Đi 1 ô ngang hoặc dọc, không xuống nước, không vào hang của mình.', at: { '3,6': 'D' }, who: ['3,6'], crop: [1, 5, 5, 3] },
    { name: 'Chuột, Chó', say: 'Đi như trên và được bơi xuống nước. Đang ở dưới nước thì không ăn được con trên bờ, kể cả Voi. Lên bờ rồi mới ăn được.', at: { '0,4': 'R' }, who: ['0,4'], crop: [0, 3, 4, 3] },
    { name: 'Sư tử, Hổ', say: 'Được nhảy thẳng qua hồ sang bờ bên kia. Có con đang bơi trên đường nhảy thì không nhảy được.', at: { '3,4': 'L', '1,4': 'r' }, who: ['3,4'], crop: [0, 2, 7, 5] },
  ],
};

const SIZE = { xiangqi: [9, 10], chess: [8, 8], shogi: [9, 9], jungle: [7, 9], triarmy: [11, 12], janggi: [9, 10], maths: [9, 11], sun: [7, 7], dongson: [9, 9] };
// Kings the engine needs, kept outside every picture (a black pawn stops the two generals facing each other).
const HIDDEN = { xiangqi: { K: '8,9', k: '3,0', p: '3,1' }, chess: { K: '7,7', k: '7,0' }, shogi: { K: '8,8', k: '8,0' }, jungle: {}, triarmy: {}, janggi: { K: '8,9', k: '8,0' }, maths: {}, sun: {}, dongson: {} };

export function howtoBoard(kind, card) {
  const [w, h] = SIZE[kind], at = { ...card.at };
  for (const [p, sq] of Object.entries(HIDDEN[kind])) if (p !== 'K' || !Object.values(at).includes('K')) at[sq] ??= p;
  const rows = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => at[`${x},${y}`] ?? '1').join(''));
  const own = { maths, sun, dongson }[kind];
  const g = own ? own.parse(rows, 0, card.swap ? { fresh: [[0, 1], [0, 0]] } : {}) : kind === 'xiangqi' ? xiangqi.parse(rows) : kind === 'janggi' ? janggi.parse(rows) : kind === 'jungle' ? jungle.parse(rows) : kind === 'triarmy' ? triarmy.parse(rows) : kind === 'shogi' ? shogi.parse(`${rows.join('/')} b - 1`) : chess.parse(`${rows.join('/')} w ${card.cas ?? '-'} ${card.ep ?? '-'}`);
  const E = own ?? { xiangqi, chess, shogi, jungle, triarmy, janggi }[kind], from = card.who.map((s) => { const [x, y] = s.split(',').map(Number); return y * w + x; });
  if (card.hero) g.cells[from[0]].hero = true;
  const marks = new Map();
  for (const m of (own ? E.list : E.moves)(g, 0)) if (from.includes(m.from) && (!card.castle || m.castle != null) && (!card.swap || m.swap) && (!card.takes || m.cap)) marks.set(m.to, own ? !!m.cap : !!g.cells[m.to]);
  return { w, h, view: E.view(g, 0), marks }; // marks: square -> does it take a piece
}
