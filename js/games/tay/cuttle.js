// Đấu bài 21, DB1-DB13 in docs/fun-rules.md (Cuttle).
import { shuffle, pick, fail } from '../fun/util.js';
import { suit, label } from '../deck/cards.js';
import { val, eq } from './lib.js';

export const id = 'cuttle', name = 'Đấu bài 21', MIN = 2, MAX = 2;
export const RULES = [['rnd4', 'Lá 4 bỏ hai lá ngẫu nhiên', false], ['slow9', 'Lá bị số 9 trả về phải chờ một lượt', false]]; // DB12
export const GOALS = [21, 14, 10, 7, 5];
const foe = (g, u) => g.seats.find((x) => x !== u);
export const score = (g, u) => g.points[u].reduce((n, p) => n + val(p.c), 0);
export const goal = (g, u) => GOALS[g.perms[u].filter((c) => val(c) === 13).length];
export const ONE = { 1: 'bỏ mọi lá điểm trên bàn', 2: 'bỏ một lá hiệu ứng', 3: 'nhặt một lá đã bỏ', 4: 'đối thủ bỏ 2 lá', 5: 'rút 2 lá', 6: 'bỏ mọi lá hiệu ứng', 7: 'rút một lá và đánh ngay', 9: 'trả một lá hiệu ứng về tay' };

export function create(seats, opts, rng) {
  const d = shuffle(Array.from({ length: 52 }, (_, i) => i), rng), [a, b] = seats, e = () => ({ [a]: [], [b]: [] });
  return { rules: opts?.rules ?? {}, seats: [...seats], hands: { [a]: d.splice(0, 5), [b]: d.splice(0, 6) }, points: e(), perms: e(), frozen: e(), scrap: [], deck: d, turn: 0, phase: 'play', stack: null, seven: null, passes: 0, won: null, last: null };
}
const cur = (g) => g.seats[g.turn];
export const waitingOn = (g) => (g.won ? [] : g.phase === 'counter' ? [g.stack.ask] : g.phase === 'four' ? [foe(g, cur(g))] : [cur(g)]);

// DB9: the permanent cards of the other side that a 2, 9 or J may point at
export function aims(g, u) {
  const o = foe(g, u), queens = g.perms[o].filter((c) => val(c) === 12);
  return queens.length ? queens : [...g.perms[o], ...g.points[o].filter((p) => p.jacks.length).map((p) => p.jacks.at(-1))];
}
export function movesOf(g, u, c) {
  const v = val(c), o = foe(g, u), out = [], shield = g.perms[o].some((x) => val(x) === 12);
  if (g.phase === 'play' && g.frozen[u].includes(c)) return out;
  if (v <= 10) {
    out.push({ kind: 'point', c });
    for (const p of g.points[o]) if (v > val(p.c) || (v === val(p.c) && rankSuit(c) > rankSuit(p.c))) out.push({ kind: 'scuttle', c, t: p.c });
  }
  if ([8, 12, 13].includes(v)) out.push({ kind: 'perm', c });
  if (v === 11) {
    if (!shield) for (const p of g.points[o]) out.push({ kind: 'jack', c, t: p.c });
    if (g.phase === 'seven' && !out.length) for (const p of g.points[u]) out.push({ kind: 'jack', c, t: p.c });
  }
  if (v === 1 || v === 6 || (v === 4 && g.hands[o].length) || ((v === 5 || v === 7) && g.deck.length)) out.push({ kind: 'one', c });
  if (v === 2 || v === 9) for (const t of aims(g, u)) out.push({ kind: 'one', c, t });
  if (v === 3) for (const t of g.scrap) out.push({ kind: 'one', c, t });
  return out;
}
const rankSuit = (c) => [3, 0, 1, 2][suit(c)]; // clubs < diamonds < hearts < spades
export function moves(g, u) {
  if (g.phase === 'seven') return movesOf(g, u, g.seven);
  return [...g.hands[u].flatMap((c) => movesOf(g, u, c)), { kind: g.deck.length ? 'draw' : 'pass' }];
}
function drop(g, p) { g.scrap.push(p.c, ...p.jacks); }
// Takes a permanent card off the table wherever it lies; a point card under a jack goes back
function lift(g, c) {
  for (const u of g.seats) {
    if (g.perms[u].includes(c)) { g.perms[u].splice(g.perms[u].indexOf(c), 1); return u; }
    const i = g.points[u].findIndex((p) => p.jacks.at(-1) === c);
    if (i >= 0) { const [p] = g.points[u].splice(i, 1); p.jacks.pop(); g.points[foe(g, u)].push(p); return u; }
  }
  return fail('Lá đó không còn trên bàn');
}
function pass(g) { // the turn goes over
  const u = cur(g);
  g.frozen[u] = [];
  for (const x of [u, foe(g, u)]) if (!g.won && score(g, x) >= goal(g, x)) g.won = { u: x };
  g.phase = 'play'; g.stack = null; g.turn = 1 - g.turn;
}
// Must the other player be asked for a 2? Always, unless the table already shows he has none (DB6)
function canAsk(g, u) {
  if (g.stack.top && val(g.stack.top) === 2 && g.perms[foe(g, u)].some((c) => val(c) === 12)) return false; // DB9
  if (g.perms[foe(g, u)].some((c) => val(c) === 8)) return g.hands[u].some((c) => val(c) === 2);
  return g.hands[u].length > 0 && g.scrap.filter((c) => val(c) === 2).length + g.stack.twos.length < 4;
}
function resolve(g, rng) {
  const { u, c, t, twos } = g.stack, o = foe(g, u);
  g.scrap.push(...twos);
  if (twos.length % 2) { g.scrap.push(c); pass(g); return 'bị chặn bằng lá 2'; }
  const v = val(c);
  let text = ONE[v];
  if (v === 1) for (const x of g.seats) for (const p of g.points[x].splice(0)) drop(g, p);
  if (v === 2) { lift(g, t); g.scrap.push(t); text = `bỏ ${label(t)}`; }
  if (v === 3) { g.scrap.splice(g.scrap.indexOf(t), 1); g.hands[u].push(t); text = `nhặt lại ${label(t)}`; }
  if (v === 5) g.hands[u].push(...g.deck.splice(0, 2));
  if (v === 6) for (const x of g.seats) { g.scrap.push(...g.perms[x].splice(0)); for (const p of [...g.points[x]]) while (p.jacks.length && g.points[x].includes(p)) unjack(g, x, p); }
  if (v === 9) { const w = lift(g, t); g.hands[w].push(t); if (g.rules.slow9) g.frozen[w].push(t); text = `trả ${label(t)} về tay`; }
  g.scrap.push(c);
  if (v === 4) {
    if (g.rules.rnd4 || g.hands[o].length <= 2) { const cs = shuffle(g.hands[o], rng).slice(0, 2); g.hands[o] = g.hands[o].filter((x) => !cs.includes(x)); g.scrap.push(...cs); text = `đối thủ bỏ ${cs.map(label).join(', ')}`; } else { g.phase = 'four'; g.stack = null; return text; }
  }
  if (v === 7) {
    g.seven = g.deck.shift(); g.phase = 'seven'; g.stack = null;
    if (movesOf(g, u, g.seven).length) return `rút được ${label(g.seven)}, phải đánh ngay`;
    g.scrap.push(g.seven); text = `rút ${label(g.seven)} nhưng không đánh được nên bỏ`; g.seven = null;
  }
  pass(g);
  return text;
}
// DB8: a 6 takes every jack off, so the point card returns to whoever played it first
function unjack(g, x, p) {
  const odd = p.jacks.length % 2;
  g.scrap.push(...p.jacks.splice(0));
  if (odd) { g.points[x].splice(g.points[x].indexOf(p), 1); g.points[foe(g, x)].push(p); }
}
export function apply(g, u, act, rng) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  const o = foe(g, u);
  if (g.phase === 'counter') {
    const two = act?.kind === 'two' && act.c !== undefined && g.hands[u].includes(act.c) && val(act.c) === 2;
    if (!two && act?.kind !== 'ok') fail('Chặn bằng lá 2 hoặc để yên');
    if (!two) { const by = g.stack.u, cd = g.stack.c; return { g, by, text: `lá ${label(cd)}: ${resolve(g, rng)}` }; }
    g.hands[u].splice(g.hands[u].indexOf(act.c), 1);
    g.stack.twos.push(act.c); g.stack.top = act.c; g.stack.ask = o;
    if (canAsk(g, o)) return { g, text: `chặn bằng ${label(act.c)}` };
    const cd = g.stack.c;
    return { g, text: `chặn bằng ${label(act.c)}. Lá ${label(cd)} ${resolve(g, rng)}` };
  }
  if (g.phase === 'four') {
    const cs = act?.cards;
    if (act?.kind !== 'drop' || !Array.isArray(cs) || cs.length !== 2 || cs[0] === cs[1] || cs.some((c) => !g.hands[u].includes(c))) fail('Chọn đúng 2 lá để bỏ');
    g.hands[u] = g.hands[u].filter((c) => !cs.includes(c)); g.scrap.push(...cs);
    pass(g);
    return { g, text: `bỏ ${cs.map(label).join(', ')}` };
  }
  const m = moves(g, u).find((x) => eq(x, { kind: act?.kind, c: act?.c, t: act?.t }));
  if (!m) fail('Không đánh được như vậy');
  if (m.kind === 'pass') {
    g.passes++;
    if (g.passes >= 3) g.won = { u: null }; // DB11
    pass(g);
    return { g, text: 'bỏ lượt vì hết chồng bài' };
  }
  g.passes = 0;
  if (m.kind === 'draw') { g.hands[u].push(g.deck.shift()); pass(g); return { g, text: 'rút một lá' }; }
  if (g.phase === 'seven') g.seven = null; else g.hands[u].splice(g.hands[u].indexOf(m.c), 1);
  g.last = { u, ...m };
  if (m.kind === 'point') { g.points[u].push({ c: m.c, jacks: [] }); pass(g); return { g, text: `đặt ${label(m.c)} làm điểm` }; }
  if (m.kind === 'perm') { g.perms[u].push(m.c); pass(g); return { g, text: `đặt ${label(m.c)}: ${{ 8: 'xem bài đối thủ', 12: 'che chở bài của mình', 13: `chỉ cần ${goal(g, u)} điểm` }[val(m.c)]}` }; }
  if (m.kind === 'scuttle') { drop(g, g.points[o].splice(g.points[o].findIndex((p) => p.c === m.t), 1)[0]); g.scrap.push(m.c); pass(g); return { g, text: `dùng ${label(m.c)} phá ${label(m.t)}` }; }
  if (m.kind === 'jack') {
    const from = g.points[o].some((p) => p.c === m.t) ? o : u, [p] = g.points[from].splice(g.points[from].findIndex((x) => x.c === m.t), 1);
    p.jacks.push(m.c); g.points[foe(g, from)].push(p); pass(g);
    return { g, text: from === o ? `dùng ${label(m.c)} cướp ${label(m.t)}` : `phải dùng ${label(m.c)} đưa ${label(m.t)} cho đối thủ` };
  }
  g.stack = { u, c: m.c, t: m.t, twos: [], top: m.c, ask: o };
  g.phase = 'counter';
  const text = `đánh ${label(m.c)}${m.t !== undefined ? ` nhắm ${label(m.t)}` : ''}: ${ONE[val(m.c)]}`;
  if (canAsk(g, o)) return { g, text };
  return { g, text: `đánh ${label(m.c)}: ${resolve(g, rng)}` };
}
export function timeout(g, rng) {
  const u = waitingOn(g)[0];
  if (g.phase === 'counter') return apply(g, u, { kind: 'ok' }, rng);
  if (g.phase === 'four') return apply(g, u, { kind: 'drop', cards: g.hands[u].slice(0, 2) }, rng);
  return apply(g, u, g.phase === 'seven' ? pick(moves(g, u), rng) : moves(g, u).at(-1), rng);
}
export function end(g) {
  if (!g.won) return null;
  const w = g.won.u;
  return w ? { winners: [w], losers: [foe(g, w)], text: `${score(g, w)} điểm, cần ${goal(g, w)}` } : { winners: [], losers: [], text: 'Hòa vì hết bài' };
}
export function view(g, u) {
  const o = u && foe(g, u), glasses = o && g.perms[u]?.some((c) => val(c) === 8), wait = u && waitingOn(g).includes(u);
  return {
    seats: g.seats, hand: g.hands[u] ?? null, foeHand: glasses ? g.hands[o] : null, counts: Object.fromEntries(g.seats.map((x) => [x, g.hands[x].length])), points: g.points, perms: g.perms, frozen: g.frozen,
    scrap: g.scrap, deck: g.deck.length, turn: cur(g), phase: g.phase, stack: g.stack, seven: g.seven, scores: Object.fromEntries(g.seats.map((x) => [x, score(g, x)])), goals: Object.fromEntries(g.seats.map((x) => [x, goal(g, x)])),
    last: g.last, moves: wait && ['play', 'seven'].includes(g.phase) ? moves(g, u) : [], over: !!g.won,
  };
}
