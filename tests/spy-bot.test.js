import test from 'node:test';
import assert from 'node:assert/strict';
import { PAIRS } from '../js/games/liar/words.js';
import CLUES from '../js/games/liar/clues.js';
import { createGame, privateFor, castVote, tally, norm } from '../js/games/liar/liar.js';
import { oddness, describe, voteFor, guessFor } from '../js/games/liar/bot.js';
const rngOf = (a) => () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };

test('GD11: cặp từ nào cũng có câu gợi ý, không câu nào nói thẳng từ', () => {
  assert.equal(CLUES.length, PAIRS.length);
  CLUES.forEach((c, i) => {
    assert.equal(c.length, 3);
    c.flat().forEach((t) => { assert.ok(t); for (const w of PAIRS[i]) assert.ok(!` ${t.toLowerCase()} `.includes(` ${w.toLowerCase()} `), `${w}: ${t}`); });
  });
});

test('GD13: câu của từ kia đáng nghi hơn câu của từ mình, từ tự gõ thì không có ý kiến', () => {
  CLUES.forEach(([both, a, b], i) => {
    assert.ok(oddness(PAIRS[i][0], b[0]) > oddness(PAIRS[i][0], a[0]), PAIRS[i].join('/'));
    assert.ok(oddness(PAIRS[i][1], a[0]) > oddness(PAIRS[i][1], b[0]), PAIRS[i].join('/'));
    assert.ok(oddness(PAIRS[i][0], both[0]) <= 0);
  });
  assert.equal(oddness('từ không có trong bộ', 'gì đó'), 0);
});

function play(mode, n, level, seed) {
  const rng = rngOf(seed), seats = Array.from({ length: n }, (_, i) => `p${i}`);
  let g = createGame({ players: seats, mode, rng }); const said = [];
  for (const u of g.order) said.push({ u, t: describe(privateFor(g, u), said, rng) });
  for (const u of seats) g = castVote(g, u, voteFor(u, privateFor(g, u), said, seats.filter((x) => x !== u), level, rng));
  return { caught: tally(g).accused === g.liar, guess: norm(guessFor(said.filter((x) => x.u !== g.liar), level, rng)) === norm(g.common) };
}
test('GD13-GD14: bot vừa và khó bắt gián điệp nhiều hơn hẳn bầu bừa', () => {
  const N = 300, out = {};
  for (const mode of ['odd', 'blank']) for (const level of ['easy', 'medium', 'hard']) {
    const r = Array.from({ length: N }, (_, k) => play(mode, 6, level, k + 1));
    out[`${mode} ${level}`] = [r.filter((x) => x.caught).length / N, r.filter((x) => x.guess).length / N].map((x) => Math.round(x * 100));
  }
  console.log(JSON.stringify(out));
  assert.ok(out['odd medium'][0] >= 35 && out['odd hard'][0] >= 35); // a random vote catches the spy about one time in six
  assert.ok(out['odd hard'][0] <= 92, 'gián điệp vẫn còn cửa thắng');
  assert.ok(out['blank hard'][1] > out['blank easy'][1] && out['blank hard'][1] <= 80);
});
