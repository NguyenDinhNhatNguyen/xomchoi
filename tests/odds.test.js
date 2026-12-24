import test from 'node:test';
import assert from 'node:assert/strict';
import { strength, typeOf, winChance } from '../js/games/deck/odds.js';
import { best, cmp } from '../js/games/deck/poker.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const C = (r, s) => (r === 2 ? 12 : r - 3) * 4 + s; // r 2..14
const draw = (n, rng) => { const d = Array.from({ length: 52 }, (_, i) => i); return Array.from({ length: n }, () => d.splice(Math.floor(rng() * d.length), 1)[0]); };

test('Chấm điểm nhanh xếp hạng giống hệt cách chấm của trò Poker', () => {
  const rng = seeded(5);
  for (const n of [5, 7]) for (let i = 0; i < 6000; i++) {
    // half the hands come from a short deck so straights, flushes and full houses are common
    const pick = i % 2 ? () => draw(n, rng) : () => { const d = Array.from({ length: 52 }, (_, k) => k).filter((c) => c % 4 < 2); return Array.from({ length: n }, () => d.splice(Math.floor(rng() * d.length), 1)[0]); };
    const a = pick(), b = pick(), A = best(a), B = best(b);
    assert.equal(typeOf(strength(a)), A[0], a.join());
    assert.equal(Math.sign(strength(a) - strength(b)), Math.sign(cmp(A, B)), `${a} / ${b}`);
  }
  assert.equal(typeOf(strength([C(14, 0), C(2, 0), C(3, 0), C(4, 0), C(5, 0), C(9, 1), C(9, 2)])), 8, 'A-2-3-4-5 cùng chất');
});

test('Phần trăm thắng khớp các con số quen thuộc', () => {
  const rng = seeded(11), near = (x, want, d) => assert.ok(Math.abs(x - want) < d, `${x} khác ${want}`);
  near(winChance({ hand: [C(14, 0), C(14, 1)], foes: 1, tries: 8000, rng }), 0.852, 0.02); // pair of aces against one random hand
  near(winChance({ hand: [C(7, 0), C(2, 1)], foes: 1, tries: 8000, rng }), 0.346, 0.02); // 7-2 offsuit
  assert.equal(winChance({ hand: [C(14, 0), C(13, 0)], board: [C(12, 0), C(11, 0), C(10, 0), C(2, 1), C(3, 2)], foes: 5, tries: 200, rng }), 1, 'thùng phá sảnh cao nhất');
  near(winChance({ hand: [C(2, 1), C(3, 2)], board: [C(14, 0), C(13, 0), C(12, 0), C(11, 0), C(10, 0)], foes: 1, tries: 200, rng }), 0.5, 1e-9); // the board plays for both
  assert.equal(winChance({ hand: [C(2, 1), C(3, 2)], foes: 0 }), 1);
  const t0 = performance.now(); winChance({ hand: [C(9, 0), C(8, 0)], foes: 7 }); assert.ok(performance.now() - t0 < 400, 'đủ nhanh cho điện thoại');
});
