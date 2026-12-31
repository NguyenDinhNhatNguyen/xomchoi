import test from 'node:test';
import assert from 'node:assert/strict';
import * as tl from '../js/games/deck/tienlen.js';

const C = (r, s) => (r === 2 ? 12 : r - 3) * 4 + s, S3 = 0;
const hands = () => ({ a: [C(5, 0), C(9, 1)], b: [S3, C(7, 2)], c: [C(6, 0), C(8, 3), C(10, 1)] });
const T = (rules, o = {}) => tl.create(['a', 'b', 'c'], { hands: hands(), first: 'a', rules, ...o });

test('TL2: chỉ ván đầu người có 3 bích đi trước, ván sau người thắng đi trước', () => {
  const g = T({}, { first: null });
  assert.equal(g.turn, 'b'); assert.equal(g.mustPlay, S3);
  assert.throws(() => tl.apply(g, 'b', { kind: 'play', cards: [C(7, 2)] }), /3/);
  assert.equal(T({}).turn, 'a'); assert.equal(T({}).mustPlay, null);
});

test('TL2: không ai có 3 bích thì lá nhỏ nhất đang có đi trước', () => {
  const low = (x) => { const g = tl.create(['a', 'b'], { hands: { a: [C(9, 0), C(13, 1)], b: [x, C(12, 0)] } }); return [g.turn, g.mustPlay]; };
  for (const x of [C(3, 1), C(3, 2), C(3, 3), C(4, 0)]) assert.deepEqual(low(x), ['b', x]);
});

test('TL8: bốn lá 3 tới trắng, chỉ ở ván đầu', () => {
  const h = { a: [0, 1, 2, 3, C(9, 0), C(11, 1)], b: [C(5, 0), C(6, 1)] };
  const g = tl.create(['a', 'b'], { hands: structuredClone(h) });
  assert.equal(g.winner, 'a'); assert.match(tl.end(g).text, /tứ quý 3/); assert.equal(tl.end(g).transfers[0][2], 130);
  assert.equal(tl.create(['a', 'b'], { hands: structuredClone(h), first: 'b' }).winner, null);
});

test('TL15: kết 3 bích thì người thắng ăn gấp đôi, và nước đầu không bắt đánh 3 bích', () => {
  const play = (rules) => {
    let g = T({ end3: true, ...rules }, { first: null });
    assert.equal(g.mustPlay, null); assert.equal(g.turn, 'b');
    g = tl.apply(g, 'b', { kind: 'play', cards: [C(7, 2)] }).g;
    g = tl.apply(g, 'c', { kind: 'pass' }).g; g = tl.apply(g, 'a', { kind: 'pass' }).g;
    return tl.apply(g, 'b', { kind: 'play', cards: [S3] });
  };
  const r = play({});
  assert.match(r.text, /kết 3 bích/);
  assert.deepEqual(tl.end(r.g).transfers.map((x) => x[2]).sort((x, y) => x - y), [80, 120], 'chưa đánh lá nào: 2 và 3 lá, x2, rồi lại x2');
  const off = tl.end(tl.apply({ ...T({}), turn: 'b', hands: { ...hands(), b: [S3] } }, 'b', { kind: 'play', cards: [S3] }).g).transfers.map((x) => x[2]);
  assert.deepEqual(off.sort((x, y) => x - y), [40, 60], 'tắt thì không nhân đôi');
});

test('TL15: kiểu xếp hạng chỉ nhân đôi phần người nhất nhận', () => {
  const run = (end3) => { let g = tl.create(['a', 'b', 'c'], { hands: { a: [C(9, 1), C(10, 1)], b: [S3], c: [C(8, 0)] }, first: 'b', rules: { rank: true, end3 } }); g = tl.apply(g, 'b', { kind: 'play', cards: [S3] }).g; g = tl.apply(g, 'c', { kind: 'play', cards: [C(8, 0)] }).g; return tl.end(g).transfers[0]; };
  assert.deepEqual(run(true), ['a', 'b', run(false)[2] * 2]);
});

test('TL8: 13 lá cùng chất là sảnh rồng, cùng màu mà khác chất thì không tới trắng', () => {
  for (const s of [0, 1, 2, 3]) assert.equal(tl.instantWin(Array.from({ length: 13 }, (_, r) => r * 4 + s)), 'dragon');
  assert.equal(tl.instantWin([3, 4, 5, 6, 7, 8, 9].map((r) => C(r, 2)).concat([5, 6, 8, 10, 11, 13].map((r) => C(r, 3)))), null);
});

test('TL16: 4 đôi thông có 3 bích tới trắng khi tick', () => {
  const run = [0, 1, C(4, 0), C(4, 1), C(5, 2), C(5, 3), C(6, 0), C(6, 3), C(9, 0), C(11, 1)], no3 = [1, 2, ...run.slice(2)], h = (a) => ({ a: [...a], b: [C(12, 0), C(13, 1)] });
  const go = (a, o) => tl.create(['a', 'b'], { hands: h(a), rules: { run4: true }, ...o });
  assert.equal(go(run).instant, 'run4'); assert.equal(tl.end(go(run)).transfers[0][2], 130);
  assert.equal(go(no3).winner, null, 'thiếu 3 bích'); assert.equal(go(run, { first: 'b' }).winner, null, 'chỉ ván đầu');
  assert.equal(go(run, { mode: 'north' }).winner, null, 'chỉ Miền Nam'); assert.equal(go(run, { rules: {} }).winner, null);
});
