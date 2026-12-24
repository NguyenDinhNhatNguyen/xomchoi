// Rút gỗ tháp, RG1-RG5 in docs/fun-rules.md: pull a block, put it on top; the tower may fall on your turn.
import { fail } from './util.js';

export const id = 'tower', name = 'Rút gỗ tháp', MIN = 2, MAX = 8;
const weak = (l) => l.filter(Boolean).length === 1 && !l[1]; // RG3: a single edge block
const topFull = (g) => g.levels.at(-1).every(Boolean);

export function canPull(g, level, slot) {
  const top = g.levels.length - 1;
  if (level === top || (!topFull(g) && level === top - 1)) return 'Không rút ở tầng trên cùng hoặc tầng ngay dưới tầng chưa đủ'; // RG2
  if (!g.levels[level]?.[slot]) return 'Chỗ này không có thanh gỗ';
  if (g.levels[level].filter(Boolean).length === 1) return 'Không được làm trống hẳn một tầng'; // RG3
  return null;
}
// RG4: chance the tower falls when this block is pulled.
export function risk(g, level, slot) {
  const after = g.levels.map((l, k) => (k === level ? l.map((v, s) => v && s !== slot) : l));
  const top = g.levels.length - 1;
  const weakAfter = after.filter((l, k) => k < top && weak(l)).length;
  const made = weak(after[level]) && !weak(g.levels[level]) ? 1 : 0;
  return Math.min(0.95, 0.02 + 0.06 * weakAfter + 0.3 * made + 0.003 * g.levels.length);
}
export const moves = (g) => g.levels.flatMap((l, k) => [0, 1, 2].filter((s) => !canPull(g, k, s)).map((s) => ({ level: k, slot: s })));

export function create(seats) { return { seats: [...seats], levels: Array.from({ length: 18 }, () => [true, true, true]), turn: 0, loser: null, last: null }; }
export const waitingOn = (g) => (g.loser ? [] : [g.seats[g.turn]]);

export function apply(g, u, a, rng) {
  if (waitingOn(g)[0] !== u) fail('Chưa tới lượt bạn');
  const { level, slot } = a ?? {};
  if (a?.kind !== 'pull' || !Number.isInteger(level) || ![0, 1, 2].includes(slot)) fail('Chọn một thanh gỗ');
  const why = canPull(g, level, slot);
  if (why) fail(why);
  const p = risk(g, level, slot);
  g.levels[level][slot] = false;
  if (topFull(g)) g.levels.push([true, false, false]); else g.levels.at(-1)[g.levels.at(-1).indexOf(false)] = true;
  g.last = { u, level, slot };
  if (rng() < p) { g.loser = u; return { g, text: 'rút một thanh, tháp đổ!' }; } // RG5
  g.turn = (g.turn + 1) % g.seats.length;
  return { g, text: `rút một thanh ở tầng ${level + 1}` };
}
export function timeout(g, rng) { // RG5: the safest block
  const m = moves(g).sort((x, y) => risk(g, x.level, x.slot) - risk(g, y.level, y.slot))[0];
  return apply(g, waitingOn(g)[0], { kind: 'pull', ...m }, rng);
}
export const end = (g) => (g.loser ? { winners: g.seats.filter((x) => x !== g.loser), losers: [g.loser], text: 'Làm đổ tháp' } : null);
export const view = (g) => ({ levels: g.levels, turn: g.seats[g.turn], last: g.last, loser: g.loser });
