// One screen for the one-button games: countdown, a canvas, one big button, and what the others are doing.
import { h, show } from '../../ui.js';
import { play } from '../../fx.js';
import { paused } from '../../clock.js';
import * as stack from './stack.js';
import * as dash from './dash.js';
import * as hop from './hop.js';
import { runner, stackScene, stackMini, dashScene, hopScene, hopLine } from './arcade-art.js';

const CORE = { stack, dash, hop };
const LABEL = { stack: 'Thả', dash: 'Chạy', hop: 'Nhảy' };
const RATIO = { stack: 1.12, dash: 0.78, hop: 0.56 }; // height / width of the canvas

function fit(cv, w, hgt) { // sharp on high-density screens
  const d = Math.min(3, window.devicePixelRatio || 1), cw = Math.round(w * d), ch = Math.round(hgt * d);
  if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
  const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, hgt);
  return c;
}

// key: () => [code, label] when two players share this keyboard, else null; near(u): that player sits at this device too.
export function arcadeScreen({ you, name, send, uid, rerender, key = () => null, near = () => false }) {
  let kind = null, w = null, round = null, raf = 0, loop = null, last = 0, sentAt = 0, wait = 0, ui = null, view = null, seats = [], fx = {}, seenLight = null;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const push = () => { sentAt = performance.now(); if (w) send(CORE[kind].report(w)); };

  function hit() {
    if (!w || w.out || wait > 0 || paused()) return;
    if (!CORE[kind].press(w)) return;
    if (kind === 'stack') {
      if (w.miss) play(['slap']); else play([w.snap ? 'flip' : 'card']);
      if (w.cut) fx.cut = { box: w.cut, floor: w.floors, at: performance.now(), miss: w.miss };
      if (w.snap) fx.snap = performance.now();
      push();
    } else if (kind === 'dash') { play([w.slip ? 'slap' : 'card']); if (w.slip || w.out) push(); }
    if (w.out) done();
  }
  const letGo = () => { if (kind === 'hop' && w) hop.release(w); };
  function done() { play([kind === 'dash' && w.ms ? 'win' : 'lose']); push(); rerender(); }

  function step() {
    const now = performance.now(), ms = Math.min(kind === 'hop' ? 100 : 1000, now - last); last = now; // a phone that stalls must not run into a fence unseen
    if (!w || paused()) return;
    if (wait > 0) {
      const was = Math.ceil(wait / 1000); wait -= ms;
      if (Math.ceil(wait / 1000) !== was) play([wait > 0 ? 'tick' : 'turn']);
      return;
    }
    if (!w.out) {
      const jumps = w.jumps, lives = w.lives;
      CORE[kind].tick(w, ms);
      if (kind === 'hop') { if (w.jumps !== jumps) play(['card']); if (w.lives !== lives) { play(['slap']); fx.hurt = now; push(); } }
      if (kind === 'dash') { const l = dash.lightAt(w); if (l !== seenLight) { seenLight = l; if (w.mode === 'lights') { play([l === 'red' ? 'slap' : l === 'green' ? 'turn' : 'tick']); word(); } } }
      if (w.out) return done();
    }
    if (now - sentAt > 1000 && (!w.out || !view.outs.includes(uid))) push(); // a last report that got lost is sent again
  }
  const LIGHT = { green: 'XANH, chạy đi', yellow: 'VÀNG, sắp đỏ', red: 'ĐỎ, đừng bấm' };
  const word = () => { if (ui?.light) { ui.light.textContent = LIGHT[seenLight] ?? ''; ui.light.dataset.c = seenLight; } };

  function paint() {
    raf = requestAnimationFrame(paint);
    step();
    if (!w || !ui?.cv?.isConnected) return;
    const wide = ui.box.clientWidth, high = Math.round(wide * RATIO[kind]), c = fit(ui.cv, wide, high), now = performance.now();
    ui.cv.style.height = `${high}px`;
    const env = { w: wide, h: high, now: calm ? 0 : now, calm, fx, mark: now };
    if (kind === 'stack') stackScene(c, w, env);
    if (kind === 'dash') dashScene(c, w, env, seats.map((u, i) => ({ i, me: u === uid, name: you(u), pos: u === uid ? w.pos : glide(u, view.runs[u].pos), out: view.outs.includes(u), down: u === uid && w.t < w.down })), dash.lightAt(w));
    if (kind === 'hop') hopScene(c, w, env, Math.max(0, seats.indexOf(uid)));
    if (wait > 0) {
      c.fillStyle = 'rgb(0 0 0 / .45)'; c.fillRect(0, 0, wide, high);
      c.fillStyle = '#fff4d6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${Math.round(high * 0.4)}px system-ui, sans-serif`;
      c.fillText(String(Math.ceil(wait / 1000)), wide / 2, high / 2);
    }
    const left = Math.max(0, Math.ceil((w.limit - w.t) / 1000));
    ui.stat.textContent = kind === 'stack' ? `Tầng ${w.floors}` : kind === 'dash' ? `${w.pos}/${w.len} bước` : `${Math.round(w.dist / 50)} mét${w.mode === 'three' ? `, còn ${w.lives} mạng` : ''}`;
    ui.clock.textContent = `Còn ${left} giây`;
  }
  const seen = {}; // the others only report once a second: slide them to the new place
  const glide = (u, to) => { seen[u] = seen[u] == null || calm ? to : seen[u] + (to - seen[u]) * 0.06; return seen[u]; };

  const onKey = (e) => {
    const mineKey = key();
    if (mineKey ? e.code !== mineKey[0] : e.key !== ' ') return;
    if (!w || w.out || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, select, dialog') || document.querySelector('dialog[open]')) return;
    if (!mineKey && e.target.closest?.('button, a, summary') && e.target !== ui?.btn) return; // keep other buttons usable from the keyboard
    e.preventDefault();
    if (e.type === 'keyup') letGo(); else if (!e.repeat) hit();
  };
  function listen() {
    if (raf) return;
    last = performance.now(); raf = requestAnimationFrame(paint); loop = setInterval(step, 250); // the interval keeps reporting when the tab is hidden
    addEventListener('keydown', onKey); addEventListener('keyup', onKey); addEventListener('pointerup', letGo); addEventListener('pointercancel', letGo); addEventListener('blur', letGo);
  }
  function stop() {
    cancelAnimationFrame(raf); clearInterval(loop); raf = 0; loop = null; w = null; round = null; ui = null; fx = {};
    for (const u in seen) delete seen[u];
    removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); removeEventListener('pointerup', letGo); removeEventListener('pointercancel', letGo); removeEventListener('blur', letGo);
  }
  const press = (el) => { el.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); hit(); }); el.addEventListener('contextmenu', (e) => e.preventDefault()); return el; };

  const line = (v, k, u) => { const r = v.runs[u]; return k === 'stack' ? `${r.floors} tầng` : k === 'dash' ? (r.ms ? `${(r.ms / 1000).toFixed(2).replace('.', ',')} giây` : `${r.pos} bước`) : `${Math.round(r.dist / 50)} mét`; };
  const face = (i) => { const cv = h('canvas', { class: 'ar-face', 'aria-hidden': 'true' }), c = fit(cv, 44, 34); runner(c, i, 22, 30, 24, 0.12); return cv; };
  function foes(v, k, list) {
    const order = [...list].sort((a, b) => v.scores[b] - v.scores[a]);
    return h('div', { class: 'ar-foes' }, order.map((u) => {
      const pic = k === 'stack' ? h('canvas', { class: 'ar-mini', role: 'img', 'aria-label': `Tháp của ${name(u)}` }) : face(seats.indexOf(u));
      if (k === 'stack') stackMini(fit(pic, 72, 84), v.runs[u].tower, v.runs[u].floors);
      return h('div', { class: 'ar-foe' + (v.outs.includes(u) ? ' out' : '') }, pic, h('strong', {}, you(u)), h('small', {}, line(v, k, u)));
    }));
  }

  function draw(root, pub, log) {
    view = pub.view; seats = pub.seats;
    const me = seats.includes(uid), k = pub.kind;
    if (round !== pub.round || !ui) {
      const fresh = round !== pub.round;
      round = pub.round; kind = k; fx = {}; seenLight = null;
      ui = { foes: h('div'), log: h('div'), note: h('p', { class: 'ar-note', role: 'status' }) };
      if (me) {
        const run = view.runs[uid], old = run.t > 0;
        if (fresh || !w) { w = CORE[k].make(view.seed, view.mode, old ? run : null, view.limit); w.out = view.outs.includes(uid); wait = w.out ? 0 : 3000; }
        ui.cv = press(h('canvas', { role: 'img', 'aria-label': { stack: 'Tháp của bạn', dash: 'Đường đua', hop: 'Đường chạy của bạn' }[k] }));
        ui.btn = press(h('button', { type: 'button', class: 'primary ar-btn' }, LABEL[k], h('kbd', { 'aria-hidden': 'true' }, key()?.[1] ?? 'Phím cách')));
        ui.btn.addEventListener('click', (e) => { if (e.detail === 0) { hit(); setTimeout(letGo, 150); } }); // screen reader
        ui.stat = h('strong', {}); ui.clock = h('span', { class: 'muted' });
        ui.light = k === 'dash' && view.mode === 'lights' ? h('p', { class: 'ar-light', role: 'status' }) : null;
        ui.box = h('div', { class: `ar-box ar-${k}` }, ui.cv);
        ui.root = h('div', { class: 'ar' }, h('div', { class: 'ar-top' }, ui.stat, ui.clock), ui.box, ui.light, ui.btn, ui.note, ui.foes, ui.log);
      } else ui.root = h('div', { class: 'ar' }, h('p', { class: 'muted' }, 'Bạn đang xem ván này.'), ui.note, ui.foes, ui.log);
      show(root, ui.root);
      if (me && fresh) setTimeout(() => ui?.root?.scrollIntoView({ block: innerWidth < 800 ? 'start' : 'nearest' }), 300);
    } else if (ui.root.parentNode !== root) show(root, ui.root);
    if (me) {
      if (view.outs.includes(uid)) w.out = true;
      ui.note.textContent = w.out ? (k === 'dash' && w.ms ? `Bạn về đích sau ${(w.ms / 1000).toFixed(2).replace('.', ',')} giây. ` : 'Bạn đã dừng. ') + (view.outs.length < seats.length ? 'Chờ mọi người xong nhé.' : '') : '';
      ui.root.classList.toggle('done', w.out);
      listen();
    }
    const others = seats.filter((u) => u !== uid && !near(u));
    ui.foes.replaceChildren(...(k === 'hop' && others.length ? [strip(view)] : []), ...(others.length ? [foes(view, k, others)] : []));
    ui.log.replaceChildren(...(log ? [log] : []));
  }
  function strip(v) {
    const cv = h('canvas', { class: 'ar-strip', role: 'img', 'aria-label': `Khoảng cách: ${seats.map((u) => `${you(u)} ${line(v, 'hop', u)}`).join(', ')}` });
    hopLine(fit(cv, 340, 46), seats.map((u, i) => ({ i, d: v.runs[u].dist, out: v.outs.includes(u) })));
    return cv;
  }
  const summary = (v, k, list) => { seats = list; return [foes({ ...v, outs: [] }, k, list)]; };
  return { draw, stop, summary };
}
