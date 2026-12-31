// Shared by the games played with a normal 52-card pack. Card numbers are the ones of deck/cards.js.
import { pokerRank } from '../deck/cards.js';

export const val = (c) => pokerRank(c) % 13 || 13; // A = 1 ... K = 13
export const mk = (v, s) => (v < 3 ? v + 10 : v - 3) * 4 + s; // the card of value v and suit s
export const S = 0, C = 1, D = 2, H = 3; // ♠ ♣ ♦ ♥
export const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
