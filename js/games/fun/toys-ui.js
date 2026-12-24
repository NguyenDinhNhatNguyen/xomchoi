// Screens for Phá băng, Rút gỗ tháp, Cá sấu răng and Hải tặc đâm thùng, plugged into fun/ui.js RENDER. Each toy is one SVG scene; parts with data-i can be tapped.
import { h, callout } from '../../ui.js';
import { play } from '../../fx.js';
import { N, CENTER } from './ice.js';
import { canPull } from './tower.js';

function scene(cls, box, markup, label, onPick) {
  const el = h('div', { class: `scene ${cls}` });
  el.innerHTML = `<svg viewBox="${box}" role="group" aria-label="${label}">${markup}</svg>`; // built from numbers and fixed words only
  if (onPick) {
    const go = (e) => { const t = e.target.closest('[data-i]'); if (t) onPick(Number(t.dataset.i)); };
    el.addEventListener('click', go);
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(e); } });
  }
  return el;
}
const tap = (i, label) => `data-i="${i}" class="tap" role="button" tabindex="0" aria-label="${label}"`;
const poly = (pts, fill, w = 0.8, line = '#6b3f17') => `<polygon points="${pts.map((p) => p.map((x) => x.toFixed(1)).join()).join(' ')}" fill="${fill}" stroke="${line}" stroke-width="${w}" stroke-linejoin="round"/>`;

// ---------- Phá băng: a slab of ice blocks in a frame, seen from above at an angle ----------
const PENGUIN = '<ellipse cx="0" cy="2" rx="17" ry="5" fill="#0003"/><path d="M-9 0q-6 3-9 1 3-5 7-5zM9 0q6 3 9 1-3-5-7-5z" fill="#f59a23" stroke="#8a4b08"/><path d="M-13-4q-5-22 1-36Q-8-54 0-54t12 14q6 14 1 36-13 7-26 0z" fill="#232c38" stroke="#0d131a"/><path d="M-8-5q-4-17 1-28 7-6 14 0 5 11 1 28-8 4-16 0z" fill="#fbfaf5"/><path d="M-13-32q-9 9-8 21 6-2 9-9zM13-32q9 9 8 21-6-2-9-9z" fill="#232c38" stroke="#0d131a"/><ellipse cx="-4.5" cy="-41" rx="3.6" ry="4.3" fill="#fbfaf5"/><ellipse cx="4.5" cy="-41" rx="3.6" ry="4.3" fill="#fbfaf5"/><circle cx="-4" cy="-41" r="1.7" fill="#0d131a"/><circle cx="4" cy="-41" r="1.7" fill="#0d131a"/><path d="M-4-37h8l-4 5z" fill="#f59a23" stroke="#8a4b08" stroke-width=".7"/><path d="M-12-29q12 6 24 0v5q-12 6-24 0zM6-26l5 12-6 1-2-11z" fill="#c2414b" stroke="#7a1d25" stroke-width=".8"/>';
function iceScene(v, my, onPick) {
  const A = 24, B = 14, D = 13, cx = 180, cy = 40;
  const P = (c, r, z = 0) => [cx + (c - r) * A, cy + (c + r) * B - z];
  const quad = (c, r, w, z) => [P(c, r, z), P(c + w, r, z), P(c + w, r + w, z), P(c, r + w, z)];
  let s = poly(quad(-0.6, -0.6, N + 1.2, 6), '#8a5a2b', 1.5, '#3b2210') + poly([P(-0.6, N + 0.6, 6), P(N + 0.6, N + 0.6, 6), P(N + 0.6, N + 0.6, -30), P(-0.6, N + 0.6, -30)], '#a8703a', 1.5, '#3b2210') + poly([P(N + 0.6, -0.6, 6), P(N + 0.6, N + 0.6, 6), P(N + 0.6, N + 0.6, -30), P(N + 0.6, -0.6, -30)], '#7a4a20', 1.5, '#3b2210');
  s += poly(quad(0, 0, N, 2), '#17507c', 1, '#0c2f4d');
  for (let k = 0; k < 9; k++) { const [x, y] = P(1 + (k * 2.7) % 6, 0.8 + (k * 1.9) % 6, 0); s += `<path d="M${x} ${y}q5-3 10 0t10 0" fill="none" stroke="#4f94c4" stroke-width="1.2" opacity=".6"/>`; }
  v.cells.forEach((on, i) => {
    const r = Math.floor(i / N), c = i % N, g = 0.04, q = [c + g, r + g, 1 - 2 * g], [x, y] = P(c + 0.5, r + 0.5, 8);
    if (on) {
      const top = quad(...q, 8), [, e, f, w] = top, down = ([a, b]) => [a, b + D];
      s += `<g ${my && i !== CENTER ? tap(i, `Ô băng hàng ${r + 1} cột ${c + 1}`) : ''}>${poly([w, f, down(f), down(w)], '#8cc4ea', 0.7, '#4c88b3')}${poly([e, f, down(f), down(e)], '#6aa9d6', 0.7, '#4c88b3')}${poly(top, i === CENTER ? '#ffffff' : ['#e4f3fd', '#d3ebfa', '#eef8ff'][(i * 7) % 3], 0.7, '#7fb6dd')}<path d="${(i * 5) % 4 === 1 ? `M${x - 9} ${y}l6 2 3-4 7 3` : (i * 5) % 4 === 2 ? `M${x - 5} ${y - 4}l4 4-2 4M${x - 1} ${y}l7 1` : `M${x - 8} ${y - 1}l7-3`}" fill="none" stroke="#9fcbe8" stroke-width="1"/></g>`;
    } else if (v.last?.i === i) s += `<ellipse class="ripple" cx="${x}" cy="${y + 8}" rx="13" ry="7" fill="none" stroke="#bfe2f8" stroke-width="1.6"/>`;
    if (i === CENTER) s += on ? `<g transform="translate(${x} ${y + 2}) scale(1.15)">${PENGUIN}</g>` : `<g class="sunk" transform="translate(${x} ${y + 24})"><g opacity=".8">${PENGUIN}</g><path d="M-26 0q7-7 13 0t13 0 13 0 13 0v14h-52z" fill="#17507c"/></g>`;
  });
  return scene('iceview', '-2 0 364 290', s, 'Mặt băng', my ? onPick : null);
}

// ---------- Rút gỗ tháp: real boxes, painted from the back to the front ----------
function towerScene(v, my, sel, onPick) {
  const A = 40, B = 21, C = 25, L = v.levels.length, H = L * C + 6 * B + 46, cx = 160, base = H - 6 * B - 14, gap = 0.035;
  const P = (x, y, z) => [cx + (x - y) * A, base + (x + y) * B - z * C];
  const weak = v.levels.slice(0, -1).filter((l) => l.filter(Boolean).length === 1 && !l[1]).length;
  const tones = [['#f0cf98', '#d9a963', '#c18d48'], ['#ecc78c', '#d3a05a', '#b98442'], ['#f4d7a6', '#dfb16d', '#c89550']]; // top, left face, right face
  let s = '';
  v.levels.forEach((l, k) => l.forEach((on, slot) => {
    if (!on) return;
    const flat = k % 2 === 0; // even levels run left to right (along x), odd ones along y
    const [x0, x1, y0, y1] = flat ? [0, 3, slot + gap, slot + 1 - gap] : [slot + gap, slot + 1 - gap, 0, 3], z0 = k + 0.02, z1 = k + 0.98;
    const i = k * 3 + slot, picked = sel === i, [t, left, right] = tones[(k * 5 + slot * 2) % 3], end = '#efd3a2';
    const L1 = P(x0, y1, z1), F1 = P(x1, y1, z1), R1 = P(x1, y0, z1), L0 = P(x0, y1, z0), F0 = P(x1, y1, z0), R0 = P(x1, y0, z0), T = P(x0, y0, z1);
    const [ex, ey] = flat ? [(F0[0] + R1[0]) / 2, (F0[1] + R1[1]) / 2] : [(L0[0] + F1[0]) / 2, (L0[1] + F1[1]) / 2]; // middle of the end grain
    const side = flat ? [L0, F0] : [F0, R0], grain = [0.3, 0.62].map((q) => `<path d="M${side[0][0]} ${(side[0][1] - C * q).toFixed(1)}L${side[1][0]} ${(side[1][1] - C * q).toFixed(1)}" stroke="#9c6a30" stroke-width=".7" opacity=".55"/>`).join('');
    const can = my && !canPull({ levels: v.levels }, k, slot), out = flat ? [A * 0.55, B * 0.55] : [-A * 0.55, B * 0.55];
    const far = `--dx:${((i * 73) % 220) - 110}px;--dy:${Math.round((L - k) * -2 + k * C * 0.86 + ((i * 31) % 26))}px;--r:${((i * 47) % 260) - 130}deg`;
    s += `<g ${can ? tap(i, `Tầng ${k + 1}, thanh ${slot + 1}`).replace('class="tap"', `class="tap${picked ? ' picked' : ''}"`) : ''} ${picked ? `transform="translate(${out[0]} ${out[1]})"` : ''}><g class="${v.loser ? 'fly' : k === L - 1 && slot === l.lastIndexOf(true) && v.last ? 'drop' : ''}" style="${v.loser ? far : ''}">${poly([L1, F1, F0, L0], picked ? '#f0b429' : flat ? left : end)}${poly([F1, R1, R0, F0], picked ? '#d9971a' : flat ? end : right)}${poly([T, R1, F1, L1], picked ? '#ffd166' : t)}${grain}<ellipse cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" rx="7" ry="4.5" transform="rotate(${flat ? -28 : 28} ${ex.toFixed(1)} ${ey.toFixed(1)})" fill="none" stroke="#a87436" stroke-width=".8" opacity=".7"/></g></g>`;
  }));
  const table = `<ellipse cx="${cx}" cy="${base + 3 * B}" rx="156" ry="70" fill="#3a2a1e" stroke="#5a4330" stroke-width="2"/><ellipse cx="${cx + 8}" cy="${base + 3 * B + 6}" rx="128" ry="50" fill="#0004"/>`;
  return scene(`towerview${v.loser ? ' down' : ''}`, `0 0 320 ${H}`, `${table}<g class="lean" style="--lean:${Math.min(weak * 0.7, 4)}deg;transform-origin:${cx}px ${base + 3 * B}px">${s}</g>`, 'Tháp gỗ', my ? onPick : null);
}

// ---------- Cá sấu răng: looking into the open mouth, teeth stand along the lower jaw ----------
const crocFace = (dy) => `<g transform="translate(0 ${dy})"><g stroke="#1c4a25" stroke-width="2.5"><circle cx="106" cy="42" r="28" fill="#4aa257"/><circle cx="254" cy="42" r="28" fill="#4aa257"/><circle cx="106" cy="42" r="19" fill="#fff6c9"/><circle cx="254" cy="42" r="19" fill="#fff6c9"/></g><ellipse cx="108" cy="45" rx="5" ry="13" fill="#16181d"/><ellipse cx="252" cy="45" rx="5" ry="13" fill="#16181d"/><path d="M80 28q24-18 50-4M280 28q-24-18-50-4" fill="none" stroke="#1c4a25" stroke-width="5"/><ellipse cx="156" cy="88" rx="9" ry="6" fill="#1c4a25"/><ellipse cx="204" cy="88" rx="9" ry="6" fill="#1c4a25"/></g>`;
// The mouth snapped shut on someone's arm: one closed head, upper and lower teeth locked along the lip.
function crocShut() {
  const lip = (x) => 214 + 32 * (1 - ((x - 180) / 150) ** 2), tooth = (x, dir, h) => { const y = lip(x); return `<path d="M${x - 9} ${(y - dir * 2).toFixed(1)}L${x} ${(y + dir * h).toFixed(1)}L${x + 9} ${(y - dir * 2).toFixed(1)}z" fill="#fffdf4" stroke="#8d7f60" stroke-width="1.2" stroke-linejoin="round"/>`; };
  const bumps = [...Array(16)].map((_, k) => `<circle cx="${76 + ((k * 53) % 210)}" cy="${128 + ((k * 29) % 70)}" r="3" fill="#2f7039"/>`).join('');
  const s = `<path d="M36 206Q50 326 180 328T324 206z" fill="#3c8a48" stroke="#1c4a25" stroke-width="3" stroke-linejoin="round"/><path d="M70 270q20 36 66 46M290 270q-20 36-66 46" fill="none" stroke="#1c4a25" stroke-width="2" opacity=".5"/>`
    + '<g class="arm"><path d="M196 236h40l10 62h-44z" fill="#eab98b" stroke="#5a3416" stroke-width="2.5"/><path d="M194 288h60l6 50h-66z" fill="#2f6fb0" stroke="#173a5e" stroke-width="2.5"/><path d="M192 286h64v12h-64z" fill="#fbfaf5" stroke="#173a5e" stroke-width="2"/></g>'
    + `<g class="jaw"><path d="M30 214Q8 128 74 104 92 62 180 62t106 42q66 24 44 110Q262 246 180 246T30 214z" fill="#4aa257" stroke="#1c4a25" stroke-width="3" stroke-linejoin="round"/>${bumps}${[62, 92, 122, 152, 182, 212, 242, 272, 300].map((x) => tooth(x, 1, 20)).join('')}${[77, 107, 137, 167, 257, 286].map((x) => tooth(x, -1, 17)).join('')}${crocFace(28)}</g>`
    + '<g stroke="#ffd166" stroke-width="4" stroke-linecap="round"><path d="M276 262l22 8M270 284l18 18M168 268l-20 14"/></g>';
  return scene('crocview shut', '0 0 360 338', s, 'Cá sấu ngậm miệng, kẹp trúng một cánh tay');
}
function crocScene(v, my, onPick) {
  if (v.done) return crocShut();
  const n = v.pressed.length, cx = 180, cy = 176;
  const at = (k, rx, ry) => { const a = ((-4 + (188 * k) / (n - 1)) * Math.PI) / 180; return [cx + rx * Math.cos(Math.PI - a), cy + ry * Math.sin(a)]; };
  let s = '<path d="M30 176Q34 122 84 118h192q50 4 54 58z" fill="#5c1520"/><path d="M20 170q-6 160 160 162t160-162z" fill="#3c8a48" stroke="#1c4a25" stroke-width="3"/><path d="M36 268q14 26 44 42M324 268q-14 26-44 42" fill="none" stroke="#1c4a25" stroke-width="2" opacity=".5"/>'
    + '<path d="M38 168q-2 138 142 140t142-140z" fill="#e58a93" stroke="#9c3b46" stroke-width="2"/><path d="M78 150q-4 116 102 118t102-118z" fill="#7c1f2c"/><path d="M104 176q-6 82 76 84t76-84q-30 12-76 12t-76-12z" fill="#d9606c" stroke="#9c3b46" stroke-width="2"/><path d="M180 190v56" stroke="#9c3b46" stroke-width="2.5" opacity=".6"/>';
  for (let k = 0; k < n; k++) {
    const [x, y] = at(k, 121, 113), p = v.pressed[k], bad = v.bad === k, a = ((k / (n - 1)) - 0.5) * 50;
    s += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(-a).toFixed(1)})"><ellipse cx="0" cy="9" rx="14" ry="7" fill="#c9626e"/><g ${my && !p ? tap(k, `Răng số ${k + 1}`) : ''}>${my && !p ? '<circle cx="0" cy="-4" r="19" fill="transparent"/>' : ''}${p ? `<path d="M-10 9q0-7 10-7t10 7q-10 5-20 0z" fill="${bad ? '#c0182b' : '#d8cdb2'}" stroke="#7d6c4a"/>` : '<path d="M-11 9Q-11-6 0-25 11-6 11 9 0 15-11 9z" fill="#fffdf4" stroke="#8d7f60" stroke-width="1.4"/><path d="M-5 6q0-10 4-19" fill="none" stroke="#d9cfb6" stroke-width="2"/>'}</g></g>`;
  }
  const upper = [...Array(9)].map((_, k) => `<path d="M${92 + k * 20} 128l8 19 8-19z" fill="#fffdf4" stroke="#8d7f60"/>`).join(''), bumps = [...Array(14)].map((_, k) => `<circle cx="${84 + ((k * 53) % 192)}" cy="${74 + ((k * 29) % 44)}" r="3" fill="#2f7039"/>`).join('');
  s += `<g class="jaw"><path d="M22 168Q10 96 74 76 92 34 180 34t106 42q64 20 52 92-20-36-60-40H82q-40 4-60 40z" fill="#4aa257" stroke="#1c4a25" stroke-width="3"/>${bumps}<path d="M84 126q96 14 192 0v6q-96 14-192 0z" fill="#c9626e"/>${upper}`
    + `${crocFace(0)}</g>`;
  return scene('crocview', '0 0 360 338', s, 'Miệng cá sấu đang há', my ? onPick : null);
}

// ---------- Hải tặc đâm thùng ----------
const PIRATE = '<path d="M-52 74q0-46 52-46t52 46v62H-52z" fill="#f4f1ea" stroke="#2b1a10" stroke-width="2.5"/><path d="M-50 62q50-14 100 0M-52 80q52-14 104 0M-52 98q52-14 104 0M-52 116q52-14 104 0" fill="none" stroke="#b3303d" stroke-width="9"/><path d="M-50 42l24-10 6 106h-32zM50 42l-24-10-6 106h32z" fill="#23395b" stroke="#2b1a10" stroke-width="2.5"/>'
  + '<path d="M-50 54q-34-10-30-48" fill="none" stroke="#2b1a10" stroke-width="21"/><path d="M-50 54q-34-10-30-48" fill="none" stroke="#23395b" stroke-width="16"/><path d="M-90 8h20v-9h-20z" fill="#c9a24a" stroke="#2b1a10" stroke-width="2"/><path d="M-80-2v-10q0-14 12-14t10 13" fill="none" stroke="#8f98a3" stroke-width="5"/>'
  + '<path d="M50 54q34-10 30-46" fill="none" stroke="#2b1a10" stroke-width="21"/><path d="M50 54q34-10 30-46" fill="none" stroke="#23395b" stroke-width="16"/><circle cx="80" cy="0" r="11" fill="#eab98b" stroke="#2b1a10" stroke-width="2"/>'
  + '<ellipse cx="0" cy="0" rx="34" ry="36" fill="#eab98b" stroke="#2b1a10" stroke-width="2.5"/><path d="M-33 6q0 46 33 48T33 6q-6 14-16 12-8-6-17-2-9-4-17 2-10 2-16-12z" fill="#5a2f16" stroke="#2b1a10" stroke-width="2.5"/><path d="M-11 25q11 9 22 0-11 14-22 0z" fill="#fff"/><path d="M-5 2q5 12 10 0 5 10-5 12T-5 2z" fill="#d99a68" stroke="#2b1a10" stroke-width="1.5"/>'
  + '<circle cx="-13" cy="-4" r="6" fill="#fff" stroke="#2b1a10" stroke-width="1.5"/><circle cx="-12" cy="-3" r="2.6" fill="#1a1410"/><path d="M-22-14l16 3" stroke="#2b1a10" stroke-width="4"/><path d="M4-10h19v13q-10 9-19 0z" fill="#1a1410"/><path d="M-33-12L36-10" stroke="#1a1410" stroke-width="3"/>'
  + '<path d="M-58-14Q-46-62 0-62t58 48Q30-28 0-28t-58 14z" fill="#1d1a22" stroke="#c9a24a" stroke-width="3"/><circle cx="0" cy="-44" r="7.5" fill="#f4f1ea"/><circle cx="-3" cy="-45" r="1.8" fill="#1d1a22"/><circle cx="3" cy="-45" r="1.8" fill="#1d1a22"/><path d="M-12-34l24 6M12-34l-24 6" stroke="#f4f1ea" stroke-width="3"/><circle cx="-34" cy="14" r="4.5" fill="none" stroke="#f0b429" stroke-width="2.5"/>';
function pirateScene(v, my, onPick) {
  const n = v.pressed.length, rows = 3, per = Math.ceil(n / rows), cx = 180, top = 246, HGT = 226;
  const R = (y) => 112 + 26 * Math.sin(((y - top) / HGT) * Math.PI), edge = (side) => [...Array(12)].map((_, k) => { const y = top + (HGT * k) / 11; return `${(cx + side * R(y)).toFixed(1)} ${y.toFixed(1)}`; });
  const body = `M${edge(-1).join('L')}Q${cx} ${top + HGT + 44} ${edge(1).at(-1)}L${edge(1).reverse().join('L')}Q${cx} ${top + 44} ${edge(-1)[0]}z`;
  let s = `<ellipse cx="${cx}" cy="${top + HGT + 8}" rx="140" ry="26" fill="#0005"/><ellipse cx="${cx}" cy="${top}" rx="112" ry="25" fill="#2a180b" stroke="#4a2c12" stroke-width="7"/><g class="pop"><g transform="translate(${cx} 180) scale(1.45)">${PIRATE}</g></g><path d="${body}" fill="#a86b32" stroke="#3b2210" stroke-width="3"/><clipPath id="keg"><path d="${body}"/></clipPath><g clip-path="url(#keg)">`;
  const bend = (y, t) => cx + R(y) * Math.sin(t), sag = (t) => 22 * Math.cos(t);
  for (let k = 0; k <= 12; k++) { const t = -1.45 + (2.9 * k) / 12; s += `<path d="M${[...Array(9)].map((_, j) => { const y = top + (HGT * j) / 8; return `${bend(y, t).toFixed(1)} ${(y + sag(t)).toFixed(1)}`; }).join('L')}" fill="none" stroke="#6d3f18" stroke-width="2"/>`; }
  s += '</g>';
  for (const f of [0.05, 0.345, 0.655, 0.95]) { const y = top + HGT * f, r = R(y); s += `<path d="M${cx - r} ${y}Q${cx} ${y + 44} ${cx + r} ${y}" fill="none" stroke="#2f343b" stroke-width="13"/><path d="M${cx - r} ${y - 2}Q${cx} ${y + 42} ${cx + r} ${y - 2}" fill="none" stroke="#7d8793" stroke-width="7"/>`; }
  const blades = ['#c2414b', '#2f6fb0', '#2f7a4d', '#d9971a', '#7a4ba3'];
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / per), c = i % per, t = -1.02 + (2.04 * c) / (per - 1), y = top + HGT * [0.2, 0.5, 0.8][r], x = bend(y, t), yy = y + sag(t), w = Math.cos(t), p = v.pressed[i], bad = v.bad === i;
    s += `<g transform="translate(${x.toFixed(1)} ${yy.toFixed(1)})"><g ${my && !p ? tap(i, `Lỗ số ${i + 1}`) : ''}><rect x="${-13}" y="-20" width="26" height="40" fill="transparent"/><ellipse cx="0" cy="0" rx="${(8 * w + 2).toFixed(1)}" ry="13" fill="#1b0f06" stroke="${bad ? '#ff4d5e' : '#d8b25a'}" stroke-width="${bad ? 3.5 : 2}"/></g>${p ? `<g transform="rotate(${(t * 38).toFixed(0)}) scale(1.2)"><path d="M-2.5-4h5v12h-5z" fill="#dfe5ea" stroke="#2b1a10"/><path d="M-10 7h20v5h-20z" fill="#e3b63c" stroke="#2b1a10"/><path d="M-3.5 12h7v13h-7z" fill="${blades[i % 5]}" stroke="#2b1a10"/><circle cx="0" cy="27" r="4.5" fill="#e3b63c" stroke="#2b1a10"/></g>` : ''}</g>`;
  }
  return scene(`pirateview${v.done ? ' sprung' : ''}`, '0 0 360 516', s, 'Hải tặc trong thùng gỗ', my ? onPick : null);
}

export function toyScreens({ you, send, render }) {
  const seen = {};
  let sel = null;
  function boom(kind, key, text) { // one callout per new event
    if (!(kind in seen)) { seen[kind] = key; return; }
    if (seen[kind] === key) return;
    seen[kind] = key;
    if (text) { play(['boom']); callout('', text, 'bad'); }
  }
  const turnLine = (v, me) => h('p', { class: 'muted' }, v.loser || v.done ? '' : me?.waiting ? 'Tới lượt bạn.' : `${you(v.turn)} đang chọn...`);

  function ice(v, me) {
    boom('ice', v.loser ?? v.last?.i ?? '-', v.loser && `${you(v.loser)} làm chim cánh cụt rơi!`);
    return [turnLine(v, me), iceScene(v, me?.waiting && !v.loser, (i) => send({ kind: 'hit', i })),
      v.last && h('p', { class: 'muted center' }, `${you(v.last.u)} vừa gõ một ô${v.last.fell ? `, rơi thêm ${v.last.fell} ô` : ''}.`)];
  }
  function tower(v, me) {
    const key = v.loser ?? `${v.last?.level}-${v.last?.slot}-${v.levels.length}`;
    if (seen.tower !== key) sel = null;
    boom('tower', key, v.loser && `${you(v.loser)} làm đổ tháp!`);
    const my = me?.waiting && !v.loser, weak = v.levels.slice(0, -1).filter((l) => l.filter(Boolean).length === 1 && !l[1]).length;
    const pull = () => { const i = sel; sel = null; send({ kind: 'pull', level: Math.floor(i / 3), slot: i % 3 }); };
    return [turnLine(v, me),
      weak > 0 && !v.loser && h('p', { class: 'tower-warn' }, `Tháp đang lung lay: ${weak} tầng chỉ còn 1 thanh ở mép.`),
      my && h('div', { class: 'row center tower-act' }, h('button', { class: 'primary', disabled: sel == null, onclick: pull }, sel == null ? 'Chạm một thanh gỗ để chọn' : `Rút thanh ở tầng ${Math.floor(sel / 3) + 1}`)),
      towerScene(v, my, my ? sel : null, (i) => { if (sel === i) return pull(); sel = i; render(); })];
  }
  const picker = (kind, draw) => (v, me) => {
    boom(kind, `${v.out.length}-${v.sprung ?? ''}-${v.done}`, v.sprung && `${you(v.sprung)} ${kind === 'croc' ? 'bị cá sấu cắn!' : 'làm hải tặc bật ra!'}`);
    return [turnLine(v, me), draw(v, me?.waiting && !v.done, (i) => send({ kind: 'pick', i })), v.out.length > 0 && h('p', { class: 'muted center' }, `Đã bị loại: ${v.out.map(you).join(', ')}`)];
  };
  return { ice, tower, croc: picker('croc', crocScene), pirate: picker('pirate', pirateScene) };
}
