// Cờ nhảy NH1-NH6 (docs/fun-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as nh from '../js/games/fun/halma.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const idx = (q, r) => nh.PTS.findIndex(([a, b]) => a === q && b === r);

test('NH1: 121 lỗ, 6 cánh 10 lỗ, cánh k đối diện cánh k+3', () => {
  assert.equal(nh.PTS.length, 121);
  assert.deepEqual(nh.CAMPS.map((c) => c.length), [10, 10, 10, 10, 10, 10]);
  for (let k = 0; k < 3; k++) {
    const a = nh.PTS[nh.CAMPS[k][0]], b = nh.CAMPS[k + 3].map((i) => nh.PTS[i]);
    assert.ok(b.some((p) => p[0] === -a[0] && p[1] === -a[1]), 'đối xứng qua tâm');
  }
  const g = nh.create(['a', 'b']);
  assert.equal(g.at.filter((x) => x === 0).length, 10);
  assert.equal((g.camp.a + 3) % 6, g.camp.b, '2 người ngồi đối diện');
  const g3 = nh.create(['a', 'b', 'c']);
  assert.deepEqual(Object.values(g3.camp), [0, 2, 4]);
});

test('NH2: bước một lỗ hoặc nhảy liên tiếp qua quân, không đè quân', () => {
  const g = nh.create(['a', 'b']);
  g.at.fill(null);
  const o = idx(0, 0);
  g.at[o] = 0;
  assert.equal(nh.reach(g, o).length, 6, '6 hướng');
  g.at[idx(1, 0)] = 1; // a piece to jump over
  g.at[idx(3, 0)] = 1; // and another for a second jump
  const r = nh.reach(g, o);
  assert.ok(r.includes(idx(2, 0)), 'nhảy 1 lần');
  assert.ok(r.includes(idx(4, 0)), 'nhảy 2 lần liên tiếp');
  assert.ok(!r.includes(idx(1, 0)), 'không đè quân');
  nh.apply(g, 'a', { kind: 'move', from: o, to: idx(4, 0) });
  assert.equal(g.at[idx(4, 0)], 0);
  assert.equal(g.at[o], null);
  assert.throws(() => nh.apply(g, 'a', { kind: 'move', from: idx(4, 0), to: idx(5, 0) }), /lượt/);
});

test('NH3: cánh đích đầy và có quân mình thì thắng, đầy toàn quân người khác thì chưa', () => {
  const g = nh.create(['a', 'b']);
  const goal = nh.CAMPS[(g.camp.a + 3) % 6];
  g.at.fill(null);
  const last = goal.reduce((x, y) => (nh.dist(nh.PTS[y], [0, 0, 0]) < nh.dist(nh.PTS[x], [0, 0, 0]) ? y : x)); // a hole on the camp's inner edge
  for (const i of goal) g.at[i] = i === last ? null : 1;
  const from = nh.PTS.findIndex((p, i) => g.at[i] == null && !goal.includes(i) && nh.reach(g, i).includes(last));
  g.at[from] = 0;
  nh.apply(g, 'a', { kind: 'move', from, to: last });
  assert.deepEqual(nh.end(g).winners, ['a']);
  const h = nh.create(['a', 'b']);
  h.at.fill(null);
  for (const i of nh.CAMPS[(h.camp.a + 3) % 6]) h.at[i] = 1;
  h.at[idx(0, 0)] = 0;
  h.at[idx(0, 1)] = 1;
  nh.apply(h, 'a', { kind: 'move', from: idx(0, 0), to: idx(-1, 0) });
  assert.equal(nh.end(h), null);
});

test('NH4: sau 30 lượt còn quân ở cánh nhà thì bị loại', () => {
  const g = nh.create(['a', 'b', 'c']);
  g.turns.a = nh.STALL_TURNS - 1;
  const k = g.at.findIndex((x, i) => x === 0 && nh.reach(g, i).length);
  nh.apply(g, 'a', { kind: 'move', from: k, to: nh.reach(g, k)[0] });
  assert.ok(g.out.includes('a'));
  assert.equal(g.at.filter((x) => x === 0).length, 0, 'quân bị nhấc khỏi bàn');
  assert.deepEqual(nh.waitingOn(g), ['b']);
});

test('NH6: hết giờ thì máy đi nước tiến gần đích nhất', () => {
  let s = createGame({ seats: ['a', 'b'], kind: 'halma', rng: seeded(2) });
  const before = nh.remaining(s.g, 'a');
  s = timeout(s);
  assert.ok(nh.remaining(s.g, 'a') < before);
});

test('Bot đấu bot 2, 3, 4, 6 người: ván nào cũng kết thúc', () => {
  for (const n of [2, 3, 4, 6]) {
    for (const level of ['easy', 'hard']) {
      const rng = seeded(n + level.length);
      let s = createGame({ seats: Array.from({ length: n }, (_, i) => `bot_${i}`), kind: 'halma', rng });
      for (let k = 0; k < 5000 && s.phase === 'play'; k++) {
        const u = publicFor(s).waiting[0];
        const a = think('halma', privateFor(s, u).view, publicFor(s), u, level, rng);
        s = a ? submit(s, u, a, rng) : timeout(s, rng);
      }
      assert.equal(s.phase, 'over', `${n} người ${level}`);
    }
  }
});
