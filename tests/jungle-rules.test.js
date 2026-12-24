// Cờ thú: J4 (same rank) and the house rules J10-J12 (docs/board-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as J from '../js/games/board/jungle.js';
import { createGame } from '../js/games/board/engine.js';
import { think } from '../js/games/board/bot.js';

const at = (o, flags = {}) => { const c = Array.from({ length: 9 }, () => Array(7).fill('1')); for (const [k, p] of Object.entries(o)) { const [x, y] = k.split(','); c[y][x] = p; } return { ...J.parse(c.map((r) => r.join('')), 0), ...flags }; };
const keys = (g) => J.moves(g, 0).map((m) => m.key);
const cell = (g, x, y) => g.cells[y * 7 + x];

test('J4: cùng cấp không ăn được nhau, cấp thấp hơn vẫn ăn được', () => {
  assert.ok(!keys(at({ '3,6': 'W', '4,6': 'w', '0,0': 'e' })).includes('3,6-4,6'));
  assert.ok(keys(at({ '3,6': 'W', '4,6': 'd', '0,0': 'e' })).includes('3,6-4,6'));
});

test('J10: tick cùng cấp thì ăn được và cả hai cùng mất', () => {
  const g = at({ '3,6': 'W', '4,6': 'w', '5,6': 'd', '6,8': 'E' }, { tie: true }), r = J.apply(g, 0, '3,6-4,6');
  assert.equal(cell(r.g, 4, 6), null); assert.equal(cell(r.g, 3, 6), null); assert.match(r.text, /cả hai cùng mất/);
  const low = J.apply(at({ '3,6': 'W', '4,6': 'd', '0,0': 'e' }, { tie: true }), 0, '3,6-4,6'); assert.equal(cell(low.g, 4, 6).p, 'W', 'khác cấp thì con ăn còn sống');
});

test('J6: con đứng trong bẫy nhà mình thì địch không ăn được, đứng trong bẫy địch thì vẫn ăn theo cấp', () => {
  assert.ok(!keys(at({ '3,2': 'E', '3,1': 'c', '0,0': 'l' })).includes('3,2-3,1'), 'Mèo trú trong bẫy nhà, Voi không ăn được');
  const inMine = (o) => keys(at({ ...o, '0,0': 'e' })).includes('3,6-3,7');
  assert.ok(!inMine({ '3,6': 'W', '3,7': 'l' }), 'Sói không ăn được Sư tử dù nó đứng trong bẫy của Sói'); assert.ok(inMine({ '3,6': 'W', '3,7': 'd' }));
  assert.equal(cell(J.apply(at({ '3,6': 'W', '3,7': 'd', '0,0': 'e' }, { trapDie: true }), 0, '3,6-3,7').g, 3, 7).p, 'W', 'phá bẫy không đụng tới nước ăn thường');
});

test('J11: tick phá bẫy thì con lớn hơn ăn được con đang trú, cả hai cùng mất', () => {
  const on = (o, more = {}) => at({ ...o, '0,0': 'l', '6,8': 'T' }, { trapDie: true, ...more });
  const r = J.apply(on({ '3,2': 'E', '3,1': 'c' }), 0, '3,2-3,1'); assert.equal(cell(r.g, 3, 1), null); assert.equal(cell(r.g, 3, 2), null); assert.match(r.text, /cả hai cùng mất/);
  assert.ok(!keys(on({ '3,2': 'R', '3,1': 'c' })).includes('3,2-3,1'), 'nhỏ hơn thì không'); assert.ok(!keys(on({ '3,2': 'C', '3,1': 'c' }, { tie: true })).includes('3,2-3,1'), 'cùng cấp thì không');
  assert.ok(keys(on({ '3,2': 'R', '3,1': 'e' })).includes('3,2-3,1'), 'Chuột vẫn trị được Voi');
});

test('J13: tick bẫy làm yếu thì con nào cũng ăn được con địch đứng trong bẫy của mình, con ăn còn sống', () => {
  const g = at({ '3,6': 'R', '3,7': 'l', '0,0': 'e' }, { weak: true }); assert.ok(keys(g).includes('3,6-3,7')); assert.equal(cell(J.apply(g, 0, '3,6-3,7').g, 3, 7).p, 'R');
  const same = at({ '3,6': 'L', '3,7': 'l', '0,0': 'e' }, { weak: true, tie: true }); assert.equal(cell(J.apply(same, 0, '3,6-3,7').g, 3, 7).p, 'L', 'trong bẫy thì cùng cấp cũng chỉ con địch mất');
  assert.ok(!keys(at({ '3,2': 'E', '3,1': 'c', '0,0': 'l' }, { weak: true })).includes('3,2-3,1'), 'con trú trong bẫy nhà nó vẫn an toàn');
});

test('J12: chó bơi được: xuống nước, đánh nhau với Chuột dưới nước, không ăn lên bờ', () => {
  const o = { '0,4': 'D', '0,0': 'e' }; assert.ok(!keys(at(o)).includes('0,4-1,4')); assert.ok(keys(at(o, { dogSwim: true })).includes('0,4-1,4'));
  const w = at({ '1,4': 'D', '2,4': 'r', '0,4': 'c', '0,0': 'e' }, { dogSwim: true }); assert.ok(keys(w).includes('1,4-2,4')); assert.ok(!keys(w).includes('1,4-0,4'));
  assert.ok(!keys(at({ '0,4': 'L', '1,4': 'd', '0,0': 'e' }, { dogSwim: true })).includes('0,4-3,4'), 'Chó đang bơi cũng cản được cú nhảy');
});

test('Hai con cuối cùng mất cùng lúc thì hòa', () => {
  const r = J.apply(at({ '3,6': 'W', '4,6': 'w' }, { tie: true }), 0, '3,6-4,6'); assert.deepEqual(J.end(r.g), { winner: null, reason: 'bothGone' });
});

test('Tick ở sảnh vào tới ván, mặc định chỉ bật Chó bơi, bot vẫn đi được', () => {
  assert.deepEqual(J.RULES.map(([k, , on]) => [k, on]), [['tie', false], ['trapDie', false], ['weak', false], ['dogSwim', true]]); assert.deepEqual([J.create().tie, J.create().trapDie, J.create().dogSwim], [false, false, true]); assert.equal(J.create({ rules: { dogSwim: false } }).dogSwim, false);
  const g = createGame({ seats: ['a', 'b'], kind: 'jungle', opts: { mode: 'standard', rules: { tie: true, trapDie: true, dogSwim: true } } });
  assert.ok(g.g.tie && g.g.trapDie && g.g.dogSwim); assert.equal(think(g, 0, 'medium').kind, 'move');
});
