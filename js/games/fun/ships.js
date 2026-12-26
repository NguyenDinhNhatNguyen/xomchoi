// Bắn tàu, BT1-BT5 in docs/fun-rules.md. A board is 10x10, cell i = row * 10 + col.
import { fail, pick } from './util.js';

export const id = 'ships', name = 'Bắn tàu', MIN = 2, MAX = 2;
export const N = 10, FLEET = [5, 4, 3, 3, 2];
export const MODES = [['single', 'Mỗi lượt 1 phát, trúng bắn tiếp'], ['salvo', 'Bắn loạt: số phát bằng số tàu còn nổi']]; // BT6

// BT1: random fleet, straight ships, no overlap.
export function place(rng) {
  const used = new Set(), ships = [];
  for (const len of FLEET) {
    for (;;) {
      const across = rng() < 0.5, r = Math.floor(rng() * (across ? N : N - len + 1)), c = Math.floor(rng() * (across ? N - len + 1 : N));
      const cells = Array.from({ length: len }, (_, k) => (across ? r * N + c + k : (r + k) * N + c));
      if (cells.some((x) => used.has(x))) continue;
      cells.forEach((x) => used.add(x));
      ships.push(cells);
      break;
    }
  }
  return ships;
}

// BT2: the cells a ship would cover from its top-left cell, or null when it leaves the board or touches another ship.
export function berth(fleet, ship, i, across) {
  const len = fleet[ship]?.length;
  if (!len || !Number.isInteger(i) || i < 0 || i >= N * N) return null;
  if ((across ? i % N : Math.floor(i / N)) + len > N) return null;
  const cells = Array.from({ length: len }, (_, k) => i + k * (across ? 1 : N));
  return fleet.some((s, k) => k !== ship && s.some((x) => cells.includes(x))) ? null : cells;
}

// BT2: the free berth whose first cell is closest to column c, row r (fractions allowed), or -1 when none is within reach.
export function nearest(fleet, ship, c, r, across, reach) {
  let best = -1, min = reach + 1e-9;
  for (let i = 0; i < N * N; i++) { const d = Math.hypot((i % N) - c, Math.floor(i / N) - r); if (d < min && berth(fleet, ship, i, across)) { min = d; best = i; } }
  return best;
}

export function create(seats, opts, rng) {
  return { salvo: opts?.mode === 'salvo', left: null, seats: [...seats], phase: 'place', fleets: Object.fromEntries(seats.map((u) => [u, place(rng)])), shots: Object.fromEntries(seats.map((u) => [u, []])), ready: [], turn: 0 };
}
const foe = (g, u) => g.seats.find((x) => x !== u);
const sunk = (g, u) => g.fleets[u].filter((s) => s.every((x) => g.shots[u].includes(x))); // ships of u that are sunk
const lost = (g, u) => sunk(g, u).length === FLEET.length;
const done = (g) => g.seats.some((u) => lost(g, u));
export function waitingOn(g) {
  if (done(g)) return [];
  return g.phase === 'place' ? g.seats.filter((u) => !g.ready.includes(u)) : [g.seats[g.turn]];
}

export function apply(g, u, act, rng) {
  if (g.phase === 'place') { // BT2
    if (g.ready.includes(u)) fail('Bạn đã sẵn sàng');
    if (act?.kind === 'shuffle') { g.fleets[u] = place(rng); return { g, text: null }; }
    if (act?.kind === 'move') {
      const cells = berth(g.fleets[u], act.ship, act.i, !!act.across);
      if (!cells) fail('Chỗ này không đặt tàu được');
      g.fleets[u][act.ship] = cells;
      return { g, text: null };
    }
    if (act?.kind !== 'ready') fail('Xếp tàu rồi bấm sẵn sàng');
    g.ready.push(u);
    if (g.ready.length === g.seats.length) g.phase = 'fire';
    return { g, text: 'đã sẵn sàng' };
  }
  if (done(g) || u !== g.seats[g.turn]) fail('Chưa tới lượt bạn');
  const i = Number(act?.i), them = foe(g, u);
  if (act?.kind !== 'fire' || !Number.isInteger(i) || i < 0 || i >= N * N || g.shots[them].includes(i)) fail('Chọn một ô chưa bắn');
  const before = sunk(g, them).length;
  g.shots[them].push(i);
  const ship = g.fleets[them].find((s) => s.includes(i));
  const at = `${'ABCDEFGHIJ'[i % N]}${Math.floor(i / N) + 1}`;
  const res = ship ? `trúng${sunk(g, them).length > before ? `, chìm tàu ${ship.length} ô` : ''}` : 'trượt';
  if (g.salvo) { // BT6: as many shots as own ships afloat, hits give no extra
    if (g.left == null) g.left = FLEET.length - sunk(g, u).length;
    if (--g.left <= 0) { g.left = null; g.turn = 1 - g.turn; }
    return { g, text: `bắn ${at}: ${res}${g.left ? `, còn ${g.left} phát` : ''}` };
  }
  if (!ship) { g.turn = 1 - g.turn; return { g, text: `bắn ${at}: trượt` }; }
  return { g, text: `bắn ${at}: ${res}` }; // BT3: a hit shoots again
}

export function timeout(g, rng) {
  if (g.phase === 'place') { g.ready = [...g.seats]; g.phase = 'fire'; return { g, text: 'Hết giờ xếp tàu, vào trận' }; }
  const u = g.seats[g.turn], them = foe(g, u);
  const free = [...Array(N * N).keys()].filter((x) => !g.shots[them].includes(x));
  return apply(g, u, { kind: 'fire', i: pick(free, rng) }, rng); // BT5
}

export function end(g) {
  const loser = g.seats.find((u) => lost(g, u));
  return loser ? { winners: [foe(g, loser)], losers: [loser], text: 'Đánh chìm hết tàu' } : null;
}

// What one board looks like from outside: shots with hit or miss, and sunk ships.
const board = (g, u) => ({ shots: g.shots[u].map((i) => [i, g.fleets[u].some((s) => s.includes(i))]), sunk: sunk(g, u) });
export function view(g, u) {
  const v = { salvo: !!g.salvo, shotsLeft: g.salvo ? g.left ?? FLEET.length - sunk(g, g.seats[g.turn]).length : null, phase: g.phase, turn: g.seats[g.turn], ready: g.ready, boards: Object.fromEntries(g.seats.map((x) => [x, board(g, x)])) };
  if (u) v.fleet = g.fleets[u];
  if (done(g)) v.reveal = g.fleets;
  return v;
}
