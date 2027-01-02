// Nhân chứng kiệm lời screen: a cork board of clues, index cards to ask with, and a case file only the witness can read.
import { h, coach, callout, toast } from '../../ui.js';
import { pic } from '../../pics.js';
import { play as sound } from '../../fx.js';
import { padBox } from './pad.js';
import { card, leaks, pack, COLORS, MAX_POINTS, MAX_STROKES } from './witness.js';
import { LEVELS } from './witness-cases.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, at = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, v); e.append(...kids.filter((x) => x != null)); return e; };
const line = (pts) => `M${pts.map(([x, y]) => `${x} ${Math.round(y * 0.75)}`).join('L')}${pts.length === 1 ? 'h.1' : ''}`;
const sketch = (strokes, label) => el('svg', { viewBox: '0 0 1000 750', class: 'kc-sketch', role: 'img', 'aria-label': label }, ...strokes.map((s) => el('path', { d: line(s.pts), stroke: COLORS[s.c] })));
const BODY = 'M50 6c-9 0-13 7-13 15 0 7 3 12 7 15v5c-13 3-20 6-22 14L10 100c-1 6 7 8 9 2l10-32 1 36-5 78c0 8 11 9 12 1l11-66h4l11 66c1 8 12 7 12-1l-5-78 1-36 10 32c2 6 10 4 9-2L78 55c-2-8-9-11-22-14v-5c4-3 7-8 7-15 0-8-4-15-13-15z';
const clockFace = (on) => el('svg', { viewBox: '0 0 24 24', class: `kc-hour${on ? '' : ' off'}`, 'aria-hidden': 'true' }, el('circle', { cx: 12, cy: 12, r: 10 }), el('path', { d: 'M12 6v6l4 2.500' }));
const hours = (n) => h('span', { class: 'kc-cost', 'aria-label': `tốn ${n} giờ` }, Array.from({ length: n }, () => clockFace(true)));
const SAY = { yes: 'Có', no: 'Không', na: 'Không liên quan' }, STAMP = ['Sai', 'Gần đúng', 'Đúng'];

export function witnessScreen({ you, uid, send, render, round }) {
  let key = '', open = null, tool = {}; // tool: the witness's unfinished answer for this step
  let marks = [], last = null;
  const fields = {}; // typed text survives other people's updates
  const field = (id, at) => (fields[id] ??= h('input', { autocomplete: 'off', ...at }));
  const pad = h('canvas', { class: 'pad', width: 800, height: 600, 'aria-label': 'Khung vẽ' });
  let cur = null, pen = 0, most = MAX_STROKES;

  const at = (e) => { const r = pad.getBoundingClientRect(), c = (v) => Math.round(Math.min(1000, Math.max(0, v * 1000))); return [c((e.clientX - r.left) / r.width), c((e.clientY - r.top) / r.height)]; };
  function paint() {
    const x = pad.getContext('2d'); x.fillStyle = '#fffdf5'; x.fillRect(0, 0, 800, 600); x.lineCap = x.lineJoin = 'round'; x.lineWidth = 7;
    for (const s of [...(tool.strokes ?? []), ...(cur ? [cur] : [])]) { x.strokeStyle = COLORS[s.c]; x.beginPath(); s.pts.forEach(([a, b], i) => (i ? x.lineTo(a * 0.8, b * 0.6) : x.moveTo(a * 0.8, b * 0.6))); if (s.pts.length === 1) x.lineTo(s.pts[0][0] * 0.8 + 0.1, s.pts[0][1] * 0.6); x.stroke(); }
  }
  const move = (e) => { const p = at(e), q = cur.pts.at(-1); if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 9 && cur.pts.length < MAX_POINTS) { cur.pts.push(p); paint(); } };
  const up = () => { (tool.strokes ??= []).push(cur); cur = null; removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); render(); };
  pad.addEventListener('pointerdown', (e) => {
    if (cur || e.button) return;
    e.preventDefault();
    if ((tool.strokes?.length ?? 0) >= most) return toast(`Lá này chỉ cho vẽ ${most} nét`);
    cur = { c: pen, pts: [at(e)] }; addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); paint();
  });

  const scale = (ends, v) => h('div', { class: 'kc-scale' }, h('span', {}, ends[0]), h('i', { 'aria-hidden': 'true' }, h('b', { style: `left:${v * 10}%` })), h('span', {}, ends[1]));
  const human = (x, y, onclick) => { const s = el('svg', { viewBox: '0 0 100 200', class: 'kc-body', role: 'img', 'aria-label': 'Hình người' }, el('path', { d: BODY }), x == null ? null : el('circle', { cx: x, cy: y, r: 6 })); if (onclick) s.addEventListener('click', onclick); return s; };

  function clueBody(v, c) {
    const x = card(c.card);
    if (c.none) return h('p', { class: 'kc-none' }, 'Bỏ trống');
    if (c.strokes) return sketch(c.strokes, x.title);
    if (x.type === 'word') return h('p', { class: 'kc-word' }, c.text);
    if (x.type === 'letters') return [h('p', { class: 'kc-letters' }, c.text.split('   ').map((w) => h('span', {}, w))), h('small', {}, v.items[c.cat].cat)];
    if (c.counts) return h('ul', { class: 'kc-list' }, c.counts.map((n, i) => h('li', {}, `${v.items[i].cat}: ${n} tiếng`)));
    if (c.pics) return h('p', { class: `kc-pics${c.card === 'junk' ? ' junk' : ''}` }, c.pics.map((p) => pic(p)));
    if (c.at) return x.ends.map((e, i) => scale(e, c.at[i]));
    if (c.say) return [h('p', {}, c.q), h('p', { class: 'kc-word' }, SAY[c.say])];
    if (c.hits) return h('p', { class: 'kc-sort' }, c.q.map((w, i) => h('span', { class: c.hits.includes(i) ? 'hit' : '' }, w)));
    if (c.link) return h('p', {}, `Manh mối ${c.link[0] + 1} và ${c.link[1] + 1} cùng nói về: ${v.items[c.cat].cat}`);
    if (c.x != null) return human(c.x, c.y);
    if (c.i != null) return h('p', { class: 'kc-word' }, x.options[c.i]);
    if (c.ev) return h('p', { class: 'kc-word' }, c.ev);
    return h('p', {}, 'Đã diễn xong');
  }
  const board = (v, onPick, picked = []) => h('div', { class: 'kc-cork' },
    v.evidence.map((e) => h('div', { class: 'kc-ev' }, h('small', {}, 'Vật chứng'), h('strong', {}, e.text))),
    v.clues.map((c, i) => h(onPick ? 'button' : 'div', { class: `kc-note r${i % 4}${picked.includes(i) ? ' on' : ''}`, onclick: onPick ? () => onPick(i) : null }, h('small', {}, `${i + 1}. ${card(c.card).title}${card(c.card).need === 'cat' && c.q != null ? `: ${v.items[c.q].cat}` : ''}`), clueBody(v, c))),
    !v.clues.length && h('p', { class: 'kc-empty' }, 'Manh mối nhóm hỏi được sẽ ghim ở đây.'));

  // ---------- the six questions ----------
  function sheet(v, canWrite) {
    return h('div', { class: 'box kc-sheet' }, h('h3', {}, 'Cần tìm ra'), v.items.map((it, i) => {
      const id = `cat${i}`, b = v.board[i], m = v.marks?.[i], typed = canWrite && field(id, { maxlength: 40, placeholder: 'Ghi câu đoán', 'aria-label': it.cat });
      return h('div', { class: 'kc-item' }, h('div', { class: 'kc-q' }, h('strong', {}, it.cat), h('span', { class: 'muted' }, it.hint), m != null && h('span', { class: `kc-stamp m${m}` }, STAMP[m])),
        h('p', { class: 'kc-a' }, b ? [b.text, h('small', {}, ` (${you(b.u)})`)] : h('span', { class: 'muted' }, 'chưa có câu đoán')),
        v.answers && h('p', { class: 'kc-real' }, `Đáp án: ${v.answers[i]}`),
        canWrite && h('form', { class: 'row', onsubmit: (e) => { e.preventDefault(); const text = typed.value.trim(); if (text) { send({ kind: 'guess', cat: i, text }); typed.value = ''; } } }, typed, h('button', {}, 'Ghi')));
    }));
  }

  // ---------- detectives ----------
  function table(v, canAsk) {
    const voters = (k) => Object.entries(v.votes).filter(([, c]) => c === k).map(([u]) => you(u));
    if (open && !v.hand.includes(open)) open = null;
    const x = open && card(open), asked = open && voters(open).length > 0, q = field('ask', { maxlength: 240 });
    q.placeholder = x?.need === 'list' ? `Tối đa ${x.max} từ, cách nhau bằng dấu phẩy` : 'Câu hỏi trả lời được bằng có hoặc không'; q.setAttribute('aria-label', q.placeholder);
    const askText = (k) => { const a = v.asks[k]; return a == null ? null : Array.isArray(a) ? a.join(', ') : typeof a === 'number' ? v.items[a].cat : a; };
    const go = (val) => { sound(['card']); send({ kind: 'vote', card: open, q: val }); q.value = ''; open = null; render(); };
    return [
      h('div', { class: 'kc-time' }, h('strong', {}, `Vòng ${v.round + 1}/${v.rounds}`), h('span', { class: 'kc-cost', 'aria-label': `còn ${v.time} giờ` }, Array.from({ length: v.hours }, (_, i) => clockFace(i < v.time))), h('span', {}, `còn ${v.time} giờ`)),
      h('div', { class: 'kc-hand' }, v.hand.map((k) => { const y = card(k), who = voters(k); return h('button', { class: `kc-card${open === k ? ' on' : ''}${who.length ? ' voted' : ''}`, disabled: y.cost > v.time, 'aria-pressed': String(open === k), onclick: () => { open = open === k ? null : k; render(); } }, hours(y.cost), h('strong', {}, y.title), who.length > 0 && h('small', {}, `${who.join(', ')} muốn dùng (${who.length}/${v.need})`)); })),
      x && h('div', { class: 'box kc-ask' }, h('strong', {}, x.title), h('p', {}, `Nhân chứng sẽ: ${x.say}`),
        asked && askText(open) && h('p', {}, h('b', {}, askText(open))),
        !canAsk ? null : asked || !x.need ? h('button', { class: 'primary', onclick: () => go(v.asks[open]) }, asked ? 'Đồng ý dùng lá này' : v.need > 1 ? 'Đề nghị dùng lá này' : 'Dùng lá này')
          : x.need === 'cat' ? h('div', { class: 'row wrap' }, v.items.map((it, i) => h('button', { onclick: () => go(i) }, it.cat)))
            : h('form', { class: 'row', onsubmit: (e) => { e.preventDefault(); if (q.value.trim()) go(q.value); } }, q, h('button', { class: 'primary' }, 'Hỏi'))),
      canAsk && h('button', { class: 'kc-stop', onclick: () => send({ kind: 'vote', card: 'stop' }) }, `Xong vòng này${voters('stop').length ? ` (${voters('stop').length}/${v.need} đồng ý)` : ''}`),
    ];
  }

  // ---------- the witness ----------
  const file = (v, s) => h('details', { class: 'box kc-file', open: true }, h('summary', {}, 'Hồ sơ mật, chỉ bạn thấy'),
    h('p', {}, s.story.split(/(\[[^\]]+\])/).map((t) => (t[0] === '[' ? h('mark', {}, t.slice(1, -1)) : t))), h('p', { class: 'muted' }, 'Không nói, không viết, không vẽ thẳng những chữ tô vàng. Cũng đừng nhắn tin về vụ án.'));
  const chips = (list, on, tap) => h('div', { class: 'row wrap' }, list.map((t, i) => h('button', { class: `chip-btn${on(i) ? ' on' : ''}`, 'aria-pressed': String(!!on(i)), onclick: () => { tap(i); render(); } }, t)));
  const flip = (i, max) => { const l = (tool.list ??= []); if (l.includes(i)) l.splice(l.indexOf(i), 1); else if (l.length < max) l.push(i); };
  function reply(v, s) {
    const x = card(v.now.key), t = x.type, done = (more) => send({ kind: 'answer', ...more }), cats = v.items.map((i) => i.cat);
    const ok = (label, can, more) => h('button', { class: 'primary', disabled: !can, onclick: () => done(more()) }, label);
    const q = v.now.q, ask = q == null || t === 'sort' ? null : h('p', { class: 'kc-word' }, t === 'word' ? `Mục: ${cats[q]}` : q);
    let body;
    if (t === 'draw') {
      most = x.max ?? MAX_STROKES; queueMicrotask(paint);
      body = [padBox(pad), h('div', { class: 'row tools' }, COLORS.map((c, i) => h('button', { class: `swatch${pen === i ? ' on' : ''}`, style: `background:${c}`, 'aria-label': `Màu ${i + 1}`, onclick: () => { pen = i; render(); } })), h('button', { disabled: !tool.strokes?.length, onclick: () => { tool.strokes.pop(); render(); } }, 'Xóa nét cuối')), ok('Đưa hình này', tool.strokes?.length, () => ({ ink: pack(tool.strokes) }))];
    } else if (t === 'word') {
      const w = field('word', { maxlength: 24, placeholder: 'Tối đa hai tiếng', 'aria-label': 'Từ của bạn' });
      body = h('form', { class: 'row', onsubmit: (e) => { e.preventDefault(); const text = w.value.trim().toLowerCase().normalize('NFC'); if (!text) return; if (text.split(/\s+/).length > 2) return toast('Chỉ một từ, tối đa hai tiếng'); if (leaks(v, text)) return toast('Từ này nằm trong đáp án, chọn từ khác'); done({ text }); } }, w, h('button', { class: 'primary' }, 'Đưa từ này'));
    } else if (t === 'letters') body = [chips(cats, (i) => tool.cat === i, (i) => { tool.cat = i; }), ok('Cho xem mục này', tool.cat != null, () => ({ cat: tool.cat }))];
    else if (t === 'pics') body = [h('div', { class: 'kc-pick' }, v.now.pics.map((p, i) => h('button', { class: tool.list?.includes(i) ? 'on' : '', 'aria-pressed': String(!!tool.list?.includes(i)), 'aria-label': `Hình ${i + 1}`, onclick: () => { flip(i, 3); render(); } }, pic(p)))), ok('Đưa các hình này', tool.list?.length, () => ({ list: tool.list }))];
    else if (t === 'scale') {
      tool.at ??= x.ends.map(() => 5);
      body = [x.ends.map((e, i) => h('label', { class: 'kc-range' }, h('span', {}, e[0]), h('input', { type: 'range', min: 0, max: 10, value: tool.at[i], 'aria-label': `${e[0]} tới ${e[1]}`, oninput: (ev) => { tool.at[i] = Number(ev.target.value); } }), h('span', {}, e[1]))), ok('Chốt', true, () => ({ at: tool.at }))];
    } else if (t === 'yes') body = h('div', { class: 'row wrap' }, Object.entries(SAY).map(([k, w]) => h('button', { onclick: () => done({ say: k }) }, w)));
    else if (t === 'sort') body = [chips(q, (i) => tool.list?.includes(i), (i) => flip(i, 10)), ok(tool.list?.length ? 'Những từ này có liên quan' : 'Không từ nào liên quan', true, () => ({ list: tool.list ?? [] }))];
    else if (t === 'link') body = [h('p', {}, 'Chạm hai manh mối trên bảng, rồi chọn mục:'), chips(cats, (i) => tool.cat === i, (i) => { tool.cat = i; }), ok('Nối hai manh mối', tool.list?.length === 2 && tool.cat != null, () => ({ list: tool.list, cat: tool.cat }))];
    else if (t === 'body') body = [human(tool.x, tool.y, (e) => { const r = e.currentTarget.getBoundingClientRect(), k = Math.min(r.width / 100, r.height / 200); tool.x = Math.round(Math.min(100, Math.max(0, (e.clientX - r.left - (r.width - 100 * k) / 2) / k))); tool.y = Math.round(Math.min(200, Math.max(0, (e.clientY - r.top) / k))); render(); }), ok('Chỉ chỗ này', tool.x != null, () => ({ x: tool.x, y: tool.y }))];
    else if (t === 'pick') body = h('div', { class: 'row wrap' }, x.options.map((o, i) => h('button', { onclick: () => done({ i }) }, o)));
    else if (t === 'more') body = evidence(v, s, 'answer');
    else body = ok('Tôi diễn xong rồi', true, () => ({}));
    return h('div', { class: 'box kc-reply' }, h('strong', {}, x.title), h('p', {}, x.say), ask, body, h('button', { class: 'link', onclick: () => send({ kind: 'pass' }) }, 'Chịu, bỏ trống lá này'));
  }
  const evidence = (v, s, kind) => h('div', { class: 'row wrap' }, s.ev.map((t, i) => !v.evidence.some((e) => e.i === i) && h('button', { onclick: () => send({ kind, i }) }, t)));
  function grade(v, s) {
    if (marks.length !== v.items.length) marks = [...s.auto];
    return h('div', { class: 'box kc-grade' }, h('strong', {}, v.phase === 'grade' ? 'Chấm lời giải cuối cùng' : 'Chấm vòng này'),
      h('p', { class: 'muted' }, v.phase === 'grade' ? 'Chỉ chấm câu đang ghi trong bảng. Ý đúng là được, không cần trùng chữ.' : 'Nhóm đã từng nói đúng, dù chỉ một lần, thì chấm Đúng. Máy đã chấm sẵn phần nó nhận ra.'),
      v.items.map((it, i) => h('div', { class: 'kc-mark' }, h('span', {}, h('b', {}, it.cat), ` ${v.board[i]?.text ?? 'chưa ghi'}`, h('small', {}, ` / ${s.answers[i]}`)), h('div', { class: 'row' }, STAMP.map((t, m) => h('button', { class: `chip-btn${marks[i] === m ? ' on' : ''}`, 'aria-pressed': String(marks[i] === m), onclick: () => { marks[i] = m; render(); } }, t))))),
      h('button', { class: 'primary', onclick: () => send({ kind: 'grade', marks }) }, 'Chấm xong'));
  }

  function tip(v, w) {
    const boss = you(v.witness);
    if (w) return { evidence: 'Chọn một vật chứng để mở cho cả nhóm.', ask: 'Nghe nhóm bàn. Khi họ chọn lá, bạn trả lời đúng theo lá đó.', answer: 'Trả lời theo cách lá này yêu cầu.', check: 'Chấm xem nhóm đã tới đâu.', final: 'Chờ nhóm chốt lời giải.', grade: 'Chấm lời giải cuối.' }[v.phase];
    return { evidence: v.round ? `${boss} đang chọn vật chứng. Trong lúc chờ, chạm lá nào nhóm muốn đổi.` : `${boss} đang đọc hồ sơ và chọn vật chứng đầu tiên.`, ask: v.time ? 'Bàn với nhau, chọn một lá để hỏi, và ghi câu đoán bất cứ lúc nào.' : 'Hết giờ hỏi. Ghi thêm câu đoán rồi bấm Xong vòng này.', answer: `${boss} đang trả lời lá ${card(v.now?.key)?.title ?? ''}.`, check: `${boss} đang chấm.`, final: 'Lần cuối: ghi mỗi mục một câu trả lời, rồi nộp.', grade: `${boss} đang chấm lời giải cuối.` }[v.phase];
  }
  function announce(v) {
    const k = `${round()}|${v.clues.length}|${v.evidence.length}`;
    if (last && last !== k && last.split('|')[0] === String(round()) && v.clues.length > Number(last.split('|')[1])) { const c = v.clues.at(-1); if (!c.none) callout('', `Manh mối mới: ${card(c.card).title}`, 'info'); }
    last = k;
  }

  return function witness(v, me, over) {
    announce(v);
    const now = `${round()}|${v.n}`;
    if (now !== key) { if (key.split('|')[0] !== String(round())) for (const f of Object.values(fields)) f.value = ''; key = now; tool = {}; marks = []; cur = null; if (fields.word) fields.word.value = ''; }
    const s = me?.view, w = v.witness === uid, team = !!me && !w, act = document.activeElement;
    if (act && Object.values(fields).includes(act)) queueMicrotask(() => { if (act.isConnected) act.focus(); });
    const linking = w && v.phase === 'answer' && card(v.now.key).type === 'link';
    const swap = team && v.phase === 'evidence' && v.round > 0;
    return [
      h('div', { class: 'kc-head' }, h('h2', {}, v.name), h('small', {}, `Vụ ${v.case + 1}, mức ${LEVELS[v.level]}. Nhân chứng: ${you(v.witness)}. Cần ${v.goal}/${v.items.length * 2} điểm.`), h('p', {}, v.intro)),
      over && v.story && h('div', { class: 'box kc-file' }, h('h3', {}, 'Sự thật'), h('p', {}, v.story.split(/(\[[^\]]+\])/).map((t) => (t[0] === '[' ? h('mark', {}, t.slice(1, -1)) : t)))),
      !over && coach(tip(v, w), !!me?.waiting || swap),
      !over && w && s?.story && file(v, s),
      !over && w && v.phase === 'evidence' && s?.ev && h('div', { class: 'box' }, h('strong', {}, `Vật chứng cho vòng ${v.round + 1}`), evidence(v, s, 'evidence')),
      !over && w && v.phase === 'answer' && reply(v, s),
      !over && w && ['check', 'grade'].includes(v.phase) && s?.auto && grade(v, s),
      board(v, linking ? (i) => { flip(i, 2); render(); } : null, linking ? tool.list : []),
      ...(!over && ['ask', 'answer'].includes(v.phase) ? table(v, team && v.phase === 'ask') : []),
      swap && h('div', { class: 'kc-hand' }, v.hand.map((k) => h('button', { class: `kc-card${v.swap.includes(k) ? ' out' : ''}`, 'aria-pressed': String(v.swap.includes(k)), onclick: () => send({ kind: 'swap', card: k }) }, hours(card(k).cost), h('strong', {}, card(k).title), v.swap.includes(k) && h('small', {}, 'sẽ đổi')))),
      sheet(v, team && !over && v.phase !== 'grade'),
      team && v.phase === 'final' && h('button', { class: 'primary', onclick: () => send({ kind: 'vote', card: 'stop' }) }, `Nộp lời giải${Object.keys(v.votes).length ? ` (${Object.keys(v.votes).length}/${v.need} đồng ý)` : ''}`),
    ];
  };
}
