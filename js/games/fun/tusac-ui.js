// Tứ sắc screen, plugged into fun/ui.js RENDER. Cards are long strips in four colours with the piece's Chinese character, like the real deck.
import { h, callout, coach, felt } from '../../ui.js';
import { play } from '../../fx.js';
import { arrange, cardName, colorOf, typeOf, locked, meldPoints, TYPES } from './tusac.js';

const GLYPH = ['將', '士', '象', '車', '砲', '馬', '卒'];
const KIND = { tuong: 'Tướng lẻ', pair: 'Đôi', khap: 'Khạp', quan: 'Quằn', command: 'Tướng Sĩ Tượng', field: 'Xe Pháo Mã', chot3: 'Ba Chốt', chot4: 'Bốn Chốt' };

export function tsCard(k, { cls = '', onclick } = {}) {
  return h(onclick ? 'button' : 'span', { class: `tscard c${colorOf(k)} ${cls}`, onclick: onclick || null, role: onclick ? null : 'img', 'aria-label': cardName(k) },
    h('b', { 'aria-hidden': 'true' }, GLYPH[typeOf(k)]), h('small', { 'aria-hidden': 'true' }, TYPES[typeOf(k)]));
}
const meldEl = (m) => h('span', { class: 'tsmeld' + (m.kind === 'quan' ? ' big' : ''), title: `${KIND[m.kind]}: ${meldPoints(m)} điểm` }, m.cards.map((k) => tsCard(k, { cls: 'sm' })));

export function tusacScreen({ you, send, render, uid }) {
  let sel = null, seen, quads = 0;
  function announce(v) {
    const n = v.seats.reduce((s, u) => s + v.melds[u].filter((m) => m.kind === 'quan' && !m.dealt).length, 0);
    if (seen !== undefined && v.handNo === seen && n > quads) callout('', 'Quằn!', 'good');
    quads = n;
    if (seen !== undefined && v.handNo !== seen && v.last) {
      play([v.last.winner === uid ? 'win' : 'card']);
      callout('', v.last.winner ? `${you(v.last.winner)} tới, ${v.last.pts} điểm!` : 'Hết nọc, ván hòa', v.last.winner === uid ? 'good' : '');
    }
    seen = v.handNo;
  }
  function lastHand(l) {
    if (!l) return null;
    if (!l.winner) return h('p', { class: 'muted center' }, 'Ván trước hết nọc, hòa.');
    return h('details', { class: 'tslast' }, h('summary', {}, `Ván trước: ${you(l.winner)} tới ${l.payer ? `nhờ lá của ${l.payer === uid ? 'bạn' : you(l.payer)}` : 'nhờ lá khui'}, ${l.pts} điểm`), h('div', { class: 'tsrow' }, l.groups.map(meldEl)));
  }
  return function tusac(v, me) {
    announce(v);
    const mine = v.hand != null, my = !!me?.waiting, c = v.claim, discard = my && v.phase === 'discard';
    const seat = (u) => h('div', { class: 'tsseat' + (v.turn === u && v.phase !== 'claim' ? ' turn' : '') },
      h('div', { class: 'muted' }, `${you(u)}${v.dealer === u ? ' · đi đầu' : ''} · còn ${v.counts[u]} lá`),
      h('div', { class: 'tsrow' }, v.melds[u].map(meldEl)),
      v.discards[u].length > 0 && h('div', { class: 'tsrow pond', 'aria-label': 'Lá đã bỏ' }, v.discards[u].map((k) => tsCard(k, { cls: 'xs' }))));
    // a card nobody took stays visible in the middle until the next one is turned up
    const prev = v.seats[(v.seats.indexOf(v.turn) + v.seats.length - 1) % v.seats.length], left = !v.open && v.phase === 'draw' ? v.discards[prev].at(-1) : null;
    const { groups, loose } = mine ? arrange(v.hand) : { groups: [], loose: [] };
    if (!discard) sel = null;
    let i = 0;
    const handCards = [...groups.map((m) => m.cards), ...(loose.length ? [loose] : [])].flatMap((cards, gi) => cards.map((k, j) => {
      const at = i++, stuck = locked(v.hand, k);
      return tsCard(k, {
        cls: `${j === cards.length - 1 && gi < groups.length ? 'ge ' : ''}${gi >= groups.length ? 'loose ' : ''}${stuck ? 'stuck ' : ''}${sel === at ? 'sel' : ''}`,
        onclick: () => { if (!discard || stuck) return; if (sel === at) { sel = null; send({ kind: 'discard', card: k }); } else { sel = at; render(); } },
      });
    }));
    const tip = !me ? null : v.canWin ? 'Bài bạn tròn hết rồi. Bấm Tới!'
      : c ? (c.win ? 'Lá này làm bài bạn tới! Bấm Tới!' : `Bạn lấy được ${cardName(v.open.card)}. Chọn bộ muốn ghép, hoặc bỏ qua.`)
        : my && v.phase === 'draw' ? 'Tới lượt bạn: chạm nọc để khui một lá.'
          : discard ? (sel == null ? 'Chạm một lá để chọn, chạm lần nữa để đánh ra. Lá lẻ nằm cuối hàng, viền vàng.' : 'Chạm lại lá đang nhô lên để đánh.')
            : v.phase === 'claim' ? 'Chờ người khác quyết định lấy lá này không...' : `Chờ ${you(v.turn)}...`;
    return [
      h('p', { class: 'muted center' }, `Ván ${Math.min(v.handNo + 1, v.hands)}/${v.hands}`),
      lastHand(v.last),
      h('div', { class: 'tsseats' }, v.seats.filter((u) => u !== uid).map(seat)),
      felt({ count: v.stockLeft, onDraw: my && v.phase === 'draw' ? () => send({ kind: 'draw' }) : null, drawText: 'Khui',
        top: v.open ? tsCard(v.open.card, { cls: 'big' }) : left != null && tsCard(left, { cls: 'big' }), topText: v.open ? `${you(v.open.from)} vừa ${v.open.drawn ? 'khui' : 'đánh'}` : left != null ? `${you(prev)} bỏ, không ai lấy` : 'Lá đang lật' }),
      coach(tip, my),
      c && h('div', { class: 'row center wrap act-row' },
        c.win && h('button', { class: 'primary', onclick: () => send({ kind: 'win' }) }, 'Tới!'),
        c.khap && h('button', { onclick: () => send({ kind: 'khap' }) }, 'Khạp ', [0, 1, 2].map(() => tsCard(v.open.card, { cls: 'xs' }))),
        c.eats.map((use) => h('button', { onclick: () => send({ kind: 'eat', use }) }, 'Ăn ', [...use, v.open.card].map((k) => tsCard(k, { cls: 'xs' })))),
        h('button', { onclick: () => send({ kind: 'pass' }) }, 'Bỏ qua')),
      v.canWin && h('div', { class: 'row center act-row' }, h('button', { class: 'primary', onclick: () => send({ kind: 'win' }) }, 'Tới!')),
      mine && h('div', { class: 'tsseat me' + (my ? ' turn' : '') },
        h('div', { class: 'muted' }, `Bài của bạn${v.dealer === uid ? ' · đi đầu' : ''} · còn ${loose.length} lá lẻ`),
        v.melds[uid].length > 0 && h('div', { class: 'tsrow' }, v.melds[uid].map(meldEl)),
        h('div', { class: 'tshand' }, handCards),
        v.discards[uid].length > 0 && h('div', { class: 'tsrow pond' }, v.discards[uid].map((k) => tsCard(k, { cls: 'xs' })))),
    ];
  };
}
