// Xây tường, XT1-XT9 in docs/fun-rules.md. Each device plays its own wall (wall-core.js) and reports it; the host only keeps score.
import { fail, topOf } from './util.js';
import { EMPTY, W, H, newWall, autoplay, report } from './wall-core.js';

export const id = 'wall', name = 'Xây tường', MIN = 1, MAX = 6;
export const MODES = [['score', 'Đua điểm theo giờ'], ['last', 'Trụ lại cuối cùng']];
export const SECONDS = [180, 120, 300, 600];
export const roundClock = true, clockKey = () => 'all'; // one clock for the whole game
export const shared = true; // nothing is secret, so the big view is sent once, not again to each player
export const pace = { easy: 2600, medium: 1700, hard: 1000 }; // XT9: ms per bot piece; reports are published about once a second
export const AWAY = 20000; // XT8

export function create(seats, opts, rng) {
  return {
    seats: [...seats], mode: opts?.mode === 'last' ? 'last' : 'score', seed: Math.floor(rng() * 1e9), outs: [], done: false,
    walls: Object.fromEntries(seats.map((u) => [u, { b: EMPTY, n: 0, score: 0, lines: 0, sent: 0, took: 0 }])), junk: Object.fromEntries(seats.map((u) => [u, 0])),
  };
}
const alive = (g) => g.seats.filter((u) => !g.outs.includes(u));
const over = (g) => g.done || !alive(g).length || (g.mode === 'last' && g.seats.length > 1 && alive(g).length === 1);
export const waitingOn = (g) => (over(g) ? [] : alive(g));

const NUMS = ['n', 'score', 'lines', 'sent', 'took'];
const BOARD = new RegExp(`^[0-9]{${W * H}}$`);
export function apply(g, u, act) {
  if (over(g) || g.outs.includes(u)) fail('Bạn đã đứng ngoài');
  if (act?.kind === 'gone') { g.outs.push(u); return { g, text: 'mất kết nối, đứng ngoài' }; }
  const w = g.walls[u];
  if (act?.kind !== 'state' || !BOARD.test(act.b) || NUMS.some((k) => !Number.isInteger(act[k]) || act[k] < w[k] || act[k] > 1e7) || act.took > g.junk[u]) fail('Báo cáo không hợp lệ');
  const push = g.mode === 'last' ? Math.min(act.sent - w.sent, 20) : 0;
  g.walls[u] = { b: act.b, ...Object.fromEntries(NUMS.map((k) => [k, act[k]])) };
  let text = null;
  const foes = alive(g).filter((x) => x !== u);
  if (push > 0 && foes.length) { // XT7
    const t = foes.reduce((a, b) => (g.junk[b] < g.junk[a] ? b : a));
    g.junk[t] += push;
    text = `đẩy ${push} hàng gạch vụn sang {${t}}`;
  }
  if (act.out) { g.outs.push(u); text = 'đầy tường, đứng ngoài'; }
  return { g, text };
}
export function timeout(g) { g.done = true; return { g, text: 'Hết giờ!', by: '' }; }

const scores = (g) => Object.fromEntries(g.seats.map((u) => [u, g.walls[u].score]));
export function end(g) {
  if (!over(g)) return null;
  const left = alive(g), s = scores(g);
  let winners = topOf(s);
  if (g.mode === 'last') winners = left.length ? topOf(Object.fromEntries(left.map((u) => [u, s[u]]))) : [g.outs.at(-1)];
  return { winners, losers: g.seats.filter((u) => !winners.includes(u)), text: `${g.mode === 'last' && g.seats.length > 1 ? 'Trụ lại cuối cùng, ' : ''}${s[winners[0]]} điểm, xóa ${g.walls[winners[0]].lines} hàng` };
}
export const view = (g, u) => (u ? {} : { mode: g.mode, seed: g.seed, walls: g.walls, junk: g.junk, outs: g.outs, scores: scores(g) });

// XT9: a bot rebuilds its wall from its last report, places one piece and reports again.
export function botPlay(v, u, lv, rng = Math.random) {
  if (!v?.walls?.[u] || v.outs.includes(u)) return null;
  const w = newWall(v.seed, v.mode === 'last', v.walls[u]);
  w.pend = v.junk[u] - w.took;
  autoplay(w, lv === 'easy' ? 0.3 : lv === 'hard' ? 0.04 : 0.12, rng);
  return report(w);
}
