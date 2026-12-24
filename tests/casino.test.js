// Xì dách: XD13 and the Sòng bài mode SB1-SB7 (docs/deck-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as xd from '../js/games/deck/xidach.js';
import * as cz from '../js/games/deck/casino.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/deck/engine.js';
import { think } from '../js/games/deck/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
import { pokerRank } from '../js/games/deck/cards.js';
const card = (r) => Array.from({ length: 52 }, (_, i) => i).find((c) => pokerRank(c) === ({ A: 14, K: 13, Q: 12, J: 11 }[r] ?? Number(r)));
const cs = (s) => s.split(' ').map(card);
const start = (seats = ['a'], points = {}, seed = 3) => createGame({ kind: 'xidach', seats, opts: { mode: 'may' }, points: Object.fromEntries(seats.map((u) => [u, points[u] ?? 1000])), rng: seeded(seed) });
// a table already dealt; draw is taken from the end of the list
const table = (mine, house, draw = '2 2 2 2 2 2', x = {}) => { const s = start(['a']); Object.assign(s.g, { phase: 'play', bets: { a: 100 }, hands: { a: [{ cards: cs(mine), bet: 100, done: false }] }, house: cs(house), draw: cs(draw).reverse(), ...x }); return s; };
const act = (s, ...ks) => ks.reduce((g, kind) => submit(g, 'a', { kind }), s);

test('SB1, SB2: một người chơi được với máy; các kiểu khác vẫn cần 2 người; cược không quá điểm', () => {
  const s = start(['a'], { a: 60 });
  assert.throws(() => createGame({ kind: 'xidach', seats: ['a'], opts: { mode: 'nha' }, points: { a: 1000 } }));
  assert.throws(() => submit(s, 'a', { kind: 'bet', amount: 100 })); assert.equal(submit(s, 'a', { kind: 'bet', amount: 50 }).g.bets.a, 50);
  assert.equal(submit(start(['a'], { a: 7 }), 'a', { kind: 'bet', amount: 10 }).g.bets.a, 7);
});

test('SB4, SB5: máy rút tới 17 rồi dừng; thắng, thua, hòa, xì dách 1,5 lần', () => {
  const change = (s) => s.result.change.a;
  let s = act(table('K 9', '10 6', '5'), 'stand'); assert.equal(s.g.house.length, 3); assert.equal(change(s), -100);
  s = act(table('K 9', '10 7'), 'stand'); assert.equal(s.g.house.length, 2, '17 là dừng'); assert.equal(change(s), 100);
  s = act(table('K 9', 'A 6'), 'stand'); assert.equal(s.g.house.length, 2, 'A 6 là 17, cũng dừng');
  assert.equal(change(act(table('K 9', '10 9'), 'stand')), 0);
  s = act(table('5 6', '10 6', '3'), 'hit'); assert.equal(s.phase, 'play', '14 điểm thì còn được rút tiếp');
});

test('SB4: quắc thì thua ngay dù máy chưa rút; xì dách và chẵn lẻ', () => {
  const s = act(table('K 9', '10 6', '5 9'), 'hit');
  assert.equal(s.phase, 'over'); assert.equal(s.result.change.a, -100); assert.equal(s.g.house.length, 2);
  const w = (mine, house, x) => cz.worth({ cards: cs(mine), bet: 25, ...x }, cs(house));
  assert.equal(w('A K', '10 9'), 37); assert.equal(w('A K', 'A Q'), 0); assert.equal(w('7 7 7', 'A Q'), -25); assert.equal(w('A K', '7 7 7'), 37); assert.equal(w('A K', '10 9', { split: true }), 25);
});

test('SB3: gấp đôi, tách đôi, tách A; không đủ điểm thì không được', () => {
  let s = act(table('6 5', '10 7', '10'), 'double'); assert.equal(s.result.change.a, 200);
  s = act(table('8 8', '10 7', '10 3 9'), 'split'); assert.equal(s.g.hands.a.length, 2); assert.equal(cz.options(s.g, 'a').split, false);
  s = act(s, 'stand', 'hit'); assert.equal(s.g.hands.a[1].cards.length, 3); s = s.phase === 'play' ? act(s, 'stand') : s;
  assert.equal(s.result.change.a, 200);
  s = act(table('A A', '10 7', '10 10'), 'split'); assert.equal(s.phase, 'over'); assert.equal(s.result.change.a, 200, '21 sau khi tách không phải xì dách');
  const poor = table('8 8', '10 7'); poor.g.points.a = 150; assert.throws(() => act(poor, 'double')); assert.throws(() => act(poor, 'split')); assert.throws(() => act(table('8 9', '10 7'), 'split'));
});

test('SB5, SB6: lá úp của máy không lộ; hết giờ thì cược 10 rồi dằn', () => {
  let s = start(['a', 'b'], {}, 5); s = timeout(s); assert.deepEqual(s.g.bets, { a: 10, b: 10 });
  if (s.phase === 'play') { for (const v of [publicFor(s).view, privateFor(s, 'a').view]) { assert.equal(v.house.length, 1); assert.ok(!('draw' in v)); } s = timeout(s); }
  assert.equal(s.phase, 'over'); assert.ok(publicFor(s).view.house.length >= 2);
});

test('Bot đấu máy: ván nào cũng xong, không ai âm điểm, thắng thua không lệch vô lý', () => {
  const rng = seeded(77); let net = 0, bet = 0;
  for (let k = 0; k < 400; k++) {
    let s = start(['bot_1', 'bot_2', 'bot_3'], {}, k + 1), n = 0;
    while (s.phase === 'play' && n++ < 100) { const u = publicFor(s).waiting[0]; s = submit(s, u, think('xidach', privateFor(s, u).view, publicFor(s).view, u, ['easy', 'medium', 'hard'][k % 3], rng), rng); }
    assert.equal(s.phase, 'over'); for (const u of s.seats) { assert.ok(s.points[u] >= 0); if (k % 3) { net += s.result.change[u]; bet += s.g.bets[u]; } }
  }
  assert.ok(Math.abs(net / bet) < 0.15, `${net / bet}`);
});

test('XD13: mỗi người làm cái 5 ván, rời phòng thì đổi ngay; không tick thì xoay mỗi ván', () => {
  const run = (rules, n, seats = () => ['a', 'b', 'c']) => { let prev = null; return Array.from({ length: n }, (_, i) => { const g = xd.create(seats(i), { rules, round: i, prev }); prev = g; return g.dealer; }).join(''); };
  assert.equal(run({ five: true }, 16), 'aaaaabbbbbccccca');
  assert.equal(run({ five: false }, 6), 'abcabc');
  assert.equal(run({ five: true }, 4, (i) => (i < 2 ? ['a', 'b', 'c'] : ['b', 'c'])), 'aabb');
  assert.equal(xd.RULES.find((r) => r[0] === 'five')[2], false);
});
