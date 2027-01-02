// Screen for Xây tường: runs the player's own wall, draws it, and reports it to the room (XT1-XT8 in docs/fun-rules.md).
import { h, show } from '../../ui.js';
import { play } from '../../fx.js';
import { paused } from '../../clock.js';
import { W, H, JUNK, SHAPES, pieceAt, newWall, decode, cells, restY, move, turn, soft, drop, tick, report } from './wall-core.js';

// fired-clay tones, one per piece, junk is grey rubble
const TONE = [null, '#c65a3a', '#d98f3e', '#e3c169', '#7f9c56', '#4f8f8b', '#5b7fb0', '#8f6aa8', '#b8576f', '#85817a'];
const shade = (hex, k) => `rgb(${[1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k)))).join(' ')})`;

// One cell is a small piece of brickwork: a long brick over two halves, with mortar between.
function brick(c, x, y, s, v) {
  const m = Math.max(1, s * 0.05), t = TONE[v] ?? TONE[JUNK], half = (s - m) / 2;
  c.fillStyle = shade(t, 0.5); c.fillRect(x, y, s, s);
  const one = (bx, by, bw, bh, k) => {
    c.fillStyle = shade(t, k); c.fillRect(bx, by, bw, bh);
    c.fillStyle = 'rgb(255 255 255 / .22)'; c.fillRect(bx, by, bw, Math.max(1, bh * 0.16));
    c.fillStyle = 'rgb(0 0 0 / .2)'; c.fillRect(bx, by + bh * 0.84, bw, Math.max(1, bh * 0.16));
  };
  one(x + m, y + m, s - 2 * m, half - m, 1);
  one(x + m, y + half + m, half - m, half - m, 0.9);
  one(x + half + m, y + half + m, half - m, half - m, 1.08);
}
function fit(cv, w, hgt) { // sharp on high-density screens
  const d = Math.min(3, window.devicePixelRatio || 1), cw = Math.round(w * d), ch = Math.round(hgt * d);
  if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
  const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, hgt);
  return c;
}
function mini(cv, b) {
  const s = 7, c = fit(cv, W * s, H * s);
  decode(b).forEach((r, y) => r.forEach((v, x) => { if (v) { c.fillStyle = TONE[v]; c.fillRect(x * s, y * s, s - 1, s - 1); } }));
}

// Two players on one keyboard: side() says 'left' or 'right', near(u) is the player at this device who is not me.
const SIDES = {
  left: [{ KeyA: 'left', KeyD: 'right', KeyW: 'turn', KeyS: 'down', Space: 'drop' }, { left: 'A', right: 'D', down: 'S', turn: 'W', drop: 'Phím cách' }],
  right: [{ ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'turn', ArrowDown: 'down', Enter: 'drop' }, { left: '←', right: '→', down: '↓', turn: '↑', drop: 'Enter' }],
};
export function wallScreen({ you, name, send, uid, timer, rerender, side = () => null, near = () => false }) {
  let w = null, round = null, loop = null, last = 0, sentAt = 0, dirty = true, flash = 0, ui = null, junk = 0;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const push = () => { sentAt = performance.now(); if (w) send(report(w)); };
  function did(fn) { // one move by the player or the clock, with its sounds
    if (!w || w.out || paused()) return;
    const n = w.n, lines = w.lines, out = w.out;
    if (!fn()) return;
    dirty = true;
    if (w.n !== n) {
      if (w.lines > lines) { flash = performance.now(); play(['flip']); push(); } else if (!w.out) play(['card']);
    }
    if (w.out && !out) { play(['lose']); push(); rerender(); }
  }
  const ACT = { left: () => move(w, -1), right: () => move(w, 1), turn: () => turn(w), down: () => soft(w), drop: () => drop(w) };

  function step() {
    const now = performance.now(), ms = Math.min(1000, now - last); last = now;
    if (!w || paused()) return;
    if (!w.out) {
      w.pend = Math.max(0, junk - w.took);
      did(() => tick(w, ms));
      if (now - sentAt > 1000) push();
    }
    if (flash && now - flash > 220) { flash = 0; dirty = true; }
    if (dirty || flash) { dirty = false; paint(); }
  }

  function paint() {
    if (!ui?.cv.isConnected) return;
    const s = Math.floor(ui.well.clientWidth / W) || 24, c = fit(ui.cv, W * s, H * s);
    ui.cv.style.width = `${W * s}px`; ui.cv.style.height = `${H * s}px`;
    c.strokeStyle = 'rgb(255 255 255 / .05)'; c.lineWidth = 1;
    for (let x = 1; x < W; x++) { c.beginPath(); c.moveTo(x * s + 0.5, 0); c.lineTo(x * s + 0.5, H * s); c.stroke(); }
    w.board.forEach((r, y) => r.forEach((v, x) => { if (v) brick(c, x * s, y * s, s, v); }));
    if (w.piece) {
      const y = restY(w), col = TONE[w.piece.k + 1];
      c.strokeStyle = col; c.lineWidth = 2; c.setLineDash([4, 3]);
      for (const [cx, cy] of cells({ ...w.piece, y })) c.strokeRect(cx * s + 2, cy * s + 2, s - 4, s - 4);
      c.setLineDash([]);
      for (const [cx, cy] of cells(w.piece)) brick(c, cx * s, cy * s, s, w.piece.k + 1);
    }
    if (flash && !calm) for (const y of w.cleared) { c.fillStyle = `rgb(255 244 214 / ${0.75 * (1 - (performance.now() - flash) / 220)})`; c.fillRect(0, y * s, W * s, s); }
    if (w.out) { c.fillStyle = 'rgb(0 0 0 / .55)'; c.fillRect(0, 0, W * s, H * s); }
    const n = 15, nc = fit(ui.next, 60, 132);
    for (let i = 0; i < 2; i++) { const k = pieceAt(w.seed, w.n + 1 + i); for (const [x, y] of SHAPES[k][0]) brick(nc, x * n + 6, y * n + 8 + i * 66, n, k + 1); }
    ui.score.textContent = w.score; ui.lines.textContent = w.lines;
    ui.warn.textContent = w.pend ? `Sắp bị đội ${w.pend} hàng gạch vụn!` : '';
  }

  // buttons act on press and repeat while held; released anywhere stops them
  let hold = null;
  const release = () => { clearTimeout(hold); hold = null; };
  const CAP = { left: '←', right: '→', down: '↓', turn: '↑', drop: 'Phím cách' };
  const pad = (k, label, d, repeat) => {
    const b = h('button', { type: 'button', class: `wl-pad wl-${k}`, 'aria-label': label });
    b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="square" aria-hidden="true">${d}</svg>`;
    b.append(h('span', {}, label), h('kbd', { class: 'wl-keys', 'aria-hidden': 'true' }, (SIDES[side()]?.[1] ?? CAP)[k]));
    const go = (wait) => { did(ACT[k]); if (repeat) hold = setTimeout(() => go(60), wait); };
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); release(); go(190); });
    b.addEventListener('click', (e) => { if (e.detail === 0) did(ACT[k]); }); // keyboard or screen reader
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    return b;
  };
  const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'turn', ArrowDown: 'down', ' ': 'drop' };
  const onKey = (e) => {
    const two = SIDES[side()], k = two ? two[0][e.code] : KEYS[e.key];
    if (!k || !w || w.out || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, select, dialog') || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    if (e.type === 'keydown' && !(e.repeat && (k === 'turn' || k === 'drop'))) did(ACT[k]);
  };
  const onSize = () => { dirty = true; };
  function listen() {
    if (loop) return;
    last = performance.now(); loop = setInterval(step, 25);
    addEventListener('keydown', onKey); addEventListener('keyup', onKey); addEventListener('resize', onSize);
    addEventListener('pointerup', release); addEventListener('pointercancel', release); addEventListener('blur', release);
  }
  function stop() {
    clearInterval(loop); loop = null; release(); w = null; round = null; ui = null;
    removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); removeEventListener('resize', onSize);
    removeEventListener('pointerup', release); removeEventListener('pointercancel', release); removeEventListener('blur', release);
  }

  const foe = (v, u) => {
    const cv = h('canvas', { class: 'wl-mini', role: 'img', 'aria-label': `Tường của ${name(u)}` }), x = v.walls[u];
    mini(cv, x.b);
    return h('div', { class: 'wl-foe' + (v.outs.includes(u) ? ' out' : '') }, cv, h('strong', {}, you(u)), h('small', {}, `${x.score} điểm`), v.outs.includes(u) && h('small', { class: 'wl-out' }, 'Đứng ngoài'));
  };

  // Only the changing parts are redrawn, so a held button is never pulled from under a finger.
  function draw(root, pub, log) {
    const v = pub.view, me = pub.seats.includes(uid);
    if (round !== pub.round || !ui) {
      const fresh = round !== pub.round;
      round = pub.round;
      ui = { foes: h('div', { class: 'wl-foes' }), log: h('div'), note: h('p', { class: 'wl-note', role: 'status' }) };
      if (me) {
        if (fresh || !w) w = newWall(v.seed, v.mode === 'last', { ...v.walls[uid], out: v.outs.includes(uid) });
        Object.assign(ui, { cv: h('canvas', { role: 'img', 'aria-label': 'Tường của bạn' }), next: h('canvas', { class: 'wl-next', role: 'img', 'aria-label': 'Hai khối kế tiếp' }), score: h('b', {}, '0'), lines: h('b', {}, '0'), warn: h('p', { class: 'wl-warn', role: 'status' }) });
        ui.well = h('div', { class: 'wl-well' }, ui.cv);
        ui.root = h('div', { class: 'wl' },
          h('div', { class: 'wl-main' }, ui.well, h('div', { class: 'wl-side' }, h('div', {}, h('small', {}, 'Kế tiếp'), ui.next), h('div', {}, h('small', {}, 'Điểm'), ui.score), h('div', {}, h('small', {}, 'Hàng'), ui.lines), h('div', { class: 'wl-time' }, timer))),
          ui.warn, ui.note,
          h('div', { class: 'wl-pads' }, pad('left', 'Trái', '<path d="M15 5l-7 7 7 7"/>', true), pad('right', 'Phải', '<path d="M9 5l7 7-7 7"/>', true), pad('down', 'Xuống', '<path d="M5 9l7 7 7-7"/>', true),
            pad('turn', 'Xoay', '<path d="M19 12a7 7 0 1 1-2.500-5.400M17 2.500v4.500h-4.500"/>'), pad('drop', 'Thả', '<path d="M12 3v12M6 10l6 6 6-6M5 21h14"/>')),
          ui.foes, ui.log);
      } else ui.root = h('div', { class: 'wl' }, h('p', { class: 'muted' }, 'Bạn đang xem ván này. ', timer), ui.note, ui.foes, ui.log);
      show(root, ui.root);
      if (me && fresh) setTimeout(() => ui?.root?.scrollIntoView({ block: innerWidth < 800 ? 'start' : 'nearest' }), 300); // after the room header has settled
      dirty = true;
    } else if (ui.root.parentNode !== root) show(root, ui.root);
    if (me) {
      junk = v.junk[uid];
      if (v.outs.includes(uid) && !w.out) { w.out = true; w.piece = null; dirty = true; }
      ui.note.textContent = w.out ? (v.mode === 'last' ? 'Tường đầy rồi, bạn đứng ngoài. Xem mọi người chơi tiếp nhé.' : 'Tường đầy rồi. Điểm của bạn vẫn được giữ tới hết giờ.') : '';
      ui.root.classList.toggle('done', w.out);
      listen();
    }
    ui.foes.replaceChildren(...pub.seats.filter((u) => u !== uid && !near(u)).sort((a, b) => v.walls[b].score - v.walls[a].score).map((u) => foe(v, u)));
    ui.log.replaceChildren(...(log ? [log] : []));
  }
  const summary = (v) => [h('div', { class: 'wl-foes' }, Object.keys(v.walls).sort((a, b) => v.walls[b].score - v.walls[a].score).map((u) => foe({ ...v, outs: [] }, u)))];
  return { draw, stop, summary };
}
