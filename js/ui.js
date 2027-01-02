import { art } from './art.js';
import { pileArt } from './piles.js';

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

export const show = (root, ...nodes) => {
  const steady = holdView(root);
  root.replaceChildren(...nodes.filter((n) => n != null && n !== false));
  steady();
  dealIn(root);
};

// A redraw must not move the page under the player's eyes. Before it, note where the block being used (or the first one in view) sits;
// after it, scroll by however far that block moved, and keep the page long enough so the browser does not pull it up.
let pressY = null, pressAt = 0;
globalThis.addEventListener?.('pointerdown', (e) => { pressY = e.clientY; pressAt = performance.now(); }, { passive: true, capture: true });
const blocksOf = (root) => {
  const n = {}, out = new Map();
  // card rows first, counted from the bottom because the player's own hand comes last: it has to stay under the finger
  for (const el of [...root.querySelectorAll(ROWS)].reverse()) { const k = `row.${el.className}`; n[k] = (n[k] ?? 0) + 1; out.set(`${k}#${n[k]}`, el); }
  for (const el of root.children) { const k = `${el.tagName}.${el.className}`; n[k] = (n[k] ?? 0) + 1; out.set(`${k}#${n[k]}`, el); }
  return { n, out };
};
function holdView(root) {
  if (!root.isConnected || !root.firstElementChild || scrollY < 1) return () => { root.style.minHeight = ''; };
  const old = blocksOf(root), boxes = [...old.out].map(([id, el]) => [id, el.getBoundingClientRect()]).filter(([, b]) => b.height && b.bottom > 0 && b.top < innerHeight);
  const used = boxes.filter(([, b]) => performance.now() - pressAt < 1500 && b.top <= pressY && b.bottom >= pressY).sort((a, b) => a[1].height - b[1].height), height = root.offsetHeight;
  return () => {
    const now = blocksOf(root), kind = (id) => id.slice(0, id.lastIndexOf('#'));
    const hit = [...used, ...boxes].find(([id]) => now.out.has(id) && (id.startsWith('row.') || now.n[kind(id)] === old.n[kind(id)]));
    root.style.minHeight = '';
    if (!hit) return; // another screen: let the browser place it
    root.style.minHeight = `${height + innerHeight}px`; // room to measure and scroll without being clamped
    const move = now.out.get(hit[0]).getBoundingClientRect().top - hit[1].top;
    if (Math.abs(move) >= 1) scrollBy({ top: move, behavior: 'instant' });
    const need = innerHeight - root.getBoundingClientRect().top - (parseFloat(getComputedStyle(root.parentElement).paddingBottom) || 0);
    root.style.minHeight = `${Math.max(0, Math.min(Math.ceil(need), height + innerHeight))}px`;
  };
}

// Your turn: bring el on screen only when it cannot be seen at all, never nudge a page that already shows it.
export function reveal(el) {
  const b = el?.getBoundingClientRect();
  if (b && (b.top > innerHeight - 60 || b.bottom < 60)) el.scrollIntoView({ block: 'nearest' });
}

// Card rows: a card that was not in the same row last render flies in (dealing, drawing, a card played to the table).
// Rows are matched by class and order, cards by their label, so only new cards move.
const ROWS = '.hand:not(.static), .gp-board, .lhand, .dishes, .mjhand, .tshand, .whand, .dm-hand, .dm-line, .ghand, .greed-cards, .dl-hand, .vt-hand, .vb-hand, .mxhand, .tchand, .rt-hand, .sk-hand, .tri-hand, .nc-hand, .hand2';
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
  chat: '<path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/><path d="M7.5 9.5h9M7.5 13h6"/>',
  home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-6h4v6"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><path d="M12 7.5v.01"/>',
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

// What the site keeps, who can read it, and credits. Keep it true when stored data changes (database.rules.json).
const ABOUT = [
  ['Trang này là gì', ['Trang chơi chung cho gia đình và bạn bè, miễn phí.', 'Điểm trong game là điểm ảo, không đổi ra tiền hay quà. Đừng dùng trang để cá cược tiền thật.']],
  ['Trang lưu gì', ['Biệt danh bạn tự đặt. Bạn không cần dùng tên thật.', 'Trò Chơi một mình: ván dở và kỷ lục chỉ nằm trong máy của bạn.', 'Một mã ngẫu nhiên để máy nhận ra bạn trong phòng. Không cần email, số điện thoại hay mật khẩu.', 'Tin nhắn, hình vẽ, câu trả lời và diễn biến ván trong phòng.', 'Số người chơi, bộ vai và phe thắng của ván Ma sói, không kèm tên, để chỉnh cho cân bằng.', 'Báo lỗi bạn gửi, kèm tên game và loại trình duyệt.', 'Trên máy bạn: Biệt danh, mã phòng gần nhất và vài lựa chọn.']],
  ['Ai đọc được', ['Người trong phòng thấy biệt danh và những gì trò chơi hiện ra.', 'Máy của chủ phòng giữ luật nên có dữ liệu của ván.', 'Người làm trang xem được dữ liệu và báo lỗi khi cần sửa lỗi hoặc xóa.', 'Dữ liệu nằm trên Firebase của Google. Trang không bán dữ liệu và không có quảng cáo.']],
  ['Khi nào xóa', ['Chủ phòng bấm Rời khi không còn ai khác trong phòng thì tin nhắn, tên người chơi và ván chơi được xóa.', 'Nếu chủ phòng tắt ngang trình duyệt thì dữ liệu ở lại tới khi được dọn tay.', 'Muốn xóa sớm thì gửi mã phòng qua nút Báo lỗi.']],
  ['Bạn nhỏ chơi', ['Hỏi ba mẹ trước khi chơi. Đừng gửi tên thật, địa chỉ, trường học hay số điện thoại trong tin nhắn.']],
  ['Ghi công', ['Cờ Tư Lệnh: Luật của ông Nguyễn Quí Hải.', 'Mã QR: Thư viện qrcode-generator của Kazuhiko Arase, giấy phép MIT.', 'Hình và âm thanh do trang tự làm.', 'Bạn là chủ của một nội dung và thấy chưa ổn thì gửi qua nút Báo lỗi.']],
];
export function aboutBox() {
  const d = h('dialog', { class: 'help', 'aria-label': 'Thông tin và quyền riêng tư' }, h('h2', {}, 'Thông tin và quyền riêng tư'),
    ABOUT.map(([head, lines]) => [h('h3', {}, head), h('ul', {}, lines.map((l) => h('li', {}, l)))]).flat(),
    h('div', { class: 'row' }, h('button', { class: 'primary', onclick: () => d.close() }, 'Đóng')));
  d.addEventListener('close', () => d.remove()); // Esc
  document.body.append(d);
  d.showModal();
}

// How-to-play dialog: guide = { title, sections: [[heading, [lines]]] }. Other games of the same tile are chips on top.
export function helpBox(getGuide, kinds, current, figure = () => null) { // figure(kind, heading): a drawing that replaces a section's lines
  const d = h('dialog', { class: 'help', 'aria-label': 'Cách chơi' });
  const draw = (kind) => {
    const g = getGuide(kind);
    d.replaceChildren(
      kinds.length > 1 && h('div', { class: 'help-kinds' }, kinds.map(([k, label]) =>
        h('button', { type: 'button', class: 'chip-btn' + (k === kind ? ' on' : ''), 'aria-pressed': String(k === kind), onclick: () => draw(k) }, label))),
      h('h2', {}, g.title),
      ...g.sections.map(([head, lines]) => {
        const pic = figure(kind, head);
        if (pic) return h('section', {}, h('h3', {}, head), pic);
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
// The table: draw pile on the left (a button when you may draw), the last card played on the right. theme picks the look in piles.js.
export function felt({ art, theme, count, onDraw, drawText = 'Rút bài', top, topText = 'Lá vừa đánh', ring, info }) {
  const pile = h(onDraw ? 'button' : 'div', { class: 'pile' + (onDraw ? ' can' : ''), onclick: onDraw || null,
    'aria-label': onDraw ? `${drawText}. Chồng bài còn ${count} lá` : `Chồng bài còn ${count} lá` },
    art ?? pileArt(theme, count), h('b', {}, onDraw ? drawText : 'Chồng rút'), h('small', {}, `còn ${count} lá`));
  const slot = h('div', { class: 'discard' }, h('div', { class: 'slot' }, ring, top || h('span', { class: 'empty' }, 'Chưa có lá nào')), h('b', {}, topText));
  return h('div', { class: `felt t-${theme}` }, pile, slot, info && h('div', { class: 'felt-info' }, info));
}
// One line that says what to do now. mine = it is your move.
export const coach = (text, mine) => text && h('p', { class: 'coach' + (mine ? ' mine' : ''), role: 'status', 'aria-live': 'polite' }, text);
// Players around the table: [{ name, count, turn, me, out, note, extra }].
export const seatsBar = (list) => h('div', { class: 'seats-bar' }, list.map((p) => h('div', { class: 'seat' + (p.turn ? ' turn' : '') + (p.out ? ' out' : '') + (p.me ? ' me' : '') },
  h('span', { class: 'mini-backs', 'aria-hidden': 'true' }, ...Array.from({ length: Math.min(p.count ?? 0, 5) }, () => h('i'))),
  h('strong', {}, p.name + (p.me ? ' (bạn)' : '')), h('small', {}, p.note ?? `${p.count} lá`), p.extra)));

// Big announcement over the game for a moment ("Cấm lượt!", "Đảo chiều!"). Several in a row are queued.
// art names a drawing below for the big moments; anything else shows words and the tone colour only.
const CALL_ART = {
  grave: '<path d="M18 84V40a32 32 0 0 1 64 0v44z" fill="#9aa1ab" stroke="#2b2f36" stroke-width="3"/><path d="M50 26v34M38 38h24" stroke="#3f454e" stroke-width="7"/><path d="M4 88q10-10 16-4 6-12 14-2 8-10 16 0 10-10 17 1 8-9 13 0 8-6 16 5z" fill="#3f7a45" stroke="#1d3d22" stroke-width="2"/>',
  rope: '<path d="M14 92V10h58" fill="none" stroke="#6b4522" stroke-width="9"/><path d="M14 34 38 10" stroke="#6b4522" stroke-width="6"/><path d="M4 92h40" stroke="#4b2f14" stroke-width="8"/><path d="M66 12v26" stroke="#d9b678" stroke-width="5"/><ellipse cx="66" cy="54" rx="13" ry="16" fill="none" stroke="#d9b678" stroke-width="5"/>',
  sun: '<circle cx="50" cy="58" r="22" fill="#f4b13c"/><g stroke="#f4b13c" stroke-width="6"><path d="M50 26V10M27 35 16 24M73 35l11-11M18 58H4M96 58H82"/></g><path d="M0 74h100v20H0z" fill="#3f7a45"/>',
  moon: '<path d="M64 14a38 38 0 1 0 22 56A34 34 0 0 1 64 14z" fill="#d9ddf5"/><path d="M82 22l3 7 7 3-7 3-3 7-3-7-7-3 7-3zM20 12l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#f4e3a0"/>',
  calm: '<path d="M10 50 50 16l40 34v40H10z" fill="#c98d52" stroke="#4b2f14" stroke-width="3"/><path d="M4 54 50 12l46 42" fill="none" stroke="#8d3b2b" stroke-width="9"/><path d="M40 90V62h20v28z" fill="#5b3717"/><path d="M20 58h12v12H20zM68 58h12v12H68z" fill="#ffdf80"/>',
  cup: '<path d="M28 12h44v24a22 22 0 0 1-44 0z" fill="#f0b429" stroke="#6b4a08" stroke-width="3"/><path d="M28 18H12q0 24 20 26M72 18h16q0 24-20 26" fill="none" stroke="#f0b429" stroke-width="6"/><path d="M46 58h8v16h-8zM30 74h40v12H30z" fill="#c98d14"/>',
};
// Also read out to screen readers through a polite live region.
const calloutQueue = [];
let calloutBusy = false;
let opening = null; // () => [drawing, line above the title] for the banner of a new game, set by the room
export const setOpening = (f) => { opening = f; };
export function callout(art, text, tone = '') {
  if (tone === 'start') clearCallouts(); // a new game: drop what is left from the last one
  calloutQueue.push({ art: CALL_ART[art], text, tone });
  if (calloutQueue.length > 3) calloutQueue.splice(0, calloutQueue.length - 3); // never fall far behind the game
  if (!calloutBusy) nextCallout();
}
export const cupArt = () => { const s = h('span', { class: 'callout-art', 'aria-hidden': 'true' }); s.innerHTML = `<svg viewBox="0 0 100 100">${CALL_ART.cup}</svg>`; return s; };
export function clearCallouts() { calloutQueue.length = 0; document.querySelector('.callout')?.classList.add('out'); } // old news must not cover what happens now
function nextCallout() {
  const c = calloutQueue.shift();
  if (!c) { calloutBusy = false; return; }
  calloutBusy = true;
  const [pic, top] = c.tone === 'start' ? opening?.() ?? [] : [];
  const el = h('div', { class: `callout ${c.tone}${c.art ? ' big' : ''}`, role: 'status', 'aria-live': 'polite' }, pic, top && h('small', {}, top), c.art && h('span', { class: 'callout-art', 'aria-hidden': 'true' }), h('span', {}, c.text));
  if (c.art) el.querySelector('.callout-art').innerHTML = `<svg viewBox="0 0 100 100">${c.art}</svg>`; // fixed markup above
  document.body.append(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); nextCallout(); }, 250); }, Math.min(4000, Math.max(c.art ? 2200 : 1400, c.text.length * 55))); // longer text stays longer
}

// Event log ("Diễn biến"): the 3 newest lines stay visible, older ones fold into "Xem hết". items = <li> nodes, oldest first.
let logOpen = false; // stays as the player left it across redraws
export function logBox(items, title = 'Diễn biến') {
  if (!items.length) return null;
  const old = items.slice(0, -3);
  return h('section', { class: 'logbox' }, h('h3', {}, title),
    old.length > 0 && h('details', { open: logOpen, ontoggle: (e) => { logOpen = e.target.open; } }, h('summary', {}, `Xem hết (${items.length} dòng)`), h('ol', { class: 'log' }, old)),
    h('ol', { class: 'log', start: old.length + 1 }, items.slice(-3)));
}
