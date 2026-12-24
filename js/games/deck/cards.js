// A 52-card deck. A card is a number 0..51: rank = c >> 2 (0 = 3 ... 11 = A, 12 = 2), suit = c & 3 (♠ ♣ ♦ ♥).
// This order is tiến lên's order; other games map ranks with the helpers below.
export const RANKS = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'];
export const SUITS = ['♠', '♣', '♦', '♥'];
export const rank = (c) => c >> 2;
export const suit = (c) => c & 3;
export const red = (c) => suit(c) >= 2;
export const JOKER = 52; // one extra card for games that use a Joker (Rút Joker); rank 13 never pairs
export const label = (c) => (c === JOKER ? 'Joker' : RANKS[rank(c)] + SUITS[suit(c)]);
export const pokerRank = (c) => (rank(c) === 12 ? 2 : rank(c) + 3); // 2..14, ace high
export const points10 = (c) => { const p = pokerRank(c); return p === 14 ? 1 : p > 10 ? 10 : p; }; // A = 1, J Q K = 10
export const isFace = (c) => [8, 9, 10].includes(rank(c)); // J Q K

export function deck(rng = Math.random) {
  const d = Array.from({ length: 52 }, (_, i) => i);
  for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}
