// Chance to win a poker hand from what one player can see: their own cards, the shared cards and how many rivals are left. Pure functions.
import { pokerRank, suit } from './cards.js';

const top = (mask) => { for (let h = 14; h > 5; h--) if (((mask >> (h - 4)) & 31) === 31) return h; return (mask & 0b100000000111100) === 0b100000000111100 ? 5 : 0; }; // highest straight, A counts low too
const pack = (type, ranks) => { let n = type; for (let i = 0; i < 5; i++) n = n * 15 + (ranks[i] ?? 0); return n; };

// One number for the best 5 of 5-7 cards, same order as best() in poker.js but quick enough for thousands of tries.
export function strength(cards) {
  const count = new Array(15).fill(0), suits = [0, 0, 0, 0], masks = [0, 0, 0, 0];
  let all = 0;
  for (const c of cards) { const r = pokerRank(c), s = suit(c); count[r]++; suits[s]++; masks[s] |= 1 << r; all |= 1 << r; }
  const f = suits.findIndex((n) => n >= 5);
  if (f >= 0) { const h = top(masks[f]); if (h) return pack(8, [h]); }
  const by = [[], [], [], [], []];
  for (let r = 14; r >= 2; r--) if (count[r]) by[count[r]].push(r);
  const rest = (skip, n) => { const out = []; for (let r = 14; r >= 2 && out.length < n; r--) if (count[r] && !skip.includes(r)) out.push(r); return out; };
  if (by[4].length) return pack(7, [by[4][0], ...rest([by[4][0]], 1)]);
  if (by[3].length && (by[3].length > 1 || by[2].length)) return pack(6, [by[3][0], Math.max(by[3][1] ?? 0, by[2][0] ?? 0)]);
  if (f >= 0) { const out = []; for (let r = 14; out.length < 5; r--) if (masks[f] & (1 << r)) out.push(r); return pack(5, out); }
  const h = top(all);
  if (h) return pack(4, [h]);
  if (by[3].length) return pack(3, [by[3][0], ...rest([by[3][0]], 2)]);
  if (by[2].length > 1) return pack(2, [by[2][0], by[2][1], ...rest(by[2].slice(0, 2), 1)]);
  if (by[2].length) return pack(1, [by[2][0], ...rest([by[2][0]], 3)]);
  return pack(0, rest([], 5));
}
export const typeOf = (n) => Math.floor(n / 15 ** 5);

// Deals the unknown cards at random many times. A shared first place counts as its share. shared: 5 for Hold'em, 0 for five-card poker.
export function winChance({ hand, board = [], foes, shared = 5, tries = 1500, rng = Math.random }) {
  if (foes < 1) return 1;
  const known = new Set([...hand, ...board]), left = [];
  for (let c = 0; c < 52; c++) if (!known.has(c)) left.push(c);
  const size = hand.length, more = shared - board.length, need = more + size * foes;
  let sum = 0;
  for (let t = 0; t < tries; t++) {
    for (let i = 0; i < need; i++) { const j = i + Math.floor(rng() * (left.length - i)); const x = left[i]; left[i] = left[j]; left[j] = x; }
    const table = board.concat(left.slice(0, more)), mine = strength(hand.concat(table));
    let ties = 1;
    for (let k = 0; k < foes; k++) { const s = strength(left.slice(more + k * size, more + (k + 1) * size).concat(table)); if (s > mine) { ties = 0; break; } if (s === mine) ties++; }
    if (ties) sum += 1 / ties;
  }
  return sum / tries;
}
