// Hoa và đầu lâu, HD1-HD9 in docs/fun-rules.md (Skull / Skull & Roses). A card is 'F' (flower) or 'S' (skull).
import { shuffle, pick, fail } from '../fun/util.js';

export const id = 'skull', name = 'Hoa và đầu lâu', MIN = 3, MAX = 6, NEED = 2;
const cur = (g) => g.seats[g.turn];
export const alive = (g) => g.seats.filter((u) => g.own[u].length);
const total = (g) => alive(g).reduce((n, u) => n + g.stack[u].length, 0);
const rest = (g, u) => { const h = [...g.own[u]]; for (const c of g.stack[u]) h.splice(h.indexOf(c), 1); return h; };
const over = (g) => alive(g).length < 2 || Object.values(g.wins).some((n) => n >= NEED);
function next(g, ok) { do g.turn = (g.turn + 1) % g.seats.length; while (!ok(cur(g))); }

function round(g) {
  Object.assign(g, { phase: 'first', stack: Object.fromEntries(g.seats.map((u) => [u, []])), bid: null, bids: {}, passed: [], up: {} });
}
export function create(seats) {
  const g = { seats: [...seats], own: Object.fromEntries(seats.map((u) => [u, ['F', 'F', 'F', 'S']])), wins: Object.fromEntries(seats.map((u) => [u, 0])), turn: 0, last: null, no: 1 };
  round(g);
  return g;
}
export const waitingOn = (g) => (over(g) ? [] : g.phase === 'first' ? alive(g).filter((u) => !g.stack[u].length) : [cur(g)]);

const flipped = (g) => Object.values(g.up).reduce((n, k) => n + k, 0);
function flip(g, u) { g.up[u] = (g.up[u] ?? 0) + 1; return g.stack[u].at(-g.up[u]); } // from the top down
function closeRound(g, ok, skull) {
  g.last = { by: g.bid.u, n: g.bid.n, ok, skull, shown: Object.fromEntries(Object.entries(g.up).map(([u, k]) => [u, g.stack[u].slice(-k).reverse()])) };
  if (ok) g.wins[g.bid.u]++;
}
function loseCard(g, u, card, skull) { // HD7, HD8
  g.own[u].splice(g.own[u].indexOf(card), 1);
  g.last.out = !g.own[u].length;
  g.turn = g.seats.indexOf(u);
  if (over(g)) return;
  if (g.last.out) { if (skull !== u) g.turn = g.seats.indexOf(skull); else next(g, (x) => g.own[x].length); }
  g.no++; round(g);
}
// Turns up the challenger's own cards, then waits for him to point at other stacks. Returns the log text.
function reveal(g, rng, who) {
  const u = g.bid.u, own = who === u;
  const c = flip(g, who);
  if (c === 'S') {
    closeRound(g, false, who);
    if (own && g.own[u].length > 1) { g.phase = 'lose'; g.turn = g.seats.indexOf(u); return 'lật trúng đầu lâu của chính mình'; }
    loseCard(g, u, own ? 'S' : pick(g.own[u], rng), who);
    return `lật trúng đầu lâu${g.last.out ? ', mất lá cuối và bị loại' : ', mất một lá'}`;
  }
  if (flipped(g) === g.bid.n) {
    closeRound(g, true, null);
    g.turn = g.seats.indexOf(u);
    if (!over(g)) { g.no++; round(g); }
    return `lật đủ ${g.last.n} bông hoa, thắng thử thách`;
  }
  if (g.up[u] < g.stack[u].length) return reveal(g, rng, u);
  return own ? 'bắt đầu lật' : 'lật được một bông hoa';
}
function challenge(g, rng) { g.phase = 'flip'; g.turn = g.seats.indexOf(g.bid.u); return reveal(g, rng, g.bid.u); }

export function apply(g, u, act, rng) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  const k = act?.kind;
  if (k === 'put' && (g.phase === 'first' || g.phase === 'put')) {
    if (!rest(g, u).includes(act.c)) fail('Bạn không còn lá đó');
    g.stack[u].push(act.c);
    if (g.phase === 'first') { if (!waitingOn(g).length) g.phase = 'put'; } else next(g, (x) => g.own[x].length);
    return { g, text: 'úp một lá' };
  }
  if (k === 'bid' && (g.phase === 'put' || g.phase === 'bid')) {
    if (!Number.isInteger(act.n) || act.n <= (g.bid?.n ?? 0) || act.n > total(g)) fail('Phải hô cao hơn và không quá số lá trên bàn');
    g.bid = { u, n: act.n }; g.bids[u] = act.n; g.phase = 'bid';
    if (act.n === total(g)) return { g, text: `hô ${act.n} lá, hết số lá trên bàn. ${cap(challenge(g, rng))}` }; // HD5
    next(g, (x) => g.own[x].length && !g.passed.includes(x));
    return { g, text: `hô lật ${act.n} lá` };
  }
  if (k === 'pass' && g.phase === 'bid') {
    g.passed.push(u);
    if (g.passed.length < alive(g).length - 1) { next(g, (x) => g.own[x].length && !g.passed.includes(x)); return { g, text: 'bỏ' }; }
    const by = g.bid.u;
    return { g, by, text: challenge(g, rng) };
  }
  if (k === 'flip' && g.phase === 'flip') {
    if (act.u === u || !(g.stack[act.u]?.length > (g.up[act.u] ?? 0))) fail('Chồng đó không còn lá để lật');
    return { g, text: reveal(g, rng, act.u) };
  }
  if (k === 'lose' && g.phase === 'lose') {
    if (!g.own[u].includes(act.c)) fail('Bạn không có lá đó');
    loseCard(g, u, act.c, u);
    return { g, text: 'bỏ một lá, không ai biết lá gì' };
  }
  return fail('Không làm được lúc này');
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export function timeout(g, rng) {
  const u = waitingOn(g)[0];
  if (g.phase === 'first') { let r; for (const x of waitingOn(g)) r = apply(g, x, { kind: 'put', c: pick(rest(g, x), rng) }, rng); return r; }
  if (g.phase === 'put') return apply(g, u, rest(g, u).length ? { kind: 'put', c: pick(rest(g, u), rng) } : { kind: 'bid', n: 1 }, rng);
  if (g.phase === 'bid') return apply(g, u, { kind: 'pass' }, rng);
  if (g.phase === 'lose') return apply(g, u, { kind: 'lose', c: pick(g.own[u], rng) }, rng);
  return apply(g, u, { kind: 'flip', u: pick(g.seats.filter((x) => x !== u && g.stack[x].length > (g.up[x] ?? 0)), rng) }, rng);
}
export function end(g) {
  if (!over(g)) return null;
  const w = g.seats.find((u) => g.wins[u] >= NEED) ?? alive(g)[0];
  return { winners: [w], losers: g.seats.filter((u) => u !== w), text: g.wins[w] >= NEED ? 'Thắng hai thử thách' : 'Người cuối cùng còn bài' };
}
export const view = (g, u) => ({
  seats: g.seats, phase: g.phase, no: g.no, turn: g.phase === 'first' ? null : cur(g), wins: g.wins, counts: Object.fromEntries(g.seats.map((x) => [x, g.own[x].length])),
  down: Object.fromEntries(g.seats.map((x) => [x, g.stack[x].length])), up: Object.fromEntries(Object.entries(g.up).map(([x, k]) => [x, g.stack[x].slice(-k).reverse()])),
  bid: g.bid, bids: g.bids, passed: g.passed, total: total(g), last: g.last, hand: g.own[u] ? rest(g, u) : null, own: g.own[u] ?? null, mine: g.stack[u] ?? null, over: over(g),
});
