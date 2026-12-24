// Bài lá mốc 2: xì dách XD1-XD9 (docs/deck-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as xd from '../js/games/deck/xidach.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/deck/engine.js';
import { think } from '../js/games/deck/bot.js';
import { RANKS } from '../js/games/deck/cards.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const S = { s: 0, c: 1, d: 2, h: 3 };
const c = (txt) => { const m = txt.match(/^(10|[2-9JQKA])([scdh])$/); return RANKS.indexOf(m[1]) * 4 + S[m[2]]; };
const cs = (txt) => txt.split(' ').map(c);

test('XD3: A tính 11 hoặc 1', () => {
  assert.equal(xd.total(cs('As 9d')), 20);
  assert.equal(xd.total(cs('As 9d 5h')), 15);
  assert.equal(xd.total(cs('As Ad 9h')), 21);
  assert.equal(xd.total(cs('Ks Qd')), 20);
});

test('XD4: bài đặc biệt', () => {
  assert.equal(xd.kind(cs('As Ah')), 'xiban');
  assert.equal(xd.kind(cs('As Jh')), 'xidach');
  assert.equal(xd.kind(cs('2s 3h 4d 5c 6s')), 'ngulinh');
  assert.equal(xd.kind(cs('Ks Qh 5d')), 'bust');
  assert.equal(xd.kind(cs('As 9h')), 'normal');
});

test('XD7: so với nhà cái', () => {
  assert.equal(xd.compare(cs('As Ah'), cs('As Jh')), 1, 'xì bàn hơn xì dách');
  assert.equal(xd.compare(cs('2s 3h 4d 5c 6s'), cs('As Jh')), -1, 'xì dách hơn ngũ linh');
  assert.equal(xd.compare(cs('2s 3h 4d 5c 6s'), cs('10s Jh Ac')), 1, 'ngũ linh hơn 21 điểm thường');
  assert.equal(xd.compare(cs('10s 9h'), cs('10d 8c')), 1);
  assert.equal(xd.compare(cs('10s 8h'), cs('10d 8c')), 0);
  assert.equal(xd.compare(cs('Ks Qh 5d'), cs('10d 7c')), -1, 'tay con quắc thì thua');
  assert.equal(xd.compare(cs('Ks Qh 5d'), cs('Kd Qc 5c')), 0, 'cả hai quắc thì hòa');
  assert.equal(xd.compare(cs('Ks Qh 5d'), cs('Kd Qc 5c 8h')), 1, 'nhà cái quá 28 thì thua cả người quắc');
});

function fixed(hands, bets) {
  const seats = Object.keys(hands);
  let s = createGame({ seats, kind: 'xidach', points: Object.fromEntries(seats.map((u) => [u, 1000])), rng: seeded(1) });
  s = structuredClone(s);
  s.g.draw = cs('2c 3c 4c 5c 6c 7c 8c 9c 2d 3d'); // dealt from the end
  for (const [u, b] of Object.entries(bets)) s.g.bets[u] = b;
  s.g.phase = 'play';
  s.g.hands = Object.fromEntries(Object.entries(hands).map(([u, t]) => [u, cs(t)]));
  s.g.done = [];
  s.g.turn = s.g.players[0];
  return s;
}

test('XD1, XD2: nhà cái xoay vòng, cược trước khi chia', () => {
  const pts = { a: 1000, b: 1000, c: 1000 };
  assert.equal(createGame({ seats: ['a', 'b', 'c'], kind: 'xidach', opts: { round: 0 }, points: pts }).g.dealer, 'a');
  assert.equal(createGame({ seats: ['a', 'b', 'c'], kind: 'xidach', opts: { round: 1 }, points: pts }).g.dealer, 'b');
  let s = createGame({ seats: ['a', 'b', 'c'], kind: 'xidach', opts: { round: 0 }, points: pts, rng: seeded(2) });
  assert.deepEqual(publicFor(s).waiting.sort(), ['b', 'c']);
  assert.throws(() => submit(s, 'b', { kind: 'bet', amount: 30 }));
  s = submit(s, 'b', { kind: 'bet', amount: 50 });
  s = timeout(s);
  assert.deepEqual(s.g.bets, { b: 50, c: 10 });
  assert.equal(privateFor(s, 'b').view.hand.length, 2);
  assert.equal(publicFor(s).view.hand, null);
});

test('XD6: dưới 16 phải rút, tới lượt nhà cái sau cùng', () => {
  let s = fixed({ d: '10s 7h', a: '10d 4c', b: '10h 9s' }, { a: 10, b: 10 });
  assert.equal(s.g.turn, 'a');
  assert.throws(() => submit(s, 'a', { kind: 'stand' }));
  s = submit(s, 'a', { kind: 'hit' }); // rút 3d -> 17
  s = submit(s, 'a', { kind: 'stand' });
  s = submit(s, 'b', { kind: 'stand' });
  assert.equal(s.g.turn, 'd');
  s = submit(s, 'd', { kind: 'stand' });
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.result.change, { d: -10, a: 0, b: 10 }); // a 17 hòa nhà cái 17, b 19 thắng nhà cái
});

test('XD8: xì bàn gấp 3, nhà cái xì dách lật luôn', () => {
  let s = fixed({ d: '10s 8h', a: 'As Ah', b: '10h 9s' }, { a: 50, b: 10 });
  s.g.done = ['a']; s.g.turn = 'b';
  s = submit(s, 'b', { kind: 'stand' });
  s = submit(s, 'd', { kind: 'stand' });
  assert.deepEqual(s.result.change, { d: -160, a: 150, b: 10 });
  const pts = { a: 1000, b: 1000 };
  let t = createGame({ seats: ['a', 'b'], kind: 'xidach', points: pts, rng: seeded(4) });
  t = structuredClone(t);
  t.g.draw.push(...cs('Ks As 10h 9s')); // pops: 9s, 10h to b; As, Ks to dealer a
  t = submit(t, 'b', { kind: 'bet', amount: 100 });
  assert.equal(t.phase, 'over');
  assert.deepEqual(t.result.change, { a: 200, b: -200 });
});

test('bot xì dách: mọi mức, ván nào cũng kết thúc, tổng điểm không đổi', () => {
  const rng = seeded(13);
  for (const level of ['easy', 'medium', 'hard']) for (let k = 0; k < 60; k++) {
    const seats = ['bot_a', 'bot_b', 'bot_c', 'bot_d', 'bot_e'].slice(0, 2 + (k % 4));
    let s = createGame({ seats, kind: 'xidach', opts: { round: k }, points: Object.fromEntries(seats.map((u) => [u, 1000])), rng });
    let n = 0;
    while (s.phase !== 'over' && n++ < 100) {
      const u = publicFor(s).waiting[0];
      s = submit(s, u, think('xidach', privateFor(s, u).view, publicFor(s).view, u, level, rng), rng);
    }
    assert.equal(s.phase, 'over');
    assert.equal(Object.values(s.points).reduce((x, y) => x + y), seats.length * 1000);
  }
});

test('XD12: kiểu nhà cái non 15, con non 16, trên 24 đền', () => {
  assert.equal(xd.MODES[0][0], 'nha');
  const mk = (turn, hands) => Object.assign(xd.create(['d', 'p', 'q'], { mode: 'nha' }), { phase: 'play', turn, bets: { p: 10, q: 50 }, hands, draw: cs('2c 3c 4c') });
  const fifteen = '10s 5h';
  assert.throws(() => xd.apply(mk('p', { d: cs('10d 7c'), p: cs(fifteen), q: cs('10h 8h') }), 'p', { kind: 'stand' }), /16/, 'con 15 điểm phải rút');
  const g = mk('d', { d: cs(fifteen), p: cs('10d 7c'), q: cs('10h 4h') });
  assert.equal(xd.view(g, 'd').min, 15); assert.equal(xd.view(g, 'p').min, 16);
  assert.doesNotThrow(() => xd.apply(g, 'd', { kind: 'stand' }), 'nhà cái 15 điểm được dằn');
  const pay = (d, p) => xd.end(Object.assign(mk('d', { d: cs(d), p: cs(p), q: cs('10h 8h') }), { over: true })).transfers.filter((t) => t.includes('p'));
  assert.deepEqual(pay('10d 6c 7c', '10s 6h 8d'), [], 'cả hai quắc, cùng tới 24: hòa');
  assert.deepEqual(pay('10d 6c 7c', '10s 5h Kh'), [['p', 'd', 10]], 'con 25 điểm đền dù nhà cái cũng quắc');
  assert.deepEqual(pay('10d 5c Kc', '10s 6h 7d'), [['d', 'p', 10]], 'nhà cái 25 điểm đền cả người quắc');
  assert.deepEqual(pay('10d 5c Kc', '10s 6h Kh'), [], 'cả hai trên 24: hòa');
});

test('XD12: "trên 24 đền" là ô tick, dùng được với cả ba mức non', () => {
  const tick = xd.RULES.find((r) => r[0] === 'over24');
  assert.ok(tick && tick[2] === true && !xd.MODES.some(([, t]) => /24/.test(t)));
  for (const mode of ['nha', 'n16', 'n15']) for (const on of [true, false]) {
    const g = Object.assign(xd.create(['d', 'p'], { mode, rules: { over24: on } }), { phase: 'play', bets: { p: 10 }, over: true, hands: { d: cs('Kh 7h 5h'), p: cs('Ks 9s 6s') } }); // 22 and 25: both bust
    assert.deepEqual(xd.end(g).transfers, on ? [['p', 'd', 10]] : [], `${mode} ${on}`);
  }
  assert.equal(xd.view(xd.create(['d', 'p'], { mode: 'nha', rules: { over24: false } }), 'd').min, 15, 'bỏ tick thì mức non vẫn giữ');
});
