// Xếp bài Klondike, SO1-SO3 in docs/solo-rules.md.
import { deck, suit } from '../deck/cards.js';
import { val, fits, home, fail } from './cards.js';

export const id = 'klondike', name = 'Xếp bài Klondike', undo = true, best = 'time';
export const MODES = [['1', 'Lật từng lá (dễ)'], ['3', 'Lật ba lá (khó)']];

export function create(mode, rng) {
  const d = deck(rng), tabs = [], down = [];
  for (let i = 0; i < 7; i++) { tabs.push(d.splice(0, i + 1)); down.push(i); }
  return { step: mode === '3' ? 3 : 1, stock: d, waste: [], found: [0, 0, 0, 0], tabs, down };
}
// from: 'w', 'f0'..'f3' (by suit) or 't0'..'t6' with n cards; to: 'f' or 't0'..'t6'.
export function picked(s, from, n = 1) {
  if (from === 'w') return s.waste.slice(-1);
  const i = Number(from?.[1]);
  if (from?.[0] === 'f') return s.found[i] ? [Array.from({ length: 52 }, (_, c) => c).find((c) => suit(c) === i && val(c) === s.found[i])] : [];
  const t = s.tabs[i];
  return t && n >= 1 && n <= t.length - s.down[i] ? t.slice(-n) : []; // face-up cards always form a run
}
export function can(s, from, to, n = 1) {
  const cards = picked(s, from, n);
  if (!cards.length || from === to) return false;
  if (to === 'f') return cards.length === 1 && from[0] !== 'f' && home(s.found, cards[0]);
  const t = s.tabs[Number(to?.[1])];
  return !!t && (t.length ? fits(cards[0], t.at(-1)) : val(cards[0]) === 13);
}
export function act(state, a) {
  const s = structuredClone(state);
  if (a.kind === 'draw') {
    if (!s.stock.length && !s.waste.length) fail('Hết bài để lật');
    if (!s.stock.length) { s.stock = s.waste.reverse(); s.waste = []; } else for (let i = 0; i < s.step && s.stock.length; i++) s.waste.push(s.stock.pop());
    return s;
  }
  if (a.kind !== 'move' || !can(s, a.from, a.to, a.n)) fail('Không chuyển vào đó được');
  const cards = picked(s, a.from, a.n), i = Number(a.from[1]);
  if (a.from === 'w') s.waste.pop();
  else if (a.from[0] === 'f') s.found[i]--;
  else { s.tabs[i].splice(-cards.length); if (s.tabs[i].length && s.down[i] === s.tabs[i].length) s.down[i]--; } // the next card turns up
  if (a.to === 'f') s.found[suit(cards[0])]++;
  else s.tabs[Number(a.to[1])].push(...cards);
  return s;
}
// The next card that may go home, used by the "Dồn lên" button.
export const auto = (s) => ['w', ...s.tabs.map((_, i) => 't' + i)].filter((f) => can(s, f, 'f')).map((from) => ({ kind: 'move', from, to: 'f', n: 1 }))[0] ?? null;
export const status = (s) => (s.found.every((n) => n === 13) ? 'won' : null);
