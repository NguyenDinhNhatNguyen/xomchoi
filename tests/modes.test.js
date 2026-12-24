// Extra modes A7-A25 (docs/che-do.md). Each test follows the rule text written in the rules docs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as shogi from '../js/games/board/shogi.js';

test('N8: shogi 5x5 setup, one-row promotion zone, default stays 9x9', () => {
  assert.equal(shogi.create().cells.length, 81);
  const g = shogi.create({ mode: 'mini' });
  assert.equal(g.cells.length, 25);
  const at = (i) => g.cells[i] && `${g.cells[i].s}${g.cells[i].p}`;
  assert.deepEqual([20, 21, 22, 23, 24].map(at), ['0K', '0G', '0S', '0B', '0R']);
  assert.equal(at(15), '0P');
  assert.deepEqual([0, 1, 2, 3, 4].map(at), ['1R', '1B', '1S', '1G', '1K']);
  assert.equal(at(9), '1P');
  assert.equal(g.turn, 0);

  // a silver stepping into the second row: no promotion; into the last row: promotion offered
  const a = shogi.parse('k4/5/1S3/5/4K b - 1');
  assert.ok(shogi.moves(a, 0).some((m) => m.key === '4c4b'));
  assert.ok(!shogi.moves(a, 0).some((m) => m.key === '4c4b+'));
  const b = shogi.parse('k4/1S3/5/5/4K b - 1');
  assert.ok(shogi.moves(b, 0).some((m) => m.key === '4b4a+'));

  // a pawn reaching the last row must promote; no pawn drop on the last row or on a file with a pawn
  const c = shogi.parse('k4/3P1/5/5/4K b P 1');
  const ks = shogi.moves(c, 0).map((m) => m.key);
  assert.ok(ks.includes('2b2a+') && !ks.includes('2b2a'));
  assert.ok(!ks.some((k) => /^P\*\da$/.test(k)));
  assert.ok(!ks.some((k) => /^P\*2/.test(k)));
  assert.ok(ks.includes('P*3c'));
});

import * as dr from '../js/games/board/draughts.js';
const put = (n, list, extra = {}) => { // list of [r, c, side, piece]
  const cells = Array(n * n).fill(null);
  for (const [r, c, s, p = 'M'] of list) cells[r * n + c] = { s, p };
  return { cells, turn: 0, quiet: 0, last: null, ...extra };
};

test('D7: Anh-Mỹ, vua đi 1 ô, quân thường không ăn lùi; mặc định vẫn vua đi xa', () => {
  const eng = dr.create({ mode: 'english' });
  assert.equal(eng.cells.length, 64);
  const king = (style) => ({ ...put(8, [[4, 3, 0, 'K'], [0, 1, 1]]), ...(style ? { style } : {}) });
  const kmoves = (g) => dr.moves(g, 0).map((m) => m.to).sort((a, b) => a - b);
  const longest = (g) => Math.max(...dr.moves(g, 0).map((m) => Math.abs(Math.floor(m.to / 8) - 4)));
  assert.equal(longest({ ...king(), style: eng.style }), 1);
  assert.ok(longest(king()) > 1); // default flying king
  // white man at 4,3 with a black man behind it at 5,4 and room at 6,5
  const back = (style) => ({ ...put(8, [[4, 3, 0], [5, 4, 1], [0, 7, 1]]), ...(style ? { style } : {}) });
  assert.ok(dr.moves(back(), 0).some((m) => m.cap)); // default: may capture backwards
  assert.ok(!dr.moves({ ...back(), style: eng.style }, 0).some((m) => m.cap));
  void kmoves;
});

test('D8: Quốc tế 10x10, 20 quân mỗi bên, bắt buộc ăn nhiều nhất', () => {
  const g = dr.create({ mode: 'intl' });
  assert.equal(g.cells.length, 100);
  assert.equal(g.cells.filter((c) => c?.s === 0).length, 20);
  assert.equal(g.cells.filter((c) => c?.s === 1).length, 20);
  // man A at 9,0 can take one (8,1); man B at 9,4 can take two (8,5 then 6,5... via 7,6 landing 5,4)
  const p = { ...put(10, [[9, 0, 0], [8, 1, 1], [9, 4, 0], [8, 5, 1], [6, 5, 1], [0, 9, 1]]), maxTake: g.maxTake };
  const caps = dr.moves(p, 0);
  assert.ok(caps.length > 0 && caps.every((m) => m.taken.length === 2));
  const free = put(10, [[9, 0, 0], [8, 1, 1], [9, 4, 0], [8, 5, 1], [6, 5, 1], [0, 9, 1]]);
  assert.ok(dr.moves(free, 0).some((m) => m.taken.length === 1)); // without the rule any capture is allowed
});

import * as oq from '../js/games/fun/oanquan.js';
import * as dm from '../js/games/fun/domino.js';
import * as hm from '../js/games/fun/halma.js';
const rngOf = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);

test('OQ7: quan non (dưới 5 sỏi, còn quan) chưa ăn được; tắt luật thì ăn được', () => {
  // side 0 sows cell 2 (1 stone) leftwards: lands on 1, cell 0 is... set up: 1 empty, quan 0 has 3 stones + big
  const base = (rules) => ({ ...oq.create(['a', 'b'], { rules }), stones: [3, 0, 1, 0, 0, 0, 0, 5, 5, 5, 5, 5] });
  // cell 2 has 1 stone, sow left: goes to cell 1; next cell 0 is the quan (not empty) -> stop by OQ3.
  // Instead sow so that gap then quan: cell 3 has 1 stone, sow left -> lands on 2 (now 2 stones)... use explicit layout
  const g = { ...oq.create(['a', 'b'], {}), stones: [3, 0, 0, 1, 0, 0, 0, 5, 5, 5, 5, 5] };
  // sow cell 3 leftwards: 1 stone -> cell 2; next cell 1 is empty, cell after it (0, quan with 3 + big) is captured
  assert.equal(oq.sow(g, 3, -1).took, 13);
  const non = { ...oq.create(['a', 'b'], { rules: { quanNon: true } }), stones: [3, 0, 0, 1, 0, 0, 0, 5, 5, 5, 5, 5] };
  assert.equal(oq.sow(non, 3, -1).took, 0);
  const ripe = { ...non, stones: [5, 0, 0, 1, 0, 0, 0, 5, 5, 5, 5, 5] };
  assert.equal(oq.sow(ripe, 3, -1).took, 15);
  void base;
});

test('DM7: kiểu Chặn không có kho bốc, không nối được thì bỏ lượt', () => {
  const g = dm.create(['a', 'b'], { mode: 'block' }, rngOf(3));
  assert.equal(g.pile.length, 0);
  assert.equal(Object.values(g.hands).reduce((n, h) => n + h.length, 0), 14);
  assert.equal(dm.create(['a', 'b'], {}, rngOf(3)).pile.length, 14); // default still draws
});

test('DM8: Tính điểm 5 cộng ngay khi tổng hai đầu chia hết cho 5', () => {
  const g = dm.create(['a', 'b'], { mode: 'fives' }, rngOf(5));
  Object.assign(g, { hands: { a: [[5, 5], [5, 0], [6, 6]], b: [[1, 2], [3, 4]] }, line: [], ends: null, must: null, turn: 0, pile: [] });
  dm.apply(g, 'a', { kind: 'play', tile: 0, end: 'R' });
  assert.equal(g.scores.a, 10); // a lone double counts both halves
  Object.assign(g, { turn: 0 });
  dm.apply(g, 'a', { kind: 'play', tile: 0, end: 'L' }); // line 0-5 | 5-5: ends double 5 (10) + 0 = 10
  assert.ok(g.scores.a >= 20);
  const plain = dm.create(['a', 'b'], {}, rngOf(5));
  Object.assign(plain, { hands: { a: [[5, 5], [1, 1]], b: [[1, 2]] }, line: [], ends: null, must: null, turn: 0, pile: [] });
  dm.apply(plain, 'a', { kind: 'play', tile: 0, end: 'R' });
  assert.equal(plain.scores.a, 0);
});

test('NH7: bàn nhỏ mỗi người 6 quân ở mũi trại', () => {
  const g = hm.create(['a', 'b'], { mode: 'small' });
  assert.equal(g.at.filter((x) => x === 0).length, 6);
  assert.equal(g.at.filter((x) => x === 1).length, 6);
  assert.equal(hm.create(['a', 'b'], {}).at.filter((x) => x === 0).length, 10);
});

import * as tp from '../js/games/fun/estate.js';
const dice = (a, b) => { const q = [(a - 1) / 6 + 0.01, (b - 1) / 6 + 0.01]; return () => q.shift() ?? 0.5; };
const money = (g) => Object.values(g.cash).reduce((x, y) => x + y, 0) + g.bank + (g.pot ?? 0);

test('TP23: thuế vào quỹ, dừng ở Ghé chợ quê nhận hết quỹ; mặc định thuế vào ngân hàng', () => {
  const tax = tp.BOARD.findIndex((c) => c.type === 'tax'), free = tp.BOARD.findIndex((c) => c.type === 'free');
  const g = tp.create(['a', 'b'], { rules: { pot: true } }, rngOf(1));
  const before = money(g);
  g.pos.a = tax - 4;
  tp.apply(g, 'a', { kind: 'roll' }, dice(1, 3));
  assert.equal(g.pot, tp.BOARD[tax].tax);
  assert.equal(money(g), before);
  if (g.phase === 'end') tp.apply(g, 'a', { kind: 'endTurn' });
  const cashB = g.cash.b;
  g.pos.b = free - 4;
  tp.apply(g, 'b', { kind: 'roll' }, dice(1, 3));
  assert.equal(g.cash.b, cashB + tp.BOARD[tax].tax);
  assert.equal(g.pot, 0);
  const plain = tp.create(['a', 'b'], {}, rngOf(1));
  plain.pos.a = tax - 4;
  tp.apply(plain, 'a', { kind: 'roll' }, dice(1, 3));
  assert.ok(!plain.pot);
});

test('TP24: dừng đúng Xuất phát nhận 400, đi ngang nhận 200', () => {
  const n = tp.BOARD.length;
  const g = tp.create(['a', 'b'], { rules: { goDouble: true } }, rngOf(2));
  g.pos.a = n - 4; const c0 = g.cash.a;
  tp.apply(g, 'a', { kind: 'roll' }, dice(1, 3));
  assert.equal(g.cash.a - c0, 400);
  const p = tp.create(['a', 'b'], { rules: { goDouble: true } }, rngOf(2));
  p.pos.a = n - 3; const c1 = p.cash.a;
  tp.apply(p, 'a', { kind: 'roll' }, dice(1, 3));
  assert.equal(p.cash.a - c1, 200); // passed Xuất phát, landed on cell 1
  const off = tp.create(['a', 'b'], {}, rngOf(2));
  off.pos.a = n - 4; const c2 = off.cash.a;
  tp.apply(off, 'a', { kind: 'roll' }, dice(1, 3));
  assert.equal(off.cash.a - c2, 200);
});

test('TP25: ván ngắn kết thúc sau số vòng đã chọn', () => {
  const g = tp.create(['a', 'b'], { mode: 'r30' }, rngOf(3));
  g.turns = 30 * 2 - 1;
  assert.equal(tp.end(g), null);
  g.turns = 30 * 2;
  assert.match(tp.end(g).text, /30 vòng/);
  const d = tp.create(['a', 'b'], {}, rngOf(3));
  d.turns = 60;
  assert.equal(tp.end(d), null);
});

import * as tl from '../js/games/deck/tienlen.js';
import * as xd from '../js/games/deck/xidach.js';
import * as pk from '../js/games/deck/poker.js';
import { RANKS } from '../js/games/deck/cards.js';
const SU = { s: 0, c: 1, d: 2, h: 3 };
const card = (x) => { const m = x.match(/^(10|[2-9JQKA])([scdh])$/); return RANKS.indexOf(m[1]) * 4 + SU[m[2]]; };
const cs = (x) => x.split(' ').map(card);
const paid = (e, from, to) => e.transfers.filter(([f, t]) => f === from && t === to).reduce((n, [, , a]) => n + a, 0);

test('TL13: thối heo, heo đen 20, heo đỏ 40; tắt luật thì không phạt', () => {
  const hands = () => ({ a: cs('3s'), b: cs('4s 2s 2h') });
  const on = tl.create(['a', 'b'], { hands: hands(), rules: { thoi: true } });
  const e = tl.end(tl.apply(on, 'a', { kind: 'play', cards: cs('3s') }).g);
  assert.equal(paid(e, 'b', 'a'), 3 * 10 * 2 + 20 + 40); // 3 cards, never played (TL10 x2), plus a black and a red pig
  const off = tl.create(['a', 'b'], { hands: hands() });
  const e2 = tl.end(tl.apply(off, 'a', { kind: 'play', cards: cs('3s') }).g);
  assert.equal(paid(e, 'b', 'a') - paid(e2, 'b', 'a'), 60);
});

test('TL14: chặt chồng, người bị chặt sau cùng chịu hết', () => {
  const hands = { a: cs('2s 9s'), b: cs('3s 3c 4s 4c 5s 5c 9c'), c: cs('7s 7c 7d 7h 10s') };
  let g = tl.create(['a', 'b', 'c'], { hands: structuredClone(hands), first: 'a', rules: { chain: true } });
  g = tl.apply(g, 'a', { kind: 'play', cards: cs('2s') }).g;
  g = tl.apply(g, 'b', { kind: 'play', cards: cs('3s 3c 4s 4c 5s 5c') }).g; // 3 đôi thông chặt heo
  g = tl.apply(g, 'c', { kind: 'play', cards: cs('7s 7c 7d 7h') }).g; // tứ quý chặt 3 đôi thông
  assert.deepEqual(g.chops.map((x) => [x[0], x[1], x[3] ?? 50 * x[2]]), [['b', 'c', 50 + 60]]);
  let p = tl.create(['a', 'b', 'c'], { hands: structuredClone(hands), first: 'a' });
  p = tl.apply(p, 'a', { kind: 'play', cards: cs('2s') }).g;
  p = tl.apply(p, 'b', { kind: 'play', cards: cs('3s 3c 4s 4c 5s 5c') }).g;
  p = tl.apply(p, 'c', { kind: 'play', cards: cs('7s 7c 7d 7h') }).g;
  assert.deepEqual(p.chops, [['a', 'b', 1]]); // default: only the pig owner pays
});

test('XD10: non 15 cho dằn ở 15, mặc định non 16 thì không', () => {
  const mk = (mode) => {
    const g = xd.create(['d', 'p'], { mode });
    Object.assign(g, { phase: 'play', bets: { p: 10 }, hands: { p: cs('9s 6s'), d: cs('10s 7s') }, turn: 'p', done: [] });
    return g;
  };
  assert.throws(() => xd.apply(mk(), 'p', { kind: 'stand' }));
  assert.doesNotThrow(() => xd.apply(mk('n15'), 'p', { kind: 'stand' }));
});

test('XD11: nhà cái xét từng người, trả tiền theo bài lúc xét', () => {
  const g = xd.create(['d', 'p', 'q'], { rules: { check: true } });
  Object.assign(g, { phase: 'play', bets: { p: 10, q: 10 }, hands: { p: cs('10s 7s'), q: cs('10c 9c'), d: cs('10h 8h') }, turn: 'd', done: ['p', 'q'] });
  const a = xd.apply(g, 'd', { kind: 'check', target: 'p' }).g; // 18 beats 17 now
  assert.equal(a.over, false);
  a.hands.d.push(card('Kd')); // dealer then busts
  const b = xd.apply(a, 'd', { kind: 'stand' }).g;
  const e = xd.end(b);
  assert.equal(paid(e, 'p', 'd'), 10); // settled at the check
  assert.equal(paid(e, 'd', 'q'), 10); // q compared with the busted hand
  const off = xd.create(['d', 'p', 'q'], {});
  Object.assign(off, { phase: 'play', bets: { p: 10, q: 10 }, hands: { p: cs('10s 7s'), q: cs('10c 9c'), d: cs('10h 8h') }, turn: 'd', done: ['p', 'q'] });
  assert.throws(() => xd.apply(off, 'd', { kind: 'check', target: 'p' }));
});

test('PK10: giới hạn tố bằng nồi', () => {
  const g = pk.create(['a', 'b', 'c'], { mode: 'pot' }, rngOf(4));
  const u = g.toAct, o = pk.options(g, u);
  const pot = g.seats.reduce((s, x) => s + g.total[x], 0);
  assert.equal(o.maxTo, g.current + pot + o.toCall);
  assert.ok(pk.options(pk.create(['a', 'b', 'c'], {}, rngOf(4)), u).maxTo > o.maxTo);
});

import * as bt from '../js/games/fun/ships.js';
import * as th from '../js/games/fun/spot.js';
import * as dn from '../js/games/fun/slap.js';

test('BT6: bắn loạt, số phát bằng số tàu còn nổi, trúng không bắn thêm', () => {
  const g = bt.create(['a', 'b'], { mode: 'salvo' }, rngOf(7));
  g.phase = 'fire';
  const hit = g.fleets.b[0][0];
  bt.apply(g, 'a', { kind: 'fire', i: hit });
  for (let k = 0; k < 4; k++) { assert.equal(g.turn, 0); const free = [...Array(100).keys()].find((x) => !g.shots.b.includes(x)); bt.apply(g, 'a', { kind: 'fire', i: free }); }
  assert.equal(g.turn, 1); // 5 ships afloat: 5 shots
  const d = bt.create(['a', 'b'], {}, rngOf(7)); d.phase = 'fire';
  bt.apply(d, 'a', { kind: 'fire', i: d.fleets.b[0][0] });
  assert.equal(d.turn, 0); // default: a hit shoots again
});

test('TH7: kiểu ngược, bỏ lá của mình ra giữa, hết chồng thì thắng', () => {
  const g = th.create(['a', 'b'], { mode: 'reverse' }, rngOf(8));
  const total = th.view(g, 'a').left;
  const mine = g.tops.a, s = th.common(mine, g.mid);
  th.apply(g, 'a', { kind: 'tap', sym: s, at: th.view(g, 'a').at });
  assert.deepEqual(g.mid, mine);
  assert.equal(th.view(g, 'a').left, total - 1);
  g.stacks.a = []; g.tops.a = g.tops.a; // last card in hand
  th.apply(g, 'a', { kind: 'tap', sym: th.common(g.tops.a, g.mid), at: th.view(g, 'a').at });
  assert.deepEqual(th.end(g).winners, ['a']);
});

test('DN7: tổng 10 được đập; mặc định thì không', () => {
  const g = dn.create(['a', 'b'], { mode: 'ten' }, rngOf(9));
  assert.ok(Object.values(g.piles).flat().every((c) => c === dn.SLAP || /^[1-9]$/.test(c)));
  g.mid = ['3', '7'];
  assert.ok(dn.hot(g));
  const d = dn.create(['a', 'b'], {}, rngOf(9)); d.mid = ['3', '7'];
  assert.ok(!dn.hot(d));
});

test('RM6: kiểu Joker dùng đủ 52 lá thêm Joker, người cuối giữ Joker thì thua', async () => {
  const om = await import('../js/games/fun/oldmaid.js');
  const { JOKER, rank } = await import('../js/games/deck/cards.js');
  const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let seed = 1; seed <= 20; seed++) {
    const rng = seeded(seed);
    const g = om.create(['a', 'b', 'c', 'd'], { mode: 'joker' }, rng);
    const all = Object.values(g.hands).flat();
    assert.equal(all.filter((c) => c === JOKER).length, 1, 'đúng một lá Joker');
    assert.equal(all.length % 2, 1, 'tổng số lá lẻ');
    for (const h of Object.values(g.hands)) assert.equal(new Set(h.map(rank)).size, h.length, 'không còn đôi trên tay');
    for (let k = 0; k < 500 && !om.end(g); k++) om.timeout(g, rng);
    const r = om.end(g);
    assert.ok(r, 'ván kết thúc');
    assert.deepEqual(g.hands[r.losers[0]], [JOKER], 'người thua chỉ còn lá Joker');
  }
});
