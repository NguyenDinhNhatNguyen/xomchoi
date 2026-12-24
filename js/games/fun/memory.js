// Lật hình, LH1-LH4 in docs/fun-rules.md.
import { shuffle, fail, topOf } from './util.js';

export const id = 'memory', name = 'Lật hình', MIN = 1, MAX = 6;
export const MODES = [['16', 'Bàn 4x4'], ['20', 'Bàn 4x5'], ['36', 'Bàn 6x6']];
export const FACES = ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🐙'];
const COLS = { 16: 4, 20: 4, 36: 6 };

export function create(seats, opts, rng) {
  const n = COLS[opts.mode] ? Number(opts.mode) : 16;
  return {
    seats: [...seats], gid: Math.floor(rng() * 1e9), cols: COLS[n], cells: shuffle([...Array(n / 2).keys(), ...Array(n / 2).keys()], rng),
    taken: Array(n).fill(null), open: [], shown: [], turn: 0, scores: Object.fromEntries(seats.map((u) => [u, 0])),
  };
}
export const waitingOn = (g) => (g.taken.every(Boolean) ? [] : [g.seats[g.turn]]);
const closed = (g) => g.cells.map((_, i) => i).filter((i) => !g.taken[i] && !g.open.includes(i));

export function apply(g, u, act) {
  if (u !== g.seats[g.turn]) fail('Chưa tới lượt bạn');
  const i = Number(act?.i);
  if (act?.kind !== 'flip' || !closed(g).includes(i)) fail('Chọn một ô còn úp');
  if (!g.open.length) { g.shown = []; g.open = [i]; return { g, text: null }; }
  const [a] = g.open;
  g.open = [];
  if (g.cells[a] === g.cells[i]) { // LH2: a pair scores and keeps the turn
    g.taken[a] = g.taken[i] = u;
    g.scores[u]++;
    return { g, text: `lật trúng cặp ${FACES[g.cells[i]]}` };
  }
  g.shown = [a, i];
  g.turn = (g.turn + 1) % g.seats.length;
  return { g, text: 'lật trượt' };
}

export function timeout(g, rng) { // LH4
  const c = closed(g);
  return apply(g, g.seats[g.turn], { kind: 'flip', i: c[Math.floor(rng() * c.length)] });
}

export function end(g) {
  if (!g.taken.every(Boolean)) return null;
  const winners = topOf(g.scores);
  return { winners, losers: g.seats.filter((u) => !winners.includes(u)), text: `${g.scores[winners[0]]} cặp` };
}

export function view(g) {
  const up = (i) => g.taken[i] || g.open.includes(i) || g.shown.includes(i);
  return { gid: g.gid, cols: g.cols, faces: g.cells.map((f, i) => (up(i) ? FACES[f] : null)), taken: g.taken, open: g.open, shown: g.shown, turn: g.seats[g.turn], scores: g.scores };
}
