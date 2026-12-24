// Screen for Chinh phạt bản đồ: the archipelago, everyone's standing and the steps of a turn.
import { h, coach } from '../../ui.js';
import { die } from './island-ui.js';
import { ISLES, REGIONS, SEA } from './conquest-map.js';
import { CARD, LIMIT, targets, reach, bestSet, mustTrade, goalText } from './conquest.js';

const COL = ['#d8433f', '#3b74e6', '#e2a51c', '#2f9e5b', '#9455d0', '#e8e4d8'], INK = ['#fff', '#fff', '#2a1d00', '#fff', '#fff', '#222'];
const SOLDIER = [ // cards: foot, horse, gun, any
  '<path d="M12 2a4 4 0 0 1 4 4v1H8V6a4 4 0 0 1 4-4zM9 8h6v2a3 3 0 0 1-6 0zM5 21c0-4.5 3-6.5 7-6.5s7 2 7 6.5z"/><path d="M19 4v12" stroke="currentColor" stroke-width="1.6"/>',
  '<path d="M6 21l1.5-8L4.5 11l3-6L13 3l1-1.5.800 2.5L20 8.5 18.5 11l-4-1.2L17 15v6z"/>',
  '<path d="M3 11L18 3l1.8 3.2L9 13z"/><circle cx="8.5" cy="16" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M11 15l9 4v1.8L10 19z"/>',
  '<path d="M12 2l2.8 6.5 7 .6-5.3 4.6 1.6 6.9L12 17l-6.1 3.6 1.6-6.9L2.2 9.1l7-.6z"/>'];
const icon = (k) => { const el = h('span', { class: 'cq-ic', 'aria-hidden': 'true' }); el.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor">${SOLDIER[k]}</svg>`; return el; };
const WAVES = [[60, 330], [400, 70], [850, 380], [80, 440], [610, 800], [330, 620], [560, 560], [820, 60], [30, 900], [760, 900]].map(([x, y]) => `<path d="M${x} ${y}q12-9 24 0t24 0t24 0"/>`).join('');

export function conquestScreen({ you, name, send, render, uid }) {
  let from = null, to = null, num = 1, moving = false, stamp = '', big = false, scroll = [0, 0], seats = [];
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 900 950');
  const box = h('div', { class: 'is-map cq-map' }); box.append(svg);
  box.addEventListener('scroll', () => { if (box.isConnected) scroll = [box.scrollLeft, box.scrollTop]; });
  let tap = () => {};
  const hit = (e) => { const t = e.target.closest('[data-k]'); if (t) { e.preventDefault(); tap(Number(t.dataset.k)); } };
  svg.addEventListener('click', hit);
  svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') hit(e); });
  const reset = () => { from = null; to = null; num = 1; moving = false; };
  const color = (u) => COL[seats.indexOf(u)] ?? '#888';

  function draw(v, live, ends) {
    const L = v.last, arrow = L && v.phase !== 'deploy' ? [REGIONS[L.from], REGIONS[L.to]] : null;
    let out = `<rect width="900" height="950" fill="#2f6f8f"/><g fill="none" stroke="#5f9cb8" stroke-width="3" opacity=".7">${WAVES}</g>`;
    out += SEA.map(([a, b]) => `<path d="M${REGIONS[a].x} ${REGIONS[a].y}L${REGIONS[b].x} ${REGIONS[b].y}" stroke="#e9f3f6" stroke-width="4" stroke-dasharray="3 11" stroke-linecap="round"/>`).join('');
    out += REGIONS.map((r) => `<path d="${r.d}" fill="none" stroke="#e7d6a5" stroke-width="20" stroke-linejoin="round"/>`).join('') + REGIONS.map((r) => `<path d="${r.d}" fill="none" stroke="${ISLES[r.isle].tint}" stroke-width="11" stroke-linejoin="round"/>`).join('');
    out += REGIONS.map((r, i) => { const can = live.has(i), aim = ends.has(i), on = i === from || i === to;
      return `<g class="cq-r${can ? ' can' : ''}${aim ? ' aim' : ''}${on ? ' on' : ''}" data-k="${i}"${can || aim ? ' tabindex="0" role="button"' : ''} aria-label="${r.name}, ${v.n[i]} quân"><path d="${r.d}" fill="${color(v.own[i])}"/></g>`; }).join('');
    out += ISLES.map((x) => { const y = x.at[1] - x.r[1] - 13; return `<text x="${x.at[0]}" y="${Math.max(18, y)}" class="cq-isle">${x.name} +${x.bonus}</text>`; }).join('');
    if (arrow) { const [a, b] = arrow, d = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / d, uy = (b.y - a.y) / d; out += `<path d="M${a.x + ux * 26} ${a.y + uy * 26}L${b.x - ux * 34} ${b.y - uy * 34}" stroke="#111" stroke-width="11" marker-end="url(#cq-head)" opacity=".85" pointer-events="none"/><path d="M${a.x + ux * 26} ${a.y + uy * 26}L${b.x - ux * 36} ${b.y - uy * 36}" stroke="#ffd23f" stroke-width="5" pointer-events="none"/>`; }
    out += REGIONS.map((r, i) => { const k = seats.indexOf(v.own[i]), t = String(v.n[i]); return `<g class="cq-tok" transform="translate(${r.x.toFixed(1)} ${r.y.toFixed(1)})"><path d="M-21-22h42v30q0 12-21 20q-21-8-21-20z" fill="${COL[k]}" stroke="#1a1712" stroke-width="3.5"/><path d="M-21-22h42v7h-42z" fill="#0004"/><text y="2" style="fill:${INK[k]};font-size:${t.length > 2 ? 22 : 29}px">${t}</text><text y="43" class="cq-name">${r.name}</text></g>`; }).join('');
    svg.innerHTML = `<defs><marker id="cq-head" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto"><path d="M0 0L10 5L0 10z" fill="#ffd23f" stroke="#111"/></marker></defs>${out}`;
    box.classList.toggle('big', big);
    const go = scroll; queueMicrotask(() => { [box.scrollLeft, box.scrollTop] = go; });
  }

  const people = (v) => h('div', { class: 'is-people' }, seats.map((u) => h('div', { class: (u === v.cur && !v.done ? 'on ' : '') + (u === uid ? 'me' : '') + (v.count[u] ? '' : ' out'), style: `--hc:${color(u)}` }, h('strong', {}, h('i'), you(u)), h('b', {}, String(v.count[u]), h('small', {}, ' vùng')),
    v.count[u] ? h('small', {}, `${v.troops[u]} quân, lượt sau nhận ${v.gain[u]}`) : h('small', {}, 'Đã bị loại'), h('small', {}, [v.cardsOn && `${v.held[u]} thẻ`, v.mode === 'rounds' && `${v.points[u]} điểm`].filter(Boolean).join(', ')),
    v.goals && h('small', { class: 'cq-goal' }, say(goalText(v.goals[u]))))));
  const say = (t) => t.replace(/\{([^{}]+)\}/g, (_, u) => name(u));
  const counter = (min, max) => { num = Math.min(max, Math.max(min, num)); return h('div', { class: 'cq-num' }, h('button', { type: 'button', 'aria-label': 'Bớt 1 quân', disabled: num <= min, onclick: () => { num--; render(); } }, '−'), h('b', {}, String(num)), h('button', { type: 'button', 'aria-label': 'Thêm 1 quân', disabled: num >= max, onclick: () => { num++; render(); } }, '+'), max > min && h('button', { type: 'button', onclick: () => { num = num === max ? min : max; render(); } }, num === max ? 'Ít nhất' : `Hết ${max}`)); };

  function cards(v) {
    const s = bestSet(v.cards);
    return v.cardsOn && h('div', { class: 'cq-cards' }, v.cards.length ? v.cards.map((c) => h('span', { class: `cq-card c${c}`, title: CARD[c] }, icon(c), h('small', {}, CARD[c]))) : h('span', { class: 'muted' }, 'Chưa có thẻ. Lượt nào chiếm được vùng thì nhận 1 thẻ.'),
      s && (v.phase === 'deploy' && v.cur === uid ? h('button', { class: mustTrade(v.cards) ? 'primary' : '', onclick: () => send({ kind: 'trade' }) }, `Đổi 3 thẻ lấy ${s.get} quân`) : h('small', { class: 'muted' }, `Đầu lượt sau đổi được ${s.get} quân.`)));
  }

  function turn(v) {
    const R = (i) => REGIONS[i].name;
    if (v.phase === 'deploy') {
      if (mustTrade(v.cards)) return [coach('Bạn có từ 5 thẻ, đổi 3 thẻ lấy quân trước đã.', true)];
      const all = from != null;
      return [coach(all ? `Đặt quân vào ${R(from)}. Còn ${v.left} quân.` : `Bạn nhận ${v.left} quân. Chạm một vùng của bạn để đặt.`, true), all && h('div', { class: 'row wrap' }, counter(1, v.left), h('button', { class: 'primary', onclick: () => { send({ kind: 'place', at: from, n: num }); num = 1; } }, `Đặt ${num} quân`))];
    }
    if (v.phase === 'march') {
      const m = v.march;
      return [coach(`Chiếm được ${R(m.to)}! Đưa bao nhiêu quân từ ${R(m.from)} sang?`, true), h('div', { class: 'row wrap' }, counter(m.min, m.max), h('button', { class: 'primary', onclick: () => send({ kind: 'march', n: num }) }, `Đưa ${num} quân`))];
    }
    const done = h('button', { onclick: () => send({ kind: 'end' }) }, 'Hết lượt');
    if (moving) return [coach(from == null ? 'Chọn vùng có quân muốn dời đi.' : to == null ? `Dời từ ${R(from)} sang đâu? Chạm vùng sáng.` : `Dời quân từ ${R(from)} sang ${R(to)}. Dời xong là hết lượt.`, true),
      h('div', { class: 'row wrap' }, to != null && counter(1, v.n[from] - 1), to != null && h('button', { class: 'primary', onclick: () => { send({ kind: 'move', from, to, n: num }); reset(); } }, `Dời ${num} quân`), h('button', { onclick: () => { reset(); render(); } }, 'Thôi, đánh tiếp'), done)];
    const act = (all) => { send({ kind: 'attack', from, to, ...(all ? { all: true } : {}) }); to = null; };
    return [coach(from == null ? 'Chạm vùng của bạn có từ 2 quân để đánh, hoặc dời quân rồi hết lượt.' : to == null ? `Từ ${R(from)}, chạm vùng viền vàng để đánh.` : `${R(from)} (${v.n[from]} quân) đánh ${R(to)} (${v.n[to]} quân của ${name(v.own[to])}).`, true),
      to != null && h('div', { class: 'row wrap' }, h('button', { class: 'primary', onclick: () => act(true) }, 'Đánh tới cùng'), h('button', { onclick: () => act(false) }, 'Đổ một lần')),
      h('div', { class: 'row wrap' }, h('button', { onclick: () => { reset(); moving = true; render(); } }, 'Dời quân'), done)];
  }
  function dice(v) {
    if (!v.dice) return h('span', { class: 'muted' }, v.mode === 'rounds' || v.round > 30 ? `Vòng ${Math.min(v.round, LIMIT(v))}/${LIMIT(v)}` : `Vòng ${v.round}`);
    const L = v.last, D = v.dice;
    return h('div', { class: 'is-dice cq-dice' }, h('span', { class: 'cq-a' }, D.a.map(die)), h('b', {}, 'đấu'), h('span', { class: 'cq-d' }, D.d.map(die)), h('small', {}, `Bên đánh mất ${L.la}, bên thủ mất ${L.ld}${L.won ? '. Chiếm được!' : ''}`));
  }

  return function conquest(v, me) {
    seats = Object.keys(v.count);
    const my = !!me && !v.done && v.cur === uid, k = `${v.cur}:${v.phase}:${v.round}`;
    if (k !== stamp) { const keep = v.phase === 'attack' && stamp.startsWith(`${v.cur}:march`) ? v.last?.to : null; stamp = k; reset(); if (keep != null && v.n[keep] > 1) from = keep; if (v.phase === 'march') num = v.march.max; } // after a win, go on from the new region
    if (v.phase === 'attack' && from != null && !moving && (v.own[from] !== uid || !targets(v, from).length)) { from = null; to = null; }
    const mine = REGIONS.map((_, i) => i).filter((i) => v.own[i] === uid);
    const live = new Set(!my || v.phase === 'march' ? [] : v.phase === 'deploy' ? (mustTrade(v.cards) ? [] : mine) : moving ? mine.filter((i) => v.n[i] > 1 && reach(v, i).length) : mine.filter((i) => targets(v, i).length));
    const ends = new Set(!my || v.phase !== 'attack' || from == null ? [] : moving ? reach(v, from) : targets(v, from));
    tap = (i) => {
      if (ends.has(i)) { to = i; if (moving) num = v.n[from] - 1; } else if (live.has(i)) { from = from === i && v.phase !== 'deploy' ? null : i; to = null; if (v.phase === 'deploy') num = v.left; } else return;
      render();
    };
    draw(v, live, ends);
    return [people(v), me && v.goal && h('p', { class: 'box cq-mine' }, h('strong', {}, 'Nhiệm vụ của bạn: '), say(goalText(v.goal))),
      h('div', { class: 'is-top' }, dice(v), h('button', { type: 'button', onclick: () => { big = !big; render(); } }, big ? 'Thu nhỏ' : 'Phóng to')),
      box, ...(my ? [h('div', { class: 'cq-turn' }, turn(v))] : me && !v.done ? [coach(v.count[uid] ? `Chờ ${name(v.cur)} ${v.phase === 'deploy' ? 'đặt quân' : 'đánh'}.` : 'Bạn đã bị loại, xem tiếp nhé.', false)] : []), me && !v.done && v.cards && cards(v)].filter(Boolean);
  };
}
