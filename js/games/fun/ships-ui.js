// Bắn tàu screen, plugged into fun/ui.js RENDER. The sea is one SVG with A-J and 1-10 on its edges; ships are drawn from above.
import { h, toast, callout } from '../../ui.js';
import { N, FLEET, berth } from './ships.js';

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

function sea(b, { fleet, onFire, edit, label }) {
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
  if (edit) arrange(box, fleet, edit);
  return box;
}

// Drag a ship to move it, tap it to turn it.
function arrange(box, fleet, send) {
  const svg = box.firstChild;
  const move = (k, i, flat) => { if (!berth(fleet, k, i, flat)) return false; send({ kind: 'move', ship: k, i, across: flat }); return true; };
  const turn = (k) => {
    const cells = fleet[k], flat = !across(cells), head = Math.min(...cells), step = flat ? 1 : N;
    for (let back = 0; back < cells.length; back++) { // near an edge, turn around another part of the ship
      const i = head - back * step;
      if (i >= 0 && (!flat || Math.floor(i / N) === Math.floor(head / N)) && move(k, i, flat)) return;
    }
    toast('Không đủ chỗ để xoay ở đây');
  };
  const where = (e) => { const r = svg.getBoundingClientRect(), z = (M + N * S + 2) / r.width; return [(e.clientX - r.left) * z, (e.clientY - r.top) * z]; };
  for (const el of box.querySelectorAll('.sh.edit')) {
    const k = Number(el.dataset.k), [x0, y0] = xy(Math.min(...fleet[k]));
    let from = null, d = [0, 0];
    el.addEventListener('pointerdown', (e) => { from = where(e); d = [0, 0]; el.setPointerCapture(e.pointerId); el.classList.add('drag'); });
    el.addEventListener('pointermove', (e) => { if (!from) return; const p = where(e); d = [p[0] - from[0], p[1] - from[1]]; el.setAttribute('transform', `translate(${x0 + d[0]} ${y0 + d[1]})`); });
    el.addEventListener('pointercancel', () => { from = null; el.setAttribute('transform', `translate(${x0} ${y0})`); });
    el.addEventListener('pointerup', () => {
      if (!from) return;
      from = null;
      el.classList.remove('drag');
      if (Math.hypot(...d) < 4) return turn(k);
      const c = Math.round((x0 + d[0] - M) / S), r = Math.round((y0 + d[1] - M) / S);
      if (c < 0 || r < 0 || c >= N || r >= N || !move(k, r * N + c, across(fleet[k]))) { el.setAttribute('transform', `translate(${x0} ${y0})`); toast('Chỗ này không đặt được: chạm tàu khác hoặc ra ngoài biển'); }
    });
    el.addEventListener('keydown', (e) => {
      const go = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -N, ArrowDown: N }[e.key], head = Math.min(...fleet[k]);
      if (go) { e.preventDefault(); if (Math.abs(go) === N || Math.floor((head + go) / N) === Math.floor(head / N)) move(k, head + go, across(fleet[k])); } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); turn(k); }
    });
  }
}
// the enemy fleet as a checklist
const toSink = (b) => { const left = b.sunk.map((s) => s.length); return h('div', { class: 'fleetlist' }, FLEET.map((len, k) => { const i = left.indexOf(len), gone = i >= 0; if (gone) left.splice(i, 1); const s = h('span', { class: gone ? 'gone' : '', role: 'img', 'aria-label': `${NAMES[k]} ${len} ô${gone ? ', đã chìm' : ''}` }); s.innerHTML = `<svg viewBox="0 0 ${len * S} ${S}" style="width:${len * 14}px">${SHIP[k]}</svg>`; return s; })); };

export function shipsScreen({ you, name, send, uid, seats }) {
  let sunk = null;
  return function ships(v, me) {
    const all = seats(), foe = all.find((u) => u !== uid), n = Object.fromEntries(all.map((u) => [u, v.boards[u].sunk.length]));
    if (sunk && me) for (const u of all) if (n[u] > (sunk[u] ?? 0) && v.phase === 'fire') callout('', u === uid ? 'Tàu bạn chìm!' : 'Bắn chìm một tàu!', u === uid ? 'bad' : 'good');
    sunk = n;
    if (!me) return all.map((u) => h('div', { class: 'box' }, h('p', { class: 'muted' }, `Biển của ${name(u)}`), sea(v.boards[u], { fleet: v.reveal?.[u], label: 'Biển' })));
    if (v.phase === 'place') {
      const ready = v.ready.includes(uid);
      return [h('div', { class: 'box' }, h('p', { class: 'muted' }, ready ? 'Đội tàu của bạn đã vào vị trí.' : 'Kéo tàu để dời, chạm vào tàu để xoay.'), sea(v.boards[uid], { fleet: v.fleet, edit: ready ? null : send, label: 'Biển của bạn' }),
        ready ? h('p', { class: 'muted center' }, 'Đã sẵn sàng, chờ đối thủ.') : h('div', { class: 'row center' }, h('button', { onclick: () => send({ kind: 'shuffle' }) }, 'Xếp ngẫu nhiên'), h('button', { class: 'primary', onclick: () => send({ kind: 'ready' }) }, 'Sẵn sàng')))];
    }
    return [
      h('div', { class: 'box' }, h('p', { class: 'muted' }, me.waiting ? 'Chạm một ô trên biển đối thủ để bắn:' : `Biển của ${name(foe)}`), sea(v.boards[foe], { onFire: me.waiting ? (i) => send({ kind: 'fire', i }) : null, label: 'Biển đối thủ' }), toSink(v.boards[foe])),
      h('div', { class: 'box' }, h('p', { class: 'muted' }, 'Biển của bạn'), sea(v.boards[uid], { fleet: v.fleet, label: 'Biển của bạn' })),
    ];
  };
}
