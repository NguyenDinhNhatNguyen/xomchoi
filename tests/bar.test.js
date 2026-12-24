// Quán Nói Dối: bẫy chuột BC1-BC3 (docs/fun-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { newTraps, spring, trapView, SLOTS } from '../js/games/fun/trap.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);

test('BC1-BC2: mỗi hộp 6 ngăn, số ngăn giảm dần, tối đa 6 lần là trúng', () => {
  const tries = [0, 0, 0, 0, 0, 0, 0];
  for (let seed = 1; seed <= 600; seed++) {
    const traps = newTraps(['a'], seeded(seed));
    assert.equal(trapView(traps).a, SLOTS);
    let k = 0, caught = false;
    while (!caught) { k++; caught = spring(traps, 'a'); assert.equal(trapView(traps).a, SLOTS - k); }
    assert.ok(k >= 1 && k <= 6, `trúng ở lần ${k}`);
    tries[k]++;
  }
  for (let k = 1; k <= 6; k++) assert.ok(tries[k] > 50, `lần ${k} phải xảy ra đủ thường: ${tries[k]}`);
});

test('BC3: chỉ lộ số ngăn còn lại, không lộ vị trí bẫy', () => {
  const v = trapView(newTraps(['a', 'b'], seeded(2)));
  assert.deepEqual(v, { a: 6, b: 6 });
});

import * as bd from '../js/games/fun/bluffdeck.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';

// Bots play every seat; every 5th move is left to the clock so the timeout path is checked too.
function botGame(kind, n, opts, seed, level = 'medium') {
  const rng = seeded(seed * 31 + n);
  let s = createGame({ seats: ['a', 'b', 'c', 'd', 'e', 'f'].slice(0, n), kind, opts, rng });
  for (let k = 0; k < 3000 && s.phase === 'play'; k++) {
    if (k % 5 === 4) { s = timeout(s, rng); continue; }
    const u = publicFor(s).waiting[0];
    const a = think(kind, privateFor(s, u).view, publicFor(s), u, level, rng);
    assert.ok(a, 'bot phải trả lời');
    s = submit(s, u, a, rng);
  }
  return s;
}

test('BN1: bộ 20 lá, mỗi người 5 lá, có lá bàn', () => {
  const g = bd.create(['a', 'b', 'c', 'd'], {}, seeded(1));
  const all = Object.values(g.hands).flat();
  assert.equal(all.length, 20);
  assert.equal(new Set(all).size, 20);
  assert.deepEqual(['K', 'K', 'K', 'K', 'K', 'K', 'Q', 'Q', 'Q', 'Q', 'Q', 'Q', 'A', 'A', 'A', 'A', 'A', 'A', 'J', 'J'], [...Array(20).keys()].map(bd.faceOf));
  for (const u of g.seats) assert.equal(g.hands[u].length, 5);
  assert.ok(['K', 'Q', 'A'].includes(g.table));
});

// A fixed table: a holds K K Joker Q A, b holds Q Q Q A A; table card K.
const fixed = () => {
  const g = bd.create(['a', 'b'], {}, seeded(5));
  g.hands = { a: [0, 1, 18, 6, 12], b: [7, 8, 9, 13, 14] };
  g.table = 'K'; g.turn = 0; g.last = null; g.must = false;
  g.traps = { a: { left: 6, at: 3 }, b: { left: 6, at: 3 } };
  return g;
};

test('BN2-BN3: úp lá bàn và Joker là nói thật, người bắt mở bẫy', () => {
  const g = fixed();
  assert.throws(() => bd.apply(g, 'a', { kind: 'call' }, seeded(1)), /đánh/);
  assert.throws(() => bd.apply(g, 'a', { kind: 'play', ids: [0, 1, 18, 6] }, seeded(1)), /1-3/);
  bd.apply(g, 'a', { kind: 'play', ids: [0, 18] }, seeded(1));
  assert.equal(g.seats[g.turn], 'b');
  bd.apply(g, 'b', { kind: 'call' }, seeded(1));
  assert.equal(g.reveal.liar, false);
  assert.equal(g.reveal.loser, 'b');
  assert.equal(g.traps.b.left, 5, 'b mở một ngăn');
});

test('BN3: có lá sai thì người úp nói dối và mở bẫy', () => {
  const g = fixed();
  bd.apply(g, 'a', { kind: 'play', ids: [0, 6] }, seeded(1));
  bd.apply(g, 'b', { kind: 'call' }, seeded(1));
  assert.equal(g.reveal.liar, true);
  assert.equal(g.reveal.loser, 'a');
  assert.equal(g.traps.a.left, 5);
});

test('BN5: đánh hết bài mà không ai khác còn bài thì người kế bắt buộc bắt', () => {
  const g = fixed();
  g.hands = { a: [0, 1], b: [] };
  bd.apply(g, 'a', { kind: 'play', ids: [0, 1] }, seeded(1));
  assert.equal(g.seats[g.turn], 'b');
  assert.equal(g.must, true);
  assert.throws(() => bd.apply(g, 'b', { kind: 'play', ids: [7] }, seeded(1)), /bắt/i);
});

test('BN4/BN6: trúng bẫy thì bị loại, chơi tới khi còn một người, bot và hết giờ không làm sai luật', () => {
  for (const n of [2, 3, 4]) for (const level of ['easy', 'hard']) for (let seed = 1; seed <= 8; seed++) {
    const s = botGame('bluffdeck', n, {}, seed, level);
    assert.equal(s.phase, 'over', `${n} người, ${level}, seed ${seed}`);
    assert.equal(s.result.winners.length, 1);
    assert.equal(s.g.out.length, n - 1);
  }
});

import * as ld from '../js/games/fun/liardice.js';

test('XN6: kiểu bẫy chuột thì thua không mất xúc xắc mà mở bẫy, trúng thì bị loại', () => {
  const g = ld.create(['a', 'b', 'c'], { mode: 'trap' }, seeded(4));
  g.dice = { a: [2, 2, 3, 4, 5], b: [1, 1, 6, 6, 6], c: [3, 3, 3, 4, 4] };
  g.traps = { a: { left: 6, at: 2 }, b: { left: 6, at: 0 }, c: { left: 6, at: 4 } };
  g.turn = 0;
  ld.apply(g, 'a', { kind: 'bid', count: 5, face: 6 }, seeded(1)); // only 3 sixes on the table
  ld.apply(g, 'b', { kind: 'call' }, seeded(1));
  assert.equal(g.reveal.loser, 'a');
  assert.equal(g.dice.a.length, 5, 'không mất xúc xắc');
  assert.equal(g.traps.a.left, 5);
  assert.equal(g.reveal.caught, false);
  const h = ld.create(['a', 'b', 'c'], { mode: 'trap' }, seeded(4));
  h.dice = { a: [2, 2, 3, 4, 5], b: [1, 1, 6, 6, 6], c: [3, 3, 3, 4, 4] };
  h.traps = { a: { left: 6, at: 2 }, b: { left: 6, at: 0 }, c: { left: 6, at: 4 } };
  h.turn = 0;
  ld.apply(h, 'a', { kind: 'bid', count: 2, face: 6 }, seeded(1)); // true: 3 sixes
  ld.apply(h, 'b', { kind: 'call' }, seeded(1));
  assert.equal(h.reveal.loser, 'b');
  assert.equal(h.reveal.caught, true);
  assert.equal(h.dice.b.length, 0, 'bị loại');
  assert.ok(!ld.waitingOn(h).includes('b'));
});

test('XN6: kiểu cũ vẫn là mặc định ở sảnh', () => assert.equal(ld.MODES[0][0], 'dice'));

test('Xúc xắc nói dối có bẫy: bot đấu bot kết thúc ván', () => {
  for (const n of [2, 4, 6]) for (let seed = 1; seed <= 6; seed++) {
    const s = botGame('liardice', n, { mode: 'trap' }, seed);
    assert.equal(s.phase, 'over', `${n} người seed ${seed}`);
  }
});

import * as bp from '../js/games/fun/bluffpoker.js';

// card helper: rank as poker number 2..14 and suit 0..3 -> card id
const C = (p, s = 0) => (p === 2 ? 12 : p - 3) * 4 + s;

test('PN2: tìm tay trong bài gộp của cả bàn', () => {
  const pool = [C(7, 0), C(7, 1), C(9, 2), C(9, 3), C(9, 0), C(5, 1), C(4, 1), C(3, 1), C(2, 1), C(14, 1), C(11, 2)];
  assert.ok(bp.exists({ type: 0, r: 11 }, pool), 'mậu thầu J');
  assert.ok(bp.exists({ type: 1, r: 7 }, pool), 'đôi 7');
  assert.ok(!bp.exists({ type: 1, r: 8 }, pool), 'không có đôi 8');
  assert.ok(bp.exists({ type: 2, r: 9, r2: 7 }, pool), 'hai đôi 9 và 7');
  assert.ok(bp.exists({ type: 3, r: 9 }, pool), 'ba 9');
  assert.ok(bp.exists({ type: 4, r: 5 }, pool), 'sảnh A-2-3-4-5');
  assert.ok(!bp.exists({ type: 4, r: 6 }, pool), 'không có sảnh tới 6');
  assert.ok(bp.exists({ type: 5, r: 14 }, pool), 'thùng chất 1 có A');
  assert.ok(bp.exists({ type: 5, r: 7 }, pool), 'thùng chất 1 lá cao 7: có 7 5 4 3 2');
  assert.ok(!bp.exists({ type: 5, r: 11 }, pool), 'không chất nào có J và 4 lá thấp hơn');
  assert.ok(bp.exists({ type: 6, r: 9, r2: 7 }, pool), 'cù lũ 9 và 7');
  assert.ok(!bp.exists({ type: 7, r: 9 }, pool), 'không có tứ quý 9');
  assert.ok(bp.exists({ type: 8, r: 5 }, pool), 'thùng phá sảnh A-2-3-4-5 cùng chất 1');
});

test('PN3: tay sau phải cao hơn', () => {
  assert.ok(bp.beats({ type: 1, r: 3 }, { type: 0, r: 14 }));
  assert.ok(bp.beats({ type: 1, r: 9 }, { type: 1, r: 8 }));
  assert.ok(!bp.beats({ type: 1, r: 8 }, { type: 1, r: 8 }));
  assert.ok(bp.beats({ type: 2, r: 9, r2: 5 }, { type: 2, r: 9, r2: 4 }));
  assert.ok(!bp.valid({ type: 2, r: 5, r2: 9 }), 'hai đôi phải X lớn hơn Y');
  assert.ok(!bp.valid({ type: 6, r: 9, r2: 9 }), 'cù lũ X khác Y');
  assert.ok(!bp.valid({ type: 4, r: 4 }), 'sảnh thấp nhất tới 5');
});

test('PN4: bắt đúng thì người hô mở bẫy, bắt sai thì người bắt mở', () => {
  const g = bp.create(['a', 'b'], {}, seeded(2));
  g.hands = { a: [C(7, 0), C(7, 1), C(2, 2), C(3, 3), C(4, 0)], b: [C(9, 0), C(10, 1), C(11, 2), C(12, 3), C(13, 0)] };
  g.traps = { a: { left: 6, at: 3 }, b: { left: 6, at: 3 } };
  g.turn = 0; g.bid = null;
  assert.throws(() => bp.apply(g, 'a', { kind: 'call' }, seeded(1)), /hô/);
  bp.apply(g, 'a', { kind: 'bid', type: 4, r: 13 }, seeded(1)); // 9 10 J Q K: true
  assert.throws(() => bp.apply(g, 'b', { kind: 'bid', type: 4, r: 12 }, seeded(1)), /cao hơn/);
  bp.apply(g, 'b', { kind: 'call' }, seeded(1));
  assert.equal(g.reveal.exists, true);
  assert.equal(g.reveal.loser, 'b');
  assert.equal(g.traps.b.left, 5);
});

test('PN5-PN6: bot đấu bot và hết giờ kết thúc ván', () => {
  for (const n of [2, 4, 6]) for (const level of ['easy', 'hard']) for (let seed = 1; seed <= 4; seed++) {
    const s = botGame('bluffpoker', n, {}, seed, level);
    assert.equal(s.phase, 'over', `${n} người ${level} seed ${seed}`);
  }
});

import * as va from '../js/games/fun/roles.js';

// Two players with fixed hands: a holds chief+thief, b holds witch+healer.
const duo = (mode) => {
  const g = va.create(['a', 'b', 'c'], { mode }, seeded(3));
  g.cards = { a: [{ role: 'chief' }, { role: 'thief' }], b: [{ role: 'witch' }, { role: 'healer' }], c: [{ role: 'merchant' }, { role: 'merchant' }] };
  g.deck = ['chief', 'chief', 'thief', 'witch', 'witch', 'healer', 'healer', 'merchant', 'thief'];
  g.coins = { a: 2, b: 2, c: 2 };
  g.turn = 0;
  if (mode === 'trap') g.traps = { a: { left: 6, at: 3 }, b: { left: 6, at: 3 }, c: { left: 6, at: 3 } };
  return g;
};
const R = seeded(9);
const passAll = (g) => { for (const u of va.waitingOn(g)) va.apply(g, u, { kind: 'pass' }, R); };

test('VA1: 15 lá, mỗi người 2 lá và 2 xu', () => {
  const g = va.create(['a', 'b', 'c', 'd'], {}, seeded(1));
  assert.equal(Object.values(g.cards).flat().length + g.deck.length, 15);
  for (const u of g.seats) { assert.equal(g.cards[u].length, 2); assert.equal(g.coins[u], 2); }
});

test('VA2-VA3: thu thuế không ai bắt thì được 3 xu, bắt đúng người có vai thì người bắt mất lá', () => {
  const g = duo();
  va.apply(g, 'a', { kind: 'tax' }, R);
  passAll(g);
  assert.equal(g.coins.a, 5);
  const h = duo();
  va.apply(h, 'a', { kind: 'tax' }, R);
  va.apply(h, 'b', { kind: 'challenge' }, R);
  assert.equal(h.coins.a, 5, 'bắt hụt thì việc vẫn làm');
  assert.deepEqual(va.waitingOn(h), ['b'], 'b chọn lá mất');
  va.apply(h, 'b', { kind: 'lose', i: 1 }, R);
  assert.ok(h.cards.b[1].up && !h.cards.b[0].up);
  assert.equal(h.cards.a.filter((c) => c.role === 'chief').length + h.deck.filter((r) => r === 'chief').length, 3, 'lá Trưởng làng được trả vào chồng và rút lại');
});

test('VA3: nói dối bị bắt thì mất lá và việc bị hủy, Phù thủy được trả xu', () => {
  const g = duo();
  g.coins.a = 3;
  va.apply(g, 'a', { kind: 'hex', target: 'b' }, R);
  assert.equal(g.coins.a, 0);
  va.apply(g, 'c', { kind: 'challenge' }, R);
  assert.equal(g.coins.a, 3, 'trả lại 3 xu');
  assert.deepEqual(va.waitingOn(g), ['a']);
  va.apply(g, 'a', { kind: 'lose', i: 0 }, R);
  assert.ok(g.cards.b.every((c) => !c.up), 'b không mất lá');
  assert.equal(g.seats[g.turn], 'b');
});

test('VA2: người bị trộm chặn được, chặn bị bắt sai thì vụ trộm vẫn làm', () => {
  const g = duo();
  va.apply(g, 'a', { kind: 'steal', target: 'c' }, R);
  va.apply(g, 'c', { kind: 'block', role: 'merchant' }, R);
  passAll(g);
  assert.equal(g.coins.a, 2, 'bị chặn');
  const h = duo();
  va.apply(h, 'a', { kind: 'steal', target: 'b' }, R);
  assert.throws(() => va.apply(h, 'c', { kind: 'block', role: 'thief' }, R), /chặn/);
  va.apply(h, 'b', { kind: 'block', role: 'thief' }, R); // b has no thief
  va.apply(h, 'a', { kind: 'challenge' }, R);
  va.apply(h, 'b', { kind: 'lose', i: 0 }, R);
  assert.equal(h.coins.a, 4);
  assert.equal(h.coins.b, 0);
});

test('VA2: có 10 xu thì bắt buộc trục xuất', () => {
  const g = duo();
  g.coins.a = 10;
  assert.throws(() => va.apply(g, 'a', { kind: 'income' }, R), /trục xuất/);
  va.apply(g, 'a', { kind: 'banish', target: 'b' }, R);
  assert.equal(g.coins.a, 3);
  va.apply(g, 'b', { kind: 'lose', i: 0 }, R);
  assert.equal(g.cards.b.filter((c) => c.up).length, 1);
});

test('VA5: kiểu bẫy chuột thì thua lần bắt mở bẫy thay cho mất lá', () => {
  const g = duo('trap');
  va.apply(g, 'a', { kind: 'tax' }, R);
  va.apply(g, 'b', { kind: 'challenge' }, R);
  assert.equal(g.traps.b.left, 5);
  assert.ok(g.cards.b.every((c) => !c.up), 'không mất lá');
});

test('VA6: bot đấu bot và hết giờ kết thúc ván ở cả hai kiểu', () => {
  for (const mode of ['cards', 'trap']) for (const n of [2, 4, 6]) for (let seed = 1; seed <= 5; seed++) {
    const s = botGame('roles', n, { mode }, seed);
    assert.equal(s.phase, 'over', `${mode} ${n} người seed ${seed}`);
  }
});

import * as gp from '../js/games/fun/gunpoker.js';

const gpFixed = () => {
  const g = gp.create(['a', 'b', 'c'], {}, seeded(7));
  // a: pair of K, b: high card, c: three 5s
  g.hands = { a: [C(13, 0), C(13, 1), C(4, 2), C(7, 3), C(9, 0)], b: [C(2, 0), C(6, 1), C(8, 2), C(10, 3), C(12, 1)], c: [C(5, 0), C(5, 1), C(5, 2), C(3, 3), C(11, 0)] };
  g.traps = { a: { left: 6, at: 5 }, b: { left: 6, at: 5 }, c: { left: 6, at: 5 } };
  return g;
};

test('PD1-PD2: mức đạn bắt đầu là 1, tố tối đa 6, bỏ bài mở hộp 1 lần ngay', () => {
  const g = gpFixed();
  assert.equal(g.stake, 1);
  assert.equal(g.phase, 'bet1');
  const u = gp.waitingOn(g)[0];
  assert.throws(() => gp.apply(g, u, { kind: 'raise', to: 7 }, R), /1-6|cao/);
  gp.apply(g, u, { kind: 'raise', to: 3 }, R);
  assert.equal(g.stake, 3);
  const f = gp.waitingOn(g)[0];
  gp.apply(g, f, { kind: 'fold' }, R);
  assert.equal(g.traps[f].left, 5, 'bỏ bài mở hộp 1 lần');
  assert.ok(g.folded.includes(f));
});

test('PD2-PD4: cược xong thì đổi bài, đổi xong thì cược vòng 2', () => {
  const g = gpFixed();
  while (g.phase === 'bet1') gp.apply(g, gp.waitingOn(g)[0], { kind: 'call' }, R);
  assert.equal(g.phase, 'draw');
  const u = gp.waitingOn(g)[0];
  const before = [...g.hands[u]];
  gp.apply(g, u, { kind: 'draw', drop: [0, 1] }, R);
  assert.equal(g.hands[u].length, 5);
  assert.deepEqual(g.hands[u].slice(2).sort(), before.slice(2).sort(), 'giữ các lá không bỏ');
  while (g.phase === 'draw') gp.apply(g, gp.waitingOn(g)[0], { kind: 'draw', drop: [] }, R);
  assert.equal(g.phase, 'bet2');
});

test('PD5: ngửa bài, người cao nhất an toàn, người khác mở hộp bằng mức đạn', () => {
  const g = gpFixed();
  while (g.phase === 'bet1') {
    const u = gp.waitingOn(g)[0];
    gp.apply(g, u, g.stake < 2 ? { kind: 'raise', to: 2 } : { kind: 'call' }, R);
  }
  while (g.phase === 'draw') gp.apply(g, gp.waitingOn(g)[0], { kind: 'draw', drop: [] }, R);
  while (g.phase === 'bet2') gp.apply(g, gp.waitingOn(g)[0], { kind: 'call' }, R);
  assert.deepEqual(g.reveal.winners, ['c'], 'ba 5 thắng đôi K');
  assert.equal(g.traps.a.left, 4, 'a mở 2 lần');
  assert.equal(g.traps.b.left, 4);
  assert.equal(g.traps.c.left, 6);
});

test('PD6: bot đấu bot và hết giờ kết thúc ván', () => {
  for (const n of [2, 4, 6]) for (const level of ['easy', 'hard']) for (let seed = 1; seed <= 4; seed++) {
    const s = botGame('gunpoker', n, {}, seed, level);
    assert.equal(s.phase, 'over', `${n} người ${level} seed ${seed}`);
  }
});

test('PD7: kiểu 2 lá trên tay, 5 lá trên bàn: cược, đổi bài, lật 3 lá, 1 lá, 1 lá rồi ngửa bài', () => {
  assert.equal(gp.MODES[0][0], 'holdem');
  const g = gp.create(['a', 'b', 'c'], { mode: 'holdem' }, seeded(7));
  const calls = (p) => { while (g.phase === p && !g.reveal) gp.apply(g, gp.waitingOn(g)[0], { kind: 'call' }, R); };
  for (const u of ['a', 'b', 'c']) assert.equal(g.hands[u].length, 2);
  assert.deepEqual(gp.view(g, 'a').board, []);
  calls('bet1');
  assert.equal(g.phase, 'draw');
  assert.throws(() => gp.apply(g, gp.waitingOn(g)[0], { kind: 'draw', drop: [2] }, R), /0-2/);
  while (g.phase === 'draw') gp.apply(g, gp.waitingOn(g)[0], { kind: 'draw', drop: [0] }, R);
  assert.equal(g.phase, 'bet2'); assert.equal(g.board.length, 3);
  calls('bet2'); assert.equal(g.phase, 'bet3'); assert.equal(g.board.length, 4);
  calls('bet3'); assert.equal(g.phase, 'bet4'); assert.equal(g.board.length, 5);
  assert.equal(new Set([...g.board, ...Object.values(g.hands).flat(), ...g.deck, ...g.discard]).size, 52, 'không trùng, không mất lá');
  g.board = [C(5, 2), C(9, 0), C(2, 1), C(13, 3), C(7, 2)];
  g.hands = { a: [C(5, 0), C(5, 1)], b: [C(13, 0), C(3, 1)], c: [C(4, 0), C(12, 1)] };
  g.traps = { a: { left: 6, at: 5 }, b: { left: 6, at: 5 }, c: { left: 6, at: 5 } };
  calls('bet4');
  assert.deepEqual(g.reveal.winners, ['a'], 'ba 5 nhờ lá trên bàn');
  assert.equal(g.reveal.board.length, 5);
  assert.equal(g.traps.b.left, 5);
});

test('PD7: bot đấu bot kiểu 2 lá với 5 lá bàn ván nào cũng xong, không lộ bài úp', () => {
  for (const n of [2, 4, 6]) for (const level of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= 4; seed++) {
    assert.equal(botGame('gunpoker', n, { mode: 'holdem' }, seed, level).phase, 'over', `${n} ${level} ${seed}`);
  }
  const g = gp.create(['a', 'b'], { mode: 'holdem' }, seeded(3));
  assert.equal(gp.view(g, null).hand, null);
  assert.ok(!('hands' in gp.view(g, 'a')) && !('deck' in gp.view(g, 'a')));
});
