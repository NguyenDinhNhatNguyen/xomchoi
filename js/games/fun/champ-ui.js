// Nhân vật đấu giải screen: a sheet to draw and name a fighter, then the ring where the room votes.
import { h, coach, toast } from '../../ui.js';
import { play as sound } from '../../fx.js';
import { onDraw, padBox } from './pad.js';
import { pack, COLORS, WIDTHS, MAX_STROKES, MAX_POINTS } from './relay.js';
import { picture } from './relay-ui.js';
import { NAME } from './champ.js';

const IDEAS = ['Bà Năm Tia Chớp', 'Mèo Ú Siêu Cấp', 'Đại Ca Dép Lào', 'Chú Tư Ba Gai', 'Công Chúa Bún Đậu', 'Ninja Bánh Tráng', 'Vịt Lộn Bất Bại', 'Cụ Rùa Tốc Độ', 'Thằng Bảy Mì Gói', 'Siêu Nhân Ốm Nhom', 'Cô Ba Sấm Sét', 'Khổng Lồ Tí Hon'];

export function champScreen({ you, uid, send, render, round, left }) {
  let key = '', list = [], pts = null, pen = 0, wide = 1, editing = true, auto = false, view = null, seen = '';
  const pad = h('canvas', { class: 'pad', width: 1000, height: 750, 'aria-label': 'Khung vẽ nhân vật' });
  const title = h('input', { maxlength: NAME, autocomplete: 'off', placeholder: 'Ví dụ: Bà Năm Tia Chớp', 'aria-label': 'Tên nhân vật' });
  const can = () => view?.phase === 'make' && view.seats.includes(uid) && editing;
  function paint() {
    const x = pad.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 1000, 750); x.lineCap = x.lineJoin = 'round';
    for (const s of [...list, ...(pts ? [{ c: pen, w: wide, pts }] : [])]) {
      x.strokeStyle = COLORS[s.c]; x.lineWidth = WIDTHS[s.w]; x.beginPath(); s.pts.forEach(([a, b], i) => (i ? x.lineTo(a, b * 0.75) : x.moveTo(a, b * 0.75))); if (s.pts.length === 1) x.lineTo(s.pts[0][0] + 0.1, s.pts[0][1] * 0.75); x.stroke();
    }
  }
  const keep = () => { if (pts) list.push({ c: pen, w: wide, pts }); pts = null; };
  const hand = onDraw(pad, {
    can: () => can() && (list.length < MAX_STROKES || (toast('Hình này nhiều nét quá rồi'), false)), start: (p) => { pts = [p]; paint(); },
    move: (p) => { if (pts.length >= MAX_POINTS) { const from = pts.at(-1); keep(); pts = [from]; } pts.push(p); paint(); }, end: () => { keep(); render(); },
  });
  function submit() {
    hand.stop(); keep();
    if (!list.length) return toast('Hãy vẽ ít nhất một nét');
    editing = false; sound(['card']); send({ kind: 'put', n: view.n, ink: pack(list), name: title.value }); render();
  }
  setInterval(() => { const ms = left(); if (can() && !auto && (list.length || pts) && ms != null && ms < 2500 && ms > 0) { auto = true; submit(); } }, 400); // NV8

  const pic = (f) => h('span', { class: 'nv-pic' }, f.ink ? picture(f.ink, f.name) : h('small', {}, 'Không vẽ kịp'));
  const who = (v) => h('div', { class: 'rl-who' }, v.seats.map((u) => h('span', { class: v.done.includes(u) ? 'on' : '' }, `${you(u)}${v.done.includes(u) ? ': xong' : ''}`)));
  const board = (v) => h('div', { class: 'nv-board' }, [...v.seats].sort((a, b) => v.cups[b] - v.cups[a] || v.scores[b] - v.scores[a]).map((u) => h('span', { class: u === uid ? 'on' : '' }, h('strong', {}, you(u)), ` ${v.scores[u]} điểm${v.cups[u] ? `, ${v.cups[u]} cúp` : ''}`)));

  function make(v, me) {
    const t = me?.view, head = v.rounds > 1 && h('p', { class: 'rl-step' }, `Vòng ${v.round}/${v.rounds}`);
    if (!t) return [head, coach('Mọi người đang vẽ nhân vật. Lát nữa lên sàn thì bạn cũng xem được.', false), who(v)];
    const task = t.see ? h('div', { class: 'nv-foe' }, h('div', {}, h('small', {}, 'Nhân vật phải hạ'), h('strong', {}, t.see.name), h('small', {}, 'Bạn không biết danh hiệu của nhân vật này. Nhìn hình mà đoán.')), pic(t.see))
      : t.title ? h('div', { class: 'hs-word' }, h('small', {}, 'Danh hiệu của bạn'), h('strong', {}, t.title), h('small', {}, 'Chỉ mình bạn thấy. Người khác sẽ phải vẽ đối thủ mà không biết danh hiệu này.')) : null;
    if (!editing) return [head, task, coach('Đã nộp. Chờ mọi người vẽ xong...', false), who(v), h('div', { class: 'row' }, h('button', { onclick: () => { editing = true; render(); } }, 'Vẽ tiếp'))];
    queueMicrotask(paint);
    return [head, task, coach(t.see ? 'Vẽ một đối thủ hợp hơn cả nhân vật này.' : t.title ? 'Vẽ một nhân vật xứng với danh hiệu, rồi đặt tên.' : 'Vẽ một nhân vật gì cũng giỏi. Mỗi trận sẽ ra một danh hiệu bất ngờ.', true),
      h('div', { class: 'nv-name' }, title, h('button', { onclick: () => { title.value = IDEAS[Math.floor(Math.random() * IDEAS.length)]; } }, 'Gợi ý tên')), padBox(pad),
      h('div', { class: 'row tools' }, COLORS.map((c, i) => h('button', { class: `swatch${pen === i ? ' on' : ''}`, style: `background:${c}`, 'aria-pressed': String(pen === i), 'aria-label': i === COLORS.length - 1 ? 'Tẩy (màu trắng)' : `Màu ${i + 1}`, onclick: () => { pen = i; render(); } })),
        ['Nét mảnh', 'Nét vừa', 'Nét to'].map((n, i) => h('button', { class: `chip-btn${wide === i ? ' on' : ''}`, 'aria-pressed': String(wide === i), onclick: () => { wide = i; render(); } }, n))),
      h('div', { class: 'rl-act' }, h('button', { disabled: !list.length, onclick: () => { list.pop(); render(); } }, 'Xóa nét cuối'), h('button', { disabled: !list.length, onclick: () => { list = []; render(); } }, 'Xóa hết'), h('button', { class: 'primary', onclick: submit }, 'Nộp nhân vật')), who(v)];
  }

  const stage = (n) => (n == null ? null : n === 2 ? 'Chung kết' : n <= 4 ? 'Bán kết' : `Còn ${n} nhân vật`);
  function ring(v) {
    const { bout: b, verdict: o } = v, voter = v.voters.includes(uid), said = v.done.includes(uid), open = !o && voter && !said;
    if (o && seen !== `${round()}.${v.n}`) { seen = `${round()}.${v.n}`; sound([o.win ? 'save' : 'card']); }
    const side = (k) => h('div', { class: `nv-side ${k}${o?.win === k ? ' win' : o?.win ? ' lost' : ''}` },
      h('small', {}, v.cup ? (k === 'a' ? 'Góc đỏ' : 'Góc xanh') : k === 'a' ? 'Chủ danh hiệu' : 'Kẻ thách đấu'), h('strong', {}, b[k].name), pic(b[k]),
      o ? h('p', {}, h('span', {}, `${you(b[k].u)} vẽ`), h('b', {}, `+${o.pts[k]} điểm`), h('small', {}, Object.keys(o.votes).filter((u) => o.votes[u] === k).map(you).join(', ') || 'không có phiếu'))
        : open ? h('button', { class: 'nv-vote', onclick: () => { sound(['card']); send({ kind: 'vote', n: v.n, to: k }); } }, 'Bầu') : null);
    const text = o ? (o.blank ? 'Có nhân vật không lên sàn kịp.' : o.coin ? `Hòa phiếu. Đồng xu chọn ${b[o.win].name}!` : o.win ? `${b[o.win].name} thắng!` : 'Hòa! Mỗi bên thêm 10 điểm.')
      : open ? 'Ai xứng với danh hiệu này hơn?' : said ? 'Đã bầu. Chờ những người còn lại...' : v.seats.includes(uid) ? 'Nhân vật của bạn đang đấu. Cứ nói giúp nó vài câu!' : 'Cả nhóm đang bầu.';
    return [h('div', { class: 'nv-title' }, h('small', {}, [v.rounds > 1 && `Vòng ${v.round}/${v.rounds}`, stage(b.left), 'Tranh danh hiệu'].filter(Boolean).join(', ')), h('h2', {}, b.title)), coach(text, open), h('div', { class: 'nv-ring' }, side('a'), side('b')), board(v)];
  }

  const gallery = (v) => h('div', { class: 'nv-past' }, v.past.map((p) => h('section', {}, h('h3', {}, p.title), h('div', { class: 'nv-ring' }, ['a', 'b'].map((k) => h('div', { class: `nv-side ${k}${p.win === k ? ' win' : ''}` }, h('strong', {}, p[k].name), pic(p[k]), h('small', {}, `${you(p[k].u)} vẽ, +${p.pts[k]} điểm`)))))));

  return function champ(v, me, over) {
    view = v;
    const k = `${round()}.${v.phase === 'make' ? v.n : 'x'}`;
    if (k !== key) { key = k; hand.stop(); list = []; pts = null; title.value = ''; auto = false; editing = !(v.phase === 'make' && v.done.includes(uid)); }
    if (over) return [board(v), gallery(v)];
    return v.phase === 'make' ? make(v, me) : ring(v);
  };
}
