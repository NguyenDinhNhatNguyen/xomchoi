import test from 'node:test';
import assert from 'node:assert/strict';
import * as regicide from '../js/games/tay/regicide.js';

test('Hạ bệ hoàng gia: cả đội thắng thì hiện câu thắng, không hiện hòa', () => {
  const g = regicide.create(['a', 'b'], {}, () => 0.5), r = regicide.end({ ...g, won: { ok: true } });
  assert.deepEqual(r.winners, ['a', 'b']); assert.match(r.text, /Hạ hết 12/);
  assert.equal(regicide.coop, true, 'màn hình dựa vào cờ này để không ghi "Hòa cả nhóm"');
});
