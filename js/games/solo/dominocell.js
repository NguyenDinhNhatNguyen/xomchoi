// Domino FreeCell, SO7-SO9 in docs/solo-rules.md. A tile is [high, low]; column k starts at the marker [k|0].
import { fail } from './cards.js';

export const id = 'dominocell', name = 'Domino FreeCell', undo = true, best = 'moves';
const TILES = [1, 2, 3, 4, 5, 6].flatMap((a) => Array.from({ length: a }, (_, b) => [a, b + 1]));

function dealOnce(rng) {
  const d = TILES.map((t) => [...t]);
  for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return { home: [0, 0, 0, 0, 0, 0, 0], tabs: [[], ...[3, 3, 3, 4, 4, 4].map((n) => d.splice(0, n))], moves: 0 };
}
export function create(_mode, rng) { // only deals the machine can finish
  let s;
  do s = dealOnce(rng); while (!solvable(s));
  return s;
}
export function picked(s, from, n = 1) {
  const t = s.tabs[Number(from?.[1])], g = t?.length >= n && n >= 1 ? t.slice(-n) : [];
  return g.every((x, i) => !i || x[1] === g[i - 1][1] - 1) ? g : [];
}
export function can(s, from, to, n = 1) {
  const g = picked(s, from, n);
  if (!g.length || from === to) return false;
  if (to === 'f') return n === 1 && s.home[g[0][0]] === g[0][1] - 1;
  const t = s.tabs[Number(to?.[1])];
  return !!t && (!t.length || g[0][1] === t.at(-1)[1] - 1);
}
export function act(state, a) {
  const s = structuredClone(state), n = a.n ?? 1;
  if (a.kind !== 'move' || !can(s, a.from, a.to, n)) fail('Không chuyển vào đó được');
  const g = s.tabs[Number(a.from[1])].splice(-n);
  if (a.to === 'f') s.home[g[0][0]]++; else s.tabs[Number(a.to[1])].push(...g);
  s.moves++;
  return s;
}
export const auto = (s) => s.tabs.map((_, i) => 't' + i).filter((f) => can(s, f, 'f')).map((from) => ({ kind: 'move', from, to: 'f', n: 1 }))[0] ?? null;
export const moves = (s) => s.moves;
function steps(s) {
  const out = [];
  s.tabs.forEach((t, i) => {
    for (let n = 1; n <= t.length && picked(s, 't' + i, n).length; n++) s.tabs.forEach((u, j) => {
      if (can(s, 't' + i, 't' + j, n) && !(n === t.length && !u.length)) out.push({ kind: 'move', from: 't' + i, to: 't' + j, n });
    });
  });
  return out;
}
export const status = (s) => (s.home.every((n, k) => n === k) ? 'won' : !auto(s) && !steps(s).length ? 'lost' : null);
// Depth-first with memory, trying to send tiles home first.
export function solvable(start, limit = 6000) {
  const seen = new Set(), key = (s) => s.tabs.map((t) => t.join('')).sort().join('|');
  const stack = [start];
  while (stack.length && seen.size < limit) {
    const s = stack.pop(), k = key(s);
    if (seen.has(k)) continue;
    seen.add(k);
    if (status(s) === 'won') return true;
    for (const m of steps(s)) stack.push(act(s, m));
    for (let i = 0; i < 7; i++) if (can(s, 't' + i, 'f')) stack.push(act(s, { kind: 'move', from: 't' + i, to: 'f' })); // home first
  }
  return false;
}
