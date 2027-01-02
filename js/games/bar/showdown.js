// Plays the steps of timeline.js on screen, one at a time. While it runs the table behind keeps its old look, so nothing is given away early.
import { h, clearCallouts } from '../../ui.js';
import { play, bleed } from '../../fx.js';
import { timeline } from './timeline.js';

const CUE = { catch: 'alert', card: 'flip', hands: 'flip', verdict: 'card', pull: 'tick', round: 'day' };

// draw: { [kind]: (step, view) => { title, body } } for the steps that differ between games; gun(left, out, spin) draws the revolver.
export function showdown({ you, uid, draw, gun, render, done }) {
  let last, kind, view, steps = [], i = -1, guns = null, timer = null;
  const now = () => steps[i];
  function step() {
    i++;
    const s = now();
    if (!s || !document.querySelector('.game')) { steps = []; i = -1; timer = null; guns = null; done(); return; }
    if (s.k === 'bang') {
      guns = { traps: { ...guns.traps, [s.u]: s.left }, out: s.caught ? [...guns.out, s.u] : guns.out };
      play([s.caught ? 'boom' : 'save']);
      if (s.caught) bleed(s.u === uid);
    } else play([CUE[s.k]]);
    timer = setTimeout(step, s.ms);
    render();
  }
  return {
    busy: () => i >= 0,
    guns: () => guns,
    // Every new state passes here first. Returns true while a catch is being played.
    take(k, v) {
      if (!v || v === last) return i >= 0;
      const prev = kind === k ? last : undefined, more = timeline(k, prev, v);
      if (more.length) {
        clearCallouts();
        if (i < 0) guns = { traps: prev.traps ?? {}, out: prev.out ?? [] };
        steps = i < 0 ? more : [...steps, ...more];
        view = v;
      }
      kind = k; last = v;
      if (more.length && i < 0) step();
      return i >= 0;
    },
    stop() { clearTimeout(timer); steps = []; i = -1; },
    stage() {
      const s = now();
      if (!s) return null;
      let title, body, tone = '';
      if (s.k === 'pull') { title = `${you(s.u)} bóp cò...`; body = [gun(s.was, false, true), h('p', {}, `1 viên đạn trong ${s.was} ổ còn lại`)]; }
      else if (s.k === 'bang') {
        tone = s.caught ? ' hit' : ' safe';
        title = s.caught ? 'ĐOÀNG!' : 'Cạch!';
        body = [gun(s.left, s.caught), h('p', {}, s.caught ? `${you(s.u)} trúng đạn, bị loại` : `${you(s.u)} thoát, súng còn ${s.left} ổ chưa bắn`)];
      } else ({ title, body, tone = '' } = draw[kind](s, view));
      return h('div', { class: `box stage k-${s.k}${tone}`, role: 'status' }, h('h2', {}, title), body);
    },
  };
}
