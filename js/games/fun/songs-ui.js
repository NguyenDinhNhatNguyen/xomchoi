// Screen for Đoán bài hát, plugged into fun/ui.js RENDER.
import { h } from '../../ui.js';
import { TYPES, MAX_TEXT } from './songs.js';

function turntable(playing) {
  const el = h('div', { class: 'sg-deck' + (playing ? ' on' : ''), 'aria-hidden': 'true' });
  const grooves = [41, 36, 31, 26].map((r) => `<circle cx="60" cy="60" r="${r}"/>`).join('');
  el.innerHTML = `<svg viewBox="0 0 160 120"><path class="sg-base" d="M4 4h152v112H4z"/><circle class="sg-mat" cx="60" cy="60" r="50"/>
    <g class="sg-disc"><circle class="sg-vinyl" cx="60" cy="60" r="46"/><g class="sg-groove">${grooves}</g><path class="sg-shine" d="M60 60 28 28a46 46 0 0 1 20-12zM60 60l32 32a46 46 0 0 1-20 12z"/><circle class="sg-label" cx="60" cy="60" r="16"/><path class="sg-mark" d="M50 60h20M54 54h12"/><circle class="sg-hole" cx="60" cy="60" r="2.500"/></g>
    <g class="sg-arm"><circle cx="134" cy="26" r="10"/><path d="M134 26v44l-22 20"/><path class="sg-head" d="m116 82-10 9 6 7 10-9z"/></g><circle class="sg-knob" cx="138" cy="98" r="7"/></svg>`;
  return el;
}

export function songScreen({ you, send, render, uid, round }) {
  // Built once so typing survives every redraw.
  const field = (label, holder) => h('input', { maxlength: MAX_TEXT, placeholder: holder, 'aria-label': label, autocomplete: 'off', autocapitalize: 'off' });
  const guess = field('Câu bạn đoán', 'Gõ câu bạn đoán, không cần dấu'), answer = field('Đáp án', 'Đáp án'), clue = field('Gợi ý', 'Gợi ý ngắn, có thể bỏ trống');
  let type = 'title', key = null, tried = 0;

  return (v, me) => {
    const k = `${round()}:${v.at}`;
    if (k !== key) { key = k; tried = 0; for (const i of [guess, answer, clue]) i.value = ''; }
    const wrong = v.tries > tried, focus = document.activeElement;
    tried = v.tries;
    queueMicrotask(() => { if ([guess, answer, clue].includes(focus) && focus.isConnected) focus.focus(); }); // redrawing must not close the phone's keyboard
    const l = v.last, before = l && h('div', { class: 'box wr-last' }, h('small', { class: 'muted' }, `Câu trước, ${you(l.dj)} làm DJ`), h('strong', {}, l.answer),
      h('small', { class: 'muted' }, l.got.length ? `Đoán ra: ${l.got.map(you).join(', ')}` : 'Không ai đoán ra'));
    if (!v.dj) return [before];
    const isDj = me && v.dj === uid, head = h('p', { class: 'muted' }, `Câu ${v.at + 1}/${v.total}. DJ: ${you(v.dj)}.${v.got.length ? ` Đã đoán ra: ${v.got.map(you).join(', ')}.` : ''}`);
    const skip = (label) => h('button', { type: 'button', onclick: () => send({ kind: 'skip' }) }, label);

    if (!v.q) {
      if (!isDj) return [head, turntable(false), h('p', { class: 'center' }, `${you(v.dj)} đang chọn bài và ra đề.`), before];
      clue.placeholder = type === 'blank' ? 'Câu có chỗ trống, ví dụ: ... ơi ta về' : 'Gợi ý ngắn, có thể bỏ trống';
      return [head, turntable(false),
        h('form', { class: 'box sg-ask', onsubmit: (e) => { e.preventDefault(); send({ kind: 'ask', type, answer: answer.value, clue: clue.value }); } },
          h('ul', { class: 'muted intro' }, h('li', {}, 'Mở sẵn bài hát trên máy bạn, hoặc chuẩn bị ngân nga.'), h('li', {}, 'Bấm Ra đề rồi mới phát nhạc. Mọi người nghe tại chỗ hoặc qua Discord.')),
          h('div', { class: 'choices', role: 'group', 'aria-label': 'Loại câu hỏi' }, Object.entries(TYPES).map(([t, label]) => h('button', { type: 'button', class: 'choice', 'aria-pressed': String(t === type), onclick: () => { type = t; render(); } }, label))),
          h('label', {}, 'Đáp án (chỉ bạn thấy)', answer), h('label', {}, 'Gợi ý cho mọi người', clue),
          h('div', { class: 'row' }, skip('Bỏ lượt'), h('button', { class: 'primary' }, 'Ra đề'))),
        before];
    }

    const { sizes, first } = v.q;
    const board = h('div', { class: 'box center' }, h('p', { class: 'muted' }, `Đoán: ${TYPES[v.q.type].toLowerCase()}, ${sizes.length} tiếng`), v.q.clue && h('p', { class: 'wr-clue' }, v.q.type === 'blank' ? v.q.clue : `Gợi ý: ${v.q.clue}`),
      h('div', { class: 'rb-blank' }, sizes.map((n, w) => h('span', { class: 'wr-word' }, Array.from({ length: n }, (_, i) => h('i', {}, first && i === 0 ? first[w] : ''))))), first && h('p', { class: 'muted' }, 'Đã mở chữ đầu của mỗi tiếng.'));
    if (isDj) return [head, turntable(true), board, h('p', { class: 'center' }, 'Phát nhạc cho mọi người nghe. Đáp án: ', h('strong', {}, v.answer)),
      h('div', { class: 'box' }, h('h2', {}, 'Câu đoán chưa đúng'), v.misses.length ? h('ul', { class: 'sg-miss' }, v.misses.map((m) => h('li', {}, h('span', {}, `${you(m.u)}: ${m.text}`), h('button', { onclick: () => send({ kind: 'accept', u: m.u }) }, 'Tính đúng')))) : h('p', { class: 'muted' }, 'Chưa có. Ai gõ sai chính tả thì bạn bấm Tính đúng ở đây.')),
      h('div', { class: 'row' }, skip('Dừng câu này')), before];
    return [head, turntable(true), board,
      v.got.includes(uid) ? h('p', { class: 'wr-ok center' }, 'Bạn đoán đúng rồi! Chờ mọi người.') : v.quit.includes(uid) && h('p', { class: 'muted center' }, 'Bạn đã chịu câu này. Chờ mọi người.'),
      me?.waiting && h('form', { class: 'row rb-form' + (wrong ? ' shake' : ''), onsubmit: (e) => { e.preventDefault(); if (guess.value.trim()) send({ kind: 'try', text: guess.value }); } }, guess, h('button', { class: 'primary' }, 'Đoán'), h('button', { type: 'button', onclick: () => send({ kind: 'quit' }) }, 'Chịu')),
      me?.waiting && v.tries > 0 && h('p', { class: 'wr-bad', role: 'status' }, `Chưa đúng (đã thử ${v.tries} lần). Gần đúng thì DJ có thể tính cho bạn.`),
      before];
  };
}
