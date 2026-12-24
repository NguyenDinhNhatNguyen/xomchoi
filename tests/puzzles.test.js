// Xếp chữ and Nhìn hình đoán chữ, CH1-CH6 (docs/fun-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';
import { puzzle, parseOwn } from '../js/games/fun/jumble.js';
import { norm } from '../js/games/fun/rebus.js';
import * as P from '../js/games/fun/puzzles.js';
import { hasPic } from '../js/pics.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const start = (kind, seats, opts = {}, seed = 3) => createGame({ kind, seats, opts: { rounds: 5, ...opts }, rng: seeded(seed) });
const solve = (s, u) => { const q = s.g.qs[s.g.at]; if (s.kind === 'rebus') return submit(s, u, { kind: 'try', text: q.answer }); const left = q.tiles.map((_, i) => i); return submit(s, u, { kind: 'try', order: q.right[0].split('\n').map((t) => left.splice(left.findIndex((i) => q.tiles[i] === t), 1)[0]) }); };

test('CH2, CH3: điểm 15, 13, 11, 10; sai làm lại; chịu thì nghỉ câu', () => {
  for (const kind of ['jumble', 'rebus']) {
    let s = start(kind, ['a', 'b', 'c', 'd', 'e']);
    s = submit(s, 'e', kind === 'rebus' ? { kind: 'try', text: 'sai bét' } : { kind: 'try', order: [0] });
    assert.equal(privateFor(s, 'e').view.tries, 1);
    for (const u of 'abcd') s = solve(s, u);
    assert.throws(() => solve(s, 'a'));
    assert.equal(s.g.at, 0);
    s = submit(s, 'e', { kind: 'quit' });
    assert.equal(s.g.at, 1);
    assert.deepEqual(s.g.scores, { a: 15, b: 13, c: 11, d: 10, e: 0 });
    assert.ok(publicFor(s).view.last.answer);
  }
});

test('CH3: người thật xong thì không chờ bot; hết giờ thì sang câu', () => {
  let s = start('rebus', ['a', 'bot_1']);
  s = solve(s, 'a');
  assert.equal(s.g.at, 1);
  s = timeout(s);
  assert.equal(s.g.at, 2);
});

test('CH4: ô xáo khác đáp án, ô giống nhau đổi chỗ được, câu có cách viết khác', () => {
  for (const [bank, by] of [[P.VI_WORDS, true], [P.EN_WORDS, true], [P.VI_LINES, false], [P.EN_LINES, false]]) for (const x of bank) for (let k = 1; k < 4; k++) {
    const q = puzzle(x, by, seeded(k));
    assert.ok(!q.right.includes(q.tiles.join('\n')), x[0]);
    assert.equal(q.groups.reduce((a, b) => a + b, 0), q.tiles.length, x[0]);
    for (const alt of q.right) assert.deepEqual(alt.split('\n').sort(), [...q.tiles].sort(), x[0]);
  }
  const s = start('jumble', ['a', 'b'], { mode: 'enWord', questions: ['noon | buổi trưa'] });
  const q = s.g.qs[0]; assert.equal(q.answer, 'noon');
  const n = q.tiles.flatMap((t, i) => (t === 'n' ? [i] : [])), o = q.tiles.flatMap((t, i) => (t === 'o' ? [i] : []));
  for (const order of [[n[0], ...o, n[1]], [n[1], ...o, n[0]]]) assert.equal(submit(s, 'a', { kind: 'try', order }).g.scores.a, 15);
  assert.equal(submit(s, 'a', { kind: 'try', order: [0, 0, 1, 2] }).g.scores.a, 0, 'không được dùng một ô hai lần');
  assert.deepEqual(parseOwn(['aaa | x', '', 'con mèo'], true), [['con mèo', '']]);
});

test('CH5: gõ không dấu cũng đúng, chữ đầu chỉ lộ khi tới giờ gợi ý', () => {
  assert.equal(norm('  ĐÀN gảy, tai trâu! '), 'dan gay tai trau');
  let s = start('rebus', ['a', 'b']);
  const v = publicFor(s).view;
  assert.equal(v.q.first, null);
  assert.equal(v.q.sizes.length, s.g.qs[0].answer.split(' ').length);
  s.g.hinted = true;
  assert.equal(publicFor(s).view.q.first.length, v.q.sizes.length);
  s = timeout(s);
  assert.equal(publicFor(s).view.q.first, null, 'câu mới chưa gợi ý');
});

test('Đáp án không lộ cho người chơi; hình nào cũng có bản vẽ; không trùng câu', () => {
  for (const kind of ['jumble', 'rebus']) {
    const s = start(kind, ['a', 'bot_1']), a = s.g.qs[0].answer;
    for (const x of [publicFor(s), privateFor(s, 'a')]) assert.ok(!JSON.stringify(x).includes(a) && x.view.key === null, kind);
    assert.ok(privateFor(s, 'bot_1').view.key);
  }
  for (const [pics, answer, kind] of P.REBUS) { for (const p of pics) assert.ok(hasPic(p), `${answer}: ${p}`); assert.ok(['Tục ngữ', 'Thành ngữ', 'Ca dao'].includes(kind)); }
  for (const bank of [P.VI_WORDS, P.EN_WORDS, P.VI_LINES, P.EN_LINES]) assert.equal(new Set(bank.map((x) => x[0])).size, bank.length);
  assert.equal(new Set(P.REBUS.map((x) => x[1])).size, P.REBUS.length);
});

test('CH6: bot giải được nhưng không tức thì, mọi kiểu đều chơi tới hết', () => {
  for (const [kind, mode] of [['jumble', 'viWord'], ['jumble', 'viLine'], ['jumble', 'enWord'], ['jumble', 'enLine'], ['rebus']]) {
    const rng = seeded(9); let s = start(kind, ['bot_1', 'bot_2'], { mode, rounds: 20 }), ticks = 0;
    while (s.phase === 'play' && ticks++ < 5000) for (const u of publicFor(s).waiting) {
      const a = s.phase === 'play' && think(kind, privateFor(s, u).view, publicFor(s), u, 'hard', rng);
      if (a) { try { s = submit(s, u, a, rng); } catch { /* the question changed in this tick */ } }
    }
    assert.equal(s.phase, 'over', `${kind} ${mode}`);
    assert.equal(s.g.qs.length, 20);
    assert.ok(ticks > 40, 'bot không giải ngay lập tức');
  }
});
