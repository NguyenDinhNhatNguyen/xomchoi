// Mạt chược MC1-MC11 (docs/fun-rules.md). Tiles: Vạn 0-8, Đồng 9-17, Sách 18-26, gió 27-30, rồng 31-33, Hoa Mùa 34-41.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as mc from '../js/games/fun/mahjong.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const V = (n) => n - 1, D = (n) => 8 + n, S = (n) => 17 + n;
const EAST = 27, SOUTH = 28, RED = 31, GREEN = 32, WHITE = 33;
const seats = ['a', 'b', 'c', 'd'];
const ctx = { self: false, kongDraw: false, lastTile: false, seatWind: 1, roundWind: 0, flowers: [] };

test('MC1, MC3: 136 quân kiểu đơn giản, 144 quân kiểu Quảng Đông; nhà cái 14 quân', () => {
  const g = mc.create(seats, { mode: 'simple4' }, seeded(1));
  const all = (x) => x.wall.length + seats.reduce((n, u) => n + x.hand[u].length + x.flowers[u].length, 0);
  assert.equal(all(g), 136);
  assert.equal(g.hand.a.length, 14);
  assert.equal(g.hand.b.length, 13);
  const h = mc.create(seats, { mode: 'hk4' }, seeded(2));
  assert.equal(all(h), 144);
  for (const u of seats) assert.ok(!h.hand[u].some(mc.isBonus), 'Hoa Mùa không nằm trên tay');
});

test('MC6: nhận đúng bài ù', () => {
  const chows = [V(1), V(2), V(3), V(4), V(5), V(6), D(7), D(8), D(9), S(2), S(3), S(4), RED, RED];
  assert.ok(mc.isWin(chows, [], 'simple'));
  assert.ok(!mc.isWin([...chows.slice(0, 13), WHITE], [], 'simple'));
  const pairs = [V(1), V(1), V(3), V(3), D(2), D(2), D(9), D(9), S(5), S(5), EAST, EAST, RED, RED];
  assert.ok(!mc.isWin(pairs, [], 'simple'), 'Bảy đôi chỉ có ở kiểu Quảng Đông');
  assert.ok(mc.isWin(pairs, [], 'hk'));
  const orphans = [V(1), V(9), D(1), D(9), S(1), S(9), 27, 28, 29, 30, RED, GREEN, WHITE, WHITE];
  assert.ok(!mc.isWin(orphans, [], 'simple'));
  assert.ok(mc.isWin(orphans, [], 'hk'));
  // one meld down: 3 sets + pair left in hand
  assert.ok(mc.isWin([V(1), V(2), V(3), D(5), D(5), D(5), S(7), S(8), S(9), GREEN, GREEN], [{ type: 'pung', tiles: [EAST, EAST, EAST], open: true }], 'simple'));
});

test('MC7: điểm kiểu đơn giản', () => {
  const hand = [V(1), V(2), V(3), V(4), V(5), V(6), V(7), V(8), V(9), V(2), V(3), V(4), V(5), V(5)];
  const r = mc.scoreHand(hand, [], 'simple', { ...ctx, self: true });
  // 1 base + tự bốc 1 + không ăn phỗng 1 + thanh một màu 6
  assert.equal(r.pts, 9);
  const mixed = mc.scoreHand([D(1), D(1), D(1), D(5), D(6), D(7), RED, RED, RED, EAST, EAST], [{ type: 'pung', tiles: [D(9), D(9), D(9)], open: true }], 'simple', { ...ctx, seatWind: 0 });
  // 1 + hỗn một màu 3 + rồng 1 (đôi Đông không tính)
  assert.equal(mixed.pts, 5);
});

test('MC8: Quảng Đông phải đủ 3 phan mới được ù', () => {
  const plain = [V(1), V(2), V(3), D(4), D(5), D(6), S(7), S(8), S(9), S(2), S(3), S(4), V(9), V(9)];
  const low = mc.scoreHand(plain, [], 'hk', { ...ctx, flowers: [34] });
  assert.ok(low.pts < mc.HK_MIN, `chỉ có ${low.pts} phan`);
  const g = mc.create(seats, { mode: 'hk4' }, seeded(3));
  Object.assign(g, { turn: 1, phase: 'discard', drawn: null });
  g.flowers.c = [34];
  g.hand.c = plain.filter((_, i) => i !== 13);
  g.hand.b = [V(9), D(1), D(1), D(1), ...Array(10).fill(S(1))].slice(0, 14);
  mc.apply(g, 'b', { kind: 'discard', tile: V(9) }, seeded(4));
  assert.ok(!(g.claim?.opts.c ?? []).includes('win'), 'c không được ù vì thiếu phan');
});

test('MC5: Ù trước, rồi Phỗng, rồi mới Ăn', () => {
  const g = mc.create(seats, { mode: 'simple4' }, seeded(5));
  Object.assign(g, { turn: 0, phase: 'discard', drawn: null });
  g.hand.a = [D(5), ...Array(13).fill(EAST)];
  g.hand.b = [D(3), D(4), V(1), V(1), V(1), V(2), V(2), V(2), V(3), V(3), V(3), V(4), V(4)]; // can chow, next seat
  g.hand.c = [D(5), D(5), S(1), S(2), S(3), S(4), S(5), S(6), S(7), S(8), S(9), V(9), V(7)]; // can pung, cannot win
  g.hand.d = [S(1), S(1), S(1), S(2), S(2), S(2), S(3), S(3), S(3), S(4), S(4), S(4), D(5)]; // can win (pair of D5)
  mc.apply(g, 'a', { kind: 'discard', tile: D(5) }, seeded(6));
  assert.deepEqual(Object.keys(g.claim.opts).sort(), ['b', 'c', 'd']);
  mc.apply(g, 'b', { kind: 'chow', use: [D(3), D(4)] }, seeded(6));
  mc.apply(g, 'c', { kind: 'pung' }, seeded(6));
  assert.equal(g.phase, 'claim', 'còn chờ d');
  const before = g.scores.d;
  mc.apply(g, 'd', { kind: 'win' }, seeded(6));
  assert.ok(g.scores.d > before, 'd ù');
  assert.equal(g.scores.a, -(g.scores.d - before), 'MC9: người đánh trả hết');
  assert.equal(g.handNo, 1);

  const p = mc.create(seats, { mode: 'simple4' }, seeded(7));
  Object.assign(p, { turn: 0, phase: 'discard', drawn: null });
  p.hand.a = [D(5), ...Array(13).fill(EAST)];
  p.hand.b = [D(3), D(4), V(1), V(3), V(5), V(7), D(1), D(7), D(9), S(1), S(3), S(5), S(7)];
  p.hand.c = [D(5), D(5), S(1), S(3), S(5), S(7), S(9), V(1), V(3), V(5), V(7), EAST, SOUTH];
  p.hand.d = Array(13).fill(WHITE);
  mc.apply(p, 'a', { kind: 'discard', tile: D(5) }, seeded(8));
  mc.apply(p, 'b', { kind: 'chow', use: [D(3), D(4)] }, seeded(8));
  mc.apply(p, 'c', { kind: 'pung' }, seeded(8));
  assert.equal(p.seats[p.turn], 'c', 'phỗng thắng ăn');
  assert.equal(p.melds.c[0].type, 'pung');
  assert.equal(p.melds.b.length, 0);
  assert.equal(p.hand.c.length, 11, 'phỗng xong thì đánh, không bốc');
});

test('MC4: kháng ẩn rồi bốc bù', () => {
  const g = mc.create(seats, { mode: 'simple4' }, seeded(9));
  Object.assign(g, { turn: 0, phase: 'discard', drawn: null });
  g.hand.a = [RED, RED, RED, RED, ...Array(10).fill(V(1))];
  const wall = g.wall.length;
  mc.apply(g, 'a', { kind: 'kong', tile: RED }, seeded(9));
  assert.equal(g.melds.a[0].type, 'kong');
  assert.equal(g.melds.a[0].open, false);
  assert.equal(g.hand.a.length, 11);
  assert.equal(g.wall.length, wall - 1);
  assert.equal(g.kongDraw, true);
});

test('MC9, MC10: tự bốc thì mỗi người trả; hết số ván thì kết thúc', () => {
  const g = mc.create(seats, { mode: 'simple4' }, seeded(10));
  Object.assign(g, { turn: 2, phase: 'discard', drawn: S(5), kongDraw: false });
  g.hand.c = [V(1), V(2), V(3), V(4), V(5), V(6), D(7), D(8), D(9), S(2), S(3), S(4), S(5), S(5)];
  mc.apply(g, 'c', { kind: 'tsumo' }, seeded(10));
  const pts = g.last.pts;
  assert.equal(g.scores.c, pts * 3);
  for (const u of ['a', 'b', 'd']) assert.equal(g.scores[u], -pts);
  assert.equal(g.handNo, 1);
  assert.equal(g.dealer, 1, 'nhà cái chuyển sang người kế');
  g.handNo = 3;
  Object.assign(g, { turn: 0, phase: 'discard', drawn: null });
  g.hand.a = [V(1), V(2), V(3), V(4), V(5), V(6), D(7), D(8), D(9), S(2), S(3), S(4), S(5), S(5)];
  mc.apply(g, 'a', { kind: 'tsumo' }, seeded(11));
  assert.ok(mc.end(g), 'hết 4 ván');
});

test('MC11: hết giờ lúc chờ ăn quân thì bỏ qua, tới lượt thì đánh quân vừa bốc', () => {
  const g = mc.create(seats, { mode: 'simple4' }, seeded(12));
  Object.assign(g, { turn: 1, phase: 'discard' });
  g.hand.b = [V(1), V(3), V(5), V(7), D(1), D(3), D(5), D(7), S(1), S(3), S(5), S(7), EAST, RED];
  g.drawn = RED;
  g.hand.c = [RED, RED, V(2), V(4), V(6), V(8), D(2), D(4), D(6), D(8), S(2), S(4), S(6)];
  mc.timeout(g, seeded(1));
  assert.deepEqual(g.discards.b, [RED], 'đánh quân vừa bốc');
  assert.equal(g.phase, 'claim', 'c có thể phỗng');
  mc.timeout(g, seeded(1));
  assert.equal(g.melds.c.length, 0, 'hết giờ thì coi như bỏ qua');
  assert.equal(g.seats[g.turn], 'c', 'tới lượt người kế bốc');
});

test('Bot đấu bot: cả hai kiểu đều kết thúc', () => {
  for (const mode of ['simple4', 'hk4']) for (const level of ['easy', 'hard']) for (const seed of [1, 2]) {
    const rng = seeded(seed * 13 + mode.length);
    let s = createGame({ seats, kind: 'mahjong', opts: { mode }, rng });
    for (let k = 0; k < 6000 && s.phase === 'play'; k++) {
      const u = publicFor(s).waiting[0];
      const a = think('mahjong', privateFor(s, u).view, publicFor(s), u, level, rng);
      assert.ok(a, 'bot phải trả lời');
      s = submit(s, u, a, rng);
    }
    assert.equal(s.phase, 'over', `${mode} ${level} ${seed}`);
  }
});
