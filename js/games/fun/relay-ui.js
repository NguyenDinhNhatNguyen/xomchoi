// Tam sao thất bản screen: a sheet to write or draw on, then each chain opened page by page.
import { h, coach, toast } from '../../ui.js';
import { play as sound } from '../../fx.js';
import { padBox } from './pad.js';
import { pack, unpack, COLORS, WIDTHS, IDEAS, TEXT, MAX_STROKES, MAX_POINTS } from './relay.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, at, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, v); e.append(...kids); return e; };
const line = (pts) => `M${pts.map(([x, y]) => `${x} ${Math.round(y * 0.75)}`).join('L')}${pts.length === 1 ? 'h.1' : ''}`;
export const picture = (ink, label) => el('svg', { viewBox: '0 0 1000 750', role: 'img', 'aria-label': label }, ...unpack(ink).map((s) => el('path', { d: line(s.pts), stroke: COLORS[s.c], 'stroke-width': WIDTHS[s.w] })));

export function relayScreen({ you, uid, send, render, round, left }) {
  let key = '', strokes = [], cur = null, pen = 0, wide = 0, editing = true, sentAuto = false, task = null, step = 0, seen = '';
  const input = h('input', { maxlength: TEXT, autocomplete: 'off', enterkeyhint: 'send' });
  const pad = h('canvas', { class: 'pad', width: 1000, height: 750, 'aria-label': 'Khung vẽ' });
  const at = (e) => { const r = pad.getBoundingClientRect(), c = (v) => Math.round(Math.min(1000, Math.max(0, v * 1000))); return [c((e.clientX - r.left) / r.width), c((e.clientY - r.top) / r.height)]; };
  function paint() {
    const x = pad.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 1000, 750); x.lineCap = x.lineJoin = 'round';
    for (const s of [...strokes, ...(cur ? [cur] : [])]) { x.strokeStyle = COLORS[s.c]; x.lineWidth = WIDTHS[s.w]; x.stroke(new Path2D(line(s.pts))); }
  }
  const move = (e) => { if (e.pointerId !== cur?.id) return; const p = at(e), q = cur.pts.at(-1); if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 7 && cur.pts.length < MAX_POINTS) { cur.pts.push(p); paint(); } };
  const up = (e) => { if (e && e.pointerId !== cur?.id) return; if (cur) { strokes.push({ c: cur.c, w: cur.w, pts: cur.pts }); cur = null; } for (const [k, f] of [['pointermove', move], ['pointerup', up], ['pointercancel', up]]) removeEventListener(k, f); paint(); render(); };
  pad.addEventListener('pointerdown', (e) => {
    if (cur || e.button) return;
    e.preventDefault();
    if (strokes.length >= MAX_STROKES) return toast(`Mỗi hình tối đa ${MAX_STROKES} nét`);
    cur = { c: pen, w: wide, id: e.pointerId, pts: [at(e)] };
    for (const [k, f] of [['pointermove', move], ['pointerup', up], ['pointercancel', up]]) addEventListener(k, f);
    paint();
  });

  const ready = () => (task?.type === 'draw' ? strokes.length > 0 || !!cur : !!input.value.trim());
  function put() {
    if (!ready()) return toast(task.type === 'draw' ? 'Hãy vẽ ít nhất một nét' : 'Gõ một câu trước đã');
    if (cur) { strokes.push({ c: cur.c, w: cur.w, pts: cur.pts }); cur = null; }
    send({ kind: 'put', step, ...(task.type === 'draw' ? { ink: pack(strokes) } : { text: input.value }) });
    sound(['card']); editing = false; render();
  }
  setInterval(() => { // TS7: an unfinished page goes in by itself just before the clock runs out
    const ms = left();
    if (!task || !editing || sentAuto || ms == null || ms > 2500 || ms <= 0 || !ready()) return;
    sentAuto = true; put();
  }, 400);

  const sheet = (e, big) => h('div', { class: `rl-page${big ? ' big' : ''}${e.text ? ' txt' : ''}` },
    e.text ? h('p', {}, e.text) : e.ink ? picture(e.ink, `Hình ${you(e.u)} vẽ`) : h('p', { class: 'muted' }, 'Hết giờ, trang này để trống'));
  const titled = (e, k, big) => h('figure', { class: big ? 'rl-new' : '' }, h('figcaption', {}, h('strong', {}, you(e.u)), ` ${k === 0 ? 'viết' : e.text ? 'đoán' : 'vẽ'}${e.late ? ' (hết giờ, máy điền)' : ''}`), sheet(e, big));
  const roster = (v) => h('div', { class: 'rl-who' }, v.order.map((u) => h('span', { class: v.done.includes(u) ? 'on' : '' }, `${you(u)}${v.done.includes(u) ? ': xong' : ''}`)));

  function make(v, me) {
    const t = me?.view, sent = !editing;
    const head = h('p', { class: 'rl-step' }, `Trang ${v.step + 1}/${v.steps}`);
    if (!t) return [head, coach('Mọi người đang viết và vẽ. Lát nữa mở chuỗi thì bạn cũng xem được.', false), roster(v)];
    if (sent) return [head, coach('Đã gửi. Chờ những người còn lại...', false), roster(v), h('div', { class: 'row' }, h('button', { onclick: () => { editing = true; render(); } }, 'Sửa lại'))];
    input.placeholder = t.type === 'write' ? 'Ví dụ: Con mèo lái xe máy đi chợ' : 'Hình này vẽ gì?'; input.setAttribute('aria-label', t.type === 'write' ? 'Câu của bạn' : 'Câu bạn đoán');
    const form = h('form', { class: 'rl-form', onsubmit: (e) => { e.preventDefault(); put(); } }, input, h('button', { class: 'primary' }, 'Gửi'));
    if (t.type === 'write') return [head, coach('Viết một câu ngộ nghĩnh, vẽ được. Người kế tiếp sẽ vẽ câu này.', true), form,
      h('div', { class: 'row' }, h('button', { onclick: () => { input.value = IDEAS[Math.floor(Math.random() * IDEAS.length)]; } }, 'Gợi ý một câu')), roster(v)];
    if (t.type === 'guess') return [head, coach('Nhìn hình, gõ xem người ta vẽ gì.', true), h('div', { class: 'rl-one' }, sheet(t.see, true)), form, roster(v)];
    queueMicrotask(paint);
    return [head, coach('Vẽ câu này. Đừng viết chữ lên hình.', true), h('p', { class: 'rl-line' }, t.see.text), padBox(pad),
      h('div', { class: 'row tools' }, COLORS.map((c, i) => h('button', { class: `swatch${pen === i ? ' on' : ''}`, style: `background:${c}`, 'aria-pressed': String(pen === i), 'aria-label': i === COLORS.length - 1 ? 'Tẩy (màu trắng)' : `Màu ${i + 1}`, onclick: () => { pen = i; render(); } })),
        ['Nét mảnh', 'Nét vừa', 'Nét to'].map((n, i) => h('button', { class: `chip-btn${wide === i ? ' on' : ''}`, 'aria-pressed': String(wide === i), onclick: () => { wide = i; render(); } }, n))),
      h('div', { class: 'rl-act' }, h('button', { disabled: !strokes.length, onclick: () => { strokes.pop(); render(); } }, 'Xóa nét cuối'), h('button', { disabled: !strokes.length, onclick: () => { strokes = []; render(); } }, 'Xóa hết'),
        h('button', { class: 'primary', onclick: put }, 'Gửi hình')), roster(v)];
  }

  function open(v, isHost) {
    const { c, k } = v.at, owner = v.order[c], mine = owner === uid, now = `${round()}.${c}.${k}`;
    if (now !== seen) { seen = now; sound([k === v.steps - 1 ? 'save' : 'card']); }
    const label = k < v.steps - 1 ? 'Lật trang tiếp' : c < v.order.length - 1 ? 'Sang chuỗi tiếp' : 'Xem tất cả';
    return [
      h('div', { class: 'rl-head' }, h('strong', {}, `Chuỗi của ${mine ? 'bạn' : you(owner)}`), h('span', { class: 'muted' }, `Chuỗi ${c + 1}/${v.order.length}, trang ${k + 1}/${v.steps}`)),
      h('p', { class: 'rl-line' }, `Câu đầu tiên: ${v.first}`),
      h('div', { class: 'rl-pair' }, v.pages.map((e, i) => titled(e, k - v.pages.length + 1 + i, i === v.pages.length - 1)),
        mine || isHost ? h('button', { class: 'primary rl-next', onclick: () => send({ kind: 'next', c, k }) }, label) : h('p', { class: 'muted rl-next' }, `${you(owner)} đang lật trang.`)),
    ];
  }

  // over: the finished game, every chain on its own strip
  return function relay(v, me, over, isHost) {
    const k = `${round()}.${v.phase === 'make' ? v.step : 'x'}`;
    task = !over && v.phase === 'make' ? me?.view ?? null : null; step = v.step;
    if (k !== key) { key = k; strokes = []; cur = null; input.value = ''; sentAuto = false; editing = !v.done?.includes(uid); }
    if (over) return v.chains.map((c, i) => h('section', { class: 'rl-chain' }, h('h3', {}, `Chuỗi của ${v.order[i] === uid ? 'bạn' : you(v.order[i])}`), h('div', { class: 'rl-strip', tabindex: 0, role: 'group', 'aria-label': 'Kéo ngang để xem' }, c.map((e, n) => titled(e, n)))));
    return v.phase === 'make' ? make(v, me) : open(v, isHost);
  };
}
