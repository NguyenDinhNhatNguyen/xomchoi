// Domino, rules DM1-DM13 in docs/fun-rules.md. A tile is [a, b]; the line keeps tiles oriented left to right.
import { shuffle, fail } from './util.js';

export const id = 'domino', name = 'Domino', MIN = 2, MAX = 4, GOAL = 100; // DM5 (mình tự quyết)
export const TILES = [];
for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) TILES.push([a, b]);
const pips = (hand) => hand.reduce((n, [a, b]) => n + a + b, 0);
export const MODES = [['draw', 'Bốc thêm khi không nối được'], ['block', 'Chặn: không bốc, bỏ lượt'], ['fives', 'Tính điểm 5'],
  ['allfives', 'Tính điểm 5, dãy 4 đầu'], ['matador', 'Tổng 7'], ['bergen', 'Hai đầu giống nhau'], ['blind', 'Bịt mắt']]; // DM7-DM13
const BLOCKED = ['block', 'blind']; // no drawing pile
export const isMatador = ([a, b]) => a + b === 7 || a + b === 0;
export const goalOf = (g) => ({ bergen: 15, blind: g.seats.length === 2 ? 100 : 61 })[g.mode] ?? GOAL;
const same = (x, y) => (x[0] === y[0] && x[1] === y[1]) || (x[0] === y[1] && x[1] === y[0]);

function deal(g, rng) {
  const bag = shuffle(TILES.map((t) => [...t]), rng), per = g.seats.length === 2 ? 7 : 5;
  g.hands = Object.fromEntries(g.seats.map((u, k) => [u, bag.slice(k * per, (k + 1) * per)]));
  g.pile = BLOCKED.includes(g.mode) ? [] : bag.slice(g.seats.length * per); // DM7: leftover tiles are set aside
  Object.assign(g, { line: [], ends: null, passes: 0, must: null, start: 0, spin: null, U: [], D: [], flip: false });
  if (g.mode === 'blind') { g.turn = (g.roundNo - 1) % g.seats.length; return; } // DM13: the lead moves one seat every round
  if (['matador', 'allfives'].includes(g.mode) && !g.lastWin) { g.turn = 0; return; } // DM9, DM10: any tile may open
  if (g.lastWin && g.mode !== 'bergen') { g.turn = g.seats.indexOf(g.lastWin); return; }
  // DM2: highest double starts, or the heaviest tile when nobody holds a double. DM12: the lowest double instead
  let best = null;
  for (const u of g.seats) for (const t of g.hands[u]) {
    const rank = t[0] !== t[1] ? t[0] + t[1] : g.mode === 'bergen' ? 200 - t[0] : 100 + t[0] + t[1];
    if (!best || rank > best.rank) best = { u, t, rank };
  }
  g.turn = g.seats.indexOf(best.u);
  g.must = best.t;
}

export function create(seats, opts, rng) {
  const g = { mode: opts?.mode ?? 'draw', seats: [...seats], scores: Object.fromEntries(seats.map((u) => [u, 0])), lastWin: null, roundNo: 1, last: null };
  deal(g, rng);
  return g;
}

const cur = (g) => g.seats[g.turn];
export const waitingOn = (g) => (end(g) ? [] : [cur(g)]);
// The open ends as [side, number]. DM10: the two ends of the first double open once both its sides are covered.
export function slots(g) {
  const o = [['L', g.ends[0]], ['R', g.ends[1]]];
  if (g.spin > 0 && g.spin < g.line.length - 1) for (const s of ['U', 'D']) o.push([s, g[s].length ? g[s].at(-1)[1] : g.line[g.spin][0]]);
  return o;
}
// DM8, DM10: a double at an end counts both halves
export function endSum(g) {
  const half = (t, x) => (t[0] === t[1] ? 2 * x : x), L = g.line[0], R = g.line.at(-1);
  if (g.line.length === 1) return L[0] + L[1];
  return half(L, L[0]) + half(R, R[1]) + ['U', 'D'].reduce((n, s) => n + (g[s]?.length ? half(g[s].at(-1), g[s].at(-1)[1]) : 0), 0);
}
// every legal [hand index, end] for u; in matador mode also the number left facing out
export function playable(g, u) {
  const out = [];
  g.hands[u].forEach((t, i) => {
    if (g.must && !same(t, g.must)) return;
    if (!g.ends) { out.push([i, 'R']); return; }
    if (g.mode === 'matador') { // DM11
      for (const [s, v] of slots(g)) {
        const outs = new Set();
        if (isMatador(t)) t.forEach((x) => outs.add(x));
        else t.forEach((x, k) => { if (v && x + v === 7) outs.add(t[1 - k]); });
        for (const x of outs) out.push([i, s, x]);
      }
      return;
    }
    if (g.mode === 'allfives') { for (const [s, v] of slots(g)) if (t.includes(v)) out.push([i, s]); return; }
    if (t.includes(g.ends[0])) out.push([i, 'L']);
    if (t.includes(g.ends[1]) && !(g.ends[0] === g.ends[1] && t.includes(g.ends[0]))) out.push([i, 'R']);
  });
  return out;
}

function finishRound(g, winner, rng, how) {
  let gain = winner ? g.seats.filter((u) => u !== winner).reduce((n, u) => n + pips(g.hands[u]), 0) : 0;
  if (winner && g.mode === 'bergen') gain = 2; // DM12
  if (g.mode === 'allfives') gain = Math.round(gain / 5) * 5; // DM10
  if (winner) g.scores[winner] += gain;
  g.last = winner ? `${how}, được ${gain} điểm` : 'Ván tắc, nhiều người cùng ít chấm nhất nên không ai được điểm';
  g.lastWin = winner ?? g.lastWin;
  g.roundNo++;
  if (!Object.values(g.scores).some((s) => s >= goalOf(g))) deal(g, rng);
}
// DM4: nobody can go on, the lightest hand wins the round
function blocked(g, rng) {
  const low = Math.min(...g.seats.map((v) => pips(g.hands[v])));
  const who = g.seats.filter((v) => pips(g.hands[v]) === low);
  finishRound(g, who.length === 1 ? who[0] : null, rng, `Ván tắc, ${who.length === 1 ? 'người ít chấm nhất thắng ván' : ''}`);
}
// DM13: turn over the rightmost tile; it is played, or goes back face down on the left
function flip(g, u, rng) {
  const hand = g.hands[u], i = hand.length - 1, [a, b] = hand[i], can = playable(g, u).filter(([x]) => x === i);
  if (can.length > 1) { g.flip = true; return { g, text: `lật ${a}-${b}, đang chọn đầu` }; }
  if (can.length) return place(g, u, can[0], rng, 'lật và đánh');
  hand.unshift(hand.pop());
  g.turn = (g.turn + 1) % g.seats.length;
  return { g, text: `lật ${a}-${b}, không nối được nên úp lại` };
}

export function apply(g, u, act, rng) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  if (g.mode === 'blind' && !g.flip) { if (act?.kind !== 'flip') fail('Lật quân ngoài cùng bên phải'); return flip(g, u, rng); }
  const can = playable(g, u).filter(([i]) => !g.flip || i === g.hands[u].length - 1);
  const next = () => { g.turn = (g.turn + 1) % g.seats.length; };
  if (act?.kind === 'draw') {
    if (can.length && !(g.mode === 'matador' && g.ends && can.every(([i]) => isMatador(g.hands[u][i])))) fail('Bạn đang có quân nối được'); // DM11: a matador may be kept
    if (!g.pile.length) fail('Kho đã hết');
    g.hands[u].push(g.pile.pop());
    return { g, text: 'bốc một quân' };
  }
  if (act?.kind === 'pass') {
    if (can.length || g.pile.length) fail('Chưa được bỏ lượt');
    g.passes++;
    if (g.passes >= g.seats.length) { blocked(g, rng); return { g, text: 'bỏ lượt. Ván tắc' }; }
    next();
    return { g, text: 'bỏ lượt' };
  }
  const i = Number(act?.tile), side = ['L', 'U', 'D'].includes(act?.end) ? act.end : 'R';
  const m = act?.kind === 'play' && can.find(([x, e, o]) => x === i && e === side && (o === undefined || o === act.out));
  if (!m) fail('Quân này không nối vào đầu đó được');
  return place(g, u, m, rng, 'đánh');
}

function place(g, u, [i, side, face], rng, verb) {
  const [t] = g.hands[u].splice(i, 1), sums = ['fives', 'allfives'].includes(g.mode);
  if (!g.ends) { g.line = [t]; g.ends = [t[0], t[1]]; }
  else {
    const v = slots(g).find(([s]) => s === side)[1], out = face ?? (t[0] === v ? t[1] : t[0]), inn = t[0] + t[1] - out;
    if (side === 'L') { g.line.unshift([out, inn]); g.ends[0] = out; g.start++; if (g.spin != null) g.spin++; }
    else if (side === 'R') { g.line.push([inn, out]); g.ends[1] = out; }
    else g[side].push([inn, out]);
  }
  if (g.mode === 'allfives' && g.spin == null && t[0] === t[1]) g.spin = side === 'L' && g.line.length > 1 ? 0 : g.line.length - 1;
  Object.assign(g, { must: null, passes: 0, flip: false });
  let text = `${verb} ${t[0]}-${t[1]}`;
  if (sums) { // DM8, DM10
    const sum = endSum(g);
    if (sum && sum % 5 === 0) { g.scores[u] += sum; text += `, ${g.mode === 'fives' ? 'hai' : 'các'} đầu cộng ${sum}, được ${sum} điểm`; }
  }
  if (g.mode === 'bergen' && g.ends[0] === g.ends[1]) { // DM12
    const n = g.line.length > 1 && [g.line[0], g.line.at(-1)].some(([a, b]) => a === b) ? 3 : 2;
    g.scores[u] += n; text += `, hai đầu cùng ${g.ends[0]}, được ${n} điểm`;
  }
  if (!g.hands[u].length) { finishRound(g, u, rng, 'Hết quân trên tay'); return { g, text: `${text}, hết quân, thắng ván` }; }
  if (g.mode === 'blind' && g.seats.every((v) => !playable(g, v).length)) { blocked(g, rng); return { g, text: `${text}. Ván tắc` }; }
  g.turn = (g.turn + 1) % g.seats.length;
  return { g, text };
}

export function timeout(g, rng) {
  const u = cur(g);
  if (g.mode === 'blind' && !g.flip) return apply(g, u, { kind: 'flip' }, rng);
  const can = playable(g, u).filter(([i]) => !g.flip || i === g.hands[u].length - 1);
  if (can.length) return apply(g, u, { kind: 'play', tile: can[0][0], end: can[0][1], out: can[0][2] }, rng);
  return apply(g, u, { kind: g.pile.length ? 'draw' : 'pass' }, rng);
}

export function end(g) {
  const top = Math.max(...Object.values(g.scores));
  if (top < goalOf(g)) return null;
  const w = g.seats.filter((u) => g.scores[u] === top);
  return { winners: w, losers: g.seats.filter((u) => !w.includes(u)), text: `Đạt ${goalOf(g)} điểm trước` };
}

export const view = (g, u) => ({
  mode: g.mode, goal: goalOf(g), start: g.start ?? 0, spin: g.spin ?? null, U: g.U ?? [], D: g.D ?? [], slots: g.ends ? slots(g) : [],
  flip: g.flip ? g.hands[cur(g)].at(-1) : null, sum: g.ends && ['fives', 'allfives'].includes(g.mode) ? endSum(g) : null,
  hand: g.mode === 'blind' ? null : g.hands[u] ?? null, // DM13: not even the owner sees the tiles
  counts: Object.fromEntries(g.seats.map((v) => [v, g.hands[v].length])), pile: g.pile.length,
  line: g.line, ends: g.ends, scores: g.scores, must: g.must, turn: cur(g), last: g.last, roundNo: g.roundNo,
  can: !g.hands[u] ? [] : g.mode !== 'blind' ? playable(g, u) : g.flip && cur(g) === u ? playable(g, u).filter(([i]) => i === g.hands[u].length - 1) : [],
});
