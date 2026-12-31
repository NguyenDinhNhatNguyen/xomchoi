// Shared rules for every board game, C1-C5 in docs/board-rules.md: turns, clock, resign, draw offers.
// Each variant module exports create, toMove, moves, apply, end, view (see caro.js).
import { now as roomNow } from '../../clock.js';
import * as caro from './caro.js';
import * as xiangqi from './xiangqi.js';
import * as chess from './chess.js';
import * as shogi from './shogi.js';
import * as banqi from './banqi.js';
import * as jungle from './jungle.js';
import * as go from './go.js';
import * as army from './army.js';
import * as draughts from './draughts.js';
import * as ganh from './ganh.js';
import * as morris from './morris.js';
import * as hex from './hex.js';
import * as walls from './walls.js';
import * as triarmy from './triarmy.js';
import * as breakthrough from './breakthrough.js';
import * as lines from './lines.js';
import * as beasts from './beasts.js';
import * as drop from './drop.js';
import * as janggi from './janggi.js';
import * as shobu from './shobu.js';
import * as hideout from './hideout.js';
import * as maths from './maths.js';
import * as sun from './sun.js';
import * as dongson from './dongson.js';
import * as superxo from './paper/superxo.js';
import * as order from './paper/order.js';
import * as callrow from './paper/callrow.js';
import * as dandelion from './paper/dandelion.js';
import * as knights from './paper/knights.js';
import * as chain from './paper/chain.js';
import * as grapes from './paper/grapes.js';
import * as sticks from './paper/sticks.js';
import * as blackhole from './paper/blackhole.js';
import * as triangle from './paper/triangle.js';
import * as bridges from './paper/bridges.js';
import * as lasso from './paper/lasso.js';

export const VARIANTS = { caro, xiangqi, chess, shogi, banqi, jungle, go, army, draughts, ganh, morris, hex, walls, triarmy, breakthrough, lines, beasts, drop, janggi, shobu, hideout, maths, sun, dongson, superxo, order, callrow, dandelion, knights, chain, grapes, sticks, blackhole, triangle, bridges, lasso };

// Whole games offered as a way to play another one: in the lobby they are modes, once started they run under their own name.
export const EXTRA = {
  caro: [['superxo', 'Siêu caro: 9 bàn nhỏ trong một bàn lớn'], ['order', 'Trật tự và hỗn loạn: hai bên hai mục tiêu'], ['callrow', 'Gọi hàng: bạn chọn hàng, đối thủ chọn ô']],
  chess: [['knights', 'Truy đuổi quân mã: mỗi bên một quân mã']],
};
export const realKind = (kind, mode) => (EXTRA[kind]?.some(([k]) => k === mode) ? mode : kind);

export function createGame({ seats, kind: asked, opts = {}, clock = 0, now = roomNow(), rng = Math.random }) {
  const kind = realKind(asked, opts.mode), v = VARIANTS[kind];
  if (kind !== asked) opts = { ...opts, mode: opts.size ?? 'standard' }; // the borrowed game has sizes of its own
  if (!v) throw new Error('Không có loại cờ này');
  if (seats?.length !== 2 || seats[0] === seats[1]) throw new Error('Cần chọn đúng 2 người chơi khác nhau');
  return {
    kind, opts, seats: [...seats], g: v.create(opts, rng), phase: 'play',
    clock: clock ? [clock * 60000, clock * 60000] : null, since: now,
    offer: null, result: null, lines: [], step: 0,
  };
}

const sideOf = (s, u) => s.seats.indexOf(u);
// The clock runs only while exactly one side is to move (C2).
const running = (s) => { const t = VARIANTS[s.kind].toMove(s.g); return t.length === 1 ? t[0] : null; };

function finish(s, winnerSide, reason) {
  s.phase = 'over';
  s.result = { winner: winnerSide == null ? null : s.seats[winnerSide], reason };
  return s;
}

function spend(s, now) {
  const side = running(s);
  if (s.clock && side != null) s.clock[side] -= now - s.since;
  s.since = now;
}

export function submit(state, u, act, now = roomNow(), rng = Math.random) {
  const s = structuredClone(state);
  const side = sideOf(s, u);
  if (side < 0 || s.phase !== 'play') throw new Error('Bạn không chơi ván này');
  const v = VARIANTS[s.kind];
  const mine = v.toMove(s.g).includes(side);
  switch (act.kind) {
    case 'resign':
      return finish(s, 1 - side, 'resign');
    case 'offer':
      if (!mine || s.offer != null) throw new Error('Chỉ xin hòa được khi tới lượt mình');
      s.offer = side; s.step++;
      return s;
    case 'accept':
      if (s.offer !== 1 - side) throw new Error('Không có lời xin hòa nào');
      return finish(s, null, 'agreed');
    case 'decline':
      if (s.offer !== 1 - side) throw new Error('Không có lời xin hòa nào');
      s.offer = null; s.step++;
      return s;
    case 'move': {
      if (!mine) throw new Error('Chưa tới lượt bạn');
      spend(s, now);
      const r = v.apply(s.g, side, act.key, rng);
      s.g = r.g; s.offer = null; s.step++;
      s.lines.push({ t: 'move', side, text: r.hush ?? r.text, cap: !!r.cap, check: !!r.check });
      const e = v.end(s.g);
      if (e) finish(s, e.winner, e.reason);
      return s;
    }
  }
  throw new Error('Không hiểu thao tác này');
}

// C2: the side to move loses when its time runs out.
export function tick(state, now = roomNow()) {
  const side = running(state);
  if (state.phase !== 'play' || !state.clock || side == null) return state;
  if (state.clock[side] - (now - state.since) > 0) return state;
  const s = structuredClone(state);
  s.clock[side] = 0;
  s.since = now;
  return finish(s, 1 - side, 'time');
}

export function privateFor(s, u) {
  const side = sideOf(s, u);
  if (side < 0) return null;
  const v = VARIANTS[s.kind];
  return { side, board: v.view(s.g, side), moves: s.phase === 'play' ? (v.sent ?? v.moves)(s.g, side) : [] };
}

export function publicFor(s) {
  const v = VARIANTS[s.kind];
  return {
    kind: s.kind, opts: s.opts, seats: s.seats, phase: s.phase, toMove: s.phase === 'play' ? v.toMove(s.g) : [],
    clock: s.clock, since: s.since, offer: s.offer, result: s.result, lines: s.lines.slice(-30), step: s.step,
    board: v.view(s.g, null), // C4: spectators see only what both sides see
  };
}
