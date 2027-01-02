// Vẽ bài nói dối, VB1-VB16 in docs/fun-rules.md. Everyone paints a card into the table's number, then each card is believed or called.
import { fail, shuffle, topOf } from './util.js';
import { newTraps, spring, trapView } from './trap.js';
import { INK, OK } from './relay.js';
import { raster, toText } from './forge-art.js';
import * as TL from './forge-tl.js';

export const id = 'forge', name = 'Vẽ bài nói dối', MIN = 2, MAX = 6;
export const MODES = [['shed', 'Đánh hết bài: hết bài trước là thắng'], ['tl', 'Tiến lên vẽ bài: luật Miền Nam, được sửa lá rồi đánh'], ['lives', 'Soi từng lá: 3 mạng, mất hết thì bị loại'], ['gun', 'Soi từng lá: bóp cò súng quay']];
export const RULES = [['seven', 'Ván dài: mỗi người 7 lá thay vì 5 (kiểu Đánh hết bài)', false], ['strict', 'Phạt nặng: bị bắt quả tang thì rút thêm 1 lá (kiểu Đánh hết bài)', false]];
export const SECONDS = [45, 30, 60, 90];
export const LIVES = 3, HAND = 5, ROUNDS = 6, LONG = 20, JUDGE = 20, SHOW = 7;
export const roundClock = true;
export const clockKey = (g) => g.tl ? TL.clockKey(g) : `${g.round}.${g.phase}.${g.k}`;
export const clockSec = (g) => g.tl ? TL.clockSec(g) : ({ judge: JUDGE, show: SHOW })[g.phase] ?? null; // null: the painting time chosen in the lobby

const alive = (g) => g.seats.filter((u) => !g.out.includes(u));
const judges = (g) => alive(g).filter((u) => u !== g.order[g.k]);

const ink1 = (v, rng) => ({ v, s: Math.floor(rng() * 1e6) });
function draw(g, u, n, rng) { // VB13: cards from the pile; the played ones come back when it runs out
  for (let i = 0; i < n; i++) {
    if (!g.pile.length) g.pile = shuffle(g.used.splice(0), rng);
    if (g.pile.length) g.hands[u].push(ink1(g.pile.pop(), rng));
  }
}

function deal(g, rng) { // VB2
  const deck = shuffle(Array.from({ length: 36 }, (_, i) => (i % 9) + 1), rng), now = alive(g);
  g.round++;
  let t; do t = 1 + Math.floor(rng() * 9); while (t === g.target);
  g.target = t;
  if (g.shed) for (const u of now) g.hands[u].sort((a, b) => a.v - b.v);
  else g.hands = Object.fromEntries(now.map((u, i) => [u, deck.slice(i * HAND, i * HAND + HAND).sort((a, b) => a - b).map((v) => ink1(v, rng))]));
  const first = (g.round - 1) % now.length;
  Object.assign(g, { phase: 'paint', put: {}, order: [...now.slice(first), ...now.slice(0, first)], k: 0, votes: {}, verdict: null });
}

export function create(seats, opts, rng = Math.random) {
  if (opts?.mode === 'tl') return TL.create(seats, rng);
  const gun = opts?.mode === 'gun', shed = !gun && opts?.mode !== 'lives';
  const g = { seats: [...seats], out: [], round: 0, target: 0, shed, lives: gun || shed ? null : Object.fromEntries(seats.map((u) => [u, LIVES])), traps: gun ? newTraps(seats, rng) : null, fooled: Object.fromEntries(seats.map((u) => [u, 0])), caught: Object.fromEntries(seats.map((u) => [u, 0])), winners: null };
  if (shed) { // VB13: more people, more copies of each number
    Object.assign(g, { strict: !!opts?.rules?.strict, hands: Object.fromEntries(seats.map((u) => [u, []])), used: [], pile: shuffle(Array.from({ length: 9 * (seats.length > 4 ? 8 : 5) }, (_, i) => (i % 9) + 1), rng) });
    for (const u of seats) draw(g, u, opts?.rules?.seven ? 7 : 5, rng);
  }
  deal(g, rng);
  return g;
}

export const waitingOn = (g) => g.tl ? TL.waitingOn(g) : (g.phase === 'paint' ? alive(g).filter((u) => !g.put[u]) : g.phase === 'judge' ? judges(g).filter((u) => !g.votes[u]) : []);

function place(g, u, i, ink) {
  const card = g.hands[u][i];
  g.put[u] = { i, real: card.v === g.target, touched: ink !== '', bits: toText(raster(card, ink)) };
}
function openCards(g) { if (!waitingOn(g).length) Object.assign(g, { phase: 'judge', k: 0, votes: {} }); }

function settle(g, rng) { // VB6-VB8, VB14
  const u = g.order[g.k], p = g.put[u], doubt = judges(g).filter((x) => g.votes[x] === 'doubt'), hurt = p.real ? doubt : doubt.length ? [u] : [], card = g.hands[u][p.i];
  if (!p.real) { if (doubt.length) doubt.forEach((x) => g.caught[x]++); else g.fooled[u]++; }
  if (g.shed) { // a card that passes leaves the hand, a caught one stays; a wrong call draws one
    if (p.real || !doubt.length) g.used.push(...g.hands[u].splice(p.i, 1).map((c) => c.v));
    if (p.real || g.strict) for (const x of hurt) draw(g, x, 1, rng);
  }
  const gone = g.shed ? [] : hurt.filter((x) => (g.traps ? spring(g.traps, x) : --g.lives[x] <= 0));
  g.out.push(...gone);
  g.verdict = { u, real: p.real, touched: p.touched, ...card, doubt, hurt, gone };
  g.phase = 'show';
  const o = g.verdict;
  return `${o.real ? 'đánh lá thật' : `đánh lá giả, gốc là số ${o.v}`}${!doubt.length ? ', không ai bắt' : o.real ? `, ${doubt.length} người bắt sai` : ', bị bắt'}`;
}

function next(g, rng) { // after the verdict
  const left = alive(g);
  if (left.length <= 1) { g.winners = left.length ? left : g.verdict.gone; g.phase = 'done'; return; } // VB9: the last ones may fall together
  do g.k++; while (g.k < g.order.length && g.out.includes(g.order[g.k]));
  if (g.k < g.order.length) return Object.assign(g, { phase: 'judge', votes: {}, verdict: null });
  if (g.shed) { // VB15: hands are counted only when every card of the round has been judged
    const n = Object.fromEntries(left.map((u) => [u, -g.hands[u].length]));
    if (Object.values(n).includes(0) || g.round >= LONG) { g.winners = topOf(n); g.phase = 'done'; return; }
    return deal(g, rng);
  }
  if (g.round < ROUNDS) return deal(g, rng);
  g.winners = topOf(Object.fromEntries(left.map((u) => [u, (g.lives?.[u] ?? 0) * 100 + g.fooled[u] + g.caught[u]]))); // VB10
  g.phase = 'done';
}

export function apply(g, u, act, rng = Math.random) {
  if (g.tl) return TL.apply(g, u, act);
  if (g.phase === 'done' || g.out.includes(u)) fail('Bạn không còn trong ván');
  if (g.phase === 'paint') {
    const ink = act?.ink ?? '';
    if (act?.kind !== 'put' || act.round !== g.round) fail('Vòng này đã qua');
    if (!g.hands[u][act.i]) fail('Chọn một lá trên tay');
    if (typeof ink !== 'string' || ink.length > INK || (ink && !OK.test(ink))) fail('Nét vẽ không hợp lệ');
    place(g, u, act.i, ink);
    openCards(g);
    return { g, text: null };
  }
  if (g.phase !== 'judge' || act?.kind !== 'vote' || act.round !== g.round || act.k !== g.k) fail('Lá này đã xong');
  if (!judges(g).includes(u)) fail('Không tự xét lá của mình');
  if (g.votes[u]) fail('Bạn đã chọn rồi');
  g.votes[u] = act.doubt ? 'doubt' : 'trust';
  if (waitingOn(g).length) return { g, text: null };
  return { g, by: g.order[g.k], text: settle(g, rng) };
}

export function timeout(g, rng = Math.random) { // VB11
  if (g.tl) return TL.timeout(g);
  if (g.phase === 'paint') {
    for (const u of waitingOn(g)) { const real = g.hands[u].findIndex((c) => c.v === g.target); place(g, u, real < 0 ? 0 : real, ''); }
    openCards(g);
    return { g, text: null };
  }
  if (g.phase === 'judge') { for (const u of waitingOn(g)) g.votes[u] = 'trust'; return { g, by: g.order[g.k], text: settle(g, rng) }; }
  next(g, rng);
  return { g, text: null };
}

export const end = (g) => g.tl ? TL.end(g) : (g.phase === 'done' ? { winners: g.winners, losers: g.seats.filter((u) => !g.winners.includes(u)), text: g.shed ? (g.hands[g.winners[0]].length ? `Ít bài nhất: còn ${g.hands[g.winners[0]].length} lá` : 'Hết bài trước') : g.winners.length > 1 ? 'Cùng trụ tới cuối' : 'Trụ tới cuối cùng' } : null);

export function view(g, u) {
  if (g.tl) return TL.view(g, u);
  const u0 = g.order[g.k], open = g.phase === 'judge' || g.phase === 'show';
  return {
    phase: g.phase, round: g.round, rounds: g.shed ? null : ROUNDS, strict: !!g.strict, counts: g.shed ? Object.fromEntries(g.seats.map((u) => [u, g.hands[u].length])) : null, target: g.target, seats: g.seats, out: g.out, lives: g.lives, traps: g.traps && trapView(g.traps), fooled: g.fooled, caught: g.caught,
    done: g.phase === 'paint' ? Object.keys(g.put) : open ? Object.keys(g.votes) : [], order: g.order, k: g.k,
    card: open ? { u: u0, bits: g.put[u0].bits } : null, verdict: g.verdict,
    hand: (u && g.hands[u]) || null, mine: g.phase === 'paint' && u && g.put[u] ? g.put[u].i : null, vote: (u && g.votes[u]) || null,
  };
}
