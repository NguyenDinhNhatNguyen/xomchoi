// Tứ sắc, TS1-TS12 in docs/fun-rules.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/games/fun/tusac.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
// c('đỏ', 'Tướng'): the kind number of a card
const COL = ['đỏ', 'vàng', 'xanh', 'trắng'], TYPE = ['Tướng', 'Sĩ', 'Tượng', 'Xe', 'Pháo', 'Mã', 'Chốt'];
const c = (col, type) => COL.indexOf(col) * 7 + TYPE.indexOf(type);
const [R, V, X, W] = [0, 7, 14, 21]; // first card of each colour
const allCards = (g) => [...g.stock, ...Object.values(g.hand).flat(), ...Object.values(g.melds).flat().flatMap((m) => m.cards), ...Object.values(g.discards).flat(), ...(g.open ? [g.open.card] : [])];
// A table where a (seat 0) has just to discard; hands are given, the stock is whatever we say.
function table(hands, stock = [], rules = {}) {
  const seats = Object.keys(hands), g = T.create(seats, { mode: 'h1', rules }, seeded(1));
  Object.assign(g, { hand: structuredClone(hands), stock: [...stock], melds: Object.fromEntries(seats.map((u) => [u, []])), discards: Object.fromEntries(seats.map((u) => [u, []])), turn: 0, phase: 'discard', open: null, claim: null });
  return g;
}

test('TS1: 112 lá, người đi đầu 21 lá, người khác 20 lá, đủ từng lá', () => {
  for (const n of [2, 3, 4]) for (let s = 1; s <= 20; s++) {
    const seats = ['a', 'b', 'c', 'd'].slice(0, n), g = T.create(seats, { mode: 'h1' }, seeded(s));
    const held = (u) => g.hand[u].length + g.melds[u].reduce((k, m) => k + m.cards.length, 0);
    assert.equal(held(seats[0]), 21);
    for (const u of seats.slice(1)) assert.equal(held(u), 20);
    const cards = allCards(g);
    assert.equal(cards.length, 112);
    for (let k = 0; k < 28; k++) assert.equal(cards.filter((x) => x === k).length, 4);
  }
  assert.equal(T.cardName(c('vàng', 'Pháo')), 'Pháo vàng');
});

test('TS2: nhận đúng bộ hợp lệ', () => {
  const ok = (cards) => T.arrange(cards).loose.length === 0;
  assert.ok(ok([R]), 'Tướng lẻ');
  assert.ok(ok([R + 1, R + 1]), 'đôi Sĩ');
  assert.ok(ok([R + 3, R + 3, R + 3]), 'khạp');
  assert.ok(ok([R, R + 1, R + 2]), 'Tướng Sĩ Tượng');
  assert.ok(ok([V + 3, V + 4, V + 5]), 'Xe Pháo Mã');
  assert.ok(ok([R + 6, V + 6, X + 6]), '3 Chốt khác màu');
  assert.ok(ok([R + 6, V + 6, X + 6, W + 6]), '4 Chốt khác màu');
  assert.ok(!ok([R + 1]), 'Sĩ lẻ');
  assert.ok(!ok([R, V + 1, R + 2]), 'khác màu');
  assert.ok(!ok([V + 3, V + 4]), 'thiếu Mã');
  assert.ok(!ok([R + 6, R + 6, V + 6]), 'hai Chốt cùng màu');
});

test('TS3: quằn có sẵn hạ ngay, khạp có sẵn không đánh ra và không xé được', () => {
  const g0 = T.create(['a', 'b'], { mode: 'h1' }, () => 0.999999); // no shuffle: neighbours are identical
  assert.ok(g0.melds.b.some((m) => m.kind === 'quan' && m.dealt) || g0.melds.a.some((m) => m.kind === 'quan' && m.dealt));
  const g = table({ a: [R + 1, R + 1, R + 1, V + 3, X + 4], b: [W + 1] });
  assert.throws(() => T.apply(g, 'a', { kind: 'discard', card: R + 1 }, seeded(1)), /khạp/i);
  assert.deepEqual(T.eats([R + 1, R + 1, R + 1, R + 2], R), [[]], 'Sĩ trong khạp không ghép Tướng Sĩ Tượng được, chỉ ăn Tướng lẻ');
});

test('TS4, TS5: người kế ăn lá vừa đánh rồi đánh ra một lá', () => {
  const g = table({ a: [V + 3, W + 2, W + 4], b: [V + 4, V + 5, X + 1, X + 2], c: [W + 1, X + 5, R + 4] }, [R + 2]);
  T.apply(g, 'a', { kind: 'discard', card: V + 3 }, seeded(1));
  assert.deepEqual(T.waitingOn(g), ['b']);
  T.apply(g, 'b', { kind: 'eat', use: [V + 4, V + 5] }, seeded(1));
  assert.deepEqual(g.melds.b[0].cards.sort((p, q) => p - q), [V + 3, V + 4, V + 5]);
  assert.equal(g.phase, 'discard');
  assert.deepEqual(T.waitingOn(g), ['b']);
  assert.throws(() => T.apply(g, 'b', { kind: 'discard', card: V + 4 }, seeded(1)), /không có/i);
});

test('TS4: không ăn thì khui, lá khui người khui được ăn trước người kế', () => {
  const g = table({ a: [R + 3, W + 2, W + 4], b: [X + 1, X + 2, W + 5], c: [X + 1, X + 2, V + 5] }, [X]);
  T.apply(g, 'a', { kind: 'discard', card: R + 3 }, seeded(1));
  assert.equal(g.phase, 'draw');
  assert.deepEqual(T.waitingOn(g), ['b'], 'không ai lấy được thì người kế khui');
  T.apply(g, 'b', { kind: 'draw' }, seeded(1));
  assert.deepEqual(T.waitingOn(g).sort(), ['b', 'c']);
  T.apply(g, 'c', { kind: 'eat', use: [X + 1, X + 2] }, seeded(1));
  T.apply(g, 'b', { kind: 'eat', use: [X + 1, X + 2] }, seeded(1));
  assert.equal(g.melds.b.length, 1);
  assert.equal(g.melds.c.length, 0);
  assert.deepEqual(T.waitingOn(g), ['b']);
});

test('TS4: người khui bỏ qua thì người kế ăn được lá đó', () => {
  const g = table({ a: [R + 3, W + 2, W + 4], b: [X + 1, X + 2, W + 5], c: [X + 1, X + 2, V + 5] }, [W + 3, X]); // the top of the stock is the last card
  T.apply(g, 'a', { kind: 'discard', card: R + 3 }, seeded(1));
  T.apply(g, 'b', { kind: 'draw' }, seeded(1));
  T.apply(g, 'b', { kind: 'pass' }, seeded(1));
  T.apply(g, 'c', { kind: 'eat', use: [X + 1, X + 2] }, seeded(1));
  assert.equal(g.melds.c.length, 1);
  assert.deepEqual(T.waitingOn(g), ['c']);
});

test('TS6: khạp chen trước người kế ăn, Tướng không chen để làm khạp', () => {
  const g = table({ a: [V + 3, W + 2, W + 4], b: [V + 4, V + 5, X + 1], c: [V + 3, V + 3, R + 4, X + 2], d: [W + 1, X + 5, R + 5] }, [R + 2]);
  T.apply(g, 'a', { kind: 'discard', card: V + 3 }, seeded(1));
  assert.deepEqual(T.waitingOn(g).sort(), ['b', 'c']);
  T.apply(g, 'b', { kind: 'eat', use: [V + 4, V + 5] }, seeded(1));
  T.apply(g, 'c', { kind: 'khap' }, seeded(1));
  assert.equal(g.melds.c[0].kind, 'khap');
  assert.equal(g.melds.b.length, 0);
  assert.deepEqual(T.waitingOn(g), ['c']);
  const k = table({ a: [V, W + 2, W + 4], b: [X + 1, X + 5, W + 1], c: [V, V, R + 4, X + 2, W + 3] }, [R + 2]);
  T.apply(k, 'a', { kind: 'discard', card: V }, seeded(1));
  assert.deepEqual(T.waitingOn(k), ['b'], 'chỉ người kế được ăn Tướng');
});

test('TS6: có khạp sẵn, lá thứ tư lật ra thì tự thành quằn', () => {
  const g = table({ a: [V + 3, W + 2, W + 4], b: [X + 1, X + 5, W + 1], c: [V + 3, V + 3, V + 3, X + 2, W + 5] }, [R + 2]);
  T.apply(g, 'a', { kind: 'discard', card: V + 3 }, seeded(1));
  assert.equal(g.melds.c[0].kind, 'quan');
  assert.equal(g.melds.c[0].cards.length, 4);
  assert.deepEqual(T.waitingOn(g), ['c'], 'rồi phải đánh một lá');
});

test('TS7, TS8: tới được ưu tiên hơn khạp, điểm đúng bảng', () => {
  const g = table({ a: [V + 3, W + 2, W + 4], b: [X + 1, X + 5, W + 1], c: [V + 3, V + 3, R + 4, W + 3], d: [V + 4, V + 5, R, X + 6, V + 6, W + 6, R + 6, X + 3, X + 3, X + 3] });
  T.apply(g, 'a', { kind: 'discard', card: V + 3 }, seeded(1));
  assert.deepEqual(T.waitingOn(g).sort(), ['c', 'd']);
  T.apply(g, 'c', { kind: 'khap' }, seeded(1));
  T.apply(g, 'd', { kind: 'win' }, seeded(1));
  assert.equal(g.done, true);
  // Xe Pháo Mã 1, Tướng 1, 4 Chốt 2, khạp có sẵn 3
  assert.equal(g.last.pts, 7);
  assert.deepEqual(g.scores, { a: -7, b: -7, c: -7, d: 21 });
});

test('TS8: quằn 6, quằn có sẵn 8, quằn Tướng 8, khạp vừa ghép 1', () => {
  const meld = (kind, cards, dealt) => ({ kind, cards, dealt });
  assert.equal(T.meldPoints(meld('quan', [1, 1, 1, 1], false)), 6);
  assert.equal(T.meldPoints(meld('quan', [1, 1, 1, 1], true)), 8);
  assert.equal(T.meldPoints(meld('quan', [0, 0, 0, 0], false)), 8);
  assert.equal(T.scoreWin([R + 1, R + 1], [], R + 1).pts, 1, 'khạp nhờ lá vừa lật');
  assert.equal(T.scoreWin([R + 1, R + 1, R + 1, V], [], null).pts, 4, 'khạp có sẵn 3 và Tướng 1');
});

test('TS7: người đi đầu có 21 lá tròn bộ thì tới ngay', () => {
  const g = table({ a: [R, R + 1, R + 2, V + 3, V + 3], b: [W + 1] });
  assert.equal(T.view(g, 'a').canWin, true);
  T.apply(g, 'a', { kind: 'win' }, seeded(1));
  assert.equal(g.last.winner, 'a');
});

test('TS9: hết nọc thì hòa, không ai mất điểm', () => {
  const g = table({ a: [V + 3, W + 2], b: [X + 1, X + 5] }, []);
  T.apply(g, 'a', { kind: 'discard', card: V + 3 }, seeded(1));
  T.apply(g, 'b', { kind: 'draw' }, seeded(1));
  assert.equal(g.done, true);
  assert.equal(g.last.winner, null);
  assert.deepEqual(g.scores, { a: 0, b: 0 });
});

test('TS11: nhân đôi khi có quằn, và người đánh ra trả thay cả bàn', () => {
  const hands = { a: [V + 3, W + 2], b: [X + 1, X + 5], c: [V + 3, V + 3, V + 3, R] };
  const run = (rules) => { const g = table(hands, [], rules); T.apply(g, 'a', { kind: 'discard', card: V + 3 }, seeded(1)); T.apply(g, 'c', { kind: 'win' }, seeded(1)); return g.scores; };
  assert.deepEqual(run({}), { a: -7, b: -7, c: 14 });
  assert.deepEqual(run({ double: true }), { a: -14, b: -14, c: 28 });
  assert.deepEqual(run({ blame: true }), { a: -14, b: 0, c: 14 });
});

test('Không ai thấy bài trên tay người khác', () => {
  const s = createGame({ seats: ['a', 'b', 'c'], kind: 'tusac', rng: seeded(4) });
  assert.equal(publicFor(s).view.hand, null);
  assert.deepEqual(privateFor(s, 'b').view.hand, [...s.g.hand.b].sort((x, y) => x - y));
  assert.ok(!JSON.stringify(privateFor(s, 'b')).includes('"stock":['), 'không lộ nọc');
});

test('Bot đấu bot: ván nào cũng xong, đủ 112 lá, tổng điểm bằng 0, điểm bài tới là số lẻ', () => {
  let wins = 0, hands = 0;
  for (const n of [2, 3, 4]) for (const level of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 4; seed++) {
    const rng = seeded(seed * 31 + n), seats = ['a', 'b', 'c', 'd'].slice(0, n);
    let s = createGame({ seats, kind: 'tusac', opts: { mode: 'h4' }, rng }), seen = 0;
    for (let k = 0; k < 6000 && s.phase === 'play'; k++) {
      const u = publicFor(s).waiting[0];
      s = submit(s, u, think('tusac', privateFor(s, u).view, publicFor(s), u, level, rng), rng);
      assert.equal(allCards(s.g).length, 112);
      if (s.g.handNo !== seen) { seen = s.g.handNo; hands++; if (s.g.last.winner) { wins++; assert.equal(s.g.last.pts % 2, 1, 'điểm phải lẻ'); } }
    }
    assert.equal(s.phase, 'over', `${n} ${level} ${seed}`);
    assert.equal(Object.values(s.g.scores).reduce((x, y) => x + y, 0), 0);
  }
  assert.ok(wins / hands > 0.6, `bot phải biết tới: ${wins}/${hands}`);
});

test('TS12: không ai làm gì thì ván vẫn chạy tới hết', () => {
  let s = createGame({ seats: ['a', 'b', 'c'], kind: 'tusac', opts: { mode: 'h1' }, rng: seeded(9) });
  for (let k = 0; k < 2000 && s.phase === 'play'; k++) s = timeout(s, seeded(k));
  assert.equal(s.phase, 'over');
});
