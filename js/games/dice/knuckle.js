// Phá cột, XX1-XX4 in docs/dice-rules.md.
import { fail } from '../fun/util.js';
import { roll, sum, each, byScore } from './lib.js';

export const id = 'knuckle', name = 'Phá cột', MIN = 2, MAX = 2;
export const colScore = (c) => sum([...new Set(c)].map((n) => { const k = c.filter((x) => x === n).length; return n * k * k; }));
export const score = (cols) => sum(cols.map(colScore));
const foe = (g, u) => g.seats.find((x) => x !== u);
const full = (cols) => cols.every((c) => c.length === 3);

export function create(seats, _o, rng) {
  return { seats: [...seats], turn: 0, die: roll(1, rng)[0], cols: each(seats, () => [[], [], []]), last: null, n: 0 };
}
export const waitingOn = (g) => (end(g) ? [] : [g.seats[g.turn]]);
export function put(g, u, c) { // XX2: how many dice the other side loses
  const f = foe(g, u), before = g.cols[f][c].length;
  g.cols[u][c].push(g.die);
  g.cols[f][c] = g.cols[f][c].filter((x) => x !== g.die);
  return before - g.cols[f][c].length;
}
export function apply(g, u, act, rng) {
  const c = act?.c;
  if (act?.kind !== 'put' || ![0, 1, 2].includes(c)) fail('Chọn một cột');
  if (g.cols[u][c].length === 3) fail('Cột này đầy rồi');
  if (u !== g.seats[g.turn]) fail('Chưa tới lượt bạn');
  const d = g.die, hit = put(g, u, c);
  g.last = { u, c, d, hit };
  g.turn = 1 - g.turn; g.die = roll(1, rng)[0]; g.n++;
  return { g, text: `đặt ${d} vào cột ${c + 1}${hit ? `, phá ${hit} viên` : ''}` };
}
export function timeout(g, rng) {
  const u = g.seats[g.turn];
  return apply(g, u, { kind: 'put', c: g.cols[u].findIndex((c) => c.length < 3) }, rng);
}
export function end(g) {
  return g.seats.some((u) => full(g.cols[u])) ? byScore(g, each(g.seats, (u) => score(g.cols[u]))) : null;
}
export const view = (g) => ({ turn: g.seats[g.turn], die: g.die, cols: g.cols, last: g.last, n: g.n, scores: each(g.seats, (u) => score(g.cols[u])) });
