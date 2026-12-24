// Hai thật một giả, HT1-HT4 in docs/fun-rules.md. No bots: they cannot write about themselves.
import { fail, pick, topOf } from './util.js';

export const id = 'twotruths', name = 'Hai thật một giả', MIN = 3, MAX = 12;
export const noBots = true;
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

export function create(seats) {
  return { seats: [...seats], phase: 'write', entries: {}, order: [], cur: 0, guesses: {}, scores: Object.fromEntries(seats.map((u) => [u, 0])), reveals: [] };
}
const author = (g) => g.order[g.cur];
const done = (g) => g.phase === 'done';
export function waitingOn(g) {
  if (g.phase === 'write') return g.seats.filter((u) => !(u in g.entries));
  if (g.phase === 'guess') return g.seats.filter((u) => u !== author(g) && !(u in g.guesses));
  return [];
}

function startGuessing(g) {
  g.order = g.seats.filter((u) => g.entries[u]);
  g.phase = g.order.length ? 'guess' : 'done';
}
function score(g) { // HT3
  const a = author(g), { fake } = g.entries[a];
  let wrong = 0;
  for (const [u, p] of Object.entries(g.guesses)) { if (p === fake) g.scores[u]++; else wrong++; }
  g.scores[a] += wrong;
  g.reveals.push({ author: a, lines: g.entries[a].lines, fake, picks: g.guesses });
  g.guesses = {};
  g.cur++;
  if (g.cur >= g.order.length) g.phase = 'done';
}

export function apply(g, u, act) {
  if (g.phase === 'write') {
    if (u in g.entries) fail('Bạn đã viết rồi');
    const lines = (act?.lines ?? []).map(clean), fake = Number(act?.fake);
    if (act?.kind !== 'write' || lines.length !== 3 || lines.some((l) => !l || l.length > 120) || ![0, 1, 2].includes(fake)) fail('Viết đủ 3 câu và chọn câu giả');
    g.entries[u] = { lines, fake };
    if (!waitingOn(g).length) startGuessing(g);
    return { g, text: 'đã viết xong' };
  }
  if (g.phase !== 'guess' || u === author(g) || u in g.guesses) fail('Chưa tới lượt bạn đoán');
  const p = Number(act?.pick);
  if (act?.kind !== 'guess' || ![0, 1, 2].includes(p)) fail('Chọn một câu');
  g.guesses[u] = p;
  if (!waitingOn(g).length) { score(g); return { g, text: 'đã đoán, lật câu giả' }; }
  return { g, text: 'đã đoán' };
}

export function timeout(g, rng) { // HT4
  if (g.phase === 'write') {
    for (const u of waitingOn(g)) g.entries[u] = null;
    startGuessing(g);
    return { g, text: 'Hết giờ viết, ai chưa viết thì bị bỏ qua' };
  }
  for (const u of waitingOn(g)) g.guesses[u] = pick([0, 1, 2], rng);
  score(g);
  return { g, text: 'Hết giờ đoán, máy đoán thay' };
}

export function end(g) {
  if (!done(g)) return null;
  const winners = topOf(g.scores);
  return { winners, losers: g.seats.filter((u) => !winners.includes(u)), text: `${g.scores[winners[0]]} điểm` };
}

export function view(g, u) {
  const a = g.phase === 'guess' ? author(g) : null;
  return {
    phase: g.phase, author: a, lines: a ? g.entries[a].lines : null, wrote: Object.keys(g.entries), guessed: Object.keys(g.guesses),
    scores: g.scores, last: g.reveals.at(-1) ?? null, mine: u ? g.entries[u] ?? null : null, n: g.cur + 1, total: g.order.length,
  };
}
