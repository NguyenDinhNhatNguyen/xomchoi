// Lô tô LT1-LT6 (docs/fun-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as lt from '../js/games/fun/loto.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const row0 = (g, u) => g.cards[u][0][0].filter((n) => n > 0);

test('LT1: tờ dò 9 hàng, mỗi hàng 5 số, đúng cột, không trùng', () => {
  for (let s = 1; s < 20; s++) {
    const card = lt.makeCard(seeded(s));
    assert.equal(card.length, 9);
    for (const row of card) assert.equal(row.filter((n) => n > 0).length, 5);
    const all = card.flat().filter((n) => n > 0);
    assert.equal(new Set(all).size, 45);
    for (const row of card) row.forEach((n, c) => {
      if (!n) return;
      const lo = c === 0 ? 1 : c * 10, hi = c === 0 ? 9 : c === 8 ? 90 : c * 10 + 9;
      assert.ok(n >= lo && n <= hi, `${n} ở cột ${c}`);
    });
  }
});

test('LT2: chọn 1 hay 2 tờ, tự dò hay máy dò', () => {
  assert.equal(lt.create(['a'], { mode: 'manual2' }, seeded(1)).cards.a.length, 2);
  const g = lt.create(['a'], { mode: 'auto1' }, seeded(1));
  assert.equal(g.cards.a.length, 1);
  assert.equal(g.auto, true);
});

test('LT3: hết giờ thì xướng một số mới, không lặp', () => {
  const g = lt.create(['a', 'b'], {}, seeded(2));
  for (let k = 0; k < 90; k++) lt.timeout(g);
  assert.equal(new Set(g.calls).size, 90);
  lt.timeout(g);
  assert.ok(lt.end(g), 'hết số thì kết thúc');
});

test('LT4: chỉ đánh dấu số đã xướng; kinh sai bị chờ một lượt xướng; kinh đúng thì thắng', () => {
  const g = lt.create(['a', 'b'], {}, seeded(3));
  const want = row0(g, 'a');
  g.deck = g.deck.filter((n) => !want.includes(n)).concat(want.slice(0, 4));
  assert.throws(() => lt.apply(g, 'a', { kind: 'mark', n: want[0] }), /chưa được xướng/);
  for (let k = 0; k < 4; k++) lt.timeout(g);
  for (const n of want.slice(0, 4)) lt.apply(g, 'a', { kind: 'mark', n });
  lt.apply(g, 'a', { kind: 'kinh' });
  assert.equal(g.winners.length, 0, 'mới 4 số, kinh sai');
  assert.throws(() => lt.apply(g, 'a', { kind: 'kinh' }), /chờ lượt xướng sau/);
  g.deck.push(want[4]);
  lt.timeout(g);
  lt.apply(g, 'a', { kind: 'kinh' });
  assert.equal(g.winners.length, 0, 'số thứ 5 đã xướng nhưng chưa đánh dấu');
  g.deck.push(1000); lt.timeout(g); // a further call lifts the lock
  lt.apply(g, 'a', { kind: 'mark', n: want[4] });
  lt.apply(g, 'a', { kind: 'kinh' });
  assert.deepEqual(g.winners, ['a']);
  lt.timeout(g);
  assert.deepEqual(lt.end(g).winners, ['a']);
});

test('LT5: máy tự đánh dấu và tự báo kinh', () => {
  const g = lt.create(['a', 'b'], { mode: 'auto1' }, seeded(4));
  const want = row0(g, 'b');
  g.deck = g.deck.filter((n) => !want.includes(n)).concat(want);
  for (let k = 0; k < 5; k++) lt.timeout(g);
  assert.deepEqual(lt.end(g).winners.includes('b'), true);
  assert.deepEqual(lt.waitingOn(g), []);
});

test('LT6: nhiều người kinh đúng cùng lượt xướng thì cùng thắng', () => {
  const g = lt.create(['a', 'b'], {}, seeded(5));
  const nums = [...new Set([...row0(g, 'a'), ...row0(g, 'b')])];
  g.deck = g.deck.filter((n) => !nums.includes(n)).concat(nums);
  for (let k = 0; k < nums.length; k++) lt.timeout(g);
  for (const u of ['a', 'b']) { for (const n of row0(g, u)) lt.apply(g, u, { kind: 'mark', n }); lt.apply(g, u, { kind: 'kinh' }); }
  lt.timeout(g);
  assert.deepEqual(lt.end(g).winners.sort(), ['a', 'b']);
});

test('Bot dò số đúng và kinh khi đủ hàng', () => {
  for (const seed of [1, 2, 3]) {
    const rng = seeded(seed);
    let s = createGame({ seats: ['a', 'b', 'c'], kind: 'loto', opts: { mode: 'manual1' }, rng });
    for (let k = 0; k < 400 && s.phase === 'play'; k++) {
      s = timeout(s, rng);
      for (let again = 0; again < 20 && s.phase === 'play'; again++) {
        let moved = false;
        for (const u of publicFor(s).waiting) {
          const a = think('loto', privateFor(s, u).view, publicFor(s), u, 'hard', rng);
          if (a) { s = submit(s, u, a, rng); moved = true; }
        }
        if (!moved) break;
      }
    }
    assert.equal(s.phase, 'over');
    assert.ok(s.result.winners.length, 'có người kinh');
  }
});
