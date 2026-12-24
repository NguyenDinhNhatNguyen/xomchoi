// Bài cào, rules BC1-BC4 in docs/deck-rules.md. No choices: the result is known at the deal.
import { deck, points10, isFace } from './cards.js';

export const id = 'baicao';
export const name = 'Bài cào';
export const MIN = 2, MAX = 10;
const STAKE = 20;

// BC2, BC3: 0-9 points, three face cards score 10.
export const score = (cards) => (cards.every(isFace) ? 10 : cards.reduce((s, c) => s + points10(c), 0) % 10);
const scoreText = (cards) => (cards.every(isFace) ? 'ba tây' : `${score(cards)} nút`);

export function create(seats, opts = {}, rng = Math.random) {
  const d = deck(rng);
  return { seats: [...seats], hands: Object.fromEntries(seats.map((u) => [u, [d.pop(), d.pop(), d.pop()]])) };
}
export const waitingOn = () => [];
export function apply() { throw new Error('Bài cào không có lượt đi'); }
export const timeout = (g) => ({ g, text: '' });

// BC4: each loser's stake is split among the winners, the odd points to the winner seated first.
export function end(g) {
  const top = Math.max(...g.seats.map((u) => score(g.hands[u])));
  const winners = g.seats.filter((u) => score(g.hands[u]) === top);
  const transfers = [];
  const share = Math.floor(STAKE / winners.length);
  for (const u of g.seats) {
    if (winners.includes(u)) continue;
    winners.forEach((w, i) => transfers.push([u, w, share + (i === 0 ? STAKE - share * winners.length : 0)]));
  }
  return { winner: winners[0], transfers, text: winners.length > 1 ? `${winners.length} người cùng ${scoreText(g.hands[winners[0]])}` : scoreText(g.hands[winners[0]]) };
}

export function view(g, u) {
  return {
    hand: u && g.hands[u] ? g.hands[u] : null,
    reveal: g.hands,
    totals: Object.fromEntries(g.seats.map((x) => [x, scoreText(g.hands[x])])),
  };
}
