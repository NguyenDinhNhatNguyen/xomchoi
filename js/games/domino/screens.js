// Screens for the domino games: Domino (all modes), Chuyến tàu, Domino 42. Tiles are drawn as SVG, 20 units a half.
import { h } from '../../ui.js';
import { isMatador } from '../fun/domino.js';
import { worth, trumpName, bidName, isTrump } from './forty.js';

const DOTS = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [-1, 1], [1, -1], [1, 1]], [[-1, -1], [-1, 1], [0, 0], [1, -1], [1, 1]], [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]]];
const INK = ['', '#2563a8', '#2f8a4c', '#c0392b', '#7a4fb0', '#b8641a', '#22302c']; // each number has its own colour, as on many sets
const pipsAt = (n, x) => DOTS[n].map(([a, b]) => `<circle cx="${x + a * 5.4}" cy="${b * 5.4}" r="2.15" fill="${INK[n]}"/>`).join('');
// One tile lying flat, centred on 0 0, a on the left
const flat = ([a, b]) => `<rect x="-19.500" y="-8.300" width="39" height="18" rx="3" fill="#8d7c56"/><rect x="-19.500" y="-9.500" width="39" height="18.500" rx="3" fill="#f8f3e6" stroke="#b9a982" stroke-width=".7"/><path d="M0-7.500V7" stroke="#b9a982" stroke-width="1"/><circle r="1.300" fill="#b08d3c"/>${pipsAt(a, -10)}${pipsAt(b, 10)}`;
const BACK = '<rect x="-19.500" y="-8.300" width="39" height="18" rx="3" fill="#2a1a10"/><rect x="-19.500" y="-9.500" width="39" height="18.500" rx="3" fill="#6b4526" stroke="#8c6138" stroke-width=".8"/><path d="M-13-4.500h26v9h-26z" fill="none" stroke="#a87c4c" stroke-width=".9"/>';
const svgOf = (box, s, label) => `<svg viewBox="${box}"${label ? ` role="img" aria-label="${label}"` : ' aria-hidden="true"'}>${s}</svg>`;
// A tile standing up (hand) or lying (on a train)
export function tile(t, { up = true, onclick, disabled, cls = '', tag } = {}) {
  const el = h(onclick ? 'button' : 'span', { class: `bn ${up ? 'up' : 'flat'} ${cls}`, 'aria-label': t ? `Quân ${t[0]}-${t[1]}` : 'Quân úp', onclick, disabled });
  el.innerHTML = up ? svgOf('-10.500 -20.500 21 41', `<g transform="rotate(90)">${t ? flat(t) : BACK}</g>`) : svgOf('-20.500 -10.500 41 21', t ? flat(t) : BACK);
  if (tag) el.append(h('small', {}, tag));
  return el;
}

// ---- laying out a line that turns at the table's edge. Unit = one half of a tile.
function walk(tiles, { x, y, dx, dy = 0, lo, hi, s, cross }) {
  const out = [];
  let prev = null, turned = false;
  for (const t of tiles) {
    const dbl = cross && t[0] === t[1], len = dbl ? 1 : 2;
    if (dy) { // the up and down arms go straight
      out.push({ t, x, y: y + (dy * len) / 2, a: (dy > 0 ? 90 : -90) + (dbl ? 90 : 0) }); y += dy * len; continue;
    }
    if (turned) { y += s * (dbl ? 1 : 0.5); turned = false; }
    const nx = x + dx * len;
    if (!dbl && prev !== 'dbl' && (nx > hi || nx < lo)) {
      out.push({ t, x: x - dx * 0.5, y: y + s * 1.5, a: s * 90 });
      y += s * 2.5; dx = -dx; turned = true; prev = 'turn'; continue;
    }
    out.push({ t, x: x + (dx * len) / 2, y, a: (dx > 0 ? 0 : 180) + (dbl ? 90 : 0) });
    x = nx; prev = dbl ? 'dbl' : 'tile';
  }
  return out;
}
export function layout(v) {
  const four = v.mode === 'allfives', cross = v.mode !== 'matador', W = 6.5;
  const c = v.spin ?? Math.min(v.start, v.line.length - 1), mid = v.line[c], dbl = cross && mid[0] === mid[1], e = dbl ? 0.5 : 1;
  const wide = v.spin === null || !four, G = [0, 1]; // G: a pretend tile, to know where the next one would go
  const arms = {
    R: [v.line.slice(c + 1), { x: e, y: 0, dx: 1, lo: wide ? -W : 1.6, hi: W, s: 1, cross }],
    L: [v.line.slice(0, c).reverse().map(([a, b]) => [b, a]), { x: -e, y: 0, dx: -1, lo: -W, hi: wide ? W : -1.6, s: -1, cross }],
    U: [v.U, { x: 0, y: -1, dy: -1, cross }], D: [v.D, { x: 0, y: 1, dy: 1, cross }],
  };
  const tiles = [{ t: mid, x: 0, y: 0, a: dbl ? 90 : 0 }], ends = {};
  for (const [s] of v.slots) { const p = walk([...arms[s][0], G], arms[s][1]); ends[s] = p.pop(); tiles.push(...p); }
  return { tiles, ends };
}
const LETTER = { L: 'A', R: 'B', U: 'C', D: 'D' };
export function lineSvg(room, lit) {
  const v = { ...room, slots: room.slots.map(([k, n]) => [k, Number(n) || 0]) }; // room data comes from another device: only numbers go into the markup
  const { tiles, ends } = layout(v), all = [...tiles, ...Object.values(ends)];
  const x0 = Math.min(-6, ...all.map((p) => p.x - 1.2)), x1 = Math.max(6, ...all.map((p) => p.x + 1.2)), y0 = Math.min(-2, ...all.map((p) => p.y - 1.2)), y1 = Math.max(2, ...all.map((p) => p.y + 1.2));
  const s = tiles.map((p) => `<g transform="translate(${p.x * 20} ${p.y * 20}) rotate(${p.a})">${flat(p.t)}</g>`).join('')
    + v.slots.map(([k, n]) => { const p = ends[k]; return `<g class="dl-end${lit.has(k) ? ' lit' : ''}" data-end="${k}" transform="translate(${p.x * 20} ${p.y * 20})"><rect x="-19" y="-9" width="38" height="18" rx="3" transform="rotate(${p.a})"/><text y="5">${LETTER[k]}</text><title>Đầu ${LETTER[k]}, số ${n}</title></g>`; }).join('');
  return { html: svgOf(`${x0 * 20} ${y0 * 20} ${(x1 - x0) * 20} ${(y1 - y0) * 20}`, s, `Dãy domino, các đầu: ${v.slots.map(([k, n]) => `${LETTER[k]} số ${n}`).join(', ')}`), w: x1 - x0 };
}

const LOCO = (c) => `<svg viewBox="0 0 64 40" aria-hidden="true"><path d="M8 8h20v20H8z" fill="${c}"/><path d="M5 5h26v4H5z" fill="#2a2320"/><path d="M12 12h11v8H12z" fill="#f7e7b0"/><path d="M28 14h24a6 6 0 0 1 6 6v8H28z" fill="${c}"/><path d="M43 14V6h7v8zM41 4h11v3H41z" fill="#2a2320"/><path d="M33 14v14M40 14v14" stroke="#0004" stroke-width="2"/><path d="M56 28l7 6H52z" fill="#c9a23e"/><g fill="#2a2320" stroke="#d9d2c0" stroke-width="2"><circle cx="15" cy="32" r="6"/><circle cx="33" cy="33" r="5"/><circle cx="46" cy="33" r="5"/></g></svg>`;
const COL = ['#c0392b', '#2f7fb8', '#2f8a4c', '#c98a1e'], MEX = '#7a4fb0';
const raw = (cls, html) => { const e = h('span', { class: cls }); e.innerHTML = html; return e; };

export function bonesScreens({ you, name, send, render, uid }) {
  let sel = null, end = null, key = '';
  const fresh = (k) => { if (k !== key) { key = k; sel = end = null; } };
  const say = (t, sub) => [h('p', { class: 'xd-say', 'aria-live': 'polite' }, t), sub && h('p', { class: 'xd-note' }, sub)];
  const btn = (t, f, cls = '') => h('button', { class: cls, onclick: f }, t);

  function domino(v, me, over) {
    const my = !!me?.waiting, can = my ? v.can ?? [] : [], blind = v.mode === 'blind';
    fresh(`${v.roundNo}:${v.line.length}:${v.U.length}:${v.D.length}:${v.turn}:${v.pile}`);
    const pickd = v.flip && my ? can[0]?.[0] : sel;
    const opts = can.filter(([i, s]) => i === pickd && (!end || s === end)), lit = new Set(can.filter(([i]) => i === pickd).map(([, s]) => s));
    const play = ([i, s, out]) => { sel = end = null; send({ kind: 'play', tile: i, end: s, out }); };
    const board = h('div', { class: 'dl-board' });
    if (v.line.length) {
      const d = lineSvg(v, lit);
      board.innerHTML = d.html;
      board.addEventListener('click', (e) => {
        const s = e.target.closest?.('.dl-end.lit')?.dataset.end;
        if (!s) return;
        const o = can.filter(([i, x]) => i === pickd && x === s);
        if (o.length === 1) play(o[0]); else { end = s; render(); }
      });
    } else board.append(h('p', { class: 'xd-note' }, v.must ? `Mở đầu bằng quân ${v.must[0]}-${v.must[1]}.` : 'Bàn còn trống, đánh quân nào mở đầu cũng được.'));
    const onlyMat = v.mode === 'matador' && can.length > 0 && v.pile > 0 && v.line.length > 0 && can.every(([i]) => isMatador(v.hand[i]));
    const head = `Ván ${v.roundNo}, tới ${v.goal} điểm.${['block', 'blind'].includes(v.mode) ? '' : ` Kho còn ${v.pile} quân.`}`;
    const hint = over ? 'Hết ván.' : !my ? `Chờ ${name(v.turn)} đi...` : blind && !v.flip ? 'Tới lượt bạn: lật quân ngoài cùng bên phải.'
      : opts.length > 1 ? 'Chọn đầu muốn nối: chạm ô sáng trên bàn hoặc bấm nút.' : can.length ? 'Tới lượt bạn: chạm một quân sáng.' : v.pile ? 'Không quân nào nối được, bốc thêm.' : 'Không nối được và kho đã hết.';
    return [h('div', { class: 'xd-table' },
      h('div', { class: 'dl-top' }, h('span', {}, head), v.sum != null && h('strong', {}, `Tổng các đầu: ${v.sum}`)),
      v.last && h('p', { class: 'xd-note' }, `Ván trước: ${v.last}.`),
      board,
      ...say(hint, v.flip && !my ? `${name(v.turn)} lật được ${v.flip.join('-')}.` : null),
      v.flip && h('div', { class: 'dl-hand turned' }, tile(v.flip, { cls: 'sel' })),
      opts.length > 1 && h('div', { class: 'dl-acts' }, opts.map((o) => btn(`Đầu ${LETTER[o[1]]} (${v.slots.find(([s]) => s === o[1])[1]})${o[2] != null ? `, quay số ${o[2]} ra` : ''}`, () => play(o)))),
      blind && my && !v.flip && btn('Lật quân', () => send({ kind: 'flip' }), 'primary'),
      my && !blind && !can.length && btn(v.pile ? 'Bốc một quân' : 'Bỏ lượt', () => send({ kind: v.pile ? 'draw' : 'pass' }), 'primary'),
      my && onlyMat && btn('Giữ quân Matador, bốc thêm', () => send({ kind: 'draw' })),
      v.hand && h('div', { class: 'dl-hand' }, v.hand.map((t, i) => {
        const o = can.filter(([x]) => x === i);
        return tile(t, { disabled: !o.length, cls: (o.length ? 'ok' : '') + (sel === i ? ' sel' : ''), tag: v.mode === 'matador' && isMatador(t) ? 'M' : null,
          onclick: () => { if (o.length === 1) return play(o[0]); sel = sel === i ? null : i; end = null; render(); } });
      })),
      blind && uid in v.counts && h('div', { class: 'dl-hand', 'aria-label': `Hàng úp của bạn, còn ${v.counts[uid]} quân` }, Array.from({ length: v.counts[uid] - (v.flip && my ? 1 : 0) }, (_, i, a) => tile(null, { cls: my && !v.flip && i === v.counts[uid] - 1 ? 'next' : '' }))))];
  }

  function train(v, me, over) {
    const my = !!me?.waiting, can = my ? v.can : [], ids = Object.keys(v.trains);
    fresh(`${v.round}:${v.turn}:${v.pile}:${v.counts[uid]}`);
    const order = [...ids.filter((u) => u === uid), 'mex', ...ids.filter((u) => u !== uid)];
    const title = (k) => (k === 'mex' ? 'Tàu chung' : k === uid ? 'Tàu của bạn' : `Tàu của ${name(k)}`);
    const opts = can.filter(([i]) => i === sel), play = ([i, to]) => { sel = null; send({ kind: 'play', tile: i, to }); };
    const must = v.pend.length && !(v.chain);
    const row = (k) => {
      const t = k === 'mex' ? v.mex : v.trains[k].t, open = k === 'mex' || v.trains[k].open, o = opts.find(([, to]) => to === k), c = k === 'mex' ? MEX : COL[ids.indexOf(k) % 4];
      return h('div', { class: 'tr-row' + (v.turn === k && !over ? ' turn' : '') + (v.pend.includes(k) ? ' pend' : ''), style: `--c:${c}` },
        h('div', { class: 'tr-name' }, h('strong', {}, title(k)), open && h('span', { class: 'tr-coin' }, k === 'mex' ? 'ai cũng nối được' : 'đang mở'), k !== 'mex' && h('span', { class: 'xd-note' }, `${v.counts[k]} quân${v.mode === 'seven' ? `, phạt ${v.pen[k]}` : ''}`)),
        h('div', { class: 'tr-track' }, raw('tr-loco', LOCO(c)), t.map((x) => tile(x, { up: x[0] === x[1] })),
          o ? h('button', { class: 'tr-slot', onclick: () => play(o), 'aria-label': `Nối vào ${title(k)}` }, 'Nối') : h('span', { class: 'tr-end' }, `cần ${t.at(-1)?.[1] ?? v.hub}`)));
    };
    const hint = over ? 'Hết ván.' : !my ? `Chờ ${name(v.turn)} đi...` : opts.length > 1 ? 'Chọn đoàn tàu muốn nối.' : can.length ? (v.chain ? 'Bạn vừa đánh quân đôi, đánh thêm một quân.' : 'Tới lượt bạn: chạm một quân sáng.') : v.pile ? 'Không quân nào nối được, bốc một quân.' : 'Không nối được và kho đã hết.';
    return [h('div', { class: 'xd-table' },
      h('div', { class: 'dl-top' }, h('span', { class: 'tr-hub' }, 'Đầu máy ', tile([v.hub, v.hub], { up: false })), h('span', {}, `${v.mode === 'seven' ? `Ván ${v.round}/7. ` : ''}Kho còn ${v.pile} quân`)),
      v.last && h('p', { class: 'xd-note' }, `Ván ${v.last.round}: ${v.last.how}. Chấm phạt: ${ids.map((u) => `${you(u)} ${v.last.got[u]}`).join(', ')}.`),
      ...say(hint, must ? `Quân đôi ở ${title(v.pend[0]).toLowerCase()} chưa có ai nối, phải nối vào đó trước.` : null),
      my && !can.length && btn(v.pile ? 'Bốc một quân' : 'Bỏ lượt', () => send({ kind: v.pile ? 'draw' : 'pass' }), 'primary'),
      v.hand && h('div', { class: 'dl-hand' }, v.hand.map((t, i) => {
        const o = can.filter(([x]) => x === i);
        return tile(t, { disabled: !o.length, cls: (o.length ? 'ok' : '') + (sel === i ? ' sel' : ''), onclick: () => { if (o.length === 1) return play(o[0]); sel = sel === i ? null : i; render(); } });
      })),
      h('div', { class: 'tr-yard' }, order.map(row)))];
  }

  function forty(v, me, over) {
    const my = !!me?.waiting, S = v.seats, at = Math.max(0, S.indexOf(uid)), seat = (k) => S[(at + k) % 4], mine = at % 2;
    const shown = v.trick.length ? v.trick : v.lastTrick?.tiles ?? [], old = !v.trick.length && v.lastTrick;
    const of = (u) => shown.find((x) => x.u === u)?.t;
    const place = (k) => {
      const u = seat(k), t = of(u), b = v.bids[u];
      return h('div', { class: `f4-seat s${k}${v.turn === u && !over ? ' turn' : ''}` },
        h('strong', {}, you(u)), h('span', { class: 'xd-note' }, v.high?.u === u && v.phase !== 'bid' ? `hô ${bidName(v.high.n)}` : v.phase === 'bid' && b != null ? (b ? `hô ${bidName(b)}` : 'bỏ hô') : k === 2 ? 'cùng đội' : `${v.counts[u]} quân`),
        h('div', { class: 'f4-spot' + (old && v.lastTrick.w === u ? ' won' : '') + (old ? ' old' : '') }, t ? tile(t) : null));
    };
    const side = (t) => h('div', { class: 'f4-team' + (v.high && S.indexOf(v.high.u) % 2 === t && v.phase === 'play' ? ' bid' : '') },
      h('strong', {}, t === mine ? 'Đội bạn' : 'Đội kia'), h('b', {}, String(v.pts[t])), h('span', { class: 'xd-note' }, `${v.tricks[t]} lượt${v.mode === 'marks' ? `, ${v.marks[t]}/7 vạch` : ''}`));
    const tr = v.trump, order = (v.hand ?? []).map((t, i) => [t, i]).sort(([a], [b]) => isTrump(b, tr) - isTrump(a, tr) || Math.max(...b) - Math.max(...a) || b[0] + b[1] - a[0] - a[1]);
    const need = v.high && Math.min(42, v.high.n);
    const hint = over ? 'Hết ván.' : !my ? `Chờ ${name(v.turn)}...` : v.phase === 'bid' ? 'Tới lượt bạn hô: đội bạn sẽ lấy được bao nhiêu điểm?' : v.phase === 'trump' ? 'Bạn hô cao nhất. Chọn số làm chủ.' : v.trick.length ? 'Tới lượt bạn: chạm một quân sáng.' : 'Bạn dẫn lượt này, đánh quân nào cũng được.';
    return [h('div', { class: 'xd-table f4' + (v.phase === 'play' ? '' : ' bidding') },
      h('div', { class: 'f4-top' }, side(mine), h('div', { class: 'f4-mid' }, v.mode === 'marks' && h('span', { class: 'xd-note' }, `Ván ${v.no}`), tr !== null ? h('strong', {}, trumpName(tr)) : h('span', {}, 'đang hô'), v.high && h('span', { class: 'xd-note' }, `${you(v.high.u)} cần ${tr === 'N' ? 'thua cả 7 lượt' : need}`)), side(1 - mine)),
      v.last && v.mode === 'marks' && h('p', { class: 'xd-note' }, `Ván trước: ${you(v.last.u)} hô ${bidName(v.last.n)}, ${v.last.ok ? 'giữ được' : 'không giữ được'} (${v.last.got} điểm).`),
      h('div', { class: 'f4-table' }, [2, 1, 3, 0].map(place), old && h('p', { class: 'f4-note' }, `${you(v.lastTrick.w)} ăn lượt, ${v.lastTrick.p} điểm`)),
      ...say(hint),
      my && v.phase === 'bid' && h('div', { class: 'dl-acts' }, btn('Bỏ hô', () => send({ kind: 'pass' }), 'primary'), v.canBid.map((n) => btn(bidName(n), () => send({ kind: 'bid', n }), 'f4-bid'))),
      my && v.phase === 'trump' && h('div', { class: 'dl-acts' }, v.canTrump.map((t) => btn(typeof t === 'number' ? `Số ${t} (${v.hand.filter((x) => x.includes(t)).length} quân)` : { F: 'Không chủ', D: 'Quân đôi', N: 'Thua sạch' }[t], () => send({ kind: 'trump', t })))),
      v.hand && h('div', { class: 'dl-hand' }, order.map(([t, i]) => tile(typeof tr === 'number' && t[1] === tr ? [t[1], t[0]] : t[0] < t[1] && !isTrump(t, tr) ? [t[1], t[0]] : t, {
        disabled: !(my && v.can.includes(i)), cls: (my && v.can.includes(i) ? 'ok' : '') + (isTrump(t, tr) ? ' trump' : ''), tag: worth(t) ? String(worth(t)) : null, onclick: () => send({ kind: 'play', tile: i }) }))))];
  }
  return { domino, train, forty };
}
