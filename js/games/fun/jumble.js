// Xếp chữ, CH1-CH4 in docs/fun-rules.md: put shuffled letters or shuffled words back in order.
import { shuffle } from './util.js';
import { makeRace } from './wordrace.js';
import { VI_WORDS, VI_LINES, EN_WORDS, EN_LINES } from './puzzles.js';

export const id = 'jumble', name = 'Xếp chữ', MIN = 1, MAX = 16;
export const MODES = [['viWord', 'Chữ tiếng Việt'], ['viLine', 'Câu tiếng Việt'], ['enWord', 'Chữ tiếng Anh'], ['enLine', 'Câu tiếng Anh']];
const BANK = { viWord: VI_WORDS, viLine: VI_LINES, enWord: EN_WORDS, enLine: EN_LINES };
const clean = (s) => String(s ?? '').normalize('NFC').trim().replace(/\s+/g, ' ');
const lettersOf = (s) => [...s.replace(/ /g, '')];

// A host's own line is "đáp án | gợi ý".
export function parseOwn(lines, byLetter) {
  return (lines ?? []).map((l) => String(l).split('|').map(clean)).map(([a, clue]) => [a.slice(0, 80), (clue ?? '').slice(0, 80)])
    .filter(([a]) => { const p = byLetter ? lettersOf(a) : a.split(' '); return p.length <= 20 && new Set(p).size > 1; });
}

export function puzzle([answer, clue, also = []], byLetter, rng) {
  const cut = (s) => (byLetter ? lettersOf(s) : s.split(' ')), right = [answer, ...also].map((s) => cut(s).join('\n'));
  let tiles = cut(answer);
  for (let k = 0; k < 50 && right.includes(tiles.join('\n')); k++) tiles = shuffle(tiles, rng);
  if (right.includes(tiles.join('\n'))) tiles.push(tiles.shift());
  return { answer, clue, tiles, right, byLetter, groups: byLetter ? answer.split(' ').map((w) => [...w].length) : [tiles.length] };
}

const race = makeRace({
  build(opts, rng) {
    const mode = BANK[opts.mode] ? opts.mode : 'viWord', byLetter = mode.endsWith('Word');
    return [...shuffle(parseOwn(opts.questions, byLetter), rng), ...shuffle(BANK[mode], rng)].slice(0, 20).map((x) => puzzle(x, byLetter, rng));
  },
  right: (q, act) => Array.isArray(act.order) && act.order.length === q.tiles.length && new Set(act.order).size === q.tiles.length && act.order.every((i) => Number.isInteger(i) && i >= 0 && i < q.tiles.length)
    && q.right.includes(act.order.map((i) => q.tiles[i]).join('\n')),
  shown: (q) => ({ tiles: q.tiles, groups: q.groups, clue: q.clue, byLetter: q.byLetter }),
  key(q) { const left = q.tiles.map((_, i) => i); return { order: q.right[0].split('\n').map((t) => left.splice(left.findIndex((i) => q.tiles[i] === t), 1)[0]) }; },
});
export const { roundClock, realtime, clockKey, QUESTIONS, SECONDS, RULES, stop, waitingOn, create, apply, timeout, end, view } = race;
