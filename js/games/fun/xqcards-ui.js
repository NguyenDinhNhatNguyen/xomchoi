// Screens of Tam Cúc and Mạt chược cờ tướng, plugged into fun/ui.js RENDER. Tam Cúc uses long printed slips, the other round wooden pieces.
import { h, callout, coach } from '../../ui.js';
import { play } from '../../fx.js';
import { helpBox, ladder } from '../deck/ladders.js';
import { SINGLES, TRIOS, cardName, isRed, power, typeOf, TYPES } from './tamcuc.js';

const GLYPH = [['帥', '仕', '相', '俥', '炮', '傌', '兵'], ['將', '士', '象', '車', '砲', '馬', '卒']];
const glyph = (k) => GLYPH[isRed(k) ? 0 : 1][typeOf(k)];
// Own woodcut-style figures, 32x40 boxes: general, scholar, elephant, cart, cannon, horse, foot soldier.
const FIG = [
  'M8 10h16l-2-6-4 3-2-5-2 5-4-3zM10 12h12v5a6 6 0 01-12 0zM13 14v1M19 14v1M14 19h4M12 23l-6 4v13h20V27l-6-4-4 4zM16 27v13M10 32h12',
  'M9 9h14V5H9zM5 7h4M23 7h4M10 9h12v6a6 6 0 01-12 0zM13 12v1M19 12v1M16 21v5M12 20L6 26v14h20V26l-6-6-4 6zM10 31l6 3 6-3',
  'M6 18c0-8 16-10 20 0v18h-5v-8h-7v8H9V26c-3 0-4 3-3 8H3c-1-8 0-12 3-16zM12 17v1M17 14c4 0 5 6 1 8',
  'M5 14h22v10H5zM5 14l3-6h16l3 6M10 26a6 6 0 106 6M22 26a6 6 0 11-6 6M10 32h12M9 18h14',
  'M4 22L22 8l5 6-17 13zM10 27a6 6 0 100 12 6 6 0 000-12zM10 31v4M8 33h4M27 6l3-3M29 11h3M24 4V1',
  'M8 38c0-9 2-13 6-17l-7 3-3-5 10-8 3-6 3 5c6 4 8 13 7 28zM14 14v1M21 14c3 4 4 9 4 15',
  'M9 11l7-7 7 7zM11 12h10v4a5 5 0 01-10 0zM14 14v1M18 14v1M12 22l-4 4v14h14V26l-4-4zM26 6v34M24 10l2-6 2 6zM8 30h14',
];
export function slip(k, { cls = '', onclick } = {}) {
  const el = h(onclick ? 'button' : 'span', { class: `tcslip ${isRed(k) ? 'red' : 'black'} ${cls}`, onclick: onclick || null, role: onclick ? null : 'img', 'aria-label': cardName(k), 'aria-pressed': onclick ? String(/\bsel\b/.test(cls)) : null });
  el.innerHTML = `<b aria-hidden="true">${glyph(k)}</b><svg viewBox="0 0 32 41" aria-hidden="true"><path d="${FIG[typeOf(k)]}"/></svg><small aria-hidden="true">${TYPES[typeOf(k)]}</small>`;
  return el;
}
const back = (cls = '') => h('span', { class: `tcslip back ${cls}`, role: 'img', 'aria-label': 'Lá úp' });
export function disc(k, { cls = '', onclick } = {}) {
  return h(onclick ? 'button' : 'span', { class: `xqdisc ${isRed(k) ? 'red' : 'black'} ${cls}`, onclick: onclick || null, role: onclick ? null : 'img', 'aria-label': cardName(k) }, h('b', { 'aria-hidden': 'true' }, glyph(k)), h('small', { 'aria-hidden': 'true' }, TYPES[typeOf(k)]));
}
const CALL = ['', 'một lá', 'một đôi', 'bộ ba'];

export function tamcucScreen({ you, send, render, uid }) {
  let sel = [], hand = '', seen, trick, was = false;
  return function tamcuc(v, me) {
    const my = !!me?.waiting, cards = v.hand ?? [], key = `${v.handNo}:${cards.join()}`;
    if (hand !== key) { hand = key; sel = []; }
    if (my && !was) setTimeout(() => document.querySelector('.tchand')?.scrollIntoView({ block: 'nearest' })); // your turn: bring the whole hand on screen
    was = my;
    if (seen !== undefined && v.handNo !== seen && v.past) callout('', `Hết ván ${v.handNo}: ${Object.entries(v.past.taken).map(([u, n]) => `${you(u)} ${n}`).join(', ')}`, '');
    const t = v.last && JSON.stringify(v.last); if (trick !== undefined && t !== trick && t) play([v.last.winner === uid ? 'win' : 'card']); trick = t; seen = v.handNo;
    const chosen = sel.map((i) => cards[i]), lead = v.phase === 'lead', good = power(chosen) != null, legal = lead ? !!v.sets?.some((s) => [...s].sort().join() === [...chosen].sort().join()) : chosen.length === v.need;
    const toggle = (i) => { if (sel.includes(i)) sel = sel.filter((x) => x !== i); else { const cap = lead ? 3 : v.need; sel = cap === 1 ? [i] : [...sel, i].slice(-cap); } render(); };
    const label = lead ? (legal ? `Gọi ${CALL[chosen.length]}` : 'Gọi') : v.phase === 'dump' ? `Bỏ ${v.need} lá` : legal && !good ? `Úp bỏ ${v.need} lá` : `Đánh ${CALL[v.need]}`;
    const tip = !me ? null : v.sons ? `Bạn có ${v.sons.length} ${cardName(v.sons[0])}. Trình ra thì được giữ luôn, người khác phải bỏ ${v.sons.length} lá.`
      : !my ? (v.phase === 'show' ? `Chờ ${you(v.lead)} trình bài...` : v.own ? 'Bạn đã chọn xong, chờ mọi người rồi cùng lật.' : `Chờ ${you(v.lead)}...`)
        : lead ? (chosen.length && !legal ? (good ? 'Lượt gọi đầu chưa được ra lá lớn này.' : 'Phải là một lá, một đôi giống nhau, hoặc bộ ba cùng màu.') : 'Bạn gọi. Chọn một lá, một đôi, hoặc bộ ba Tướng Sĩ Tượng, Xe Pháo Mã cùng màu.')
          : v.phase === 'dump' ? `${you(v.lead)} trình bài. Chọn ${v.need} lá muốn bỏ.` : `${you(v.lead)} gọi ${CALL[v.need]}. ${v.need === 1 ? 'Chọn một lá để đọ.' : `Có ${CALL[v.need]} hợp lệ thì đánh để đọ. Không có thì chọn ${v.need} lá bất kỳ để úp bỏ.`}`;
    const seat = (u) => h('div', { class: 'tcseat' + (v.lead === u ? ' turn' : '') }, h('strong', {}, you(u)), h('span', { class: 'muted' }, `thu ${v.taken[u]} quân · còn ${v.counts[u]} lá${v.hands > 1 ? ` · tổng ${v.scores[u]}` : ''}`),
      h('span', { class: 'tcput' }, v.put.includes(u) ? Array.from({ length: v.need }, () => back('sm')) : null));
    return [
      h('p', { class: 'muted center' }, `Ván ${Math.min(v.handNo + 1, v.hands)}/${v.hands}`),
      h('div', { class: 'tcseats' }, v.seats.map(seat)),
      v.last && h('div', { class: 'tcmat' }, h('p', {}, `Lượt vừa rồi: ${you(v.last.winner)} ăn ${v.last.n * v.seats.length} quân${v.last.note ? `. ${v.last.note}` : ''}`),
        h('div', { class: 'tcplays' }, v.last.plays.map((p) => h('div', { class: p.u === v.last.winner ? 'won' : '' }, h('div', { class: 'tcrow' }, p.cards ? p.cards.map((k) => slip(k, { cls: 'sm' })) : Array.from({ length: p.n }, () => back('sm'))), h('small', {}, `${you(p.u)}${p.cards ? '' : ', úp bỏ'}`))))),
      tip && coach(tip, my),
      v.sons && h('div', { class: 'row center act-row' }, h('button', { class: 'primary', onclick: () => send({ kind: 'show', yes: true }) }, v.sons.length === 5 ? 'Trình ngũ tử' : 'Trình tứ tử'), h('button', { onclick: () => send({ kind: 'show', yes: false }) }, 'Giữ lại')),
      // Above the hand: the row sticks to the bottom of the screen and would cover the cards from below.
      my && !v.sons && h('div', { class: 'row center act-row' }, h('button', { class: 'primary', disabled: !legal, onclick: () => send({ kind: 'play', cards: chosen }) }, label)),
      v.hand && h('div', { class: 'tchand' }, cards.map((k, i) => slip(k, { cls: `${sel.includes(i) ? 'sel' : ''}${i && isRed(cards[i - 1]) !== isRed(k) ? ' gap' : ''}`, onclick: () => { if (my && !v.sons) toggle(i); } }))),
      v.hand && helpBox(['tamcuc', 'Lá nào ăn lá nào', h('div', {},
        ladder(TYPES.map((name, i) => ({ name, cards: SINGLES.slice(i * 2, i * 2 + 2), now: cards.some((k) => typeOf(k) === i) && `bạn có ${['đỏ', 'đen'].filter((_, r) => cards.includes(i + r * 7)).join(', ')}` })), (k) => slip(k, { cls: 'sm' }), 'Một lá: dòng trên ăn dòng dưới, cùng quân thì đỏ ăn đen. Đôi là hai lá giống hệt nhau, so như một lá. Tướng không có đôi.'),
        ladder(TRIOS.map((s) => ({ name: s.map((k) => TYPES[typeOf(k)]).join(' ') + (isRed(s[0]) ? ' đỏ' : ' đen'), cards: s, now: s.every((k) => cards.includes(k)) && 'bạn đang có' })), (k) => slip(k, { cls: 'sm' }), 'Bộ ba: dòng trên ăn dòng dưới.'))]),
    ];
  };
}

export function xqmahjongScreen({ you, send, render, uid }) {
  let sel = null, seen;
  return function xqmahjong(v, me) {
    const my = !!me?.waiting, discard = my && v.phase === 'discard', cards = v.hand ?? [];
    if (seen !== undefined && v.handNo !== seen && v.last) { play([v.last.winner === uid ? 'win' : 'card']); }
    seen = v.handNo;
    if (!discard) sel = null;
    const fresh = v.drawn == null ? -1 : cards.lastIndexOf(v.drawn);
    const tip = !me ? null : v.canWin ? (v.phase === 'claim' ? `${you(v.open.from)} bỏ ${cardName(v.open.card)}, bạn ù được!` : 'Bài bạn đủ một bộ ba và một đôi. Bấm Ù!') : discard ? (sel == null ? 'Máy đã bốc cho bạn quân có viền vàng. Chạm một quân để chọn, chạm lần nữa để bỏ.' : 'Chạm lại quân đang nhô lên để bỏ.') : v.phase === 'claim' ? 'Chờ người khác quyết định...' : `Chờ ${you(v.turn)}...`;
    const l = v.last;
    return [
      h('p', { class: 'muted center' }, `Ván ${Math.min(v.handNo + 1, v.hands)}/${v.hands} · còn ${v.stockLeft} quân để bốc`),
      l && h('div', { class: 'tcmat' }, h('p', {}, l.winner ? `Ván vừa rồi: ${you(l.winner)} ù ${l.from ? `nhờ quân của ${l.from === uid ? 'bạn' : you(l.from)}` : 'nhờ tự bốc'}` : 'Ván vừa rồi hết quân, hòa.'), l.winner && h('div', { class: 'tcrow center' }, l.trio.map((k) => disc(k, { cls: 'sm' })), h('i', { class: 'plus' }, '+'), l.pair.map((k) => disc(k, { cls: 'sm' })))),
      h('div', { class: 'mxtable' }, v.seats.map((u) => h('div', { class: 'mxseat' + (v.turn === u ? ' turn' : '') }, h('span', {}, `${you(u)}: ù ${v.scores[u]} ván`), h('div', { class: 'tcrow' }, v.discards[u].map((k) => disc(k, { cls: 'xs' })), v.open?.from === u && disc(v.open.card, { cls: 'xs open' })))),
      ),
      tip && coach(tip, my),
      v.canWin && h('div', { class: 'row center act-row' }, h('button', { class: 'primary', onclick: () => send({ kind: 'win' }) }, 'Ù!'), v.phase === 'claim' && h('button', { onclick: () => send({ kind: 'pass' }) }, 'Bỏ qua')),
      v.hand && h('div', { class: 'mxhand' }, cards.map((k, i) => disc(k, { cls: `${i === fresh ? 'new ' : ''}${sel === i ? 'sel' : ''}`, onclick: () => { if (!discard) return; if (sel === i) { sel = null; send({ kind: 'discard', card: k }); } else { sel = i; render(); } } }))),
    ];
  };
}
