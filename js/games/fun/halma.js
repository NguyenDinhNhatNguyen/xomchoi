// Cờ nhảy, rules NH1-NH6 in docs/fun-rules.md. Holes use cube coordinates q + r + s = 0.
// A hole is on the star when at least two of |q|, |r|, |s| are at most 4 (121 holes).
import { fail } from './util.js';

export const id = 'halma', name = 'Cờ nhảy', MIN = 2, MAX = 6;
export const STALL_TURNS = 30, MAX_ROUNDS = 200; // NH4, NH5 (mình tự quyết)
export const PTS = [];
for (let q = -8; q <= 8; q++) for (let r = -8; r <= 8; r++) {
  const s = -q - r;
  if (Math.abs(s) <= 8 && [q, r, s].filter((x) => Math.abs(x) <= 4).length >= 2) PTS.push([q, r, s]);
}
const INDEX = new Map(PTS.map((p, i) => [p.join(','), i]));
const find = (q, r) => INDEX.get(`${q},${r},${-q - r}`);
// six points of the star in order around it, so camp k faces camp (k + 3) % 6
const CAMP_TEST = [([q]) => q > 4, ([, , s]) => s < -4, ([, r]) => r > 4, ([q]) => q < -4, ([, , s]) => s > 4, ([, r]) => r < -4];
export const CAMPS = CAMP_TEST.map((f) => PTS.flatMap((p, i) => (f(p) ? [i] : [])));
const TIPS = CAMPS.map((camp) => camp.reduce((a, b) => (dist(PTS[b], [0, 0, 0]) > dist(PTS[a], [0, 0, 0]) ? b : a)));
// NH7: the 6 holes nearest each tip
const SMALL = CAMPS.map((camp, k) => [...camp].sort((a, b) => dist(PTS[a], PTS[TIPS[k]]) - dist(PTS[b], PTS[TIPS[k]])).slice(0, 6));
export const MODES = [['standard', '10 quân'], ['small', 'Bàn nhỏ 6 quân, ván nhanh']];
const campsOf = (g) => (g.small ? SMALL : CAMPS);
const SEATING = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5] };
const DIRS = [[1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1]];
export function dist(a, b) { return Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2])); }

export function create(seats, opts) {
  const at = Array(PTS.length).fill(null), camp = {}, small = opts?.mode === 'small';
  seats.forEach((u, k) => { camp[u] = SEATING[seats.length][k]; for (const i of (small ? SMALL : CAMPS)[camp[u]]) at[i] = k; });
  return { small, seats: [...seats], camp, at, turn: 0, turns: Object.fromEntries(seats.map((u) => [u, 0])), out: [], winner: null, plies: 0, last: null };
}

const target = (g, u) => (g.camp[u] + 3) % 6;
const near = (i, k = 1) => DIRS.map(([dq, dr]) => find(PTS[i][0] + dq * k, PTS[i][1] + dr * k));
// NH2: one step to an empty hole, or a chain of jumps over any piece
export function reach(g, from) {
  const out = new Set();
  near(from).forEach((j) => { if (j != null && g.at[j] == null) out.add(j); });
  const seen = new Set([from]), stack = [from];
  while (stack.length) {
    const i = stack.pop(), over = near(i), land = near(i, 2);
    for (let d = 0; d < 6; d++) {
      const j = land[d];
      if (over[d] != null && g.at[over[d]] != null && j != null && g.at[j] == null && !seen.has(j)) { seen.add(j); out.add(j); stack.push(j); }
    }
  }
  out.delete(from);
  return [...out];
}

const alive = (g) => g.seats.filter((u) => !g.out.includes(u));
const cur = (g) => g.seats[g.turn];
export const waitingOn = (g) => (end(g) ? [] : [cur(g)]);
// distance still to travel: each piece to the far tip of its target camp
export const remaining = (g, u) => {
  const k = g.seats.indexOf(u), tip = PTS[TIPS[target(g, u)]];
  return g.at.reduce((n, x, i) => n + (x === k ? dist(PTS[i], tip) : 0), 0);
};
// NH3: the target camp is full and holds at least one of u's pieces
const arrived = (g, u) => { const k = g.seats.indexOf(u), camp = campsOf(g)[target(g, u)]; return camp.every((i) => g.at[i] != null) && camp.some((i) => g.at[i] === k); };

function nextTurn(g) {
  g.plies++;
  if (alive(g).length < 2) return;
  do g.turn = (g.turn + 1) % g.seats.length; while (g.out.includes(cur(g)));
}

export function apply(g, u, act) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  const k = g.seats.indexOf(u), from = Number(act?.from), to = Number(act?.to);
  if (act?.kind !== 'move' || g.at[from] !== k) fail('Chọn một quân của bạn');
  if (!reach(g, from).includes(to)) fail('Không đi tới đó được');
  g.at[to] = k; g.at[from] = null;
  g.last = { from, to };
  let text = 'đi một nước';
  if (arrived(g, u)) { g.winner = u; return { g, text: 'đưa đủ quân về đích' }; }
  g.turns[u]++;
  if (g.turns[u] >= STALL_TURNS && campsOf(g)[g.camp[u]].some((i) => g.at[i] === k)) { // NH4
    g.out.push(u);
    g.at = g.at.map((x) => (x === k ? null : x));
    text = 'vẫn còn quân trong cánh nhà sau 30 lượt nên bị loại';
  }
  nextTurn(g);
  return { g, text };
}

// NH6 and the bot: the move that brings a piece nearest its target tip
export function bestMove(g, u) {
  const k = g.seats.indexOf(u), tip = PTS[TIPS[target(g, u)]], home = campsOf(g)[g.camp[u]];
  // past half the NH4 limit, getting the last pieces out of the home camp comes first
  const leave = (g.turns?.[u] ?? 0) >= STALL_TURNS / 2 ? 20 : 0.5;
  const goal = campsOf(g)[target(g, u)], empty = goal.filter((i) => g.at[i] == null);
  // a piece outside heads for the nearest free goal hole; one inside only moves deeper, never back out
  const toHole = (i) => (empty.length ? Math.min(...empty.map((e) => dist(PTS[i], PTS[e]))) : dist(PTS[i], tip));
  let best = null;
  g.at.forEach((x, from) => {
    if (x !== k) return;
    for (const to of reach(g, from)) {
      const step = !goal.includes(from) ? toHole(from) - toHole(to) + (dist(PTS[from], tip) - dist(PTS[to], tip)) * 0.01
        : goal.includes(to) ? dist(PTS[from], tip) - dist(PTS[to], tip) - 0.3 : -5;
      const gain = step + (home.includes(from) && step > 0 ? leave * (home.includes(to) ? 0.5 : 1) : 0);
      if (!best || gain > best.gain) best = { from, to, gain };
    }
  });
  return best;
}

export function timeout(g) {
  const u = cur(g), m = bestMove(g, u);
  if (m) return apply(g, u, { kind: 'move', from: m.from, to: m.to });
  nextTurn(g);
  return { g, text: 'không đi được, bỏ lượt' };
}

export function end(g) {
  if (g.winner) return { winners: [g.winner], losers: g.seats.filter((u) => u !== g.winner), text: 'Về đích đầu tiên' };
  const live = alive(g);
  if (live.length === 1) return { winners: live, losers: g.out, text: 'Những người khác đã bị loại' };
  if (g.plies >= MAX_ROUNDS * g.seats.length) {
    const best = Math.min(...live.map((u) => remaining(g, u)));
    const w = live.filter((u) => remaining(g, u) === best);
    return { winners: w, losers: g.seats.filter((u) => !w.includes(u)), text: `Quá ${MAX_ROUNDS} vòng, người gần đích nhất thắng` };
  }
  return null;
}

export const view = (g) => ({ at: g.at, seats: g.seats, camp: g.camp, turn: cur(g), last: g.last, out: g.out, turns: g.turns, small: g.small });
