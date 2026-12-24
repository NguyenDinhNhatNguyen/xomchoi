// Tạm dừng: đồng hồ phòng đứng yên lúc dừng, quá nửa người thật xin thì dừng.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as clock from '../js/clock.js';

test('Chưa dừng thì đồng hồ phòng chạy như đồng hồ thật', () => {
  clock.setPause(null);
  assert.ok(Math.abs(clock.now() - Date.now()) < 5);
  assert.equal(clock.paused(), false);
});

test('Lúc dừng thì đứng yên, chạy tiếp thì giữ thời gian còn lại', async () => {
  clock.setPause(null);
  const deadline = clock.now() + 1000; // a turn with 1 s left
  const at = Date.now();
  clock.setPause({ at, total: 0 });
  assert.equal(clock.paused(), true);
  const frozen = clock.now();
  await new Promise((r) => setTimeout(r, 120));
  assert.equal(clock.now(), frozen, 'không chạy lúc dừng');
  const pausedFor = Date.now() - at; // the real wait: a busy machine sleeps longer than asked
  clock.setPause({ at: null, total: pausedFor });
  assert.equal(clock.paused(), false);
  assert.ok(Math.abs(deadline - clock.now() - (deadline - frozen)) <= 20, 'còn lại gần như cũ');
  clock.setPause(null);
});

test('Quá nửa người thật xin thì dừng, bot không tính', () => {
  const humans = ['a', 'b', 'c', 'd'];
  assert.equal(clock.decide({ a: true, b: true }, humans), false);
  assert.equal(clock.decide({ a: true, b: true, c: true }, humans), true);
  assert.equal(clock.decide({ a: true, bot_1: true, bot_2: true }, humans), false);
  assert.equal(clock.decide({ a: true }, ['a']), true);
  assert.equal(clock.decide({}, []), false);
});
