// Ô ăn quan, OQ1-OQ6 in docs/fun-rules.md. Ring of 12 cells: 0 = left quan, 1-5 = first player's dân,
// 6 = right quan, 7-11 = second player's dân. Small stones are counted; a quan cell may also hold its big stone (worth 10).
import { fail, pick } from './util.js';

export const id = 'oanquan', name = 'Ô ăn quan', MIN = 2, MAX = 2;
export const QUAN = 10; // OQ1 (mình tự quyết)
export const RULES = [['quanNon', 'Quan non: ô quan dưới 5 sỏi thì chưa được ăn', false]]; // OQ7
const isQuan = (i) => i === 0 || i === 6;
export const own = (side) => (side === 0 ? [1, 2, 3, 4, 5] : [7, 8, 9, 10, 11]);
const ring = (i) => ((i % 12) + 12) % 12;

export function create(seats, opts = {}) {
  const stones = Array(12).fill(5);
  stones[0] = stones[6] = 0;
  const g = { quanNon: !!opts.rules?.quanNon, seats: [...seats], stones, big: [true, true], score: [0, 0], turn: 0, last: null };
  refill(g);
  return g;
}
const empty = (g, i) => g.stones[i] === 0 && !(isQuan(i) && g.big[i === 0 ? 0 : 1]);
const quanGone = (g) => empty(g, 0) && empty(g, 6);

// OQ5: a player whose five cells are empty puts one stone back in each from their own score. What is missing is borrowed from
// the other side and paid back when points are counted, so the score just goes below zero. Returns how many were borrowed, null when nothing was sown.
function refill(g) {
  if (quanGone(g)) return null;
  const side = g.turn, cells = own(side);
  if (cells.some((i) => g.stones[i])) return null;
  const owed = Math.min(5, Math.max(0, 5 - g.score[side]));
  g.score[side] -= 5;
  for (const i of cells) g.stones[i] = 1;
  return owed;
}

export function legal(g, side) {
  if (quanGone(g) || side !== g.turn) return [];
  return own(side).filter((i) => g.stones[i]).flatMap((i) => [{ i, dir: 1 }, { i, dir: -1 }]);
}
export const waitingOn = (g) => (legal(g, g.turn).length ? [g.seats[g.turn]] : []);

// OQ2-OQ4: sow, keep sowing from a full cell, capture past one empty cell, chain captures.
// log(kind, cell, hand, state) is called for each stone lifted, dropped or taken, so the screen can play the move back.
export function sow(g, start, dir, log = () => {}) {
  const s = { ...g, stones: [...g.stones], big: [...g.big], score: [...g.score] };
  let pos = start, took = 0;
  for (let guard = 0; guard < 200; guard++) {
    let hand = s.stones[pos];
    s.stones[pos] = 0;
    log('lift', pos, hand, s);
    while (hand--) { pos = ring(pos + dir); s.stones[pos]++; log('drop', pos, hand, s); }
    const q = ring(pos + dir);
    if (!empty(s, q)) {
      if (isQuan(q)) break; // never pick up a quan cell to sow
      pos = q;
      continue;
    }
    let gap = q;
    for (;;) {
      const r = ring(gap + dir);
      if (empty(s, r)) break;
      const k = r === 0 ? 0 : r === 6 ? 1 : null;
      if (s.quanNon && k != null && s.big[k] && s.stones[r] < 5) break; // OQ7
      took += s.stones[r] + (k != null && s.big[k] ? QUAN : 0);
      s.score[s.turn] += s.stones[r] + (k != null && s.big[k] ? QUAN : 0);
      s.stones[r] = 0;
      if (k != null) s.big[k] = false;
      log('take', r, 0, s);
      gap = ring(r + dir);
      if (!empty(s, gap)) break;
    }
    break;
  }
  return { s, took };
}

export function apply(g, u, act) {
  const side = g.seats.indexOf(u), i = Number(act?.i), dir = Number(act?.dir);
  if (act?.kind !== 'sow' || !legal(g, side).some((m) => m.i === i && m.dir === dir)) fail('Chọn một ô dân của bạn còn sỏi và một hướng');
  const { s, took } = sow(g, i, dir);
  s.turn = 1 - side;
  s.last = { i, dir, no: (g.last?.no ?? 0) + 1, from: { stones: g.stones, big: g.big, score: g.score, turn: g.turn, quanNon: g.quanNon } };
  const owed = refill(s), more = owed == null ? '' : `. Bên kia hết dân, lấy 5 sỏi rải lại${owed ? `, phải mượn ${owed}` : ''}`;
  return { g: s, text: `rải ô ${own(side).indexOf(i) + 1} ${dir === 1 ? 'sang phải' : 'sang trái'}${took ? `, ăn ${took}` : ''}${more}` };
}

// The last move as frames { kind, cell, hand, stones, big, score }, one per stone.
export function replay(last) {
  const out = [];
  sow(last.from, last.i, last.dir, (kind, cell, hand, s) => out.push({ kind, cell, hand, stones: [...s.stones], big: [...s.big], score: [...s.score] }));
  return out;
}

export const timeout = (g, rng) => { const m = pick(legal(g, g.turn), rng); return apply(g, g.seats[g.turn], { kind: 'sow', ...m }); };

// OQ6: when both quan cells are empty, each side takes the stones left on its own cells.
export function totals(g) {
  return [0, 1].map((side) => g.score[side] + (quanGone(g) ? own(side).reduce((n, i) => n + g.stones[i], 0) : 0));
}
export function end(g) {
  if (!quanGone(g)) return null;
  const [a, b] = totals(g);
  if (a === b) return { winners: [...g.seats], losers: [], text: `Hòa ${a} - ${b}` };
  const w = a > b ? 0 : 1;
  return { winners: [g.seats[w]], losers: [g.seats[1 - w]], text: `${Math.max(a, b)} - ${Math.min(a, b)}` };
}

export const view = (g) => ({ stones: g.stones, big: g.big, score: g.score, totals: totals(g), turn: g.seats[g.turn], order: g.seats, last: g.last });
