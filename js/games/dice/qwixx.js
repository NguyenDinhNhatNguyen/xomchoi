// Bốn hàng màu, XX25-XX30 in docs/dice-rules.md. A mark is a position 0-10 from the left.
import { fail } from '../fun/util.js';
import { roll, sum, each, byScore } from './lib.js';

export const id = 'qwixx', name = 'Bốn hàng màu', MIN = 2, MAX = 5;
export const ROWS = { r: 'Đỏ', y: 'Vàng', g: 'Xanh lá', b: 'Xanh dương' };
const KEYS = Object.keys(ROWS);
export const valueAt = (row, i) => (row === 'r' || row === 'y' ? i + 2 : 12 - i);
export const posOf = (row, v) => (row === 'r' || row === 'y' ? v - 2 : 12 - v);
export function canMark(g, u, row, v) {
  const m = g.cards[u][row], i = posOf(row, v);
  return !g.closed.includes(row) && i > (m.at(-1) ?? -1) && (i < 10 || m.length >= 5); // XX25, XX28
}
export const rowScore = (m) => { const n = m.length + (m.includes(10) ? 1 : 0); return (n * (n + 1)) / 2; };
export const total = (c) => sum(KEYS.map((k) => rowScore(c[k]))) - 5 * c.pen;
export const whites = (g, u) => KEYS.filter((k) => canMark(g, u, k, g.w[0] + g.w[1]));
export const colours = (g, u) => KEYS.flatMap((k) => [0, 1].filter((i) => canMark(g, u, k, g.w[i] + g.c[k])).map((i) => ({ row: k, w: i })));

export function create(seats, _o, rng) {
  const g = { seats: [...seats], turn: 0, cards: each(seats, () => ({ r: [], y: [], g: [], b: [], pen: 0 })), closed: [], over: false, n: 0, shown: null };
  fresh(g, rng);
  return g;
}
function fresh(g, rng) {
  g.w = roll(2, rng); g.c = Object.fromEntries(KEYS.map((k) => [k, roll(1, rng)[0]]));
  g.n++; g.phase = 'white'; g.picks = {}; g.used = false;
  for (const u of g.seats) if (!whites(g, u).length) g.picks[u] = null; // XX30
}
export const waitingOn = (g) => (g.over ? [] : g.phase === 'white' ? g.seats.filter((u) => !(u in g.picks)) : [g.seats[g.turn]]);
const mark = (g, u, row, v) => g.cards[u][row].push(posOf(row, v));
function close(g) { for (const k of KEYS) if (!g.closed.includes(k) && g.seats.some((u) => g.cards[u][k].includes(10))) g.closed.push(k); if (g.closed.length >= 2) g.over = true; }
function endTurn(g, rng) {
  const u = g.seats[g.turn];
  let pen = false;
  if (!g.used) { g.cards[u].pen++; pen = true; if (g.cards[u].pen >= 4) g.over = true; } // XX27, XX29
  if (!g.over) { g.turn = (g.turn + 1) % g.seats.length; fresh(g, rng); settle(g, rng); }
  return pen;
}
// Everyone has chosen: show the marks, close rows, then the roller may use a coloured die.
function settle(g, rng) {
  if (g.over || g.phase !== 'white' || waitingOn(g).length) return false;
  const v = g.w[0] + g.w[1], me = g.seats[g.turn];
  g.shown = { v, picks: g.picks };
  for (const [u, row] of Object.entries(g.picks)) if (row) { mark(g, u, row, v); if (u === me) g.used = true; }
  close(g);
  if (g.over) return true;
  g.phase = 'colour';
  if (!colours(g, me).length) endTurn(g, rng);
  return true;
}
export function apply(g, u, act, rng) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  const pass = act?.kind === 'pass', row = act?.row;
  if (!pass && (act?.kind !== 'mark' || !KEYS.includes(row))) fail('Chọn một ô sáng');
  if (g.phase === 'white') {
    const v = g.w[0] + g.w[1];
    if (!pass && !canMark(g, u, row, v)) fail('Không gạch được ô này');
    g.picks[u] = pass ? null : row;
    const me = g.seats[g.turn], pen = g.cards[me].pen;
    settle(g, rng);
    return { g, text: g.over ? 'khóa hàng thứ hai' : g.cards[me].pen > pen ? `{${me}} không gạch gì, bị phạt 5 điểm` : null, by: g.cards[me].pen > pen ? '' : u };
  }
  if (pass) { const p = endTurn(g, rng); return { g, text: p ? 'không gạch gì, bị phạt 5 điểm' : null }; }
  const v = g.w[act.w] + g.c[row];
  if (![0, 1].includes(act.w) || !canMark(g, u, row, v)) fail('Không gạch được ô này');
  mark(g, u, row, v); g.used = true;
  const was = g.closed.length;
  close(g);
  const locked = g.closed.length > was;
  endTurn(g, rng);
  return { g, text: `gạch ${v} ở hàng ${ROWS[row]}${locked ? ', khóa hàng này' : ''}` };
}
export function timeout(g, rng) {
  let r;
  const phase = g.phase, n = g.n;
  for (const u of waitingOn(g)) { if (g.phase !== phase || g.n !== n) break; r = { ...apply(g, u, { kind: 'pass' }, rng) }; r.by ??= u; }
  return r;
}
export const end = (g) => (g.over ? byScore(g, each(g.seats, (u) => total(g.cards[u]))) : null);
export const view = (g, u) => ({ turn: g.seats[g.turn], phase: g.phase, w: g.w, c: g.c, cards: g.cards, closed: g.closed, chosen: Object.keys(g.picks), mine: u && u in g.picks ? g.picks[u] : undefined, shown: g.shown, used: g.used, n: g.n, seats: g.seats, scores: each(g.seats, (x) => total(g.cards[x])) });
