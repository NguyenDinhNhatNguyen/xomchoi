// Đố vui, DV1-DV5 in docs/fun-rules.md. Everyone answers the same question at once.
import { fail, shuffle, topOf } from './util.js';
import { QUIZ } from './wordbank.js';

export const id = 'quiz', name = 'Đố vui', MIN = 1, MAX = 16;
export const QUESTIONS = [5, 10, 15, 20];
export const roundClock = true;
export const clockKey = (g) => g.at;

// DV4: a host's own question is one line "câu hỏi | đúng | sai | sai | sai" (one to three wrong answers).
export function parseCustom(lines) {
  return (lines ?? []).map((l) => String(l).split('|').map((x) => x.trim()).filter(Boolean)).filter((p) => p.length >= 3 && p.length <= 5).map((p) => p.slice(0, 5));
}

export function create(seats, opts, rng) {
  const n = QUESTIONS.includes(Number(opts.rounds)) ? Number(opts.rounds) : 10;
  const own = shuffle(parseCustom(opts.questions), rng);
  const pool = [...own, ...shuffle(QUIZ, rng)].slice(0, n);
  const qs = pool.map(([q, ok, ...wrong]) => { const a = shuffle([ok, ...wrong], rng); return { q, a, ok: a.indexOf(ok) }; });
  return { seats: [...seats], qs, at: 0, answers: {}, order: [], scores: Object.fromEntries(seats.map((u) => [u, 0])), last: null };
}
const done = (g) => g.at >= g.qs.length;
export const waitingOn = (g) => (done(g) ? [] : g.seats.filter((u) => g.answers[u] == null));

// DV3: a right answer scores 10, the first right answer 5 more.
function close(g) {
  const q = g.qs[g.at], right = g.order.filter((u) => g.answers[u] === q.ok);
  right.forEach((u, i) => { g.scores[u] += 10 + (i === 0 ? 5 : 0); });
  g.last = { q: q.q, a: q.a, ok: q.ok, picks: { ...g.answers }, first: right[0] ?? null };
  g.at++;
  g.answers = {};
  g.order = [];
}

export function apply(g, u, act) {
  if (done(g) || g.answers[u] != null) fail('Bạn đã trả lời câu này');
  const i = Number(act?.i);
  if (act?.kind !== 'answer' || !(i >= 0 && i < g.qs[g.at].a.length)) fail('Chọn một đáp án');
  g.answers[u] = i;
  g.order.push(u);
  if (!waitingOn(g).length) close(g);
  return { g, text: null };
}

export function timeout(g) { close(g); return { g, text: 'hết giờ' }; }

export function end(g) {
  if (!done(g)) return null;
  const winners = topOf(g.scores);
  return { winners, losers: g.seats.filter((u) => !winners.includes(u)), text: `${g.scores[winners[0]]} điểm` };
}

// DV5: only bots get the right answer in their view; they still answer right only as often as their level says.
export function view(g, u) {
  const q = g.qs[g.at];
  return {
    at: g.at, total: g.qs.length, q: q ? { q: q.q, a: q.a } : null, answered: Object.keys(g.answers), mine: u ? g.answers[u] ?? null : null,
    last: g.last, scores: g.scores, key: q && String(u).startsWith('bot_') ? q.ok : null,
  };
}
