// Shared by the solo card games: ace is low here.
import { pokerRank, suit, red } from '../deck/cards.js';
export const val = (c) => { const p = pokerRank(c); return p === 14 ? 1 : p; }; // A = 1 ... K = 13
export const fits = (c, on) => val(c) === val(on) - 1 && red(c) !== red(on); // one lower, other colour
export const run = (cards) => cards.every((c, i) => !i || fits(c, cards[i - 1]));
export const home = (found, c) => found[suit(c)] === val(c) - 1;
export const fail = (m) => { throw new Error(m); };
