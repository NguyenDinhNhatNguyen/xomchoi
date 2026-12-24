// Bài lá mốc 3: poker Texas Hold'em PK1-PK9 (docs/deck-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as pk from '../js/games/deck/poker.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/deck/engine.js';
import { think } from '../js/games/deck/bot.js';
import { RANKS } from '../js/games/deck/cards.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const S = { s: 0, c: 1, d: 2, h: 3 };
const c = (txt) => { const m = txt.match(/^(10|[2-9JQKA])([scdh])$/); return RANKS.indexOf(m[1]) * 4 + S[m[2]]; };
const cs = (txt) => txt.split(' ').map(c);
const cat = (txt) => pk.best(cs(txt))[0];

test('PK7: 9 loại bài', () => {
  assert.equal(cat('9h 10h Jh Qh Kh 2c 3d'), 8);
  assert.equal(cat('9h 9s 9d 9c Kh 2c 3d'), 7);
  assert.equal(cat('9h 9s 9d Kc Kh 2c 3d'), 6);
  assert.equal(cat('2h 5h 9h Jh Kh 2c 3d'), 5);
  assert.equal(cat('5h 6s 7d 8c 9h 2c Kd'), 4);
  assert.equal(cat('9h 9s 9d 4c Kh 2c 3d'), 3);
  assert.equal(cat('9h 9s 4d 4c Kh 2c 7d'), 2);
  assert.equal(cat('9h 9s 4d 5c Kh 2c 7d'), 1);
  assert.equal(cat('9h 10s 4d 5c Kh 2c 7d'), 0);
});

test('PK7: A-2-3-4-5 là sảnh nhỏ nhất, so kicker', () => {
  assert.equal(cat('Ah 2s 3d 4c 5h 9c Kd'), 4);
  assert.ok(pk.cmp(pk.best(cs('2s 3d 4c 5h 6h 9c Kd')), pk.best(cs('Ah 2s 3d 4c 5h 9c Kd'))) > 0);
  assert.ok(pk.cmp(pk.best(cs('As Ad 4c 5h 9h Jc Kd')), pk.best(cs('As Ad 4c 5h 9h Jc Qd'))) > 0, 'đôi A, K lẻ hơn Q lẻ');
  assert.equal(pk.cmp(pk.best(cs('2s 2d 9c 9h Jh Jc Ad')), pk.best(cs('3s 3d 9c 9h Jh Jc Ad'))), 0, 'hai đôi lấy J và 9, cùng lá lẻ A');
});

// stack every card: dealt from the end of the deck
function rig(seats, points, hole, board) {
  let s = createGame({ seats, kind: 'poker', points, rng: seeded(1) });
  s = structuredClone(s);
  const g = s.g;
  for (const [u, t] of Object.entries(hole)) g.hole[u] = cs(t);
  g.deck = cs(board).reverse(); // pop order: first board card last in the array
  return s;
}
const total = (s) => Object.values(s.points).reduce((a, b) => a + b, 0);

test('PK2, PK3: mù và người nói trước', () => {
  const s = createGame({ seats: ['a', 'b', 'c'], kind: 'poker', opts: { round: 0 }, points: { a: 1000, b: 1000, c: 1000 }, rng: seeded(2) });
  assert.deepEqual(s.g.bet, { a: 0, b: 5, c: 10 });
  assert.deepEqual(publicFor(s).waiting, ['a']);
  const h = createGame({ seats: ['a', 'b'], kind: 'poker', opts: { round: 0 }, points: { a: 1000, b: 1000 }, rng: seeded(2) });
  assert.deepEqual(h.g.bet, { a: 5, b: 10 }, 'hai người: nút đặt mù nhỏ');
  assert.deepEqual(publicFor(h).waiting, ['a']);
  assert.equal(publicFor(h).view.hand, null, 'người xem không thấy bài');
  assert.equal(privateFor(h, 'a').view.hand.length, 2);
});

test('PK6: mọi người bỏ bài thì người còn lại ăn', () => {
  let s = createGame({ seats: ['a', 'b', 'c'], kind: 'poker', opts: { round: 0 }, points: { a: 1000, b: 1000, c: 1000 }, rng: seeded(3) });
  s = submit(s, 'a', { kind: 'fold' });
  s = submit(s, 'b', { kind: 'fold' });
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.result.change, { a: 0, b: -5, c: 5 });
});

test('PK4, PK5: tố, theo, sang vòng sau, so bài', () => {
  let s = rig(['a', 'b'], { a: 1000, b: 1000 }, { a: 'As Ad', b: 'Ks Kd' }, '2c 7h 9s 3d 4c');
  s = submit(s, 'a', { kind: 'raise', to: 30 });
  assert.throws(() => submit(s, 'b', { kind: 'raise', to: 40 }), 'tố thêm ít hơn lần tố trước');
  s = submit(s, 'b', { kind: 'call' });
  assert.equal(s.g.board.length, 3);
  assert.deepEqual(publicFor(s).waiting, ['b'], 'sau khi lật, người sau nút nói trước');
  for (let i = 0; i < 3; i++) { s = submit(s, 'b', { kind: 'check' }); s = submit(s, 'a', { kind: 'check' }); }
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.result.change, { a: 30, b: -30 });
});

test('PK8: chia nhiều phần khi có người tất tay', () => {
  // a 100 điểm bài mạnh nhất, b 300 bài nhì, c 1000 bài yếu nhất
  let s = rig(['a', 'b', 'c'], { a: 100, b: 300, c: 1000 }, { a: 'As Ad', b: 'Ks Kd', c: '7s 8d' }, '2c 3h 9s Jd 4c');
  s = submit(s, 'a', { kind: 'allin' });
  s = submit(s, 'b', { kind: 'allin' });
  s = submit(s, 'c', { kind: 'call' });
  assert.equal(s.phase, 'over');
  // phần chính 3x100 cho a, phần phụ 2x200 cho b
  assert.deepEqual(s.result.change, { a: 200, b: 100, c: -300 });
  assert.equal(total(s), 1400);
});

test('PK8: hòa thì chia đều, lẻ cho người gần sau nút', () => {
  let s = rig(['a', 'b', 'c'], { a: 1000, b: 1000, c: 1000 }, { a: '2s 3d', b: '4s 5d', c: '4h 5c' }, 'Ac Kh Qs Jd 9c');
  s = submit(s, 'a', { kind: 'call' });
  s = submit(s, 'b', { kind: 'raise', to: 20 }); // mức tố tối thiểu: 10 + 10
  s = submit(s, 'c', { kind: 'call' });
  s = submit(s, 'a', { kind: 'fold' });
  for (let i = 0; i < 3; i++) { s = submit(s, 'b', { kind: 'check' }); s = submit(s, 'c', { kind: 'check' }); }
  // tổng 10 + 20 + 20 = 50, b và c hòa: mỗi người 25
  assert.deepEqual(s.result.change, { a: -10, b: 5, c: 5 });
});

test('PK9: hết giờ thì xem, không xem được thì bỏ bài', () => {
  let s = createGame({ seats: ['a', 'b'], kind: 'poker', opts: { round: 0 }, points: { a: 1000, b: 1000 }, rng: seeded(5) });
  s = timeout(s);
  assert.equal(s.phase, 'over', 'a phải theo mà hết giờ thì bỏ bài');
  let t = createGame({ seats: ['a', 'b'], kind: 'poker', opts: { round: 0 }, points: { a: 1000, b: 1000 }, rng: seeded(5) });
  t = submit(t, 'a', { kind: 'call' });
  t = timeout(t);
  assert.equal(t.g.board.length, 3, 'b được xem nên vòng đầu xong');
});

test('bot poker: mọi mức, ván nào cũng kết thúc, tổng điểm không đổi', () => {
  const rng = seeded(17);
  for (const level of ['easy', 'medium', 'hard']) for (let k = 0; k < 60; k++) {
    const seats = ['bot_a', 'bot_b', 'bot_c', 'bot_d', 'bot_e', 'bot_f'].slice(0, 2 + (k % 5));
    const points = Object.fromEntries(seats.map((u, i) => [u, 50 + i * 300]));
    let s = createGame({ seats, kind: 'poker', opts: { round: k }, points, rng });
    let n = 0;
    while (s.phase !== 'over' && n++ < 300) {
      const u = publicFor(s).waiting[0];
      s = submit(s, u, think('poker', privateFor(s, u).view, publicFor(s).view, u, level, rng), rng);
    }
    assert.equal(s.phase, 'over');
    assert.equal(total(s), Object.values(points).reduce((a, b) => a + b));
  }
});
