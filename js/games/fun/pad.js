import { h } from '../../ui.js';

// A kept canvas leaves the old page while the next one is being built. This box holds its place, so the page does not jump.
export const padBox = (canvas, cls = '') => h('div', { class: `padbox ${cls}` }, canvas);

// One finger or mouse drawing on a canvas. Points come out as 0..1000 across and down; the page does not scroll meanwhile.
export function onDraw(canvas, { can, start, move, end }) {
  let id = null, last = null;
  const at = (e) => { const r = canvas.getBoundingClientRect(), c = (v) => Math.round(Math.min(1000, Math.max(0, v * 1000))); return [c((e.clientX - r.left) / r.width), c((e.clientY - r.top) / r.height)]; };
  const onMove = (e) => { if (e.pointerId !== id) return; const p = at(e); if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 7) return; last = p; move(p); };
  const onUp = (e) => { if (e.pointerId !== id) return; stop(); end(); };
  const each = (f) => { f('pointermove', onMove); f('pointerup', onUp); f('pointercancel', onUp); };
  function stop() { id = null; each(removeEventListener); }
  canvas.addEventListener('pointerdown', (e) => {
    if (id != null || e.button || !can()) return;
    e.preventDefault(); id = e.pointerId; last = at(e);
    each(addEventListener); start(last);
  });
  return { stop, busy: () => id != null };
}
