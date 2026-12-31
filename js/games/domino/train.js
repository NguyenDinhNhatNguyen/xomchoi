// Chuyến tàu, CT1-CT10 in docs/fun-rules.md. A train is a list of [inner, outer]; 'mex' is the train everyone shares.
import { shuffle, fail } from '../fun/util.js';
import { TILES } from '../fun/domino.js';

export const id = 'train', name = 'Chuyến tàu', MIN = 2, MAX = 4;
export const MODES = [['one', 'Một ván'], ['seven', 'Bảy ván, đầu máy từ 6-6 xuống 0-0']];
export const pips = (hand) => hand.reduce((n, [a, b]) => n + a + b, 0);
const line = (g, to) => (to === 'mex' ? g.mex : g.trains[to].t);
export const tail = (g, to) => line(g, to).at(-1)?.[1] ?? g.hub;
const cur = (g) => g.seats[g.turn];

function deal(g, rng) {
  g.hub = 6 - g.round;
  const bag = shuffle(TILES.filter(([a, b]) => a !== g.hub || b !== g.hub).map((t) => [...t]), rng), per = g.seats.length === 2 ? 7 : 5;
  g.hands = Object.fromEntries(g.seats.map((u, k) => [u, bag.slice(k * per, (k + 1) * per)]));
  g.trains = Object.fromEntries(g.seats.map((u) => [u, { t: [], open: false }]));
  Object.assign(g, { pile: bag.slice(per * g.seats.length), mex: [], pend: [], chain: false, passes: 0, turn: g.round % g.seats.length });
}
export function create(seats, opts, rng) {
  const g = { mode: opts?.mode === 'seven' ? 'seven' : 'one', seats: [...seats], round: 0, pen: Object.fromEntries(seats.map((u) => [u, 0])), last: null, done: false };
  deal(g, rng);
  return g;
}
export const waitingOn = (g) => (g.done ? [] : [cur(g)]);

// CT6: an uncovered double comes first, unless this player just laid it and still owes the extra tile
const targets = (g, u) => (!g.chain && g.pend.length ? [g.pend[0]] : [u, 'mex', ...g.seats.filter((v) => v !== u && g.trains[v].open)]);
export function playable(g, u) {
  const to = targets(g, u);
  return g.hands[u].flatMap((t, i) => to.filter((k) => t.includes(tail(g, k))).map((k) => [i, k]));
}
function pass(g) {
  g.trains[cur(g)].open = true; // CT4
  g.chain = false;
  g.passes++;
}
function endTurn(g, rng) {
  // CT7: nothing left can cover this double, so it stops blocking the table
  const alive = (k) => [...Object.values(g.hands).flat(), ...g.pile].some((t) => t.includes(tail(g, k)));
  g.pend = g.pend.filter(alive);
  g.chain = false;
  g.turn = (g.turn + 1) % g.seats.length;
  if (!g.pile.length && g.passes >= g.seats.length) { finish(g, rng, 'Không ai đi được nữa'); return true; }
  return false;
}
function finish(g, rng, how) {
  const got = Object.fromEntries(g.seats.map((u) => [u, pips(g.hands[u])]));
  for (const u of g.seats) g.pen[u] += got[u];
  g.last = { how, got, round: g.round + 1 };
  g.round++;
  if (g.mode === 'one' || g.round === 7) g.done = true; else deal(g, rng);
}

export function apply(g, u, act, rng) {
  if (u !== cur(g)) fail('Chưa tới lượt bạn');
  const can = playable(g, u);
  if (act?.kind === 'draw') {
    if (can.length) fail('Bạn đang có quân nối được');
    if (!g.pile.length) fail('Kho đã hết');
    g.hands[u].push(g.pile.pop());
    g.passes = 0;
    if (playable(g, u).length) return { g, text: 'bốc một quân' };
    pass(g); endTurn(g, rng);
    return { g, text: 'bốc một quân, không nối được nên mở đoàn tàu' };
  }
  if (act?.kind === 'pass') {
    if (can.length || g.pile.length) fail('Chưa được bỏ lượt');
    pass(g);
    return { g, text: endTurn(g, rng) ? 'bỏ lượt. Ván tắc' : 'bỏ lượt, mở đoàn tàu' };
  }
  const i = Number(act?.tile), to = act?.to;
  if (act?.kind !== 'play' || !can.some(([x, k]) => x === i && k === to)) fail('Quân này không nối vào đoàn tàu đó được');
  const [t] = g.hands[u].splice(i, 1), v = tail(g, to), dbl = t[0] === t[1];
  g.pend = g.pend.filter((k) => k !== to);
  line(g, to).push(t[0] === v ? t : [t[1], t[0]]);
  if (to === u) g.trains[u].open = false; // CT4
  g.passes = 0;
  const text = `nối ${t[0]}-${t[1]} vào ${to === 'mex' ? 'tàu chung' : to === u ? 'tàu của mình' : 'tàu người khác'}`;
  if (!g.hands[u].length) { finish(g, rng, 'Có người hết quân'); return { g, text: `${text}, hết quân, thắng ván` }; }
  if (dbl) { g.pend.push(to); g.chain = true; return { g, text: `${text}, quân đôi nên đánh thêm` }; } // CT5
  endTurn(g, rng);
  return { g, text };
}
export function timeout(g, rng) {
  const u = cur(g), [c] = playable(g, u);
  return apply(g, u, c ? { kind: 'play', tile: c[0], to: c[1] } : { kind: g.pile.length ? 'draw' : 'pass' }, rng);
}
export function end(g) {
  if (!g.done) return null;
  const low = Math.min(...Object.values(g.pen)), w = g.seats.filter((u) => g.pen[u] === low);
  return { winners: w, losers: g.seats.filter((u) => !w.includes(u)), text: g.mode === 'one' && !low ? 'Hết quân trước' : `Ít chấm phạt nhất: ${low}` };
}
export const view = (g, u) => ({
  hand: g.hands[u] ?? null, counts: Object.fromEntries(g.seats.map((v) => [v, g.hands[v].length])), pile: g.pile.length, hub: g.hub,
  trains: g.trains, mex: g.mex, pend: g.pend, chain: g.chain, turn: cur(g), pen: g.pen, round: Math.min(g.round + 1, 7), mode: g.mode, last: g.last,
  can: g.hands[u] && !g.done && cur(g) === u ? playable(g, u) : [],
});
