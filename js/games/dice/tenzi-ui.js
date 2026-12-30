// Gom mười viên: this device rolls its own ten dice; the others show as bars.
import { h, show } from '../../ui.js';
import { play } from '../../fx.js';
import { paused } from '../../clock.js';
import { make, tick, press, choose, report, held, teamOf, N } from './tenzi.js';
import { die } from './screens.js';

export function tenziScreen({ you, uid, send }) {
  let w = null, round = null, loop = null, last = 0, sentAt = 0, wait = 0, ui = null, view = null, seats = [], calm = true;
  const push = () => { sentAt = performance.now(); if (w) send(report(w)); };
  const secs = (ms) => (ms / 1000).toFixed(1).replace('.', ',');
  function roll() {
    if (!w || w.out || wait > 0 || paused() || !press(w)) return;
    calm = false; play([w.out ? 'win' : 'dice']); push(); paint(); calm = true;
  }
  function paint() {
    if (!ui?.box) return;
    const on = w.rolls ? held(w.dice, w.mode, w.nums) : Array(N).fill(false);
    ui.box.replaceChildren(...w.dice.map((n, i) => die(n, { held: n ? on[i] : null, rolling: !calm && w.fresh?.[i], onclick: n && !w.out && w.mode !== 'team' ? () => { choose(w, n); play(['card']); paint(); } : null, label: n ? `Viên ${n}${on[i] ? ', đang giữ' : ''}` : undefined })));
    const left = on.filter((x) => !x).length;
    ui.btn.textContent = w.out ? 'Đã xong' : wait > 0 ? 'Chuẩn bị...' : w.rolls ? `Đổ ${left} viên` : 'Đổ 10 viên';
    ui.btn.disabled = w.out || wait > 0;
    ui.say.textContent = wait > 0 ? `Bắt đầu sau ${Math.ceil(wait / 1000)}` : w.out ? (w.ms ? `Bạn gom đủ sau ${secs(w.ms)} giây!` : 'Hết giờ.') : w.mode === 'team' ? `Đội bạn gom số ${w.num}. Viên đúng số tự được giữ.` : !w.rolls ? 'Đổ lần đầu đi!' : !w.nums.length || (w.mode === 'split' && w.nums.length < 2) ? `Chạm một viên để giữ mọi viên cùng số${w.mode === 'split' ? '. Cần hai số, mỗi số 5 viên' : ''}.` : `Đang giữ số ${w.nums.join(' và ')}. Đổ tiếp thật nhanh!`;
  }
  function step() {
    const now = performance.now(), ms = Math.min(1000, now - last); last = now;
    if (!w || paused()) return;
    if (wait > 0) { const a = Math.ceil(wait / 1000); wait -= ms; if (Math.ceil(wait / 1000) !== a) { play([wait > 0 ? 'tick' : 'turn']); paint(); } return; }
    if (!w.out) { tick(w, ms); if (w.out) { play(['lose']); push(); paint(); } }
    if (ui?.clock) ui.clock.textContent = `${secs(w.ms || w.t)} giây`;
    if (now - sentAt > 1000 && (!w.out || !view.outs.includes(uid))) push(); // a lost report is sent again
  }
  const onKey = (e) => {
    if (e.key !== ' ' || !w || e.repeat || e.target.closest?.('input, textarea, select, dialog, button, a, summary') || document.querySelector('dialog[open]')) return;
    e.preventDefault(); roll();
  };
  function stop() { clearInterval(loop); loop = null; w = null; round = null; ui = null; removeEventListener('keydown', onKey); }
  const foes = (v, list) => h('div', { class: 'box fa-race' }, list.map((u) => h('div', { class: 'fa-lane' }, h('span', {}, `${you(u)}${v.nums ? ` (đội ${teamOf(seats, u) + 1}, số ${v.nums[u]})` : ''}`), h('span', { class: 'fa-bar', 'aria-hidden': 'true' }, h('i', { style: `width:${v.have[u] * 10}%` })), h('b', {}, v.runs[u].ms ? `${secs(v.runs[u].ms)} giây` : `${v.have[u]}/10`))));

  function draw(root, pub, log) {
    view = pub.view; seats = pub.seats;
    const me = seats.includes(uid);
    if (round !== pub.round || !ui) {
      const fresh = round !== pub.round; round = pub.round;
      ui = { foes: h('div'), log: h('div') };
      if (me) {
        const run = view.runs[uid];
        if (fresh || !w) { w = make(view.seed, view.mode, run.t ? run : null, view.limit, view.nums?.[uid] ?? 0); w.out = view.outs.includes(uid); wait = w.out || run.t ? 0 : 3000; }
        ui.say = h('p', { class: 'xd-say', role: 'status' }); ui.clock = h('b', {}); ui.box = h('div', { class: 'xd-tray tz' });
        ui.btn = h('button', { class: 'primary tz-btn', type: 'button' }); ui.btn.addEventListener('pointerdown', (e) => { if (!e.button) { e.preventDefault(); roll(); } }); ui.btn.addEventListener('click', (e) => { if (!e.detail) roll(); }); // detail 0: keyboard or screen reader
        ui.root = h('div', {}, h('p', { class: 'game-title' }, 'Gom mười viên'), h('div', { class: 'xd-table' }, h('div', { class: 'de-sub' }, ui.say, ui.clock), ui.box, ui.btn), ui.foes, ui.log);
        last = performance.now(); loop ??= setInterval(step, 100); addEventListener('keydown', onKey);
      } else ui.root = h('div', {}, h('p', { class: 'muted' }, 'Bạn đang xem ván này.'), ui.foes, ui.log);
      show(root, ui.root);
      if (me) paint();
    } else if (ui.root.parentNode !== root) show(root, ui.root);
    if (me && view.outs.includes(uid) && !w.out) { w.out = true; paint(); }
    ui.foes.replaceChildren(foes(view, me ? seats.filter((u) => u !== uid) : seats));
    ui.log.replaceChildren(...(log ? [log] : []));
  }
  const summary = (v, _k, list) => { seats = list; return [foes(v, list)]; };
  return { draw, stop, summary };
}
