// Who goes first: any player with the same chance, not always the first one in the room.
import test from 'node:test';
import assert from 'node:assert/strict';
import { seatOrder, spinSeats } from '../js/seats.js';
import * as ships from '../js/games/fun/ships.js';

const players = { c: { online: true, joinedAt: 3 }, a: { online: true, joinedAt: 1 }, x: { online: false, joinedAt: 0 }, b: { online: true, joinedAt: 2 } };

test('Thứ tự vào phòng, bỏ người đang mất mạng', () => assert.deepEqual(seatOrder(players), ['a', 'b', 'c']));

test('Người đi trước ngẫu nhiên, thứ tự vòng ngồi giữ nguyên', () => {
  const at = (r) => spinSeats(['a', 'b', 'c'], null, () => r);
  assert.deepEqual([at(0), at(0.4), at(0.99)], [['a', 'b', 'c'], ['b', 'c', 'a'], ['c', 'a', 'b']]);
  assert.deepEqual(spinSeats([], null), []);
});

test('Bắn tàu: ai trong hai người cũng có thể bắn trước', () => {
  const first = (r) => { const g = ships.create(spinSeats(['a', 'b'], null, () => r), {}, Math.random); g.phase = 'fire'; return ships.waitingOn(g)[0]; };
  assert.deepEqual([first(0.1), first(0.9)], ['a', 'b']);
});

test('Đánh bài chơi ván tiếp: giữ vòng ngồi cũ, người mới ngồi cuối', () => {
  assert.deepEqual(spinSeats(['a', 'b', 'c', 'd'], ['c', 'x', 'a', 'b'], () => 0.9), ['c', 'a', 'b', 'd']);
});

test('Ván sau xoay vòng: người kế được đi trước, hết vòng thì về người đầu', async () => {
  const { nextSeats } = await import('../js/seats.js');
  const room = ['a', 'b', 'c'];
  let s = nextSeats(room, null, () => 0.4);
  const firsts = [s[0]];
  for (let k = 0; k < 5; k++) { s = nextSeats(room, s); firsts.push(s[0]); }
  assert.deepEqual(firsts, ['b', 'c', 'a', 'b', 'c', 'a']);
  assert.deepEqual(nextSeats(['a', 'b'], ['a', 'b']), ['b', 'a']);
  assert.deepEqual(nextSeats(['a', 'c', 'd'], ['a', 'b', 'c']), ['c', 'a', 'd'], 'người kế đã rời, người mới ngồi cuối');
  assert.deepEqual(nextSeats(['x', 'y'], ['a', 'b'], () => 0), ['x', 'y'], 'không còn ai của ván trước');
});

test('Về sảnh làm mất dữ liệu ván nhưng vòng xoay vẫn nhớ theo phòng và theo trò', async () => {
  const { seatsFor, spinSeats: keep } = await import('../js/seats.js');
  const room = ['a', 'b', 'c'], at = (key, next) => seatsFor(key, room, null, next)[0];
  const x = at('P1:ships'), y = at('P1:ships'), z = at('P1:ships');
  assert.deepEqual([...new Set([x, y, z])].sort(), room);
  assert.equal(at('P1:ships'), x);
  const d = at('P1:poker', keep);
  assert.equal(at('P1:poker', keep), d, 'trò tự xoay nhà cái thì giữ nguyên vòng ngồi');
  assert.deepEqual(seatsFor('P2:ships', room, ['b', 'c', 'a'])[0], 'c', 'tải lại trang thì theo ván đang lưu');
});
