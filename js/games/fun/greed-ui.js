// Tham thì thâm screen, plugged into the Góc Tiệc screen (fun/ui.js RENDER). Cards are drawn with CSS and SVG, no emoji.
import { h, callout } from '../../ui.js';
import { play } from '../../fx.js';
import { GOAL, DECK, roundScore } from './greed.js';

const REAL = new Set(DECK); // the state comes from the host's device: draw only cards that exist, never its raw text

const ACTION = { freeze: 'Ngồi im', three: 'Bốc thêm 3', charm: 'Bùa hộ mệnh', x2: 'Nhân đôi' };
// One colour per number, from cool (rare, safe) to hot (common, risky).
const HUE = ['#6b7280', '#0ea5b7', '#1f8fd6', '#3b6fe0', '#5b54d6', '#7f46c9', '#a53bb5', '#c9357f', '#d8344f', '#d9512c', '#cf7412', '#ad8a06', '#5f8f14'];
const ACTION_ART = {
  freeze: '<g stroke="#e9fbff" stroke-width="3.2" stroke-linecap="round"><path d="M32 28v36M16.4 37l31.2 18M16.4 55l31.2-18"/><path d="M26 31l6 6 6-6M26 61l6-6 6 6M17 44l8-2-2-8M47 48l-8 2 2 8M17 48l8 2-2 8M47 44l-8-2 2-8" stroke-width="2.2"/></g>',
  three: '<g stroke="#5a2b00" stroke-width="1.6"><rect x="13" y="32" width="19" height="28" rx="2" fill="#ffe3a8" transform="rotate(-14 22 46)"/><rect x="22" y="29" width="19" height="28" rx="2" fill="#fff3d6"/><rect x="32" y="32" width="19" height="28" rx="2" fill="#ffd27a" transform="rotate(14 42 46)"/></g><text x="31.500" y="49" class="gt" font-size="17" fill="#8a3b00">+3</text>',
  charm: '<path d="M32 27l15 5.500v10.500c0 9.500-6.500 15.500-15 19-8.500-3.500-15-9.500-15-19V32.500z" fill="#ffd9ea" stroke="#fff" stroke-width="2.400"/><path d="M32 54s-8.500-5-8.500-11a4.600 4.600 0 0 1 8.500-2.400A4.600 4.600 0 0 1 40.500 43c0 6-8.500 11-8.500 11z" fill="#d32b6d"/>',
};
const ACTION_BG = { freeze: ['#38b6e8', '#1261a0'], three: ['#ffa62b', '#d1560a'], charm: ['#f06aa5', '#9c1f5e'] };
let uid0 = 0;

// Cards are drawn whole in one 64x90 SVG, so they keep their proportions at any size.
function gcard(c, dup) {
  if (!REAL.has(c)) return h('span', { class: 'greed-card' });
  const num = typeof c === 'number', kind = num ? 'num' : c[0] === '+' || c === 'x2' ? 'mod' : 'act';
  const id = `gc${uid0++}`;
  let body;
  if (num) {
    const col = HUE[c], n = c || 1; // the dots say how many copies the pack holds: 12 is the riskiest number, 1 the safest
    const dots = Array.from({ length: n }, (_, k) => { const row = n > 6 && k >= Math.ceil(n / 2) ? 1 : 0, inRow = n > 6 ? (row ? n - Math.ceil(n / 2) : Math.ceil(n / 2)) : n, x = n > 6 && row ? k - Math.ceil(n / 2) : k; return `<circle cx="${32 + (x - (inRow - 1) / 2) * 6.6}" cy="${(n > 6 ? 71 : 74.5) + row * 6.6}" r="2.2" fill="${col}"/>`; }).join('');
    body = `<rect x="1" y="1" width="62" height="88" rx="6" fill="#fffaf0" stroke="#1b1b22" stroke-width="1.500"/><path d="M5 17a12 12 0 0 1 12-12h42v43C46 62 20 62 5 50z" fill="${col}"/><path d="M5 50c15 12 41 12 54-2v4C46 66 20 66 5 54z" fill="${col}" opacity=".35"/>
      <text x="32" y="46" class="gt" font-size="${c > 9 ? 36 : 42}" fill="#fff" stroke="#0005" stroke-width="1.200" paint-order="stroke">${c}</text>${dots}`;
  } else if (kind === 'mod') {
    const mul = c === 'x2';
    body = `<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="#ffe58a"/><stop offset="1" stop-color="#e09a12"/></linearGradient></defs><rect x="1" y="1" width="62" height="88" rx="6" fill="url(#${id})" stroke="#5a3a00" stroke-width="1.500"/><rect x="5" y="5" width="54" height="80" rx="4" fill="none" stroke="#fff8" stroke-width="1.500"/>
      <circle cx="32" cy="42" r="23" fill="#fff6d2" stroke="#a86a00" stroke-width="2"/><circle cx="32" cy="42" r="19" fill="none" stroke="#d9a02c" stroke-dasharray="2 3"/><text x="32" y="50" class="gt" font-size="${c === '+10' ? 20 : 24}" fill="#7a4300">${mul ? '×2' : c}</text><text x="32" y="78" class="gt" font-size="8" fill="#5a3a00">${mul ? 'NHÂN ĐÔI' : 'ĐIỂM'}</text>`;
  } else {
    const [a, b] = ACTION_BG[c], label = { freeze: 'NGỒI IM', three: 'BỐC 3', charm: 'BÙA' }[c];
    body = `<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect x="1" y="1" width="62" height="88" rx="6" fill="url(#${id})" stroke="#14141b" stroke-width="1.500"/><rect x="5" y="5" width="54" height="80" rx="4" fill="none" stroke="#fff6" stroke-width="1.200"/><g fill="none">${ACTION_ART[c]}</g><text x="32" y="19" class="gt" font-size="9.500" fill="#fff">${label}</text>`;
  }
  const el = h('span', { class: `greed-card g-${kind}${dup ? ' dup' : ''}`, role: 'img', 'aria-label': num ? `Số ${c}` : ACTION[c] ?? `Cộng ${c.slice(1)}` });
  el.innerHTML = `<svg viewBox="0 0 64 90" aria-hidden="true">${body}</svg>`; // fixed markup, c is a card from the pack
  return el;
}
const backCard = () => {
  const el = h('span', { class: 'greed-card', 'aria-hidden': 'true' });
  el.innerHTML = '<svg viewBox="0 0 64 90"><rect x="1" y="1" width="62" height="88" rx="6" fill="#3a1d5c" stroke="#14141b" stroke-width="1.500"/><rect x="5" y="5" width="54" height="80" rx="4" fill="none" stroke="#f3b32d" stroke-width="1.500"/><g fill="none" stroke="#f3b32d" stroke-width="1.600"><circle cx="32" cy="45" r="17"/><circle cx="32" cy="45" r="13" stroke-dasharray="2 3"/><path d="M26 39h12v12H26z"/></g></svg>';
  return el;
};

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
        h('p', { class: 'muted' }, `Vòng ${v.round}. Ai đạt ${GOAL} điểm thì hết ván sau vòng đó.`),
        h('div', { class: 'greed-pile' }, h('span', { class: 'greed-stack', style: `--d:${Math.min(6, Math.ceil(v.deck / 14))}` }, backCard()), h('span', { class: 'muted' }, `Chồng rút: ${v.deck} lá`)),
        Object.entries(v.p).map(([u, p]) => {
          const kinds = new Set(p.cards).size, now = roundScore(p);
          return h('div', { class: `greed-row s-${p.state}${u === v.turn ? ' turn' : ''}` },
            h('div', { class: 'greed-who' }, h('strong', {}, you(u)), h('span', { class: 'greed-state' }, state[p.state]),
              h('span', { class: 'greed-now' }, p.state === 'bust' ? '0' : `+${now}`), h('small', {}, `Tổng ${v.scores[u]}/${GOAL}`),
              h('span', { class: 'greed-bar', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.min(100, (v.scores[u] / GOAL) * 100)}%` }), h('i', { class: 'plus', style: `width:${Math.min(100 - Math.min(100, (v.scores[u] / GOAL) * 100), (now / GOAL) * 100)}%` }))),
            h('div', {}, h('div', { class: 'greed-cards' }, p.cards.map((c) => gcard(c, p.state === 'bust' && c === p.cards.at(-1))), p.mods.map((c) => gcard(c)), p.charm && gcard('charm')),
              h('small', { class: 'greed-seven' }, p.state === 'bust' ? `Trùng số ${p.cards.at(-1)}` : `${kinds}/7 số khác nhau${kinds >= 5 ? ', đủ 7 được thêm 15 điểm' : ''}`)));
        })),
      myTurn && v.phase === 'turn' && h('div', { class: 'box row wrap' },
        h('button', { class: 'primary', onclick: () => send({ kind: 'hit' }) }, 'Rút thêm'),
        h('button', { onclick: () => send({ kind: 'stay' }) }, `Dừng, giữ ${roundScore(mine)} điểm`)),
      myTurn && v.phase === 'target' && h('div', { class: 'box' },
        h('div', { class: 'row' }, gcard(v.pending), h('p', {}, `Bạn rút được lá ${ACTION[v.pending]}. Chọn người phải nhận:`)),
        h('div', { class: 'row wrap' }, ins.map((u) => h('button', { onclick: () => send({ kind: 'target', who: u }) }, you(u))))),
    ];
  };
}
