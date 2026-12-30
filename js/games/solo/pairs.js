// Ghép cặp xúc xắc, SO24-SO27 in docs/solo-rules.md. After Solitaire Dice by Sid Sackson.
import { fail } from './cards.js';

export const id = 'pairs', name = 'Ghép cặp xúc xắc', undo = false, best = 'score';
export const SUMS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
export const WORTH = { 2: 100, 3: 70, 4: 60, 5: 50, 6: 40, 7: 30, 8: 40, 9: 50, 10: 60, 11: 70, 12: 100 };
export const LAST = 8;
const roll = (rng) => Array.from({ length: 5 }, () => 1 + Math.floor(rng() * 6));

export function create(_mode, rng) { return { dice: roll(rng), marks: Object.fromEntries(SUMS.map((n) => [n, 0])), dropped: {}, turn: 1 }; }
export function mayDrop(s, i) { // SO25
  const kept = Object.keys(s.dropped).map(Number);
  return kept.length < 3 || kept.includes(s.dice[i]) || !s.dice.some((d) => kept.includes(d));
}
export function act(state, a, rng) {
  const s = structuredClone(state), used = (a.pairs ?? []).flat();
  if (status(s)) fail('Ván đã xong');
  if (used.length !== 4 || new Set(used).size !== 4 || !used.every((i) => Number.isInteger(i) && i >= 0 && i < 5)) fail('Chia bốn viên thành hai cặp');
  const out = [0, 1, 2, 3, 4].find((i) => !used.includes(i)), v = s.dice[out];
  if (!mayDrop(s, out)) fail(`Phải bỏ một viên ${Object.keys(s.dropped).join(', ')}`);
  for (const [x, y] of [used.slice(0, 2), used.slice(2)]) s.marks[s.dice[x] + s.dice[y]]++;
  if (s.dropped[v] || Object.keys(s.dropped).length < 3) s.dropped[v] = (s.dropped[v] ?? 0) + 1;
  s.turn++;
  if (!status(s)) s.dice = roll(rng);
  return s;
}
export const status = (s) => (Object.values(s.dropped).some((n) => n >= LAST) ? 'over' : null); // SO26
export const line = (n, marks) => (!marks ? 0 : marks < 5 ? -200 : (Math.min(marks, 10) - 5) * WORTH[n]); // SO27
export const score = (s) => SUMS.reduce((t, n) => t + line(n, s.marks[n]), 0);
