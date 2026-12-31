// Screens for the second set of card games. All pictures are fixed SVG drawn here; room data only goes in as text.
import { h } from '../../ui.js';
import { cardEl } from '../deck/ui.js';
import { helpBox, ladder } from '../deck/ladders.js';
import { suit, label } from '../deck/cards.js';
import * as F from './fox.js';
import * as P from './parade.js';
import * as A from './safari.js';
import * as Z from './second.js';
import * as N from './ninety.js';
import * as L from './flags.js';
import * as G from './haggis.js';
import * as T from './tichu.js';
import * as X from './rummi.js';

// ---------- drawings, 24 x 24 ----------
const ART = {
  bell: '<path d="M12 3a6 6 0 0 1 6 6c0 5 1.500 6 3 8H3c1.500-2 3-3 3-8a6 6 0 0 1 6-6z"/><circle cx="12" cy="20" r="2"/>',
  key: '<path fill-rule="evenodd" d="M7 3a5 5 0 0 1 4.500 7.200L21 19.700V22h-4v-2h-2v-2h-2l-3.700-3.700A5 5 0 1 1 7 3zm-.5 3a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600z"/>',
  moon: '<path d="M15 2a10 10 0 1 0 7 14A9 9 0 0 1 15 2z"/>',
  hat: '<path d="M7 4h10l1.500 12H22v3H2v-3h3.500z"/>', cup: '<path fill-rule="evenodd" d="M3 7h14v2h2a3.500 3.500 0 0 1 0 7h-2.500A6 6 0 0 1 11 20H9a6 6 0 0 1-6-6zm14 4v3h2a1.500 1.500 0 0 0 0-3zM2 21h16v1.500H2z"/>',
  umbrella: '<path d="M12 2v1.500A10 9 0 0 1 22 13c-2-2-4-2-5 0-1.500-2-3-2-4 0v6a3 3 0 0 1-6 0h2a1 1 0 0 0 2 0v-6c-1-2-2.500-2-4 0-1-2-3-2-5 0a10 9 0 0 1 10-9.500V2z"/>',
  drum: '<path d="M12 7c5 0 9 1.500 9 3.500v6C21 18.500 17 20 12 20s-9-1.500-9-3.500v-6C3 8.500 7 7 12 7z"/><path d="M4 2l6 5M20 2l-6 5" stroke="currentColor" stroke-width="2"/>',
  balloon: '<path d="M12 2c4 0 7 3 7 7s-3.500 8-6 9l1 2h-4l1-2c-2.500-1-6-5-6-9s3-7 7-7z"/><path d="M12 20q-3 2 0 4" stroke="currentColor" fill="none"/>', horn: '<path d="M3 10h4l12-6v15L7 14v0H3zM7 15l2 6h3l-2-5z"/>',
  disc: '<circle cx="12" cy="12" r="9"/>', square: '<path d="M4 4h16v16H4z"/>', tri: '<path d="M12 3 22 20H2z"/>', diamond: '<path d="M12 1 22 12 12 23 2 12z"/>', star: '<path d="M12 1.500 15 9h7.500l-6 4.700L19 21.500 12 17l-7 4.500 2.500-7.800-6-4.700H9z"/>', cross: '<path d="M8.500 2h7v6.500H22v7h-6.500V22h-7v-6.500H2v-7h6.500z"/>',
  sparrow: '<path d="M3 13c2-6 9-9 13-6l5 1-4 2.500c0 5-4 8-9 7.500l-5 3 2-5c-1-1-2-2-2-3z"/><circle cx="15" cy="8.800" r="1" fill="#fff"/>',
  dog: '<path d="M4 9 3 5l4 2h6l5-3 1 4 3 2-1 3h-4l-1 8h-3v-5H9v5H6v-7z"/><circle cx="17.500" cy="8.500" r=".9" fill="#fff"/>',
  phoenix: '<path d="M12 9c1-4 5-7 9-7-1 5-3 8-6 9 3 0 5 1 6 3-3 1-6 0-8-1 0 4 2 7 5 9-5 0-8-2-8-6-1 3-3 5-7 5 2-2 3-5 4-8-2 1-4 1-5-1 2-2 4-2 6-1-3-2-5-5-5-9 4 1 7 3 9 7z"/>',
  dragon: '<path d="M4 20c-2-5 1-9 6-9 3 0 4-1 4-3l-3-1 4-5 2 2 4 1-1 3 2 2-4 1c0 5-3 7-7 7-3 0-4 1-3 3z"/><circle cx="17" cy="6" r="1" fill="#fff"/><path d="M8 11 6 8M11 10.500 10 7" stroke="currentColor" stroke-width="1.500"/>',
  flag: '<path d="M5 2h2v20H5z"/><path d="M7 3h13l-3 4 3 4H7z"/>',
};
const BEAST = [ // giraffe, hippo, elephant, meerkat, lion; 48 x 48 heads
  '<path d="M18 46V26l-3-10 5-4V6h2v5h4V6h2v6l5 4-3 10v20z" fill="#e2a83c"/><path d="M13 14l-6-2 5 6zM35 14l6-2-5 6z" fill="#c4862a"/><path d="M19 32h4v5h-4zM25 38h4v5h-4zM26 28h3v4h-3z" fill="#9a5f1c"/><path d="M19 22h10l-2 6h-6z" fill="#f4d79a"/><circle cx="20" cy="18" r="1.600"/><circle cx="28" cy="18" r="1.600"/>',
  '<path d="M14 12c0-3 4-3 5-1h10c1-2 5-2 5 1l1 10c5 3 6 8 4 14-2 5-7 7-15 7s-13-2-15-7c-2-6-1-11 4-14z" fill="#8d86a8"/><ellipse cx="24" cy="32" rx="13" ry="8" fill="#a9a2c2"/><circle cx="19" cy="28" r="1.700"/><circle cx="29" cy="28" r="1.700"/><circle cx="19" cy="18" r="1.700"/><circle cx="29" cy="18" r="1.700"/><path d="M18 38v3M30 38v3" stroke="#fff" stroke-width="3"/>',
  '<path d="M16 12C8 6 2 12 3 22c1 7 6 9 10 6zM32 12c8-6 14 0 13 10-1 7-6 9-10 6z" fill="#7d909c"/><path d="M14 16c0-8 20-8 20 0v10c0 4-3 5-6 6v10c0 5-8 5-8 0v-3h3v3c0 1 2 1 2 0V32c-7 0-11-2-11-6z" fill="#9db0bb"/><circle cx="19" cy="20" r="1.700"/><circle cx="29" cy="20" r="1.700"/><path d="M17 30l-3 7M31 30l3 7" stroke="#fff" stroke-width="3"/>',
  '<path d="M17 46c-3-8-2-14 1-18-6-4-6-20 6-20s12 16 6 20c3 4 4 10 1 18z" fill="#c69a62"/><path d="M20 46c-1-6 0-10 4-13 4 3 5 7 4 13z" fill="#ecd3a4"/><ellipse cx="19.500" cy="17" rx="3" ry="2.500" fill="#4e3520"/><ellipse cx="28.500" cy="17" rx="3" ry="2.500" fill="#4e3520"/><circle cx="19.500" cy="17" r="1" fill="#fff"/><circle cx="28.500" cy="17" r="1" fill="#fff"/><path d="M22 22h4l-2 3z"/>',
  '<path d="M24 3l5 4 6-1 2 6 6 3-1 7 3 5-5 5 0 7-7 1-4 5-5-3-5 3-4-5-7-1 0-7-5-5 3-5-1-7 6-3 2-6 6 1z" fill="#a8571d"/><path d="M13 20c0-12 22-12 22 0 0 6-1 17-11 17S13 26 13 20z" fill="#eab04e"/><circle cx="19" cy="20" r="1.700"/><circle cx="29" cy="20" r="1.700"/><path d="M21 26h6l-3 4zM24 30v2M24 32q-3 2-5 0M24 32q3 2 5 0" stroke="#3a2212" fill="#3a2212"/>',
];
const pic = (cls, aria, markup, box = 24) => { const s = h('span', { class: cls, role: aria ? 'img' : null, 'aria-label': aria || null, 'aria-hidden': aria ? null : 'true' }); s.innerHTML = `<svg viewBox="0 0 ${box} ${box}">${markup}</svg>`; return s; }; // fixed markup, no room data
const RED = '#c0282f', BLUE = '#2358b0', GREEN = '#267a3e', PURPLE = '#7a3aa8', GREY = '#5c6470', ORANGE = '#c25a0c', YELLOW = '#927000', BLACK = '#26242c';
const FOX = [['bell', '#a87409'], ['key', GREEN], ['moon', BLUE]], PAR = [['hat', RED], ['cup', BLUE], ['umbrella', PURPLE], ['balloon', GREEN], ['drum', GREY], ['horn', ORANGE]];
const LINE = [['disc', RED], ['square', ORANGE], ['tri', YELLOW], ['diamond', GREEN], ['star', BLUE], ['cross', PURPLE]], SEC = [['disc', RED], ['square', BLUE], ['tri', GREEN], ['star', YELLOW]], HAG = [['disc', RED], ['square', ORANGE], ['diamond', GREEN], ['star', BLUE], ['cross', PURPLE]];
const TILE = [BLACK, RED, BLUE, ORANGE], SAF = ['#a8710c', '#665d8c', '#456273', '#8a5a26', '#a3480f'];

export function tay2Screens({ you, name, send, render, uid }) {
  const say = (t, sub) => [h('p', { class: 'xd-say', 'aria-live': 'polite' }, t), sub && h('p', { class: 'xd-note' }, sub)];
  const btn = (t, f, cls = '', off = false) => h('button', { class: cls, onclick: f, disabled: off }, t);
  const note = (...t) => h('p', { class: 'xd-note' }, ...t);
  const others = (v) => { const i = v.seats.indexOf(uid); return i < 0 ? v.seats : [...v.seats.slice(i + 1), ...v.seats.slice(0, i)]; };
  const all = (v) => (v.hand ? [...others(v), uid] : v.seats);
  let sel = [], tag = '';
  const fresh = (k) => { if (tag !== k) { tag = k; sel = []; } }; // a choice belongs to one moment of one game
  const one = (c) => () => { sel = sel[0] === c ? [] : [c]; render(); };
  const flip = (c, max = 99) => () => { sel = sel.includes(c) ? sel.filter((x) => x !== c) : [...sel, c].slice(-max); render(); };
  const go = (a) => { sel = []; send(a); };
  // A numbered card with its colour and sign
  const nc = (n, [art, color], { onclick, cls = '', aria } = {}) => h(onclick ? 'button' : 'span', { class: `nc ${cls}`, style: `--n:${color}`, onclick, 'aria-label': aria, 'aria-pressed': onclick ? String(cls.includes('sel')) : null, role: onclick ? null : 'img' }, h('b', {}, String(n)), art && pic('nc-a', '', ART[art]));
  const onOff = (c, extra = '') => `${sel.includes(c) ? 'sel ' : ''}${extra}`;
  const seat = (v, u, over, ...kids) => h('div', { class: `t2-seat${v.turn === u && !over ? ' turn' : ''}` }, h('strong', {}, you(u)), ...kids);
  const pts = (n, goal) => h('span', { class: 't2-pts' }, h('b', {}, String(n)), goal ? ` / ${goal} điểm` : ' điểm');
  const trickRow = (cards, w, draw) => h('div', { class: 't2-trick' }, cards.map((t) => h('figure', { class: t.u === w ? 'win' : '' }, draw(t.c), h('figcaption', {}, you(t.u)))));

  // ---------- Cáo trong rừng ----------
  const fc = (c, o = {}) => { const s = Number(F.suitOf(c)), r = Number(F.rankOf(c)); return nc(r, FOX[s] ?? FOX[0], { ...o, cls: `${o.cls ?? ''}${F.WHO[r] ? ' power' : ''}`, aria: `${r} ${F.SUIT[s]}${F.WHO[r] ? `, ${F.WHO[r]}: ${F.POWER[r]}` : ''}` }); };
  function fox(v, me, over) {
    const my = !!me?.waiting, c = sel[0]; fresh(`fox${v.no}${v.phase}${v.hand?.length}${v.table.length}`);
    const foe = v.seats.find((u) => u !== v.turn), t = v.table.length ? v.table : v.trick?.cards ?? [];
    const hint = over ? 'Hết ván.' : !my ? `Chờ ${name(v.turn)}...` : v.phase === 'fox' ? 'Bạn đánh Cáo. Chọn một lá để đổi với lá chủ, hoặc giữ nguyên.' : v.phase === 'wood' ? 'Bạn đánh Tiều phu và vừa rút một lá. Chọn một lá để úp xuống đáy.' : v.table.length ? `Đáp lại ${F.cardName(v.table[0].c)}.` : 'Bạn đánh trước. Chọn một lá.';
    const r = c === undefined ? 0 : F.rankOf(c);
    return [h('div', { class: 'xd-table' }, h('div', { class: 't2-seats' }, all(v).map((u) => seat(v, u, over, pts(v.scores[u], v.goal), note(`${v.won[u]} lượt${v.gold[u] ? `, ${v.gold[u]} kho báu` : ''}: đang được ${F.trickPoints(v.won[u]) + v.gold[u]}`)))),
      ...say(hint, `Vòng ${v.no}. Thắng 7-9 lượt hoặc 0-3 lượt được 6 điểm, từ 10 lượt trở lên được 0.`),
      v.last && !v.won[v.seats[0]] && !v.won[v.seats[1]] && note(`Vòng trước: ${v.seats.map((u) => `${you(u)} ${v.last.won[u]} lượt, được ${v.last.gain[u]}`).join('. ')}.`),
      h('div', { class: 't2-mid' }, h('figure', {}, fc(v.decree), h('figcaption', {}, `Lá chủ: ${F.SUIT[F.suitOf(v.decree)]}`)), t.length ? trickRow(t, v.table.length ? null : v.trick?.w, (x) => fc(x)) : note(`${you(foe) === 'Bạn' ? 'Bạn' : name(foe)} đang chờ lá đầu tiên.`)),
      !v.table.length && v.trick && note(`${you(v.trick.w)} thắng lượt vừa rồi.`)),
    v.hand && !over && h('div', { class: 'xd-table' }, h('div', { class: 'nc-hand' }, v.hand.map((x) => { const can = my && (v.phase !== 'play' || v.can.includes(x)); return fc(x, { onclick: can ? one(x) : null, cls: onOff(x, my && !can ? 'dim' : '') }); })),
      note(r && F.WHO[r] ? `${F.WHO[r]}: ${F.POWER[r]}.` : r ? 'Lá này không có năng lực.' : 'Chạm một lá để xem năng lực. Số lẻ nào cũng có.'),
      my && h('div', { class: 'dl-acts' }, v.phase === 'fox' ? [btn('Đổi lá chủ', () => go({ kind: 'swap', c }), 'primary', c === undefined), btn('Giữ nguyên', () => go({ kind: 'keep' }))] : btn(v.phase === 'wood' ? 'Úp xuống đáy' : 'Đánh lá này', () => go({ kind: v.phase === 'wood' ? 'bury' : 'play', c }), 'primary', c === undefined)))];
  }

  // ---------- Đoàn diễu hành ----------
  const pc = (c, o = {}) => nc(P.num(c), PAR[P.col(c)] ?? PAR[0], { ...o, aria: P.cardName(c) });
  function parade(v, me, over) {
    const my = !!me?.waiting, keep = v.phase === 'keep'; fresh(`par${v.phase}${v.deck}${v.turn}${v.hand?.length}`);
    const c = keep ? undefined : sel[0], got = c === undefined ? [] : P.taken(v.line, c), s = v.score ?? P.scoreAll(v.piles);
    const hint = over ? 'Hết ván. Ít điểm nhất thì thắng.' : keep ? (my ? 'Chọn 2 lá để bỏ. Hai lá còn lại cộng vào bài trước mặt bạn.' : 'Chờ mọi người bỏ 2 lá...') : !my ? `Chờ ${name(v.turn)}...` : c === undefined ? 'Chọn một lá để xếp vào cuối đoàn. Càng ít điểm càng tốt.' : got.length ? `Đánh ${P.cardName(c)} thì phải lấy ${got.length} lá đang sáng.` : `Đánh ${P.cardName(c)} thì không phải lấy lá nào.`;
    const pile = (u) => h('div', { class: `t2-seat wide${v.turn === u && !over ? ' turn' : ''}` }, h('strong', {}, you(u)), h('span', { class: 't2-pts' }, h('b', {}, String(s[u].total)), over ? ' điểm' : ' điểm nếu dừng lúc này'),
      h('div', { class: 'pa-pile' }, P.COLOR.map((_, k) => { const cs = v.piles[u].filter((x) => P.col(x) === k); return cs.length ? h('div', { class: `pa-col${s[u].flip[k] ? ' flip' : ''}`, title: s[u].flip[k] ? 'Nhiều nhất màu này: mỗi lá tính 1 điểm' : null }, cs.map((x) => pc(x))) : null; }), !v.piles[u].length && note('Chưa phải lấy lá nào')));
    return [h('div', { class: 'xd-table' }, ...say(hint, v.left !== null && !keep && !over ? `Lượt cuối: Còn ${v.left} lần đánh.` : over ? null : `Chồng rút còn ${v.deck} lá.`),
      h('div', { class: 'pa-line' }, h('span', { class: 'pa-end' }, 'Đầu đoàn'), v.line.map((x) => pc(x, { cls: got.includes(x) ? 'hot' : c !== undefined ? 'dim' : '' })), h('span', { class: 'pa-end' }, 'Cuối đoàn')),
      v.last && note(`${you(v.last.u)} vừa đánh ${P.cardName(v.last.c)}${v.last.got.length ? `, lấy ${v.last.got.length} lá` : ''}.`)),
    v.hand && !over && h('div', { class: 'xd-table' }, h('div', { class: 'nc-hand' }, v.hand.map((x) => pc(x, { onclick: my ? (keep ? flip(x, 2) : one(x)) : null, cls: onOff(x) }))),
      my && btn(keep ? `Bỏ ${sel.length}/2 lá` : got.length ? `Đánh và lấy ${got.length} lá` : 'Đánh lá này', () => go(keep ? { kind: 'drop', cards: sel } : { kind: 'play', c }), 'primary', keep ? sel.length !== 2 : c === undefined)),
    h('div', { class: 'xd-table' }, all(v).slice().reverse().map(pile), note('Ai có nhiều lá nhất ở một màu thì các lá màu đó chỉ tính 1 điểm mỗi lá.'))];
  }

  // ---------- Đi săn ảnh ----------
  const beast = (k, aria) => pic('beast', aria ?? A.ANIMAL[k], BEAST[k] ?? '', 48);
  function safari(v, me, over) {
    const my = !!me?.waiting, c = sel[0]; fresh(`saf${v.no}${v.turn}${v.hand?.length}`);
    const none = v.left.every((n) => !n), w = A.worth(v.stacks), l = v.last;
    const hint = over ? 'Hết ván.' : !my ? `Chờ ${name(v.turn)}...` : c === undefined ? 'Chọn một lá trên tay để đặt giá cho con thú đó.' : none ? 'Hết thú để lấy. Đặt lá này xuống.' : `Đặt ${A.num(c)} lên ${A.ANIMAL[A.kindOf(c)]}, rồi bạn lấy con nào?`;
    return [h('div', { class: 'xd-table' }, ...say(hint, `Vòng ${v.no}/${v.rounds}. Lá trên cùng là giá của mỗi con. Con nào đủ 6 lá thì hết vòng.`),
      h('div', { class: 'sa-row' }, A.ANIMAL.map((n, k) => { const st = v.stacks[k], take = my && c !== undefined && v.left[k] > 0; return h('div', { class: `sa-col${c !== undefined && A.kindOf(c) === k ? ' aim' : ''}` }, beast(k), h('small', {}, n), h('b', { class: 'sa-now', style: `--n:${SAF[k]}` }, st.length ? String(w[k]) : '-'), h('span', { class: 'sa-old' }, st.slice(0, -1).map((x) => A.num(x)).join(' ') || ' '), h('span', { class: 'sa-dots', 'aria-label': `${st.length} trên 6 lá` }, Array.from({ length: 6 }, (_, i) => h('i', { class: i < st.length ? 'on' : '' }))),
        take ? btn(`Lấy (${v.left[k]})`, () => go({ kind: 'play', c, take: k }), 'primary') : h('span', { class: 'xd-note' }, `còn ${v.left[k]}`)); })),
      l && !v.stacks.some((s) => s.length) && note(`Vòng trước: ${v.seats.map((u) => `${you(u)} được ${l.gain[u]}`).join(', ')}.`)),
    v.hand && !over && h('div', { class: 'xd-table' }, h('div', { class: 'nc-hand' }, v.hand.map((x) => { const k = A.kindOf(x), b = nc(A.num(x), ['', SAF[k]], { onclick: my ? one(x) : null, cls: onOff(x, 'sa'), aria: `${A.num(x)} ${A.ANIMAL[k]}` }); b.append(beast(k, '')); return b; })),
      my && none && btn('Đặt xuống', () => go({ kind: 'play', c, take: null }), 'primary', c === undefined)),
    h('div', { class: 'xd-table' }, all(v).slice().reverse().map((u) => { const mine = over && l ? l.mine[u] : v.mine[u], ww = over && l ? l.worth : w; return h('div', { class: `t2-seat wide${v.turn === u && !over ? ' turn' : ''}` }, h('strong', {}, you(u)), pts(v.scores[u]), h('div', { class: 'sa-mine' }, mine.map((n, k) => (n ? h('span', {}, beast(k), ` x${n}`) : null)), !mine.some(Boolean) && note('chưa có con nào')), !over && note(`Theo giá hiện tại: ${mine.reduce((s, n, k) => s + n * ww[k], 0)} điểm`)); }))];
  }

  // ---------- Về nhì mới thắng ----------
  const sc = (c, o = {}) => (c > 47 ? nc(Z.num(c), ['star', BLACK], { ...o, cls: `${o.cls ?? ''} jest`, aria: `${Z.num(c)}, lá Hề` }) : nc(Z.num(c), SEC[Z.suitOf(c)] ?? SEC[0], { ...o, aria: Z.cardName(c) }));
  function second(v, me, over) {
    const my = !!me?.waiting, c = sel[0]; fresh(`sec${v.no}${v.hand?.length}${v.table.length}`);
    const t = v.table.length ? v.table : v.trick?.cards ?? [], s = Z.leadSuit(v.table), sum = (p) => p.reduce((n, x) => n + Z.num(x), 0);
    const hint = over ? 'Hết ván.' : !my ? `Chờ ${name(v.turn)}...` : v.table.length ? (s === null ? 'Lá Hề mở lượt. Lá thường tiếp theo sẽ định màu.' : `Ra lá màu ${Z.SUIT[s]}${v.hand.some((x) => Z.suitOf(x) === s) ? '' : '. Bạn không có nên ra lá nào cũng được'}.`) : 'Bạn đánh trước.';
    return [h('div', { class: 'xd-table' }, ...say(hint, `Vòng ${v.no}. Lá lớn thứ hai cùng màu thắng lượt. Ai vượt ${v.goal} điểm thì không thắng được nữa.`),
      v.last && !v.table.length && v.seats.every((u) => !v.piles[u].length) && note(`Vòng trước: ${v.seats.map((u) => `${you(u)} ${v.last.gain[u] >= 0 ? '+' : ''}${v.last.gain[u]}`).join(', ')}.`),
      t.length ? trickRow(t, v.table.length ? null : v.trick?.w, (x) => sc(x)) : null, !v.table.length && v.trick && note(`${you(v.trick.w)} về nhì, lấy ${v.trick.got.map(Z.num).join(', ')}.`)),
    v.hand && !over && h('div', { class: 'xd-table' }, h('div', { class: 'nc-hand' }, v.hand.map((x) => { const can = my && v.can.includes(x); return sc(x, { onclick: can ? one(x) : null, cls: onOff(x, my && !can ? 'dim' : '') }); })), my && btn('Đánh lá này', () => go({ kind: 'play', c }), 'primary', c === undefined)),
    h('div', { class: 'xd-table' }, all(v).slice().reverse().map((u) => { const p = over && v.last ? v.last.piles[u] : v.piles[u]; return h('div', { class: `t2-seat wide${v.turn === u && !over ? ' turn' : ''}` }, h('strong', {}, you(u)), h('span', { class: `t2-pts${v.scores[u] > v.goal ? ' bad' : ''}` }, h('b', {}, String(v.scores[u])), v.scores[u] > v.goal ? ' điểm, đã vượt ngưỡng' : ' điểm'), h('div', { class: 'nc-row' }, p.map((x) => sc(x)), p.length ? h('span', { class: 't2-sum' }, `= ${sum(p)}`) : note('chưa lấy lá nào'))); }), note('Hai lá trùng số trước mặt một người thì bỏ cả hai.'))];
  }

  // ---------- Chín mươi chín ----------
  const SU = ['♠ Bích', '♣ Chuồn', '♦ Rô', '♥ Cơ'];
  function ninety(v, me, over) {
    const my = !!me?.waiting, bidding = v.phase === 'bid', c = sel[0]; fresh(`nin${v.no}${v.phase}${v.hand?.length}${v.table.length}`);
    const t = v.table.length ? v.table : v.trick?.cards ?? [], l = v.last, n = N.bidOf(sel), mine = v.bid && N.bidOf(v.bid), bid = (offer) => () => go({ kind: 'bid', cards: sel, offer });
    const hint = over ? 'Hết ván.' : bidding ? (my ? 'Úp 3 lá để đặt cược số lượt bạn sẽ ăn. ♣ là 3, ♥ là 2, ♠ là 1, ♦ là 0.' : `Chờ ${v.seats.filter((u) => !v.ready.includes(u)).map(name).join(', ')} đặt cược...`) : !my ? `Chờ ${name(v.turn)}...` : v.table.length ? `Ra lá ${SU[suit(v.table[0].c)]}, không có thì ra lá nào cũng được.` : 'Bạn đánh trước.';
    const p = v.prem, small = (cs) => h('div', { class: 'hand small static' }, cs.map((x) => cardEl(x)));
    return [h('div', { class: 'xd-table' }, ...say(hint, `Ván bài ${v.no}. ${v.trump === null ? 'Không có chất chủ' : `Chất chủ: ${SU[v.trump]}`}.`),
      h('div', { class: 't2-seats' }, all(v).map((u) => seat(v, u, over, pts(v.scores[u], v.goal), note(bidding ? (v.ready.includes(u) ? 'đã đặt cược' : 'đang chọn') : `ăn ${v.won[u]} lượt${u === uid && v.bid ? `, cược ${mine}` : p?.u === u ? `, cược ${N.bidOf(p.cards)}` : ''}`)))),
      p && h('div', {}, note(`${you(p.u)} ${p.kind === 'reveal' ? 'ngửa cả cược lẫn bài, thưởng 60' : 'ngửa cược, thưởng 30'}:`), small(p.cards), p.hand && p.u !== uid && small(p.hand)),
      l && bidding && note(`Ván trước: ${v.seats.map((u) => `${you(u)} ăn ${l.won[u]}${l.bids[u] ? `, cược ${N.bidOf(l.bids[u])}` : ''}${l.ok.includes(u) ? ', đúng' : ', trật'}, +${l.gain[u]}`).join('. ')}.`),
      t.length ? trickRow(t, v.table.length ? null : v.trick?.w, (x) => cardEl(x)) : null),
    v.hand && !over && h('div', { class: 'xd-table' }, h('div', { class: 'hand' }, v.hand.map((x) => { const can = my && (bidding || v.can.includes(x)); return cardEl(x, { sel: sel.includes(x), onclick: can ? (bidding ? flip(x, 3) : one(x)) : null }); })),
      my && (bidding ? [btn(sel.length === 3 ? `Cược ăn ${n} lượt${v.tricks === 10 && !n ? ' hoặc 10 lượt' : ''}` : `Chọn ${sel.length}/3 lá`, bid(null), 'primary', sel.length !== 3), sel.length === 3 && h('div', { class: 'dl-acts' }, btn('Ngửa cược, thưởng 30', bid('declare')), btn('Ngửa cả bài, thưởng 60', bid('reveal')))] : btn('Đánh lá này', () => go({ kind: 'play', c }), 'primary', c === undefined)),
      v.bid && !bidding && h('div', {}, note(`Ba lá cược của bạn: ăn đúng ${mine} lượt${v.tricks === 10 && !mine ? ' hoặc 10 lượt' : ''}.`), small(v.bid)))];
  }

  // ---------- Chín lá cờ ----------
  const TAC = { 60: 'Tướng', 61: 'Tướng', 62: '8?', 63: '1-3', 64: 'Mù', 65: 'Bùn', 66: 'Dò', 67: 'Dời', 68: 'Bỏ', 69: 'Kéo' };
  const lc = (c, o = {}) => (c > 59 ? nc(TAC[c] ?? '?', ['flag', BLACK], { ...o, cls: `${o.cls ?? ''} tac`, aria: `${L.TACTIC[c]?.[0]}: ${L.TACTIC[c]?.[1]}` }) : nc(L.num(c), LINE[L.col(c)] ?? LINE[0], { ...o, aria: L.cardName(c) }));
  function flags(v, me, over) {
    const my = !!me?.waiting, self = v.hand ? uid : v.seats[0], foe = v.seats.find((u) => u !== self), play = my && v.phase === 'play'; fresh(`fl${v.phase}${v.turn}${v.deck}${v.tdeck}${v.hand?.length}`);
    const c = v.phase === 'scout' ? undefined : sel[0], src = sel[1], x = sel[2], guile = c >= 67; // sel: card, flag it is taken from, card taken
    const side = c === 67 ? self : foe, canSrc = (f, y) => play && guile && !v.flags[f].owner && (c !== 69 || y < 60), needSpot = play && c !== undefined && c !== 66 && (!guile || (x !== undefined && c !== 68));
    const okFlag = (f) => { const F1 = v.flags[f]; if (!needSpot) return false; if (c === 64) return !F1.owner && !F1.fog; if (c === 65) return !F1.owner && !F1.mud; return v.room[f] && !(c === 67 && f === src); };
    const put = (f) => () => go(guile ? { kind: 'play', c, from: src, x, to: f } : { kind: 'play', c, f });
    const mini = (f, u) => h('div', { class: `lc-side${u === self ? ' me' : ''}` }, v.flags[f].side[u].map((y) => lc(y, { cls: `mini${src === f && x === y ? ' sel' : ''}`, onclick: u === side && canSrc(f, y) ? () => { if (c === 68) return go({ kind: 'play', c, from: f, x: y }); sel = [c, f, y]; render(); } : null })));
    const col = (f) => { const F1 = v.flags[f], ok = okFlag(f), o = F1.owner; return h('div', { class: `lc-col${o ? (o === self ? ' mine' : ' lost') : ''}` }, mini(f, foe), h(ok ? 'button' : 'span', { class: `lc-flag${ok ? ' aim' : ''}`, onclick: ok ? put(f) : null, 'aria-label': `Cờ ${f + 1}${o ? `, ${you(o)} đã chiếm` : ''}${F1.fog ? ', Sương mù' : ''}${F1.mud ? ', Bùn lầy' : ''}` }, pic('lc-pic', '', ART.flag), h('small', {}, F1.fog || F1.mud ? [F1.fog && 'Mù', F1.mud && 'Bùn'].filter(Boolean).join(' ') : String(f + 1))), mini(f, self)); };
    const cnt = (u) => v.flags.filter((F1) => F1.owner === u).length;
    const hint = over ? 'Hết ván.' : !my ? `Chờ ${name(v.turn)}...` : v.phase === 'draw' ? 'Rút một lá từ chồng nào?' : v.phase === 'scout' ? `Chọn ${v.back} lá để trả, lá trả sau nằm trên cùng.` : c === undefined ? (v.spots.length ? 'Chọn một lá, rồi chạm vào lá cờ muốn đặt.' : 'Không còn chỗ đặt quân. Bạn được bỏ lượt.')
      : c === 66 ? 'Trinh sát: chọn 3 lá rút từ chồng nào.' : guile && x === undefined ? `${L.TACTIC[c][0]}: chạm một lá ${c === 67 ? 'của bạn' : 'của đối thủ'} trên bàn.` : guile ? 'Chạm lá cờ muốn chuyển tới.' : 'Chạm vào lá cờ đang sáng.';
    const k3 = Math.min(3, v.deck + v.tdeck);
    return [h('div', { class: 'xd-table lc-game' }, h('div', { class: 't2-seats' }, [foe, self].map((u) => seat(v, u, over, h('span', { class: 't2-pts' }, h('b', {}, String(cnt(u))), ' cờ'), note(`${v.counts[u]} lá trên tay${v.tac ? `, đã dùng ${v.used[u].length} mưu kế` : ''}`)))), ...say(hint, over ? null : 'Chiếm 3 cờ liền nhau hoặc 5 cờ bất kỳ là thắng.'),
      h('div', { class: 'lc-board' }, v.flags.map((_, f) => col(f))), note(`Còn ${v.deck} lá quân${v.tac ? `, ${v.tdeck} mưu kế` : ''}. Hàng dưới là ${v.hand ? 'của bạn' : `của ${name(self)}`}.`), v.lost.length > 0 && h('div', { class: 'nc-row' }, note('Đã bỏ:'), v.lost.map((y) => lc(y, { cls: 'mini' })))),
    v.hand && !over && h('div', { class: 'xd-table' }, h('div', { class: 'nc-hand' }, v.hand.map((y) => { const can = my && (v.phase === 'scout' || (v.phase === 'play' && (y < 60 ? v.spots.length > 0 : v.ok.includes(y)))); return lc(y, { onclick: can ? (v.phase === 'scout' ? flip(y, v.back) : one(y)) : null, cls: (v.phase === 'scout' ? sel.includes(y) : c === y) ? 'sel' : play && !can ? 'dim' : '' }); })),
      c > 59 && note(`${L.TACTIC[c][0]}: ${L.TACTIC[c][1]}.`),
      my && h('div', { class: 'dl-acts' }, v.phase === 'draw' ? [btn(`Lá quân (${v.deck})`, () => go({ kind: 'draw', from: 'troop' }), 'primary'), btn(`Mưu kế (${v.tdeck})`, () => go({ kind: 'draw', from: 'tactic' }))] : v.phase === 'scout' ? btn(`Trả ${sel.length}/${v.back} lá`, () => go({ kind: 'back', cards: sel }), 'primary', sel.length !== v.back)
        : c === 66 ? Array.from({ length: k3 + 1 }, (_, t) => t).filter((t) => t <= v.tdeck && k3 - t <= v.deck).map((t) => btn(`${k3 - t} quân, ${t} mưu kế`, () => go({ kind: 'play', c, from: [...Array(k3 - t).fill('troop'), ...Array(t).fill('tactic')] }), 'primary')) : [c === 67 && x !== undefined && btn('Bỏ hẳn lá đó', () => go({ kind: 'play', c, from: src, x, to: null })), !v.spots.length && btn('Bỏ lượt', () => go({ kind: 'pass' }), 'primary')])),
    h('details', { class: 'xd-table' }, h('summary', {}, 'Đội hình từ mạnh tới yếu'), h('ol', { class: 't2-rank' }, [['Dãy cùng màu', [23, 24, 25]], ['Cùng số', [7, 17, 37]], ['Cùng màu', [41, 43, 48]], ['Dãy số', [3, 14, 25]], ['Rời, so tổng', [52, 7, 21]]].map(([t, cs]) => h('li', {}, h('span', {}, t), cs.map((y) => lc(y, { cls: 'mini' }))))))];
  }

  // ---------- shared by the two shedding games ----------
  let hintAt = 0;
  const shed = (v, draw, combo, over) => (v.top ? h('div', { class: 't2-top' }, note(`${you(v.top.u)} đang giữ lượt: ${combo(v.top.c)}`), h('div', { class: 'nc-row' }, v.top.cards.map((c) => draw(c))), v.log.length > 1 && note(`Trước đó: ${v.log.slice(0, -1).slice(-4).map((e) => `${you(e.u)} ${combo(e.c)}`).join(', ')}.`)) : !over && note(`${you(v.turn)} mở lượt mới.`));
  const suggest = (list) => btn('Gợi ý', () => { if (!list.length) return; sel = list[hintAt++ % list.length].cards; render(); }, '', !list.length);

  // ---------- Bom hoàng gia ----------
  const hc = (c, o = {}) => (c > 44 ? nc(G.rankName(G.rk(c)), ['star', BLACK], { ...o, cls: `${o.cls ?? ''} jest`, aria: `${G.rankName(G.rk(c))}, thay được lá khác` }) : nc(G.rk(c), HAG[G.st(c)] ?? HAG[0], { ...o, aria: `${G.rk(c)} ${G.SUIT[G.st(c)]}` }));
  function haggis(v, me, over) {
    const my = !!me?.waiting, gift = v.phase === 'gift'; fresh(`hag${v.no}${v.phase}${v.hand?.length}${v.turn}${v.log.length}`);
    const cs = sel.filter((c) => v.hand?.includes(c)), ways = my && cs.length ? G.read(cs, v.suits).filter((x) => G.beats(x, v.top?.c)).reverse() : [], l = v.last, start = !v.pot && v.seats.every((u) => !v.played[u]);
    const hint = over ? 'Hết ván.' : gift ? (my ? 'Bạn thắng lượt bằng bom. Các lá trong lượt về tay ai?' : `Chờ ${name(v.turn)} chọn người nhận bài...`) : !my ? `Chờ ${name(v.turn)}...` : v.top ? `Đánh ${G.comboName(v.top.c).startsWith('bom') ? 'bom lớn hơn' : 'bộ cùng kiểu lớn hơn'}, hoặc bỏ.` : 'Bạn mở lượt. Chọn các lá thành một bộ.';
    const cd = (c, o) => hc(c, o);
    return [h('div', { class: 'xd-table' }, h('div', { class: 't2-seats' }, all(v).map((u) => seat(v, u, over, pts(v.scores[u], v.goal > 1 ? v.goal : 0), note(v.out.includes(u) ? `hết bài thứ ${v.out.indexOf(u) + 1}` : `${v.counts[u]} lá${v.bets[u] ? `, cược ${v.bets[u]}` : ''}`), h('div', { class: 'nc-row' }, v.court[u].map((c) => hc(c, { cls: 'mini' })))))), ...say(hint, `Vòng ${v.no}. J, Q, K của ai cũng ngửa và thay được lá khác khi đi cùng lá thường.`),
      l && start && note(`Vòng trước: ${v.seats.map((u) => `${you(u)} +${l.part[u].left + l.part[u].cards + l.part[u].bet}`).join(', ')}.`), shed(v, cd, G.comboName, over)),
    v.hand && !over && h('div', { class: 'xd-table' },
      my && (gift ? h('div', { class: 'dl-acts' }, others(v).map((u) => btn(name(u), () => go({ kind: 'gift', u }), 'primary'))) : h('div', { class: 'dl-acts' }, ways.length ? ways.slice(0, 3).map((w) => btn(`Đánh ${G.comboName(w)}`, () => go({ kind: 'play', cards: cs, as: w }), 'primary')) : btn(cs.length ? 'Chưa đánh được' : 'Chọn lá để đánh', null, 'primary', true), v.top && btn('Bỏ', () => go({ kind: 'pass' })), suggest(G.plays(v.hand, v.top?.c, v.suits)))),
      h('div', { class: 'nc-hand' }, v.hand.map((c) => hc(c, { onclick: gift ? null : flip(c), cls: onOff(c) }))),
      my && !gift && !v.played[uid] && !v.bets[uid] && h('div', { class: 'dl-acts' }, note('Cược mình hết bài đầu tiên, trật thì đối thủ được điểm:'), G.BETS.map((n) => btn(`Cược ${n}`, () => go({ kind: 'bet', n })))),
      helpBox(['haggis', 'Bom nào ăn bom nào', ladder(G.BOMBS.map((s) => { const b = G.read(s, v.suits).find((x) => x.t === 'bomb'); return { name: G.comboName(b), cards: s, now: G.plays(v.hand, null, v.suits).some((p) => p.c.t === 'bomb' && p.c.r === b.r) && 'bạn đang có' }; }), (c) => hc(c, { cls: 'mini' }),
        'Bom ăn mọi bộ khác. Dòng trên ăn dòng dưới. Bộ thường thì phải cùng kiểu, cùng số lá, lá lớn hơn ăn.')]))];
  }

  // ---------- Rồng Phượng ----------
  const SP = { 52: ['sparrow', '#8a5a26', '1'], 53: ['dog', GREY, ''], 54: ['phoenix', '#c2410c', ''], 55: ['dragon', '#15703f', ''] };
  const tc = (c, o = {}) => { const s = SP[c]; if (!s) return cardEl(c, { sel: o.sel, onclick: o.onclick }); const b = nc(s[2] || T.cardName(c), [s[0], s[1]], { onclick: o.onclick, cls: `sp ${o.sel ? 'sel' : ''}`, aria: T.cardName(c) }); return b; };
  let wish = 0;
  function tichu(v, me, over) {
    const my = !!me?.waiting, i = v.seats.indexOf(uid), P1 = v.phase, cs = sel.filter((c) => v.hand?.includes(c)); fresh(`ti${v.no}${P1}${v.hand?.length}`);
    const mateU = v.hand ? v.seats[(i + 2) % 4] : null, order = v.hand ? [1, 2, 3].map((d) => v.seats[(i + d) % 4]) : v.seats;
    const combo = cs.length ? T.onto(cs, v.top?.c) : null, live = P1 === 'play' && !over && v.hand && !v.out.includes(uid), okPlay = live && combo && T.beats(combo, v.top?.c) && !(combo.t === 'dog' && v.top), cut = !my && okPlay && combo.t === 'bomb' && v.top;
    const l = v.last, team = (t) => v.seats.filter((_, k) => k % 2 === t).map(you).join(' và ');
    const role = (u) => (u === mateU ? 'đồng đội' : v.hand ? 'đối thủ' : `đội ${(v.seats.indexOf(u) % 2) + 1}`);
    const hint = over ? 'Hết ván.' : P1 === 'grand' ? (my ? 'Bạn mới thấy 8 lá. Dám hô Tichu lớn không?' : 'Chờ mọi người quyết định Tichu lớn...') : P1 === 'give' ? (my ? `Chọn 3 lá để đưa, theo thứ tự: ${order.map(name).join(', ')}.` : 'Chờ mọi người đưa bài...') : P1 === 'dragon' ? (my ? 'Rồng thắng lượt. Tặng các lá này cho đối thủ nào?' : `Chờ ${name(v.turn)} tặng bài...`)
      : !v.hand || !live ? `${you(v.turn)} đang đánh.` : !my ? `Chờ ${name(v.turn)}... Có bom thì bạn chen ngang được.` : v.must ? `Bạn phải đánh lá ${T.rankName(v.wish)} theo điều ước.` : v.top ? 'Đánh bộ cùng kiểu, cùng số lá, lớn hơn. Hoặc bỏ.' : 'Bạn mở lượt.';
    const call = (u) => (v.call[u] === 'grand' ? ', Tichu lớn' : v.call[u] === 'small' ? ', Tichu' : '');
    const bird = cs.includes(T.BIRD);
    const playIt = () => { const w = bird && wish ? { wish } : {}; wish = 0; go({ kind: 'play', cards: cs, ...w }); };
    return [h('div', { class: 'xd-table' }, h('div', { class: 't2-score' }, h('span', {}, h('b', {}, String(v.score[0])), ` ${team(0)}`), h('span', {}, h('b', {}, String(v.score[1])), ` ${team(1)}`), note(v.goal ? `tới ${v.goal}` : 'một vòng')),
      h('div', { class: 't2-seats' }, (v.hand ? order : v.seats).map((u) => seat(v, u, over, note(role(u)), note(v.out.includes(u) ? `hết bài thứ ${v.out.indexOf(u) + 1}` : `${v.counts[u]} lá${call(u)}${v.ready.includes(u) ? ', đã đưa bài' : ''}`)))),
      ...say(hint, v.wish ? `Điều ước đang treo: lá ${T.rankName(v.wish)}.` : null),
      l && P1 === 'grand' && note(`Vòng trước: ${l.two ? 'về nhất nhì, 200 điểm. ' : ''}${[0, 1].map((t) => `${team(t)} ${l.pts[t] + l.bonus[t] >= 0 ? '+' : ''}${l.pts[t] + l.bonus[t]}`).join(', ')}.${l.calls.map((c) => ` ${you(c.u)} hô Tichu ${c.ok ? 'thành công' : 'thất bại'}.`).join('')}`), (P1 === 'play' || P1 === 'dragon') && shed(v, (c) => tc(c), T.comboName, over)),
    v.hand && !over && h('div', { class: 'xd-table' },
      my && P1 === 'grand' && h('div', { class: 'dl-acts' }, btn('Không, xem tiếp', () => go({ kind: 'grand', yes: false }), 'primary'), btn('Hô Tichu lớn (200)', () => go({ kind: 'grand', yes: true }))),
      my && P1 === 'give' && [h('div', { class: 'ti-give' }, order.map((u, k) => h('div', {}, cs[k] === undefined ? h('span', { class: 'ti-slot' }, String(k + 1)) : tc(cs[k]), h('small', {}, `${name(u)}${u === mateU ? ' (đồng đội)' : ''}`)))), btn(`Đưa ${cs.length}/3 lá`, () => go({ kind: 'give', cards: cs }), 'primary', cs.length !== 3)],
      my && P1 === 'dragon' && h('div', { class: 'dl-acts' }, [order[0], order[2]].map((u) => btn(name(u), () => go({ kind: 'dragon', u }), 'primary'))),
      live && h('div', { class: 'dl-acts' }, my ? [btn(okPlay ? `Đánh ${T.comboName(combo)}` : cs.length ? 'Chưa đánh được' : 'Chọn lá để đánh', playIt, 'primary', !okPlay), v.top && !v.must && btn('Bỏ', () => go({ kind: 'pass' })), suggest((v.must ? T.plays(v.hand, v.top?.c).filter((p) => p.cards.some((c) => c < 52 && T.rk(c) === v.wish)) : T.plays(v.hand, v.top?.c)))] : cut && btn(`Chen ngang: ${T.comboName(combo)}`, playIt, 'primary')),
      my && live && bird && h('label', { class: 'ti-wish' }, 'Chim Sẻ được ước một lá: ', h('select', { onchange: (e) => { wish = Number(e.target.value); } }, h('option', { value: 0 }, 'không ước'), Array.from({ length: 13 }, (_, k) => 14 - k).map((r) => h('option', { value: r, selected: wish === r }, T.rankName(r))))),
      h('div', { class: 'hand' }, v.hand.map((c) => tc(c, { sel: cs.includes(c), onclick: P1 === 'give' ? (my ? flip(c, 3) : null) : live ? flip(c) : null }))),
      v.got && !v.played[uid] && P1 === 'play' && note(`Bạn được đưa: ${v.got.map((e) => `${T.cardName(e.c)} từ ${name(e.u)}`).join(', ')}.`),
      (live || P1 === 'give') && !v.played[uid] && !v.call[uid] && btn('Hô Tichu: mình sẽ hết bài đầu tiên (100 điểm)', () => send({ kind: 'tichu' })),
      helpBox(['tichu', 'Bài nào ăn bài nào', h('div', {}, ladder([['sảnh cùng chất 6 lá', 'bom dài hơn ăn bom ngắn hơn'], ['sảnh cùng chất 5 lá', 'cùng số lá thì so lá lớn nhất'], ['tứ quý', 'bom nhỏ nhất, vẫn ăn mọi bộ thường']].map(([n, t], k) => ({ name: n, note: t, cards: T.BOMBS[k] })), (c) => tc(c), 'Bom: dòng trên ăn dòng dưới, bom ăn mọi bộ khác.'),
        ladder([{ name: 'một lá', cards: T.SINGLES, note: 'Rồng lớn nhất, rồi Phượng, A, K tới 2, Chim Sẻ nhỏ nhất. Phượng hơn lá đang nằm nửa bậc nên không ăn được Rồng.' }], (c) => tc(c), 'Bộ thường: cùng kiểu, cùng số lá, lá lớn hơn ăn.'))]))];
  }

  // ---------- Xếp số ----------
  let draft = null, dkey = '';
  const tileEl = (t, { onclick, cls = '' } = {}) => h(onclick ? 'button' : 'span', { class: `rt-tile ${cls}`, style: `--n:${X.joker(t) ? '#7a3aa8' : TILE[X.col(t)] ?? BLACK}`, onclick, 'aria-label': X.joker(t) ? 'Joker' : `${X.num(t)} ${X.COLOR[X.col(t)]}`, 'aria-pressed': onclick ? String(cls.includes('sel')) : null, role: onclick ? null : 'img' }, X.joker(t) ? pic('rt-j', '', ART.star) : h('b', {}, String(X.num(t))));
  function rummi(v, me, over) {
    const my = !!me?.waiting, key = `ru${v.no}${v.turn}${v.pool}${v.table.length}${v.hand?.length}`; fresh(key);
    if (dkey !== key) { dkey = key; draft = null; }
    const tb = (my && draft) || v.table, before = new Set(v.table.flat()), placed = tb.flat().filter((t) => !before.has(t)), hand = (v.hand ?? []).filter((t) => !placed.includes(t)), j = my && draft ? X.judge(v.table, v.hand, v.open[uid], tb) : null, bad = typeof j === 'string';
    const lift = () => tb.map((s) => s.filter((t) => !sel.includes(t)));
    const into = (i) => () => { const d = lift(), s = [...(d[i] ?? []), ...sel], c = X.check(s); d[i] = c ? c.tiles : s; draft = d.filter((x) => x.length); sel = []; render(); };
    const back = () => { draft = lift().filter((s) => s.length); sel = []; render(); };
    const mineSel = sel.length > 0 && sel.every((t) => placed.includes(t)), moved = new Set(v.move?.used ?? []);
    const hint = over ? 'Hết ván.' : !my ? `Chờ ${name(v.turn)}...` : sel.length ? 'Chạm "Thêm vào đây" ở một bộ, hoặc "Thành bộ mới".' : v.open[uid] ? 'Chạm quân trên tay hoặc trên bàn để xếp lại. Cuối lượt mọi bộ phải hợp lệ.' : 'Lần đầu phải đặt các bộ mới có tổng từ 30 điểm, chỉ dùng quân trên tay.';
    const l = v.last;
    return [h('div', { class: 'xd-table' }, h('div', { class: 't2-seats' }, all(v).map((u) => seat(v, u, over, h('span', { class: 't2-pts' }, h('b', {}, String(v.counts[u])), ' quân'), note(`${v.open[u] ? 'đã mở bài' : 'chưa mở bài'}${v.rounds > 1 || over ? `, ${v.scores[u]} điểm` : ''}`)))), ...say(hint, `${v.rounds > 1 ? `Ván bài ${v.no}/${v.rounds}. ` : ''}Còn ${v.pool} quân để rút.`), l && !v.table.length && !over && note(`Ván trước: ${you(l.w)} thắng, được ${l.gain[l.w]} điểm.`),
      h('div', { class: 'ru-table' }, tb.map((s, i) => { const c = X.check(s); return h('div', { class: `ru-set${c ? '' : ' bad'}` }, h('div', { class: 'ru-tiles' }, s.map((t) => tileEl(t, { onclick: my ? flip(t) : null, cls: `${sel.includes(t) ? 'sel' : ''}${placed.includes(t) ? ' new' : !my && moved.has(t) ? ' new' : ''}` }))), my && sel.length > 0 && !sel.every((t) => s.includes(t)) && btn('Thêm vào đây', into(i))); }), !tb.length && note('Chưa có bộ nào trên bàn.')),
      over && l && h('div', {}, v.seats.filter((u) => l.hands[u]?.length).map((u) => h('div', {}, note(`${you(u)} còn ${X.worth(l.hands[u])} điểm trên tay:`), h('div', { class: 'ru-tiles' }, l.hands[u].map((t) => tileEl(t))))))),
    v.hand && !over && h('div', { class: 'xd-table' }, my && h('div', { class: 'dl-acts' }, sel.length > 0 && btn('Thành bộ mới', into(tb.length), 'primary'), mineSel && btn('Lấy về tay', back),
      !sel.length && btn(placed.length ? `Đánh ${placed.length} quân` : 'Chưa đặt quân nào', () => { const table = draft; draft = null; go({ kind: 'lay', table }); }, 'primary', !j || bad), draft && !sel.length && btn('Làm lại', () => { draft = null; render(); }), !draft && !sel.length && btn(v.pool ? 'Rút một quân' : 'Bỏ lượt', () => go({ kind: 'draw' }))),
      bad && !sel.length && placed.length > 0 && h('p', { class: 'xd-note bad' }, `${j}.`), h('div', { class: 'ru-tiles hand2' }, hand.map((t) => tileEl(t, { onclick: my ? flip(t) : null, cls: sel.includes(t) ? 'sel' : '' }))))];
  }
  return { fox, parade, safari, second, ninety, flags, haggis, tichu, rummi };
}
