// Sudoku, SO10-SO12 in docs/solo-rules.md.
import { fail } from './cards.js';

export const id = 'sudoku', name = 'Sudoku', undo = true, best = 'time';
export const MODES = [['easy', 'Dễ, cho sẵn 40 số'], ['medium', 'Vừa, cho sẵn 32 số'], ['hard', 'Khó, cho sẵn khoảng 26 số']];
const CLUES = { easy: 40, medium: 32, hard: 26 };
const box = (i) => Math.floor(i / 27) * 3 + Math.floor((i % 9) / 3);
export const PEERS = Array.from({ length: 81 }, (_, i) => Array.from({ length: 81 }, (_, j) => j)
  .filter((j) => j !== i && (j % 9 === i % 9 || Math.floor(j / 9) === Math.floor(i / 9) || box(j) === box(i))));

// Fills c in place, always the cell with the fewest options. Counts solutions up to max.
function solve(c, max, rng = null) {
  let at = -1, opts = null;
  for (let i = 0; i < 81; i++) {
    if (c[i]) continue;
    let used = 0;
    for (const j of PEERS[i]) used |= 1 << c[j];
    const o = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((v) => !(used & (1 << v)));
    if (!opts || o.length < opts.length) { at = i; opts = o; if (o.length < 2) break; }
  }
  if (at < 0) return 1;
  if (rng) opts.sort(() => rng() - 0.5);
  let n = 0;
  for (const v of opts) {
    c[at] = v;
    n += solve(c, max - n, rng);
    if (n >= max) { if (!rng) c[at] = 0; return n; }
  }
  c[at] = 0;
  return n;
}
export const solutions = (cells, max = 2) => solve([...cells], max);

export function create(mode, rng) {
  const full = Array(81).fill(0);
  solve(full, 1, rng);
  const given = [...full], order = Array.from({ length: 81 }, (_, i) => i);
  for (let i = 80; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  let left = 81;
  for (const i of order) {
    if (left <= (CLUES[mode] ?? CLUES.easy)) break;
    const v = given[i];
    given[i] = 0;
    if (solutions(given) === 1) left--; else given[i] = v; // SO10: exactly one answer
  }
  return { full, given, cells: [...given], notes: Array(81).fill(0), hints: 0 };
}
export const clash = (s, i) => s.cells[i] && PEERS[i].some((j) => s.cells[j] === s.cells[i]);
export function act(state, a) {
  const s = structuredClone(state), i = Number(a.i), v = Number(a.v);
  if (a.kind === 'hint') { // SO12
    const open = s.cells.flatMap((c, k) => (c === s.full[k] ? [] : [k])), k = open.includes(i) ? i : open[0];
    if (k == null) fail('Đã đủ số');
    s.cells[k] = s.full[k]; s.notes[k] = 0; s.hints++;
    return s;
  }
  if (!(i >= 0 && i < 81) || s.given[i]) fail('Ô này cho sẵn, không đổi được');
  if (a.kind === 'clear') { s.cells[i] = 0; s.notes[i] = 0; return s; }
  if (!(v >= 1 && v <= 9)) fail('Chọn số từ 1 tới 9');
  if (a.kind === 'note') { if (s.cells[i]) fail('Ô đã có số'); s.notes[i] ^= 1 << v; return s; }
  s.cells[i] = s.cells[i] === v ? 0 : v;
  s.notes[i] = 0;
  if (s.cells[i]) for (const j of PEERS[i]) s.notes[j] &= ~(1 << v);
  return s;
}
export const status = (s) => (s.cells.every((c, i) => c && !clash(s, i)) ? 'won' : null);
