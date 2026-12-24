// Domino, rules DM1-DM6 in docs/fun-rules.md. A tile is [a, b]; the line keeps tiles oriented left to right.
import { shuffle, fail } from './util.js';

export const id = 'domino', name = 'Domino', MIN = 2, MAX = 4, GOAL = 100; // DM5 (mình tự quyết)
export const TILES = [];
for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) TILES.push([a, b]);
const pips = (hand) => hand.reduce((n, [a, b]) => n + a + b, 0);
export const MODES = [['draw', 'Bốc thêm khi không nối được'], ['block', 'Chặn: không bốc, bỏ lượt'], ['fives', 'Tính điểm 5']]; // DM7, DM8
const same = (x, y) => (x[0] === y[0] && x[1] === y[1]) || (x[0] === y[1] && x[1] === y[0]);

function deal(g, rng) {
  const bag = shuffle(TILES.map((t) => [...t]), rng), per = g.seats.length === 2 ? 7 : 5;
  g.hands = Object.fromEntries(g.seats.map((u, k) => [u, bag.slice(k * per, (k + 1) * per)]));
  g.pile = g.mode === 'block' ? [] : bag.slice(g.seats.length * per); // DM7: leftover tiles are set aside
  Object.assign(g, { line: [], ends: null, passes: 0, must: null });
  if (g.lastWin) { g.turn = g.seats.indexOf(g.lastWin); return; }
  // DM2: highest double starts, or the heaviest tile when nobody holds a double
  let best = null;
  for (const u of g.seats) for (const t of g.hands[u]) {
    const rank = (t[0] === t[1] ? 100 : 0) + t[0] + t[1];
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
// every legal [hand index, end] for u
export function playable(g, u) {
  const out = [];
  g.hands[u].forEach((t, i) => {
    if (g.must && !same(t, g.must)) return;
    if (!g.ends) { out.push([i, 'R']); return; }
    if (t.includes(g.ends[0])) out.push([i, 'L']);
    if (t.includes(g.ends[1]) && !(g.ends[0] === g.ends[1] && t.includes(g.ends[0]))) out.push([i, 'R']);
  });
  return out;
}

function finishRound(g, winner, rng, how) {
  const gain = winner ? g.seats.filter((u) => u !== winner).reduce((n, u) => n + pips(g.hands[u]), 0) : 0;
  if (winner) g.scores[winner] += gain;
  g.last = winner ? `${how}, được ${gain} điểm` : 'Ván tắc, nhiều người cùng ít chấm nhất nên không ai được điểm';
  g.lastWin = winner ?? g.lastWin;
  g.roundNo++;
  if (!Object.values(g.scores).some((s) => s >= GOAL)) deal(g, rng);
}

export function apply(g, u, act, rng) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  const can = playable(g, u);
  const next = () => { g.turn = (g.turn + 1) % g.seats.length; };
  if (act?.kind === 'draw') {
    if (can.length) fail('Bạn đang có quân nối được');
    if (!g.pile.length) fail('Kho đã hết');
    g.hands[u].push(g.pile.pop());
    return { g, text: 'bốc một quân' };
  }
  if (act?.kind === 'pass') {
    if (can.length || g.pile.length) fail('Chưa được bỏ lượt');
    g.passes++;
    if (g.passes >= g.seats.length) { // DM4: blocked
      const low = Math.min(...g.seats.map((v) => pips(g.hands[v])));
      const who = g.seats.filter((v) => pips(g.hands[v]) === low);
      finishRound(g, who.length === 1 ? who[0] : null, rng, `Ván tắc, ${who.length === 1 ? 'người ít chấm nhất thắng ván' : ''}`);
      return { g, text: 'bỏ lượt. Ván tắc' };
    }
    next();
    return { g, text: 'bỏ lượt' };
  }
  const i = Number(act?.tile), side = act?.end === 'L' ? 'L' : 'R';
  if (act?.kind !== 'play' || !can.some(([x, e]) => x === i && e === side)) fail('Quân này không nối vào đầu đó được');
  const [t] = g.hands[u].splice(i, 1);
  if (!g.ends) { g.line = [t]; g.ends = [t[0], t[1]]; }
  else if (side === 'L') { const o = t[1] === g.ends[0] ? t : [t[1], t[0]]; g.line.unshift(o); g.ends[0] = o[0]; }
  else { const o = t[0] === g.ends[1] ? t : [t[1], t[0]]; g.line.push(o); g.ends[1] = o[1]; }
  g.must = null;
  g.passes = 0;
  let text = `đánh ${t[0]}-${t[1]}`;
  if (g.mode === 'fives') { // DM8
    const L = g.line[0], R = g.line.at(-1);
    const sum = g.line.length === 1 ? L[0] + L[1] : (L[0] === L[1] ? 2 * L[0] : L[0]) + (R[0] === R[1] ? 2 * R[1] : R[1]);
    if (sum && sum % 5 === 0) { g.scores[u] += sum; text += `, hai đầu cộng ${sum}, được ${sum} điểm`; }
  }
  if (!g.hands[u].length) { finishRound(g, u, rng, 'Hết quân trên tay'); return { g, text: `${text}, hết quân, thắng ván` }; }
  next();
  return { g, text };
}

export function timeout(g, rng) {
  const u = cur(g), can = playable(g, u);
  if (can.length) return apply(g, u, { kind: 'play', tile: can[0][0], end: can[0][1] }, rng);
  return apply(g, u, { kind: g.pile.length ? 'draw' : 'pass' }, rng);
}

export function end(g) {
  const top = Math.max(...Object.values(g.scores));
  if (top < GOAL) return null;
  const w = g.seats.filter((u) => g.scores[u] === top);
  return { winners: w, losers: g.seats.filter((u) => !w.includes(u)), text: `Đạt ${GOAL} điểm trước` };
}

export const view = (g, u) => ({
  hand: g.hands[u] ?? null, counts: Object.fromEntries(g.seats.map((v) => [v, g.hands[v].length])), pile: g.pile.length,
  line: g.line, ends: g.ends, scores: g.scores, must: g.must, turn: cur(g), last: g.last, roundNo: g.roundNo,
  can: g.hands[u] ? playable(g, u) : [],
});
