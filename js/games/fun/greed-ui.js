// Tham thì thâm screen, plugged into the Góc Tiệc screen (fun/ui.js RENDER). Cards are drawn with CSS and SVG, no emoji.
import { h, callout } from '../../ui.js';
import { play } from '../../fx.js';
import { GOAL, roundScore } from './greed.js';

const ACTION = { freeze: 'Ngồi im', three: 'Bốc thêm 3', charm: 'Bùa hộ mệnh', x2: 'Nhân đôi' };
// Small line drawings for the special cards on a 24x24 grid.
const ART = {
  freeze: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/>',
  three: '<rect x="3" y="7" width="8" height="12"/><rect x="8" y="5" width="8" height="12"/><rect x="13" y="3" width="8" height="12"/>',
  charm: '<path d="M12 21s-8-5-8-11a4 4 0 0 1 8-2 4 4 0 0 1 8 2c0 6-8 11-8 11z"/>',
};

function gcard(c, small) {
  const num = typeof c === 'number';
  const kind = num ? 'num' : c[0] === '+' || c === 'x2' ? 'mod' : 'act';
  const el = h('span', { class: `gcard g-${kind}${small ? ' small' : ''}`, role: 'img', 'aria-label': num ? `Số ${c}` : ACTION[c] ?? `Cộng ${c.slice(1)}` });
  if (num || kind === 'mod') { el.append(h('b', {}, num ? String(c) : c === 'x2' ? '×2' : c)); return el; }
  const art = h('span', { class: 'g-art', 'aria-hidden': 'true' });
  art.innerHTML = `<svg viewBox="0 0 24 24">${ART[c]}</svg>`; // fixed markup
  el.append(art, h('small', {}, ACTION[c]));
  return el;
}

export function greedScreen({ you, send, uid }) {
  let seen;
  function announce(v) {
    const key = `${v.round}`;
    if (seen === undefined) { seen = key; return; }
    if (key === seen || !v.last) return;
    seen = key;
    const best = Object.entries(v.last).sort((a, b) => b[1].score - a[1].score)[0];
    play(['win']);
    callout('', `Hết vòng: ${you(best[0])} được nhiều nhất, ${best[1].score} điểm`, 'good');
  }
  return function greed(v, me) {
    announce(v);
    const myTurn = me?.waiting;
    const mine = v.p[uid];
    const ins = Object.keys(v.p).filter((u) => v.p[u].state === 'in');
    const state = { in: 'đang rút', stay: 'đã dừng', bust: 'nổ' };
    return [
      h('div', { class: 'box greed-board' },
        h('p', { class: 'muted' }, `Vòng ${v.round}. Ai đạt ${GOAL} điểm thì hết ván sau vòng đó. Còn ${v.deck} lá để rút.`),
        Object.entries(v.p).map(([u, p]) => h('div', { class: `greed-row s-${p.state}${u === v.turn ? ' turn' : ''}` },
          h('div', { class: 'greed-who' }, h('strong', {}, you(u)), h('small', {}, `${state[p.state]} · tổng ${v.scores[u]} · vòng này ${roundScore(p)}`), p.charm && h('small', { class: 'greed-charm' }, 'có bùa')),
          h('div', { class: 'greed-cards' }, [...p.cards].sort((a, b) => a - b).map((c) => gcard(c, true)), p.mods.map((c) => gcard(c, true)))))),
      myTurn && v.phase === 'turn' && h('div', { class: 'box row wrap' },
        h('button', { class: 'primary', onclick: () => send({ kind: 'hit' }) }, 'Rút thêm'),
        h('button', { onclick: () => send({ kind: 'stay' }) }, `Dừng, giữ ${roundScore(mine)} điểm`)),
      myTurn && v.phase === 'target' && h('div', { class: 'box' },
        h('div', { class: 'row' }, gcard(v.pending), h('p', {}, `Bạn rút được lá ${ACTION[v.pending]}. Chọn người phải nhận:`)),
        h('div', { class: 'row wrap' }, ins.map((u) => h('button', { onclick: () => send({ kind: 'target', who: u }) }, you(u))))),
    ];
  };
}
