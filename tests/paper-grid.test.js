// Pen-and-paper games on a grid, rules in docs/paper-rules.md: SC, TT, GH, BC, QM, CS.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as SC from '../js/games/board/paper/superxo.js';
import * as TT from '../js/games/board/paper/order.js';
import * as GH from '../js/games/board/paper/callrow.js';
import * as BC from '../js/games/board/paper/dandelion.js';
import * as QM from '../js/games/board/paper/knights.js';
import * as CS from '../js/games/board/paper/chain.js';

const go = (V, g, ...ks) => ks.reduce((s, k) => V.apply(s, V.toMove(s)[0], k).g, g);
const tos = (V, g) => V.moves(g, V.toMove(g)[0]).map((m) => m.to);
const sc = (b, c) => String((Math.floor(b / 3) * 3 + Math.floor(c / 3)) * 9 + (b % 3) * 3 + (c % 3)); // small board b, square c

test('SC1-SC2: đầu ván đánh đâu cũng được, ô vừa đánh chỉ định bàn kế tiếp', () => {
  const g = SC.create(); assert.equal(tos(SC, g).length, 81);
  const a = go(SC, g, sc(0, 2)); assert.deepEqual(tos(SC, a).map(String).sort(), [0, 1, 2, 3, 4, 5, 6, 7, 8].map((c) => sc(2, c)).sort());
});
test('SC3-SC4: thắng bàn nhỏ thì bàn đó đóng, bị chỉ tới bàn đã đóng thì đánh bàn nào cũng được', () => {
  // X takes the top row of board 0: 0-0, 0-1, 0-2; O answers in boards 0, 1, 2 with square 0 each time
  let g = go(SC, SC.create(), sc(4, 0), sc(0, 4), sc(4, 1), sc(1, 4), sc(4, 2)); assert.equal(g.won[4], 0);
  g = go(SC, g, sc(2, 4)); assert.equal(g.forced, null, 'bàn 4 đã đóng');
  assert.ok(!tos(SC, g).map(String).includes(sc(4, 8)));
});
test('SC5: 3 bàn thẳng hàng thì thắng, hết chỗ thì hòa', () => {
  const g = SC.create(); g.won = [0, 0, null, 1, 1, null, null, null, null]; g.forced = 2;
  for (const c of [0, 1]) g.cells[+sc(2, c)] = 0;
  assert.deepEqual(SC.end(go(SC, g, sc(2, 2))), { winner: 0, reason: 'three' });
  assert.deepEqual(SC.end({ ...SC.create(), won: [0, 1, 0, 0, 1, 1, 1, 0, '-'] }), { winner: null, reason: 'full' });
});

test('TT1-TT2: ai cũng được viết X hoặc O, 5 dấu giống nhau liền nhau thì Trật tự thắng dù ai viết', () => {
  assert.equal(TT.moves(TT.create(), 0).length, 72);
  const g = go(TT, TT.create(), 'X0', 'X1', 'X2', 'X3', 'X4'); assert.deepEqual(TT.end(g), { winner: 0, reason: 'five' });
  assert.equal(TT.end(go(TT, TT.create(), 'X0', 'X1', 'O2', 'X3', 'X4')), null);
  assert.equal(TT.end(go(TT, TT.create(), 'O0', 'O7', 'O14', 'O21', 'O28')).winner, 0, 'đường chéo');
});
test('TT3: đầy bàn mà chưa có 5 dấu thì Hỗn loạn thắng', () => {
  const g = TT.create(); g.cells = g.cells.map((_, i) => ((Math.floor(i / 6) + 2 * (i % 6)) % 4 < 2 ? 0 : 1));
  assert.deepEqual(TT.end(g), { winner: 1, reason: 'filled' });
});

test('GH1-GH3: người đi chọn hàng, bên kia chọn ô, rồi đổi vai', () => {
  let g = GH.create(); assert.equal(GH.moves(g, 0).length, 8); assert.deepEqual(GH.toMove(g), [0]);
  g = go(GH, g, 'r1'); assert.deepEqual(GH.toMove(g), [1]); assert.deepEqual(tos(GH, g), [4, 5, 6, 7]);
  g = go(GH, g, '6'); assert.equal(g.cells[6], 0, 'dấu của người chọn hàng'); assert.deepEqual(GH.toMove(g), [1]);
  assert.deepEqual(tos(GH, go(GH, g, 'r1')), [4, 5, 7]);
});
test('GH4: 3 dấu liền ngang hoặc dọc thì thắng, chéo không tính, hàng đầy thì không chọn được', () => {
  const put = (m) => { const g = GH.create(); for (const [i, s] of Object.entries(m)) g.cells[i] = s; return g; };
  assert.equal(GH.end(put({ 0: 0, 5: 0, 10: 0, 15: 0 })), null);
  assert.deepEqual(GH.end(put({ 1: 1, 5: 1, 9: 1 })), { winner: 1, reason: 'three' });
  assert.equal(GH.end(put({ 0: 0, 1: 0, 3: 0 })), null, 'phải liền nhau');
  assert.ok(!GH.moves(put({ 0: 0, 1: 1, 2: 0, 3: 1 }), 0).some((m) => m.key === 'r0'));
  assert.equal(GH.end({ ...GH.create(), cells: [0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0] }).winner, null);
});

test('BC1-BC3: hoa trồng ô trống, gió chọn hướng chưa dùng và thổi từ mọi bông tới mép', () => {
  let g = go(BC, BC.create(), '14'); assert.deepEqual(BC.toMove(g), [1]); assert.equal(BC.moves(g, 1).length, 8);
  g = go(BC, g, 'E'); assert.deepEqual(g.cells.flatMap((c, i) => (c === 2 ? [i] : [])), [15, 16, 17]);
  assert.ok(!tos(BC, g).includes(15), 'ô có hạt không trồng được');
  g = go(BC, g, '0', 'S'); assert.deepEqual(g.cells.flatMap((c, i) => (c === 2 ? [i] : [])), [6, 12, 15, 16, 17, 18, 20, 24, 26, 30, 32]);
  assert.ok(!BC.moves(go(BC, g, '1'), 1).some((m) => m.key === 'E' || m.key === 'S'));
});
test('BC4: phủ kín thì Hoa thắng ngay, hết 7 vòng còn ô trống thì Gió thắng', () => {
  const g = BC.create(); g.cells = g.cells.map((_, i) => (i ? 2 : null));
  assert.deepEqual(BC.end(go(BC, g, '0')), { winner: 0, reason: 'covered' });
  const w = { ...BC.create(), used: ['N', 'S', 'E', 'W', 'NE', 'NW', 'SE'] }; assert.deepEqual(BC.end(w), { winner: 1, reason: 'gaps' });
});

test('QM1-QM3: đi như quân mã, ô rời đi bị khóa cho cả hai, vẫn nhảy qua được', () => {
  let g = QM.create(); assert.deepEqual(g.at, [56, 7]); assert.deepEqual(tos(QM, g).sort((a, b) => a - b), [41, 50]);
  g = go(QM, g, '56-41'); assert.ok(g.gone[56]); g = go(QM, g, '7-13'); assert.ok(!tos(QM, g).includes(56));
});
test('QM4: đáp trúng mã kia thì thắng, bên kia hết nước đi cũng thắng', () => {
  assert.deepEqual(QM.end(go(QM, { ...QM.create(), at: [18, 1] }, '18-1')), { winner: 0, reason: 'caught' });
  const g = { ...QM.create(), at: [56, 7] }; g.gone = g.gone.map((_, i) => i === 41 || i === 50);
  assert.deepEqual(QM.end(g), { winner: 1, reason: 'nomoves' });
});

test('CS1-CS3: có sẵn 1-2-3 theo đường chéo, viết số lớn hơn 1 vào ô kề, được rẽ nhánh', () => {
  const g = CS.create(); assert.deepEqual([0, 7, 14, 35, 28, 21].map((i) => g.cells[i]), [[0, 1], [0, 2], [0, 3], [1, 1], [1, 2], [1, 3]].map(([s, n]) => ({ s, n })));
  assert.ok(CS.moves(g, 0).some((m) => m.key === '7-1')); assert.ok(!CS.moves(g, 0).some((m) => m.key === '21-20'));
  assert.deepEqual(go(CS, g, '14-13').cells[13], { s: 0, n: 4 }); assert.deepEqual(go(CS, g, '7-13').cells[13], { s: 0, n: 3 });
});
test('CS4: đầy bàn thì số lớn nhất thắng, hết chỗ đi thì mất lượt', () => {
  const g = CS.create(); g.cells = g.cells.map((c, i) => c ?? { s: i % 2, n: 4 }); assert.equal(CS.end(g).winner, null);
  g.cells[1] = { s: 1, n: 9 }; assert.deepEqual(CS.end(g), { winner: 1, reason: 'highest' });
  const p = CS.create(); p.cells = p.cells.map((c, i) => c ?? ([22, 23, 34].includes(i) ? null : { s: 0, n: 4 }));
  for (const i of [15, 16, 17, 27, 29, 33]) p.cells[i] = { s: 1, n: 4 };
  const q = CS.apply({ ...p, turn: 1 }, 1, '21-22').g; assert.deepEqual(CS.toMove(q), [1], 'Xanh không có ô trống cạnh số của mình');
});
test('BC1: bàn 5x5 thổi tới đúng mép', () => {
  const g = go(BC, BC.create({ mode: 'small' }), '6', 'E'); assert.deepEqual(g.cells.flatMap((c, i) => (c === 2 ? [i] : [])), [7, 8, 9]);
});
