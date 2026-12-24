// Cờ cá ngựa, CN1-CN8 in docs/fun-rules.md. Cross board 15x15: a 52-cell loop, each colour starts 13 cells after the last.
// Each colour starts on the edge cell just past the mouth of its own home lane, goes the whole loop and turns in at that mouth.
// A horse's progress: -1 = in the stable, 0-51 = on the loop from its own start cell, 52-56 = its home lane (1-5), 57 = finished.
import { fail } from './util.js';

export const id = 'ludo', name = 'Cờ cá ngựa', MIN = 2, MAX = 4;
export const LOOP = 52, TRACK = 52, HOME = 57, COLORS = ['Đỏ', 'Xanh dương', 'Xanh lá', 'Vàng'];
export const MODES = [['16', '1 xúc xắc, ra 1 hoặc 6 được xuất ngựa'], ['6', '1 xúc xắc, chỉ ra 6 mới xuất ngựa'], ['2d', '2 xúc xắc, đi theo tổng, ra cặp 1-6 hoặc cặp trùng được xuất ngựa và đổ tiếp']];
// CN9-CN10: house rules the host can tick.
export const RULES = [['noPass', 'Ngựa phía trước chặn đường, không được vượt qua', true], ['exactLane', 'Lên chuồng: phải đổ đúng số của từng ô (1, 2, 3...)', false]];
export const corners = (n) => (n === 2 ? [0, 2] : [0, 1, 2, 3].slice(0, n)); // CN1: two players sit opposite

export function create(seats, opts = {}) {
  const c = corners(seats.length);
  return { rules: { noPass: !!opts.rules?.noPass, exactLane: !!opts.rules?.exactLane }, two: opts.mode === '2d', exit: opts.mode === '6' ? [6] : [1, 6], seats: [...seats], corner: Object.fromEntries(seats.map((u, k) => [u, c[k]])), horses: Object.fromEntries(seats.map((u) => [u, [-1, -1, -1, -1]])), turn: 0, die: null, sixes: 0 };
}
export const START = (k) => (k * 13 + 51) % LOOP; // red's start is the cell before red's loop index 0
export const abs = (g, u, p) => (p >= 0 && p < TRACK ? (START(g.corner[u]) + p) % LOOP : null);
const done = (g) => g.seats.some((u) => g.horses[u].every((p) => p === HOME));
export const waitingOn = (g) => (done(g) ? [] : [g.seats[g.turn]]);

// CN2-CN4: where horse h may go with the rolled die, or null.
// CN12: with two dice, a horse at the lane may use one die alone when the total does not fit (a total of 1 is impossible).
export function target(g, u, h, die) {
  const near = g.two && g.pair?.length === 2 && g.horses[u][h] >= TRACK - 2 && g.horses[u][h] < HOME;
  for (const d of near ? [die, Math.max(...g.pair), Math.min(...g.pair)] : [die]) {
    const to = step(g, u, h, d);
    if (to != null) return to;
  }
  return null;
}
function step(g, u, h, die) {
  const p = g.horses[u][h];
  let to;
  if (p === -1) { // CN2: the room's exit numbers bring a horse out; CN11: with two dice, either die or a double
    const pr = g.pair ?? [];
    if (!(g.two ? bonus(pr) : (g.exit ?? [6]).includes(die))) return null;
    to = 0;
  }
  else if (p === HOME) return null;
  else if (g.rules?.exactLane && p >= TRACK - 1) { if (die !== p - TRACK + 2) return null; to = p + 1; } // CN10: lane cell n needs a roll of n, the goal a 6
  else {
    to = p + die;
    if (to > HOME || (g.rules?.exactLane && to > TRACK - 1)) return null; // CN4: an exact roll is needed to finish; CN10: stop at the lane mouth
    if (g.rules?.noPass) for (let q = p + 1; q < to; q++) { // CN9: no horse may be jumped, on the loop or in the home lane
      const a = abs(g, u, q);
      if (a == null) { if (g.horses[u].includes(q)) return null; continue; }
      if (g.seats.some((v) => g.horses[v].some((x) => abs(g, v, x) === a))) return null;
    }
  }
  if (to !== HOME && g.horses[u].some((q, k) => k !== h && q === to)) return null; // own horses never share a cell
  return to;
}
// CN11: with two dice, a 1-6 pair or a double brings a horse out and rolls again.
const bonus = (pr) => pr.length === 2 && (pr[0] === pr[1] || (pr.includes(1) && pr.includes(6)));
export const movable = (g, u) => (g.die == null ? [] : [0, 1, 2, 3].filter((h) => target(g, u, h, g.die) != null));

function pass(g) { g.die = null; g.pair = null; g.sixes = 0; g.turn = (g.turn + 1) % g.seats.length; }

export function apply(g, u, act, rng) {
  if (done(g) || u !== g.seats[g.turn]) fail('Chưa tới lượt bạn');
  if (act?.kind === 'roll') {
    if (g.die != null) fail('Bạn đã đổ rồi, hãy chọn ngựa');
    g.pair = g.two ? [1 + Math.floor(rng() * 6), 1 + Math.floor(rng() * 6)] : [1 + Math.floor(rng() * 6)];
    g.die = g.pair.reduce((a, b) => a + b, 0);
    const d = g.pair.join(' và ');
    g.lastDie = g.pair; g.rolls = (g.rolls ?? 0) + 1; // shown on screen even when the turn passes at once
    if (!movable(g, u).length) { pass(g); return { g, text: `đổ ${d}, không đi được` }; }
    return { g, text: `đổ ${d}` };
  }
  const h = Number(act?.h);
  if (act?.kind !== 'move' || g.die == null || !movable(g, u).includes(h)) fail('Chọn một con ngựa đi được');
  const to = target(g, u, h, g.die);
  g.horses[u][h] = to;
  let kick = '';
  const a = abs(g, u, to);
  if (a != null) {
    for (const v of g.seats) {
      if (v === u) continue;
      g.horses[v] = g.horses[v].map((q) => (abs(g, v, q) === a ? ((kick = ', đá một ngựa về chuồng'), -1) : q)); // CN3
    }
  }
  const six = g.two ? bonus(g.pair) : g.die === 6; // CN5, CN11: a six, or with two dice a 1-6 pair or a double, rolls again
  if (six && g.sixes < 2) { g.die = null; g.pair = null; g.sixes++; } else pass(g); // CN5: a six rolls again, at most three times
  return { g, text: `${to === HOME ? 'đưa một ngựa về đích' : to === 0 ? 'xuất một ngựa' : `đi ngựa ${h + 1}`}${kick}` };
}

export function timeout(g, rng) {
  const u = g.seats[g.turn];
  if (g.die == null) return apply(g, u, { kind: 'roll' }, rng);
  const m = movable(g, u).sort((a, b) => g.horses[u][b] - g.horses[u][a]);
  return apply(g, u, { kind: 'move', h: m[0] }, rng);
}

export function end(g) {
  const w = g.seats.find((u) => g.horses[u].every((p) => p === HOME));
  return w ? { winners: [w], losers: g.seats.filter((u) => u !== w), text: 'Đưa đủ 4 ngựa về đích' } : null;
}

export const view = (g) => ({ horses: g.horses, corner: g.corner, turn: g.seats[g.turn], die: g.die, order: g.seats, exit: g.exit, rules: g.rules, two: g.two, pair: g.pair ?? null, lastDie: g.lastDie ?? null, rolls: g.rolls ?? 0 });
