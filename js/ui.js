import { art } from './art.js';

// DOM helper. Text always goes through text nodes, never innerHTML, so
// player names cannot inject markup.
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
}

export const show = (root, ...nodes) => { root.replaceChildren(...nodes.filter((n) => n != null && n !== false)); dealIn(root); };

// Card rows: a card that was not in the same row last render flies in (dealing, drawing, a card played to the table).
// Rows are matched by class and order, cards by their label, so only new cards move.
const ROWS = '.hand, .lhand, .dishes, .mjhand, .tshand, .whand, .dm-hand, .dm-line, .ghand';
function dealIn(root) {
  const prev = root.dealt, next = new Map(), ord = {};
  for (const row of root.querySelectorAll(ROWS)) {
    if (row.parentElement?.closest(ROWS)) continue;
    const id = row.className + '#' + (ord[row.className] = (ord[row.className] ?? 0) + 1);
    const labels = [...row.children].map((k) => k.getAttribute('aria-label') ?? k.textContent);
    next.set(id, labels);
    const had = {}, seen = {};
    for (const l of prev?.get(id) ?? []) had[l] = (had[l] ?? 0) + 1;
    let n = 0;
    [...row.children].forEach((k, i) => {
      const l = labels[i];
      seen[l] = (seen[l] ?? 0) + 1;
      if (seen[l] > (had[l] ?? 0)) { k.classList.add('deal'); k.style.animationDelay = `${Math.min(n++, 12) * 55}ms`; }
    });
  }
  root.dealt = next;
}

export function toast(msg) {
  // one stack, so several notices at once do not cover each other
  const box = document.querySelector('.toasts') ?? document.body.appendChild(h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' }));
  const t = h('div', { class: 'toast' }, msg);
  box.append(t);
  setTimeout(() => t.remove(), 3000);
}

// A grid of big tappable choices: items = [{ id, name, note?, color?, disabled? }]. The picture comes from art.js by id.
const TILE_COLORS = ['#f0b429', '#ff7a59', '#ff5d8f', '#c77dff', '#7f8cff', '#35b8e0', '#2fc49a', '#9bcf4a']; // tiles without their own colour take turns
export function tiles(items, onPick, selected, compact = false) {
  return h('div', { class: compact ? 'tiles compact' : 'tiles' }, items.map((it, i) => h('button', {
    type: 'button', class: 'tile' + (it.id === selected ? ' on' : ''), 'aria-pressed': selected !== undefined ? String(it.id === selected) : null,
    disabled: it.disabled, style: `--tc:${it.color ?? TILE_COLORS[i % TILE_COLORS.length]}`, onclick: () => onPick(it.id),
  }, h('span', { class: 'tile-icon', 'aria-hidden': 'true' }, art(it.id)), h('strong', {}, it.name), it.note && h('small', {}, it.note))));
}

// Line icons for controls (drawn here, 24x24, stroke follows the text colour).
const ICONS = {
  sound: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
  mute: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 6 6"/><path d="m22 9-6 6"/>',
  link: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v1M14 20h1M17 20h4v-3"/>',
  pause: '<path d="M8 5v14"/><path d="M16 5v14"/>',
  // robot head with a plus over its top-right corner; the plus has a dark ring so it reads on top of the head
  botAdd: '<rect x="2" y="9" width="15" height="12" rx="3"/><path d="M9.5 9V6"/><circle cx="9.5" cy="4.5" r="1.5"/><circle cx="6.5" cy="14.5" r="1"/><circle cx="12.5" cy="14.5" r="1"/><path d="M7 18h5"/>'
    + '<circle cx="18" cy="8" r="5" style="fill:var(--panel);stroke:none"/><path d="M18 4.5v7M14.5 8h7" style="stroke:var(--accent)"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14"/><path d="M12 17.5v.01"/>',
  bug: '<path d="M7.5 10.5a4.5 4.5 0 0 1 9 0V15a4.5 4.5 0 0 1-9 0z"/><path d="M9 7a3 3 0 0 1 6 0"/><path d="M12 10.5v9"/><path d="M7.5 11 4 9M7.5 14H3M8 17l-3.5 2.5M16.5 11 20 9M16.5 14H21M16 17l3.5 2.5M9.5 4.5 8 2.5M14.5 4.5 16 2.5"/>',
  coffee: '<path d="M4 10h13v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M17 11.5h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M8 7c-1.2-1.5 1.2-2.5 0-4M12.5 7c-1.2-1.5 1.2-2.5 0-4"/>',
  exit: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4"/><path d="m10 17 5-5-5-5"/><path d="M15 12H3"/>',
};
export function icon(name) {
  const s = h('span', { class: 'ico', 'aria-hidden': 'true' });
  s.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;
  return s;
}

// Yes/no question in a native <dialog>: Esc or "Ở lại" answers no.
export function confirmBox(question, yes) {
  return new Promise((done) => {
    // Answer straight from the buttons: the 'close' event alone was seen not to fire, leaving the question unanswered.
    let answered = false;
    const finish = (ok) => { if (answered) return; answered = true; if (d.open) d.close(); d.remove(); done(ok); };
    const d = h('dialog', { class: 'confirm' },
      h('p', {}, question),
      h('div', { class: 'row' },
        h('button', { onclick: () => finish(false) }, 'Ở lại'),
        h('button', { class: 'primary', onclick: () => finish(true) }, yes)));
    d.addEventListener('close', () => finish(false)); // Esc
    document.body.append(d);
    d.showModal();
  });
}

// Bug report form. send(text) saves it; the form stays open with the text kept when that fails.
export function reportBox(send) {
  const text = h('textarea', { rows: 5, maxlength: 500, placeholder: 'Ví dụ: đang chơi Ma sói, tới lượt mình mà không có nút nào để bấm' });
  const ok = h('button', { class: 'primary' }, 'Gửi');
  const close = () => { if (d.open) d.close(); d.remove(); };
  const d = h('dialog', { class: 'confirm report', 'aria-label': 'Báo lỗi' },
    h('form', { onsubmit: async (e) => {
      e.preventDefault();
      const t = text.value.trim();
      if (!t) return text.focus();
      ok.disabled = true;
      try { await send(t); close(); toast('Đã gửi, cảm ơn bạn'); } catch { ok.disabled = false; toast('Chưa gửi được, thử lại nhé'); }
    } },
      h('label', {}, 'Bạn gặp lỗi gì?', text),
      h('p', { class: 'muted' }, 'Gửi kèm tên game và loại trình duyệt để dễ tìm lỗi. Không gửi biệt danh hay mã phòng.'),
      h('div', { class: 'row' }, h('button', { type: 'button', onclick: close }, 'Đóng'), ok)));
  d.addEventListener('close', () => d.remove()); // Esc
  document.body.append(d);
  d.showModal();
}

// How-to-play dialog: guide = { title, sections: [[heading, [lines]]] }. Other games of the same tile are chips on top.
export function helpBox(getGuide, kinds, current) {
  const d = h('dialog', { class: 'help', 'aria-label': 'Cách chơi' });
  const draw = (kind) => {
    const g = getGuide(kind);
    d.replaceChildren(
      kinds.length > 1 && h('div', { class: 'help-kinds' }, kinds.map(([k, label]) =>
        h('button', { type: 'button', class: 'chip-btn' + (k === kind ? ' on' : ''), 'aria-pressed': String(k === kind), onclick: () => draw(k) }, label))),
      h('h2', {}, g.title),
      ...g.sections.map(([head, lines]) => {
        const list = h('ul', {}, lines.map((l) => h('li', {}, l)));
        // long lists (Ma sói roles, card lists) stay folded so the basics fit on one screen
        return lines.length > 8 ? h('details', { class: 'help-more' }, h('summary', {}, h('h3', {}, `${head} (${lines.length})`)), list) : h('section', {}, h('h3', {}, head), list);
      }),
      h('div', { class: 'row' }, h('button', { class: 'primary', onclick: () => d.close() }, 'Đóng')));
    d.scrollTop = 0;
    d.querySelector('.help-kinds .on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  };
  draw(current);
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
  d.querySelector('.help-kinds .on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}

// ---------- Card table pieces shared by the card games ----------
// The felt: draw pile on the left (a button when you may draw), the last card played on the right.
export function felt({ count, onDraw, drawText = 'Rút bài', top, topText = 'Lá vừa đánh', info }) {
  const pile = h(onDraw ? 'button' : 'div', { class: 'pile' + (onDraw ? ' can' : ''), onclick: onDraw || null,
    'aria-label': onDraw ? `${drawText}. Chồng bài còn ${count} lá` : `Chồng bài còn ${count} lá` },
    h('span', { class: 'back b3', 'aria-hidden': 'true' }), h('span', { class: 'back b2', 'aria-hidden': 'true' }),
    h('span', { class: 'back b1', 'aria-hidden': 'true' }, h('b', {}, String(count))),
    h('small', {}, onDraw ? drawText : 'Chồng rút'));
  const slot = h('div', { class: 'discard' }, h('div', { class: 'slot' }, top || h('span', { class: 'empty' }, 'Chưa có lá nào')), h('small', {}, topText));
  return h('div', { class: 'felt' }, pile, slot, info && h('div', { class: 'felt-info' }, info));
}
// One line that says what to do now. mine = it is your move.
export const coach = (text, mine) => text && h('p', { class: 'coach' + (mine ? ' mine' : ''), role: 'status', 'aria-live': 'polite' }, text);
// Players around the table: [{ name, count, turn, me, out, note, extra }].
export const seatsBar = (list) => h('div', { class: 'seats-bar' }, list.map((p) => h('div', { class: 'seat' + (p.turn ? ' turn' : '') + (p.out ? ' out' : '') + (p.me ? ' me' : '') },
  h('span', { class: 'mini-backs', 'aria-hidden': 'true' }, ...Array.from({ length: Math.min(p.count ?? 0, 5) }, () => h('i'))),
  h('strong', {}, p.name + (p.me ? ' (bạn)' : '')), h('small', {}, p.note ?? `${p.count} lá`), p.extra)));

// Big announcement over the game for a moment ("Cấm lượt!", "Đảo chiều!"). Several in a row are queued.
// The icon argument is kept for old callers but not drawn: words and the tone colour carry it.
// Also read out to screen readers through a polite live region.
const calloutQueue = [];
let calloutBusy = false;
export function callout(icon, text, tone = '') {
  calloutQueue.push({ text, tone });
  if (calloutQueue.length > 4) calloutQueue.splice(0, calloutQueue.length - 4); // never fall far behind the game
  if (!calloutBusy) nextCallout();
}
function nextCallout() {
  const c = calloutQueue.shift();
  if (!c) { calloutBusy = false; return; }
  calloutBusy = true;
  const el = h('div', { class: `callout ${c.tone}`, role: 'status', 'aria-live': 'polite' }, h('span', {}, c.text));
  document.body.append(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); nextCallout(); }, 250); }, 1500);
}

// Event log ("Diễn biến"): the 3 newest lines stay visible, older ones fold into "Xem hết". items = <li> nodes, oldest first.
export function logBox(items, title = 'Diễn biến') {
  if (!items.length) return null;
  const old = items.slice(0, -3);
  return h('section', { class: 'logbox' }, h('h3', {}, title),
    old.length > 0 && h('details', {}, h('summary', {}, `Xem hết (${items.length} dòng)`), h('ol', { class: 'log' }, old)),
    h('ol', { class: 'log', start: old.length + 1 }, items.slice(-3)));
}
