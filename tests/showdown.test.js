import test from 'node:test';
import assert from 'node:assert/strict';
import { timeline, lasts, shots } from '../js/games/bar/timeline.js';
import { createGame, submit, publicFor, privateFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';

const kinds = (s) => s.map((x) => x.k).join(' ');
const base = { traps: { a: 6, b: 6, c: 6 }, out: [], counts: { a: 5, b: 5, c: 5 }, reveal: null };

test('QD1: bắt thì chiếu đủ bước theo thứ tự, bóp cò luôn trước kết quả', () => {
  const r = { caller: 'b', by: 'a', cards: [1, 2], table: 'K', liar: false, loser: 'b', caught: false, left: 5 };
  const s = timeline('bluffdeck', base, { ...base, traps: { ...base.traps, b: 5 }, reveal: r });
  assert.equal(kinds(s), 'catch card card verdict pull bang round');
  assert.ok(s.find((x) => x.k === 'pull').ms >= 1500 && s[0].ms >= 1000, 'có khoảng chờ cho mọi người kịp nhìn');
  assert.ok(lasts(s) <= 14000, 'không kéo quá dài');
});

test('QD1: chưa có gì xảy ra, mới vào phòng, hay ván mới nạp lại súng thì không chiếu', () => {
  assert.deepEqual(timeline('bluffdeck', base, { ...base }), []);
  assert.deepEqual(timeline('bluffdeck', undefined, base), []);
  assert.deepEqual(timeline('bluffdeck', { ...base, traps: { a: 2, b: 1, c: 6 }, reveal: { x: 1 } }, base), []);
});

test('QD1: phát cuối cùng của ván không báo vòng mới, bỏ bài ở Poker đạn cũng chiếu bóp cò', () => {
  const two = { ...base, out: ['c'] };
  const r = { caller: 'b', by: 'a', cards: [1], table: 'K', liar: true, loser: 'a', caught: true, left: 3 };
  const s = timeline('bluffdeck', { ...two, traps: { a: 4, b: 6, c: 2 } }, { ...two, out: ['c', 'a'], traps: { a: 3, b: 6, c: 2 }, reveal: r });
  assert.equal(kinds(s), 'catch card verdict pull bang'); assert.equal(s.at(-1).caught, true);
  assert.equal(kinds(timeline('gunpoker', base, { ...base, traps: { ...base.traps, a: 5 } })), 'pull bang');
});

test('Bot đấu hết ván cả năm trò: mỗi phát súng đều được chiếu đúng một lần', () => {
  for (const [kind, mode] of [['bluffdeck'], ['bluffpoker'], ['gunpoker', 'holdem'], ['roles', 'trap'], ['liardice', 'trap']]) {
    let s = createGame({ seats: ['a', 'b', 'c'], kind, opts: { mode, rules: {} } }), fired = 0, shown = 0, n = 0;
    while (s.phase === 'play' && n++ < 4000) {
      const p = publicFor(s), u = p.waiting[0], old = p.view;
      s = submit(s, u, think(kind, privateFor(s, u).view, p, u, 'medium'));
      const now = publicFor(s).view, steps = timeline(kind, old, now);
      fired += Object.keys(now.traps).filter((x) => now.traps[x] < old.traps[x]).length;
      shown += steps.filter((x) => x.k === 'bang').length;
      assert.equal(steps.filter((x) => x.caught && x.k === 'bang').length, shots(old, now).filter((x) => x.caught).length);
    }
    assert.equal(s.phase, 'over', kind); assert.ok(fired > 0 && fired === shown, `${kind}: ${fired} phát, chiếu ${shown}`);
  }
});
