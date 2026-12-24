// Screens for Phá băng, Rút gỗ tháp, Cá sấu răng and Hải tặc đâm thùng, plugged into fun/ui.js RENDER. Drawn with SVG, no emoji.
import { h, callout } from '../../ui.js';
import { play } from '../../fx.js';
import { N, CENTER } from './ice.js';
import { canPull } from './tower.js';

const pic = (cls, markup, label) => { const s = h('span', { class: cls, role: label ? 'img' : null, 'aria-label': label ?? null, 'aria-hidden': label ? null : 'true' }); s.innerHTML = markup; return s; }; // fixed markup only
const PENGUIN = '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="14" rx="7" ry="9" fill="#1f2833"/><ellipse cx="12" cy="15.5" rx="4.6" ry="6.5" fill="#f4f4f4"/><circle cx="10" cy="9" r="1" fill="#f4f4f4"/><circle cx="14" cy="9" r="1" fill="#f4f4f4"/><path d="M10.5 11h3l-1.5 2z" fill="#f2a516"/><path d="M8 22.5h3M13 22.5h3" stroke="#f2a516" stroke-width="1.6"/></svg>';
const CROC = '<svg viewBox="0 0 200 70"><path d="M8 40q10-30 70-30h90q24 0 24 14t-24 14H70z" fill="#3f8f4a" stroke="#1f4d26" stroke-width="2"/><circle cx="70" cy="20" r="6" fill="#f4f4f4" stroke="#1f4d26" stroke-width="2"/><circle cx="71" cy="20" r="2.6" fill="#1f2833"/><circle cx="176" cy="18" r="2" fill="#1f4d26"/><path d="M8 44q10 24 70 22h112" fill="none" stroke="#1f4d26" stroke-width="2"/></svg>';
const SWORD = '<svg viewBox="0 0 20 20"><path d="M10 2v11" stroke="#c9ced6" stroke-width="2.4"/><path d="M5 13h10" stroke="#8a5a2b" stroke-width="2.4"/><path d="M10 13v5" stroke="#5a3412" stroke-width="2.4"/></svg>';
const PIRATE = '<svg viewBox="0 0 60 44"><circle cx="30" cy="26" r="15" fill="#f1c9a1" stroke="#5a3412" stroke-width="1.5"/><path d="M12 20q18-22 36 0z" fill="#c0182b" stroke="#5a3412" stroke-width="1.5"/><circle cx="25" cy="26" r="2" fill="#1f2833"/><rect x="31" y="23" width="7" height="5" fill="#1f2833"/><path d="M24 34q6 4 12 0" stroke="#5a3412" stroke-width="1.5" fill="none"/></svg>';

export function toyScreens({ you, send }) {
  const seen = {};
  function boom(kind, key, text) { // one callout per new event
    if (!(kind in seen)) { seen[kind] = key; return; }
    if (seen[kind] === key) return;
    seen[kind] = key;
    if (text) { play(['boom']); callout('', text, 'bad'); }
  }
  const turnLine = (v, me) => h('p', { class: 'muted' }, v.loser || v.done ? '' : me?.waiting ? 'Tới lượt bạn.' : `${you(v.turn)} đang chọn...`);

  function ice(v, me) {
    boom('ice', v.loser ?? v.last?.i ?? '-', v.loser && `${you(v.loser)} làm chim cánh cụt rơi!`);
    const my = me?.waiting && !v.loser;
    return [
      turnLine(v, me),
      h('div', { class: 'ice-frame' }, h('div', { class: 'ice-grid', style: `--n:${N}` }, v.cells.map((on, i) => {
        if (i === CENTER) return h('div', { class: 'ice-cell center' + (on ? '' : ' gone') }, pic('ice-peng', PENGUIN, on ? 'Chim cánh cụt' : 'Chim cánh cụt đã rơi'));
        return on ? h('button', { class: 'ice-cell', disabled: !my, 'aria-label': `Ô băng hàng ${Math.floor(i / N) + 1} cột ${(i % N) + 1}`, onclick: () => send({ kind: 'hit', i }) })
          : h('div', { class: 'ice-cell gone' + (v.last?.i === i ? ' just' : '') });
      }))),
      v.last && h('p', { class: 'muted' }, `${you(v.last.u)} vừa gõ một ô${v.last.fell ? `, rơi thêm ${v.last.fell} ô` : ''}.`),
    ];
  }

  function tower(v, me) {
    boom('tower', v.loser ?? `${v.last?.level}-${v.last?.slot}-${v.levels.length}`, v.loser && `${you(v.loser)} làm đổ tháp!`);
    const my = me?.waiting && !v.loser;
    const g = { levels: v.levels };
    const weakCount = v.levels.slice(0, -1).filter((l) => l.filter(Boolean).length === 1 && !l[1]).length;
    return [
      turnLine(v, me),
      weakCount > 0 && !v.loser && h('p', { class: 'tower-warn' }, `Tháp đang lung lay: ${weakCount} tầng chỉ còn 1 thanh ở mép.`),
      h('div', { class: 'tower' + (v.loser ? ' fallen' : '') }, [...v.levels].map((l, k) => ({ l, k })).reverse().map(({ l, k }) =>
        h('div', { class: `t-level ${k % 2 ? 'odd' : 'even'}` }, h('small', {}, String(k + 1)), l.map((on, s) => (on
          ? h('button', { class: 't-block' + (v.last?.level === k ? '' : ''), disabled: !my || !!canPull(g, k, s), 'aria-label': `Tầng ${k + 1}, thanh ${s + 1}`, onclick: () => send({ kind: 'pull', level: k, slot: s }) })
          : h('span', { class: 't-block empty' })))))),
    ];
  }

  function picker(kind, label, art, cls) {
    return (v, me) => {
      boom(kind, `${v.out.length}-${v.sprung ?? ''}-${v.done}`, v.sprung && `${you(v.sprung)} ${kind === 'croc' ? 'bị cá sấu cắn!' : 'làm hải tặc bật ra!'}`);
      const my = me?.waiting && !v.done;
      return [
        turnLine(v, me),
        h('div', { class: `pick-stage ${cls}${v.done ? ' sprung' : ''}` },
          pic('pick-art', art, label),
          h('div', { class: 'pick-spots' }, v.pressed.map((p, i) => h('button', {
            class: 'pick-spot' + (p ? ' used' : '') + (v.bad === i ? ' bad' : ''), disabled: !my || p,
            'aria-label': `${kind === 'croc' ? 'Răng' : 'Lỗ'} số ${i + 1}${p ? ', đã chọn' : ''}`, onclick: () => send({ kind: 'pick', i }),
          }, kind === 'pirate' && p ? pic('pick-sword', SWORD) : null)))),
        v.out.length > 0 && h('p', { class: 'muted' }, `Đã bị loại: ${v.out.map(you).join(', ')}`),
      ];
    };
  }

  return { ice, tower, croc: picker('croc', 'Cá sấu đang há miệng', CROC, 'croc'), pirate: picker('pirate', 'Hải tặc trong thùng', PIRATE, 'pirate') };
}
