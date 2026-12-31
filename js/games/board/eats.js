// "Which piece takes which" tables, built from each game's own capture rule so they can never disagree with it.
import { h } from '../../ui.js';
import { helpBox } from '../deck/ladders.js';
import { NAME as BEAST, GLYPH as FACE, clash } from './jungle.js';
import { NAME as ARMY, GLYPH as MARK, fight as armyFight, piecesOf as armyPieces } from './army.js';
import { NAME as HIDE, fight as hideFight, piecesOf as hidePieces } from './hideout.js';
import { NAME as XQ, CHAR as XQFACE, canCap } from './banqi.js';
import { NAME as WILD, FACE as WILDFACE, shoves } from './beasts.js';
import { NAME as KOMA, CHAR as KANJI, PRO } from './shogi.js';

const SETUP = {
  banqi: () => ({ all: [...'KAERHCP'], still: '', face: XQFACE[0], name: XQ, fight: (x, y) => (x === 'C' || canCap(x, y) ? 'a' : null), note: 'Chỉ ăn được quân đã lật ngửa. Cùng cấp cũng ăn được. Tướng không ăn được Tốt mà Tốt ăn được Tướng. Pháo phải nhảy qua đúng một quân mới ăn, nhảy được thì ăn quân nào cũng được.' }),
  beasts: () => ({ all: [...'VLNCMT'], still: '', face: WILDFACE, name: WILD, title: 'Con nào mạnh hơn con nào', verb: 'Đẩy, kéo được', tag: true, fight: (x, y) => (shoves(x, y) ? 'a' : null), note: 'Trò này không ăn quân trực tiếp. Con mạnh hơn đẩy hoặc kéo con yếu hơn vào bẫy, và làm con yếu hơn đứng cạnh bị đóng băng.' }),
  jungle: (b) => ({ all: [...'ELTPWDCR'], still: '', face: FACE, name: BEAST, fight: (x, y) => clash(x, y, b), note: b.dark ? 'Con đứng trên ăn con đứng dưới, cùng cấp cũng ăn được. Riêng Voi và Chuột thì ngược lại.'
    : `Trên đất thường, con đứng trên ăn con đứng dưới, riêng Voi và Chuột thì ngược lại. Không ăn nhau giữa dưới nước và trên bờ. ${b.trapDie ? 'Con lớn hơn ăn được con đang trú trong bẫy nhà nó, cả hai cùng mất.' : 'Con đang trú trong bẫy nhà mình thì không bị ăn.'}${b.weak ? ' Con địch lọt vào bẫy của bạn thì con nào của bạn cũng ăn được.' : ''}` }),
  army: (b) => ({ all: [...'987654321BMF'].filter((p) => armyPieces(b.gap).includes(p)), still: 'MF', face: MARK, name: ARMY, fight: armyFight, note: 'Mìn và Cờ hiệu không đi. Ăn được Cờ hiệu là thắng.' }),
  hideout: (b) => ({ all: [...'T98765432SBF'].filter((p) => hidePieces(b.w).includes(p)), still: 'BF', face: {}, name: HIDE, fight: hideFight, note: 'Bom và Cờ không đi. Gián điệp chỉ hạ được Nguyên soái khi nó đánh trước.' }),
};
// Neighbours in rank are joined: "Đại tá tới Trinh sát".
function join(list, all, name) {
  const out = [];
  for (const p of list) { const l = out.at(-1); if (l && all.indexOf(p) === all.indexOf(l.at(-1)) + 1) l.push(p); else out.push([p]); }
  return out.map((l) => (l.length > 2 ? `${name[l[0]]} tới ${name[l.at(-1)]}` : l.map((p) => name[p]).join(', '))).join(', ');
}
export function eatRows(kind, b) {
  const { all, still, face, name, fight } = SETUP[kind](b);
  return all.filter((p) => !still.includes(p)).map((p) => { const of = (r) => all.filter((q) => fight(p, q) === r); return { p, t: face[p] ?? p, name: name[p], wins: of('a'), both: of('both'), eats: join(of('a'), all, name), trade: join(of('both'), all, name) }; });
}
// Shogi has no ranks: what matters is what a piece turns into and what each side holds to drop.
const TURN = { R: 'Lật: như Xe, thêm 1 ô chéo', B: 'Lật: như Tượng, thêm 1 ô ngang dọc', G: 'Không lật', S: 'Lật: đi như Kim', N: 'Lật: đi như Kim', L: 'Lật: đi như Kim', P: 'Lật: đi như Kim' };
export const turnRows = () => Object.keys(TURN).map((p) => ({ p, name: KOMA[p], note: TURN[p], t: KANJI[p], pro: PRO[p] ?? null }));
const turnHelp = (b, draw, side) => helpBox(['eats', 'Quân lật thành gì, đang giữ quân nào', h('div', {}, h('small', {}, 'Vào vùng của đối thủ thì được lật. Ăn quân nào thì giữ quân đó, tới lượt được thả lại thành quân của mình, luôn ở mặt chưa lật.'),
  h('ol', { class: 'pk-ranks wrap' }, turnRows().map((r) => { const n = (b.hands?.[side] ?? []).find((x) => x.t === r.t)?.n; return h('li', { class: n ? 'now' : '' }, h('span', {}, h('strong', {}, r.name), h('small', {}, r.note), n && h('small', { class: 'mine' }, `bạn đang giữ ${n}`)), draw({ t: r.t }), r.pro && draw({ t: r.pro, pro: true })); })))]);
export const hasEats = (kind) => kind in SETUP || kind === 'shogi';
// draw(t) is the piece as it looks on the board; on: the one picked up now
export function eatHelp(kind, b, draw, on, side) {
  if (kind === 'shogi') return turnHelp(b, draw, side);
  const { note, title = 'Quân nào ăn quân nào', verb = 'Ăn', tag } = SETUP[kind](b);
  return helpBox(['eats', title, h('div', {}, h('small', {}, note), h('ol', { class: 'pk-ranks wrap' }, eatRows(kind, b).map((r) => h('li', { class: r.t === on ? 'now' : '' }, h('span', {}, h('strong', {}, r.name),
  r.eats && h('small', {}, `${verb}: ${r.eats}`), r.trade && h('small', {}, `Cùng mất với: ${r.trade}`), r.t === on && h('small', { class: 'mine' }, 'đang chọn')), draw(tag ? { t: r.t, tag: r.name } : { t: r.t })))))]);
}
