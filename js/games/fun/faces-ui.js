// Screen for Đoán người, plugged into fun/ui.js RENDER. Every face is drawn from its traits, so what is asked is what is seen.
import { h } from '../../ui.js';
import { FACES, TRAITS, MAX_TEXT } from './faces.js';

const HAIR = ['#25211f', '#7a4a26', '#e3b23c', '#c2512a'], EYES = ['#6b3a17', '#1f7ad1'], SHIRT = ['#cf3b34', '#2b62b8', '#edbb2f', '#fbfbf7'], SKIN = '#f0c39a', INK = '#2b211b';
const CURLS = [[18, 26, 9], [27, 17, 9], [40, 14, 10], [53, 17, 9], [62, 26, 9], [15, 38, 8], [65, 38, 8], [16, 50, 7], [64, 50, 7]];
export function facePic(f) {
  const c = HAIR[f.hair], behind = [
    '', `<path d="M16 34C14 8 66 8 64 34L68 76H12Z" fill="${c}"/>`,
    CURLS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join(''),
    `<circle cx="11" cy="30" r="9.5" fill="${c}"/><circle cx="69" cy="30" r="9.5" fill="${c}"/><path d="M5 30h12M63 30h12" stroke="#0003" stroke-width="1.5"/>`][f.style];
  const top = f.style === 2 ? `<path d="M20 36C22 24 32 27 34 23C38 28 44 28 47 23C50 28 58 25 60 36C62 14 18 14 20 36Z" fill="${c}"/>` : `<path d="M18 42C15 13 65 13 62 42C58 33 52 29 45 28C36 32 26 31 18 42Z" fill="${c}"/>`;
  const eye = (x) => `<ellipse cx="${x}" cy="46" rx="6" ry="4.6" fill="#fff" stroke="${INK}" stroke-width=".8"/><circle cx="${x}" cy="46" r="3.7" fill="${EYES[f.eyes]}"/><circle cx="${x}" cy="46" r="1.5" fill="#111"/>`;
  const el = h('span', { class: 'fc-pic', 'aria-hidden': 'true' });
  el.innerHTML = `<svg viewBox="0 0 80 92"><path d="M0 0h80v92H0z" fill="#e9dfc6"/>${behind}
    <path d="M8 92C8 78 26 74 40 74S72 78 72 92Z" fill="${SHIRT[f.shirt]}" stroke="${INK}" stroke-width="1.2"/><path d="M33 62h14v12c0 5-14 5-14 0Z" fill="#dda878"/>
    <circle cx="19" cy="48" r="5" fill="${SKIN}"/><circle cx="61" cy="48" r="5" fill="${SKIN}"/><ellipse cx="40" cy="45" rx="21" ry="25" fill="${SKIN}"/>${top}
    <path d="M25 38q6-3 11 0M44 38q6-3 11 0" stroke="${c}" stroke-width="2" fill="none"/>${eye(30)}${eye(50)}
    ${f.beard ? `<path d="M20 50C19 78 61 78 60 50C56 57 48 55 40 55S24 57 20 50Z" fill="${c}" stroke="#0003"/>` : ''}
    <path d="M40 47l-2.5 6.5h4" stroke="#b07a4c" stroke-width="1.4" fill="none"/><path d="M33 60q7 5 14 0" stroke="${f.beard ? '#ffe3d3' : '#a3392f'}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    ${f.glasses ? `<g fill="#ffffff2e" stroke="#111" stroke-width="2.2"><circle cx="30" cy="46" r="8.6"/><circle cx="50" cy="46" r="8.6"/><path d="M38.6 45h2.8M21.4 44 17 42M58.6 44 63 42"/></g>` : ''}
    ${f.hat ? `<path d="M19 27C19 4 61 4 61 27Z" fill="#3f7d57" stroke="${INK}" stroke-width="1.2"/><path d="M19 21h42v6H19z" fill="#24503a"/><path d="M10 27h60v5H10z" fill="#3f7d57" stroke="${INK}" stroke-width="1.2"/>` : ''}
    ${f.ring ? `<g fill="#ffd23f" stroke="#7a5600" stroke-width="1.2"><circle cx="17" cy="58" r="4"/><circle cx="63" cy="58" r="4"/></g>` : ''}</svg>`;
  return el;
}
const say = (f) => `${f.name}: ${TRAITS.map((t) => `${t.name} ${t.values[f[t.id]].toLowerCase()}`).join(', ')}`;

export function facesScreen({ you, send, render, uid, round }) {
  // Built once so typing survives every redraw.
  const box = (label, holder) => h('input', { maxlength: MAX_TEXT, placeholder: holder, 'aria-label': label, autocomplete: 'off' });
  const ask = box('Câu hỏi', 'Ví dụ: Người ấy để tóc kiểu gì?'), reply = box('Câu trả lời', 'Trả lời đúng theo người của bạn');
  let key = null, sel = null, folded = null;

  return (v, me) => {
    const over = !!v.reveal, k = `${round()}:${v.phase}:${v.turn}`;
    if (k !== key) { key = k; sel = null; folded = null; ask.value = ''; reply.value = ''; }
    const focus = document.activeElement;
    queueMicrotask(() => { if ([ask, reply].includes(focus) && focus.isConnected) focus.focus(); }); // redrawing must not close the phone's keyboard
    const act = !over && me?.waiting, folding = act && v.phase === 'fold', guessing = act && (v.phase === 'ask' || v.phase === 'last');
    if (folding) folded ??= [...v.down];
    const down = folded ?? v.down ?? [], canTap = act && v.phase !== 'answer';
    const face = (f, i) => {
      const off = down.includes(i), kids = [facePic(f), h('span', { class: 'fc-name' }, f.name)], cls = `fc${off ? ' off' : ''}${sel === i ? ' sel' : ''}`;
      if (!canTap || (off && !folding)) return h('div', { class: cls, role: 'img', 'aria-label': `${off ? 'Đã úp, ' : ''}${say(f)}` }, kids);
      return h('button', { class: cls, 'aria-pressed': String(folding ? off : sel === i), 'aria-label': `${off ? 'Đã úp, ' : ''}${say(f)}`, onclick: () => {
        if (folding) folded = off ? folded.filter((x) => x !== i) : [...folded, i]; else sel = sel === i ? null : i;
        render();
      } }, kids);
    };
    const card = (i, label) => h('div', { class: 'fc-mine' }, h('div', { class: 'fc' }, facePic(FACES[i]), h('span', { class: 'fc-name' }, FACES[i].name)),
      h('div', {}, h('strong', {}, label), h('p', { class: 'muted' }, TRAITS.map((t) => `${t.name}: ${t.values[FACES[i][t.id]]}`).join('. '))));
    if (over) return [h('div', { class: 'box fc-reveal' }, Object.entries(v.reveal).filter(([, i]) => i != null).map(([u, i]) => card(i, u === uid ? 'Người của bạn' : `Người của ${you(u)}`)))];

    const talk = v.question && h('div', { class: 'box' }, h('p', {}, h('strong', {}, `${you(v.asker)} hỏi: `), v.question), v.answer && h('p', {}, h('strong', {}, 'Trả lời: '), v.answer));
    const form = (input, label, kind) => h('form', { class: 'row', onsubmit: (e) => { e.preventDefault(); if (input.value.trim()) send({ kind, text: input.value }); } }, input, h('button', { class: 'primary' }, label));
    const traits = v.mode === 'trait' && v.phase !== 'hide' && me && h('div', { class: 'fc-traits', role: 'group', 'aria-label': 'Hỏi một đặc điểm' }, TRAITS.map((t) => {
      const known = v.asked.find(([x]) => x === t.id);
      return h('button', { class: known ? 'known' : '', disabled: !!known || !act || v.phase !== 'ask', onclick: () => send({ kind: 'ask', trait: t.id }) }, h('span', {}, t.name), h('small', {}, known ? t.values[known[1]] : 'Hỏi'));
    }));
    const hide = act && v.phase === 'hide';
    const bar = (hide || guessing || folding) && h('div', { class: 'box fc-bar' },
      hide && h('button', { onclick: () => send({ kind: 'hide', i: Math.floor(Math.random() * FACES.length) }) }, 'Ngẫu nhiên'),
      hide && h('button', { class: 'primary', disabled: sel == null, onclick: () => send({ kind: 'hide', i: sel }) }, sel == null ? 'Chạm một người' : `Giữ ${FACES[sel].name}`),
      guessing && h('button', { class: sel == null ? '' : 'primary', disabled: sel == null, onclick: () => send({ kind: 'guess', i: sel }) }, sel == null ? 'Chạm một người để đoán' : `Đoán là ${FACES[sel].name}`),
      folding && h('button', { class: 'primary', onclick: () => send({ kind: 'fold', down: folded }) }, `Xong lượt, còn ${FACES.length - down.length} người`));
    return [
      talk, act && v.phase === 'answer' && form(reply, 'Trả lời', 'answer'), act && v.phase === 'ask' && v.mode === 'free' && form(ask, 'Hỏi', 'ask'),
      traits, h('div', { class: 'fc-grid' }, FACES.map(face)), bar, me && v.mine != null && h('div', { class: 'box' }, card(v.mine, 'Người bí mật của bạn')),
      h('p', { class: 'muted' }, Object.entries(v.left).map(([u, n]) => `${u === uid ? 'Bạn' : you(u)} còn ${n} người chưa úp`).join('. ')),
    ];
  };
}
