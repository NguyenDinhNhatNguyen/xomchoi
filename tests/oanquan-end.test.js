import test from 'node:test';
import assert from 'node:assert/strict';
import * as oq from '../js/games/fun/oanquan.js';

const at = (o) => ({ ...oq.create(['a', 'b']), ...o });
const all = (g) => g.stones.reduce((x, y) => x + y, 0) + g.big.filter(Boolean).length * oq.QUAN + g.score[0] + g.score[1];

test('OQ5: hết dân mà không đủ 5 sỏi thì mượn đối thủ, ván chưa kết thúc khi còn quan', () => {
  const g = at({ stones: [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 3, 0], score: [2, 30], turn: 1 });
  const before = all(g), r = oq.apply(g, 'b', { kind: 'sow', i: 7, dir: 1 });
  assert.equal(oq.end(r.g), null, 'còn hai ô quan thì chưa ai thắng');
  assert.deepEqual(r.g.stones.slice(1, 6), [1, 1, 1, 1, 1]);
  assert.equal(r.g.score[0], -3, 'mượn 3, trừ lại lúc tính điểm');
  assert.equal(all(r.g), before, 'tổng số sỏi không đổi');
  assert.deepEqual(oq.waitingOn(r.g), ['a']);
  assert.match(r.text, /mượn 3/);
});

test('OQ6: chỉ kết thúc khi cả hai ô quan đều hết', () => {
  assert.equal(oq.end(at({ big: [false, true], score: [0, 40], stones: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] })), null);
  assert.ok(oq.end(at({ big: [false, false], stones: Array(12).fill(0), score: [30, 40] })));
});
