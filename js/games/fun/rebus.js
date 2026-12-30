// Nhìn hình đoán chữ, CH1-CH3 and CH5 in docs/fun-rules.md: a few drawings stand for a saying.
import { shuffle, fold } from './util.js';
import { makeRace } from './wordrace.js';
import { REBUS } from './puzzles.js';

export const id = 'rebus', name = 'Nhìn hình đoán chữ', MIN = 1, MAX = 16;
export const hint = true; // the host's clock sets g.hinted halfway through a question (CH5)
export const norm = (s) => fold(String(s ?? '').slice(0, 100).replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' '));

const race = makeRace({
  build: (_opts, rng) => shuffle(REBUS, rng).slice(0, 20).map(([pics, answer, kind, also = []]) => ({ pics, answer, kind, right: [answer, ...also].map(norm) })),
  right: (q, act) => q.right.includes(norm(act.text)),
  shown: (q, g) => ({ pics: q.pics, kind: q.kind, sizes: q.answer.split(' ').map((w) => [...w].length), first: g.hinted ? q.answer.split(' ').map((w) => [...w][0]) : null }),
  key: (q) => ({ text: q.answer }),
});
export const { roundClock, realtime, clockKey, QUESTIONS, SECONDS, RULES, stop, waitingOn, create, apply, timeout, end, view } = race;
