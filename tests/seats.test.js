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
