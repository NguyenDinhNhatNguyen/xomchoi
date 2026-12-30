// Ba mươi đoạn ray: the map, setting it up, and laying one track a turn.
import { h } from '../../ui.js';
import * as R from './rails.js';

const S = 60, M = 40; // square size, margin for the stations
const cx = (c) => M + (c % 6) * S + S / 2, cy = (c) => M + Math.floor(c / 6) * S + S / 2;
const EDGE = [[0, -S / 2], [S / 2, 0], [0, S / 2], [-S / 2, 0]];
const segPath = ([a, b]) => (Math.abs(a - b) === 2 ? `M${EDGE[a]}L${EDGE[b]}` : `M${EDGE[a]}Q0 0 ${EDGE[b]}`);
// Rails with sleepers; the second line of a crossing goes over the first on a small bridge.
const track = ([t, v], cls = '') => `<g class="ra-t ${cls}">${R.TRACK[t][v].map((s, i) => { const d = segPath(s); return `${t === 4 && i ? '<path class="br" d="M-13 -13V13M13 -13V13" transform="rotate(90)"/>' : ''}<path class="bed" d="${d}"/><path class="tie" d="${d}"/><path class="rl" d="${d}"/><path class="in" d="${d}"/>`; }).join('')}</g>`;
const HILL = '<path d="M-24 20L-7-14 3 4 10-6 25 20z" fill="#6d6a78"/><path d="M-7-14l-6 12 5-2 4 4 3-4z" fill="#f2f0ea"/><path d="M10-6l-4 7 4-1 3 3 2-3z" fill="#f2f0ea"/>';
const PIT = '<path d="M-20 20V-2L0-18 20-2V20z" fill="#7a5230"/><path d="M-11 20V4a11 11 0 0 1 22 0v16z" fill="#1d1712"/><path d="M-7 12h14l-2 7H-5z" fill="#d9a441"/><path d="M-6 12l4-6 3 4 3-3 3 5z" fill="#4a4652"/>';
const stationPos = ([side, p]) => [[M + p * S + S / 2, M / 2], [M + 6 * S + M / 2, M + p * S + S / 2], [M + p * S + S / 2, M + 6 * S + M / 2], [M / 2, M + p * S + S / 2]][side];
const COL = ['#e5594d', '#e0a93a', '#3fae78', '#4d8fe0'];

function draw({ tile, mine, bonus, st, lit, last, ghost, stLit, hills }) {
  const W = M * 2 + S * 6;
  let s = `<rect x="${M}" y="${M}" width="${S * 6}" height="${S * 6}" class="ra-land"/>`;
  for (let c = 0; c < 36; c++) {
    const at = `translate(${cx(c)} ${cy(c)})`, t = tile[c];
    s += `<g transform="${at}" data-c="${c}" class="ra-c${lit?.has(c) ? ' lit' : ''}${last === c ? ' last' : ''}"><rect x="${-S / 2}" y="${-S / 2}" width="${S}" height="${S}" class="ra-q"/>${c === bonus ? '<rect x="-27" y="-27" width="54" height="54" class="ra-b"/><path d="M0-9l2.700 5.600 6 .800-4.400 4.200 1.100 6L0 3.700l-5.400 2.900 1.100-6-4.400-4.200 6-.800z" fill="#c98a12" transform="translate(17 -16) scale(.75)"/>' : ''}`;
    if (t === 'H' || hills?.includes(c)) s += HILL;
    else if (t === 'M' || c === mine) s += PIT;
    else if (t === 'X') s += '<path d="M-16-16L16 16M16-16L-16 16" class="ra-x"/>';
    else if (Array.isArray(t)) s += track(t, last === c ? 'new' : '');
    if (ghost?.cell === c) s += ghost.type ? track([ghost.type, ghost.v], 'ghost') : '<path d="M-16-16L16 16M16-16L-16 16" class="ra-x"/>';
    s += '</g>';
  }
  for (let i = 1; i <= 6; i++) for (const [x, y] of [[M - 7, M + i * S - S / 2], [M + i * S - S / 2, M - 7]]) if (!st || !st.some((q) => q && Math.hypot(stationPos(q)[0] - x, stationPos(q)[1] - y) < 24)) s += `<text x="${x}" y="${y + 4}" class="ra-n">${i}</text>`;
  if (stLit) for (let side = 0; side < 4; side++) if (stLit.has(side)) for (let p = 0; p < 6; p++) { const [x, y] = stationPos([side, p]); s += `<rect x="${x - 15}" y="${y - 15}" width="30" height="30" class="ra-gate" data-s="${side}" data-p="${p}"/>`; }
  (st ?? []).forEach((q, i) => { if (!q) return; const [x, y] = stationPos(q); s += `<g transform="translate(${x} ${y})"><path d="M-15 15V-4L0-15 15-4V15z" fill="${COL[i]}" stroke="#1b1820" stroke-width="2"/><text y="9" class="ra-sn">${i + 1}</text></g>`; });
  return `<svg viewBox="0 0 ${W} ${W}" role="img" aria-label="Bản đồ đường ray">${s}</svg>`;
}

export function railsScreen({ you, name, send, render, uid, die, tray, act, btn, isNew }) {
  let plan = null, cell = null, type = null, v0 = 0, buy = null, at = '';
  const board = (m, extra, onCell, onGate) => { // fixed markup, numbers only
    const el = h('div', { class: 'ra-map' });
    el.innerHTML = draw({ ...m, ...extra });
    if (onCell || onGate) el.addEventListener('click', (e) => {
      const g = e.target.closest('[data-s]'), c = e.target.closest('[data-c]');
      if (g && onGate) onGate(Number(g.dataset.s), Number(g.dataset.p)); else if (c && onCell) onCell(Number(c.dataset.c));
    });
    return el;
  };
  const icon = (t, v, props) => { const b = h('button', { type: 'button', class: `ra-pick${props.on ? ' on' : ''}`, 'aria-pressed': String(!!props.on), 'aria-label': props.label, disabled: !!props.off, onclick: props.onclick }); b.innerHTML = `<svg viewBox="-30 -30 60 60" aria-hidden="true"><rect x="-30" y="-30" width="60" height="60" class="ra-land"/>${track([t, v])}</svg>`; return b; };

  function setup(v) {
    plan ??= { skip: null, mine: null, st: [], bonus: null };
    const p = plan, hills = v.hills.map((c, r) => r * 6 + c - 1).filter((_, r) => r !== p.skip), blank = Array(36).fill(0);
    const stage = p.skip == null ? 0 : p.mine == null ? 1 : p.st.length < 4 ? 2 : p.bonus == null ? 3 : 4;
    const lit = stage === 0 ? hills : stage === 1 ? R.mineSpots(v, p.skip) : stage === 3 ? [...Array(36).keys()].filter((c) => c !== p.mine && !hills.includes(c)) : [];
    const say = ['Chạm một ngọn núi để bỏ đi.', 'Chạm một ô sáng cạnh núi để đặt mỏ.', `Chạm một ô ở viền để đặt ga ${p.st.length + 1}. Mỗi cạnh một ga, ga số lớn nhiều điểm hơn.`, 'Chạm một ô để làm ô thưởng.', 'Bản đồ đã xong.'][stage];
    const sides = new Set([0, 1, 2, 3].filter((s) => stage === 2 && !p.st.some((x) => x[0] === s)));
    return [h('div', { class: 'xd-table' }, h('p', { class: 'xd-say' }, `Bước ${Math.min(stage + 1, 4)}/4. ${say}`),
      board({ tile: blank, hills, mine: p.mine, bonus: p.bonus, st: p.st }, { lit: new Set(lit), stLit: sides }, (c) => {
        if (!lit.includes(c)) return;
        if (stage === 0) p.skip = Math.floor(c / 6); else if (stage === 1) p.mine = c; else p.bonus = c;
        render();
      }, (s, q) => { p.st.push([s, q]); render(); }),
      act(btn('Bắt đầu xây', () => { send({ kind: 'setup', ...p }); }, { main: true, off: stage < 4 }), btn('Làm lại', () => { plan = null; render(); }, { off: !stage }), btn('Xếp giúp tôi', () => { const { kind, ...x } = R.randomSetup(v, Math.random); plan = x; render(); })))];
  }

  function table(v, u) {
    const m = v.maps[u];
    if (!m) return null;
    const s = R.score(m, v.shares);
    return h('table', { class: 'ya-card ra-score' }, h('thead', {}, h('tr', {}, ['Ga', 'Nối', 'Dài', 'Thưởng', v.shares && 'Cổ phần', 'Điểm'].filter(Boolean).map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, Object.keys(R.PAIRS).reverse().map((k) => { const r = s.rows[k]; return h('tr', { class: r.len ? 'now' : '' }, h('th', { scope: 'row' }, `${k[0]}-${k[1]}`), h('td', {}, r.len ? String(r.base) : `(${R.PAIRS[k]})`), h('td', {}, r.len ? String(r.len) : ''), h('td', {}, r.bonus ? '2' : ''), v.shares && h('td', {}, r.share ? String(r.share) : ''), h('td', {}, String(r.pts))); }),
        h('tr', {}, h('th', { scope: 'row' }, 'Mỏ'), h('td', { colspan: v.shares ? 4 : 3 }, `${s.mines} ga nối tới mỏ`), h('td', {}, String(s.minePts))),
        h('tr', { class: 'sum' }, h('th', { scope: 'row' }, 'Tổng'), h('td', { colspan: v.shares ? 4 : 3 }, ''), h('td', {}, String(s.total)))));
  }

  return function rails(v, me) {
    const fresh = isNew('rails', v), my = me?.waiting, over = me === null, mine = v.maps[uid];
    const others = v.seats.filter((u) => u !== uid && v.maps[u]);
    if (v.phase === 'setup' && my) return setup(v);
    if (v.phase !== 'setup') plan = null;
    if (at !== `${v.turn}:${!!my}`) { at = `${v.turn}:${!!my}`; cell = null; v0 = 0; buy = null; type = null; }
    const t = type ?? v.c, room = my && mine ? (buy ? R.free(mine) : v.shares || mine.ovW ? R.inLine(mine, v.w) : R.free(mine)) : [], free = new Set(my && mine ? (buy ? room : R.inLine(mine, v.w)) : []);
    const useW = cell != null && !buy && !free.has(cell), useC = t !== v.c;
    const onCell = my ? (c) => { if (!room.includes(c)) return; if (cell === c && !buy) v0 = (v0 + 1) % R.TRACK[t].length; else cell = c; render(); } : null;
    return [
      !over && v.phase === 'build' && h('div', { class: 'xd-table' },
        h('div', { class: 'de-sub' }, h('span', {}, `Lượt ${Math.min(v.turn, R.TURNS)}/${R.TURNS}`), h('b', {}, my ? 'Tới bạn đặt' : `Chờ người khác (${v.done.length}/${v.seats.length})`)),
        tray(die(v.w, { rolling: fresh, label: `Viên trắng ${v.w}` }), h('span', { class: 'ra-means' }, `Hàng ${v.w} hoặc cột ${v.w}`), die(v.c, { tint: 'g', rolling: fresh, label: `Viên màu ${v.c}` }), h('span', { class: 'ra-means' }, R.TRACK_NAME[v.c])),
        my && h('p', { class: 'xd-say' }, buy ? `Mua ${Math.max(v.w, v.c)} cổ phần cho cặp ga ${buy[0]}-${buy[1]}. Chạm một ô trống để gạch bỏ.` : cell == null ? 'Chạm một ô sáng để đặt ray.' : 'Chạm lại ô đó để xoay, hoặc chọn hướng bên dưới bản đồ.')),
      mine && board(mine, { lit: free, last: mine.last, ghost: my && cell != null ? (buy ? { cell } : { cell, type: t, v: v0 }) : null }, onCell),
      my && v.phase === 'build' && h('div', { class: 'xd-table' },
        !buy && cell != null && h('div', { class: 'ra-picks' }, R.TRACK[t].map((_, k) => icon(t, k, { on: k === v0, label: `Hướng ${k + 1}`, onclick: () => { v0 = k; render(); } }))),
        act(btn(buy ? 'Mua và gạch ô này' : 'Đặt ray', () => { send(buy ? { kind: 'share', pair: buy, cell } : { kind: 'lay', cell, type: t, v: v0 }); }, { main: true, off: cell == null })),
        (useW || useC) && h('p', { class: 'xd-note' }, `Nước này dùng quyền đổi ${[useW && 'viên trắng', useC && 'viên màu'].filter(Boolean).join(' và ')}. Mỗi quyền chỉ có một lần.`),
        !v.shares && !mine.ovW && cell == null && h('p', { class: 'xd-note' }, 'Bạn còn quyền đổi viên trắng: chạm ô ngoài vùng sáng để dùng.'),
        !v.shares && !mine.ovC && h('details', {}, h('summary', {}, 'Đổi loại ray (một lần cả ván)'), h('div', { class: 'ra-picks' }, [1, 2, 3, 4, 5, 6].map((x) => icon(x, 0, { on: x === t, label: R.TRACK_NAME[x], onclick: () => { type = x === v.c ? null : x; v0 = 0; render(); } })))),
        v.shares && h('div', { class: 'row wrap' }, h('small', {}, 'Mua cổ phần thay cho đặt ray:'), Object.keys(R.PAIRS).reverse().map((k) => h('button', { type: 'button', class: `chip-btn${buy === k ? ' on' : ''}`, 'aria-pressed': String(buy === k), onclick: () => { buy = buy === k ? null : k; cell = null; render(); } }, `${k[0]}-${k[1]}`)))),
      mine && h('div', { class: 'xd-scroll' }, table(v, uid)),
      others.length > 0 && h('div', { class: 'ra-others' }, others.map((u) => h('div', { class: 'ra-other' }, h('div', { class: 'kn-who' }, h('strong', {}, name(u)), h('span', {}, `${v.scores[u]} điểm`)), board(v.maps[u], { last: v.maps[u].last }), over && table(v, u)))),
    ];
  };
}
