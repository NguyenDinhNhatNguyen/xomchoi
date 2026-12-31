// The helper panel both poker games share: chance to win and the ladder of hands. Uses only what this player can already see.
import { h } from '../../ui.js';
import { HAND_NAME } from './poker.js';
import { strength, typeOf, winChance } from './odds.js';

const c = (r, s) => (r === 2 ? 12 : r - 3) * 4 + s; // r 2..14, s 0-3 = spade, club, diamond, heart
const SAMPLE = [ // one example per hand, weakest first, same order as HAND_NAME
  [c(14, 0), c(11, 3), c(8, 1), c(6, 2), c(3, 0)], [c(13, 0), c(13, 3), c(9, 1), c(6, 2), c(2, 0)], [c(12, 0), c(12, 2), c(7, 1), c(7, 3), c(4, 0)],
  [c(9, 0), c(9, 1), c(9, 3), c(13, 2), c(5, 0)], [c(5, 0), c(6, 2), c(7, 1), c(8, 3), c(9, 0)], [c(14, 3), c(11, 3), c(8, 3), c(6, 3), c(2, 3)],
  [c(10, 0), c(10, 2), c(10, 3), c(4, 1), c(4, 3)], [c(8, 0), c(8, 1), c(8, 2), c(8, 3), c(13, 0)], [c(6, 0), c(7, 0), c(8, 0), c(9, 0), c(10, 0)],
];
let openOdds = true, openRanks = false, memo = { key: '', p: 0 };

export function pokerHelp({ hand, board = [], foes, shared = 5, cardEl }) {
  const key = JSON.stringify([hand, board, foes, shared]);
  if (memo.key !== key) memo = { key, p: winChance({ hand, board, foes, shared }) }; // the screen redraws every second: count once per deal
  const pct = Math.round(memo.p * 100), cards = [...hand, ...board];
  const now = cards.length >= 5 ? typeOf(strength(cards)) : hand[0] >> 2 === hand[1] >> 2 ? 1 : 0;
  const fold = (open, set, title, body) => h('details', { open, ontoggle: (e) => set(e.target.open) }, h('summary', {}, title), body);
  return h('div', { class: 'box pk-help' },
    fold(openOdds, (o) => { openOdds = o; }, 'Khả năng thắng', h('div', {},
      h('div', { class: 'pk-odds' }, h('strong', {}, `${pct}%`), h('div', { class: 'pk-bar', 'aria-hidden': 'true' }, h('i', { style: `width:${pct}%` }))),
      h('small', {}, `Đang có: ${HAND_NAME[now]}. Tính gần đúng với ${foes} người còn theo, coi bài họ là ngẫu nhiên.`))),
    fold(openRanks, (o) => { openRanks = o; }, 'Bảng xếp hạng bài', handLadder({ [now]: 'bạn đang có' }, cardEl)));
}
// tags: { hand type: words beside it }
export const handLadder = (tags, cardEl) => h('div', {},
      h('small', {}, 'Dòng trên ăn dòng dưới. Cùng loại thì so lá lớn hơn. A lớn nhất.'),
      h('ol', { class: 'pk-ranks' }, HAND_NAME.map((n, i) => h('li', { class: tags[i] ? 'now' : '' }, h('span', {}, n.charAt(0).toUpperCase() + n.slice(1), tags[i] && h('small', {}, tags[i])),
        h('div', { class: 'hand small static' }, SAMPLE[i].map((x) => cardEl(x))))).reverse()));
