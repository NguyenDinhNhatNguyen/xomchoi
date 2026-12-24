// Screen for Ghép đất: draws the tiles, a map you can drag and zoom, and the steps of a turn.
import { h } from '../../ui.js';
import { TILES, MEN, mapOf, spots, choices } from './land.js';

const COL = ['#e5484d', '#3e7bfa', '#2b2b33', '#f0b429', '#9b5de5'];
const PART = { road: 'Đường', town: 'Thành', shrine: 'Miếu', field: 'Đồng' };
const mid = (s) => [[50, 0], [100, 50], [50, 100], [0, 50]][s];

// ---------- tile art, one 100x100 drawing per kind, built only from our own tables ----------
const house = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-7 0h14v8h-14z" fill="#f3dfb8"/><path d="M-9.500 0L0-8 9.500 0z" fill="#b4452f"/><path d="M-9.500 0L0-8l2 1.700L-5.500 0z" fill="#8f3322"/><path d="M-1.700 3h3.400v5h-3.400z" fill="#6b4226"/></g>`;
const tree = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-1 2h2v5h-2z" fill="#6b4a2b"/><circle cx="0" cy="-1" r="5" fill="#4f7f35"/><circle cx="-1.500" cy="-2.500" r="2.200" fill="#6f9f49"/></g>`;
const WALL = 'fill="#cda06a" stroke="#6b4a30" stroke-width="5" stroke-linejoin="round"';
const TOP = 'fill="none" stroke="#e9cfa0" stroke-width="2" stroke-dasharray="4 3"';
function town(sides) {
  const k = [...sides].sort().join('');
  // the wall line faces the fields; the outer sides run off the tile so neighbours join up
  const [area, line, roofs] = {
    '01': ['M0 0H100V100C92 58 42 8 0 0Z', 'M0 0C42 8 92 58 100 100', [[62, 14], [82, 20], [84, 42], [90, 64, 0.8], [42, 9, 0.7]]],
    13: ['M0 0C24 24 76 24 100 0V100C76 76 24 76 0 100Z', 'M0 0C24 24 76 24 100 0M0 100C24 76 76 76 100 100', [[14, 42], [34, 36], [66, 38], [86, 46], [26, 62], [74, 64]]],
    '013': ['M0 0H100V100C76 74 24 74 0 100Z', 'M0 100C24 74 76 74 100 100', [[16, 18], [50, 14], [84, 18], [14, 52], [86, 52], [30, 66, 0.8], [70, 66, 0.8]]],
    '0123': ['M0 0H100V100H0Z', '', [[18, 20], [50, 16], [82, 20], [16, 52], [84, 52], [20, 82], [50, 86], [80, 82]]],
  }[k] ?? ['M0 0H100C82 30 18 30 0 0Z', 'M0 0C18 30 82 30 100 0', [[28, 9, 0.7], [72, 9, 0.7]]];
  const turn = sides.length === 1 ? sides[0] * 90 : 0;
  const body = `<path d="${area}" fill="#cda06a"/>${line && `<path d="${line}" ${WALL.replace('fill="#cda06a"', 'fill="none"')}/><path d="${line}" ${TOP}/>`}`;
  const put = ([x, y, z = 0.95]) => { const a = (turn * Math.PI) / 180, dx = x - 50, dy = y - 50; return house(50 + dx * Math.cos(a) - dy * Math.sin(a), 50 + dx * Math.sin(a) + dy * Math.cos(a), z); };
  return `<g transform="rotate(${turn} 50 50)">${body}</g>${roofs.map(put).join('')}`;
}
function road(sides) {
  const [a, b] = sides.map(mid);
  const d = b ? `M${a}Q50 50 ${b}` : `M${a}L50 50`;
  return `<path d="${d}" stroke="#7d6a48" stroke-width="13" fill="none"/><path d="${d}" stroke="#efe0b4" stroke-width="9" fill="none"/><path d="${d}" stroke="#cdb988" stroke-width="1.500" stroke-dasharray="5 5" fill="none"/>`;
}
const SHRINE = '<circle cx="50" cy="54" r="22" fill="#d9c793" stroke="#9c8a5a" stroke-width="1.500"/><path d="M36 70h28v-4H36z" fill="#8a7a60"/><path d="M39 48h22v18H39z" fill="#f0c95c"/><path d="M46 54h8v12h-8z" fill="#7a2f22"/><path d="M41 48v18M59 48v18" stroke="#a83a2a" stroke-width="2.500"/><path d="M30 47c6 0 8-6 20-6s14 6 20 6c-2-3-5-4-8-8H38c-3 4-6 5-8 8z" fill="#a83a2a"/><path d="M39 38c4 0 5-5 11-5s7 5 11 5c-2-2-3-4-5-6H44c-2 2-3 4-5 6z" fill="#c8503a"/><path d="M50 32v-6" stroke="#f0c95c" stroke-width="2.500"/>';
const GRASS = [[14, 16], [84, 14], [16, 84], [86, 86], [12, 50], [88, 50], [32, 88], [70, 88]];
function art(t) {
  const { segs, edge } = TILES[t], towns = segs.filter((s) => s.t === 'town'), roads = segs.filter((s) => s.t === 'road');
  const free = GRASS.filter(([x, y]) => { // trees only where the nearest side is open field and no road curve passes
    const side = [[y, 0], [100 - x, 1], [100 - y, 2], [x, 3]].sort((a, b) => a[0] - b[0]).slice(0, 2);
    return side.every(([, s]) => edge[s] !== 'town') && !(edge[side[0][1]] === 'road' && Math.abs((side[0][1] % 2 ? y : x) - 50) < 16);
  });
  const cross = roads.length > 2 ? '<circle cx="50" cy="50" r="11" fill="#d9c793" stroke="#7d6a48" stroke-width="2"/><circle cx="50" cy="50" r="4.500" fill="#5b93b8" stroke="#6d6a60" stroke-width="2"/>' : '';
  return `<rect width="100" height="100" fill="#93b657"/><path d="M8 30h14M30 74h12M62 62h12M74 30h10M20 62h8M46 28h9" stroke="#7fa345" stroke-width="2.500"/>${free.map(([x, y], i) => ((i + t) % 3 ? tree(x, y, 0.95) : '')).join('')}${roads.map((s) => road(s.sides)).join('')}${cross}${towns.map((s) => town(s.sides)).join('')}${segs.some((s) => s.t === 'shrine') ? SHRINE : ''}`;
}
const ART = TILES.map((_, t) => art(t));
const tileAt = (x, y, t, r, extra = '') => `<g transform="translate(${x * 100} ${y * 100})"><g transform="rotate(${r * 90} 50 50)">${ART[t] ?? ''}</g><path d="M0 0H100V100H0Z" fill="none" stroke="#3b3020" stroke-opacity=".45" stroke-width="1.500"/>${extra}</g>`;
const spotOf = (t, r, i) => { let [x, y] = TILES[t].segs[i].at; for (let k = 0; k < r; k++) [x, y] = [100 - y, x]; return [x, y]; };
const pawn = (x, y, c, lying) => `<g transform="translate(${x} ${y})${lying ? ' rotate(-90)' : ''}"><path d="M0-15a6 6 0 0 1 3.500 10.800c5 2 7 7 8 14.200h-23c1-7.200 3-12.200 8-14.200A6 6 0 0 1 0-15z" fill="${c}" stroke="#fff" stroke-width="2.200"/></g>`;
const badge = (x, y, n) => `<g transform="translate(${x} ${y})"><circle r="11" fill="#fff" stroke="#1d1a14" stroke-width="2.500"/><text y="5" text-anchor="middle" font-size="14" font-weight="800" fill="#1d1a14">${n}</text></g>`;

export function landScreen({ you, send, render, uid }) {
  let pick = null, key = '', zoom = null, scroll = null, origin = null, centred = '';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const box = h('div', { class: 'ld-view', tabindex: 0, role: 'group', 'aria-label': 'Bản đồ, kéo để xem chỗ khác' });
  box.append(svg);
  box.addEventListener('scroll', () => { if (box.isConnected) scroll = [box.scrollLeft, box.scrollTop]; });
  let drag = null, moved = false; // a mouse drags the map; fingers scroll it natively
  box.addEventListener('pointerdown', (e) => { moved = false; if (e.pointerType === 'mouse') drag = [e.clientX + box.scrollLeft, e.clientY + box.scrollTop, e.clientX, e.clientY]; });
  box.addEventListener('pointermove', (e) => { if (!drag || !e.buttons) { drag = null; return; } if (Math.hypot(e.clientX - drag[2], e.clientY - drag[3]) > 5) moved = true; if (moved) { box.scrollLeft = drag[0] - e.clientX; box.scrollTop = drag[1] - e.clientY; } });
  let now = null; // what the last drawing showed, for clicks
  const choose = (el) => {
    const s = now?.spots[Number(el?.dataset.k)];
    if (!s) return;
    pick = pick && pick.x === s.x && pick.y === s.y ? { ...pick, n: (pick.n + 1) % s.rs.length } : { x: s.x, y: s.y, n: 0 };
    render();
  };
  svg.addEventListener('click', (e) => { if (!moved) choose(e.target.closest('[data-k]')); });
  svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { const t = e.target.closest('[data-k]'); if (t) { e.preventDefault(); choose(t); } } });

  const small = (t, r, over = '', cls = '') => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('class', `ld-tile ${cls}`); s.setAttribute('aria-hidden', 'true'); s.innerHTML = tileAt(0, 0, t, r, over); return s; };

  function draw(v, seats, mine, list) {
    const color = (u) => COL[seats.indexOf(u)] ?? '#888', cells = v.cells.filter((c) => c.every(Number.isInteger) && TILES[c[2]]);
    const xs = cells.map((c) => c[0]), ys = cells.map((c) => c[1]);
    const x0 = Math.min(...xs) - 1, y0 = Math.min(...ys) - 1, w = Math.max(...xs) - x0 + 2, t = Math.max(...ys) - y0 + 2;
    zoom ??= innerWidth < 600 ? 72 : 96;
    svg.setAttribute('viewBox', `${x0 * 100} ${y0 * 100} ${w * 100} ${t * 100}`);
    svg.setAttribute('width', w * zoom); svg.setAttribute('height', t * zoom);
    const at = mapOf(cells), chosen = pick && list.find((s) => s.x === pick.x && s.y === pick.y);
    let out = cells.map(([x, y, k, r]) => tileAt(x, y, k, r)).join('');
    if (v.last) out += `<rect x="${v.last[0] * 100 + 2}" y="${v.last[1] * 100 + 2}" width="96" height="96" fill="none" stroke="#ffe08a" stroke-width="5"/>`;
    for (const m of v.men) { const c = at.get(`${m[1]},${m[2]}`), g = c && TILES[c[2]].segs[m[3]]; if (!g) continue; const [a, b] = spotOf(c[2], c[3], m[3]); out += pawn(m[1] * 100 + a, m[2] * 100 + b, color(m[0]), g.t === 'field'); }
    list.forEach((s, k) => {
      const on = s === chosen;
      out += `<g data-k="${k}" class="ld-spot${on ? ' on' : ''}" tabindex="0" role="button" aria-label="${on ? 'Xoay ô' : `Chỗ đặt ${k + 1}`}">${on ? tileAt(s.x, s.y, v.tile, s.rs[pick.n % s.rs.length]) : ''}<rect x="${s.x * 100 + 5}" y="${s.y * 100 + 5}" width="90" height="90" rx="4"/>${on ? '' : `<path d="M${s.x * 100 + 50} ${s.y * 100 + 38}v24M${s.x * 100 + 38} ${s.y * 100 + 50}h24"/>`}</g>`;
    });
    svg.innerHTML = out;
    now = { spots: list };
    // keep the same land under the eye when the map grows, and bring each newly laid tile into view
    if (scroll && origin) scroll = [scroll[0] + (origin[0] - x0) * zoom, scroll[1] + (origin[1] - y0) * zoom];
    origin = [x0, y0];
    const step = String(v.last ?? 'start'), go = scroll, jump = step !== centred;
    centred = step;
    queueMicrotask(() => {
      if (go) { box.scrollLeft = go[0]; box.scrollTop = go[1]; }
      if (jump) { const [a, b] = v.last ?? [0, 0]; box.scrollLeft = (a - x0 + 0.5) * zoom - box.clientWidth / 2; box.scrollTop = (b - y0 + 0.5) * zoom - box.clientHeight / 2; }
      scroll = [box.scrollLeft, box.scrollTop];
    });
  }
  const scale = (k) => {
    const old = zoom, cx = box.scrollLeft + box.clientWidth / 2, cy = box.scrollTop + box.clientHeight / 2;
    zoom = k ? Math.max(36, Math.min(150, zoom * k)) : Math.max(24, Math.min(120, Math.min(box.clientWidth / (svg.viewBox.baseVal.width / 100), box.clientHeight / (svg.viewBox.baseVal.height / 100))));
    scroll = [(cx * zoom) / old - box.clientWidth / 2, (cy * zoom) / old - box.clientHeight / 2];
    render();
  };

  function land(v, me) {
    const mine = !v.done && v.turn === uid && me?.waiting, k = `${v.cells.length}:${v.phase}:${v.tile}`;
    if (k !== key) { key = k; pick = null; }
    const map = mapOf(v.cells), list = mine && v.phase === 'tile' ? spots(map, v.tile) : [];
    if (mine && list.length === 1 && !pick) pick = { x: list[0].x, y: list[0].y, n: 0 };
    const seats = Object.keys(v.free), chosen = pick && list.find((s) => s.x === pick.x && s.y === pick.y);
    draw(v, seats, mine, list);
    const people = h('div', { class: 'ld-people' }, seats.map((u) => h('span', { class: u === v.turn && !v.done ? 'on' : '', style: `--hc:${COL[seats.indexOf(u)]}` }, h('i'), h('b', {}, `${you(u)}: ${v.scores[u]} điểm`), `còn ${v.free[u]}/${MEN} quân`)));
    const tools = h('div', { class: 'ld-zoom' }, h('button', { type: 'button', 'aria-label': 'Thu nhỏ', onclick: () => scale(0.8) }, '−'), h('button', { type: 'button', 'aria-label': 'Phóng to', onclick: () => scale(1.25) }, '+'), h('button', { type: 'button', onclick: () => scale(0) }, 'Vừa khung'));
    let act = null;
    if (v.done) act = null;
    else if (v.phase === 'tile') {
      const r = chosen ? chosen.rs[pick.n % chosen.rs.length] : 0;
      act = h('div', { class: 'box ld-act' }, small(v.tile, r), h('div', {}, h('p', {}, mine ? (chosen ? (chosen.rs.length > 1 ? 'Bấm Xoay để đổi hướng, rồi bấm Đặt.' : 'Chỗ này chỉ vừa một hướng. Bấm Đặt.') : 'Đây là ô của bạn. Chạm một chỗ có dấu cộng trên bản đồ.') : `${you(v.turn)} đang tìm chỗ cho ô này.`),
        mine && h('div', { class: 'row' }, h('button', { type: 'button', disabled: !chosen || chosen.rs.length < 2, onclick: () => { pick = { ...pick, n: pick.n + 1 }; render(); } }, 'Xoay'),
          h('button', { type: 'button', class: 'primary', disabled: !chosen, onclick: () => send({ kind: 'tile', x: chosen.x, y: chosen.y, r }) }, 'Đặt'))));
    } else {
      const [x, y] = v.last, [, , t, r] = map.get(`${x},${y}`), can = choices(map, v.men, x, y, v.farm);
      act = h('div', { class: 'box ld-act' }, small(t, r, can.map((i, n) => badge(...spotOf(t, r, i), n + 1)).join(''), 'big'), h('div', {}, h('p', {}, mine ? 'Đặt một người lên phần nào?' : `${you(v.turn)} đang chọn chỗ đặt người.`),
        mine && h('div', { class: 'ld-men' }, can.map((i, n) => h('button', { type: 'button', onclick: () => send({ kind: 'man', s: i }) }, h('b', {}, n + 1), PART[TILES[t].segs[i].t])), h('button', { type: 'button', class: 'skip', onclick: () => send({ kind: 'man', s: null }) }, 'Không đặt'))));
    }
    const table = v.done && h('table', { class: 'ld-table' }, h('thead', {}, h('tr', {}, ['', 'Đường', 'Thành', 'Miếu', ...(v.farm ? ['Đồng'] : []), 'Tổng'].map((c) => h('th', {}, c)))),
      h('tbody', {}, [...seats].sort((a, b) => v.scores[b] - v.scores[a]).map((u) => h('tr', {}, [you(u), v.by[u].road, v.by[u].town, v.by[u].shrine, ...(v.farm ? [v.by[u].field] : []), v.scores[u]].map((c, i) => h(i ? 'td' : 'th', {}, String(c)))))));
    return [table, !v.done && people, act, h('div', { class: 'ld-bar' }, h('span', { class: 'muted' }, v.done ? 'Bản đồ cuối ván' : `Còn ${v.left} ô trong chồng.${v.tossed ? ` Bỏ ra ${v.tossed} ô không vừa.` : ''}`), tools), box, v.done && people].filter(Boolean);
  }
  return land;
}
