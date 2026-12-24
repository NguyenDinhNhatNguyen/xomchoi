// Tham thì thâm TT1-TT7 (docs/fun-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as tt from '../js/games/fun/greed.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const R = seeded(3);

test('TT1: bộ bài đúng số lá', () => {
  const d = tt.DECK;
  const count = (c) => d.filter((x) => x === c).length;
  assert.equal(count(0), 1);
  for (let n = 1; n <= 12; n++) assert.equal(count(n), n, `số ${n}`);
  for (const m of ['+2', '+4', '+6', '+8', '+10', 'x2']) assert.equal(count(m), 1, m);
  for (const a of ['freeze', 'three', 'charm']) assert.equal(count(a), 3, a);
});

// A rigged deck: the next cards drawn come from the end of `top`.
const rig = (g, ...top) => { g.deck = [...g.deck.filter((c) => typeof c !== 'number' || c > 12), ...top.reverse()]; };
const fresh = (n = 3) => {
  const g = tt.create(['a', 'b', 'c'].slice(0, n), {}, seeded(1));
  for (const u of g.seats) Object.assign(g.p[u], { cards: [], mods: [], charm: false, state: 'in' });
  g.turn = 0; g.phase = 'turn';
  return g;
};

test('TT2-TT3: rút trùng thì nổ, có bùa thì cứu', () => {
  const g = fresh();
  g.p.a.cards = [5, 7];
  rig(g, 7);
  tt.apply(g, 'a', { kind: 'hit' }, R);
  assert.equal(g.p.a.state, 'bust');
  const h = fresh();
  h.p.a.cards = [5, 7]; h.p.a.charm = true;
  rig(h, 7);
  tt.apply(h, 'a', { kind: 'hit' }, R);
  assert.equal(h.p.a.state, 'in');
  assert.equal(h.p.a.charm, false);
  assert.deepEqual(h.p.a.cards, [5, 7]);
});

test('TT4: Ngồi im bắt người được chọn dừng, Bốc thêm 3 bắt rút 3 lá', () => {
  const g = fresh();
  rig(g, 'freeze');
  tt.apply(g, 'a', { kind: 'hit' }, R);
  assert.equal(g.phase, 'target');
  tt.apply(g, 'a', { kind: 'target', who: 'b' }, R);
  assert.equal(g.p.b.state, 'stay');
  const h = fresh();
  rig(h, 'three', 1, 2, 3);
  tt.apply(h, 'a', { kind: 'hit' }, R);
  tt.apply(h, 'a', { kind: 'target', who: 'c' }, R);
  assert.deepEqual(h.p.c.cards, [1, 2, 3]);
});

test('TT5-TT6: đủ 7 số thì thưởng 15 và hết vòng, tính điểm nhân đôi rồi cộng', () => {
  assert.equal(tt.roundScore({ cards: [1, 2, 3], mods: ['x2', '+4'], state: 'stay' }), 16);
  assert.equal(tt.roundScore({ cards: [1, 2, 3], mods: [], state: 'bust' }), 0);
  const g = fresh();
  g.p.a.cards = [0, 1, 2, 3, 4, 5];
  rig(g, 6);
  tt.apply(g, 'a', { kind: 'hit' }, R);
  assert.equal(g.scores.a, 21 + 15, 'tổng 0..6 = 21 cộng 15');
  assert.equal(g.round, 2, 'sang vòng mới');
});

test('TT7: bot đấu bot và hết giờ, ván kết thúc khi có người đạt 200', () => {
  for (const n of [3, 5, 8]) for (const level of ['easy', 'hard']) for (let seed = 1; seed <= 3; seed++) {
    const rng = seeded(seed * 7 + n);
    let s = createGame({ seats: Array.from({ length: n }, (_, i) => 'p' + i), kind: 'greed', opts: {}, rng });
    for (let k = 0; k < 6000 && s.phase === 'play'; k++) {
      if (k % 7 === 6) { s = timeout(s, rng); continue; }
      const u = publicFor(s).waiting[0];
      s = submit(s, u, think('greed', privateFor(s, u).view, publicFor(s), u, level, rng), rng);
    }
    assert.equal(s.phase, 'over', `${n} người ${level} seed ${seed}`);
    assert.ok(Math.max(...Object.values(s.g.scores)) >= 200);
  }
});
