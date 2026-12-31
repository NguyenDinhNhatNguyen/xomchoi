// Helper panels under a hand: what beats what, in the same look as the poker one. Data is plain so tests can check it against each game's own rules.
import { h } from '../../ui.js';
import { rank } from './cards.js';

const c = (r, s) => (r === 2 ? 12 : r - 3) * 4 + s; // r 2..14, s 0-3 = spade, club, diamond, heart
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const open = new Map(); // folded or not, kept while the screen redraws
export const helpBox = (...parts) => h('div', { class: 'box pk-help' }, parts.filter(Boolean).map(([key, title, body, first = false]) => h('details', { open: open.get(key) ?? first, ontoggle: (e) => open.set(key, e.target.open) }, h('summary', {}, title), body)));

// rows: { name, cards, note, now }, strongest first. now: what to say beside a row the player holds.
export const ladder = (rows, draw, note) => h('div', {}, note && h('small', {}, note), h('ol', { class: 'pk-ranks wrap' }, rows.map((r) => h('li', { class: r.now ? 'now' : '' },
  h('span', {}, cap(r.name), r.note && h('small', {}, r.note), r.now && h('small', { class: 'mine' }, r.now)), r.cards && h('div', { class: 'hand small static' }, r.cards.map((x) => draw(x)))))));

// ---------- Tiến lên, Sâm: sets that beat another kind ----------
export const PREY = { pig: ['một con 2', [c(2, 0)]], pigs: ['đôi 2', [c(2, 0), c(2, 1)]], run3: ['3 đôi thông', [3, 4, 5].flatMap((r) => [c(r, 0), c(r, 1)])], quad: ['tứ quý', [0, 1, 2, 3].map((s) => c(3, s))] };
const QUAD = [0, 1, 2, 3].map((s) => c(9, s)), RUN = (n) => Array.from({ length: n }, (_, i) => 6 + i).flatMap((r) => [c(r, 0), c(r, 2)]);
export const CHOPS = {
  south: [{ id: 'run4', name: '4 đôi thông', cards: RUN(4), eats: ['pig', 'pigs', 'run3', 'quad'] }, { id: 'quad', name: 'tứ quý', cards: QUAD, eats: ['pig', 'pigs', 'run3'] }, { id: 'run3', name: '3 đôi thông', cards: RUN(3), eats: ['pig'] }],
  north: [{ id: 'quad', name: 'tứ quý', cards: QUAD, eats: ['pig', 'pigs'] }],
  sam: [{ id: 'quad', name: 'tứ quý', cards: QUAD, eats: ['pig'] }],
};
// Everyday sets: each only beats its own kind, so they come after the ones above.
const down = (from, to) => Array.from({ length: from - to + 1 }, (_, i) => c(from - i, 0));
export const PLAIN = {
  south: [['sảnh', [5, 6, 7, 8].map((r, i) => c(r, i)), 'chỉ ăn sảnh cùng số lá, không có 2'], ['ba lá', [0, 1, 2].map((s) => c(13, s)), 'chỉ ăn ba lá'], ['đôi', [c(13, 1), c(13, 3)], 'chỉ ăn đôi'], ['một lá', [...[3, 2, 1, 0].map((s) => c(2, s)), ...down(14, 3)], 'từ lớn xuống nhỏ']],
  north: [['sảnh', [5, 6, 7, 8].map((r) => c(r, 3)), 'cùng chất, chỉ ăn sảnh cùng chất, cùng số lá'], ['ba lá', [0, 1, 2].map((s) => c(13, s)), 'chỉ ăn ba lá'], ['đôi', [c(13, 2), c(13, 3)], 'cùng màu, chỉ ăn đôi cùng màu'], ['một lá', [c(2, 0), ...down(14, 3)], 'từ lớn xuống nhỏ, phải cùng chất']],
  sam: [['sảnh', [5, 6, 7, 8].map((r, i) => c(r, i)), 'chỉ ăn sảnh cùng số lá'], ['ba lá', [0, 1, 2].map((s) => c(13, s)), 'chỉ ăn ba lá'], ['đôi', [c(13, 1), c(13, 3)], 'chỉ ăn đôi'], ['một lá', [c(2, 0), ...down(14, 3)], 'từ lớn xuống nhỏ, không so chất']],
};
export function chopsIn(hand) { // which of them this hand holds
  const n = Array(13).fill(0); for (const x of hand) n[rank(x)]++;
  let run = 0, best = 0; for (let r = 0; r < 12; r++) { run = n[r] >= 2 ? run + 1 : 0; best = Math.max(best, run); }
  return [n.some((k) => k === 4) && 'quad', best >= 3 && 'run3', best >= 4 && 'run4'].filter(Boolean);
}
const CHOP_NOTE = {
  south: 'Dòng trên chặt được các bộ ghi bên dưới tên. Cùng số thì cơ lớn nhất, rồi rô, chuồn, bích.',
  north: 'Chỉ tứ quý chặt được bộ khác kiểu.',
  sam: 'Chỉ tứ quý chặt được bộ khác kiểu. Sảnh có 2 thì 2 và A đứng dưới 3.',
};
export function chopHelp(kind, hand, draw) {
  const own = chopsIn(hand);
  return helpBox(['chops', 'Bài nào ăn bài nào', ladder([...CHOPS[kind].map((r) => ({ ...r, note: `Ăn ${r.eats.map((k) => PREY[k][0]).join(', ')}`, now: own.includes(r.id) && 'bạn đang có' })), ...PLAIN[kind].map(([name, cards, note]) => ({ name, cards, note }))], draw, CHOP_NOTE[kind])]);
}

// ---------- Xì dách, Bài cào ----------
export const XI = [['xiban', 'xì bàn', [c(14, 0), c(14, 3)], 'ăn gấp 3'], ['xidach', 'xì dách', [c(14, 0), c(13, 3)], 'ăn gấp 2'], ['ngulinh', 'ngũ linh', [c(2, 0), c(3, 1), c(4, 2), c(5, 3), c(6, 0)], '5 lá không quá 21, ăn gấp 2'],
  ['normal', 'điểm thường', [c(10, 0), c(9, 3)], 'nhiều điểm hơn thì ăn, cao nhất 21'], ['bust', 'quắc', [c(10, 0), c(8, 1), c(7, 2)], 'trên 21 điểm']];
export const xiRows = (now) => XI.map(([id, name, cards, note]) => ({ name, cards, note, now: id === now && 'bạn đang có' }));
export const CAO = [['ba tây', [c(11, 0), c(12, 3), c(13, 1)], 'ba lá J, Q, K bất kỳ', 10, 10], ['9 nút', [c(4, 0), c(5, 3), c(13, 1)], null, 9, 9], ['từ 8 xuống 1 nút', [c(2, 0), c(5, 3), c(14, 1)], 'nhiều nút hơn thì ăn', 1, 8], ['0 nút', [c(10, 0), c(3, 3), c(7, 1)], null, 0, 0]];
export const caoRows = (score) => CAO.map(([name, cards, note, lo, hi]) => ({ name, cards, note, now: score >= lo && score <= hi && 'bạn vừa có' }));
