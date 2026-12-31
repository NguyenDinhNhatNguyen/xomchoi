// Bom hoàng gia, BH1-BH14 in docs/fun-rules.md (Haggis). 0-44: suit * 9 + rank - 2 (five suits, 2-10). 45 + seat * 3 + 0, 1, 2: that seat's J, Q, K.
import { shuffle, fail, topOf } from '../fun/util.js';

export const id = 'haggis', name = 'Bom hoàng gia', MIN = 2, MAX = 3;
export const MODES = [['m250', 'Tới 250 điểm'], ['m350', 'Ván dài, tới 350 điểm'], ['one', 'Chỉ một vòng']];
export const RULES = [['flat', 'Lá nào ăn được cũng tính 1 điểm', false]];
export const SUIT = ['Đỏ', 'Cam', 'Lục', 'Lam', 'Tím'], BETS = [5, 15, 30];
export const rk = (c) => (c > 44 ? 11 + (c % 3) : (c % 9) + 2), st = (c) => (c > 44 ? null : Math.floor(c / 9)), card = (s, r) => s * 9 + r - 2;
export const rankName = (r) => ({ 11: 'J', 12: 'Q', 13: 'K' }[r] ?? String(r));
const court = (c) => c > 44, sort = (h) => h.sort((a, b) => rk(a) - rk(b) || a - b);
export const value = (c, flat) => (flat ? 1 : { 3: 1, 5: 1, 7: 1, 9: 1, 11: 2, 12: 3, 13: 5 }[rk(c)] ?? 0);

function deal(g, rng) {
  const n = g.seats.length, d = shuffle(Array.from({ length: n === 2 ? 36 : 45 }, (_, i) => i), rng), each = (x) => Object.fromEntries(g.seats.map((u, i) => [u, x(u, i)]));
  Object.assign(g, { hands: each((_, i) => sort([...d.splice(0, 14), 45 + i * 3, 46 + i * 3, 47 + i * 3])), haggis: d, bets: each(() => 0), played: each(() => false), won: each(() => []), out: [], left: {}, top: null, pot: [], passes: 0, turn: g.lead, phase: 'play', log: [] });
}
export function create(seats, opts, rng) {
  const g = { goal: { m350: 350, one: 1 }[opts?.mode] ?? 250, flat: !!opts?.rules?.flat, seats: [...seats], suits: seats.length === 2 ? 4 : 5, lead: 0, no: 1, scores: Object.fromEntries(seats.map((u) => [u, 0])), last: null, over: false };
  deal(g, rng);
  return g;
}
export const waitingOn = (g) => (g.over ? [] : g.phase === 'gift' ? [g.top.u] : [g.seats[g.turn]]);

// BH4-BH6: every way to read these cards. {t, k: cards of one rank or suits, n: length, r: top rank}
export function read(cards, suits) {
  const N = cards.length, S = cards.filter((c) => !court(c)), out = [];
  if (!N || new Set(cards).size !== N) return out;
  if (N === 1) return [{ t: 'one', k: 1, n: 1, r: rk(cards[0]) }];
  if (!S.length) { const m = { '11,12': 2, '11,13': 3, '12,13': 4, '11,12,13': 5 }[cards.map(rk).sort((a, b) => a - b).join()]; return m ? [{ t: 'bomb', k: 1, n: 1, r: m }] : out; }
  if (N === 4 && S.length === 4 && S.map(rk).sort((a, b) => a - b).join() === '3,5,7,9') { const m = new Set(S.map(st)).size; if (m === 1 || m === 4) out.push({ t: 'bomb', k: 1, n: 1, r: m === 1 ? 6 : 1 }); }
  if (N <= suits && S.every((c) => rk(c) === rk(S[0]))) out.push({ t: 'set', k: N, n: 1, r: rk(S[0]) });
  const lo = Math.min(...S.map(rk)), hi = Math.max(...S.map(rk)), used = new Set(S.map(st)).size;
  for (let k = used; k <= suits; k++) {
    const n = N / k;
    if (!Number.isInteger(n) || n < (k === 1 ? 3 : 2)) continue;
    for (let r = Math.max(hi, n + 1); r <= Math.min(10, lo + n - 1); r++) out.push({ t: 'run', k, n, r });
  }
  return out;
}
export const beats = (a, b) => !b || (a.t === 'bomb' ? b.t !== 'bomb' || a.r > b.r : a.t === b.t && a.k === b.k && a.n === b.n && a.r > b.r);
// Bombs from strongest to weakest, one example each
export const BOMBS = [[3, 5, 7, 9].map((r) => card(0, r)), [45, 46, 47], [46, 47], [45, 47], [45, 46], [3, 5, 7, 9].map((r, s) => card(s, r))];
export const same = (a, b) => a.t === b.t && a.k === b.k && a.n === b.n && a.r === b.r;
export function comboName(c) {
  if (c.t === 'bomb') return `bom ${['', '3-5-7-9 bốn màu', 'J-Q', 'J-K', 'Q-K', 'J-Q-K', '3-5-7-9 cùng màu'][c.r]}`;
  if (c.t === 'one') return `lá ${rankName(c.r)}`;
  if (c.t === 'set') return `${c.k} lá ${c.r}`;
  return c.k === 1 ? `dãy ${c.r - c.n + 1}-${c.r}` : `${c.k} dãy ${c.r - c.n + 1}-${c.r}`;
}
// One cheapest way to make every combination this hand can play over `top`
export function plays(hand, top, suits) {
  const S = hand.filter((c) => !court(c)), W = sort(hand.filter(court)), out = [], add = (cards, c) => { if (beats(c, top)) out.push({ cards, c }); };
  for (const c of hand) if (!out.some((x) => x.c.r === rk(c))) add([c], { t: 'one', k: 1, n: 1, r: rk(c) });
  for (let r = 2; r <= 10; r++) { const m = S.filter((c) => rk(c) === r); if (m.length) for (let k = 2; k <= Math.min(suits, m.length + W.length); k++) add([...m.slice(0, k), ...W.slice(0, Math.max(0, k - m.length))], { t: 'set', k, n: 1, r }); }
  const has = new Set(S);
  for (let n = 2; n <= 9; n++) for (let r = n + 1; r <= 10; r++) {
    const rows = Array.from({ length: suits }, (_, s) => Array.from({ length: n }, (_, i) => card(s, r - i)).filter((c) => has.has(c))).sort((a, b) => b.length - a.length);
    for (let k = n === 2 ? 2 : 1; k <= suits && n * k <= hand.length; k++) { const nat = rows.slice(0, k).flat(), w = n * k - nat.length; if (nat.length && w <= W.length) add([...nat, ...W.slice(0, w)], { t: 'run', k, n, r }); }
  }
  const odd = [3, 5, 7, 9];
  for (let s = 0; s < suits; s++) if (odd.every((r) => has.has(card(s, r)))) add(odd.map((r) => card(s, r)), { t: 'bomb', k: 1, n: 1, r: 6 });
  const rainbow = (i, used) => { if (i === 4) return []; for (const c of S) if (rk(c) === odd[i] && !used.includes(st(c))) { const rest = rainbow(i + 1, [...used, st(c)]); if (rest) return [c, ...rest]; } return null; };
  const rb = rainbow(0, []);
  if (rb) add(rb, { t: 'bomb', k: 1, n: 1, r: 1 });
  for (const [r, m] of [[2, [11, 12]], [3, [11, 13]], [4, [12, 13]], [5, [11, 12, 13]]]) { const cs = m.map((x) => W.find((c) => rk(c) === x)); if (cs.every((x) => x !== undefined)) add(cs, { t: 'bomb', k: 1, n: 1, r }); }
  return out;
}
const nextIn = (g, i) => { for (let k = 1; k <= g.seats.length; k++) { const j = (i + k) % g.seats.length; if (!g.out.includes(g.seats[j])) return j; } return i; };

function scoreRound(g, rng) { // BH11-BH13
  const [f] = g.out, last = g.seats.find((u) => !g.out.includes(u)), rest = g.hands[last];
  g.won[f].push(...rest, ...g.haggis);
  const part = Object.fromEntries(g.seats.map((u) => [u, { left: (g.left[u] ?? 0) * 5, cards: g.won[u].reduce((n, c) => n + value(c, g.flat), 0), bet: 0 }]));
  for (const u of g.seats) if (g.bets[u]) {
    if (u === f) part[u].bet += g.bets[u];
    else for (const o of g.seats) if (o !== u && (o === f || g.seats.length === 2 || !g.bets[o])) part[o].bet += g.bets[u];
  }
  for (const u of g.seats) g.scores[u] += part[u].left + part[u].cards + part[u].bet;
  g.last = { no: g.no, first: f, part, bets: g.bets };
  if (Math.max(...Object.values(g.scores)) >= g.goal && topOf(g.scores).length === 1) { g.over = true; return; }
  const low = Math.min(...Object.values(g.scores)), at = g.seats.filter((u) => g.scores[u] === low); // BH14
  g.lead = at.length === 1 ? g.seats.indexOf(at[0]) : g.seats.length === 2 ? g.seats.indexOf(last) : g.lead;
  g.no++; deal(g, rng);
}
const done = (g) => g.out.length === g.seats.length - 1;
function collect(g, to, rng) {
  const w = g.seats.indexOf(g.top.u);
  g.won[to].push(...g.pot);
  Object.assign(g, { pot: [], top: null, passes: 0, phase: 'play', log: [] });
  if (done(g)) { scoreRound(g, rng); return '. Hết vòng'; }
  g.turn = g.out.includes(g.seats[w]) ? nextIn(g, w) : w;
  return '';
}
function endTrick(g, rng) { // BH8: a bomb wins the lead but gives the cards away
  const w = g.top.u, others = g.seats.filter((u) => u !== w);
  if (g.top.c.t !== 'bomb') return collect(g, w, rng);
  if (others.length === 1) return collect(g, others[0], rng);
  g.phase = 'gift';
  return '';
}
export function apply(g, u, act, rng) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  const h = g.hands[u], k = act?.kind;
  if (g.phase === 'gift') {
    if (k !== 'gift' || act.u === u || !g.seats.includes(act.u)) fail('Chọn người nhận các lá trong lượt');
    const by = u, n = g.pot.length;
    return { g, by, text: `thắng bằng bom, đưa ${n} lá cho đối thủ${collect(g, act.u, rng)}` };
  }
  if (k === 'bet') { // BH3
    if (g.played[u] || g.bets[u] || !BETS.includes(act.n)) fail('Chỉ cược được một lần, trước khi đánh lá đầu tiên');
    g.bets[u] = act.n;
    return { g, text: `cược ${act.n} điểm là sẽ hết bài trước` };
  }
  if (k === 'pass') {
    if (!g.top) fail('Bạn mở lượt nên phải đánh');
    g.passes++;
    const need = g.seats.filter((x) => x !== g.top.u && !g.out.includes(x)).length;
    if (g.passes < need) { g.turn = nextIn(g, g.turn); return { g, text: 'bỏ' }; }
    const c = comboName(g.top.c);
    return { g, text: `bỏ, ${c} thắng lượt${endTrick(g, rng)}` };
  }
  const cs = act?.cards;
  if (k !== 'play' || !Array.isArray(cs) || cs.some((c) => !h.includes(c))) fail('Bạn không có lá đó');
  const ways = read(cs, g.suits);
  if (!ways.length) fail('Các lá này không thành bộ nào');
  const ok = ways.filter((c) => beats(c, g.top?.c)), c = (act.as && ok.find((x) => same(x, act.as))) || ok.at(-1);
  if (!c) fail('Phải cùng kiểu, cùng số lá và lớn hơn, hoặc dùng bom');
  g.hands[u] = h.filter((x) => !cs.includes(x)); g.played[u] = true; g.pot.push(...cs); g.top = { u, c, cards: sort([...cs]) }; g.passes = 0;
  g.log.push(g.top);
  let text = `đánh ${comboName(c)}`;
  if (!g.hands[u].length) { // BH9, BH10
    const n = Math.max(...g.seats.filter((x) => x !== u && !g.out.includes(x)).map((x) => g.hands[x].length));
    g.out.push(u); g.left[u] = n; text += `, hết bài thứ ${g.out.length}`;
    if (done(g)) return { g, by: u, text: text + endTrick(g, rng) };
  }
  g.turn = nextIn(g, g.turn);
  return { g, text };
}
export function timeout(g, rng) {
  const u = waitingOn(g)[0];
  if (g.phase === 'gift') return apply(g, u, { kind: 'gift', u: g.seats.find((x) => x !== u) }, rng);
  return apply(g, u, g.top ? { kind: 'pass' } : { kind: 'play', cards: [g.hands[u][0]] }, rng);
}
export function end(g) {
  if (!g.over) return null;
  const w = topOf(g.scores);
  return { winners: w, losers: g.seats.filter((u) => !w.includes(u)), text: `${g.scores[w[0]]} điểm` };
}
export const view = (g, u) => ({
  seats: g.seats, hand: g.hands[u] ?? null, suits: g.suits, counts: Object.fromEntries(g.seats.map((x) => [x, g.hands[x].length])), court: Object.fromEntries(g.seats.map((x) => [x, g.hands[x].filter(court)])), bets: g.bets, played: g.played, got: Object.fromEntries(g.seats.map((x) => [x, g.won[x].length])),
  out: g.out, top: g.top, log: g.log, pot: g.pot.length, turn: waitingOn(g)[0] ?? null, phase: g.phase, scores: g.scores, goal: g.goal, no: g.no, last: g.last, over: g.over,
});
