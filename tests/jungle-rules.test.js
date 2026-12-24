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
  assert.ok(keys(at({ '4,7': 'W', '3,7': 'w', '0,0': 'e' })).includes('4,7-3,7'), 'trong bẫy của mình thì con nào cũng ăn được');
});

test('J10: tick cùng cấp thì ăn được và cả hai cùng mất', () => {
  const g = at({ '3,6': 'W', '4,6': 'w', '5,6': 'd', '6,8': 'E' }, { tie: true }), r = J.apply(g, 0, '3,6-4,6');
  assert.equal(cell(r.g, 4, 6), null); assert.equal(cell(r.g, 3, 6), null); assert.match(r.text, /cả hai cùng mất/);
  const low = J.apply(at({ '3,6': 'W', '4,6': 'd', '0,0': 'e' }, { tie: true }), 0, '3,6-4,6'); assert.equal(cell(low.g, 4, 6).p, 'W', 'khác cấp thì con ăn còn sống');
});

test('J11: tick phá bẫy thì ăn con đứng trong bẫy xong cả hai cùng mất', () => {
  const o = { '3,6': 'R', '3,7': 'l', '0,0': 'e', '6,8': 'E' };
  assert.equal(cell(J.apply(at(o), 0, '3,6-3,7').g, 3, 7).p, 'R', 'không tick: con ăn còn sống');
  const r = J.apply(at(o, { trapDie: true }), 0, '3,6-3,7'); assert.equal(cell(r.g, 3, 7), null); assert.equal(cell(r.g, 3, 6), null);
  assert.equal(cell(J.apply(at({ '3,5': 'E', '3,6': 'l', '0,0': 'e' }, { trapDie: true }), 0, '3,5-3,6').g, 3, 6).p, 'E', 'ngoài bẫy thì như thường');
});

test('J12: tick chó bơi được: xuống nước, đánh nhau với Chuột dưới nước, không ăn lên bờ', () => {
  const o = { '0,4': 'D', '0,0': 'e' }; assert.ok(!keys(at(o)).includes('0,4-1,4')); assert.ok(keys(at(o, { dogSwim: true })).includes('0,4-1,4'));
  const w = at({ '1,4': 'D', '2,4': 'r', '0,4': 'c', '0,0': 'e' }, { dogSwim: true }); assert.ok(keys(w).includes('1,4-2,4')); assert.ok(!keys(w).includes('1,4-0,4'));
  assert.ok(!keys(at({ '0,4': 'L', '1,4': 'd', '0,0': 'e' }, { dogSwim: true })).includes('0,4-3,4'), 'Chó đang bơi cũng cản được cú nhảy');
});

test('Hai con cuối cùng mất cùng lúc thì hòa', () => {
  const r = J.apply(at({ '3,6': 'W', '4,6': 'w' }, { tie: true }), 0, '3,6-4,6'); assert.deepEqual(J.end(r.g), { winner: null, reason: 'bothGone' });
});

test('Tick ở sảnh vào tới ván, mặc định đều tắt, bot vẫn đi được', () => {
  assert.deepEqual(J.RULES.map(([k, , on]) => [k, on]), [['tie', false], ['trapDie', false], ['dogSwim', false]]);
  const g = createGame({ seats: ['a', 'b'], kind: 'jungle', opts: { mode: 'standard', rules: { tie: true, trapDie: true, dogSwim: true } } });
  assert.ok(g.g.tie && g.g.trapDie && g.g.dogSwim); assert.equal(think(g, 0, 'medium').kind, 'move');
});
