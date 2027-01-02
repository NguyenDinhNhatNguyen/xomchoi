// Tiến lên vẽ bài, TV1-TV9 in docs/fun-rules.md: southern Tiến lên where a card may be repainted before it is played.
// The Tiến lên engine plays the cards as they are claimed; this file remembers what they really are.
import * as T from '../deck/tienlen.js';
import { deck, rank, suit } from '../deck/cards.js';
import { fail } from './util.js';
import { OK } from './relay.js';
import { raster, toText } from './forge-art.js';

export const PAINTS = 2, INKS = 7000, CHECK = 12, SHOW = 7; // INKS: one message carries the ink of both cards
export const FACE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 2]; // rank in Tiến lên -> number in forge-art
export const clockKey = (g) => `${g.phase}.${g.n}`;
export const clockSec = (g) => ({ check: CHECK, show: SHOW })[g.phase] ?? null;

const others = (g) => g.seats.filter((u) => u !== g.play.by);
const sort = (a) => a.sort((x, y) => x - y);
const go = (g, phase) => { g.phase = phase; g.n++; };

export function create(seats, rng) { // TV1: a hand that wins on the deal is dealt again, nobody has painted yet
  const size = Math.min(13, Math.floor(52 / seats.length));
  let base;
  do { const d = deck(rng); base = T.create(seats, { hands: Object.fromEntries(seats.map((u, i) => [u, sort(d.slice(i * size, (i + 1) * size))])) }, rng); } while (base.winner);
  const zero = () => Object.fromEntries(seats.map((u) => [u, 0]));
  return { tl: true, seats: [...seats], base, before: null, table: null, play: null, votes: {}, verdict: null, seeds: Array.from({ length: 52 }, () => Math.floor(rng() * 1e6)), fooled: zero(), caught: zero(), phase: 'play', n: 0 };
}

export const waitingOn = (g) => (g.phase === 'play' ? [g.base.turn] : g.phase === 'check' ? others(g).filter((u) => !g.votes[u]) : []);

function playCards(g, u, act) { // TV2-TV4
  const cards = act.cards, paint = act.paint ?? [], hand = g.base.hands[u];
  if (!Array.isArray(cards) || !cards.length || new Set(cards).size !== cards.length || !cards.every((c) => hand.includes(c))) fail('Bạn không có những lá này');
  if (!Array.isArray(paint) || paint.length > PAINTS) fail(`Mỗi lượt sửa nhiều nhất ${PAINTS} lá`);
  if (new Set(paint.map((p) => p?.c)).size !== paint.length || !paint.every((p) => p && cards.includes(p.c) && Number.isInteger(p.as) && p.as >= 0 && p.as <= 12 && typeof p.ink === 'string' && (!p.ink || OK.test(p.ink)))) fail('Nét vẽ không hợp lệ');
  if (paint.reduce((n, p) => n + p.ink.length, 0) > INKS) fail('Vẽ nhiều nét quá, bớt lại một chút');
  const of = (c) => paint.find((p) => p.c === c), claim = (c) => (of(c)?.as ?? rank(c)) * 4 + suit(c);
  const claims = cards.map(claim), must = g.base.mustPlay;
  if (new Set(claims).size !== claims.length) fail('Hai lá trong bộ trùng cả số lẫn chất');
  if (must != null && claim(must) !== must) fail('Lá bắt buộc của nước đầu không được sửa số');
  const rest = hand.filter((c) => !cards.includes(c)), copy = structuredClone(g.base);
  copy.hands[u] = [...claims, ...rest.map(() => -1)];
  const r = T.apply(copy, u, { kind: 'play', cards: claims });
  r.g.hands[u] = rest;
  Object.assign(g, { before: { base: g.base, table: g.table }, base: r.g, votes: {}, verdict: null });
  g.play = { by: u, real: cards, claims };
  g.table = { by: u, cards: cards.map((c, i) => ({ c: claims[i], bits: toText(raster({ v: FACE[rank(c)], s: g.seeds[c] }, of(c)?.ink ?? '')) })).sort((a, b) => a.c - b.c) };
  go(g, 'check');
  return r.text;
}

const fakes = (g) => g.play.real.filter((c, i) => c !== g.play.claims[i]).length;
function give(g, from, to) { // TV6: the smallest card changes hands; giving the last one away is going out
  const c = g.base.hands[from].shift();
  if (c == null) return false;
  g.base.hands[to].push(c); sort(g.base.hands[to]);
  if (!g.base.hands[from].length) g.base.winner = from;
  return true;
}

function call(g, who) { // TV5, TV6: the first call stops the table
  const u = g.play.by, fake = fakes(g) > 0, shown = g.play.real.map((c, i) => ({ c, as: g.play.claims[i], s: g.seeds[c], bits: g.table.cards.find((x) => x.c === g.play.claims[i]).bits }));
  if (fake) {
    const b = g.before.base;
    g.caught[who]++;
    if (b.lead && b.lead.by !== u) { g.base = T.apply(b, u, { kind: 'pass' }).g; g.table = g.base.lead ? g.before.table : null; } else {
      g.base = Object.assign(structuredClone(b), { lead: null, passed: [], mustPlay: null, turn: g.seats[(g.seats.indexOf(u) + 1) % g.seats.length] });
      g.table = null;
    }
  }
  const gave = give(g, fake ? who : u, fake ? u : who);
  g.verdict = { u, who, real: !fake, cards: shown, gave };
  g.before = null;
  go(g, 'show');
  return fake ? 'bị bắt quả tang, cầm bài về' : 'đánh thật, bị bắt nhầm';
}

function settleTurn(g) {
  if (!g.base.lead) g.table = null;
  go(g, g.base.winner ? 'done' : 'play');
}
function passed(g) { if (fakes(g)) g.fooled[g.play.by]++; g.before = null; settleTurn(g); }

export function apply(g, u, act) {
  if (act?.n !== g.n) fail('Lượt này đã qua');
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  if (g.phase === 'play') {
    if (act.kind === 'play') return { g, text: playCards(g, u, act) };
    if (act.kind !== 'pass') fail('Không hiểu thao tác này');
    const r = T.apply(g.base, u, { kind: 'pass' });
    g.base = r.g;
    settleTurn(g);
    return { g, text: r.text };
  }
  if (act.kind !== 'vote') fail('Hãy bấm Tin hoặc Bắt');
  if (act.doubt) return { g, by: g.play.by, text: call(g, u) };
  g.votes[u] = 'trust';
  if (!waitingOn(g).length) passed(g);
  return { g, text: null };
}

export function timeout(g) { // TV8
  if (g.phase === 'play') {
    const u = g.base.turn, b = g.base;
    return apply(g, u, b.lead && b.lead.by !== u ? { kind: 'pass', n: g.n } : { kind: 'play', n: g.n, cards: [b.mustPlay ?? b.hands[u][0]] });
  }
  if (g.phase === 'check') passed(g); else settleTurn(g);
  return { g, text: null };
}

export const end = (g) => (g.phase === 'done' ? { winners: [g.base.winner], losers: g.seats.filter((u) => u !== g.base.winner), text: 'Hết bài trước' } : null);

export function view(g, u) {
  const b = g.base;
  return {
    tl: true, phase: g.phase, n: g.n, seats: g.seats, turn: g.phase === 'play' ? b.turn : null, passed: b.passed, lead: b.lead && { cards: b.lead.cards, by: b.lead.by, type: b.lead.type, n: b.lead.n, key: b.lead.key },
    counts: Object.fromEntries(g.seats.map((x) => [x, b.hands[x].length])), table: g.table, done: g.phase === 'check' ? Object.keys(g.votes) : [], verdict: g.phase === 'show' ? g.verdict : null, fooled: g.fooled, caught: g.caught,
    hand: u && b.hands[u] ? b.hands[u].map((c) => ({ c, s: g.seeds[c] })) : null, mustPlay: u && u === b.turn ? b.mustPlay : null,
  };
}
