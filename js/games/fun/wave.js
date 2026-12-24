// Sóng não, SN1-SN5 in docs/fun-rules.md. One player sees a hidden spot on a scale and gives a clue; the rest guess it.
import { fail, shuffle, topOf } from './util.js';
import { PAIRS } from './wordbank.js';

export const id = 'wave', name = 'Sóng não', MIN = 3, MAX = 12, noBots = true;
export const roundClock = true;
export const clockKey = (g) => `${g.round}-${g.phase}`;

export function create(seats, opts, rng) {
  const pairs = shuffle(PAIRS, rng).slice(0, seats.length);
  return { seats: [...seats], pairs, round: 0, phase: 'clue', target: Math.floor(rng() * 101), clue: null, guesses: {}, scores: Object.fromEntries(seats.map((u) => [u, 0])), last: null, rngSeed: Math.floor(rng() * 1e9) };
}
const done = (g) => g.round >= g.seats.length;
const giver = (g) => g.seats[g.round];
export const waitingOn = (g) => (done(g) ? [] : g.phase === 'clue' ? [giver(g)] : g.seats.filter((u) => u !== giver(g) && g.guesses[u] == null));

// SN3: closer guesses score more.
export const pointsFor = (d) => (d <= 5 ? 4 : d <= 12 ? 3 : d <= 20 ? 2 : 0);

function close(g) {
  const pts = {};
  const guessers = g.seats.filter((u) => u !== giver(g));
  for (const u of guessers) pts[u] = g.guesses[u] == null ? 0 : pointsFor(Math.abs(g.guesses[u] - g.target));
  pts[giver(g)] = Math.round(guessers.reduce((s, u) => s + pts[u], 0) / guessers.length); // SN4
  for (const [u, p] of Object.entries(pts)) g.scores[u] += p;
  g.last = { pair: g.pairs[g.round], target: g.target, clue: g.clue, giver: giver(g), guesses: { ...g.guesses }, pts };
  g.round++;
  // a fresh hidden spot from the seed, so the state needs no rng between messages
  g.rngSeed = (g.rngSeed * 1103515245 + 12345) % 2147483648;
  g.target = g.rngSeed % 101;
  Object.assign(g, { phase: 'clue', clue: null, guesses: {} });
}

export function apply(g, u, act) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  if (g.phase === 'clue') {
    const clue = String(act?.clue ?? '').trim().slice(0, 40);
    if (act?.kind !== 'clue' || !clue) fail('Gõ một gợi ý');
    g.clue = clue;
    g.phase = 'guess';
    return { g, text: `gợi ý: ${clue}` };
  }
  const x = Number(act?.x);
  if (act?.kind !== 'guess' || !(x >= 0 && x <= 100)) fail('Chọn một vị trí từ 0 đến 100');
  g.guesses[u] = Math.round(x);
  if (!waitingOn(g).length) close(g);
  return { g, text: null };
}

export function timeout(g) {
  if (g.phase === 'clue') { g.clue = '(không có gợi ý)'; g.phase = 'guess'; return { g, text: 'hết giờ gợi ý' }; }
  close(g);
  return { g, text: 'hết giờ đoán' };
}

export function end(g) {
  if (!done(g)) return null;
  const winners = topOf(g.scores);
  return { winners, losers: g.seats.filter((u) => !winners.includes(u)), text: `${g.scores[winners[0]]} điểm` };
}

export function view(g, u) {
  const isGiver = !done(g) && u === giver(g);
  return {
    round: g.round, total: g.seats.length, pair: g.pairs[g.round] ?? null, phase: g.phase, giver: done(g) ? null : giver(g), clue: g.clue,
    target: isGiver ? g.target : null, guessed: Object.keys(g.guesses), mine: u ? g.guesses[u] ?? null : null, last: g.last, scores: g.scores,
  };
}
