// Screen for Khai hoang đảo: the drawn island, everyone's standing, my goods and the steps of a turn.
import { h, coach } from '../../ui.js';
import { HEX, CORNER, EDGE } from './island-map.js';
import { GOODS, COST, STOCK, CARD, has, villageSpots, townSpots, roadSpots, robberSpots, rates, ownersAt, built } from './island.js';

const COL = ['#e5484d', '#3e7bfa', '#f7f5ee', '#f08c2e'];
const LAND = ['Rừng', 'Đồi đất', 'Ruộng lúa', 'Đồng cỏ', 'Núi', 'Bãi hoang'];
const ABOUT = { guard: 'dời bọn cướp và lấy 1 món', roads: 'làm 2 đường miễn phí', plenty: 'lấy 2 món tùy ý', corner: 'thu hết một món của mọi người', point: '1 điểm, tự tính, giữ kín' };
const S = 100, X = (x) => (x * S).toFixed(1), at = (v) => `${X(CORNER[v].x)} ${X(CORNER[v].y)}`;

// goods, 24x24
const GOOD = [
  '<path d="M4 9h13v7H4z" fill="#8a5a2b"/><ellipse cx="17" cy="12.500" rx="3" ry="3.500" fill="#e3b778" stroke="#6b4420"/><ellipse cx="17" cy="12.500" rx="1.200" ry="1.500" fill="none" stroke="#a87437"/><path d="M5 11h8M7 14h7" stroke="#6b4420"/>',
  '<path d="M3 13h8.500v5H3zM12.500 13H21v5h-8.500zM7.500 7H16v5H7.500z" fill="#c2532f" stroke="#7c2f18" stroke-width="1"/><path d="M4 14.200h6M13.500 14.200h6M8.500 8.200h6" stroke="#e58a63"/>',
  '<path d="M12 21V8" stroke="#a8801f" stroke-width="1.600"/><g fill="#eec23a" stroke="#a8801f" stroke-width=".7"><ellipse cx="12" cy="5" rx="1.900" ry="3"/><ellipse cx="8.800" cy="8.500" rx="1.700" ry="2.800" transform="rotate(-35 8.800 8.500)"/><ellipse cx="15.200" cy="8.500" rx="1.700" ry="2.800" transform="rotate(35 15.200 8.500)"/><ellipse cx="8.800" cy="13" rx="1.700" ry="2.800" transform="rotate(-35 8.800 13)"/><ellipse cx="15.200" cy="13" rx="1.700" ry="2.800" transform="rotate(35 15.200 13)"/></g>',
  '<path d="M8 16v4M15 16v4" stroke="#3a332c" stroke-width="1.800"/><path d="M6 15a3.500 3.500 0 0 1 0-6 4 4 0 0 1 6-2 4 4 0 0 1 6 3 3.300 3.300 0 0 1-1 6.500H7z" fill="#fbf8f0" stroke="#a79f90"/><ellipse cx="18.800" cy="10" rx="2.500" ry="3" fill="#3a332c"/><circle cx="19.500" cy="9.300" r=".6" fill="#fff"/>',
  '<path d="M3 18l3-8 5-4 6 2 4 6-2 5H5z" fill="#9aa0a8" stroke="#5a6068"/><path d="M6 10l5 3 6-5M11 13l1 6M17 8l4 6" stroke="#6f767e" fill="none"/><path d="M6 10l5-4 2 .7-5 5z" fill="#c4c9cf"/>',
];
const goodIcon = (i, cls = '') => { const s = h('span', { class: `is-good ${cls}`, role: 'img', 'aria-label': GOODS[i] }); s.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke-linejoin="round">${GOOD[i]}</svg>`; return s; };

// ---------- the land ----------
const pine = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-2 14h4v8h-4z" fill="#5d3f22"/><path d="M0-20l12 18H-12z" fill="#2f6b3a"/><path d="M0-9l15 24h-30z" fill="#3b7f46"/><path d="M0-20l-12 18h8z" fill="#4f9a59"/></g>`;
const SCENE = [
  ['#5f9a4c', [[-48, -28, 0.9], [-14, -52, 0.85], [24, -48, 0.95], [54, -22, 0.9], [-56, 22, 0.95], [56, 26, 1], [-26, 52, 0.9], [22, 56, 0.9]].map((p) => pine(...p)).join('')],
  ['#d08a55', '<path d="M-74 14c14-26 34-30 50-6 10-30 40-34 54-4 12-14 30-12 44 8v30l-74 42-74-42z" fill="#b9683a"/><path d="M-66 30c18-10 30-8 44 2M10 26c16-10 34-8 50 2" stroke="#93491f" stroke-width="4" fill="none"/><g fill="#c2532f" stroke="#7c2f18" stroke-width="2"><path d="M-46-44h20v10h-20zM-24-44h20v10h-20zM-35-55h20v10h-20z"/><path d="M22-40h20v10H22zM33-51h20v10H33z"/></g>'],
  ['#e2bd4b', '<g stroke="#b98d22" stroke-width="3" fill="none"><path d="M-80-28c40-14 120-14 160 0M-84-4c44-14 124-14 168 0M-84 22c44-14 124-14 168 0M-66 46c36-12 96-12 132 0"/></g><g fill="#f4d975" stroke="#b98d22" stroke-width="1.500"><ellipse cx="-44" cy="-46" rx="4" ry="9"/><ellipse cx="-30" cy="-52" rx="4" ry="9"/><ellipse cx="32" cy="-52" rx="4" ry="9"/><ellipse cx="46" cy="-46" rx="4" ry="9"/><ellipse cx="-56" cy="36" rx="4" ry="9"/><ellipse cx="56" cy="36" rx="4" ry="9"/><ellipse cx="-14" cy="60" rx="4" ry="9"/><ellipse cx="14" cy="60" rx="4" ry="9"/></g>'],
  ['#9ccb63', '<path d="M-84 8c30-22 58-22 84-4s56 18 84-4v42l-84 48-84-48z" fill="#8abd52"/><path d="M-62-8v-8m6 8v-10m6 10v-7M50 44v-8m6 8v-10M-8 66v-8m6 8v-10" stroke="#5f9336" stroke-width="3"/>' + [[-56, -56, 1.7], [18, -58, 1.7], [-66, 22, 1.7], [24, 30, 1.7]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})">${GOOD[3]}</g>`).join('')],
  ['#a5a99f', '<path d="M-80 46l34-78 22 40 26-66 30 60 18-30 32 74-82 50z" fill="#7b828a"/><path d="M-46-32l12 22-10 6-10-8zM2-58l14 28-12 8-14-6zM50-28l10 22-10 2-8-10z" fill="#f2f5f7"/><path d="M-24 8l-8 34M32 2l6 36" stroke="#5d646c" stroke-width="4"/>'],
  ['#ead6a0', '<path d="M-78 6c26-18 52-14 78 0s52 14 78-6M-70 36c24-14 48-10 70 0s46 10 70-4" stroke="#c9ad68" stroke-width="5" fill="none"/><path d="M-40-20v-26M-40-36h-10v-10M-40-30h10v-10" stroke="#6f9a4a" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M26 48l10-14 12 6 6 10z" fill="#b39c68"/>'],
];
const HEXAGON = HEX[0].c.map((v) => `${X(CORNER[v].x - HEX[0].x)},${X(CORNER[v].y - HEX[0].y)}`).join(' ');
const token = (n) => (n ? `<circle r="25" fill="#fbf3dc" stroke="#6b5430" stroke-width="2.500"/><text y="6" text-anchor="middle" font-size="26" font-weight="800" fill="${n === 6 || n === 8 ? '#c0271d' : '#2b2418'}">${n}</text>${Array.from({ length: 6 - Math.abs(7 - n) }, (_, i, a) => `<circle cx="${(i - (5 - Math.abs(7 - n)) / 2) * 6}" cy="14.500" r="2" fill="${n === 6 || n === 8 ? '#c0271d' : '#2b2418'}"/>`).join('')}` : '');
const robber = '<g transform="translate(0 -4)"><path d="M-17 34c0-20 7-28 17-28s17 8 17 28z" fill="#26222b" stroke="#fff" stroke-width="3"/><circle cy="-3" r="11" fill="#e8b98a" stroke="#fff" stroke-width="3"/><path d="M-11-3h22v5h-22z" fill="#26222b"/><circle cx="-4" cy="-.500" r="1.600" fill="#fff"/><circle cx="4" cy="-.500" r="1.600" fill="#fff"/><path d="M-20-8L0-24 20-8z" fill="#c9a05a" stroke="#6b4a20" stroke-width="2"/></g>';
const house = (c) => `<path d="M-15-2L0-17 15-2v17h-30z" fill="${c}" stroke="#1d1a14" stroke-width="3" stroke-linejoin="round"/><path d="M-4 15V5h8v10" fill="#1d1a14"/>`;
const city = (c) => `<path d="M-23 17V-4L-12-15-1-4h8v-18h16v39z" fill="${c}" stroke="#1d1a14" stroke-width="3" stroke-linejoin="round"/><path d="M4-22l11-10 11 10z" fill="${c}" stroke="#1d1a14" stroke-width="3" stroke-linejoin="round"/><path d="M-16 17V6h8v11M12-14h6v7h-6zM12 1h6v7h-6z" fill="#1d1a14"/>`;
function port([e, k]) {
  const { a, b, h: [hx] } = EDGE[e], mx = (CORNER[a].x + CORNER[b].x) / 2, my = (CORNER[a].y + CORNER[b].y) / 2, ox = mx + (mx - HEX[hx].x) * 0.62, oy = my + (my - HEX[hx].y) * 0.62;
  return `<path d="M${at(a)}L${X(ox)} ${X(oy)}L${at(b)}" stroke="#a9834c" stroke-width="7" stroke-dasharray="9 4" fill="none"/><g transform="translate(${X(ox)} ${X(oy)})"><circle r="27" fill="#f3e6c4" stroke="#7a5b30" stroke-width="3"/>${k === 5 ? '<path d="M-13 0h26l-6 9H-7zM0-1v-17l12 14H0" fill="#b5653a" stroke="#5c3419" stroke-width="1.500"/>' : `<g transform="translate(-13 -21) scale(1.080)">${GOOD[k]}</g>`}<text y="21" text-anchor="middle" font-size="14" font-weight="800" fill="#2b2418">${k === 5 ? 3 : 2}:1</text></g>`;
}
export const die = (n) => { const s = h('span', { class: 'is-die', role: 'img', 'aria-label': `${n} chấm` }), p = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[n] ?? []; s.innerHTML = `<svg viewBox="0 0 30 30"><rect x="1" y="1" width="28" height="28" rx="5" fill="#fffdf6" stroke="#8c8474"/>${p.map((i) => `<circle cx="${7 + (i % 3) * 8}" cy="${7 + Math.floor(i / 3) * 8}" r="${n === 1 ? 4 : 2.8}" fill="${n === 1 ? '#c0271d' : '#26222b'}"/>`).join('')}</svg>`; return s; };

export function islandScreen({ you, name, send, render, uid }) {
  let mode = null, sel = null, give = [0, 0, 0, 0, 0], want = [0, 0, 0, 0, 0], from = null, stamp = '', big = false, scroll = [0, 0];
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '-560 -520 1120 1040');
  const box = h('div', { class: 'is-map' }); box.append(svg);
  box.addEventListener('scroll', () => { if (box.isConnected) scroll = [box.scrollLeft, box.scrollTop]; });
  let want2 = null; // confirm action for the chosen place
  const choose = (el) => { if (!el) return; const k = Number(el.dataset.k); if (sel === k) want2?.(); else { sel = k; from = null; render(); } };
  svg.addEventListener('click', (e) => choose(e.target.closest('[data-k]')));
  svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { const t = e.target.closest('[data-k]'); if (t) { e.preventDefault(); choose(t); } } });
  const reset = () => { mode = null; sel = null; from = null; give = [0, 0, 0, 0, 0]; want = [0, 0, 0, 0, 0]; };
  const set = (m) => { const again = mode === m; reset(); if (!again) mode = m; render(); };

  // what can be tapped on the map right now
  function places(v, mine) {
    if (!mine) return null;
    if (v.phase === 'village') return { t: 'v', kind: 'village', list: villageSpots(v, uid, true), word: 'Đặt làng ở đây' };
    if (v.phase === 'road') return { t: 'e', kind: 'road', list: roadSpots(v, uid, v.spot), word: 'Làm đường ở đây' };
    if (v.phase === 'robber') return { t: 'h', kind: 'robber', list: robberSpots(v), word: 'Dời cướp tới đây' };
    if (v.phase !== 'main') return null;
    if (v.free || mode === 'road') return { t: 'e', kind: 'road', list: roadSpots(v, uid), word: 'Làm đường ở đây' };
    if (mode === 'village') return { t: 'v', kind: 'village', list: villageSpots(v, uid), word: 'Xây làng ở đây' };
    if (mode === 'town') return { t: 'v', kind: 'town', list: townSpots(v, uid), word: 'Nâng lên phố' };
    return null;
  }
  function draw(v, seats, p) {
    const color = (u) => COL[seats.indexOf(u)] ?? '#888';
    let out = '<rect x="-560" y="-520" width="1120" height="1040" fill="#2f7396"/><path d="M-520-440q20-14 40 0t40 0M420-470q20-14 40 0t40 0M-530 430q20-14 40 0t40 0M430 450q20-14 40 0t40 0M-30-500q20-14 40 0t40 0" stroke="#5c9cbc" stroke-width="5" fill="none"/>';
    out += HEX.map((x) => `<polygon transform="translate(${X(x.x)} ${X(x.y)}) scale(1.130)" points="${HEXAGON}" fill="#ecd9a4"/>`).join('') + v.ports.map(port).join('');
    out += HEX.map((x, i) => { const [t, n] = v.hexes[i], [bg, art] = SCENE[t] ?? SCENE[5]; return `<g transform="translate(${X(x.x)} ${X(x.y)})"><title>${LAND[t] ?? ''}${n ? `, số ${Number(n)}` : ''}</title><polygon points="${HEXAGON}" fill="${bg}"/><g clip-path="url(#is-clip)">${art}</g><polygon points="${HEXAGON}" fill="none" stroke="#f2e2b4" stroke-width="7"/>${token(Number(n))}${v.robber === i ? robber : ''}</g>`; }).join('');
    for (const [e, u] of Object.entries(v.roads)) if (EDGE[e]) { const d = `M${at(EDGE[e].a)}L${at(EDGE[e].b)}`; out += `<path d="${d}" stroke="#1d1a14" stroke-width="19" stroke-linecap="round"/><path d="${d}" stroke="${color(u)}" stroke-width="12" stroke-linecap="round"/>`; }
    for (const [c, [u, lv]] of Object.entries(v.towns)) if (CORNER[c]) out += `<g transform="translate(${at(c)}) scale(1.250)">${lv === 2 ? city(color(u)) : house(color(u))}</g>`;
    for (const k of p?.list ?? []) {
      const on = sel === k, attr = `data-k="${k}" class="is-spot${on ? ' on' : ''}" tabindex="0" role="button" aria-label="${p.word}"`;
      if (p.t === 'v') out += `<g ${attr} transform="translate(${at(k)})"><circle r="30"/>${on ? `<g transform="scale(1.250)">${p.kind === 'town' ? city(color(uid)) : house(color(uid))}</g>` : ''}</g>`;
      if (p.t === 'e') out += `<g ${attr}><path d="M${at(EDGE[k].a)}L${at(EDGE[k].b)}" stroke="transparent" stroke-width="54"/><path class="ln" d="M${at(EDGE[k].a)}L${at(EDGE[k].b)}"/></g>`;
      if (p.t === 'h') out += `<g ${attr} transform="translate(${X(HEX[k].x)} ${X(HEX[k].y)})"><polygon points="${HEXAGON}"/>${on ? robber : ''}</g>`;
    }
    svg.innerHTML = `<defs><clipPath id="is-clip"><polygon points="${HEXAGON}"/></clipPath></defs>${out}`;
    box.classList.toggle('big', big);
    const go = scroll; queueMicrotask(() => { [box.scrollLeft, box.scrollTop] = go; });
  }

  // a row of goods with minus and plus; max(i) limits each one
  const picker = (label, arr, max, change) => h('div', { class: 'is-pick' }, h('strong', {}, label), h('div', { class: 'is-steps' }, arr.map((n, i) => h('div', {}, goodIcon(i), h('span', {}, GOODS[i]),
    h('div', { class: 'is-pm' }, h('button', { type: 'button', 'aria-label': `Bớt ${GOODS[i]}`, disabled: !n, onclick: () => { arr[i]--; change?.(i); render(); } }, '−'), h('b', {}, String(n)), h('button', { type: 'button', 'aria-label': `Thêm ${GOODS[i]}`, disabled: n >= max(i), onclick: () => { arr[i]++; change?.(i); render(); } }, '+'))))));
  const pile = (a) => h('span', { class: 'is-pile' }, a.flatMap((n, i) => (n ? [h('b', {}, String(n)), goodIcon(i)] : [])));
  const total = (a) => a.reduce((x, y) => x + y, 0);
  const one = (list, cur, pick, note) => h('div', { class: 'is-one' }, list.map((i) => h('button', { type: 'button', class: cur === i ? 'on' : '', 'aria-pressed': String(cur === i), onclick: () => { pick(i); render(); } }, goodIcon(i), note ? note(i) : GOODS[i])));

  function people(v, seats) {
    return h('div', { class: 'is-people' }, seats.map((u) => h('div', { class: (u === v.cur && !v.done ? 'on ' : '') + (u === uid ? 'me' : ''), style: `--hc:${COL[seats.indexOf(u)]}` }, h('strong', {}, h('i'), you(u)), h('b', {}, `${v.scores[u]}`, h('small', {}, `/${v.target} điểm`)),
      h('small', {}, `${v.goods[u]} món, ${v.held[u]} lá`), h('small', {}, `Dân quân ${v.used[u]}${v.army === u ? ' (đông nhất)' : ''}`), h('small', {}, `Đường ${v.lengths[u]}${v.long === u ? ' (dài nhất)' : ''}`))));
  }
  function handBar(v) {
    const r = rates(v, uid);
    return h('div', { class: 'is-hand' }, v.hand.map((n, i) => h('div', { class: n ? '' : 'none' }, goodIcon(i, 'l'), h('b', {}, String(n)), h('small', {}, GOODS[i]), h('small', { class: 'muted', title: 'Giá đổi với kho' }, `${r[i]}:1`))));
  }

  function turn(v, p) { // the panel under the map for whoever has to act
    const mineNow = v.cur === uid, out = [];
    if (v.phase === 'drop') {
      const need = v.need[uid];
      if (!need) return [coach('Có người trên 7 món, chờ họ bỏ bớt.', false)];
      return [coach(`Bạn có trên 7 món, phải bỏ ${need} món.`, true), picker(`Bỏ ${total(give)}/${need}`, give, (i) => (total(give) < need ? v.hand[i] : give[i])), h('button', { class: 'primary', disabled: total(give) !== need, onclick: () => { send({ kind: 'drop', goods: [...give] }); reset(); } }, 'Bỏ hàng')];
    }
    if (v.offer) {
      const { give: g, want: w, yes, no } = v.offer;
      const sheet = h('div', { class: 'is-offer' }, h('span', {}, `${you(v.cur)} đưa `, pile(g)), h('span', {}, 'muốn lấy ', pile(w)));
      if (!mineNow) {
        if (yes.includes(uid) || no.includes(uid)) return [coach(yes.includes(uid) ? `Bạn đã đồng ý, chờ ${name(v.cur)} chọn.` : 'Bạn đã từ chối.', false), sheet];
        const ok = has(v.hand, w);
        return [coach(ok ? `${name(v.cur)} rủ bạn đổi hàng.` : `${name(v.cur)} rao đổi hàng, nhưng bạn không đủ món.`, true), sheet, h('div', { class: 'row' }, h('button', { class: 'primary', disabled: !ok, onclick: () => send({ kind: 'yes' }) }, 'Đồng ý'), h('button', { onclick: () => send({ kind: 'no' }) }, 'Không đổi'))];
      }
      return [coach(yes.length ? 'Chọn một người để đổi.' : 'Đang chờ mọi người trả lời.', true), sheet, h('div', { class: 'row wrap' }, yes.map((u) => h('button', { class: 'primary', onclick: () => send({ kind: 'deal', with: u }) }, `Đổi với ${name(u)}`)), h('button', { onclick: () => send({ kind: 'cancel' }) }, 'Thôi, không đổi')), no.length > 0 && h('p', { class: 'muted' }, `Từ chối: ${no.map(name).join(', ')}`)];
    }
    if (!mineNow) return [coach(`Chờ ${name(v.cur)}${v.phase === 'robber' ? ' dời bọn cướp' : v.phase === 'village' || v.phase === 'road' ? ' chọn chỗ' : ''}.`, false)];
    const confirm = p && sel != null && p.list.includes(sel) ? sel : null;
    want2 = null;
    if (p) {
      let act = null, blocked = false, who = [];
      if (confirm != null) {
        if (p.t === 'h') { who = ownersAt(v, sel).filter((u) => u !== uid && v.goods[u]); if (who.length === 1) [from] = who; blocked = who.length > 1 && !who.includes(from); }
        act = p.t === 'v' ? { kind: p.kind, v: sel } : p.t === 'e' ? { kind: 'road', e: sel } : { kind: 'robber', h: sel, from: who.length ? from : null };
        want2 = blocked ? null : () => { send(act); reset(); };
      }
      const say = { village: v.phase === 'village' ? 'Đặt làng đầu: chọn góc giáp nhiều số có nhiều chấm.' : 'Chọn góc để xây làng.', road: v.phase === 'road' ? 'Chọn đường nối với làng vừa đặt.' : v.free ? `Còn ${v.free} đường miễn phí. Chọn cạnh.` : 'Chọn cạnh để làm đường.', town: 'Chọn làng để nâng lên phố.', robber: 'Chọn ô để dời bọn cướp tới.' }[p.kind];
      out.push(coach(p.list.length ? say : 'Chưa có chỗ nào hợp lệ.', true));
      if (who.length > 1) out.push(h('div', { class: 'row wrap' }, h('span', {}, 'Lấy 1 món của:'), who.map((u) => h('button', { class: from === u ? 'primary' : '', 'aria-pressed': String(from === u), onclick: () => { from = u; render(); } }, name(u)))));
      out.push(h('div', { class: 'row' }, h('button', { class: 'primary', disabled: !want2, onclick: () => want2?.() }, p.word), mode && h('button', { onclick: () => set(null) }, 'Thôi')));
      if (!(v.phase === 'main' && !v.free)) return out;
    }
    if (v.phase === 'roll') {
      const guard = v.cards.includes('guard') && !v.played;
      return [coach(guard ? 'Đổ xúc xắc, hoặc dùng Dân quân trước.' : 'Tới lượt bạn. Đổ xúc xắc để mọi người nhận hàng.', true), h('div', { class: 'row' }, h('button', { class: 'primary', onclick: () => send({ kind: 'roll' }) }, 'Đổ xúc xắc'), guard && h('button', { onclick: () => send({ kind: 'use', card: 'guard' }) }, 'Dùng Dân quân'))];
    }
    const n = built(v, uid), spots = { road: roadSpots(v, uid).length, village: villageSpots(v, uid).length, town: townSpots(v, uid).length };
    const buy = (k, label) => { const left = k === 'card' ? v.deck : STOCK[k] - n[k], ok = left > 0 && has(v.hand, COST[k]) && (k === 'card' || spots[k] > 0);
      return h('button', { type: 'button', class: 'is-buy' + (mode === k ? ' on' : ''), disabled: !ok, onclick: () => (k === 'card' ? send({ kind: 'card' }) : set(k)) }, h('strong', {}, label), h('span', { class: 'is-cost' }, COST[k].flatMap((c, i) => Array.from({ length: c }, () => goodIcon(i, v.hand[i] >= c ? 's' : 's lack')))), h('small', {}, `còn ${left}`)); };
    if (!p) out.push(coach(mode === 'bank' ? 'Chọn món đưa cho kho và món muốn lấy.' : mode === 'offer' ? 'Chọn món bạn đưa và món bạn muốn.' : mode === 'cards' ? 'Mỗi lượt dùng được một lá.' : 'Xây, đổi hàng, dùng lá, rồi bấm Hết lượt.', true));
    out.push(h('div', { class: 'is-buys' }, buy('road', 'Đường'), buy('village', 'Làng'), buy('town', 'Phố'), buy('card', 'Lá phát triển')));
    out.push(h('div', { class: 'is-tabs' }, h('button', { class: mode === 'bank' ? 'on' : '', onclick: () => set('bank') }, 'Đổi với kho'), h('button', { class: mode === 'offer' ? 'on' : '', disabled: v.offers >= 5 || !total(v.hand), onclick: () => set('offer') }, 'Rao đổi'), h('button', { class: mode === 'cards' ? 'on' : '', disabled: !v.cards.length, onclick: () => set('cards') }, `Lá của bạn (${v.cards.length})`), h('button', { class: 'primary', onclick: () => { send({ kind: 'end' }); reset(); } }, 'Hết lượt')));
    if (mode === 'bank') {
      const r = rates(v, uid), can = [0, 1, 2, 3, 4].filter((i) => v.hand[i] >= r[i]), g = give.indexOf(1), w = want.indexOf(1), only = (a, i) => { a.fill(0); a[i] = 1; };
      out.push(can.length ? h('div', { class: 'box' }, h('strong', {}, 'Đưa cho kho'), one(can, g, (i) => { only(give, i); if (want[i]) want.fill(0); }, (i) => `${r[i]} ${GOODS[i]}`), h('strong', {}, 'Lấy 1'), one([0, 1, 2, 3, 4].filter((i) => i !== g), w, (i) => only(want, i)), h('button', { class: 'primary', disabled: g < 0 || w < 0, onclick: () => { send({ kind: 'bank', give: g, get: w }); reset(); } }, 'Đổi')) : h('p', { class: 'box' }, 'Chưa đủ món để đổi. Kho lấy 4 món giống nhau, có bến cảng thì ít hơn.'));
    }
    if (mode === 'offer') out.push(h('div', { class: 'box' }, picker('Bạn đưa', give, (i) => v.hand[i], (i) => { if (give[i]) want[i] = 0; }), picker('Bạn muốn lấy', want, () => 9, (i) => { if (want[i]) give[i] = 0; }), h('button', { class: 'primary', disabled: !total(give) || !total(want), onclick: () => { send({ kind: 'offer', give: [...give], want: [...want] }); reset(); } }, 'Rao với mọi người')));
    if (mode === 'cards') out.push(h('div', { class: 'box is-cards' }, [...new Set(v.cards)].map((c) => {
      const all = v.cards.filter((x) => x === c).length, ready = c !== 'point' && !v.played && all > (v.newly[c] ?? 0);
      return h('div', {}, h('div', {}, h('strong', {}, `${CARD[c]}${all > 1 ? ` x${all}` : ''}`), h('small', { class: 'muted' }, ABOUT[c])),
        ready && c === 'plenty' && one([0, 1, 2, 3, 4], null, (i) => { if (total(want) < 2) want[i]++; else { want.fill(0); want[i] = 1; } }, (i) => `${GOODS[i]}${want[i] ? ` x${want[i]}` : ''}`),
        ready && c === 'corner' && one([0, 1, 2, 3, 4], give.indexOf(1), (i) => { give.fill(0); give[i] = 1; }),
        c !== 'point' && h('button', { disabled: !ready || (c === 'plenty' && total(want) !== 2) || (c === 'corner' && total(give) !== 1), onclick: () => { send({ kind: 'use', card: c, ...(c === 'plenty' ? { goods: [...want] } : c === 'corner' ? { good: give.indexOf(1) } : {}) }); reset(); } }, ready ? 'Dùng' : v.played ? 'Đã dùng một lá' : 'Lượt sau mới dùng được'));
    })));
    return out;
  }

  return function island(v, me) {
    const seats = Object.keys(v.goods), mine = !!me && !v.done, k = `${v.cur}:${v.phase}:${!!v.offer}:${v.free}`;
    if (k !== stamp) { stamp = k; reset(); }
    const p = places(v, mine && v.cur === uid && !v.offer);
    if (sel != null && !p?.list.includes(sel)) sel = null;
    draw(v, seats, p);
    return [people(v, seats),
      h('div', { class: 'is-top' }, h('div', { class: 'is-dice' }, v.dice ? [die(v.dice[0]), die(v.dice[1]), h('b', {}, `= ${v.dice[0] + v.dice[1]}`)] : h('span', { class: 'muted' }, v.done ? 'Đảo lúc hết ván' : v.phase === 'roll' ? 'Chưa đổ xúc xắc' : 'Mở đầu')), h('button', { type: 'button', onclick: () => { big = !big; render(); } }, big ? 'Thu nhỏ' : 'Phóng to')),
      box, mine && v.hand && handBar(v), ...(mine ? turn(v, p) : [])].filter(Boolean);
  };
}
