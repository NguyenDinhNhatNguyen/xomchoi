// Xếp bài FreeCell, SO4-SO6 in docs/solo-rules.md.
import { deck, suit } from '../deck/cards.js';
import { fits, run, home, fail } from './cards.js';

export const id = 'freecell', name = 'Xếp bài FreeCell', undo = true, best = 'time';

export function create(_mode, rng) {
  const tabs = Array.from({ length: 8 }, () => []);
  deck(rng).forEach((c, i) => tabs[i % 8].push(c));
  return { cells: [null, null, null, null], found: [0, 0, 0, 0], tabs };
}
export function picked(s, from, n = 1) {
  const i = Number(from?.[1]);
  if (from?.[0] === 'c') return s.cells[i] != null ? [s.cells[i]] : [];
  const cards = s.tabs[i]?.length >= n && n >= 1 ? s.tabs[i].slice(-n) : [];
  return run(cards) ? cards : [];
}
// SO5: cards move one at a time through the free cells and empty columns, so that is the size of a group.
export const room = (s, to) => (s.cells.filter((c) => c == null).length + 1) * 2 ** s.tabs.filter((t, i) => !t.length && 't' + i !== to).length;
export function can(s, from, to, n = 1) {
  const cards = picked(s, from, n), i = Number(to?.[1]);
  if (!cards.length || from === to) return false;
  if (to === 'f') return cards.length === 1 && home(s.found, cards[0]);
  if (to?.[0] === 'c') return cards.length === 1 && s.cells[i] === null;
  const t = s.tabs[i];
  return !!t && cards.length <= room(s, to) && (!t.length || fits(cards[0], t.at(-1)));
}
export function act(state, a) {
  const s = structuredClone(state);
  if (a.kind !== 'move' || !can(s, a.from, a.to, a.n)) fail('Không chuyển vào đó được');
  const cards = picked(s, a.from, a.n), i = Number(a.from[1]), j = Number(a.to[1]);
  if (a.from[0] === 'c') s.cells[i] = null; else s.tabs[i].splice(-cards.length);
  if (a.to === 'f') s.found[suit(cards[0])]++;
  else if (a.to[0] === 'c') s.cells[j] = cards[0];
  else s.tabs[j].push(...cards);
  return s;
}
export const auto = (s) => [0, 1, 2, 3].map((i) => 'c' + i).concat(s.tabs.map((_, i) => 't' + i)).filter((f) => can(s, f, 'f')).map((from) => ({ kind: 'move', from, to: 'f', n: 1 }))[0] ?? null;
export function status(s) {
  if (s.found.every((n) => n === 13)) return 'won';
  if (s.cells.includes(null) || s.tabs.some((t) => !t.length)) return null; // a free place always leaves a move
  const from = [0, 1, 2, 3].map((i) => 'c' + i).concat(s.tabs.map((_, i) => 't' + i)), to = ['f', ...s.tabs.map((_, i) => 't' + i)];
  return from.some((f) => to.some((t) => can(s, f, t))) ? null : 'lost';
}
