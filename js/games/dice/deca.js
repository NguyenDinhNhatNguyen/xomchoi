// Mười môn phối hợp, XX14-XX24 in docs/dice-rules.md. g.t is the state of the athlete whose turn it is.
import { fail, shuffle } from '../fun/util.js';
import { roll, sum, each, byScore, okIdx } from './lib.js';

export const id = 'deca', name = 'Mười môn phối hợp', MIN = 1, MAX = 4, RUN_MAX = 8;
export const MODES = [['points', 'Cộng điểm mười môn'], ['medals', 'Tính huy chương từng môn']];
export const EVENTS = [
  { k: 'm100', name: 'Chạy 100 m', type: 'sets', sets: 2, per: 4, tries: 1 },
  { k: 'long', name: 'Nhảy xa', type: 'long', tries: 3 },
  { k: 'shot', name: 'Đẩy tạ', type: 'shot', tries: 3 },
  { k: 'high', name: 'Nhảy cao', type: 'height', top: 30 },
  { k: 'm400', name: 'Chạy 400 m', type: 'sets', sets: 4, per: 2, tries: 1 },
  { k: 'hurdle', name: 'Chạy vượt rào', type: 'sets', sets: 1, per: 5, plain: true, tries: 1 },
  { k: 'discus', name: 'Ném đĩa', type: 'freeze', dice: 5, odd: 0, tries: 3 },
  { k: 'pole', name: 'Nhảy sào', type: 'height', free: true, top: 48 },
  { k: 'jav', name: 'Ném lao', type: 'freeze', dice: 6, odd: 1, tries: 3 },
  { k: 'm1500', name: 'Chạy 1500 m', type: 'sets', sets: 8, per: 1, tries: 1 },
];
export const runScore = (d, plain) => sum(d.map((x) => (x === 6 && !plain ? -6 : x)));

export function create(seats, opts, rng) {
  const g = { seats: [...seats], medals: opts?.mode === 'medals', ev: 0, total: each(seats, () => 0), marks: each(seats, () => []), last: null, n: 0 };
  begin(g, rng);
  return g;
}
function begin(g, rng) {
  g.order = shuffle(g.seats, rng); // XX14
  if (g.ev) g.order.sort((a, b) => g.total[b] - g.total[a]);
  Object.assign(g, { pos: 0, attempt: 1, height: 10, outs: [], best: each(g.seats, () => 0) });
  start(g, rng);
}
function start(g, rng) {
  const e = EVENTS[g.ev];
  g.n++;
  if (e.type === 'sets') g.t = { frozen: [], cur: roll(e.per, rng), re: 5 };
  if (e.type === 'long') g.t = { stage: 'run', frozen: [], cur: roll(5, rng) };
  if (e.type === 'shot') g.t = { frozen: [], cur: [] };
  if (e.type === 'height') g.t = { tries: 3, frozen: [], cur: [] };
  if (e.type === 'freeze') { g.t = { frozen: [], cur: roll(e.dice, rng) }; stuck(g, e); }
}
const stuck = (g, e) => { if (!g.t.cur.some((x) => x % 2 === e.odd)) g.t.foul = `không có viên ${e.odd ? 'lẻ' : 'chẵn'} nào để giữ`; }; // XX22

function endEvent(g, rng) {
  const b = g.best;
  for (const u of g.seats) {
    g.marks[u].push(b[u]);
    const place = g.seats.filter((x) => b[x] > b[u]).length;
    g.total[u] += g.medals ? (b[u] > 0 ? Math.max(0, 3 - place) : 0) : b[u]; // XX23
  }
  const text = `, hết môn ${EVENTS[g.ev].name}`;
  g.ev++;
  if (g.ev < EVENTS.length) begin(g, rng); else g.t = null;
  return text;
}
// The athlete is done with this attempt or height. Returns the text to add when the event ends.
function advance(g, rng) {
  const e = EVENTS[g.ev];
  if (e.type === 'height') {
    do { g.pos++; if (g.pos >= g.order.length) { g.pos = 0; g.height += 2; } } while (g.outs.length < g.order.length && g.outs.includes(g.order[g.pos]));
    if (g.outs.length >= g.order.length || g.height > e.top) return endEvent(g, rng);
  } else if (++g.pos >= g.order.length) {
    g.pos = 0;
    if (++g.attempt > e.tries) return endEvent(g, rng);
  }
  start(g, rng);
  return '';
}
function finish(g, u, pts, rng) {
  const e = EVENTS[g.ev];
  g.best[u] = Math.max(g.best[u], pts);
  g.last = { u, ev: g.ev, pts, dice: [...g.t.frozen] };
  return { g, text: `${e.name}: ${pts} điểm${advance(g, rng)}` };
}
export const waitingOn = (g) => (g.ev >= EVENTS.length ? [] : [g.order[g.pos]]);

export function apply(g, u, act, rng) {
  if (u !== waitingOn(g)[0]) fail('Chưa tới lượt bạn');
  const e = EVENTS[g.ev], t = g.t, k = act?.kind;
  if (t.foul) {
    if (k !== 'next') fail('Bấm Tiếp');
    g.last = { u, ev: g.ev, pts: null, dice: [...t.frozen, ...t.cur] };
    return { g, text: `${e.name}: phạm quy${advance(g, rng)}` };
  }
  const again = (n) => { t.cur = roll(n, rng); g.n++; };
  if (e.type === 'sets') { // XX16, XX17
    if (k === 'roll') { if (!t.re) fail('Hết lượt đổ lại'); t.re--; again(e.per); return { g, text: null }; }
    if (k !== 'keep') fail('Giữ hoặc đổ lại');
    t.frozen.push(...t.cur);
    if (t.frozen.length < e.sets * e.per) { again(e.per); return { g, text: null }; }
    return finish(g, u, runScore(t.frozen, e.plain), rng);
  }
  if (e.type === 'shot') { // XX19
    if (k === 'stop' && t.frozen.length) return finish(g, u, sum(t.frozen), rng);
    if (k !== 'roll') fail('Đẩy trước đã');
    again(1);
    if (t.cur[0] === 1) { t.foul = 'ra số 1'; return { g, text: null }; }
    t.frozen.push(...t.cur); t.cur = [];
    return t.frozen.length === 8 ? finish(g, u, sum(t.frozen), rng) : { g, text: null };
  }
  if (e.type === 'height') { // XX20, XX21, XX24
    if (k === 'skip' || k === 'quit') {
      if (t.tries < 3) fail('Đã nhảy mức này rồi');
      const h = g.height;
      if (k === 'quit') g.outs.push(u);
      return { g, text: `${k === 'quit' ? `dừng môn ${e.name}` : `bỏ qua mức ${h}`}${advance(g, rng)}` };
    }
    const n = e.free ? act?.n : 5;
    if (k !== 'jump' || !Number.isInteger(n) || n < 1 || n > 8) fail('Chọn từ 1 tới 8 viên');
    again(n);
    const h = g.height, ok = sum(t.cur) >= h && !(e.free && t.cur.includes(1));
    g.last = { u, ev: g.ev, pts: ok ? h : null, dice: [...t.cur], height: h };
    if (ok) { g.best[u] = h; return { g, text: `qua mức ${h}${advance(g, rng)}` }; }
    if (--t.tries) return { g, text: null };
    g.outs.push(u);
    return { g, text: `hỏng 3 lần ở mức ${h}${advance(g, rng)}` };
  }
  // freeze some dice, then go on or stop: discus, javelin, long jump
  if (k !== 'freeze' || !okIdx(act.idx, t.cur.length) || !act.idx.length) fail('Giữ ít nhất 1 viên');
  const got = act.idx.map((i) => t.cur[i]), rest = t.cur.length - got.length;
  if (e.type === 'freeze') { // XX22
    if (got.some((x) => x % 2 !== e.odd)) fail(`Chỉ giữ được số ${e.odd ? 'lẻ' : 'chẵn'}`);
    t.frozen.push(...got);
    if (!rest || act.then === 'stop') return finish(g, u, sum(t.frozen), rng);
    again(rest); stuck(g, e);
    return { g, text: null };
  }
  t.frozen.push(...got); // XX18
  if (t.stage === 'run') {
    if (sum(t.frozen) > RUN_MAX) { t.foul = `chạy đà ${sum(t.frozen)}, quá ${RUN_MAX}`; t.cur = []; return { g, text: null }; }
    if (rest && act.then !== 'stop') { again(rest); return { g, text: null }; }
    const n = t.frozen.length;
    Object.assign(t, { stage: 'jump', run: sum(t.frozen), frozen: [] });
    again(n);
    return { g, text: null };
  }
  if (rest) { again(rest); return { g, text: null }; }
  return finish(g, u, sum(t.frozen), rng);
}

export function timeout(g, rng) { // the machine plays safe
  const u = waitingOn(g)[0], e = EVENTS[g.ev], t = g.t;
  const go = (a) => ({ ...apply(g, u, a, rng), by: u });
  if (t.foul) return go({ kind: 'next' });
  if (e.type === 'sets') return go({ kind: 'keep' });
  if (e.type === 'shot') return go({ kind: t.frozen.length ? 'stop' : 'roll' });
  if (e.type === 'height') return go(t.tries < 3 ? { kind: 'jump', n: 5 } : { kind: 'quit' });
  const idx = t.cur.map((_, i) => i);
  if (e.type === 'freeze') return go({ kind: 'freeze', idx: idx.filter((i) => t.cur[i] % 2 === e.odd), then: 'stop' });
  if (t.stage === 'jump') return go({ kind: 'freeze', idx, then: 'stop' });
  return go({ kind: 'freeze', idx: [idx.sort((a, b) => t.cur[a] - t.cur[b])[0]], then: 'stop' });
}
export const end = (g) => (g.ev >= EVENTS.length ? byScore(g, g.total, `Tổng cao nhất: ${Math.max(...Object.values(g.total))} ${g.medals ? 'điểm huy chương' : 'điểm'}`) : null);
export const view = (g) => ({ turn: waitingOn(g)[0] ?? null, medals: g.medals, ev: g.ev, order: g.order, attempt: g.attempt, height: g.height, outs: g.outs, best: g.best, marks: g.marks, t: g.t, last: g.last, n: g.n, scores: g.total });
