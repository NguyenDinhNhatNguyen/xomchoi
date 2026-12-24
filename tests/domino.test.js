// Domino DM1-DM6 (docs/fun-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as dm from '../js/games/fun/domino.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);

test('DM1: 28 quân, 2 người 7 quân, 4 người 5 quân', () => {
  assert.equal(dm.TILES.length, 28);
  const g2 = dm.create(['a', 'b'], {}, seeded(1));
  assert.deepEqual([g2.hands.a.length, g2.hands.b.length, g2.pile.length], [7, 7, 14]);
  const g4 = dm.create(['a', 'b', 'c', 'd'], {}, seeded(2));
  assert.deepEqual(['a', 'b', 'c', 'd'].map((u) => g4.hands[u].length), [5, 5, 5, 5]);
  assert.equal(g4.pile.length, 8);
  const all = [...Object.values(g4.hands).flat(), ...g4.pile].map(([a, b]) => `${Math.min(a, b)}${Math.max(a, b)}`);
  assert.equal(new Set(all).size, 28);
});

test('DM2: ván đầu người có đôi lớn nhất đi trước và phải đánh quân đó', () => {
  const g = dm.create(['a', 'b'], {}, seeded(3));
  g.hands.a = [[6, 6], [1, 2]]; g.hands.b = [[5, 5], [3, 4]]; g.lastWin = null;
  // re-run the opening rule on these hands
  const best = dm.create(['a', 'b'], {}, seeded(3));
  Object.assign(best, { hands: g.hands, must: [6, 6], turn: 0, line: [], ends: null });
  assert.throws(() => dm.apply(best, 'a', { kind: 'play', tile: 1, end: 'R' }), /không nối/);
  dm.apply(best, 'a', { kind: 'play', tile: 0, end: 'R' });
  assert.deepEqual(best.ends, [6, 6]);
  for (let s = 1; s < 30; s++) {
    const x = dm.create(['a', 'b', 'c'], {}, seeded(s));
    const doubles = Object.entries(x.hands).flatMap(([u, h]) => h.filter(([p, q]) => p === q).map((t) => [u, t[0]]));
    if (!doubles.length) continue;
    const top = doubles.sort((p, q) => q[1] - p[1])[0];
    assert.equal(x.seats[x.turn], top[0]);
    assert.deepEqual(x.must, [top[1], top[1]]);
  }
});

test('DM3: nối đúng đầu, không nối được thì bốc, kho hết thì bỏ lượt', () => {
  const g = dm.create(['a', 'b'], {}, seeded(4));
  Object.assign(g, { must: null, turn: 0, line: [[2, 3]], ends: [2, 3], pile: [[0, 0]] });
  g.hands.a = [[3, 5], [1, 1]]; g.hands.b = [[4, 4], [6, 6]];
  assert.throws(() => dm.apply(g, 'a', { kind: 'play', tile: 1, end: 'L' }), /không nối/);
  assert.throws(() => dm.apply(g, 'a', { kind: 'draw' }), /nối được/);
  dm.apply(g, 'a', { kind: 'play', tile: 0, end: 'R' });
  assert.deepEqual(g.ends, [2, 5]);
  assert.deepEqual(g.line.at(-1), [3, 5], 'quân được xoay cho khớp đầu');
  assert.throws(() => dm.apply(g, 'b', { kind: 'pass' }), /Chưa được bỏ lượt/);
  dm.apply(g, 'b', { kind: 'draw' });
  assert.equal(g.hands.b.length, 3);
  dm.apply(g, 'b', { kind: 'pass' });
  assert.equal(g.seats[g.turn], 'a');
});

test('DM4: hết quân thì được tổng chấm người khác, tắc thì người ít chấm nhất thắng', () => {
  const g = dm.create(['a', 'b', 'c'], {}, seeded(5));
  Object.assign(g, { must: null, turn: 0, line: [[1, 2]], ends: [1, 2], pile: [] });
  g.hands.a = [[2, 6]]; g.hands.b = [[3, 4], [0, 1]]; g.hands.c = [[5, 5]];
  dm.apply(g, 'a', { kind: 'play', tile: 0, end: 'R' }, seeded(6));
  assert.equal(g.scores.a, 3 + 4 + 0 + 1 + 5 + 5);
  assert.equal(g.roundNo, 2);
  assert.equal(g.seats[g.turn], 'a', 'người thắng ván đi trước ván sau');

  const h = dm.create(['a', 'b'], {}, seeded(7));
  Object.assign(h, { must: null, turn: 0, line: [[0, 0]], ends: [0, 0], pile: [] });
  h.hands.a = [[5, 6]]; h.hands.b = [[1, 2]];
  dm.apply(h, 'a', { kind: 'pass' }, seeded(8));
  dm.apply(h, 'b', { kind: 'pass' }, seeded(8));
  assert.equal(h.scores.b, 11, 'b ít chấm hơn, được 5+6');
  assert.equal(h.scores.a, 0);
});

test('DM5: ai tới 100 điểm thì thắng', () => {
  const g = dm.create(['a', 'b'], {}, seeded(9));
  g.scores.a = 99;
  Object.assign(g, { must: null, turn: 0, line: [[1, 1]], ends: [1, 1], pile: [] });
  g.hands.a = [[1, 3]]; g.hands.b = [[6, 6]];
  dm.apply(g, 'a', { kind: 'play', tile: 0, end: 'L' }, seeded(9));
  const e = dm.end(g);
  assert.deepEqual(e.winners, ['a']);
});

test('DM6: hết giờ thì máy nối giúp, hoặc bốc, hoặc bỏ lượt', () => {
  const g = dm.create(['a', 'b'], {}, seeded(10));
  Object.assign(g, { must: null, turn: 0, line: [[4, 4]], ends: [4, 4], pile: [[0, 1]] });
  g.hands.a = [[2, 2], [4, 1]];
  dm.timeout(g, seeded(1));
  assert.equal(g.hands.a.length, 1);
  assert.equal(g.seats[g.turn], 'b');
  g.hands.b = [[6, 6]];
  dm.timeout(g, seeded(1));
  assert.equal(g.hands.b.length, 2, 'không nối được thì bốc');
});

test('Bot đấu bot: ván nào cũng kết thúc, không thao tác sai', () => {
  for (const n of [2, 3, 4]) for (const level of ['easy', 'hard']) for (const seed of [1, 2]) {
    const rng = seeded(seed * 31 + n);
    const seats = ['a', 'b', 'c', 'd'].slice(0, n);
    let s = createGame({ seats, kind: 'domino', rng });
    for (let k = 0; k < 4000 && s.phase === 'play'; k++) {
      const u = publicFor(s).waiting[0];
      const a = think('domino', privateFor(s, u).view, publicFor(s), u, level, rng);
      assert.ok(a, 'bot phải trả lời');
      s = submit(s, u, a, rng);
    }
    assert.equal(s.phase, 'over', `${n} người ${level} seed ${seed}`);
  }
});
