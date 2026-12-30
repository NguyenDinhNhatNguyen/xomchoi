// The screen for games played alone, not a room screen (those are the ui.js files). State, best results and the unfinished game stay in this browser.
import { h, show, toast, icon, confirmBox, helpBox, coach } from '../../ui.js';
import { guide, familyOf } from '../../help.js';
import { sound, play } from '../../fx.js';
import { SOLO } from './engine.js';
import { cardEl } from '../deck/ui.js';
import { val } from './cards.js';
import { PEERS, clash } from './sudoku.js';
import { count } from './mines.js';
import { top } from './merge.js';
import { power, typeOf, canRun, canArm, HP } from './dungeon.js';
import { SUMS, WORTH, LAST, line, mayDrop } from './pairs.js';

const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or off: the game still works */ } };
const clockText = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const PIPS = [[], [4], [2, 6], [2, 4, 6], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const pips = (n) => Array.from({ length: 9 }, (_, i) => h('i', { class: PIPS[n].includes(i) ? 'on' : '' }));

// Hầm ngục pictures: four kinds of monster by strength, a blade that grows with its number, a potion that fills with its number.
const INK = 'stroke="#1d1a24" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
const MONSTER = [
  `<path d="M8 50c0-18 8-28 22-28s22 10 22 28c-6 4-10-2-15 1s-9-2-14 0-10 2-15-1z" fill="#79b356" ${INK}/><circle cx="23" cy="36" r="4" fill="#fff"/><circle cx="37" cy="36" r="4" fill="#fff"/><circle cx="24" cy="37" r="2"/><circle cx="36" cy="37" r="2"/><path d="M25 45q5 4 10 0" fill="none" ${INK}/>`, // slime
  `<path d="M30 28C22 14 10 14 2 22c5 2 7 7 7 13 4-3 8-2 11 3 2-3 5-3 10-3s8 0 10 3c3-5 7-6 11-3 0-6 2-11 7-13-8-8-20-8-28 6z" fill="#6b4a8e" ${INK}/><path d="M24 24l1-8 5 5 5-5 1 8" fill="#6b4a8e" ${INK}/><circle cx="26" cy="29" r="2" fill="#f7d44c"/><circle cx="34" cy="29" r="2" fill="#f7d44c"/><path d="M27 35l2 4 1-4M31 35l1 4 2-4" fill="#fff" stroke="#1d1a24"/>`, // bat
  `<path d="M12 28c0-13 8-20 18-20s18 7 18 20c0 7-3 10-6 12v8H18v-8c-3-2-6-5-6-12z" fill="#ece5d3" ${INK}/><circle cx="22" cy="28" r="6" fill="#1d1a24"/><circle cx="38" cy="28" r="6" fill="#1d1a24"/><circle cx="23" cy="28" r="2" fill="#e2565f"/><circle cx="37" cy="28" r="2" fill="#e2565f"/><path d="M30 34l-3 5h6zM24 42v6M30 42v6M36 42v6" fill="#1d1a24" ${INK}/>`, // skull
  `<path d="M14 20 8 4l13 9c5-3 13-3 18 0L52 4l-6 16c4 6 3 14-2 19l-6 11c-4 5-12 5-16 0l-6-11c-5-5-6-13-2-19z" fill="#b8323a" ${INK}/><path d="M19 25l9 4M41 25l-9 4" ${INK}/><circle cx="24" cy="31" r="2.500" fill="#f7d44c"/><circle cx="36" cy="31" r="2.500" fill="#f7d44c"/><circle cx="27" cy="42" r="1.500"/><circle cx="33" cy="42" r="1.500"/><path d="M23 47l3 4 2-4 2 4 2-4 2 4 3-4" fill="#fff" stroke="#1d1a24"/>`, // dragon
];
function dungeonArt(c) {
  const p = power(c), t = typeOf(c), el = h('span', { class: 'mid dg-art', 'aria-hidden': 'true' }), top0 = 34 - p * 3, fill = 50 - p * 2.6;
  el.innerHTML = `<svg viewBox="0 0 60 58">${t === 'monster' ? MONSTER[p < 6 ? 0 : p < 10 ? 1 : p < 13 ? 2 : 3]
    : t === 'weapon' ? `<g transform="rotate(35 30 30)"><path d="M26 40V${top0}l4-6 4 6v${40 - top0}z" fill="#cfd8e3" ${INK}/><path d="M30 ${top0}V38" stroke="#8ea0b5" stroke-width="1.500"/><path d="M20 41h20" stroke="#8a5a1e" stroke-width="5" stroke-linecap="round"/><path d="M30 43v9" stroke="#5b3a22" stroke-width="5" stroke-linecap="round"/><circle cx="30" cy="54" r="2.600" fill="#f0b429"/></g>`
      : `<clipPath id="pt${c}"><path d="M25 8h10v12l10 18c3 7-1 14-8 14H23c-7 0-11-7-8-14l10-18z"/></clipPath><g clip-path="url(#pt${c})"><path d="M0 0h60v58H0z" fill="#e9f1f2"/><path d="M0 ${fill}h60v58H0z" fill="#d5343f"/><circle cx="26" cy="46" r="2" fill="#fff8"/><circle cx="34" cy="42" r="1.500" fill="#fff8"/></g><path d="M25 8h10v12l10 18c3 7-1 14-8 14H23c-7 0-11-7-8-14l10-18z" fill="none" ${INK}/><path d="M23 6h14" stroke="#8a5a1e" stroke-width="5" stroke-linecap="round"/>`}</svg>`;
  return el;
}

export function mount(app, id, back) {
  const G = SOLO[id], key = `choichung-solo-${id}`;
  let mode = G.MODES?.[0]?.[0] ?? '', s = null, past = [], secs = 0, sel = null, note = false, flagging = false, pairing = [], ghost = null, dragged = false;
  const root = h('div', { class: `solo-play s-${id}` }), clock = h('b', {}), info = h('div', { class: 'solo-info' });
  const bestKey = () => `${key}-best-${mode}`;
  const status = () => G.status(s);

  function save() { write(key, { s, mode, secs }); }
  function begin(m = mode) { mode = m; s = G.create(mode, Math.random); past = []; secs = 0; clear(); save(); paint(); }
  function clear() { sel = null; pairing = []; }
  function result() { return G.best === 'time' ? secs : G.best === 'moves' ? G.moves(s) : G.score(s); }
  const say = (v) => (G.best === 'time' ? clockText(v) : G.best === 'moves' ? `${v} nước` : `${v} điểm`);
  function act(a, quiet = false) {
    let next;
    try { next = G.act(s, a, Math.random); } catch (e) { if (!quiet) toast(e.message); return false; }
    if (G.undo) { past.push(s); if (past.length > 300) past.shift(); }
    s = next;
    clear();
    const end = status();
    if (end) {
      const v = result(), old = read(bestKey()), better = end !== 'lost' && (old == null || (G.best === 'score' ? v > old : v < old));
      s = { ...s, end: { v, record: better && old != null } };
      if (better) write(bestKey(), v);
      play([end === 'lost' ? 'lose' : 'win']);
    } else sound('card');
    save();
    paint();
    return true;
  }
  const undo = () => { if (!past.length) return; s = past.pop(); clear(); save(); paint(); };
  const fresh = async (m) => { if (status() || !past.length && secs < 20 || await confirmBox('Bỏ ván đang chơi và chia ván mới?', 'Ván mới')) begin(m); else paint(); };

  // ---------- cards and dominoes: tap a pile then tap where it goes, or drag ----------
  const targets = () => (id === 'klondike' ? ['f', ...s.tabs.map((_, i) => 't' + i)] : id === 'freecell' ? ['f', 'c0', 'c1', 'c2', 'c3', ...s.tabs.map((_, i) => 't' + i)] : ['f', ...s.tabs.map((_, i) => 't' + i)]);
  const go = (to) => sel && G.can(s, sel.from, to, sel.n) && act({ kind: 'move', from: sel.from, to, n: sel.n });
  function tap(from, n) {
    if (status()) return;
    if (sel && sel.from === from && sel.n === n) { if (!(G.can(s, from, 'f', n) && act({ kind: 'move', from, to: 'f', n }))) { clear(); paint(); } return; } // second tap sends it home
    if (sel && go(from)) return;
    if (!n || !G.picked(s, from, n).length) { if (sel) { clear(); paint(); } else if (n) toast('Nhóm này chưa xếp đúng thứ tự nên chưa nhấc lên được'); return; }
    sel = { from, n };
    paint();
  }
  // Drop zones carry data-to. A press that moves becomes a drag; a press that does not is a tap (the click event).
  function drag(e) {
    const el = e.target.closest('[data-from]');
    if (!el || status() || e.button > 0) return;
    const from = el.dataset.from, n = Number(el.dataset.n), x0 = e.clientX, y0 = e.clientY;
    if (!G.picked(s, from, n).length) return;
    const pile = [...root.querySelectorAll(`[data-from="${from}"]`)].slice(-n), move = (ev) => {
      if (!ghost) {
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 8) return;
        sel = { from, n };
        const r = pile[0].getBoundingClientRect();
        ghost = h('div', { class: 'solo-ghost' }, pile.map((p) => { const c = p.cloneNode(true), q = p.getBoundingClientRect(); c.style.cssText += `;position:absolute;margin:0;left:0;top:${q.top - r.top}px;width:${q.width}px;height:${q.height}px`; return c; }));
        ghost.className = `solo-ghost solo-play s-${id}`;
        ghost.style.left = `${r.left}px`; ghost.style.top = `${r.top}px`;
        document.body.append(ghost);
        pile.forEach((p) => { p.style.opacity = '.25'; });
        mark();
      }
      ghost.style.transform = `translate(${ev.clientX - x0}px, ${ev.clientY - y0}px)`;
      ev.preventDefault();
    }, up = (ev) => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      if (!ghost) return;
      ghost.remove(); ghost = null;
      dragged = true; setTimeout(() => { dragged = false; }, 0); // swallow the click that follows a drag
      const to = ev.type === 'pointerup' && document.elementsFromPoint(ev.clientX, ev.clientY).map((x) => x.closest?.('[data-to]')).find((x) => x && root.contains(x))?.dataset.to;
      if (!to || !go(to)) { clear(); paint(); }
    };
    window.addEventListener('pointermove', move, { passive: false }); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }
  const mark = () => root.querySelectorAll('[data-to]').forEach((z) => z.classList.toggle('can', !!sel && z.dataset.to !== sel.from && G.can(s, sel.from, z.dataset.to, sel.n)));
  const isSel = (from, n) => sel?.from === from && n <= sel.n;
  const click = (f) => () => { if (!dragged) f(); };
  const card = (c, from, n, extra = {}) => { const el = cardEl(c, { onclick: click(() => tap(from, n)), sel: isSel(from, n), ...extra }); el.dataset.from = from; el.dataset.n = n; return el; };
  const slot = (to, label, text, ...kids) => h('div', { class: 'cslot', 'data-to': to, role: 'button', tabindex: 0, 'aria-label': label, onclick: click(() => sel && !go(to) && (clear(), paint())) }, h('span', { class: 'ghosted', 'aria-hidden': 'true' }, text), ...kids);
  const SUIT = ['♠', '♣', '♦', '♥'];
  const found = () => s.found.map((n, i) => { const c = n ? topOf(i, n) : null; return slot('f', `Ô đích ${SUIT[i]}, đã có ${n} lá`, SUIT[i], c != null && (id === 'klondike' ? card(c, 'f' + i, 1) : cardEl(c))); });
  const topOf = (i, n) => Array.from({ length: 52 }, (_, c) => c).find((c) => (c & 3) === i && val(c) === n);
  const column = (t, i, down = 0) => {
    const n = t.length, step = Math.min(26, Math.max(14, 300 / Math.max(1, n - down))); // long columns close up
    let y = 0;
    const kids = t.map((c, k) => {
      const el = k < down ? h('span', { class: 'dcard back', role: 'img', 'aria-label': 'Lá úp' }) : card(c, 't' + i, n - k, { onclick: click(() => tap('t' + i, sel && sel.from !== 't' + i ? 1 : n - k)) });
      el.style.top = `${y}px`;
      y += k < down ? 9 : step;
      return el;
    });
    return h('div', { class: 'ccol', 'data-to': 't' + i, style: `--len:${y}px`, onclick: (e) => { if (e.target === e.currentTarget && sel && !dragged && !go('t' + i)) { clear(); paint(); } } }, !n && h('span', { class: 'ghosted' }, id === 'klondike' ? 'K' : ''), kids);
  };
  const autoBtn = () => G.auto(s) && h('button', { onclick: async () => { for (let a; (a = !status() && G.auto(s)); ) { if (!act(a, true)) break; await new Promise((r) => setTimeout(r, 120)); } } }, 'Dồn hết lên ô đích');
  const tip = (rest) => coach(sel ? 'Chạm chỗ viền sáng để đặt xuống. Chạm lại lần nữa để đưa lên ô đích.' : rest, true);

  const RENDER = {
    klondike: () => [
      h('div', { class: 'cfelt k7', onpointerdown: drag },
        h('div', { class: 'ctop' },
          h('button', { class: 'cslot stock', 'aria-label': `Chồng rút còn ${s.stock.length} lá`, onclick: () => act({ kind: 'draw' }) }, s.stock.length ? h('span', { class: 'dcard back' }) : h('span', { class: 'ghosted' }, 'Lật lại'), h('small', {}, s.stock.length)),
          h('div', { class: 'cwaste' }, s.waste.slice(-3).map((c, i, a) => (i === a.length - 1 ? card(c, 'w', 1) : cardEl(c)))),
          ...found()),
        h('div', { class: 'ccols' }, s.tabs.map((t, i) => column(t, i, s.down[i])))),
      tip('Chạm một lá rồi chạm chỗ muốn đặt, hoặc kéo thả. Xếp giảm dần, xen kẽ đỏ đen.'),
      autoBtn(),
    ],
    freecell: () => [
      h('div', { class: 'cfelt k8', onpointerdown: drag },
        h('div', { class: 'ctop' }, s.cells.map((c, i) => slot('c' + i, `Ô tạm ${i + 1}`, 'tạm', c != null && card(c, 'c' + i, 1))), ...found()),
        h('div', { class: 'ccols' }, s.tabs.map((t, i) => column(t, i)))),
      tip('Bốn ô bên trái để tạm, mỗi ô một lá. Xếp cột giảm dần, xen kẽ đỏ đen.'),
      autoBtn(),
    ],
    dominocell: () => {
      const bone = (t, from, n) => { const el = h(from ? 'button' : 'span', { class: 'vbone' + (from && isSel(from, n) ? ' sel' : ''), 'aria-label': `${t[0]}-${t[1]}`, onclick: from && click(() => tap(from, sel && sel.from !== from ? 1 : n)) }, h('span', { class: 'dh' }, pips(t[0])), h('span', { class: 'dh' }, pips(t[1]))); if (from) { el.dataset.from = from; el.dataset.n = n; } return el; };
      return [
        h('div', { class: 'cfelt dfelt', onpointerdown: drag }, s.tabs.map((t, k) => h('div', { class: 'dcol' },
          h('div', { class: 'dhome', 'data-to': k ? 'f' : null, onclick: click(() => sel && !go('f') && (clear(), paint())) }, h('small', {}, k ? (s.home[k] === k ? 'đủ' : `cần ${k}-${s.home[k] + 1}`) : ''), k > 0 && bone([k, s.home[k]])),
          h('div', { class: 'dstack', 'data-to': 't' + k, onclick: (e) => { if (e.target === e.currentTarget && sel && !dragged && !go('t' + k)) { clear(); paint(); } } }, !t.length && h('span', { class: 'ghosted' }, 'trống'), t.map((x, i) => bone(x, 't' + k, t.length - i)))))),
        tip('Đặt quân xuống dưới quân có số dưới lớn hơn đúng 1. Hàng trên cùng xếp dần từ 1 tới đủ.'),
        h('p', { class: 'muted center' }, `Đã đi ${s.moves} nước.`),
        autoBtn(),
      ];
    },
    sudoku: () => {
      const at = sel, v = at != null ? s.cells[at] : 0, left = (n) => 9 - s.cells.filter((c) => c === n).length;
      const put = (n) => (at == null ? toast('Chọn một ô trước đã') : keepSel(at, { kind: note ? 'note' : 'set', i: at, v: n }));
      return [
        h('div', { class: 'sdk', role: 'grid', 'aria-label': 'Bảng Sudoku' }, s.cells.map((c, i) => h('button', {
          class: ['sc', s.given[i] && 'given', i === at && 'at', at != null && i !== at && (PEERS[at].includes(i) && 'peer'), v && c === v && 'same', clash(s, i) && 'bad'].filter(Boolean).join(' '),
          'aria-label': `Hàng ${Math.floor(i / 9) + 1} cột ${i % 9 + 1}, ${c || 'trống'}`, onclick: () => { sel = i; paint(); },
        }, c || (s.notes[i] ? h('span', { class: 'notes' }, [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => h('i', {}, s.notes[i] & (1 << n) ? n : ''))) : '')))),
        h('div', { class: 'keys' }, [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => h('button', { onclick: () => put(n), disabled: !left(n) && !note, 'aria-label': `Số ${n}, còn ${left(n)}` }, h('b', {}, n), h('small', {}, left(n))))),
        h('div', { class: 'row center' },
          h('button', { class: note ? 'on-btn' : '', 'aria-pressed': String(note), onclick: () => { note = !note; paint(); } }, note ? 'Đang ghi nháp' : 'Ghi nháp'),
          h('button', { onclick: () => at != null && keepSel(at, { kind: 'clear', i: at }) }, 'Xóa ô'),
          h('button', { onclick: () => keepSel(at, { kind: 'hint', i: at ?? -1 }) }, `Gợi ý${s.hints ? ` (${s.hints})` : ''}`)),
        coach(at == null ? 'Chọn một ô trống, rồi bấm số bên dưới. Bàn phím cũng dùng được.' : 'Mỗi hàng, mỗi cột, mỗi khung 3x3 có đủ số 1 tới 9, không trùng.', true),
      ];
    },
    mines: () => {
      const flags = s.flag.filter(Boolean).length, over = status();
      return [
        h('div', { class: 'row center' }, h('strong', {}, `Còn ${s.n - flags} mìn`), h('button', { class: flagging ? 'on-btn' : '', 'aria-pressed': String(flagging), onclick: () => { flagging = !flagging; paint(); } }, flagging ? 'Chạm để cắm cờ' : 'Chạm để mở ô')),
        h('div', { class: 'mfield', style: `--w:${s.w}` }, s.open.map((o, i) => {
          const mine = s.mines?.[i], n = o && !mine ? count(s, i) : 0, showMine = over && mine;
          let held = null;
          const b = h('button', { class: `mc${o ? ' open' : ''}${n ? ` n${n}` : ''}${i === s.hit ? ' hit' : ''}`, 'aria-label': `Hàng ${Math.floor(i / s.w) + 1} cột ${i % s.w + 1}, ${s.flag[i] ? 'cắm cờ' : !o ? 'chưa mở' : n || 'trống'}`,
            onclick: () => { if (held === 'done') { held = null; return; } if (!over) act({ kind: flagging && !o ? 'flag' : 'open', i }); },
            oncontextmenu: (e) => { e.preventDefault(); if (!over && !o && held !== 'done') act({ kind: 'flag', i }); },
            onpointerdown: (e) => { if (e.pointerType === 'mouse' || o || over) return; held = setTimeout(() => { held = 'done'; act({ kind: 'flag', i }); }, 380); },
            onpointerup: () => { if (held !== 'done') { clearTimeout(held); held = null; } }, onpointercancel: () => { if (held !== 'done') clearTimeout(held); } },
          n || '');
          if (s.flag[i] && !(over && !mine)) b.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 3v14M4 17h7" stroke="#2a2230" stroke-width="1.8" fill="none"/><path d="M7.500 3.500 15.500 7 7.500 10.500z" fill="#d5343f"/></svg>';
          else if (showMine) b.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2v16M2 10h16M4.500 4.500l11 11M15.500 4.500l-11 11" stroke="#1d1a24" stroke-width="1.6"/><circle cx="10" cy="10" r="5" fill="#1d1a24"/><circle cx="8.300" cy="8.300" r="1.300" fill="#fff"/></svg>';
          else if (s.flag[i]) b.textContent = 'sai';
          return b;
        })),
        coach(!s.mines ? 'Chạm ô bất kỳ để bắt đầu. Lần đầu không bao giờ trúng mìn.' : 'Số trên ô là số mìn ở 8 ô xung quanh. Giữ lâu hoặc bấm chuột phải để cắm cờ.', !over),
      ];
    },
    merge: () => [
      h('p', { class: 'center mg-top' }, h('span', { class: 'muted' }, 'Điểm '), h('b', {}, s.points), h('span', { class: 'muted' }, '  Số lớn nhất '), h('b', {}, top(s))),
      h('div', { class: 'mgrid', style: `--n:${s.n}` }, s.cells.map((c, i) => h('div', { class: `mg v${c > 2048 ? 'big' : c}${i === s.last ? ' pop' : ''}` }, c || ''))),
      h('div', { class: 'mg-keys' }, [['up', '▲', 'Lên'], ['left', '◀', 'Trái'], ['down', '▼', 'Xuống'], ['right', '▶', 'Phải']].map(([d, t, l]) => h('button', { class: `k-${d}`, 'aria-label': l, onclick: () => act({ dir: d }, true) }, t))),
      coach(top(s) >= 2048 ? 'Đã có 2048! Chơi tiếp để lấy điểm cao hơn.' : 'Vuốt trên bàn, bấm nút hoặc phím mũi tên. Hai ô cùng số chạm nhau thì gộp lại.', true),
    ],
    dungeon: () => {
      const pick = sel != null ? s.room[sel] : null, t = pick != null ? typeOf(pick) : null, NAME = { monster: 'Quái', weapon: 'Vũ khí', potion: 'Bình máu' };
      const hurt = pick != null && t === 'monster' && s.weapon != null ? Math.max(0, power(pick) - power(s.weapon)) : 0;
      return [
        h('div', { class: 'dg-top' }, h('div', { class: 'dg-hp', role: 'meter', 'aria-valuenow': s.hp, 'aria-valuemin': 0, 'aria-valuemax': HP, 'aria-label': 'Máu' }, h('i', { style: `width:${Math.max(0, s.hp) / HP * 100}%` }), h('b', {}, `${Math.max(0, s.hp)}/${HP} máu`)), h('span', { class: 'muted' }, `Hầm còn ${s.deck.length} lá`)),
        h('div', { class: 'dg-room' }, s.room.map((c, i) => h('div', { class: `dg-card ${typeOf(c)}` }, pictured(c, { sel: i === sel, onclick: () => { sel = sel === i ? null : i; paint(); } }), h('small', {}, `${NAME[typeOf(c)]} ${power(c)}`)))),
        pick != null && h('div', { class: 'row center act-row' },
          t === 'monster' && s.weapon != null && h('button', { class: 'primary', disabled: !canArm(s, pick), onclick: () => act({ kind: 'take', i: sel, armed: true }) }, canArm(s, pick) ? `Đánh bằng vũ khí, mất ${hurt} máu` : 'Vũ khí không đánh được'),
          t === 'monster' && h('button', { class: s.weapon == null ? 'primary' : '', onclick: () => act({ kind: 'take', i: sel, armed: false }) }, `Tay không, mất ${power(pick)} máu`),
          t === 'weapon' && h('button', { class: 'primary', onclick: () => act({ kind: 'take', i: sel }) }, s.weapon != null ? 'Đổi sang vũ khí này' : 'Cầm vũ khí này'),
          t === 'potion' && h('button', { class: 'primary', onclick: () => act({ kind: 'take', i: sel }) }, s.drank ? 'Bỏ bình này, không hồi máu' : `Uống, hồi ${Math.min(HP - s.hp, power(pick))} máu`)),
        h('div', { class: 'dg-arm' }, h('span', { class: 'muted' }, 'Vũ khí'), s.weapon != null ? h('div', { class: 'hand small static' }, cardEl(s.weapon), s.slain.map((c) => cardEl(c))) : h('span', {}, 'Chưa có, đang đánh tay không'),
          s.slain.length > 0 && h('small', { class: 'muted' }, `Giờ chỉ đánh được quái nhỏ hơn ${power(s.slain.at(-1))}`)),
        canRun(s) && sel == null && h('div', { class: 'row center' }, h('button', { onclick: () => act({ kind: 'run' }) }, 'Bỏ chạy khỏi phòng này')),
        coach(`${s.said ? s.said + ' ' : ''}${sel == null ? (s.deck.length ? `Chọn một lá để xử lý. Phòng này còn phải làm ${3 - s.done} lá.` : 'Phòng cuối: xử lý hết các lá còn lại.') : 'Chọn cách xử lý lá này.'}`, true),
      ];
    },
    pairs: () => {
      const used = pairing, group = (i) => (used.indexOf(i) < 0 ? 0 : used.indexOf(i) < 2 ? 1 : 2), rest = used.length === 4 ? [0, 1, 2, 3, 4].find((i) => !used.includes(i)) : null;
      const sum = (a) => a.reduce((n, i) => n + s.dice[i], 0), ok = rest != null && mayDrop(s, rest), kept = Object.keys(s.dropped);
      return [
        h('div', { class: 'pr-dice' }, s.dice.map((d, i) => h('button', { class: `die3d g${group(i)}${i === rest ? ' out' : ''}`, 'aria-label': `Viên ${d}${group(i) ? `, cặp ${group(i)}` : ''}`, disabled: !!status(), onclick: () => { pairing = used.includes(i) ? used.filter((x) => x !== i) : used.length < 4 ? [...used, i] : used; paint(); } }, pips(d)))),
        h('p', { class: 'center', role: 'status' }, used.length >= 2 ? `Cặp một: ${sum(used.slice(0, 2))}. ` : '', rest != null ? `Cặp hai: ${sum(used.slice(2))}. Bỏ viên ${s.dice[rest]}.` : ''),
        !status() && h('div', { class: 'row center' }, h('button', { class: 'primary', disabled: !ok, onclick: () => act({ pairs: [used.slice(0, 2), used.slice(2)] }) }, 'Ghi điểm và đổ tiếp'), h('button', { disabled: !used.length, onclick: () => { clear(); paint(); } }, 'Chọn lại')),
        coach(status() ? '' : rest != null && !ok ? `Lần này phải bỏ một viên ${kept.join(' hoặc ')}.` : 'Chạm 2 viên cho cặp một, rồi 2 viên cho cặp hai. Viên còn lại bị bỏ.', true),
        h('div', { class: 'pr-board' },
          h('div', { class: 'pr-sums' }, SUMS.map((n) => h('div', { class: 'pr-row' }, h('b', {}, n), h('span', { class: 'ticks', 'aria-label': `${s.marks[n]} dấu` }, Array.from({ length: 10 }, (_, k) => h('i', { class: `${k < s.marks[n] ? 'on' : ''}${k === 4 ? ' five' : ''}` }))), h('small', {}, `+${WORTH[n]}`), h('em', { class: line(n, s.marks[n]) < 0 ? 'neg' : '' }, line(n, s.marks[n]))))),
          h('div', { class: 'pr-drop' }, h('strong', {}, 'Viên bỏ'), [0, 1, 2].map((k) => h('div', { class: 'pr-row' }, h('b', {}, kept[k] ?? '?'), h('span', { class: 'ticks' }, Array.from({ length: LAST }, (_, j) => h('i', { class: j < (s.dropped[kept[k]] ?? 0) ? 'on x' : '' }))))), h('small', { class: 'muted' }, `Một số bị bỏ ${LAST} lần là hết ván.`))),
        h('p', { class: 'center mg-top' }, h('span', { class: 'muted' }, 'Tổng điểm '), h('b', {}, G.score(s))),
      ];
    },
  };
  const pictured = (c, props) => { const el = cardEl(c, props); el.querySelector('.mid').replaceWith(dungeonArt(c)); return el; };
  const keepSel = (i, a) => { if (act(a) && !status()) { sel = i ?? null; paint(); } };

  function endCard(end) {
    const best = read(bestKey()), v = s.end?.v ?? result();
    return h('div', { class: 'card ' + (end === 'lost' ? 'lose' : 'win') }, h('h2', {}, end === 'lost' ? (id === 'dungeon' ? 'Bạn gục trong hầm' : id === 'mines' ? 'Trúng mìn rồi' : 'Hết nước đi') : end === 'over' ? 'Hết ván' : 'Bạn thắng!'),
      (end !== 'lost' || G.best === 'score') && h('p', {}, `${say(v)}.${s.end?.record ? ' Kỷ lục mới!' : ''}`), best != null && h('p', { class: 'muted' }, `Kỷ lục trên máy này: ${say(best)}`),
      h('div', { class: 'row center' }, h('button', { class: 'primary', onclick: () => begin() }, 'Ván mới'), end === 'lost' && G.undo && past.length > 0 && h('button', { onclick: undo }, 'Lùi một nước')));
  }
  function paint() {
    const end = status(), best = read(bestKey());
    info.replaceChildren(...[h('span', {}, 'Thời gian ', clock), best != null && h('span', { class: 'muted' }, `Kỷ lục ${say(best)}`)].filter(Boolean));
    clock.textContent = clockText(secs);
    undoBtn.disabled = !past.length || end === 'won';
    show(root, end && endCard(end), ...RENDER[id]());
    if (G.can) mark();
  }
  const undoBtn = h('button', { hidden: !G.undo, title: 'Lùi một nước', 'aria-label': 'Lùi một nước', onclick: undo }, 'Lùi');

  // ---------- keyboard, swipe, clock ----------
  const ARROWS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
  const onKey = (e) => {
    if (document.querySelector('dialog[open]') || e.target.closest?.('select, input, textarea') || status()) return;
    const dir = ARROWS[e.key];
    if (id === 'merge' && dir) { e.preventDefault(); act({ dir }, true); }
    if (id !== 'sudoku') return;
    if (dir) { e.preventDefault(); const i = sel ?? 40; sel = (i + { left: -1, right: 1, up: -9, down: 9 }[dir] + 81) % 81; paint(); }
    else if (/^[1-9]$/.test(e.key) && sel != null) keepSel(sel, { kind: note ? 'note' : 'set', i: sel, v: Number(e.key) });
    else if ((e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') && sel != null) keepSel(sel, { kind: 'clear', i: sel });
  };
  let from = null;
  const onDown = (e) => { from = id === 'merge' && e.target.closest('.mgrid') ? [e.clientX, e.clientY] : null; };
  const onUp = (e) => {
    if (!from) return;
    const dx = e.clientX - from[0], dy = e.clientY - from[1];
    from = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 24) act({ dir: Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up' }, true);
  };
  document.addEventListener('keydown', onKey);
  document.addEventListener('pointerdown', onDown);
  document.addEventListener('pointerup', onUp);
  const timer = setInterval(() => { if (document.hidden || status() || (id === 'mines' && !s.mines)) return; secs++; clock.textContent = clockText(secs); if (secs % 5 === 0) save(); }, 1000);
  const leave = () => { save(); clearInterval(timer); document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown); document.removeEventListener('pointerup', onUp); back(); };

  app.className = 'room solo';
  show(app,
    h('header', { class: 'room-head' }, h('h1', { class: 'solo-name' }, G.name), h('div', { class: 'row' },
      h('button', { class: 'icon-btn', onclick: () => helpBox(guide, familyOf(id), id) }, icon('help'), 'Cách chơi'),
      h('button', { class: 'icon-btn quiet', onclick: leave }, icon('home'), 'Trang chủ'))),
    h('div', { class: 'solo-bar' }, info,
      G.MODES && h('select', { 'aria-label': 'Kiểu chơi', onchange: (e) => fresh(e.target.value).then(() => { e.target.value = mode; }) }, G.MODES.map(([k, t]) => h('option', { value: k }, t))),
      undoBtn, h('button', { onclick: () => fresh(mode) }, 'Ván mới')),
    root);
  const old = read(key);
  try { if (!old?.s) throw new Error('none'); ({ s, mode, secs } = old); paint(); } catch { mode = G.MODES?.[0]?.[0] ?? ''; begin(); } // nothing saved, or saved by an older version
  const select = app.querySelector('.solo-bar select');
  if (select) select.value = mode;
}
