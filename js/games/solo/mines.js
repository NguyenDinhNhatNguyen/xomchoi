// Dò mìn, SO13-SO15 in docs/solo-rules.md.
import { fail } from './cards.js';

export const id = 'mines', name = 'Dò mìn', undo = false, best = 'time';
export const MODES = [['easy', 'Dễ: 9x9, 10 mìn'], ['medium', 'Vừa: 10x16, 28 mìn'], ['hard', 'Khó: 12x20, 48 mìn']];
const SIZE = { easy: [9, 9, 10], medium: [10, 16, 28], hard: [12, 20, 48] };

export function create(mode) {
  const [w, h, n] = SIZE[mode] ?? SIZE.easy;
  return { w, h, n, mines: null, open: Array(w * h).fill(false), flag: Array(w * h).fill(false), hit: null };
}
export function near(s, i) {
  const x = i % s.w, y = Math.floor(i / s.w), out = [];
  for (let b = y - 1; b <= y + 1; b++) for (let a = x - 1; a <= x + 1; a++) if ((a !== x || b !== y) && a >= 0 && b >= 0 && a < s.w && b < s.h) out.push(b * s.w + a);
  return out;
}
export const count = (s, i) => near(s, i).filter((j) => s.mines[j]).length;
function lay(s, first, rng) { // SO13: the first cell and its neighbours are clear
  const free = s.open.map((_, i) => i).filter((i) => i !== first && !near(s, first).includes(i));
  s.mines = Array(s.w * s.h).fill(false);
  for (let k = 0; k < s.n; k++) s.mines[free.splice(Math.floor(rng() * free.length), 1)[0]] = true;
}
function openAt(s, start) {
  const todo = [start];
  while (todo.length) {
    const i = todo.pop();
    if (s.open[i] || s.flag[i]) continue;
    s.open[i] = true;
    if (s.mines[i]) { s.hit ??= i; continue; }
    if (!count(s, i)) todo.push(...near(s, i));
  }
}
export function act(state, a, rng) {
  const s = structuredClone(state), i = Number(a.i);
  if (status(s) || !(i >= 0 && i < s.open.length)) fail('Ván đã xong');
  if (a.kind === 'flag') { if (s.open[i]) fail('Ô đã mở'); s.flag[i] = !s.flag[i]; return s; }
  if (s.flag[i]) fail('Ô đang cắm cờ, bỏ cờ trước đã');
  if (s.open[i]) { // SO15: enough flags around a number opens the rest
    const n = count(s, i), around = near(s, i);
    if (!n || around.filter((j) => s.flag[j]).length !== n) fail('Cắm đủ cờ quanh số này thì mới mở nhanh được');
    around.forEach((j) => openAt(s, j));
    return s;
  }
  if (!s.mines) lay(s, i, rng);
  openAt(s, i);
  return s;
}
export const status = (s) => (s.hit != null ? 'lost' : s.mines && s.open.every((o, i) => o || s.mines[i]) ? 'won' : null);
