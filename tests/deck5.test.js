// Bài lá đợt 2: Bầu cua (BT), Ăn gian nói dối (AG), Tránh cơ (TC) in docs/deck-rules.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/deck/engine.js';
import { think } from '../js/games/deck/bot.js';
import * as bc from '../js/games/deck/baucua.js';
import * as ag from '../js/games/deck/cheat.js';
import * as tc from '../js/games/deck/hearts.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const pts = (seats, n = 1000) => Object.fromEntries(seats.map((u) => [u, n]));
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const card = (r, s) => r * 4 + s; // r: 0 = 3 ... 8 = J, 9 = Q, 10 = K, 11 = A, 12 = 2; s: ♠ ♣ ♦ ♥

test('BT2: cược vượt điểm thì bị từ chối', () => {
  const s = createGame({ seats: ['a', 'b'], kind: 'baucua', points: { a: 50, b: 1000 } });
  assert.throws(() => submit(s, 'a', { kind: 'bet', bets: { cua: 40, ca: 20 } }), /đủ điểm/);
  assert.throws(() => submit(s, 'a', { kind: 'bet', bets: { rong: 10 } }), /không hợp lệ/);
});

test('BT4: trúng k mặt ăn k lần, trượt mất tiền đặt', () => {
  assert.equal(bc.netOf({ cua: 10, ca: 20 }, ['cua', 'cua', 'ga']), 20 - 20);
  assert.equal(bc.netOf({ nai: 5 }, ['nai', 'nai', 'nai']), 15);
});

test('BT5: tổng điểm cả phòng không đổi, quỹ thiếu thì người thắng nhận ít hơn', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const seats = ['a', 'b', 'c', 'd'], rng = seeded(seed);
    let s = createGame({ seats, kind: 'baucua', points: pts(seats), rng });
    for (const u of seats) s = submit(s, u, { kind: 'bet', bets: { [bc.ANIMALS[Math.floor(rng() * 6)][0]]: 10 + Math.floor(rng() * 90) } }, rng);
    assert.equal(s.phase, 'over');
    assert.equal(sum(s.points), 4000, `seed ${seed}`);
  }
  const g = { ...bc.create(['a', 'b'], { points: pts(['a', 'b']) }), placed: { a: { cua: 100 }, b: { ga: 10 } }, dice: ['cua', 'cua', 'cua'] };
  assert.deepEqual(bc.end(g).deltas, { a: 10, b: -10 }, 'người thắng chỉ nhận được phần người thua mất');
});

test('BT3: hết giờ thì người chưa đặt ngồi ngoài, máy vẫn lắc', () => {
  let s = createGame({ seats: ['a', 'b'], kind: 'baucua', points: pts(['a', 'b']), rng: seeded(3) });
  s = submit(s, 'a', { kind: 'bet', bets: { tom: 10 } });
  s = timeout(s, seeded(4));
  assert.equal(s.phase, 'over');
  assert.equal(s.result.change.b, 0);
});

test('AG2-AG4: khai theo thứ tự A, 2, 3; bắt đúng thì người khai ôm, bắt sai thì người bắt ôm', () => {
  const g = ag.create(['a', 'b', 'c'], {}, seeded(1));
  g.hands = { a: [card(11, 0), card(5, 1)], b: [card(12, 0), card(12, 1), card(7, 2)], c: [card(0, 0), card(1, 0)] };
  ag.apply(g, 'a', { kind: 'play', cards: [card(5, 1)] }); // claims an A, lies
  assert.equal(ag.claimLabel(g.claim), '2');
  ag.apply(g, 'b', { kind: 'call' });
  assert.equal(g.reveal.taker, 'a');
  assert.equal(g.hands.a.length, 2);
  assert.equal(g.seats[g.turn], 'b', 'người bắt đi tiếp');
  ag.apply(g, 'b', { kind: 'play', cards: [card(12, 0), card(12, 1)] }); // claims two 2s, true
  ag.apply(g, 'c', { kind: 'call' });
  assert.equal(g.reveal.taker, 'c');
  assert.equal(g.hands.c.length, 4);
  assert.throws(() => ag.apply(g, 'c', { kind: 'play', cards: [] }), /1 đến 4/);
});

test('AG5: hết bài thắng khi người sau không bắt được', () => {
  const g = ag.create(['a', 'b', 'c'], {}, seeded(2));
  g.hands = { a: [card(11, 0)], b: [card(0, 0), card(1, 1)], c: [card(2, 2)] };
  ag.apply(g, 'a', { kind: 'play', cards: [card(11, 0)] });
  assert.equal(ag.end(g), null, 'chưa thắng ngay khi vừa úp lá cuối');
  ag.apply(g, 'b', { kind: 'play', cards: [card(0, 0)] });
  assert.equal(ag.end(g).winner, 'a');
});

test('AG: người khác không thấy bài trên tay và lá úp', () => {
  const s = createGame({ seats: ['a', 'b', 'c'], kind: 'cheat', points: pts(['a', 'b', 'c']), rng: seeded(5) });
  assert.equal(publicFor(s).view.hand, null);
  const s2 = submit(s, 'a', { kind: 'play', cards: [privateFor(s, 'a').view.hand[0]] });
  assert.equal(publicFor(s2).view.last.cards, undefined);
});

test('TC2-TC3: 2♣ mở đầu, theo chất, chưa vỡ cơ thì không mở cơ', () => {
  const g = tc.create(['a', 'b', 'c', 'd'], {}, seeded(1));
  const first = g.seats[g.turn];
  assert.deepEqual(tc.legal(g, first), [tc.TWO_CLUBS]);
  g.hands = { a: [card(5, 3), card(3, 1)], b: [card(6, 1), card(7, 3)], c: [card(9, 0), card(8, 3)], d: [card(4, 1), card(10, 3)] };
  Object.assign(g, { tricks: 1, turn: 0, trick: [] });
  assert.deepEqual(tc.legal(g, 'a'), [card(3, 1)], 'chưa vỡ cơ thì mở bằng lá khác');
  tc.apply(g, 'a', { kind: 'play', card: card(3, 1) });
  assert.deepEqual(tc.legal(g, 'b'), [card(6, 1)], 'có chất chuồn thì phải theo');
  assert.deepEqual(tc.legal(g, 'c').sort(), [card(8, 3), card(9, 0)].sort(), 'hết chuồn thì đánh gì cũng được');
});

test('TC4-TC5: lá lớn nhất cùng chất ăn nước, ăn trọn 26 thì đảo', () => {
  const g = tc.create(['a', 'b', 'c', 'd'], {}, seeded(1));
  g.hands = { a: [card(3, 1)], b: [card(9, 0)], c: [card(11, 1)], d: [card(5, 3)] };
  Object.assign(g, { tricks: 1, turn: 0, trick: [] });
  for (const u of ['a', 'b', 'c', 'd']) tc.apply(g, u, { kind: 'play', card: g.hands[u][0] });
  assert.equal(g.taken.c, 14, 'Q♠ 13 điểm và một lá cơ');
  g.taken = { a: 26, b: 0, c: 0, d: 0 };
  assert.deepEqual(tc.scores(g), { a: 0, b: 26, c: 26, d: 26 });
});

test('Bot đánh với bot đợt 2: ván nào cũng kết thúc, tổng điểm giữ nguyên', () => {
  const runs = [['baucua', 5], ['cheat', 3], ['cheat', 6], ['hearts', 4]];
  for (const [kind, n] of runs) {
    for (const level of ['easy', 'medium', 'hard']) {
      for (let seed = 1; seed <= 5; seed++) {
        const rng = seeded(seed * 31 + n), seats = Array.from({ length: n }, (_, i) => `p${i}`);
        let s = createGame({ seats, kind, points: pts(seats), rng });
        for (let k = 0; k < 3000 && s.phase === 'play'; k++) {
          const u = publicFor(s).waiting[0];
          const a = think(kind, privateFor(s, u).view, publicFor(s).view, u, level, rng);
          s = a ? submit(s, u, a, rng) : timeout(s, rng);
        }
        assert.equal(s.phase, 'over', `${kind} ${n} ${level} ${seed}`);
        assert.equal(sum(s.points), n * 1000);
      }
    }
  }
});
