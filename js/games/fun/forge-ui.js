// Vẽ bài nói dối screen: a bench to paint a card on, then the table where each card is believed or called.
import { h, coach, toast } from '../../ui.js';
import { play as sound } from '../../fx.js';
import { trapBox } from '../bar/screens.js';
import { onDraw, padBox } from './pad.js';
import { pack, MAX_STROKES, MAX_POINTS } from './relay.js';
import { W, H, PEN, ERASE, print, line, stroke, fromText } from './forge-art.js';
import { LIVES } from './forge.js';

const tmp = Object.assign(document.createElement('canvas'), { width: W, height: H });
export function put(canvas, grid, red = false) { // black ink on cream card, smoothed up from the small picture
  const x = tmp.getContext('2d'), im = x.createImageData(W, H);
  for (let i = 0; i < grid.length; i++) { const c = grid[i] ? red ? [190, 24, 38] : [24, 24, 28] : [251, 248, 240]; im.data.set([...c, 255], i * 4); }
  x.putImageData(im, 0, 0);
  const y = canvas.getContext('2d'); y.imageSmoothingQuality = 'high'; y.filter = 'blur(1px)'; y.drawImage(tmp, 0, 0, canvas.width, canvas.height); y.filter = 'none';
}
export const cardPic = (grid, label, cls = '', red = false) => { const c = h('canvas', { class: `vb-card ${cls}`, width: W * 3, height: H * 3, role: 'img', 'aria-label': label }); put(c, grid, red); return c; };
const heart = (on) => { const s = h('span', { class: `vb-heart${on ? '' : ' off'}`, 'aria-hidden': 'true' }); s.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 20.500C4 14.500 2.500 11 2.500 8.200 2.500 5.500 4.600 3.800 7 3.800c2.200 0 4 1.400 5 3.200 1-1.800 2.800-3.200 5-3.200 2.400 0 4.500 1.700 4.500 4.400 0 2.800-1.500 6.300-9.500 12.300z"/></svg>'; return s; }; // fixed markup

export function forgeScreen({ you, uid, send, render, round, left }) {
  let key = '', sel = null, work = {}, tool = 0, wide = 0, editing = true, auto = false, view = null, grid = null, cur = null, seen = '';
  const pad = h('canvas', { class: 'vb-card vb-pad', width: W * 3, height: H * 3, 'aria-label': 'Lá bài đang sửa' });
  const scale = ([x, y]) => [(x * W) / 1000, (y * H) / 1000];
  const build = (i) => { const g = print(view.hand[i]); for (const s of work[i] ?? []) stroke(g, s); return g; };
  const ink = (a, b) => { line(grid, b ? [scale(a), scale(b)] : [scale(a)], (tool ? ERASE : PEN)[wide], tool ? 0 : 1); put(pad, grid); };
  const keep = () => { if (!cur) return; (work[sel] ??= []).push(cur); cur = null; };
  const hand = onDraw(pad, {
    can: () => { if (sel == null || !editing) return false; if ((work[sel]?.length ?? 0) < MAX_STROKES) return true; toast('Lá này vẽ nhiều nét quá rồi'); return false; },
    start: (p) => { cur = { c: tool, w: wide, pts: [p] }; ink(p); },
    move: (p) => { if (cur.pts.length >= MAX_POINTS) { const from = cur.pts.at(-1); keep(); cur = { c: tool, w: wide, pts: [from] }; } ink(cur.pts.at(-1), p); cur.pts.push(p); },
    end: () => { keep(); render(); },
  });
  function submit() {
    if (sel == null) return toast('Chọn một lá trước đã');
    hand.stop(); keep();
    send({ kind: 'put', round: view.round, i: sel, ink: pack(work[sel] ?? []) });
    sound(['card']); editing = false; render();
  }
  setInterval(() => { // VB11: a chosen card goes in by itself just before the clock runs out
    const ms = left();
    if (!editing || auto || sel == null || view?.phase !== 'paint' || !view.hand || ms == null || ms > 2500 || ms <= 0) return;
    auto = true; submit();
  }, 400);

  const seats = (v) => h('div', { class: 'vb-seats' }, v.seats.map((u) => {
    const gone = v.out.includes(u), hit = v.verdict?.hurt.includes(u);
    return h('div', { class: `vb-seat${gone ? ' gone' : ''}${hit ? ' hit' : ''}${v.card?.u === u ? ' on' : ''}` }, h('strong', {}, you(u)),
      v.counts ? h('span', { class: 'vb-left' }, `Còn ${v.counts[u]} lá`) : v.lives ? h('span', { class: 'vb-lives', 'aria-label': `còn ${v.lives[u]} mạng` }, Array.from({ length: LIVES }, (_, i) => heart(i < v.lives[u]))) : trapBox(v.traps[u], gone, hit),
      h('small', {}, gone ? 'bị loại' : v.phase === 'paint' ? (v.done.includes(u) ? 'đã nộp' : 'đang vẽ') : v.phase === 'judge' && v.card.u !== u ? (v.done.includes(u) ? 'đã chọn' : 'đang soi') : ''));
  }));
  const top = (v) => h('div', { class: 'vb-top' }, cardPic(print({ v: v.target, s: 0 }), `Số trên bàn: ${v.target}`, 'mini'),
    h('div', {}, h('strong', {}, `Số trên bàn: ${v.target}`), h('small', {}, `Vòng ${v.round}${v.rounds ? `/${v.rounds}` : ''}${v.phase === 'paint' ? '' : `, lá ${v.k + 1}/${v.order.length}`}`)));

  function paint(v) {
    if (!v.hand) return [coach('Mọi người đang sửa bài. Lát nữa từng lá sẽ được mở ra.', false)];
    if (!editing) return [coach('Đã nộp. Chờ mọi người vẽ xong...', false), h('div', { class: 'vb-one' }, cardPic(build(sel), 'Lá bạn đã nộp', 'half')), h('div', { class: 'row' }, h('button', { onclick: () => { editing = true; render(); } }, 'Sửa lại'))];
    const real = sel != null && v.hand[sel].v === v.target, n = work[sel]?.length ?? 0;
    if (sel != null) { if (!hand.busy()) grid = build(sel); put(pad, grid); }
    const pick = (cls, on, label, go) => h('button', { class: `chip-btn${on ? ' on' : ''} ${cls}`, 'aria-pressed': String(on), onclick: () => { go(); render(); } }, label);
    return [
      coach(sel == null ? `Chọn một lá để biến thành số ${v.target}. Có sẵn số ${v.target} thì đánh thật luôn.` : real ? 'Lá này là thật. Nộp luôn, hoặc vẽ nguệch ngoạc cho người ta bắt nhầm.' : `Sửa lá này cho giống số ${v.target} rồi nộp.`, true),
      h('div', { class: 'vb-hand' }, v.hand.map((c, i) => h('button', { class: `vb-pick${sel === i ? ' on' : ''}`, 'aria-pressed': String(sel === i), 'aria-label': `Lá số ${c.v}`, onclick: () => { hand.stop(); keep(); sel = i; render(); } }, cardPic(build(i), '', 'tiny')))),
      sel != null && h('div', { class: 'vb-bench' }, padBox(pad, 'tall'), h('div', { class: 'vb-tools' },
        h('div', { class: 'vb-two' }, pick('', tool === 0, 'Mực', () => { tool = 0; }), pick('', tool === 1, 'Bút xóa', () => { tool = 1; })),
        h('div', { class: 'vb-two' }, pick('', wide === 0, 'Nét to', () => { wide = 0; }), pick('', wide === 1, 'Nét nhỏ', () => { wide = 1; })),
        h('div', { class: 'vb-two' }, h('button', { disabled: !n, onclick: () => { work[sel].pop(); render(); } }, 'Lùi 1 nét'), h('button', { disabled: !n, onclick: () => { work[sel] = []; render(); } }, 'Làm lại')),
        h('button', { class: 'primary', onclick: submit }, 'Nộp lá này'))),
    ];
  }

  function judge(v) {
    const mine = v.card.u === uid, can = !mine && v.seats.includes(uid) && !v.out.includes(uid), say = (doubt) => { sound([doubt ? 'alert' : 'card']); send({ kind: 'vote', round: v.round, k: v.k, doubt }); };
    return [
      coach(mine ? 'Lá của bạn đang bị soi. Giữ mặt tỉnh!' : !can ? `Cả bàn đang soi lá của ${you(v.card.u)}.` : v.vote ? 'Đã chọn. Chờ những người còn lại...' : `${you(v.card.u)} nói đây là số ${v.target}. Tin không?`, can && !v.vote),
      h('div', { class: 'vb-one' }, cardPic(fromText(v.card.bits), `Lá ${you(v.card.u)} đánh`, 'big')),
      can && h('div', { class: 'vb-two vb-call' }, h('button', { disabled: !!v.vote, class: v.vote === 'trust' ? 'picked' : '', onclick: () => say(false) }, 'Tin'), h('button', { disabled: !!v.vote, class: `vb-no${v.vote === 'doubt' ? ' picked' : ''}`, onclick: () => say(true) }, 'Bắt!')),
    ];
  }

  function verdict(v) {
    const o = v.verdict, now = `${round()}.${v.round}.${v.k}`, list = (us) => us.map(you).join(', '), pay = v.counts ? 'rút thêm 1 lá' : v.lives ? 'mất 1 mạng' : 'bóp cò';
    if (now !== seen) { seen = now; sound([o.hurt.length ? 'alert' : 'card']); if (o.hurt.length) setTimeout(() => sound([o.gone.length ? 'boom' : 'lose']), 1500); }
    return [
      h('div', { class: `vb-verdict${o.real ? ' isreal' : ' isfake'}` }, h('p', { class: 'vb-who' }, o.doubt.length ? `${list(o.doubt)} bắt!` : 'Không ai bắt.'),
        h('div', { class: 'vb-late' }, h('h2', {}, o.real ? 'Lá thật!' : 'Lá giả!'),
          h('p', {}, !o.real ? (o.doubt.length ? `${you(o.u)} bị bắt quả tang, ${v.counts ? `cầm lá về${v.strict ? ' và ' : ''}` : ''}${v.counts && !v.strict ? '' : pay}.` : `${you(o.u)} lừa được cả bàn${v.counts ? ', bớt 1 lá' : ''}.`) : o.doubt.length ? `${list(o.doubt)} bắt nhầm, ${pay}.` : `${you(o.u)} đánh thật${v.counts ? ', bớt 1 lá' : ''}.`),
          o.gone.length > 0 && h('p', { class: 'vb-gone' }, `${list(o.gone)} bị loại.`))),
      h('div', { class: 'vb-pair' }, h('figure', {}, cardPic(fromText(v.card.bits), 'Lá đã đánh'), h('figcaption', {}, 'Lá đã đánh')),
        h('figure', { class: 'vb-late' }, cardPic(print({ v: o.v, s: o.s }), `Lá gốc: số ${o.v}`), h('figcaption', {}, `Lá gốc: số ${o.v}`))),
    ];
  }

  return function forge(v, over) {
    view = v;
    const k = `${round()}.${v.round}`;
    if (k !== key) { key = k; sel = v.mine; work = {}; cur = null; hand.stop(); tool = wide = 0; auto = false; editing = v.mine == null; }
    if (over) return [seats(v), h('div', { class: 'box' }, v.seats.map((u) => h('div', { class: 'row' }, h('strong', {}, you(u)), h('span', { class: 'muted' }, `${v.counts ? `còn ${v.counts[u]} lá, ` : ''}lừa được ${v.fooled[u]} lá, bắt trúng ${v.caught[u]} lá`))))];
    return [top(v), seats(v), ...(v.phase === 'paint' ? paint(v) : v.phase === 'judge' ? judge(v) : verdict(v))];
  };
}
