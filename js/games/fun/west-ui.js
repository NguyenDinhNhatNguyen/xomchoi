// Miền Tây screen, plugged into fun/ui.js RENDER. Every picture is drawn here on a 40x40 grid.
import { h, callout, coach } from '../../ui.js';
import { play as sound } from '../../fx.js';
import { CARDS, HEROES, ROLE_NAME, ROLE_GOAL, needsTarget } from './west.js';

const INK = '#3b2412', gun = (len) => `<path d="M6 18h${len}v5H18l-2 3h-3l-2 8H5l2-9z" fill="#6f7680" stroke="${INK}" stroke-width="1.4"/><path d="M5 34l2-9 4 1-2 8z" fill="#8a5227" stroke="${INK}" stroke-width="1.4"/>`;
const long = (n) => `<path d="M12 17h${n}v4H12z" fill="#6f7680" stroke="${INK}" stroke-width="1.3"/><path d="M2 20l11-4v7l-4 1-5 6H2z" fill="#8a5227" stroke="${INK}" stroke-width="1.3"/><path d="M14 23v4h3" fill="none" stroke="${INK}" stroke-width="1.5"/>`;
const horse = (body, extra) => `<path d="M9 35V24c0-9 5-15 13-16l1-4 4 5c4 3 6 7 6 11l-4 3-6-3c-1 5 2 8 2 15z" fill="${body}" stroke="${INK}" stroke-width="1.5"/><circle cx="26" cy="14" r="1.3" fill="${INK}"/><path d="M12 14c-4 4-5 9-5 14" stroke="${INK}" stroke-width="2.4" fill="none"/>${extra}`;
const ART = {
  shot: `<path d="M20 3l4 9 9-4-4 9 9 4-9 4 4 9-9-4-4 9-4-9-9 4 4-9-9-4 9-4-4-9 9 4z" fill="#e8a32c" stroke="${INK}" stroke-width="1.3"/><circle cx="20" cy="21" r="5" fill="#c23b22"/>`,
  dodge: `<circle cx="16" cy="10" r="5" fill="#e6b98c" stroke="${INK}" stroke-width="1.4"/><path d="M8 8q8-7 16 0z" fill="#8a5227" stroke="${INK}" stroke-width="1.4"/><path d="M15 15q-7 6-3 13l-6 8M12 28l9 7M15 18l11 3" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M27 9h9M29 14h8M30 28h7" stroke="#c23b22" stroke-width="2"/>`,
  heal: `<path d="M20 35C6 25 5 18 7 13c3-6 10-5 13 0 3-5 10-6 13 0 2 5 1 12-13 22z" fill="#c23b22" stroke="${INK}" stroke-width="1.5"/><path d="M20 15v11M14.5 20.500h11" stroke="#fff4dc" stroke-width="3.5"/>`,
  steal: `<path d="M9 17h22l3 17H6z" fill="#b98a4a" stroke="${INK}" stroke-width="1.5"/><path d="M12 17q8-6 16 0" fill="none" stroke="${INK}" stroke-width="2"/><path d="M4 9h11M11 5l5 4-5 4" fill="none" stroke="#2f7a4d" stroke-width="2.6"/><path d="M20 21v9M17 23h5q1 3-2 3t-2 3h5" stroke="${INK}" stroke-width="1.5" fill="none"/>`,
  trash: `<path d="M8 5l10 2-3 9 5 4-4 7 3 8-12-2z" fill="#fff4dc" stroke="${INK}" stroke-width="1.5"/><path d="M22 7l10 2-3 26-10-2 2-6-3-5 4-6z" fill="#fff4dc" stroke="${INK}" stroke-width="1.5"/><path d="M10 11l5 1M25 14l4 1M24 26l4 1" stroke="#c23b22" stroke-width="2"/>`,
  duel: `<g transform="rotate(-24 20 20)"><path d="M3 18h17v4h-6l-2 7H6z" fill="#6f7680" stroke="${INK}" stroke-width="1.3"/></g><g transform="matrix(-1 0 0 1 40 0) rotate(-24 20 20)"><path d="M3 18h17v4h-6l-2 7H6z" fill="#8a5227" stroke="${INK}" stroke-width="1.3"/></g><path d="M20 3v7M14 6l3 5M26 6l-3 5" stroke="#c23b22" stroke-width="2"/>`,
  gatling: `<circle cx="13" cy="28" r="8" fill="#b98a4a" stroke="${INK}" stroke-width="1.6"/><path d="M13 20v16M5 28h16" stroke="${INK}" stroke-width="1.4"/><path d="M10 13h26v3H10zM10 17h26v3H10zM10 9h26v3H10z" fill="#6f7680" stroke="${INK}" stroke-width="1.1"/>`,
  wolves: `<path d="M6 34l2-12-3-10 7 5h7l6-6 1 8 8 3-5 5-3 7z" fill="#7b828c" stroke="${INK}" stroke-width="1.5"/><circle cx="24" cy="19" r="1.3" fill="#f0b429"/><path d="M26 26l3-1 1 3" fill="#fff4dc" stroke="${INK}" stroke-width="1"/><circle cx="33" cy="8" r="4" fill="#f3e3ad"/>`,
  supply: `<path d="M5 14h30v20H5z" fill="#b98a4a" stroke="${INK}" stroke-width="1.5"/><path d="M5 14l4-7h22l4 7z" fill="#d5a864" stroke="${INK}" stroke-width="1.5"/><path d="M20 7v27M5 24h30" stroke="${INK}" stroke-width="1.3"/>`,
  jail: `<path d="M6 5h28v30H6z" fill="#cfc3a7" stroke="${INK}" stroke-width="1.8"/><path d="M11 5v30M17 5v30M23 5v30M29 5v30M6 20h28" stroke="#4a4f57" stroke-width="2.6"/>`,
  dynamite: `<path d="M9 15h7v20H9zM17 13h7v22h-7zM25 15h7v20h-7z" fill="#c23b22" stroke="${INK}" stroke-width="1.4"/><path d="M8 23h25v4H8z" fill="#e7cf9b" stroke="${INK}" stroke-width="1.1"/><path d="M20 13q0-7 8-7" fill="none" stroke="${INK}" stroke-width="1.6"/><circle cx="30" cy="6" r="3" fill="#f0b429"/>`,
  barrel: `<path d="M10 5h20q5 15 0 30H10q-5-15 0-30z" fill="#a8703a" stroke="${INK}" stroke-width="1.5"/><path d="M8 12h24M7 28h26" stroke="#4a4f57" stroke-width="3"/><path d="M16 5q-2 15 0 30M24 5q2 15 0 30" fill="none" stroke="${INK}" stroke-width="1"/>`,
  horseFar: horse('#8a5227', '<path d="M4 6l5-2 5 2v5q0 4-5 6-5-2-5-6z" fill="#4c7fb0" stroke="#3b2412" stroke-width="1.2"/>'),
  horseNear: horse('#d9b98a', '<path d="M3 8h8M7 4l5 4-5 4" fill="none" stroke="#c23b22" stroke-width="2.4"/>'),
  rapid: gun(26) + '<path d="M31 9l3 3M35 7l1 4M29 13l3 1" stroke="#c23b22" stroke-width="2"/>',
  gun2: gun(30), gun3: long(20), gun4: long(26), gun5: long(26) + `<path d="M15 12h12v4H15z" fill="#4c7fb0" stroke="${INK}" stroke-width="1.2"/>`,
};
const svg = (body, box = 40) => { const s = h('span', { class: 'wpic', 'aria-hidden': 'true' }); s.innerHTML = `<svg viewBox="0 0 ${box} ${box}">${body}</svg>`; return s; };
const STAR = '<path d="M12 1.500l3 6.5 7 .8-5.2 4.8 1.5 7L12 17l-6.3 3.6 1.5-7L2 8.8 9 8z" fill="#f0b429" stroke="#6b4a08" stroke-width="1.2"/>';
const bullets = (n, max) => h('span', { class: 'wlife', role: 'img', 'aria-label': `${n} trên ${max} máu` }, Array.from({ length: max }, (_, i) => h('i', { class: i < n ? 'on' : '' })));

function wcard(c, { cls = '', onclick, pressed } = {}) {
  const [name, , desc, place] = CARDS[c];
  return h(onclick ? 'button' : 'span', { class: `wcard ${place ? 'gear ' : ''}${cls}`, onclick: onclick || null, title: desc, 'aria-label': name, 'aria-pressed': pressed == null ? null : String(pressed) }, svg(ART[c]), h('b', {}, name));
}

export function westScreen({ you, send, render, uid }) {
  let sel = null, target = null, drops = [], seen = null, key = '';
  function announce(v) {
    if (seen && v.seats.join() === seen.seats) {
      for (const u of v.dead) if (!seen.dead.includes(u)) { sound(['boom']); callout('', `${you(u)} gục! ${ROLE_NAME[v.role[u]]}`, 'bad'); }
      if (v.phase === 'react' && v.ask.who === uid && seen.ask !== uid) callout('', { shoot: 'Bạn bị bắn!', duel: 'Đấu súng!', wolves: 'Bầy sói tới!' }[v.ask.kind], 'bad');
      else if (seen.life[uid] > v.life[uid] && v.life[uid] > 0) callout('', `Bạn mất ${seen.life[uid] - v.life[uid]} máu`, 'bad');
    }
    seen = { seats: v.seats.join(), dead: v.dead, life: v.life, ask: v.phase === 'react' ? v.ask.who : null };
  }
  return function west(v, me) {
    announce(v);
    const mine = v.hand != null, dead = v.dead.includes(uid), my = !!me?.waiting, playing = my && v.phase === 'play', dropping = my && v.phase === 'discard';
    const now = `${v.phase} ${v.turn} ${v.hand}`;
    if (now !== key) { key = now; sel = target = null; drops = []; } // the hand changed: forget the old choice
    const card = playing && sel != null ? v.hand[sel] : null;
    const go = (extra = {}) => { sel = target = null; send({ kind: 'play', card, ...extra }); };
    const okTarget = (u) => {
      if (!card || !needsTarget(card) || !(u in v.dist)) return false;
      if (card === 'shot') return v.canShoot && v.dist[u] <= v.range;
      if (card === 'jail') return v.role[u] !== 'sheriff' && !v.equip[u].includes('jail');
      if (card === 'steal' && v.dist[u] > 1) return false;
      return card === 'duel' || v.handSize[u] + v.equip[u].length > 0;
    };
    const at = mine ? v.seats.indexOf(uid) : 0, ring = v.seats.map((_, i) => v.seats[(at + i) % v.seats.length]); // sitting order, starting from me
    const person = (u) => {
      const off = v.dead.includes(u), ok = okTarget(u), role = v.role[u], asked = v.phase === 'react' && v.ask.who === u;
      return h(ok ? 'button' : 'div', { class: `wman${off ? ' out' : ''}${v.turn === u && !off ? ' turn' : ''}${asked ? ' asked' : ''}${ok ? ' ok' : ''}${target === u ? ' sel' : ''}`,
        onclick: ok ? () => { if (card === 'steal' || card === 'trash') { target = u; render(); } else go({ target: u }); } : null },
      h('div', { class: 'wname' }, role === 'sheriff' && svg(STAR, 24), h('strong', {}, you(u))),
      off ? h('small', {}, `Đã gục · ${ROLE_NAME[role]}`) : [
        bullets(v.life[u], Math.max(v.max[u], v.life[u])),
        h('small', {}, `${v.handSize[u]} lá${v.dist && u in v.dist ? ` · cách ${v.dist[u]}` : ''}${role && u !== uid ? ` · ${ROLE_NAME[role]}` : ''}`),
        v.hero[u] && h('small', { class: 'whero', title: HEROES[v.hero[u]][1] }, HEROES[v.hero[u]][0]),
        v.equip[u].length > 0 && h('div', { class: 'wgear' }, v.equip[u].map((c) => wcard(c, { cls: 'sm' }))),
      ]);
    };
    const whoAsks = v.phase === 'react' && v.ask;
    const tip = !me ? null : dead ? 'Bạn đã gục, ngồi xem tiếp nhé.'
      : my && whoAsks ? { shoot: `${you(v.ask.src)} bắn bạn. Ra lá Né hoặc chịu mất 1 máu.`, duel: `${you(v.ask.src)} đang đấu súng với bạn. Ra lá Bắn hoặc chịu mất 1 máu.`, wolves: 'Bầy sói tới. Bỏ 1 lá Bắn hoặc chịu mất 1 máu.' }[v.ask.kind]
        : dropping ? `Bạn còn ${v.life[uid]} máu nên phải bỏ ${v.mustDrop} lá. Chạm các lá muốn bỏ.`
          : playing ? (!card ? 'Tới lượt bạn: chạm một lá để xem và đánh. Xong thì bấm Hết lượt.'
            : target ? `Chọn lá muốn ${card === 'steal' ? 'lấy' : 'phá'} của ${you(target)}.`
              : needsTarget(card) ? (ring.some(okTarget) ? `${CARDS[card][0]}: chạm một người có viền vàng.` : card === 'shot' && !v.canShoot ? 'Lượt này bạn đã bắn rồi.' : 'Không có ai đánh lá này được lúc này.')
                : CARDS[card][2])
            : whoAsks ? `Chờ ${you(v.ask.who)} trả lời...` : `Chờ ${you(v.turn)}...`;
    return [
      mine && h('div', { class: `wrole r-${v.role[uid]}` }, v.role[uid] === 'sheriff' && svg(STAR, 24),
        h('div', {}, h('strong', {}, `Bạn là ${ROLE_NAME[v.role[uid]]}`), h('small', {}, ROLE_GOAL[v.role[uid]]), v.hero[uid] && h('small', {}, `${HEROES[v.hero[uid]][0]}: ${HEROES[v.hero[uid]][1]}`))),
      h('div', { class: 'wtable' }, ring.map(person)),
      h('p', { class: 'muted center' }, `Chồng bài còn ${v.deck} lá${v.top ? `. Lá vừa bỏ: ${CARDS[v.top][0]}` : ''}${mine && !dead ? `. Súng của bạn bắn xa ${v.range}` : ''}`),
      coach(tip, my),
      my && whoAsks && h('div', { class: 'row center wrap' },
        h('button', { class: 'primary', disabled: !v.hand.includes(v.ask.need), onclick: () => send({ kind: 'use' }) }, `Ra lá ${CARDS[v.ask.need][0]}`),
        h('button', { onclick: () => send({ kind: 'pass' }) }, 'Chịu mất 1 máu')),
      card && target && h('div', { class: 'row center wrap' },
        v.handSize[target] > 0 && h('button', { onclick: () => go({ target, from: 'hand' }) }, `1 trong ${v.handSize[target]} lá trên tay`),
        v.equip[target].map((c) => h('button', { onclick: () => go({ target, from: c }) }, CARDS[c][0]))),
      mine && !dead && h('div', { class: 'whand' }, v.hand.map((c, i) => {
        const on = dropping ? drops.includes(i) : sel === i;
        return wcard(c, { cls: on ? 'sel' : '', pressed: on, onclick: () => {
          if (dropping) { if (on) drops = drops.filter((x) => x !== i); else if (drops.length < v.mustDrop) drops.push(i); } else if (playing) { sel = on ? null : i; target = null; } else return;
          render();
        } });
      })),
      playing && h('div', { class: 'row center wrap' },
        card && !needsTarget(card) && card !== 'dodge' && h('button', { class: 'primary', onclick: () => go() }, `Đánh ${CARDS[card][0]}`),
        h('button', { onclick: () => send({ kind: 'end' }) }, 'Hết lượt')),
      dropping && h('div', { class: 'row center' }, h('button', { class: 'primary', disabled: drops.length !== v.mustDrop, onclick: () => send({ kind: 'discard', cards: drops.map((i) => v.hand[i]) }) }, `Bỏ ${drops.length}/${v.mustDrop} lá`)),
    ];
  };
}
