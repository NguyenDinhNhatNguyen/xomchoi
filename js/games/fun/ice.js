// Phá băng, PB1-PB5 in docs/fun-rules.md: break ice blocks one by one, whoever drops the penguin loses.
import { pick, fail } from './util.js';

export const id = 'ice', name = 'Phá băng', MIN = 2, MAX = 8;
export const N = 7, CENTER = 24;
const onFrame = (i) => i % N === 0 || i % N === N - 1 || i < N || i >= N * (N - 1);
const nbrs = (i) => [i - N, i + N, i % N ? i - 1 : -1, i % N < N - 1 ? i + 1 : -1].filter((j) => j >= 0 && j < N * N);

// PB3: drop blocks cut off from the frame, and inner blocks held by only one neighbour, until stable.
export function settle(cells) {
  const c = [...cells];
  for (let changed = true; changed;) {
    changed = false;
    const reach = new Set(), stack = [];
    for (let i = 0; i < N * N; i++) if (c[i] && onFrame(i)) { reach.add(i); stack.push(i); }
    while (stack.length) for (const j of nbrs(stack.pop())) if (c[j] && !reach.has(j)) { reach.add(j); stack.push(j); }
    for (let i = 0; i < N * N; i++) {
      if (!c[i]) continue;
      if (!reach.has(i) || (!onFrame(i) && nbrs(i).filter((j) => c[j]).length < 2)) { c[i] = false; changed = true; }
    }
  }
  return c;
}
export const legal = (cells) => cells.map((v, i) => (v && i !== CENTER ? i : -1)).filter((i) => i >= 0);
export const dropsPenguin = (cells, i) => { const c = [...cells]; c[i] = false; return !settle(c)[CENTER]; };

export function create(seats) { return { seats: [...seats], cells: Array(N * N).fill(true), turn: 0, loser: null, last: null }; }
export const waitingOn = (g) => (g.loser ? [] : [g.seats[g.turn]]);

export function apply(g, u, a) {
  if (waitingOn(g)[0] !== u) fail('Chưa tới lượt bạn');
  const i = a?.i;
  if (a?.kind !== 'hit' || !Number.isInteger(i) || i < 0 || i >= N * N) fail('Chọn một ô băng');
  if (i === CENTER) fail('Không được gõ ô chim cánh cụt đứng'); // PB1
  if (!g.cells[i]) fail('Chọn ô băng còn nguyên');
  const before = g.cells.filter(Boolean).length;
  g.cells[i] = false;
  g.cells = settle(g.cells);
  const fell = before - 1 - g.cells.filter(Boolean).length;
  g.last = { u, i, fell };
  if (!g.cells[CENTER]) { g.loser = u; return { g, text: 'gõ vỡ băng, chim cánh cụt rơi!' }; } // PB4
  g.turn = (g.turn + 1) % g.seats.length;
  return { g, text: fell ? `gõ vỡ 1 ô, rơi thêm ${fell} ô` : 'gõ vỡ 1 ô' };
}
export const timeout = (g, rng) => apply(g, waitingOn(g)[0], { kind: 'hit', i: pick(legal(g.cells), rng) }); // PB5
export const end = (g) => (g.loser ? { winners: g.seats.filter((x) => x !== g.loser), losers: [g.loser], text: 'Làm rơi chim cánh cụt' } : null);
export const view = (g) => ({ cells: g.cells, turn: g.seats[g.turn], last: g.last, loser: g.loser });
