// Bài lá mốc 4: bài cào BC1-BC4 (docs/deck-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as bc from '../js/games/deck/baicao.js';
import { createGame, publicFor, privateFor } from '../js/games/deck/engine.js';
import { RANKS } from '../js/games/deck/cards.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const S = { s: 0, c: 1, d: 2, h: 3 };
const c = (txt) => { const m = txt.match(/^(10|[2-9JQKA])([scdh])$/); return RANKS.indexOf(m[1]) * 4 + S[m[2]]; };
const cs = (txt) => txt.split(' ').map(c);

test('BC2, BC3: tính nút và ba tây', () => {
  assert.equal(bc.score(cs('As 2d 6h')), 9);
  assert.equal(bc.score(cs('9s 8d 3h')), 0);
  assert.equal(bc.score(cs('Ks 10d 7h')), 7);
  assert.ok(bc.score(cs('Js Qd Kh')) > bc.score(cs('As 2d 6h')), 'ba tây lớn hơn 9 nút');
  assert.ok(bc.score(cs('Js Jd Kh')) > bc.score(cs('As 2d 6h')));
});

function settled(hands) {
  const seats = Object.keys(hands);
  const g = bc.create(seats, {}, seeded(1));
  for (const [u, t] of Object.entries(hands)) g.hands[u] = cs(t);
  return bc.end(g);
}
const net = (e, seats) => Object.fromEntries(seats.map((u) => [u, e.transfers.reduce((s, [f, t, a]) => s + (t === u ? a : 0) - (f === u ? a : 0), 0)]));

test('BC4: người lớn nhất ăn phần góp của mọi người', () => {
  const e = settled({ a: 'As 2d 6h', b: '9s 8d 3h', c: 'Ks 10d 7h' });
  assert.equal(e.winner, 'a');
  assert.deepEqual(net(e, ['a', 'b', 'c']), { a: 40, b: -20, c: -20 });
});

test('BC4: bằng điểm thì chia đều, lẻ cho người ngồi trước', () => {
  const e = settled({ a: 'As 2d 6h', b: '3s 3d 3h', c: '4s 4d Ah', d: '2s 2c 3c' });
  assert.deepEqual(net(e, ['a', 'b', 'c', 'd']), { a: 8, b: 6, c: 6, d: -20 }, 'ba người 9 nút chia 20 của d, lẻ 2 cho a');
  const f = settled({ a: 'As 2d 6h', b: '3s 3d 3h', c: '2s 2c 3c', d: '2h 2d 3d', e: '4c 6c Ks' });
  assert.deepEqual(net(f, ['a', 'b', 'c', 'd', 'e']), { a: 30, b: 30, c: -20, d: -20, e: -20 });
});

test('BC1: chia xong là có kết quả, tổng điểm không đổi, người nghèo trả đủ số mình có', () => {
  const s = createGame({ seats: ['a', 'b', 'c'], kind: 'baicao', points: { a: 10, b: 1000, c: 1000 }, rng: seeded(9) });
  assert.equal(s.phase, 'over');
  assert.equal(Object.values(s.points).reduce((x, y) => x + y), 2010);
  assert.deepEqual(publicFor(s).waiting, []);
  assert.equal(privateFor(s, 'a').view.hand.length, 3);
  assert.equal(Object.keys(publicFor(s).view.reveal).length, 3, 'hết ván thì lật bài mọi người');
});
