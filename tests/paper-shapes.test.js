// Pen-and-paper games on circles, sticks and dots, rules in docs/paper-rules.md: CN, GQ, HD, NT.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as CN from '../js/games/board/paper/grapes.js';
import * as GQ from '../js/games/board/paper/sticks.js';
import * as HD from '../js/games/board/paper/blackhole.js';
import * as NT from '../js/games/board/paper/triangle.js';

const go = (V, g, ...ks) => ks.reduce((s, k) => V.apply(s, V.toMove(s)[0], k).g, g);
const tos = (V, g) => [...new Set(V.moves(g, V.toMove(g)[0]).map((m) => m.to))].sort((a, b) => a - b);

test('CN1-CN2: 21 quả, hai bên chọn chỗ đứng, người chọn sau đi trước', () => {
  assert.deepEqual(['standard', 'small', 'big'].map((mode) => tos(CN, CN.create({ mode })).length), [21, 15, 28]);
  let g = go(CN, CN.create(), '0'); assert.deepEqual(CN.toMove(g), [1]); assert.ok(!tos(CN, g).includes(0), 'không đứng chung');
  g = go(CN, g, '30'); assert.deepEqual(CN.toMove(g), [1]); assert.deepEqual(tos(CN, g), [24, 25]);
});
test('CN3-CN4: đi sang quả chạm nhau, quả rời đi bị tô, hết chỗ đi thì thua', () => {
  let g = go(CN, CN.create(), '0', '30', '30-24'); assert.ok(g.gone.includes(30)); assert.deepEqual(tos(CN, g), [1, 6]);
  g = go(CN, g, '0-1'); assert.deepEqual(tos(CN, g), [18, 19, 25]);
  assert.deepEqual(CN.end({ ...CN.create(), at: [0, 30], turn: 0, gone: [1, 6] }), { winner: 1, reason: 'nomoves' });
  assert.ok(!CN.moves({ ...CN.create(), at: [0, 1], turn: 0, gone: [] }, 0).some((m) => m.to === 1), 'không vào quả có người');
});

test('GQ1-GQ2: hàng 1-3-5-7, mỗi lượt gạch bao nhiêu cũng được trong một hàng', () => {
  const g = GQ.create(); assert.deepEqual(g.rows, [1, 3, 5, 7]); assert.equal(GQ.moves(g, 0).length, 16);
  assert.deepEqual(go(GQ, g, '3-5', '1-1').rows, [1, 2, 5, 2]); assert.throws(() => GQ.apply(g, 0, '1-4'));
});
test('GQ3-GQ4: gạch que cuối thì thua, bật luật thì thắng', () => {
  const last = (rules) => GQ.end(go(GQ, { ...GQ.create({ rules }), rows: [1, 0, 0, 0] }, '0-1'));
  assert.deepEqual(last({}), { winner: 1, reason: 'laststick' }); assert.deepEqual(last({ last: true }), { winner: 0, reason: 'laststick' });
});

test('HD1-HD2: 21 ô, hai bên thay phiên viết 1 tới 10 theo thứ tự', () => {
  let g = HD.create(); assert.equal(tos(HD, g).length, 21);
  g = go(HD, g, '0', '6', '7'); assert.deepEqual([g.cells[0], g.cells[6], g.cells[7]], [{ s: 0, n: 1 }, { s: 1, n: 1 }, { s: 0, n: 2 }]);
});
test('HD3-HD4: ô trống cuối cùng hút các số sát nó, tổng thấp hơn thì thắng', () => {
  let g = HD.create(); const order = tos(HD, g).filter((i) => i !== 7); // hole at row 1, col 1: neighbours 0, 6, 8+... on a pyramid
  for (const i of order) g = go(HD, g, String(i));
  const near = [0, 6, 13, 14].map((i) => g.cells[i]), sum = (s) => near.filter((c) => c.s === s).reduce((n, c) => n + c.n, 0);
  assert.deepEqual(HD.sucked(g), [sum(0), sum(1)]);
  assert.equal(HD.end(g).winner, sum(0) === sum(1) ? null : sum(0) < sum(1) ? 0 : 1); assert.equal(HD.end(g).reason, 'hole');
});

test('NT1-NT2: 6 chấm, nối hai chấm bất kỳ, không nối lại', () => {
  const g = NT.create(); assert.equal(new Set(NT.moves(g, 0).map((m) => m.key)).size, 15);
  assert.ok(!NT.moves(go(NT, g, '0-3'), 1).some((m) => m.key === '0-3'));
});
test('NT3: đủ ba cạnh cùng màu thì thua, khác màu không tính', () => {
  assert.deepEqual(NT.end(go(NT, NT.create(), '0-1', '3-4', '1-2', '4-5', '0-2')), { winner: 1, reason: 'triangle' });
  assert.equal(NT.end(go(NT, NT.create(), '0-1', '1-2', '0-2')), null);
});
