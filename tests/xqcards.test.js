// Tam Cúc (TC1-TC10) and Mạt chược cờ tướng (MX1-MX6), tests written from docs/fun-rules.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/games/fun/tamcuc.js';
import * as M from '../js/games/fun/xqmahjong.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const D = 0, B = 7; // red, black; type: 0 Tướng 1 Sĩ 2 Tượng 3 Xe 4 Pháo 5 Mã 6 Tốt
const tally = (a) => a.reduce((o, k) => ({ ...o, [k]: (o[k] ?? 0) + 1 }), {});
const table = (hands, extra = {}) => { const seats = Object.keys(hands), g = T.create(seats, { rules: extra.rules }, seeded(1)); return Object.assign(g, { phase: 'lead', lead: 0, trick: 0, plays: {}, need: 0, shows: [], hand: structuredClone(hands), taken: Object.fromEntries(seats.map((u) => [u, 0])) }, extra); };
const all = (g, acts) => { for (const [u, cards] of acts) g = T.apply(g, u, { kind: 'play', cards }, seeded(1)).g; return g; };

test('TC1 Bộ bài 32 lá, 2 người 16 lá, 4 người 8 lá, 3 người bỏ hai Tốt còn 10 lá', () => {
  for (const [n, k] of [[2, 16], [3, 10], [4, 8]]) {
    const g = T.create('abcd'.slice(0, n).split(''), {}, seeded(n)), deck = Object.values(g.hand).flat(); assert.ok(Object.values(g.hand).every((h) => h.length === k));
    const c = tally(deck); assert.equal(c[D], 1); assert.equal(c[B], 1); for (const t of [1, 2, 3, 4, 5]) { assert.equal(c[D + t], 2); assert.equal(c[B + t], 2); } assert.equal(c[D + 6], n === 3 ? 4 : 5); assert.equal(c[B + 6], n === 3 ? 4 : 5);
  }
});
test('TC2-TC3 Gọi một, đôi giống nhau cùng màu, bộ ba cùng màu', () => {
  for (const ok of [[D + 3], [B + 5, B + 5], [D, D + 1, D + 2], [B + 5, B + 3, B + 4]]) assert.ok(T.power(ok) != null, ok.join());
  for (const bad of [[D + 3, B + 3], [D + 3, D + 4], [D, D + 1, B + 2], [B + 6, B + 6, B + 6], [D + 2, D + 3, D + 4], [1, 1, 1, 1], []]) assert.equal(T.power(bad), null, bad.join());
});
test('TC4 Thứ tự: Tướng Sĩ Tượng Xe Pháo Mã Tốt, cùng loại thì đỏ hơn đen, bộ Tướng hơn bộ Xe', () => {
  const line = [0, 7, 1, 8, 2, 9, 3, 10, 4, 11, 5, 12, 6, 13].map((k) => T.power([k])); assert.deepEqual([...line].sort((a, b) => b - a), line); assert.equal(new Set(line).size, 14);
  assert.ok(T.power([B, B + 1, B + 2]) > T.power([D + 3, D + 4, D + 5])); assert.ok(T.power([D + 5, D + 5]) > T.power([B + 5, B + 5]));
});
test('TC5-TC6 Người gọi ra trước, ba người kia chọn kín cùng số lá, lớn nhất ăn hết và gọi tiếp', () => {
  let g = table({ a: [B + 3, B + 6], b: [D + 3, D + 6], c: [B + 1, B + 6], d: [D + 6, D + 6] });
  assert.deepEqual(T.waitingOn(g), ['a']); g = all(g, [['a', [B + 3]]]); assert.deepEqual(T.waitingOn(g).sort(), ['b', 'c', 'd']);
  assert.ok(!JSON.stringify(T.view(g, 'b')).includes(`"cards":[${B + 3}]`), 'lá gọi còn úp');
  assert.throws(() => T.apply(g, 'b', { kind: 'play', cards: [D + 3, D + 6] }, seeded(1))); assert.throws(() => T.apply(g, 'b', { kind: 'play', cards: [D] }, seeded(1)));
  g = all(g, [['d', [D + 6]], ['b', [D + 3]], ['c', [B + 1]]]); assert.equal(g.taken.c, 4); assert.deepEqual(T.waitingOn(g), ['c']); assert.equal(g.last.winner, 'c');
});
test('TC6 Không có đôi thì úp bỏ, không được tranh và không lộ lá đã úp. Bằng nhau thì người gần người gọi hơn được', () => {
  let g = table({ a: [B + 6, B + 6, D + 1], b: [D, D + 1, D + 2], c: [D + 5, D + 5, B + 2] }); g = all(g, [['a', [B + 6, B + 6]], ['b', [D, D + 1]], ['c', [D + 5, D + 5]]]);
  assert.equal(g.last.winner, 'c'); assert.equal(g.taken.c, 6); const p = T.view(g, 'a').last.plays.find((x) => x.u === 'b'); assert.equal(p.cards, null); assert.equal(p.n, 2);
  g = all(table({ a: [B + 6, B], b: [D + 3, B], c: [D + 3, B] }), [['a', [B + 6]], ['c', [D + 3]], ['b', [D + 3]]]); assert.equal(g.last.winner, 'b');
});
test('TC7 Hết bài thì ai thu nhiều quân nhất thắng', () => {
  let g = table({ a: [D], b: [B] }, { hands: 1 }); g = all(g, [['a', [D]], ['b', [B]]]); assert.deepEqual(T.end(g).winners, ['a']); assert.equal(g.scores.a, 2);
});
test('TC8 Luật thêm: lượt đầu không ra Tướng, Sĩ. Ba người thì cấm cả Tượng', () => {
  const rules = { ban: true }, four = { a: [D, D + 1, D + 2], b: [6, 6, 6], c: [6, 6, 6], d: [6, 6, 6] };
  const g = table(four, { rules }); assert.throws(() => T.apply(g, 'a', { kind: 'play', cards: [D] }, seeded(1))); assert.throws(() => T.apply(g, 'a', { kind: 'play', cards: [D, D + 1, D + 2] }, seeded(1)));
  assert.ok(T.apply(table(four, { rules }), 'a', { kind: 'play', cards: [D + 2] }, seeded(1))); assert.ok(T.apply(table(four), 'a', { kind: 'play', cards: [D] }, seeded(1)));
  assert.throws(() => T.apply(table({ a: [D + 2, D + 3], b: [6, 6], c: [6, 6] }, { rules }), 'a', { kind: 'play', cards: [D + 2] }, seeded(1)));
});
test('TC9 Luật thêm: kết đôi Tốt đen cộng 2, kết ba Xe Pháo Mã đen cộng 3, bị đè thì người đè được gấp đôi', () => {
  const run = (rules, a, b) => { const n = a.length, g = all(table({ a, b }, { rules, hands: 1 }), [['a', a], ['b', b]]); return [g.scores.a, g.scores.b, n]; };
  const two = [B + 6, B + 6], three = [B + 3, B + 4, B + 5];
  assert.deepEqual(run({ close: true }, two, [D, B]), [6, 0, 2]); assert.deepEqual(run({}, two, [D, B]), [4, 0, 2]);
  assert.deepEqual(run({ close: true }, two, [D + 6, D + 6]), [0, 8, 2]); assert.deepEqual(run({ close: true }, three, [6, 6, 6]), [9, 0, 3]); assert.deepEqual(run({ close: true }, three, [D + 3, D + 4, D + 5]), [0, 12, 3]);
  assert.deepEqual(run({ close: true }, [D + 5, D + 5], [D, B]), [4, 0, 2], 'đôi khác không tính kết');
});
test('TC10 Luật thêm: tứ tử, ngũ tử được trình, người khác bỏ cùng số lá, ngũ tử cướp cái', () => {
  const five = { a: [D, D + 1, D + 2, D + 3, D + 4, D + 5], b: [6, 6, 6, 6, 6, B] }, g0 = table(five, { rules: { four: true }, phase: 'show', shows: ['b'] });
  assert.deepEqual(T.waitingOn(g0), ['b']); let g = T.apply(g0, 'b', { kind: 'show', yes: true }, seeded(1)).g; assert.equal(g.taken.b, 5); assert.deepEqual(T.waitingOn(g), ['a']);
  g = T.apply(g, 'a', { kind: 'play', cards: [D + 1, D + 2, D + 3, D + 4, D + 5] }, seeded(1)).g; assert.equal(g.hand.a.length, 1); assert.equal(g.taken.a, 0); assert.deepEqual(T.waitingOn(g), ['b'], 'ngũ tử cướp cái');
  const four = { a: [D, D + 1, D + 2, D + 3, D + 4], b: [6, 6, 6, 6, B] }; g = T.apply(table(four, { rules: { four: true }, phase: 'show', shows: ['b'] }), 'b', { kind: 'show', yes: true }, seeded(1)).g;
  g = T.apply(g, 'a', { kind: 'play', cards: [D + 1, D + 2, D + 3, D + 4] }, seeded(1)).g; assert.deepEqual(T.waitingOn(g), ['a'], 'tứ tử không cướp cái');
  g = T.apply(table(four, { rules: { four: true }, phase: 'show', shows: ['b'] }), 'b', { kind: 'show', yes: false }, seeded(1)).g; assert.equal(g.hand.b.length, 5); assert.deepEqual(T.waitingOn(g), ['a']);
});
test('Tam Cúc: không lộ bài. Bot đấu bot xong ván, đủ quân, mọi luật thêm', () => {
  for (const n of [2, 3, 4]) for (const level of ['easy', 'medium', 'hard']) for (let k = 1; k <= 5; k++) {
    const rng = seeded(k * 97 + n), seats = 'abcd'.slice(0, n).split(''), rules = k % 2 ? { ban: true, close: true, four: true } : {}; let s = createGame({ seats, kind: 'tamcuc', opts: { mode: 'h4', rules }, rng }), i = 0;
    assert.equal(publicFor(s).view.hand, null); assert.ok(!JSON.stringify(privateFor(s, 'a')).includes(JSON.stringify(s.g.hand.b)));
    for (; i < 900 && s.phase === 'play'; i++) { const u = publicFor(s).waiting[0]; s = k === 5 ? timeout(s, rng) : submit(s, u, think('tamcuc', privateFor(s, u).view, publicFor(s), u, level, rng), rng); }
    assert.equal(s.phase, 'over', `${n} ${level} ${k}`);
  }
});

// ---------- mạt chược cờ tướng ----------
const P = (hands, stock, extra = {}) => Object.assign(M.create(Object.keys(hands), { mode: 'h1' }, seeded(1)), { hand: structuredClone(hands), stock: [...stock], turn: 0, phase: 'discard', drawn: null, claim: null, open: null, discards: Object.fromEntries(Object.keys(hands).map((u) => [u, []])) }, extra);
test('MX1-MX2 Mỗi người 4 quân, người đi trước bốc thành 5. Bài ù là một bộ ba và một đôi', () => {
  const g = M.create(['a', 'b', 'c'], {}, seeded(2)); assert.deepEqual(g.seats.map((u) => g.hand[u].length), [5, 4, 4]); assert.equal(g.stock.length, 32 - 13);
  for (const ok of [[D + 3, D + 4, D + 5, B + 1, B + 1], [D, D + 1, D + 2, B + 6, B + 6], [B + 6, B + 6, B + 6, B + 6, B + 6], [B + 4, D + 2, B + 3, D + 2, B + 5]]) assert.ok(M.isWin(ok), ok.join());
  assert.ok(M.isWin([D, D + 1, D + 1, D + 1, D + 2]), 'Sĩ dùng cho cả bộ ba và đôi');
  for (const bad of [[D + 3, D + 4, B + 5, B + 1, B + 1], [D + 3, D + 4, D + 5, D + 1, B + 1], [D + 3, D + 3, D + 3, B + 1, B + 1], [D + 6, D + 6, B + 6, D + 1, D + 1]]) assert.ok(!M.isWin(bad), bad.join());
});
test('MX3-MX4 Bỏ một quân thì người kế tự bốc. Tự bốc ù, hoặc ù quân người khác bỏ', () => {
  let g = P({ a: [D, B, D + 1, B + 1, D + 6], b: [D + 3, D + 4, B + 2, B + 2] }, [D + 5]); g = M.apply(g, 'a', { kind: 'discard', card: D }, seeded(1)).g;
  assert.deepEqual(M.waitingOn(g), ['b']); assert.equal(g.hand.b.length, 5); assert.throws(() => M.apply(g, 'a', { kind: 'win' }, seeded(1))); g = M.apply(g, 'b', { kind: 'win' }, seeded(1)).g; assert.deepEqual(M.end(g).winners, ['b']);
  g = P({ a: [D, B, D + 1, B + 1, D + 5], b: [D + 3, D + 4, B + 2, B + 2] }, [D + 6]); g = M.apply(g, 'a', { kind: 'discard', card: D + 5 }, seeded(1)).g; assert.equal(g.phase, 'claim');
  assert.equal(M.apply(structuredClone(g), 'b', { kind: 'win' }, seeded(1)).g.last.from, 'a'); g = M.apply(g, 'b', { kind: 'pass' }, seeded(1)).g; assert.equal(g.phase, 'discard'); assert.equal(g.hand.b.length, 5);
});
test('MX5 Hai người cùng ù một quân thì người gần lượt hơn được. MX6 hết quân bốc thì hòa', () => {
  const w = [D + 3, D + 4, B + 2, B + 2]; let g = P({ a: [D, B, D + 1, B + 1, D + 5], b: [D + 6, D + 6, B + 6, B + 6], c: w, d: w }, [D + 6]);
  g = M.apply(g, 'a', { kind: 'discard', card: D + 5 }, seeded(1)).g; g = M.apply(g, 'd', { kind: 'win' }, seeded(1)).g; g = M.apply(g, 'c', { kind: 'win' }, seeded(1)).g; assert.equal(g.last.winner, 'c');
  g = P({ a: [D, B, D + 1, B + 1, D + 5], b: [D + 6, D + 6, B + 6, B + 6] }, []); g = M.apply(g, 'a', { kind: 'discard', card: D }, seeded(1)).g; assert.equal(g.last.winner, null); assert.equal(M.end(g).winners.length, 0);
});
test('Mạt chược cờ tướng: không lộ bài, bot đấu bot xong ván, bot biết ù', () => {
  let won = 0, n = 0;
  for (const c of [2, 3, 4]) for (const level of ['easy', 'medium', 'hard']) for (let k = 1; k <= 4; k++) {
    const rng = seeded(k * 53 + c), seats = 'abcd'.slice(0, c).split(''); let s = createGame({ seats, kind: 'xqmahjong', opts: { mode: 'h4' }, rng }), i = 0;
    assert.equal(publicFor(s).view.hand, null); assert.ok(!('stock' in privateFor(s, 'a').view));
    for (; i < 900 && s.phase === 'play'; i++) { const u = publicFor(s).waiting[0]; s = submit(s, u, think('xqmahjong', privateFor(s, u).view, publicFor(s), u, level, rng), rng); }
    assert.equal(s.phase, 'over'); n += 4; won += Object.values(s.g.scores).reduce((a, b) => a + b, 0);
  }
  console.log(`# ${won}/${n} ván có người ù`); assert.ok(won > n * 0.5);
});
test('TC1, MX1 Bài được xáo: hai lần chia khác nhau, không ai cầm toàn một màu theo thứ tự', () => {
  for (const E of [T, M]) { const h = (n) => { const r = seeded(n * 7919); for (let i = 0; i < 5; i++) r(); return JSON.stringify(E.create(['a', 'b', 'c', 'd'], {}, r).hand); }; assert.equal(new Set([1, 2, 3, 4, 5].map(h)).size, 5, E.name); }
});
