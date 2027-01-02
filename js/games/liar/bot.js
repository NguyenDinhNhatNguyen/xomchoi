// Ai là gián điệp bots (GD11-GD14 in docs/spy-rules.md). A bot judges only by its own word and what was said aloud,
// never by the host's knowledge of who the spy is.
import { PAIRS } from './words.js';
import CLUES from './clues.js';
import { norm as plain } from './liar.js';

const memo = (f) => { const m = new Map(); return (x) => { if (!m.has(x)) m.set(x, f(x)); return m.get(x); }; }; // the same few hundred clues are compared over and over
const norm = memo(plain);

const pick = (a, rng) => a[Math.floor(rng() * a.length)];
const VAGUE = ['cái này ai cũng biết', 'nhắc tới là nhớ liền', 'mình thấy quen lắm', 'gặp hoài ngoài đời', 'nghĩ tới là thấy vui', 'nhà mình cũng nói tới suốt'];
const STOP = new Set(['co', 'la', 'cai', 'con', 'cua', 'va', 'thi', 'rat', 'hay', 'nay', 'do', 'minh', 'no', 'mot', 'nhieu', 'khong', 'cho', 'de', 'o', 'khi', 'duoc', 'nguoi', 'ma', 'voi', 'tu', 'di', 'ta']);
const words = memo((t) => norm(t).split(/[^a-z0-9]+/).filter((x) => x && !STOP.has(x)));

// The pairs a word belongs to: [shared clues, this word's clues, the other word's clues].
export const known = (word) => PAIRS.flatMap(([a, b], i) => (!CLUES[i] ? [] : word === a ? [CLUES[i]] : word === b ? [[CLUES[i][0], CLUES[i][2], CLUES[i][1]]] : []));
const near = (text, clue) => {
  if (norm(text) === norm(clue)) return 1;
  const a = words(text), b = words(clue), n = a.filter((x) => b.includes(x)).length;
  return a.length && b.length ? Math.min(0.9, n / Math.min(3, b.length)) : 0;
};
const best = (text, list) => Math.max(0, ...list.map((c) => near(text, c)));

// How badly a clue fits my word: below 0 fits well, above 0 is suspicious.
export function oddness(word, text) {
  const k = known(word);
  if (!k.length) return 0; // a word typed by the host: no clue list, no opinion
  if (VAGUE.includes(text)) return 1;
  return Math.min(...k.map(([both, mine, other]) => {
    const own = best(text, mine), all = best(text, both), bad = best(text, other);
    if (own >= 0.5 && own >= bad) return -2;
    if (bad >= 0.5 && bad > all) return 3;
    return all >= 0.5 ? 0 : 0.6;
  }));
}

// Words a player without one thinks the others are talking about, best first.
export function guesses(said) {
  const score = PAIRS.flatMap(([a, b], i) => (CLUES[i] ? [[a, CLUES[i][1]], [b, CLUES[i][2]]].map(([w, own]) => [w, said.reduce((n, t) => n + Math.max(best(t, own) * 1.5, best(t, CLUES[i][0])), 0)]) : []));
  return score.filter(([, n]) => n > 0).sort((x, y) => y[1] - x[1]).map(([w]) => w);
}

// me: what privateFor gives this bot; said: [{ u, t }] in speaking order.
export function describe(me, said, rng = Math.random) {
  const used = new Set(said.map((x) => norm(x.t))), fresh = (l) => l.filter((c) => !used.has(norm(c)));
  const word = me.word ?? (said.length ? guessFor(said, 'medium', rng) : null), k = word ? known(word) : [];
  if (k.length) {
    const [both, mine] = pick(k, rng), a = fresh(both), b = fresh(mine);
    const safe = me.word ? rng() < 0.45 : rng() < 0.85; // a clue that fits both words gives less away
    const from = (safe ? a : b).length ? (safe ? a : b) : [...a, ...b];
    if (from.length) return pick(from, rng);
  }
  return pick(fresh(VAGUE).length ? fresh(VAGUE) : VAGUE, rng);
}

export function voteFor(u, me, said, options, level, rng = Math.random) {
  if (level === 'easy' && rng() < 0.5) return pick(options, rng);
  const word = me.word ?? guesses(said.filter((x) => x.u !== u).map((x) => x.t))[0]; // no word: blame whoever fits the guess least
  const score = Object.fromEntries(options.map((x) => [x, rng() * (level === 'hard' ? 0.3 : 0.9)]));
  for (const x of said) if (x.u in score && word) score[x.u] += oddness(word, x.t);
  return options.reduce((a, b) => (score[b] > score[a] ? b : a));
}

// GD14: matching clues to the list is too easy for a machine, so the level sets how often it is sure of the word.
export function guessFor(said, level, rng = Math.random) {
  const g = guesses(said.map((x) => x.t));
  return rng() < ({ easy: 0.2, hard: 0.65 }[level] ?? 0.4) && g.length ? g[0] : pick(g.slice(1, 6).length ? g.slice(1, 6) : PAIRS.map(([a]) => a), rng);
}
