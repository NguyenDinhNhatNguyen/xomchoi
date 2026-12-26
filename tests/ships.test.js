// Bắn tàu BT2: players arrange their own fleet.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../js/games/fun/ships.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const rows = () => B.FLEET.map((len, r) => Array.from({ length: len }, (_, k) => r * 10 + k)); // five ships on rows A1.. each from column 0

test('BT2: tự chuyển và xoay tàu, không ra ngoài bàn, không chồng nhau', () => {
  const g = B.create(['a', 'b'], {}, seeded(1));
  g.fleets.a = rows();
  B.apply(g, 'a', { kind: 'move', ship: 0, i: 95, across: true }, seeded(1));
  assert.deepEqual(g.fleets.a[0], [95, 96, 97, 98, 99]);
  B.apply(g, 'a', { kind: 'move', ship: 4, i: 9, across: false }, seeded(1));
  assert.deepEqual(g.fleets.a[4], [9, 19]);
  for (const bad of [{ ship: 1, i: 7, across: true }, { ship: 1, i: 75, across: false }, { ship: 1, i: 20, across: true }, { ship: 9, i: 0, across: true }, { ship: 1, i: -1, across: true }]) {
    const before = structuredClone(g.fleets.a);
    assert.throws(() => B.apply(g, 'a', { kind: 'move', ...bad }, seeded(1)), JSON.stringify(bad));
    assert.deepEqual(g.fleets.a, before);
  }
  assert.deepEqual(g.fleets.a.map((s) => s.length), B.FLEET);
});

test('BT2: chồng một phần lên chính chỗ cũ của nó thì được, sẵn sàng rồi thì khóa', () => {
  const g = B.create(['a', 'b'], {}, seeded(1));
  g.fleets.a = rows();
  B.apply(g, 'a', { kind: 'move', ship: 0, i: 1, across: true }, seeded(1));
  assert.deepEqual(g.fleets.a[0], [1, 2, 3, 4, 5]);
  B.apply(g, 'a', { kind: 'ready' }, seeded(1));
  assert.throws(() => B.apply(g, 'a', { kind: 'move', ship: 0, i: 0, across: true }, seeded(1)));
});

test('BT2: thả hoặc xoay vào chỗ vướng thì tàu về chỗ trống gần nhất, xa quá thì thôi', () => {
  const row = (r, c, n) => Array.from({ length: n }, (_, k) => r * 10 + c + k), fleet = [row(0, 0, 5), row(2, 0, 4), row(4, 0, 3), row(6, 0, 3), row(9, 8, 2)];
  assert.equal(B.nearest(fleet, 4, 8, 9, true, 2.5), 98, 'chỗ đang đậu vẫn hợp lệ');
  assert.equal(B.nearest(fleet, 4, 3.2, 6.9, true, 2.5), 73, 'thả lệch thì vào ô gần nhất');
  const i = B.nearest(fleet, 4, 1, 4, true, 2.5); assert.ok(B.berth(fleet, 4, i, true)); assert.ok([31, 51].includes(i), 'hàng 5 có tàu thì lên hoặc xuống một hàng');
  assert.equal(B.nearest(fleet, 4, 1, 4, true, 0.5), -1);
  assert.equal(B.nearest(fleet, 4, 8, 9, false, 2), 88, 'xoay ở mép dưới thì lùi lên một ô');
  assert.equal(B.nearest(fleet, 0, 0, 0, false, 5), 4, 'xoay tàu 5 ô khi bên dưới có tàu khác');
});
