// Shared rules for every card game, D1-D3 in docs/deck-rules.md: virtual points, turns, the log.
// Each game module exports create, waitingOn, apply, timeout, end, view (see tienlen.js).
import * as tienlen from './tienlen.js';
import * as xidach from './xidach.js';
import * as poker from './poker.js';
import * as baicao from './baicao.js';
import * as baucua from './baucua.js';
import * as cheat from './cheat.js';
import * as hearts from './hearts.js';
import * as court from './court.js';
import * as letter from './letter.js';
import * as feast from './feast.js';
import * as sam from './sam.js';
import * as phom from './phom.js';
import * as maubinh from './maubinh.js';

export const GAMES = { tienlen, xidach, poker, baicao, baucua, cheat, hearts, court, letter, feast, sam, phom, maubinh };

export function createGame({ seats, kind, opts = {}, points, rng = Math.random }) {
  const v = GAMES[kind];
  if (!v) throw new Error('Không có trò này');
  if (seats.length < (v.minFor?.(opts.mode) ?? v.MIN) || seats.length > v.MAX) throw new Error(`${v.name} cần ${v.minFor?.(opts.mode) ?? v.MIN}-${v.MAX} người`);
  if (seats.some((u) => !(points[u] > 0))) throw new Error('Có người đã hết điểm'); // D1
  const { prev, ...open } = opts; // the last game is only needed to pick the next dealer
  const s = { kind, opts: open, seats: [...seats], points: { ...points }, g: v.create(seats, { ...opts, points }, rng), phase: 'play', result: null, lines: [], step: 0 };
  const e = v.end(s.g); // TL8: some hands win on the deal
  if (e) settle(s, e);
  return s;
}

// D3: pay in order, nobody pays more than they hold; the room's total never changes.
function settle(s, e) {
  const before = { ...s.points };
  for (const [from, to, amt] of e.transfers ?? []) {
    const paid = Math.max(0, Math.min(amt, s.points[from]));
    s.points[from] -= paid;
    s.points[to] += paid;
  }
  for (const [u, d] of Object.entries(e.deltas ?? {})) s.points[u] += d; // games that already cap their own stakes (poker)
  s.phase = 'over';
  s.result = { winner: e.winner ?? null, text: e.text, change: Object.fromEntries(s.seats.map((u) => [u, s.points[u] - before[u]])) };
}

function after(s, r) {
  s.g = r.g;
  s.step++;
  if (r.text) s.lines.push({ uid: r.by, text: r.text });
  const e = GAMES[s.kind].end(s.g);
  if (e) settle(s, e);
  return s;
}

export function submit(state, u, act, rng = Math.random) {
  if (state.phase !== 'play') throw new Error('Ván đã xong');
  if (!state.seats.includes(u)) throw new Error('Bạn không chơi ván này');
  const s = structuredClone(state);
  const r = GAMES[s.kind].apply(s.g, u, act, rng);
  return after(s, { ...r, by: r.by ?? u });
}

// D2: the clock ran out on whoever the game waits for.
export function timeout(state, rng = Math.random) {
  if (state.phase !== 'play') return state;
  const s = structuredClone(state);
  const v = GAMES[s.kind];
  const by = v.waitingOn(s.g)[0];
  const r = v.timeout(s.g, rng);
  return after(s, { ...r, by: r.by ?? by });
}

export function privateFor(s, u) {
  if (!s.seats.includes(u)) return null;
  const v = GAMES[s.kind];
  return { view: v.view(s.g, u), waiting: s.phase === 'play' && v.waitingOn(s.g).includes(u) };
}

export function publicFor(s) {
  const v = GAMES[s.kind];
  return {
    kind: s.kind, opts: s.opts, seats: s.seats, phase: s.phase, points: s.points, result: s.result,
    lines: s.lines.slice(-30), step: s.step, waiting: s.phase === 'play' ? v.waitingOn(s.g) : [], view: v.view(s.g, null),
  };
}
