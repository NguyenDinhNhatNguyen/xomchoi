// Chinh phạt bản đồ, CP1-CP12 in docs/fun-rules.md: place troops, attack next door with dice, move once, reach your goal.
import { fail, shuffle, topOf } from './util.js';
import { ISLES, REGIONS } from './conquest-map.js';

export const id = 'conquest', name = 'Chinh phạt bản đồ', MIN = 2, MAX = 6;
export const SECONDS = [90, 60, 120, 180], START_SEC = 90;
export const MODES = [['mission', 'Nhiệm vụ bí mật'], ['rounds', 'Đấu 12 vòng'], ['all', 'Chiếm hết bản đồ']];
export const RULES = [['cards', 'Có thẻ tiếp tế', true], ['far', 'Dời quân qua nhiều vùng liền nhau', true]];
export const TROOPS = { 2: 28, 3: 24, 4: 21, 5: 18, 6: 15 };
export const CARD = ['Bộ binh', 'Kỵ binh', 'Pháo binh', 'Đa năng'];
const PAIRS = [[0, 4], [0, 5], [1, 5], [1, 2], [2, 3], [3, 5], [2, 4]];

export const held = (s, u) => REGIONS.flatMap((_, i) => (s.own[i] === u ? [i] : []));
export const isles = (s, u) => ISLES.flatMap((x, i) => (x.list.every((r) => s.own[r] === u) ? [i] : []));
export const income = (s, u) => Math.max(3, Math.floor(held(s, u).length / 3)) + isles(s, u).reduce((n, i) => n + ISLES[i].bonus, 0); // CP3
const army = (s, u) => held(s, u).reduce((n, i) => n + s.n[i], 0);
export const targets = (s, i) => (s.n[i] > 1 ? REGIONS[i].near.filter((j) => s.own[j] !== s.own[i]) : []);
export function reach(s, i) { // CP7
  const near = (k) => REGIONS[k].near.filter((j) => s.own[j] === s.own[i]);
  if (!s.far) return near(i);
  const seen = new Set([i]), line = [i];
  while (line.length) for (const j of near(line.pop())) if (!seen.has(j)) { seen.add(j); line.push(j); }
  seen.delete(i);
  return [...seen];
}
// The best set of three cards, sparing the wild ones: { use: card kinds, get: troops }
export function bestSet(cards) { // CP8
  const n = [0, 1, 2, 3].map((k) => cards.filter((c) => c === k).length), out = [], add = (need, get) => { const wild = need.filter((k) => k === 3).length; if ([0, 1, 2, 3].every((k) => need.filter((x) => x === k).length <= n[k])) out.push({ use: need, get, wild }); };
  for (let a = 0; a < 3; a++) add([a, a, a], [4, 6, 8][a]);
  add([0, 1, 2], 10);
  for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) add([a, b, 3], 10);
  for (let a = 0; a < 3; a++) { add([a, a, 3], [4, 6, 8][a]); add([a, 3, 3], 10); }
  return out.sort((x, y) => y.get - x.get || x.wild - y.wild)[0] ?? null;
}

const COUNT = (g) => (g.seats.length === 2 ? 21 : 17);
const ownName = (i) => ISLES[i].name;
export function goalText(m) {
  if (!m) return '';
  if (m.t === 'isles') return `Chiếm trọn ${ownName(m.a)} và ${ownName(m.b)}.`;
  if (m.t === 'kill') return `Loại {${m.u}} khỏi bản đồ. Nếu người khác loại trước thì đổi thành chiếm ${m.n} vùng.`;
  return m.t === 'thick' ? `Chiếm ${m.n} vùng, mỗi vùng có ít nhất 2 quân.` : `Chiếm ${m.n} vùng bất kỳ.`;
}
function goalMet(g, u) {
  const m = g.goals[u], mine = held(g, u);
  if (m.t === 'isles') return [m.a, m.b].every((i) => isles(g, u).includes(i));
  if (m.t === 'kill') return g.killer[m.u] === u;
  return (m.t === 'thick' ? mine.filter((i) => g.n[i] > 1) : mine).length >= m.n;
}
function deal(g, rng) { // CP9
  const n = COUNT(g), pool = shuffle([...PAIRS.map(([a, b]) => ({ t: 'isles', a, b })), { t: 'count', n }, { t: 'thick', n: n - 3 }, ...(g.seats.length > 2 ? g.seats.map((u) => ({ t: 'kill', u, n })) : [])], rng);
  for (const u of g.seats) g.goals[u] = pool.splice(pool.findIndex((m) => m.u !== u), 1)[0];
}

export function create(seats, opts, rng) { // CP1, CP2
  const own = [], n = REGIONS.map(() => 1);
  shuffle(REGIONS.map((_, i) => i), rng).forEach((r, k) => { own[r] = seats[seats.length - 1 - (k % seats.length)]; });
  const g = {
    seats: [...seats], mode: MODES.some(([k]) => k === opts?.mode) ? opts.mode : 'mission', cardsOn: opts?.rules?.cards ?? true, far: opts?.rules?.far ?? true, own, n, cur: seats[0], phase: 'deploy', left: 0, round: 1, took: false, march: null, dice: null, last: null,
    cards: Object.fromEntries(seats.map((u) => [u, []])), goals: {}, killer: {}, done: false, winners: [], why: null,
  };
  seats.forEach((u, k) => { const mine = held(g, u); for (let t = TROOPS[seats.length] + k - mine.length; t > 0; t--) n[mine[Math.floor(rng() * mine.length)]]++; });
  if (g.mode === 'mission') deal(g, rng);
  g.left = income(g, g.cur);
  return g;
}
export const LIMIT = (s) => (s.mode === 'rounds' ? 12 : 40); // CP10, CP11
export const score = (s, u) => held(s, u).length + isles(s, u).reduce((n, i) => n + ISLES[i].bonus, 0);
const alive = (g, u) => g.own.includes(u);
function win(g, winners, why) { Object.assign(g, { done: true, winners, why }); }
function settle(g) { // points decide, then troops
  const best = topOf(Object.fromEntries(g.seats.map((u) => [u, score(g, u) + army(g, u) / 1000])));
  win(g, best, `Hết ${LIMIT(g)} vòng, ${score(g, best[0])} điểm`);
}
function check(g, u) {
  if (g.done || g.phase === 'march') return;
  if (g.seats.every((o) => o === u || !alive(g, o))) return win(g, [u], 'Chiếm hết bản đồ');
  if (g.mode === 'mission' && goalMet(g, u)) win(g, [u], `Xong nhiệm vụ: ${goalText(g.goals[u]).split(/\. Nếu/)[0].replace(/\.$/, '')}`);
}
function next(g, rng) {
  if (g.cardsOn && g.took) g.cards[g.cur].push(Math.floor(rng() * 14) % 14 < 12 ? Math.floor(rng() * 3) : 3); // one in seven is wild
  do {
    g.cur = g.seats[(g.seats.indexOf(g.cur) + 1) % g.seats.length];
    if (g.cur === g.seats[0]) g.round++;
  } while (!alive(g, g.cur));
  Object.assign(g, { phase: 'deploy', left: income(g, g.cur), took: false, march: null, dice: null });
  if (g.round > LIMIT(g)) settle(g);
}
export const waitingOn = (g) => (g.done ? [] : [g.cur]);
export const mustTrade = (cards) => cards.length >= 5;

const roll = (k, rng) => Array.from({ length: k }, () => 1 + Math.floor(rng() * 6)).sort((a, b) => b - a);
function fight(g, from, to, rng) { // CP5: one roll
  const a = roll(Math.min(3, g.n[from] - 1), rng), d = roll(Math.min(2, g.n[to]), rng);
  let la = 0, ld = 0;
  for (let i = 0; i < Math.min(a.length, d.length); i++) if (a[i] > d[i]) ld++; else la++;
  g.n[from] -= la; g.n[to] -= ld; g.dice = { a, d, la, ld };
  return { la, ld, k: a.length };
}
const isRegion = (i) => Number.isInteger(i) && i >= 0 && i < REGIONS.length;

export function apply(g, u, act, rng = Math.random) {
  if (g.done) fail('Ván đã xong');
  if (u !== g.cur) fail('Chưa tới lượt bạn');
  const k = act?.kind, N = (i) => REGIONS[i].name;
  let text = null;
  if (g.phase === 'deploy' && k === 'trade') {
    const s = bestSet(g.cards[u]);
    if (!s) fail('Bạn chưa đủ bộ 3 thẻ');
    for (const c of s.use) g.cards[u].splice(g.cards[u].indexOf(c), 1);
    g.left += s.get; text = `đổi thẻ lấy ${s.get} quân`;
  } else if (g.phase === 'deploy' && k === 'place') { // CP3
    if (mustTrade(g.cards[u])) fail('Có từ 5 thẻ thì phải đổi thẻ trước');
    if (!isRegion(act.at) || g.own[act.at] !== u) fail('Chọn vùng của bạn');
    if (!Number.isInteger(act.n) || act.n < 1 || act.n > g.left) fail('Số quân không hợp lệ');
    g.n[act.at] += act.n; g.left -= act.n; text = `đặt ${act.n} quân vào ${N(act.at)}`;
    if (!g.left) g.phase = 'attack';
  } else if (g.phase === 'attack' && k === 'attack') {
    const { from, to } = act;
    if (!isRegion(from) || !isRegion(to) || g.own[from] !== u || !targets(g, from).includes(to)) fail('Không đánh vùng đó được');
    const foe = g.own[to]; let la = 0, ld = 0, r;
    do { r = fight(g, from, to, rng); la += r.la; ld += r.ld; } while (act.all && g.n[to] > 0 && g.n[from] > 1);
    g.last = { from, to, la, ld, won: !g.n[to] };
    text = `đánh ${N(to)} của {${foe}} từ ${N(from)}, mất ${la}, diệt ${ld}`;
    if (!g.n[to]) { // CP6
      g.own[to] = u; g.took = true; text += `, chiếm được ${N(to)}`;
      const min = Math.min(r.k, g.n[from] - 1), max = g.n[from] - 1;
      g.n[from] -= min; g.n[to] = min;
      if (max > min) { g.march = { from, to, min, max }; g.phase = 'march'; }
      if (!alive(g, foe)) { g.killer[foe] = u; g.cards[u].push(...g.cards[foe]); g.cards[foe] = []; for (const o of g.seats) if (g.goals[o]?.u === foe && o !== u) g.goals[o] = { t: 'count', n: g.goals[o].n }; text += `. {${foe}} bị loại`; }
    }
  } else if (g.phase === 'march' && k === 'march') {
    const { from, to, min, max } = g.march;
    if (!Number.isInteger(act.n) || act.n < min || act.n > max) fail(`Chọn từ ${min} tới ${max} quân`);
    g.n[from] -= act.n - min; g.n[to] += act.n - min; g.march = null; g.phase = 'attack';
  } else if (g.phase === 'attack' && k === 'move') { // CP7
    const { from, to, n } = act;
    if (!isRegion(from) || !isRegion(to) || g.own[from] !== u || !reach(g, from).includes(to)) fail('Không dời tới đó được');
    if (!Number.isInteger(n) || n < 1 || n >= g.n[from]) fail('Phải để lại ít nhất 1 quân');
    g.n[from] -= n; g.n[to] += n; text = `dời ${n} quân từ ${N(from)} sang ${N(to)}`;
    check(g, u);
    if (!g.done) next(g, rng);
    return { g, text };
  } else if (g.phase === 'attack' && k === 'end') { next(g, rng); return { g, text: null }; } else fail('Không làm được lúc này');
  check(g, u);
  return { g, text };
}

export function timeout(g, rng = Math.random) { // CP12
  const u = g.cur;
  if (g.phase === 'march') return { ...apply(g, u, { kind: 'march', n: g.march.min }, rng), by: u };
  if (g.phase === 'attack') return { ...apply(g, u, { kind: 'end' }, rng), by: u };
  if (mustTrade(g.cards[u])) return { ...apply(g, u, { kind: 'trade' }, rng), by: u };
  const mine = held(g, u), edge = mine.filter((i) => REGIONS[i].near.some((j) => g.own[j] !== u)), at = (edge.length ? edge : mine).reduce((a, b) => (g.n[b] > g.n[a] ? b : a));
  return { ...apply(g, u, { kind: 'place', at, n: g.left }, rng), by: u };
}
export function end(g) { return g.done ? { winners: g.winners, losers: g.seats.filter((u) => !g.winners.includes(u)), text: g.why } : null; }
export function view(g, u) {
  const all = (f) => Object.fromEntries(g.seats.map((p) => [p, f(p)])), mine = !!u && g.seats.includes(u);
  return {
    mode: g.mode, far: g.far, cardsOn: g.cardsOn, own: g.own, n: g.n, cur: g.cur, phase: g.phase, left: g.left, round: g.round, march: g.march, dice: g.dice, last: g.last, done: g.done,
    count: all((p) => held(g, p).length), troops: all((p) => army(g, p)), gain: all((p) => (alive(g, p) ? income(g, p) : 0)), points: all((p) => score(g, p)), held: all((p) => g.cards[p].length),
    cards: mine ? g.cards[u] : null, goal: mine ? g.goals[u] ?? null : null, goals: g.done && g.mode === 'mission' ? g.goals : null,
  };
}
