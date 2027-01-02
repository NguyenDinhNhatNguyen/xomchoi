import test from 'node:test';
import assert from 'node:assert/strict';
import * as O from '../js/games/board/paper/order.js';
import { createGame } from '../js/games/board/engine.js';
test('TT4: kiểu cân bằng chặn đúng một góc, Hỗn loạn đi trước, ô chặn không tính vào hàng', () => {
  const at = new Set();
  for (let k = 0; k < 4; k++) {
    const g = O.create({ mode: 'even' }, () => k / 4), i = g.cells.indexOf(2); at.add(i);
    assert.equal(g.cells.filter((x) => x === 2).length, 1); assert.equal(g.turn, 1); assert.equal(O.moves(g, 1).length, 70); assert.equal(O.view(g).cells[i].k, 'cross');
  }
  assert.deepEqual([...at], [0, 5, 30, 35]);
  const g = O.create({ mode: 'even' }, () => 0); [1, 2, 3, 4].forEach((i) => { g.cells[i] = 0; }); assert.equal(O.end(g), null);
  g.cells[5] = 0; assert.equal(O.end(g).winner, 0);
  assert.equal(createGame({ seats: ['a', 'b'], kind: 'caro', opts: { mode: 'order', size: 'even' } }).g.turn, 1);
});
