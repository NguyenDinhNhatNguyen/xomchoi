// Ai dễ... nhất, AD1-AD3 in docs/fun-rules.md.
import { WHO } from './content.js';
import { shuffle, fail, pick } from './util.js';

export const id = 'whomost', name = 'Ai dễ... nhất', MIN = 3, MAX = 16;
export const ROUNDS = [5, 8, 12];

export function create(seats, opts, rng) {
  const n = ROUNDS.includes(Number(opts.rounds)) ? Number(opts.rounds) : 8;
  return { seats: [...seats], questions: shuffle(WHO, rng).slice(0, n), q: 0, votes: {}, results: [] };
}
const done = (g) => g.q >= g.questions.length;
export const waitingOn = (g) => (done(g) ? [] : g.seats.filter((u) => !(u in g.votes)));

function close(g) { // AD2
  const counts = {};
  for (const to of Object.values(g.votes)) counts[to] = (counts[to] ?? 0) + 1;
  g.results.push({ q: g.questions[g.q], counts });
  g.q++;
  g.votes = {};
  const best = Math.max(...Object.values(counts));
  return Object.keys(counts).filter((u) => counts[u] === best);
}

export function apply(g, u, act) {
  if (done(g) || u in g.votes) fail('Bạn đã bầu rồi');
  if (act?.kind !== 'vote' || !g.seats.includes(act.to)) fail('Chọn một người trong phòng');
  g.votes[u] = act.to;
  if (waitingOn(g).length) return { g, text: 'đã bầu' };
  close(g);
  return { g, text: 'đã bầu, công bố kết quả' };
}

export function timeout(g, rng) { // AD3
  for (const u of waitingOn(g)) g.votes[u] = pick(g.seats, rng);
  close(g);
  return { g, text: 'Hết giờ, máy bầu thay người chưa bầu' };
}

export const end = (g) => (done(g) ? { winners: [], losers: [], text: 'Hết câu hỏi' } : null);

export const view = (g) => ({
  question: done(g) ? null : g.questions[g.q], n: g.q + 1, total: g.questions.length, voted: Object.keys(g.votes), last: g.results.at(-1) ?? null, results: done(g) ? g.results : null,
});
