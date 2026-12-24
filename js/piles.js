// Draw piles for the card tables, one look per game: a stack that really gets thinner, with that game's own card back.
const C = ['#c62f3b', '#f2c94c', '#1f8a4c', '#2563c9'];
const BACK = {
  // Một Lá: four coloured wedges around a tilted 1
  card: `<rect width="80" height="116" rx="9" fill="#fff"/><rect x="4" y="4" width="72" height="108" rx="6" fill="#17161f"/><g transform="translate(40 58) rotate(-24)">${C.map((c, k) => `<path d="M0 0L-23 -38Q0-52 23-38z" transform="rotate(${k * 90}) scale(${k % 2 ? '.92 .74' : '.8 .96'})" fill="${c}"/>`).join('')}<ellipse rx="19" ry="25" fill="#fff"/><path d="M-9-8L4-18v35M-6 17h20" fill="none" stroke="#17161f" stroke-width="7"/></g><g fill="#fff" font-family="system-ui" font-weight="800" font-size="11"><text x="9" y="17">1</text><text x="-71" y="-99" transform="rotate(180)">1</text></g>`,
  // Ổ Trứng Rồng: a cracked dragon egg over flames
  egg: `<rect width="80" height="116" rx="9" fill="#e7c67a"/><rect x="4" y="4" width="72" height="108" rx="6" fill="#33203f"/><path d="M8 108q2-24 12-32 0 12 6 14 0-20 14-34 14 14 14 34 6-2 6-14 10 8 12 32z" fill="#d8572a"/><path d="M20 108q2-16 10-22 2 8 5 8 0-10 5-18 5 8 5 18 3 0 5-8 8 6 10 22z" fill="#f4b13c"/><path d="M40 18q21 24 21 47a21 23 0 0 1-42 0q0-23 21-47z" fill="#4fa38a" stroke="#143b33" stroke-width="2.5"/>${[[40, 34], [31, 44], [49, 44], [25, 56], [40, 53], [55, 56]].map(([x, y]) => `<path d="M${x - 7} ${y}q7 11 14 0" fill="none" stroke="#143b33" stroke-width="1.8"/>`).join('')}<path d="M19 66l8-5 6 8 8-8 7 8 6-7 7 5q-2 21-21 21T19 66z" fill="#7fd0b3" stroke="#143b33" stroke-width="2"/><circle cx="33" cy="77" r="2.6" fill="#143b33"/><circle cx="47" cy="77" r="2.6" fill="#143b33"/><path d="M10 10l9 0-9 9zM70 10v9l-9-9z" fill="#e7c67a"/>`,
};
const NEST = '<ellipse cx="62" cy="136" rx="60" ry="17" fill="#0006"/><path d="M4 122q58 42 116 0l-8 22q-50 22-100 0z" fill="#8a5a24" stroke="#3b2210" stroke-width="2"/>'
  + [...Array(15)].map((_, i) => `<path d="M${5 + i * 7.5} ${126 + ((i * 5) % 9)}q${10 + (i % 4) * 4} ${i % 2 ? 12 : 3} 22 ${i % 3 ? 4 : 12}" fill="none" stroke="${['#d9a950', '#b98534', '#efc877'][i % 3]}" stroke-width="2.6" stroke-linecap="round"/>`).join('');

export function pileArt(theme, count) {
  const deep = count ? Math.min(16, 2 + Math.ceil(count / 6)) : 0, x = 22;
  let s = theme === 'egg' ? '' : '<ellipse cx="66" cy="136" rx="52" ry="9" fill="#0006"/>';
  if (count) {
    for (let k = deep; k > 0; k--) s += `<rect x="${x + k * 0.5}" y="${8 + k}" width="80" height="116" rx="9" fill="${k % 2 ? '#f5f0e2' : '#c9bfa6'}" stroke="#6b6250" stroke-width=".5"/>`;
    s += `<g transform="translate(${x} 8)">${BACK[theme]}</g>`;
  } else s += `<rect x="${x}" y="8" width="80" height="116" rx="9" fill="none" stroke="#fff6" stroke-width="2" stroke-dasharray="6 5"/>`;
  if (theme === 'egg') s += NEST;
  const el = document.createElement('span');
  el.className = 'pile-art';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<svg viewBox="0 0 124 156">${s}</svg>`;
  return el;
}

// Một Lá, Máy bắn bài: a card launcher in place of the draw pile.
export function blasterArt(count) {
  const el = document.createElement('span');
  el.className = 'pile-art';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<svg viewBox="0 0 124 156"><ellipse cx="62" cy="146" rx="54" ry="8" fill="#0006"/>${count ? `<g transform="translate(36 2) scale(.66)">${BACK.card}</g>` : ''}
    <path d="M14 62h96l6 78H8z" fill="#3a4150" stroke="#14171d" stroke-width="3"/><path d="M14 62h96l1.500 18h-99z" fill="#596377"/><path d="M26 92h72v13H26z" fill="#0c0e12"/><path d="M30 99h64l5 20H25z" fill="#f5f0e2" stroke="#6b6250"/><path d="M36 103h52" stroke="#c62f3b" stroke-width="3"/>
    <circle cx="62" cy="128" r="9" fill="#c62f3b" stroke="#5c1219" stroke-width="3"/><path d="M22 70h20M84 70h18" stroke="#c9d0dc" stroke-width="3"/></svg>`;
  return el;
}

// Một Lá, Vòng quay: eight wedges with a pointer on top. slot = the wedge under the pointer once it stops.
const WEDGE = ['+1', '+3', '-1', '-màu', 'đổi', 'lộ', 'nghỉ', 'may'];
export function spinWheel(slot) {
  const el = document.createElement('div');
  el.className = 'spin-wheel';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<svg viewBox="0 0 160 168"><g class="sw-turn" style="--to:${1440 - slot * 45}deg">${WEDGE.map((w, k) => `<g transform="rotate(${k * 45} 80 88)"><path d="M80 88 53 22a71 71 0 0 1 54 0z" fill="${C[k % 4]}" stroke="#14171d" stroke-width="2"/><text x="80" y="42" text-anchor="middle" fill="${k % 4 === 1 ? '#1b1408' : '#fff'}">${w}</text></g>`).join('')}<circle cx="80" cy="88" r="13" fill="#e9e2cf" stroke="#14171d" stroke-width="3"/></g><path d="M68 2h24L80 24z" fill="#fff" stroke="#14171d" stroke-width="2"/></svg>`;
  return el;
}

// Một Lá: arrows around the played card show the direction of play, painted in the colour being played.
export function wheel(color, dir) {
  const el = document.createElement('span');
  el.className = 'wheel-art';
  el.setAttribute('aria-hidden', 'true');
  const arc = 'M80 8A72 72 0 0 1 150 62';
  el.innerHTML = `<svg viewBox="0 0 160 160" style="color:${color ?? '#cfd3dc'}"><g ${dir === 1 ? '' : 'transform="matrix(-1 0 0 1 160 0)"'}>${[0, 90, 180, 270].map((r) => `<g transform="rotate(${r} 80 80)"><path d="${arc}" fill="none" stroke="#0007" stroke-width="13"/><path d="${arc}" fill="none" stroke="currentColor" stroke-width="9"/><path d="M137 58h27l-13 19z" fill="currentColor" stroke="#0007" stroke-width="1.5"/></g>`).join('')}</g></svg>`;
  return el;
}
