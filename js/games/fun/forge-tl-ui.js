// Tiến lên vẽ bài screen: the table, the hand, and a bench to repaint one card of it.
import { h, coach, toast } from '../../ui.js';
import { play as sound } from '../../fx.js';
import { RANKS, SUITS, rank, suit, red, label } from '../deck/cards.js';
import { identify, beats } from '../deck/tienlen.js';
import { onDraw, padBox } from './pad.js';
import { pack, MAX_STROKES, MAX_POINTS } from './relay.js';
import { W, H, PEN, ERASE, print, line, stroke, fromText } from './forge-art.js';
import { FACE, PAINTS, INKS } from './forge-tl.js';
import { put, cardPic } from './forge-ui.js';

const TYPE = { single: 'Lẻ', pair: 'Đôi', triple: 'Ba lá', quad: 'Tứ quý', straight: 'Sảnh', pairs: 'Đôi thông' };
// The suit is printed beside the painting, so it can never be changed (TV2).
const dress = (c, pic, cls = '') => h('span', { class: `vt-card ${cls}${red(c) ? ' red' : ''}` }, pic, h('i', { 'aria-hidden': 'true' }, `${SUITS[suit(c)]}\uFE0E`));
const grids = (bits) => fromText(bits);

export function tienlenScreen({ you, uid, send, render, round, left }) {
  let key = '', sel = [], edit = null, work = {}, as = {}, tool = 0, wide = 0, view = null, grid = null, cur = null, seen = '', turnSeen = '';
  const pad = h('canvas', { class: 'vb-card vb-pad', width: W * 3, height: H * 3, 'aria-label': 'Lá bài đang sửa' });
  const scale = ([x, y]) => [(x * W) / 1000, (y * H) / 1000];
  const build = (x) => { const g = print({ v: FACE[rank(x.c)], s: x.s }); for (const s of work[x.c] ?? []) stroke(g, s); return g; };
  const ink = (a, b) => { line(grid, b ? [scale(a), scale(b)] : [scale(a)], (tool ? ERASE : PEN)[wide], tool ? 0 : 1); put(pad, grid, red(edit)); };
  const keep = () => { if (cur && edit != null) (work[edit] ??= []).push(cur); cur = null; };
  const hand = onDraw(pad, {
    can: () => { if (edit == null) return false; if ((work[edit]?.length ?? 0) < MAX_STROKES) return true; toast('Lá này vẽ nhiều nét quá rồi'); return false; },
    start: (p) => { cur = { c: tool, w: wide, pts: [p] }; ink(p); },
    move: (p) => { if (cur.pts.length >= MAX_POINTS) { const from = cur.pts.at(-1); keep(); cur = { c: tool, w: wide, pts: [from] }; } ink(cur.pts.at(-1), p); cur.pts.push(p); },
    end: () => { keep(); render(); },
  });
  const claim = (c) => (as[c] ?? rank(c)) * 4 + suit(c), painted = (c) => claim(c) !== c || work[c]?.length > 0;
  const close = () => { hand.stop(); keep(); edit = null; };

  function playNow() {
    close();
    const paint = sel.filter(painted).map((c) => ({ c, as: rank(claim(c)), ink: pack(work[c] ?? []) }));
    if (paint.reduce((n, p) => n + p.ink.length, 0) > INKS) return toast('Hai lá này nhiều nét quá, bớt lại một chút');
    send({ kind: 'play', n: view.n, cards: sel, paint }); sound(['card']); sel = []; render();
  }
  // Why the chosen cards cannot go out now, or null.
  function problem(v) {
    const set = identify(sel.map(claim)), table = v.lead && v.lead.by !== uid ? v.lead : null;
    if (!sel.length) return 'Chọn bài để đánh';
    if (sel.filter(painted).length > PAINTS) return `Mỗi lượt sửa nhiều nhất ${PAINTS} lá`;
    if (v.mustPlay != null && (!sel.includes(v.mustPlay) || claim(v.mustPlay) !== v.mustPlay)) return `Nước đầu phải có lá ${label(v.mustPlay)}, không sửa số`;
    if (new Set(sel.map(claim)).size !== sel.length) return 'Hai lá trùng cả số lẫn chất';
    return !set ? 'Bộ này không hợp lệ' : !beats(set, table) ? 'Bộ này không đè được' : null;
  }

  const seats = (v, over) => h('div', { class: 'vb-seats' }, v.seats.map((u) => {
    const o = v.verdict, hit = o && (o.real ? o.who : o.u) === u;
    return h('div', { class: `vb-seat${hit ? ' hit' : ''}${(v.turn ?? v.table?.by) === u ? ' on' : ''}` }, h('strong', {}, you(u)), h('span', { class: 'vb-left' }, v.counts[u] ? `Còn ${v.counts[u]} lá` : 'Hết bài'),
      h('small', {}, over ? '' : v.turn === u ? 'đang đánh' : v.phase === 'check' ? (v.table.by === u ? 'vừa đánh' : v.done.includes(u) ? 'tin' : 'đang soi') : v.passed.includes(u) ? 'bỏ lượt' : ''));
  }));
  const fan = (cards) => h('div', { class: `vt-fan${cards.length > 5 ? ' many' : ''}` }, cards.map((x) => dress(x.c, cardPic(grids(x.bits), `Lá ${label(x.c)}`, '', red(x.c)))));
  const table = (v) => h('div', { class: 'vt-table' }, v.table
    ? [h('p', {}, h('strong', {}, you(v.table.by)), ` đánh ${TYPE[identify(v.table.cards.map((x) => x.c))?.type]?.toLowerCase() ?? ''}: ${v.table.cards.map((x) => label(x.c)).join(' ')}`), fan(v.table.cards)]
    : h('p', { class: 'muted' }, 'Bàn trống. Người mở vòng đánh bộ nào cũng được.'));

  function bench(v) {
    const x = v.hand.find((y) => y.c === edit), n = work[edit]?.length ?? 0;
    if (!hand.busy()) grid = build(x);
    put(pad, grid, red(edit));
    const pick = (on, text, go) => h('button', { class: `chip-btn${on ? ' on' : ''}`, 'aria-pressed': String(on), onclick: () => { go(); render(); } }, text);
    return h('div', { class: 'vt-bench' },
      h('p', {}, h('strong', {}, `Lá ${label(edit)} giả làm số:`)),
      h('div', { class: 'vt-as' }, RANKS.map((r, i) => pick((as[edit] ?? rank(edit)) === i, r, () => { as[edit] = i; }))),
      h('div', { class: 'vb-bench' }, dress(edit, padBox(pad, 'tall'), 'vt-pad'), h('div', { class: 'vb-tools' },
        h('div', { class: 'vb-two' }, pick(tool === 0, 'Mực', () => { tool = 0; }), pick(tool === 1, 'Bút xóa', () => { tool = 1; })),
        h('div', { class: 'vb-two' }, pick(wide === 0, 'Nét to', () => { wide = 0; }), pick(wide === 1, 'Nét nhỏ', () => { wide = 1; })),
        h('div', { class: 'vb-two' }, h('button', { disabled: !n, onclick: () => { work[edit].pop(); render(); } }, 'Lùi 1 nét'), h('button', { disabled: !painted(edit), onclick: () => { delete work[edit]; delete as[edit]; render(); } }, 'Về lá gốc')),
        h('button', { class: 'primary', onclick: () => { close(); render(); } }, 'Xong lá này'))));
  }

  function mine(v) {
    const turn = v.turn === uid, why = problem(v), set = identify(sel.map(claim)), open = !v.lead || v.lead.by === uid;
    return [
      turn && h('div', { class: 'vt-act' }, h('button', { class: 'primary', disabled: !!why, onclick: playNow }, why ?? `Đánh ${TYPE[set.type].toLowerCase()}`), !open && h('button', { onclick: () => { close(); sel = []; send({ kind: 'pass', n: v.n }); render(); } }, 'Bỏ lượt')),
      h('div', { class: 'vt-hand' }, v.hand.map((x) => { const on = sel.includes(x.c), fake = claim(x.c) !== x.c;
        return h('button', { class: `vt-pick${on ? ' on' : ''}${edit === x.c ? ' edit' : ''}`, 'aria-pressed': String(on), 'aria-label': `Lá ${label(x.c)}${fake ? `, giả làm ${label(claim(x.c))}` : ''}`, onclick: () => { close(); sel = on ? sel.filter((c) => c !== x.c) : [...sel, x.c]; render(); } },
          dress(x.c, cardPic(build(x), '', '', red(x.c))), h('small', { class: fake ? '' : red(x.c) ? 'suit red' : 'suit' }, fake ? `gốc ${RANKS[rank(x.c)]}` : `${SUITS[suit(x.c)]}\uFE0E`)); })),
      edit != null ? bench(v) : h('div', { class: 'row vt-fix' }, sel.length ? sel.map((c) => h('button', { onclick: () => { close(); edit = c; render(); } }, `Sửa lá ${label(c)}`)) : h('p', { class: 'muted' }, 'Chạm lá để chọn. Lá đã chọn thì sửa được, kể cả khi chưa tới lượt.')),
    ];
  }

  function check(v) {
    const by = v.table.by, can = by !== uid && v.seats.includes(uid), said = v.done.includes(uid);
    const say = (doubt) => { sound([doubt ? 'alert' : 'card']); send({ kind: 'vote', n: v.n, doubt }); };
    return [table(v), coach(by === uid ? 'Cả bàn đang soi bài của bạn. Giữ mặt tỉnh!' : !can ? 'Cả bàn đang soi.' : said ? 'Đã tin. Chờ những người còn lại...' : 'Có lá nào bị sửa không? Ai bấm Bắt trước thì lật bài ngay.', can && !said),
      can && h('div', { class: 'vb-two vb-call' }, h('button', { disabled: said, class: said ? 'picked' : '', onclick: () => say(false) }, 'Tin'), h('button', { disabled: said, class: 'vb-no', onclick: () => say(true) }, 'Bắt'))];
  }

  function verdict(v) {
    const o = v.verdict, now = `${round()}.${v.n}`, bad = o.cards.filter((x) => x.c !== x.as);
    if (now !== seen) { seen = now; sound(['alert']); setTimeout(() => sound(['lose']), 1500); }
    return [h('div', { class: `vb-verdict${o.real ? ' isreal' : ' isfake'}` }, h('p', { class: 'vb-who' }, `${you(o.who)} bắt ${o.u === uid ? 'bạn' : you(o.u)}!`),
      h('div', { class: 'vb-late' }, h('h2', {}, o.real ? 'Bài thật!' : 'Bài giả!'), h('p', {}, o.real ? `${you(o.who)} bắt nhầm${o.gave ? `, phải nhận lá nhỏ nhất của ${o.u === uid ? 'bạn' : you(o.u)}` : ''}.` : `${you(o.u)} cầm bài về, mất lượt và nhận thêm lá nhỏ nhất của ${o.who === uid ? 'bạn' : you(o.who)}.`))),
      ...(bad.length ? bad.map((x) => h('div', { class: 'vb-pair' }, h('figure', {}, dress(x.c, cardPic(grids(x.bits), 'Lá đã đánh', '', red(x.c))), h('figcaption', {}, `Nói là ${label(x.as)}`)),
        h('figure', { class: 'vb-late' }, dress(x.c, cardPic(print({ v: FACE[rank(x.c)], s: x.s }), `Lá gốc ${label(x.c)}`, '', red(x.c))), h('figcaption', {}, `Lá gốc: ${label(x.c)}`)))) : [fan(o.cards)])];
  }

  return function tienlen(v, over) {
    view = v;
    if (key !== String(round())) { key = String(round()); close(); sel = []; work = {}; as = {}; cur = null; tool = wide = 0; }
    const own = (v.hand ?? []).map((x) => x.c);
    sel = sel.filter((c) => own.includes(c)); if (edit != null && !own.includes(edit)) { hand.stop(); cur = null; edit = null; }
    if (v.phase === 'play') for (const c of Object.keys({ ...work, ...as })) if (!own.includes(+c)) { delete work[c]; delete as[c]; } // gone for good; a caught card comes back with its paint
    if (over) return [seats(v, true), h('div', { class: 'box' }, v.seats.map((u) => h('div', { class: 'row' }, h('strong', {}, you(u)), h('span', { class: 'muted' }, `lừa lọt ${v.fooled[u]} lá, bắt trúng ${v.caught[u]} lần`))))];
    if (v.turn === uid && turnSeen !== `${key}.${v.n}`) { turnSeen = `${key}.${v.n}`; sound(['turn']); }
    return [seats(v), ...(v.phase === 'check' ? check(v) : v.phase === 'show' ? verdict(v)
      : [table(v), coach(v.turn === uid ? 'Tới lượt bạn. Thiếu bài thì sửa một lá rồi đánh.' : `${you(v.turn)} đang đánh.`, v.turn === uid)]), ...(v.hand?.length && v.phase !== 'show' ? mine(v) : [])];
  };
}
