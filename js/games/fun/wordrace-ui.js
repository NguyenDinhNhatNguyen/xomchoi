// Screens for Xếp chữ and Nhìn hình đoán chữ, plugged into fun/ui.js RENDER.
import { h } from '../../ui.js';
import { pic } from '../../pics.js';

export function wordScreens({ you, send, render, uid, round }) {
  let key = null, picked = [], tried = 0, sent = false; // my letters for this puzzle; kept here so other people's answers do not wipe them
  const input = h('input', { maxlength: 100, placeholder: 'Gõ đáp án, không cần dấu', 'aria-label': 'Đáp án', autocomplete: 'off', autocapitalize: 'off', enterkeyhint: 'send' });

  function sync(v) {
    const k = `${round()}:${v.at}`;
    if (k !== key) { key = k; picked = []; tried = 0; sent = false; input.value = ''; }
    const wrong = v.tries > tried;
    if (wrong) { tried = v.tries; sent = false; }
    return wrong;
  }
  const status = (v) => h('p', { class: 'muted' }, `Câu ${v.at + 1}${v.total ? `/${v.total}` : ''}. ${v.got.length ? `Đã giải: ${v.got.map(you).join(', ')}.` : 'Chưa ai giải được.'}`);
  const mineDone = (v) => (v.got.includes(uid) ? h('p', { class: 'wr-ok center' }, 'Bạn giải đúng rồi! Chờ mọi người.') : v.quit.includes(uid) ? h('p', { class: 'muted center' }, 'Bạn đã chịu câu này. Chờ mọi người.') : null);
  const giveUp = () => h('button', { type: 'button', onclick: () => send({ kind: 'quit' }) }, 'Chịu');
  const before = (l, extra) => l && h('div', { class: 'box wr-last' }, h('small', { class: 'muted' }, 'Câu trước'), extra, h('strong', {}, l.answer), h('small', { class: 'muted' }, l.got.length ? `Giải được: ${l.got.map(you).join(', ')}` : 'Không ai giải được'));

  function jumble(v, me) {
    if (!v.q) return [before(v.last)];
    const wrong = sync(v), { tiles, groups, clue, byLetter } = v.q, can = me?.waiting;
    if (wrong) picked = [...picked]; // keep the wrong try on the table so it can be fixed
    const put = (i) => {
      picked = [...picked, i];
      if (picked.length === tiles.length) { sent = true; send({ kind: 'try', order: picked }); }
      render();
    };
    const take = (n) => { picked = picked.filter((_, k) => k !== n); sent = false; render(); };
    let at = 0;
    const slots = groups.map((len) => h('span', { class: 'wr-word' }, Array.from({ length: byLetter ? len : tiles.length }, () => {
      const n = at++, i = picked[n];
      return i == null ? h('span', { class: 'wr-slot' + (byLetter ? '' : ' wide') }) : h('button', { class: 'wr-tile in' + (byLetter ? '' : ' wide'), 'aria-label': `Bỏ ${tiles[i]} ra`, disabled: !can, onclick: () => take(n) }, tiles[i]);
    })));
    const full = picked.length === tiles.length;
    return [status(v),
      h('div', { class: 'box center' }, clue && h('p', { class: 'wr-clue' }, `Gợi ý: ${clue}`),
        v.got.includes(uid) || !me ? null : h('div', { class: 'wr-slots' + (full && wrong ? ' shake' : '') + (full && !sent ? ' bad' : '') }, slots),
        mineDone(v) ?? (full && !sent ? h('p', { class: 'wr-bad', role: 'status' }, 'Chưa đúng. Chạm ô để bỏ ra rồi xếp lại.') : null),
        can && h('div', { class: 'wr-pool' }, tiles.map((t, i) => h('button', { class: 'wr-tile' + (byLetter ? '' : ' wide'), disabled: picked.includes(i), onclick: () => put(i) }, t))),
        !me && h('div', { class: 'wr-pool' }, tiles.map((t) => h('span', { class: 'wr-tile' }, t)))),
      can && h('div', { class: 'row' }, h('button', { type: 'button', disabled: !picked.length, onclick: () => { picked = []; sent = false; render(); } }, 'Xếp lại từ đầu'), giveUp()),
      before(v.last)];
  }

  function rebus(v, me) {
    if (!v.q) return [before(v.last)];
    const wrong = sync(v), can = me?.waiting, { pics, kind, sizes, first } = v.q;
    const focus = document.activeElement === input;
    queueMicrotask(() => { if (focus && input.isConnected) input.focus(); }); // redrawing must not close the phone's keyboard
    const go = (e) => { e.preventDefault(); if (input.value.trim()) send({ kind: 'try', text: input.value }); };
    return [status(v),
      h('div', { class: 'box center' }, h('p', { class: 'muted' }, `${kind}, ${sizes.length} tiếng`),
        h('div', { class: 'rb-pics', role: 'img', 'aria-label': `${pics.length} hình gợi ý` }, pics.map((p) => h('span', { class: 'rb-pic' }, pic(p)))),
        h('div', { class: 'rb-blank' }, sizes.map((n, w) => h('span', { class: 'wr-word' }, Array.from({ length: n }, (_, i) => h('i', {}, first && i === 0 ? first[w] : ''))))),
        first && h('p', { class: 'muted' }, 'Đã mở chữ đầu của mỗi tiếng.')),
      mineDone(v),
      can && h('form', { class: 'row rb-form' + (wrong ? ' shake' : ''), onsubmit: go }, input, h('button', { class: 'primary' }, 'Trả lời'), giveUp()),
      can && v.tries > 0 && h('p', { class: 'wr-bad', role: 'status' }, `Chưa đúng (đã thử ${v.tries} lần). Thử lại nhé.`),
      before(v.last, v.last && h('div', { class: 'rb-pics small', 'aria-hidden': 'true' }, v.last.pics.map((p) => h('span', { class: 'rb-pic' }, pic(p)))))];
  }
  return { jumble, rebus };
}
