// Họa sĩ giả danh screen: one shared sheet, each painter in their own colour.
import { h, coach, toast } from '../../ui.js';
import { play as sound } from '../../fx.js';
import { onDraw, padBox } from './pad.js';
import { pack, unpack, COLORS, WIDTHS, MAX_POINTS, MAX_STROKES } from './relay.js';
import { picture } from './relay-ui.js';

export const TINT = ['#d9363e', '#2f6fed', '#1f9d63', '#d98a00', '#7c4dff', '#0097a7', '#c2185b', '#6d4c41', '#455a64', '#689f38'];

export function fakeartScreen({ you, uid, send, render, round, left }) {
  let list = [], pen = 0, wide = 0, editing = true; // the spy mode: each player's own sheet
  let key = '', pts = null, view = null, sent = false, auto = false;
  const pad = h('canvas', { class: 'pad', width: 1000, height: 750, 'aria-label': 'Bức tranh chung' });
  const word = h('input', { maxlength: 40, autocomplete: 'off', placeholder: 'Từ bí mật là gì?', 'aria-label': 'Từ bạn đoán' });
  const own = () => view?.phase === 'sheet' && editing && view.word != null;
  const tint = (u) => TINT[view.order.indexOf(u) % TINT.length], mine = () => view?.drawer === uid && !sent;
  function paint() {
    const x = pad.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 1000, 750); x.lineCap = x.lineJoin = 'round'; x.lineWidth = 9;
    const go = (p, c) => { x.strokeStyle = c; x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b * 0.75) : x.moveTo(a, b * 0.75))); if (p.length === 1) x.lineTo(p[0][0] + 0.1, p[0][1] * 0.75); x.stroke(); };
    if (view.pair) { for (const s of [...list, ...(pts ? [{ c: pen, w: wide, pts }] : [])]) { x.lineWidth = WIDTHS[s.w]; go(s.pts, COLORS[s.c]); } return; }
    for (const s of view.strokes) go(unpack(s.ink)[0].pts, tint(s.u));
    if (pts && mine()) go(pts, tint(uid));
  }
  const hand = onDraw(pad, { can: () => mine() || (own() && (list.length < MAX_STROKES || (toast('Hình này nhiều nét quá rồi'), false))), start: (p) => { pts = [p]; paint(); }, move: (p) => { if (pts.length < MAX_POINTS) { pts.push(p); paint(); } }, end: () => { if (view.pair && pts) { list.push({ c: pen, w: wide, pts }); pts = null; } render(); } });
  function done() { if (!pts || !mine()) return; hand.stop(); sent = true; sound(['card']); send({ kind: 'stroke', n: view.n, ink: pack([{ c: 0, w: 1, pts }]) }); render(); }
  function hand1() { // spy mode: hand the sheet in
    hand.stop(); if (pts) { list.push({ c: pen, w: wide, pts }); pts = null; }
    if (!list.length) return toast('Hãy vẽ ít nhất một nét');
    editing = false; sound(['card']); send({ kind: 'sheet', ink: pack(list) }); render();
  }
  setInterval(() => { const ms = left(); if (own() && !auto && (list.length || pts) && ms != null && ms < 2500 && ms > 0) { auto = true; hand1(); } }, 400);
  setInterval(() => { const ms = left(); if (!view || auto || !pts || view.phase !== 'draw' || ms == null || ms > 2500 || ms <= 0) return; auto = true; done(); }, 400); // HS8

  const people = (v, tap) => h('div', { class: 'hs-who' }, v.order.map((u) => h(tap && u !== uid ? 'button' : 'div', { class: `hs-p${v.drawer === u ? ' on' : ''}${v.vote === u ? ' picked' : ''}`, 'aria-pressed': tap && u !== uid ? String(v.vote === u) : null, onclick: tap && u !== uid ? () => tap(u) : null },
    h('i', { style: `background:${tint(u)}`, 'aria-hidden': 'true' }), h('span', {}, you(u)), v.phase === 'vote' && v.done.includes(u) ? h('small', {}, 'đã bầu') : null)));
  const secret = (v) => h('div', { class: `hs-word${v.isFake ? ' fake' : ''}` }, h('small', {}, `Chủ đề: ${v.theme}`), h('strong', {}, v.isFake ? 'Bạn là họa sĩ giả danh!' : v.word ?? 'Bạn đang xem'), v.isFake && h('small', {}, 'Bạn không biết từ. Nhìn nét người khác rồi vẽ hùa theo.'));

  const gallery = (v, tap) => h('div', { class: 'hs-gallery' }, v.order.map((u) => h(tap && u !== uid ? 'button' : 'div', { class: `hs-sheet${v.vote === u ? ' picked' : ''}${v.fake === u ? ' spy' : ''}`, onclick: tap && u !== uid ? () => tap(u) : null },
    h('strong', {}, `${you(u)}${v.fake === u ? ' (gián điệp)' : ''}`), h('span', { class: 'hs-pic' }, v.sheets[u] ? picture(v.sheets[u], `Hình ${you(u)} vẽ`) : h('small', {}, 'Không vẽ kịp')),
    h('small', {}, v.votes ? (v.votes[u] ? `bầu ${you(v.votes[u])}` : 'không bầu') : v.done.includes(u) ? 'đã bầu' : 'đang nghĩ'))));
  function spy(v, over) {
    const can = v.order.includes(uid), word = h('div', { class: 'hs-word' }, h('small', {}, 'Từ của bạn'), h('strong', {}, v.word ?? 'Bạn đang xem'), v.word && h('small', {}, 'Có một người nhận từ gần giống. Người đó có thể là bạn.'));
    if (over) return [gallery(v)];
    if (v.phase === 'vote') return [word, coach(!can ? 'Cả nhóm đang bàn và bầu.' : v.vote ? 'Đã bầu. Chờ những người còn lại...' : 'Hình nào lạc quẻ nhất? Bàn nhau rồi chạm hình của người bạn nghi.', can && !v.vote), gallery(v, can && !v.vote ? (u) => { sound(['card']); send({ kind: 'vote', to: u }); } : null)];
    const who = h('div', { class: 'rl-who' }, v.order.map((u) => h('span', { class: v.done.includes(u) ? 'on' : '' }, `${you(u)}${v.done.includes(u) ? ': xong' : ''}`)));
    if (!can) return [coach('Mọi người đang vẽ.', false), who];
    if (!editing) return [word, coach('Đã nộp. Chờ mọi người vẽ xong...', false), who, h('div', { class: 'row' }, h('button', { onclick: () => { editing = true; render(); } }, 'Vẽ tiếp'))];
    return [word, coach('Vẽ từ của bạn. Vẽ vừa đủ để người cùng từ nhận ra, rõ quá thì gián điệp biết đường hùa theo.', true), padBox(pad),
      h('div', { class: 'row tools' }, COLORS.map((c, i) => h('button', { class: `swatch${pen === i ? ' on' : ''}`, style: `background:${c}`, 'aria-pressed': String(pen === i), 'aria-label': i === COLORS.length - 1 ? 'Tẩy (màu trắng)' : `Màu ${i + 1}`, onclick: () => { pen = i; render(); } })),
        ['Nét mảnh', 'Nét vừa', 'Nét to'].map((t, i) => h('button', { class: `chip-btn${wide === i ? ' on' : ''}`, 'aria-pressed': String(wide === i), onclick: () => { wide = i; render(); } }, t))),
      h('div', { class: 'rl-act' }, h('button', { disabled: !list.length, onclick: () => { list.pop(); render(); } }, 'Xóa nét cuối'), h('button', { disabled: !list.length, onclick: () => { list = []; render(); } }, 'Xóa hết'), h('button', { class: 'primary', onclick: hand1 }, 'Nộp hình')), who];
  }

  return function fakeart(v, over) {
    view = v;
    const k = `${round()}.${v.phase}.${v.n}`;
    if (k !== key) { key = k; pts = null; sent = auto = false; hand.stop(); word.value = ''; if (v.phase === 'sheet') { list = []; pen = wide = 0; editing = !v.done.includes(uid); } }
    queueMicrotask(paint);
    if (v.pair) return spy(v, over);
    if (over) return [padBox(pad), people(v), v.votes && h('div', { class: 'box' }, v.order.map((u) => h('div', { class: 'row' }, h('strong', {}, `${you(u)}${u === v.fake ? ' (giả danh)' : ''}`), h('span', { class: 'muted' }, v.votes[u] ? `bầu ${you(v.votes[u])}` : 'không bầu')))), v.guess && h('p', { class: 'muted' }, `Họa sĩ giả danh đoán: ${v.guess}`)];
    if (v.phase === 'draw') return [
      secret(v), coach(mine() ? 'Tới lượt bạn: vẽ đúng một nét. Vẽ rõ quá thì kẻ giả danh đoán ra từ.' : `${you(v.drawer)} đang vẽ. Nét ${v.n + 1}/${v.total}.`, mine()), padBox(pad),
      h('div', { class: 'vb-two hs-act', style: mine() ? null : 'visibility:hidden' }, h('button', { disabled: !pts, onclick: () => { pts = null; render(); } }, 'Vẽ lại nét này'), h('button', { class: 'primary', disabled: !pts, onclick: done }, 'Xong nét này')), people(v)];
    if (v.phase === 'vote') { const can = v.order.includes(uid); return [secret(v), coach(!can ? 'Cả nhóm đang bàn và bầu.' : v.vote ? 'Đã bầu. Chờ những người còn lại...' : 'Bàn nhau rồi chạm tên người bạn nghi là giả danh.', can && !v.vote), people(v, can && !v.vote ? (u) => { sound(['card']); send({ kind: 'vote', to: u }); } : null), padBox(pad)]; }
    return [coach(uid === v.fake ? 'Bạn bị bắt! Đoán trúng từ bí mật thì vẫn thắng.' : `${you(v.fake)} là họa sĩ giả danh và đang đoán từ.`, uid === v.fake),
      uid === v.fake && h('form', { class: 'rl-form', onsubmit: (e) => { e.preventDefault(); if (word.value.trim()) send({ kind: 'guess', text: word.value }); } }, word, h('button', { class: 'primary' }, 'Đoán')), h('p', { class: 'muted' }, `Chủ đề: ${v.theme}`), padBox(pad), people(v)];
  };
}
