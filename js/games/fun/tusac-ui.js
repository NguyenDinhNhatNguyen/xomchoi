// Tứ sắc screen, plugged into fun/ui.js RENDER. Cards are long strips in four colours with the piece's Chinese character, like the real deck.
import { h, callout, coach } from '../../ui.js';
import { play } from '../../fx.js';
import { arrange, cardName, colorOf, typeOf, locked, meldPoints, TYPES } from './tusac.js';

const GLYPH = ['將', '士', '象', '車', '砲', '馬', '卒'];
const KIND = { tuong: 'Tướng lẻ', pair: 'Đôi', khap: 'Khạp', quan: 'Quằn', command: 'Tướng Sĩ Tượng', field: 'Xe Pháo Mã', chot3: 'Ba Chốt', chot4: 'Bốn Chốt' };

export function tsCard(k, { cls = '', onclick } = {}) {
  return h(onclick ? 'button' : 'span', { class: `tscard c${colorOf(k)} ${cls}`, onclick: onclick || null, role: onclick ? null : 'img', 'aria-label': cardName(k) },
    h('b', { 'aria-hidden': 'true' }, GLYPH[typeOf(k)]), h('small', { 'aria-hidden': 'true' }, TYPES[typeOf(k)]));
}
const meldEl = (m) => h('span', { class: 'tsmeld' + (m.kind === 'quan' ? ' big' : ''), title: `${KIND[m.kind]}: ${meldPoints(m)} điểm` }, m.cards.map((k) => tsCard(k, { cls: 'sm' })));

// A blue-and-white dish; n > 0 lays that many face-down strips on it (a thicker bundle while many are left).
function plate(n) {
  const strips = Array.from({ length: Math.min(9, Math.ceil(n / 5)) }, (_, i) => `<g transform="translate(${70 + (i % 3) - 1} ${56 - i * 2.2}) rotate(${((i * 37) % 13) - 6})"><rect x="-13" y="-38" width="26" height="76" rx="2" fill="${i % 2 ? '#f3e6c8' : '#efdfba'}" stroke="#8a6a3a"/><rect x="-9.5" y="-34" width="19" height="68" fill="none" stroke="#b3303d" stroke-width="1.2"/><path d="M0-14l6 14-6 14-6-14z" fill="#b3303d"/></g>`).join('');
  const s = h('span', { class: 'tsdish', 'aria-hidden': 'true' });
  s.innerHTML = `<svg viewBox="0 0 140 112"><ellipse cx="70" cy="66" rx="67" ry="42" fill="#0004"/><ellipse cx="70" cy="60" rx="67" ry="42" fill="#f5f7fa" stroke="#7f93ab" stroke-width="1.5"/><ellipse cx="70" cy="60" rx="60" ry="36" fill="none" stroke="#2f5f9e" stroke-width="3" stroke-dasharray="9 5"/><ellipse cx="70" cy="61" rx="48" ry="27" fill="#e4eaf1" stroke="#2f5f9e" stroke-width="1.2"/>${strips}</svg>`;
  return s;
}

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
    const canDraw = my && v.phase === 'draw', shown = v.open ? v.open.card : left;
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
      h('div', { class: 'tsmat' },
        h(canDraw ? 'button' : 'div', { class: 'tsnoc' + (canDraw ? ' can' : ''), onclick: canDraw ? () => send({ kind: 'draw' }) : null, 'aria-label': `${canDraw ? 'Khui một lá. ' : ''}Nọc còn ${v.stockLeft} lá` }, plate(v.stockLeft), h('b', {}, canDraw ? 'Chạm để khui' : 'Nọc'), h('small', {}, `còn ${v.stockLeft} lá`)),
        h('div', { class: 'tsnoc' }, h('div', { class: 'tsplate' }, plate(0), shown != null && tsCard(shown, { cls: 'big' })),
          h('b', {}, v.open ? `${you(v.open.from)} vừa ${v.open.drawn ? 'khui' : 'đánh'}` : left != null ? `${you(prev)} bỏ` : 'Lá lật ra'), h('small', {}, v.open ? cardName(v.open.card) : left != null ? 'không ai lấy' : 'chưa có'))),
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
