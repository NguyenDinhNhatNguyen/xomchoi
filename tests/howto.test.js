// The pictures in "Cách đi từng quân" must show the moves of the written rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HOWTO, howtoBoard } from '../js/games/board/howto.js';
import { guide, MOVES } from '../js/help.js';

const marks = (kind, name) => { const card = HOWTO[kind].find((c) => c.name.startsWith(name)), b = howtoBoard(kind, card); return [...b.marks].map(([i, take]) => `${i % b.w},${Math.floor(i / b.w)}${take ? 'x' : ''}`).sort().join(' '); };
const list = (...a) => a.sort().join(' ');

test('Cờ tướng: từng quân đi đúng', () => {
  assert.equal(marks('xiangqi', 'Tướng'), list('4,7', '4,9', '3,8', '5,8'));
  assert.equal(marks('xiangqi', 'Sĩ'), list('3,7', '5,7', '3,9', '5,9'));
  assert.equal(marks('xiangqi', 'Tượng'), list('2,5', '2,9', '6,9'), 'bị cản một hướng');
  assert.equal(marks('xiangqi', 'Mã'), list('6,5', '6,7', '2,5', '2,7', '3,8', '5,8'), 'bị cản hướng lên');
  assert.ok(marks('xiangqi', 'Xe').includes('6,6x') && !marks('xiangqi', 'Xe').includes('7,6'));
  assert.ok(marks('xiangqi', 'Pháo').includes('6,6x') && !marks('xiangqi', 'Pháo').includes('5,6'));
  assert.equal(marks('xiangqi', 'Tốt'), list('2,5', '5,2', '4,3', '6,3'));
});

test('Cờ vua: từng quân đi đúng', () => {
  assert.equal(marks('chess', 'Vua').split(' ').length, 8);
  assert.equal(marks('chess', 'Mã'), list('0,1', '0,3', '1,0', '3,0', '4,1', '4,3', '1,4', '3,4'));
  assert.equal(marks('chess', 'Tốt'), list('1,5', '1,4', '4,3', '3,3x', '5,3x'));
  assert.equal(marks('chess', 'Nhập thành'), list('2,7', '6,7'));
  assert.equal(marks('chess', 'Bắt tốt'), list('3,2', '4,2'));
});

test('Shogi: từng quân đi đúng', () => {
  const gold = list('4,4', '3,4', '5,4', '3,5', '5,5', '4,6');
  assert.equal(marks('shogi', 'Vua').split(' ').length, 8); assert.equal(marks('shogi', 'Kim'), gold); assert.equal(marks('shogi', 'Ngân, Mã'), gold);
  assert.equal(marks('shogi', 'Ngân (銀)'), list('4,4', '3,4', '5,4', '3,6', '5,6'));
  assert.equal(marks('shogi', 'Mã'), list('3,3', '5,3')); assert.equal(marks('shogi', 'Tốt'), '4,4'); assert.equal(marks('shogi', 'Hương'), list('4,4', '4,3', '4,2', '4,1', '4,0'));
});

test('Cờ thú: đi thường, bơi, nhảy hồ', () => {
  assert.equal(marks('jungle', 'Mọi con'), list('2,6', '4,6', '3,5', '3,7'));
  assert.equal(marks('jungle', 'Chuột'), list('0,3', '0,5', '1,4'));
  assert.equal(marks('jungle', 'Sư tử'), list('3,3', '3,5', '6,4'), 'Chuột cản bên trái');
});

test('Hướng dẫn chữ cũng có đủ từng quân', () => {
  for (const k of Object.keys(HOWTO)) assert.equal(guide(k).sections.find(([x]) => x === MOVES)[1].length, HOWTO[k].length, k);
});

test('Cờ Tư Lệnh: hình cách đi khớp luật', () => {
  const near = list('5,8', '7,8', '6,7', '6,9'), diag = ['5,7', '7,7', '5,9', '7,9'];
  assert.equal(marks('triarmy', 'Sở'), ''); assert.equal(marks('triarmy', 'Bộ binh'), near); assert.equal(marks('triarmy', 'Dân quân'), list(...near.split(' '), ...diag));
  assert.equal(marks('triarmy', 'Xe tăng'), list(...near.split(' '), '4,8', '8,8', '6,6', '6,10'));
  const c = marks('triarmy', 'Tư lệnh'); assert.ok(c.includes('6,7x') && !c.includes('9,8') && c.includes('2,8') && !c.includes('1,8'));
  const a = marks('triarmy', 'Pháo'); assert.ok(a.includes('8,8x') && !a.includes('7,8') && !a.includes('9,8'));
  const n = marks('triarmy', 'Hải quân'); assert.ok(n.includes('5,9x') && n.includes('2,9x') && n.includes('4,6') && !n.includes('5,6') && !n.includes('3,7'));
  assert.ok(marks('triarmy', 'Quân nặng').includes('5,5')); assert.equal(marks('triarmy', 'Anh hùng').split(' ').length, 16);
});
