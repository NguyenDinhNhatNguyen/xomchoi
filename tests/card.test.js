// Má»™t LÃ¡, má»‘c 1: tests written from docs/card-rules.md (bá»™ bÃ i, L1-L13, K1-K19).
import test from 'node:test';
import assert from 'node:assert/strict';
import { classicDeck, points } from '../js/games/card/deck.js';
import { createGame, submit, timeout, privateFor, publicFor, MIN, MAX } from '../js/games/card/engine.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
let uid = 0;
// 'r5', 'gskip', 'brev', 'yd2', 'wild', 'wd4', 'blank'
const C = (s) => (['wild', 'wd4', 'blank'].includes(s) ? { id: 't' + uid++, color: null, v: s } : { id: 't' + uid++, color: s[0], v: s.slice(1) });
const P = ['a', 'b', 'c', 'd'];
// Fixed table: hands by seat, top card, cards left to draw (first is drawn first).
function T({ hands, top = 'r5', color, draw = [], rules = {}, turn, dir = 1 }) {
  const seats = Object.keys(hands);
  const s = createGame({ seats, rules, rng: seeded(1) });
  s.hands = Object.fromEntries(seats.map((u) => [u, hands[u].map(C)]));
  s.discard = [C(top)];
  s.color = color ?? s.discard[0].color;
  s.draw = draw.map(C);
  s.turn = turn ?? seats[0];
  s.dir = dir;
  return s;
}
const id = (s, u, v) => s.hands[u].find((c) => (c.color ?? '') + c.v === v || c.v === v).id;
const play = (s, u, v, extra = {}) => submit(s, u, { kind: 'play', ids: [id(s, u, v)], ...extra }, seeded(2));
const act = (s, u, a) => submit(s, u, a, seeded(3));
const total = (s) => Object.values(s.hands).reduce((n, h) => n + h.length, 0) + s.draw.length + s.discard.length;

test('Bá»™ bÃ i: 108 lÃ¡, má»—i mÃ u 25 lÃ¡, 4 Äá»•i mÃ u, 4 Äá»•i mÃ u +4', () => {
  const d = classicDeck();
  assert.equal(d.length, 108);
  for (const c of 'rygb') assert.equal(d.filter((x) => x.color === c).length, 25);
  assert.equal(d.filter((x) => x.color === 'r' && x.v === '0').length, 1);
  assert.equal(d.filter((x) => x.color === 'r' && x.v === '7').length, 2);
  assert.equal(d.filter((x) => x.v === 'wild').length, 4);
  assert.equal(d.filter((x) => x.v === 'wd4').length, 4);
  assert.equal(new Set(d.map((x) => x.id)).size, 108);
});

test('Bá»™ bÃ i: Ä‘iá»ƒm lÃ¡ sá»‘ báº±ng sá»‘ in, lÃ¡ chá»©c nÄƒng mÃ u 20, lÃ¡ Ä‘á»•i mÃ u 50', () => {
  assert.equal(points(C('r7')), 7);
  assert.equal(points(C('gskip')), 20);
  assert.equal(points(C('wd4')), 50);
});

test('K1: 2-10 ngÆ°á»i, má»—i ngÆ°á»i 7 lÃ¡', () => {
  assert.equal(MIN, 2);
  assert.equal(MAX, 10);
  assert.throws(() => createGame({ seats: ['a'] }));
  assert.throws(() => createGame({ seats: Array.from({ length: 11 }, (_, i) => 'p' + i) }));
  const s = createGame({ seats: P, rng: seeded(5) });
  for (const u of P) assert.equal(s.hands[u].length, 7);
});

test('K2: lÃ¡ má»Ÿ Ä‘áº§u luÃ´n lÃ  lÃ¡ sá»‘, tá»•ng sá»‘ lÃ¡ giá»¯ nguyÃªn', () => {
  for (let k = 1; k < 40; k++) {
    const s = createGame({ seats: P, rng: seeded(k) });
    assert.match(s.discard.at(-1).v, /^\d$/);
    assert.equal(total(s), 108);
  }
});

test('ÄÃ¡nh lÃ¡ cÃ¹ng mÃ u hoáº·c cÃ¹ng sá»‘, lÃ¡ khÃ´ng há»£p thÃ¬ bá»‹ tá»« chá»‘i', () => {
  let s = T({ hands: { a: ['r2', 'g5', 'b9'], b: ['y1', 'y2'] }, top: 'r5' });
  assert.throws(() => play(s, 'a', 'b9'));
  s = play(s, 'a', 'g5');
  assert.equal(s.color, 'g');
  assert.equal(s.turn, 'b');
  assert.throws(() => play(s, 'a', 'r2'), 'not your turn');
});

test('RÃºt 1 lÃ¡, L10: lÃ¡ rÃºt Ä‘Æ°á»£c Ä‘Ã¡nh luÃ´n hoáº·c bá» qua', () => {
  let s = T({ hands: { a: ['b9', 'b8'], b: ['y1', 'y2'] }, top: 'r5', draw: ['r3', 'y7'] });
  s = act(s, 'a', { kind: 'draw' });
  assert.equal(s.hands.a.length, 3);
  assert.equal(s.phase, 'drawn');
  assert.equal(s.turn, 'a');
  s = act(s, 'a', { kind: 'pass' });
  assert.equal(s.turn, 'b');
});

test('L10 táº¯t: rÃºt xong lÃ  máº¥t lÆ°á»£t dÃ¹ lÃ¡ rÃºt Ä‘Ã¡nh Ä‘Æ°á»£c', () => {
  let s = T({ hands: { a: ['b9', 'b8'], b: ['y1', 'y2'] }, top: 'r5', draw: ['r3'], rules: { L10: false } });
  s = act(s, 'a', { kind: 'draw' });
  assert.equal(s.turn, 'b');
});

test('L3: rÃºt Ä‘áº¿n khi cÃ³ lÃ¡ Ä‘Ã¡nh Ä‘Æ°á»£c', () => {
  let s = T({ hands: { a: ['b9', 'b8'], b: ['y1', 'y2'] }, top: 'r5', draw: ['g1', 'y2', 'r3', 'y7'], rules: { L3: true } });
  s = act(s, 'a', { kind: 'draw' });
  assert.equal(s.hands.a.length, 5);
  assert.equal(s.phase, 'drawn');
});

test('Cáº¥m lÆ°á»£t bá» qua ngÆ°á»i káº¿, Äáº£o chiá»u Ä‘á»•i chiá»u chÆ¡i', () => {
  let s = T({ hands: { a: ['rskip', 'g1'], b: ['y1', 'y2'], c: ['r1', 'r2'], d: ['rrev', 'b2'] }, top: 'r5' });
  s = play(s, 'a', 'rskip');
  assert.equal(s.turn, 'c');
  s = T({ hands: { a: ['rrev', 'g1'], b: ['y1', 'y2'], c: ['r1', 'r2'], d: ['b1', 'b2'] }, top: 'r5' });
  s = play(s, 'a', 'rrev');
  assert.equal(s.turn, 'd');
});

test('K6: hai ngÆ°á»i chÆ¡i, Äáº£o chiá»u tÃ­nh nhÆ° Cáº¥m lÆ°á»£t', () => {
  let s = T({ hands: { a: ['rrev', 'g1'], b: ['y1', 'y2'] }, top: 'r5' });
  s = play(s, 'a', 'rrev');
  assert.equal(s.turn, 'a');
});

test('L1 táº¯t, K14: bá»‹ +2 thÃ¬ ngÆ°á»i káº¿ rÃºt 2 vÃ  máº¥t lÆ°á»£t', () => {
  let s = T({ hands: { a: ['rd2', 'g1'], b: ['bd2', 'y2'], c: ['r1', 'r2'] }, top: 'r5', draw: ['g2', 'g3', 'g4'], rules: { L1: false } });
  s = play(s, 'a', 'rd2');
  assert.equal(s.turn, 'b');
  assert.throws(() => play(s, 'b', 'bd2'));
  s = act(s, 'b', { kind: 'draw' });
  assert.equal(s.hands.b.length, 4);
  assert.equal(s.turn, 'c');
});

test('L1, K7, K14: cá»™ng dá»“n +2 khÃ¡c mÃ u, ngÆ°á»i khÃ´ng Ä‘á»¡ Ä‘Æ°á»£c rÃºt tá»•ng vÃ  máº¥t lÆ°á»£t', () => {
  let s = T({ hands: { a: ['rd2', 'g1'], b: ['bd2', 'y2'], c: ['r1', 'r2'], d: ['g5', 'g6'] }, top: 'r5', draw: Array(6).fill('g2') });
  s = play(s, 'a', 'rd2');
  s = play(s, 'b', 'bd2');
  assert.equal(s.pending.n, 4);
  assert.equal(s.turn, 'c');
  s = act(s, 'c', { kind: 'draw' });
  assert.equal(s.hands.c.length, 6);
  assert.equal(s.turn, 'd');
  assert.equal(s.pending, null);
});

test('L2: cá»™ng dá»“n chÃ©o +2 vá»›i +4 chá»‰ khi báº­t', () => {
  const base = { hands: { a: ['wd4', 'g1'], b: ['bd2', 'y2'], c: ['r1', 'r2'] }, top: 'r5', draw: Array(8).fill('g2') };
  let s = act(play(T(base), 'a', 'wd4'), 'a', { kind: 'color', color: 'g' });
  assert.throws(() => play(s, 'b', 'bd2'));
  s = act(play(T({ ...base, rules: { L2: true } }), 'a', 'wd4'), 'a', { kind: 'color', color: 'g' });
  s = play(s, 'b', 'bd2');
  assert.equal(s.pending.n, 6);
});

test('K12: lÃ¡ Ä‘á»•i mÃ u cho chá»n mÃ u, háº¿t giá» thÃ¬ mÃ¡y chá»n mÃ u cáº§m nhiá»u nháº¥t', () => {
  let s = T({ hands: { a: ['wild', 'b1', 'b2', 'g3'], b: ['y1', 'y2'] }, top: 'r5' });
  s = play(s, 'a', 'wild');
  assert.equal(s.phase, 'color');
  assert.equal(s.turn, 'a');
  s = timeout(s, seeded(4));
  assert.equal(s.color, 'b');
  assert.equal(s.turn, 'b');
});

test('L6, K13: thÃ¡ch +4 Ä‘Ãºng thÃ¬ ngÆ°á»i Ä‘Ã¡nh rÃºt 4, ngÆ°á»i thÃ¡ch chÆ¡i lÆ°á»£t cá»§a mÃ¬nh', () => {
  let s = T({ hands: { a: ['wd4', 'r1', 'g1'], b: ['y1', 'y2'], c: ['r1'] }, top: 'r5', draw: Array(6).fill('g2') });
  s = act(play(s, 'a', 'wd4'), 'a', { kind: 'color', color: 'b' });
  s = act(s, 'b', { kind: 'challenge' });
  assert.equal(s.hands.a.length, 6);
  assert.equal(s.hands.b.length, 2);
  assert.equal(s.turn, 'b');
  assert.equal(s.pending, null);
});

test('L6, K13: thÃ¡ch sai thÃ¬ ngÆ°á»i thÃ¡ch rÃºt 6 vÃ  máº¥t lÆ°á»£t', () => {
  let s = T({ hands: { a: ['wd4', 'g1'], b: ['y1', 'y2'], c: ['r1'] }, top: 'r5', draw: Array(6).fill('g2') });
  s = act(play(s, 'a', 'wd4'), 'a', { kind: 'color', color: 'b' });
  s = act(s, 'b', { kind: 'challenge' });
  assert.equal(s.hands.b.length, 8);
  assert.equal(s.turn, 'c');
});

test('K7: Ä‘ang cá»™ng dá»“n thÃ¬ khÃ´ng Ä‘Æ°á»£c thÃ¡ch', () => {
  let s = T({ hands: { a: ['wd4', 'r1', 'g1'], b: ['wd4', 'y2'], c: ['r1'] }, top: 'r5', draw: Array(8).fill('g2') });
  s = act(play(s, 'a', 'wd4'), 'a', { kind: 'color', color: 'b' });
  s = act(play(s, 'b', 'wd4'), 'b', { kind: 'color', color: 'g' });
  assert.throws(() => act(s, 'c', { kind: 'challenge' }));
});

test('L6 táº¯t: khÃ´ng ai thÃ¡ch Ä‘Æ°á»£c', () => {
  let s = T({ hands: { a: ['wd4', 'r1', 'g1'], b: ['y1', 'y2'] }, top: 'r5', draw: Array(6).fill('g2'), rules: { L6: false } });
  s = act(play(s, 'a', 'wd4'), 'a', { kind: 'color', color: 'b' });
  assert.throws(() => act(s, 'b', { kind: 'challenge' }));
});

test('K5, L7: quÃªn hÃ´ "Má»™t lÃ¡!" bá»‹ báº¯t thÃ¬ rÃºt 2', () => {
  let s = T({ hands: { a: ['r1', 'r2'], b: ['y1', 'y2'], c: ['g1'] }, top: 'r5', draw: ['g2', 'g3'] });
  s = play(s, 'a', 'r1');
  assert.equal(s.unsafe, 'a');
  s = act(s, 'c', { kind: 'catch', target: 'a' });
  assert.equal(s.hands.a.length, 3);
  assert.equal(s.unsafe, null);
});

test('K5: Ä‘Ã£ hÃ´ thÃ¬ khÃ´ng bá»‹ báº¯t, báº¯t nháº§m khÃ´ng bá»‹ pháº¡t', () => {
  let s = T({ hands: { a: ['r1', 'r2'], b: ['y1', 'y2'], c: ['g1'] }, top: 'r5', draw: ['g2', 'g3'] });
  s = act(s, 'a', { kind: 'one' });
  s = play(s, 'a', 'r1');
  assert.equal(s.unsafe, null);
  assert.throws(() => act(s, 'c', { kind: 'catch', target: 'a' }));
  assert.equal(s.hands.c.length, 1);
});

test('K16 (đổi 24/12): tự hô trong 5 giây thì thoát; bắt được từ giây thứ 3 tới giây thứ 5; quá 5 giây tự rút 2', () => {
  let s = T({ hands: { a: ['r1', 'r2'], b: ['r3', 'y2'], c: ['g1'] }, top: 'r5', draw: ['g2', 'g3'] });
  s = act(play(s, 'a', 'r1', { t: 0 }), 'a', { kind: 'one', t: 4000 });
  assert.equal(s.unsafe, null);
  const base = () => T({ hands: { a: ['r1', 'r2'], b: ['r3', 'y2', 'y3'], c: ['g1'] }, top: 'r5', draw: ['g2', 'g3', 'g4'] });
  s = play(play(base(), 'a', 'r1', { t: 0 }), 'b', 'r3', { t: 1000 });
  assert.equal(s.unsafe, 'a'); // the window no longer closes when the next player moves
  assert.throws(() => act(s, 'c', { kind: 'catch', target: 'a', t: 2000 })); // too early
  const caught = act(s, 'c', { kind: 'catch', target: 'a', t: 3500 });
  assert.equal(caught.hands.a.length, 3);
  assert.throws(() => act(s, 'a', { kind: 'forgot', t: 4000 })); // not yet 5 seconds
  const late = act(s, 'a', { kind: 'forgot', t: 5000 });
  assert.equal(late.hands.a.length, 3);
  assert.equal(late.unsafe, null);
  assert.throws(() => act(s, 'c', { kind: 'catch', target: 'a', t: 5200 })); // after 5 seconds only the automatic penalty applies
  // the button shows only on your turn with 2 cards, or while you are unsafe
  const fresh = base();
  assert.equal(privateFor(fresh, 'a').can.one, true);
  assert.equal(!!privateFor(fresh, 'b').can.one, false);
});

test('L7 táº¯t: khÃ´ng cÃ³ báº¯t lá»—i', () => {
  let s = T({ hands: { a: ['r1', 'r2'], b: ['y1', 'y2'] }, top: 'r5', rules: { L7: false } });
  s = play(s, 'a', 'r1');
  assert.equal(s.unsafe, null);
});

test('K3: háº¿t chá»“ng rÃºt thÃ¬ xÃ o chá»“ng bá», chá»«a lÃ¡ trÃªn cÃ¹ng', () => {
  let s = T({ hands: { a: ['b9', 'b8'], b: ['y1', 'y2'] }, top: 'r5', draw: [] });
  s.discard = [C('g1'), C('g2'), C('r5')];
  s = act(s, 'a', { kind: 'draw' });
  assert.equal(s.hands.a.length, 3);
  assert.equal(s.discard.length, 1);
  assert.equal(s.discard[0].v, '5');
  assert.equal(s.draw.length, 1);
});

test('K3: khÃ´ng cÃ²n lÃ¡ nÃ o thÃ¬ ngÆ°á»i pháº£i rÃºt Ä‘Æ°á»£c tha', () => {
  let s = T({ hands: { a: ['b9', 'b8'], b: ['y1', 'y2'] }, top: 'r5', draw: [] });
  s = act(s, 'a', { kind: 'draw' });
  assert.equal(s.hands.a.length, 2);
  assert.equal(s.turn, 'b');
});

test('L4, K15: Ä‘Ã¡nh chen báº±ng lÃ¡ giá»‘ng há»‡t, lÆ°á»£t tÃ­nh tiáº¿p tá»« ngÆ°á»i chen', () => {
  let s = T({ hands: { a: ['b9', 'b8'], b: ['y1', 'y2'], c: ['r5', 'g1'], d: ['g2', 'g3'] }, top: 'r5', rules: { L4: true } });
  s = play(s, 'c', 'r5');
  assert.equal(s.turn, 'd');
  s = T({ hands: { a: ['b9', 'b8'], b: ['y1', 'y2'], c: ['r5', 'g1'] }, top: 'r5' });
  assert.throws(() => play(s, 'c', 'r5'));
});

test('L5: Ä‘Ã¡nh 7 Ä‘á»•i bÃ i vá»›i ngÆ°á»i chá»n, Ä‘Ã¡nh 0 thÃ¬ má»i ngÆ°á»i chuyá»n bÃ i', () => {
  let s = T({ hands: { a: ['r7', 'g1', 'g2'], b: ['y1'], c: ['b1', 'b2', 'b3', 'b4'] }, top: 'r5', rules: { L5: true } });
  s = play(s, 'a', 'r7');
  assert.equal(s.phase, 'swap');
  s = act(s, 'a', { kind: 'swap', target: 'c' });
  assert.equal(s.hands.a.length, 4);
  assert.equal(s.hands.c.length, 2);
  assert.equal(s.turn, 'b');
  s = T({ hands: { a: ['r0', 'g1'], b: ['y1', 'y2', 'y3'], c: ['b1', 'b2', 'b3', 'b4'] }, top: 'r5', rules: { L5: true } });
  s = play(s, 'a', 'r0');
  assert.deepEqual([s.hands.a.length, s.hands.b.length, s.hands.c.length], [4, 1, 3]);
});

test('K19: háº¿t giá» lÃºc Ä‘á»•i bÃ i sá»‘ 7 thÃ¬ mÃ¡y chá»n ngÆ°á»i káº¿', () => {
  let s = T({ hands: { a: ['r7', 'g1', 'g2'], b: ['y1'], c: ['b1'] }, top: 'r5', rules: { L5: true } });
  s = timeout(play(s, 'a', 'r7'), seeded(1));
  assert.equal(s.hands.a.length, 1);
  assert.equal(s.hands.b.length, 2);
});

test('L8: báº­t thÃ¬ khÃ´ng Ä‘Æ°á»£c vá» báº±ng lÃ¡ chá»©c nÄƒng', () => {
  const t = { hands: { a: ['rskip'], b: ['y1', 'y2'] }, top: 'r5' };
  assert.throws(() => play(T({ ...t, rules: { L8: true } }), 'a', 'rskip'));
  assert.equal(play(T(t), 'a', 'rskip').phase, 'over');
});

test('L9, K11: Ä‘Ã¡nh nhiá»u lÃ¡ cÃ¹ng sá»‘, nhiá»u +2 cá»™ng tá»•ng, hai Äáº£o chiá»u giá»¯ chiá»u', () => {
  const off = T({ hands: { a: ['r3', 'g3', 'b1'], b: ['y1'] }, top: 'r3' });
  assert.throws(() => submit(off, 'a', { kind: 'play', ids: [id(off, 'a', 'r3'), id(off, 'a', 'g3')] }));
  let s = T({ hands: { a: ['r3', 'g3', 'b1'], b: ['y1', 'y2'] }, top: 'r3', rules: { L9: true } });
  s = submit(s, 'a', { kind: 'play', ids: [id(s, 'a', 'r3'), id(s, 'a', 'g3')] });
  assert.equal(s.color, 'g');
  assert.equal(s.hands.a.length, 1);
  s = T({ hands: { a: ['rd2', 'gd2', 'b1'], b: ['y1', 'y2'] }, top: 'r5', rules: { L9: true } });
  s = submit(s, 'a', { kind: 'play', ids: [id(s, 'a', 'rd2'), id(s, 'a', 'gd2')] });
  assert.equal(s.pending.n, 4);
  s = T({ hands: { a: ['rrev', 'grev', 'b1'], b: ['y1', 'y2'], c: ['b2'] }, top: 'r5', rules: { L9: true } });
  s = submit(s, 'a', { kind: 'play', ids: [id(s, 'a', 'rrev'), id(s, 'a', 'grev')] });
  assert.equal(s.dir, 1);
  assert.equal(s.turn, 'b');
  s = T({ hands: { a: ['rskip', 'gskip', 'b1'], b: ['y1'], c: ['b2'], d: ['g4'] }, top: 'r5', rules: { L9: true } });
  s = submit(s, 'a', { kind: 'play', ids: [id(s, 'a', 'rskip'), id(s, 'a', 'gskip')] });
  assert.equal(s.turn, 'd');
});

test('K10: ngÆ°á»i háº¿t bÃ i Ä‘áº§u tiÃªn tháº¯ng, vÃ¡n dá»«ng', () => {
  let s = T({ hands: { a: ['r1'], b: ['y1', 'y2'] }, top: 'r5' });
  s = play(s, 'a', 'r1');
  assert.equal(s.phase, 'over');
  assert.equal(s.winner, 'a');
  assert.throws(() => act(s, 'b', { kind: 'draw' }));
});

test('L11, K8: tÃ­nh Ä‘iá»ƒm bÃ i cÃ²n láº¡i, vá» báº±ng +2 thÃ¬ ngÆ°á»i káº¿ váº«n rÃºt', () => {
  let s = T({ hands: { a: ['rd2'], b: ['y1', 'gskip'], c: ['wild'] }, top: 'r5', draw: ['g2', 'g3'], rules: { L11: true } });
  s = play(s, 'a', 'rd2');
  assert.equal(s.hands.b.length, 4);
  assert.equal(s.scores.a, 1 + 20 + 2 + 3 + 50);
});

test('L12, K17: cáº§m tá»« 25 lÃ¡ thÃ¬ bá»‹ loáº¡i, cÃ²n má»™t ngÆ°á»i thÃ¬ ngÆ°á»i Ä‘Ã³ tháº¯ng', () => {
  let s = T({ hands: { a: ['b9'], b: Array(24).fill('y1'), c: ['g1', 'g2'] }, top: 'r5', draw: ['g3', 'g4'], turn: 'b', rules: { L12: true } });
  s = act(s, 'b', { kind: 'draw' });
  assert.ok(!s.active.includes('b'));
  assert.equal(s.turn, 'c');
  assert.equal(total(s), 24 + 1 + 2 + 2 + 1);
  s = T({ hands: { a: ['b9'], b: Array(24).fill('y1') }, top: 'r5', draw: ['g3'], turn: 'b', rules: { L12: true } });
  s = act(s, 'b', { kind: 'draw' });
  assert.equal(s.winner, 'a');
});

test('L13, K18: lÃ¡ tráº¯ng, viáº¿t luáº­t, quÃ¡ ná»­a Ä‘á»“ng Ã½ thÃ¬ luáº­t Ä‘Æ°á»£c hiá»‡n', () => {
  let s = T({ hands: { a: ['blank', 'g1'], b: ['y1'], c: ['b1'], d: ['r1'] }, top: 'r5', rules: { L13: true } });
  s = act(play(s, 'a', 'blank'), 'a', { kind: 'color', color: 'y' });
  assert.equal(s.phase, 'rule');
  s = act(s, 'a', { kind: 'rule', text: 'Ai cÆ°á»i thÃ¬ rÃºt 1 lÃ¡' });
  s = act(s, 'b', { kind: 'ruleVote', yes: true });
  s = act(s, 'c', { kind: 'ruleVote', yes: true });
  assert.equal(s.phase, 'ruleVote');
  s = act(s, 'd', { kind: 'ruleVote', yes: false });
  assert.deepEqual(s.extraRules, ['Ai cÆ°á»i thÃ¬ rÃºt 1 lÃ¡']);
  assert.equal(s.turn, 'b');
  assert.equal(createGame({ seats: P, rules: { L13: true }, rng: seeded(2) }).draw.length + 1 + 28, 112);
});

test('K19: phiáº¿u luáº­t chÆ°a báº§u khi háº¿t giá» tÃ­nh lÃ  khÃ´ng Ä‘á»“ng Ã½', () => {
  let s = T({ hands: { a: ['blank', 'g1'], b: ['y1'], c: ['b1'] }, top: 'r5', rules: { L13: true } });
  s = act(act(play(s, 'a', 'blank'), 'a', { kind: 'color', color: 'y' }), 'a', { kind: 'rule', text: 'x' });
  s = timeout(act(s, 'b', { kind: 'ruleVote', yes: true }), seeded(1));
  assert.deepEqual(s.extraRules, []);
});

test('K4, K9: háº¿t giá» thÃ¬ mÃ¡y rÃºt 1 lÃ¡ vÃ  qua lÆ°á»£t', () => {
  let s = T({ hands: { a: ['b9'], b: ['y1'] }, top: 'r5', draw: ['r3'] });
  s = timeout(s, seeded(1));
  assert.equal(s.hands.a.length, 2);
  assert.equal(s.turn, 'b');
});

test('privateFor chá»‰ lá»™ bÃ i cá»§a mÃ¬nh, publicFor chá»‰ lá»™ sá»‘ lÃ¡', () => {
  const s = createGame({ seats: P, rng: seeded(3) });
  assert.equal(privateFor(s, 'a').hand.length, 7);
  const p = publicFor(s);
  assert.equal(p.counts.b, 7);
  assert.equal(JSON.stringify(p).includes(s.hands.b[0].id + '"'), false);
  assert.equal(p.draw, undefined);
});

test('Äá»™ bá»n: 300 vÃ¡n nÆ°á»›c Ä‘i ngáº«u nhiÃªn luÃ´n káº¿t thÃºc, tá»•ng sá»‘ lÃ¡ giá»¯ nguyÃªn', () => {
  const all = { L1: true, L2: true, L3: true, L4: true, L5: true, L6: true, L7: true, L8: true, L9: true, L10: true, L11: true, L12: true, L13: true };
  for (let g = 0; g < 300; g++) {
    const rng = seeded(g + 7);
    const n = 2 + (g % 9);
    const seats = Array.from({ length: n }, (_, i) => 'p' + i);
    const rules = g % 2 ? all : {};
    let s = createGame({ seats, rules, rng });
    const start = total(s);
    let k = 0;
    while (s.phase !== 'over' && k++ < 20000) {
      // Mostly the player the game waits on; sometimes anyone (jump-in, catch, "Má»™t lÃ¡!").
      const waited = s.phase === 'color' ? s.after.u : s.phase === 'ruleVote' ? s.active.find((v) => v !== s.rule.uid && !(v in s.rule.votes)) : s.turn;
      const u = rng() < 0.8 ? waited : seats[Math.floor(rng() * n)];
      const me = privateFor(s, u);
      const opts = [];
      for (const c of me.playable) opts.push({ kind: 'play', ids: [c] });
      for (const kind of ['draw', 'pass', 'challenge', 'one']) if (me.can[kind]) opts.push({ kind });
      if (me.can.color) opts.push({ kind: 'color', color: 'rygb'[Math.floor(rng() * 4)] });
      if (me.can.swap) opts.push({ kind: 'swap', target: s.active.find((v) => v !== u) });
      if (me.can.rule) opts.push({ kind: 'rule', text: 'luáº­t' });
      if (me.can.ruleVote) opts.push({ kind: 'ruleVote', yes: rng() < 0.5 });
      if (s.unsafe && s.unsafe !== u && s.active.includes(u)) opts.push({ kind: 'catch', target: s.unsafe });
      if (!opts.length) { if (u === waited || rng() < 0.05) s = timeout(s, rng); continue; }
      const plays = opts.filter((o) => o.kind === 'play');
      const pick = plays.length && rng() < 0.85 ? plays : opts; // like real players: play when you can
      s = submit(s, u, pick[Math.floor(rng() * pick.length)], rng);
      assert.equal(total(s), start);
    }
    assert.equal(s.phase, 'over', `game ${g} did not end`);
  }
});
