// Đổ nữa không, XX9-XX13 in docs/dice-rules.md.
import { fail } from '../fun/util.js';
import { roll, sum, each, byScore, okIdx } from './lib.js';

export const id = 'farkle', name = 'Đổ nữa không', MIN = 2, MAX = 8, OPEN = 500;
export const MODES = [['10000', 'Tới 10.000 điểm'], ['5000', 'Ván ngắn, tới 5.000 điểm']];

// XX10: points for exactly these dice, 0 when one of them adds nothing
export function setScore(d) {
  if (!d.length) return 0;
  const c = [1, 2, 3, 4, 5, 6].map((n) => d.filter((x) => x === n).length), has = c.filter(Boolean).sort().join('');
  const special = d.length < 6 ? 0 : has === '33' ? 2500 : ['111111', '222', '24'].includes(has) ? 1500 : 0;
  let s = 0;
  for (let i = 0; i < 6; i++) {
    const n = i + 1, k = c[i];
    if (!k) continue;
    if (k >= 3) s += k === 3 ? (n === 1 ? 300 : n * 100) : [1000, 2000, 3000][k - 4];
    else if (n === 1 || n === 5) s += k * (n === 1 ? 100 : 50);
    else return special;
  }
  return Math.max(s, special);
}
// every choice of dice that scores -> [{ idx, pts }], best points first, then fewest dice
export function picks(d) {
  const out = [];
  for (let m = 1; m < 1 << d.length; m++) { const idx = d.map((_, i) => i).filter((i) => m & (1 << i)), pts = setScore(idx.map((i) => d[i])); if (pts) out.push({ idx, pts }); }
  return out.sort((a, b) => b.pts - a.pts || a.idx.length - b.idx.length);
}

export function create(seats, opts) {
  return { seats: [...seats], goal: opts?.mode === '5000' ? 5000 : 10000, turn: 0, phase: 'start', dice: [], left: 6, acc: 0, kept: [], scores: each(seats, () => 0), closer: null, over: false, last: null, n: 0 };
}
export const waitingOn = (g) => (g.over ? [] : [g.seats[g.turn]]);
function next(g) {
  Object.assign(g, { turn: (g.turn + 1) % g.seats.length, phase: 'start', dice: [], left: 6, acc: 0, kept: [] });
  if (g.seats[g.turn] === g.closer) g.over = true; // XX13
}
function throwDice(g, u, rng) {
  g.dice = roll(g.left, rng); g.n++;
  if (picks(g.dice).length) { g.phase = 'pick'; return null; }
  g.last = { u, bust: true, dice: g.dice, pts: g.acc };
  const lost = g.acc;
  next(g);
  return `đổ hụt, mất ${lost} điểm`; // XX11
}
export function apply(g, u, act, rng) {
  if (u !== waitingOn(g)[0]) fail('Chưa tới lượt bạn');
  if (g.phase === 'start') {
    if (act?.kind !== 'roll') fail('Bấm Đổ để bắt đầu');
    return { g, text: throwDice(g, u, rng) };
  }
  if (act?.kind !== 'keep' || !okIdx(act.idx, g.dice.length) || !['roll', 'bank'].includes(act.then)) fail('Chọn viên có điểm');
  const set = act.idx.map((i) => g.dice[i]), pts = setScore(set);
  if (!pts) fail('Có viên không ghi điểm');
  if (act.then === 'bank' && !g.scores[u] && g.acc + pts < OPEN) fail(`Lần đầu cần ít nhất ${OPEN} điểm`); // XX12
  g.acc += pts; g.left -= set.length; g.kept.push(set);
  if (act.then === 'roll') {
    if (!g.left) { g.left = 6; g.kept = []; }
    const kept = g.acc;
    return { g, text: throwDice(g, u, rng) ?? `giữ ${kept} điểm, đổ tiếp` };
  }
  const got = g.acc;
  g.scores[u] += got;
  g.last = { u, bust: false, dice: [], pts: got };
  if (!g.closer && g.scores[u] >= g.goal) g.closer = u;
  const closing = g.closer === u;
  next(g);
  return { g, text: `dừng, ghi ${got} điểm${closing ? '. Mỗi người còn một lượt cuối' : ''}` };
}
export function timeout(g, rng) {
  const u = g.seats[g.turn];
  if (g.phase === 'start') { const t = throwDice(g, u, rng); if (t) return { g, text: t, by: u }; }
  const best = picks(g.dice)[0];
  if (g.scores[u] || g.acc + best.pts >= OPEN) return apply(g, u, { kind: 'keep', idx: best.idx, then: 'bank' }, rng);
  next(g);
  return { g, text: 'hết giờ, mất lượt', by: u };
}
export const end = (g) => (g.over ? byScore(g, g.scores) : null);
export const view = (g) => ({ turn: g.seats[g.turn], phase: g.phase, dice: g.dice, left: g.left, acc: g.acc, kept: g.kept, goal: g.goal, closer: g.closer, last: g.last, n: g.n, scores: g.scores });
