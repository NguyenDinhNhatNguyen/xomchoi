// Bắn tàu screen, plugged into fun/ui.js RENDER. The sea is one SVG with A-J and 1-10 on its edges; ships are drawn from above.
import { h, toast, callout } from '../../ui.js';
import { N, FLEET, berth, nearest } from './ships.js';

const S = 20, M = 16; // cell size, margin for the coordinates
const at = (i) => `${'ABCDEFGHIJ'[i % N]}${Math.floor(i / N) + 1}`;
const NAMES = ['Tàu sân bay', 'Thiết giáp hạm', 'Tuần dương hạm', 'Tàu ngầm', 'Tàu tuần tra'];
const gun = (x, back) => `<circle cx="${x}" cy="10" r="3.4" fill="#5d6876" stroke="#2a323d" stroke-width=".7"/><path d="M${x} 8.800h${back ? -9 : 9}M${x} 11.200h${back ? -9 : 9}" stroke="#2a323d" stroke-width="1.2"/>`;
const hull = (w, fill) => `<path d="M3 5Q2 10 3 15L8 17H${w - 16}Q${w - 5} 16 ${w - 1.5} 10 ${w - 5} 4 ${w - 16} 3H8z" fill="${fill}" stroke="#2a323d" stroke-width="1"/>`;
// bow to the right; each is FLEET[k] cells long
const SHIP = [
  `<path d="M2 4h78l17 4v5l-17 4H2z" fill="#76828f" stroke="#2a323d"/><path d="M5 10h84" stroke="#f3f0e2" stroke-width="1" stroke-dasharray="6 4"/><path d="M20 16L78 5" stroke="#f0b429" stroke-width=".8"/><path d="M46 13h16v4H46z" fill="#4b5663" stroke="#2a323d" stroke-width=".7"/><path d="M10 6l6 1.5-6 1.5 1.5-1.500zM24 6l6 1.5-6 1.5 1.5-1.500zM10 12l6 1.5-6 1.5 1.5-1.500z" fill="#dfe5ea" stroke="#2a323d" stroke-width=".4"/>`,
  hull(80, '#8b97a5') + gun(15, true) + '<path d="M26 6h18v8H26z" fill="#6b7785" stroke="#2a323d" stroke-width=".7"/><circle cx="31" cy="10" r="2.2" fill="#2a323d"/><circle cx="39" cy="10" r="2.2" fill="#2a323d"/>' + gun(50) + gun(61),
  hull(60, '#98a58f') + '<circle cx="11" cy="10" r="4.5" fill="none" stroke="#f3f0e2" stroke-width=".9"/><path d="M9 8v4M13 8v4M9 10h4" stroke="#f3f0e2" stroke-width=".8"/><path d="M19 6h15v8H19z" fill="#6d7a66" stroke="#2a323d" stroke-width=".7"/><circle cx="26" cy="10" r="2" fill="#2a323d"/>' + gun(41),
  '<path d="M2 5l6 3v4l-6 3z" fill="#2d3a47" stroke="#111820"/><path d="M5 10Q9 4 20 4h26q12 1 12 6t-12 6H20Q9 16 5 10z" fill="#3c4c5c" stroke="#111820"/><path d="M26 7h14q3 3 0 6H26z" fill="#5a6d80" stroke="#111820" stroke-width=".7"/><circle cx="35" cy="10" r="1.3" fill="#f0b429"/><path d="M12 10h9M44 10h9" stroke="#5a6d80" stroke-width="1"/>',
  hull(40, '#c9a35c') + '<path d="M10 6.500h11v7H10z" fill="#8a6a30" stroke="#2a323d" stroke-width=".7"/><path d="M12 8h4v4h-4z" fill="#bfe0f2"/>' + '<circle cx="26" cy="10" r="2" fill="#2a323d"/><path d="M26 10h7" stroke="#2a323d" stroke-width="1.2"/>',
];
const xy = (i) => [M + (i % N) * S, M + Math.floor(i / N) * S];
const across = (cells) => cells.length < 2 || cells[1] === cells[0] + 1;
function shipG(k, cells, cls, extra = '') {
  const [x, y] = xy(Math.min(...cells)), flat = across(cells);
  return `<g class="sh ${cls}" transform="translate(${x} ${y})" ${extra}><g ${flat ? '' : 'transform="translate(20 0) rotate(90)"'}>${SHIP[k]}</g></g>`;
}
const FIRE = '<path d="M10 2q1 4 4 6 3 3 1 7-2 3-5 3t-5-3q-2-3 0-6 1 2 2 2-1-5 3-9z" fill="#ff7a2f" stroke="#7a1d0c" stroke-width=".8"/><path d="M10 9q3 3 2 6-1 2-2 2t-2-2q-1-3 2-6z" fill="#ffd95a"/>';
const SPLASH = '<circle cx="10" cy="10" r="6" fill="none" stroke="#cfe8fb" stroke-width="1.2" opacity=".75"/><circle cx="10" cy="10" r="2.4" fill="#e6f4ff"/>';

function sea(b, { fleet, onFire, edit, state, label }) {
  const hit = new Map(b.shots), size = M + N * S + 2;
  let s = `<rect x="${M}" y="${M}" width="${N * S}" height="${N * S}" fill="url(#seaFill)"/><defs><linearGradient id="seaFill" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1f6596"/><stop offset="1" stop-color="#123f66"/></linearGradient></defs>`;
  for (let k = 0; k < N; k++) {
    s += `<text x="${M + k * S + S / 2}" y="11">${'ABCDEFGHIJ'[k]}</text><text x="${M / 2 - 0.5}" y="${M + k * S + S / 2 + 3}">${k + 1}</text>`;
    for (let c = k % 2; c < N; c += 2) s += `<path d="M${M + c * S + 4} ${M + k * S + 13}q3-3 6 0t6 0" fill="none" stroke="#5b9cc9" stroke-width=".7" opacity=".5"/>`;
  }
  for (let k = 0; k <= N; k++) s += `<path d="M${M + k * S} ${M}v${N * S}M${M} ${M + k * S}h${N * S}" stroke="#0c2f4d" stroke-width=".7"/>`;
  if (fleet) fleet.forEach((cells, k) => { s += shipG(k, cells, edit ? 'edit' : '', edit ? `data-k="${k}" tabindex="0" role="button" aria-label="${NAMES[k]}, ${cells.length} ô, ở ${at(Math.min(...cells))}. Phím mũi tên để dời, phím cách để xoay"` : ''); });
  else for (const cells of b.sunk) s += shipG(FLEET.indexOf(cells.length), cells, 'wreck');
  if (fleet) for (const cells of b.sunk) { const [x, y] = xy(Math.min(...cells)), f = across(cells); s += `<rect x="${x}" y="${y}" width="${f ? cells.length * S : S}" height="${f ? S : cells.length * S}" fill="#180a0a" opacity=".5"/>`; }
  for (const [i, ok] of b.shots) { const [x, y] = xy(i); s += `<g transform="translate(${x} ${y})">${ok ? FIRE : SPLASH}</g>`; }
  const last = b.shots.at(-1);
  if (last) { const [x, y] = xy(last[0]); s += `<rect x="${x + 0.5}" y="${y + 0.5}" width="${S - 1}" height="${S - 1}" fill="none" stroke="#f0b429" stroke-width="1.5"/>`; }
  if (onFire) for (let i = 0; i < N * N; i++) if (!hit.has(i)) { const [x, y] = xy(i); s += `<rect class="aim" data-i="${i}" tabindex="0" role="button" aria-label="Bắn ${at(i)}" x="${x}" y="${y}" width="${S}" height="${S}"/>`; }
  const box = h('div', { class: 'seabox' });
  box.innerHTML = `<svg viewBox="0 0 ${size} ${size}" role="group" aria-label="${label}">${s}</svg>`; // label is a fixed phrase, never a nickname
  if (onFire) {
    const fire = (e) => { const i = e.target.dataset?.i; if (i != null) onFire(Number(i)); };
    box.addEventListener('click', fire);
    box.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fire(e); } });
  }
  if (edit) arrange(box, fleet, edit, state);
  return box;
}

// Drag a ship to move it, tap it (or press the button) to turn it. Made for fingers: a touch near a ship takes that ship,
// a small slip is still a tap, and a ship let go over a blocked spot settles in the nearest free one.
function arrange(box, fleet, send, state) {
  const svg = box.firstChild, els = [...box.querySelectorAll('.sh.edit')], headOf = (k) => Math.min(...fleet[k]);
  const put = (k, i, flat) => { if (i < 0) return false; if (i !== headOf(k) || flat !== across(fleet[k])) send({ kind: 'move', ship: k, i, across: flat }); return true; };
  const turn = (k) => { const flat = !across(fleet[k]), i = headOf(k); if (!put(k, nearest(fleet, k, i % N, Math.floor(i / N), flat, fleet[k].length), flat)) toast('Không đủ chỗ để xoay ở đây'); };
  const button = h('button', { onclick: () => turn(state.k) });
  const choose = (k) => {
    state.k = k;
    els.forEach((el, j) => el.classList.toggle('on', j === k));
    button.disabled = k == null; button.textContent = k == null ? 'Chạm một tàu để chọn' : `Xoay ${NAMES[k].toLowerCase()}`;
  };
  const where = (e) => { const r = svg.getBoundingClientRect(), z = (M + N * S + 2) / r.width; return [(e.clientX - r.left) * z, (e.clientY - r.top) * z]; };
  const under = ([x, y], reach) => { // the ship closest to a point
    let best = null, min = reach;
    fleet.forEach((cells, k) => {
      const [a, b] = xy(headOf(k)), f = across(cells), w = f ? cells.length * S : S, l = f ? S : cells.length * S;
      const d = Math.hypot(Math.max(a - x, 0, x - a - w), Math.max(b - y, 0, y - b - l));
      if (d < min) { min = d; best = k; }
    });
    return best;
  };
  svg.addEventListener('contextmenu', (e) => e.preventDefault()); // a long press must not open the phone's menu
  svg.addEventListener('pointerdown', (e) => {
    if (e.button || !e.isPrimary) return;
    const from = where(e), k = under(from, e.pointerType === 'mouse' ? 1 : S * 0.8);
    if (k == null) return;
    choose(k);
    const el = els[k], flat = across(fleet[k]), len = fleet[k].length, [x0, y0] = xy(headOf(k)), mark = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    let d = [0, 0], spot = -1;
    const tap = () => Math.max(Math.abs(d[0]), Math.abs(d[1])) < S / 2; // less than half a cell cannot be a move
    const clamp = (v, top) => Math.max(0, Math.min(top, v));
    const move = (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      const p = where(ev); d = [p[0] - from[0], p[1] - from[1]];
      el.classList.toggle('drag', !tap());
      el.setAttribute('transform', `translate(${x0 + d[0]} ${y0 + d[1]})`);
      spot = nearest(fleet, k, clamp((x0 + d[0] - M) / S, flat ? N - len : N - 1), clamp((y0 + d[1] - M) / S, flat ? N - 1 : N - len), flat, 2.5);
      if (tap() || spot < 0) return mark.remove();
      const [x, y] = xy(spot);
      for (const [a, v] of Object.entries({ class: 'landing', x, y, width: flat ? len * S : S, height: flat ? S : len * S })) mark.setAttribute(a, v);
      if (!mark.parentNode) svg.insertBefore(mark, els[0]);
    };
    const stop = (ev) => { // listeners sit on the document, so a redraw of the page cannot cut a drag short
      if (ev.pointerId !== e.pointerId) return;
      for (const [n, f] of [['pointermove', move], ['pointerup', stop], ['pointercancel', stop]]) document.removeEventListener(n, f);
      mark.remove(); el.classList.remove('drag');
      const back = () => el.setAttribute('transform', `translate(${x0} ${y0})`);
      if (ev.type === 'pointercancel') return back();
      if (tap()) { back(); return turn(k); }
      if (!put(k, spot, flat)) { back(); return toast('Chỗ này không còn chỗ trống cho tàu'); }
      const [x, y] = xy(spot); el.setAttribute('transform', `translate(${x} ${y})`);
    };
    for (const [n, f] of [['pointermove', move], ['pointerup', stop], ['pointercancel', stop]]) document.addEventListener(n, f);
  });
  els.forEach((el, k) => el.addEventListener('keydown', (e) => {
    const go = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -N, ArrowDown: N }[e.key], head = headOf(k), flat = across(fleet[k]);
    if (go) { e.preventDefault(); if ((Math.abs(go) === N || Math.floor((head + go) / N) === Math.floor(head / N)) && berth(fleet, k, head + go, flat)) put(k, head + go, flat); } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); turn(k); }
  }));
  choose(state.k);
  box.classList.add('edit');
  box.append(h('div', { class: 'row center' }, button));
}
// the enemy fleet as a checklist
const toSink = (b) => { const left = b.sunk.map((s) => s.length); return h('div', { class: 'fleetlist' }, FLEET.map((len, k) => { const i = left.indexOf(len), gone = i >= 0; if (gone) left.splice(i, 1); const s = h('span', { class: gone ? 'gone' : '', role: 'img', 'aria-label': `${NAMES[k]} ${len} ô${gone ? ', đã chìm' : ''}` }); s.innerHTML = `<svg viewBox="0 0 ${len * S} ${S}" style="width:${len * 14}px">${SHIP[k]}</svg>`; return s; })); };

export function shipsScreen({ you, name, send, uid, seats }) {
  let sunk = null, yard = null, key = '';
  const state = { k: null }; // the ship touched last while placing
  return function ships(v, me) {
    const all = seats(), foe = all.find((u) => u !== uid), n = Object.fromEntries(all.map((u) => [u, v.boards[u].sunk.length]));
    if (sunk && me) for (const u of all) if (n[u] > (sunk[u] ?? 0) && v.phase === 'fire') callout('', u === uid ? 'Tàu bạn chìm!' : 'Bắn chìm một tàu!', u === uid ? 'bad' : 'good');
    sunk = n;
    if (!me) return all.map((u) => h('div', { class: 'box' }, h('p', { class: 'muted' }, `Biển của ${name(u)}`), sea(v.boards[u], { fleet: v.reveal?.[u], label: 'Biển' })));
    if (v.phase === 'place') {
      const ready = v.ready.includes(uid), now = `${ready}:${JSON.stringify(v.fleet)}`;
      if (now !== key || !yard) { key = now; yard = sea(v.boards[uid], { fleet: v.fleet, edit: ready ? null : send, state, label: 'Biển của bạn' }); } // kept between redraws, so a ship in hand stays there
      return [h('div', { class: 'box' }, h('p', { class: 'muted' }, ready ? 'Đội tàu của bạn đã vào vị trí.' : 'Kéo tàu để dời, ô sáng là chỗ tàu sẽ đậu. Chạm vào tàu hoặc bấm nút dưới biển để xoay.'), yard,
        ready ? h('p', { class: 'muted center' }, 'Đã sẵn sàng, chờ đối thủ.') : h('div', { class: 'row center' }, h('button', { onclick: () => send({ kind: 'shuffle' }) }, 'Xếp ngẫu nhiên'), h('button', { class: 'primary', onclick: () => send({ kind: 'ready' }) }, 'Sẵn sàng')))];
    }
    yard = null; state.k = null;
    return [
      h('div', { class: 'box' }, h('p', { class: 'muted' }, me.waiting ? 'Chạm một ô trên biển đối thủ để bắn:' : `Biển của ${name(foe)}`), sea(v.boards[foe], { onFire: me.waiting ? (i) => send({ kind: 'fire', i }) : null, label: 'Biển đối thủ' }), toSink(v.boards[foe])),
      h('div', { class: 'box' }, h('p', { class: 'muted' }, 'Biển của bạn'), sea(v.boards[uid], { fleet: v.fleet, label: 'Biển của bạn' })),
    ];
  };
}
