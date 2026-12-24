// Sâm lốc SL1-SL9, Phỏm PH1-PH8, Mậu binh MB1-MB7 (docs/deck-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { RANKS } from '../js/games/deck/cards.js';
import * as sam from '../js/games/deck/sam.js';
import * as ph from '../js/games/deck/phom.js';
import * as mb from '../js/games/deck/maubinh.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/deck/engine.js';
import { think } from '../js/games/deck/bot.js';

const SU = { s: 0, c: 1, d: 2, h: 3 };
const cs = (t) => t.split(' ').map((x) => { const m = x.match(/^(10|[2-9JQKA])([scdh])$/); return RANKS.indexOf(m[1]) * 4 + SU[m[2]]; });
const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const paid = (e, a, b) => e.transfers.filter(([x, y]) => x === a && y === b).reduce((s, t) => s + t[2], 0);

test('SL2, SL3: bộ và cách đè, A và 2 đứng dưới 3 trong sảnh', () => {
  const t = (x) => sam.identify(cs(x));
  assert.equal(t('As 2d 3h').key, 0); assert.equal(t('2s 3d 4h').key, 1);
  assert.equal(t('Qs Kd Ah').type, 'straight');
  assert.equal(t('Ks Ad 2h'), null); assert.equal(t('3s 4d'), null);
  assert.ok(sam.beats(t('4s 5d 6h'), t('2s 3d 4h')));
  assert.ok(!sam.beats(t('4s'), t('4h')), 'cùng số không đè được, không xét chất');
  assert.ok(sam.beats(t('3s 3c 3d 3h'), t('2s')));
  assert.ok(!sam.beats(t('3s 3c 3d 3h'), t('As')));
});

const samGame = (hands, calls = {}) => {
  let g = sam.create(Object.keys(hands), { hands: Object.fromEntries(Object.entries(hands).map(([u, h]) => [u, cs(h)])), first: 'a' }, () => 0);
  for (const u of g.seats) g = sam.apply(g, u, { kind: 'call', sam: !!calls[u] }).g;
  return g;
};
test('SL5: báo sâm thành công và bị chặn', () => {
  let g = samGame({ a: '3s 4s', b: '2s 2h', c: '5s 6d 9h' }, { b: true });
  assert.equal(g.turn, 'b');
  g = sam.apply(g, 'b', { kind: 'play', cards: cs('2s 2h') }).g;
  assert.deepEqual(sam.end(g).transfers, [['a', 'b', 200], ['c', 'b', 200]]);
  g = samGame({ a: '3s 4s', b: '5s 7h', c: '6s 6d 9h' }, { b: true });
  g = sam.apply(g, 'b', { kind: 'play', cards: cs('5s') }).g;
  g = sam.apply(g, 'c', { kind: 'play', cards: cs('9h') }).g;
  assert.equal(sam.end(g).winner, 'c');
  assert.equal(paid(sam.end(g), 'b', 'a'), 200); assert.equal(paid(sam.end(g), 'b', 'c'), 200);
});

test('SL6, SL7: người kế còn 1 lá thì đánh lẻ lớn nhất, trả tiền lá, cóng và lá 2', () => {
  let g = samGame({ a: '3s 9h', b: '4s', c: '2s 5h' });
  assert.throws(() => sam.apply(g, 'a', { kind: 'play', cards: cs('3s') }), /lớn nhất/);
  g = sam.apply(g, 'a', { kind: 'play', cards: cs('9h') }).g;
  g = sam.apply(g, 'b', { kind: 'pass' }).g;
  g = sam.apply(g, 'c', { kind: 'pass' }).g;
  assert.equal(g.turn, 'a'); assert.equal(g.lead, null);
  g = sam.apply(g, 'a', { kind: 'play', cards: cs('3s') }).g;
  const e = sam.end(g);
  assert.equal(paid(e, 'b', 'a'), 150); assert.equal(paid(e, 'c', 'a'), 200, 'cóng 150 cộng một lá 2');
});

test('SL8: tới trắng', () => {
  assert.equal(sam.instantWin(cs('3s 4s 5s 6h 7d 8c 9c 10c Js Qd')), 'sảnh 10 lá');
  assert.equal(sam.instantWin(cs('3s 3d 5s 5h 7d 7c 9c 9s Js Jd')), '5 đôi');
  assert.equal(sam.instantWin(cs('3s 4s 5s 6h 7d 8c 9c 10c Js Kd')), null);
});

test('PH2, PH3: phỏm và lá ăn', () => {
  assert.ok(ph.isMeld(cs('As 2s 3s'))); assert.ok(!ph.isMeld(cs('Qs Ks As'))); assert.ok(ph.isMeld(cs('5s 5d 5h')));
  assert.ok(!ph.isMeld(cs('4s 5s 6d')));
  assert.equal(ph.arrange(cs('5s 5d 5h 6h 7h Ks')).pts, 23, 'sảnh cơ 5 6 7 còn lẻ 5, 5, K, ít hơn giữ ba lá 5');
  assert.equal(ph.arrange(cs('5s 6s 9h'), cs('9h')), null);
  assert.equal(ph.arrange(cs('5s 5d 5h 9c'), cs('5s 5d')), null, 'một phỏm chỉ chứa một lá ăn');
});

const phGame = (hands, over = {}) => Object.assign(ph.create(['a', 'b'], { first: 'a', deck: cs('Kd Kc 2h 2c'), hands: { a: cs(hands[0]), b: cs(hands[1]) } }, () => 0), over);
test('PH3, PH6, PH7: ăn, không được phá phỏm đã ăn, ù', () => {
  let g = phGame(['4s 9s 9d 2d Jc Qh 6h 7c Kh 10d', '4d 4h 8c 8d 3s 10s Js 6c Ah']);
  g = ph.apply(g, 'a', { kind: 'drop', c: cs('4s')[0] }).g;
  assert.ok(ph.view(g, 'b').canEat);
  g = ph.apply(g, 'b', { kind: 'eat' }).g;
  assert.throws(() => ph.apply(g, 'b', { kind: 'drop', c: cs('4d')[0] }));
  g = ph.apply(g, 'b', { kind: 'drop', c: cs('Js')[0] }).g;
  assert.equal(ph.view(g, 'a').canEat, false);
  assert.throws(() => ph.apply(g, 'a', { kind: 'eat' }));
  let h = phGame(['Ks 4s 4d 2d Jc Qh 6h 7c 9h 10d', '4c 4h 8c 8d 8s 10s Js Qs 3h']);
  h = ph.apply(h, 'a', { kind: 'drop', c: cs('4s')[0] }).g;
  h = ph.apply(h, 'b', { kind: 'draw' }).g;
  assert.equal(h.full, null);
  h = phGame(['4s Ks 4d 2d Jc Qh 6h 7c 9h 10d', '4c 4h 8c 8d 8s 10s Js Qs 3h']);
  h = ph.apply(h, 'a', { kind: 'drop', c: cs('4s')[0] }).g;
  h = ph.apply(h, 'b', { kind: 'eat' }).g;
  assert.equal(h.full, 'b', '9 lá trong phỏm thì ù');
  assert.equal(paid(ph.end(h), 'a', 'b'), 60, 'ù 50 cộng bị ăn 10');
});

test('PH5: xếp hạng, móm', () => {
  const lay = (pts, order, mom = false) => ({ melds: [], rest: [], pts, order, mom });
  const g = { over: true, full: null, seats: ['a', 'b', 'c', 'd'], eats: [['a', 'c', true]], laid: { a: lay(9, 0), b: lay(9, 1), c: lay(3, 2, true), d: lay(20, 3) } };
  const e = ph.end(g);
  assert.equal(e.winner, 'a');
  assert.deepEqual([paid(e, 'b', 'a'), paid(e, 'd', 'a'), paid(e, 'c', 'a'), paid(e, 'a', 'c')], [10, 20, 40, 40]);
});

const A = 'Ks Kd 3c 5s 5d 9h 9c 2s 7h 8h 10h Jh Ah'; // front pair K > middle two pairs? no: legal
test('MB1-MB5: binh lủng, so chi, sập', () => {
  assert.equal(mb.isFoul(cs(A)), false);
  assert.equal(mb.isFoul(cs('Ks Kd Kc 5s 5d 9h 9c 2s 7h 8h 10h Jh Ah')), true, 'ba K ở chi đầu lớn hơn chi giữa');
  const weak = cs('4s 6d 8c 3s 3d 10c Js 2d 7s 7c Qs Qd 4h');
  assert.equal(mb.duel(cs(A), weak), 6, 'thắng ba chi thì gấp đôi');
  assert.equal(mb.duel(weak, cs(A)), -6);
  const foul = cs('Ac Ad 4c 3h 6s 8d 10s Qc 2h 2c 3s 9d Jd');
  assert.ok(mb.isFoul(foul)); assert.equal(mb.duel(foul, weak), -6);
});
test('MB4, MB6: chi đặc biệt và tới trắng', () => {
  const trips = cs('6s 6d 6c 7s 7d 7h 9h 2s Ah Kh Qh Jh 9d'); // back is only a high-card row, so this one is foul
  assert.ok(mb.isFoul(trips));
  assert.deepEqual(mb.instant(cs('2s 3d 4c 5s 6d 7h 8c 9s 10h Jh Qh Kd Ah')), [13, 'sảnh rồng']);
  assert.deepEqual(mb.instant(cs('2s 2d 4c 4s 6d 6h 8c 8s 10h 10d Qh Qd Ah')), [6, '6 đôi']);
  assert.deepEqual(mb.instant(cs('2s 3s 4s 5d 6d 9d Jd Kd 5h 6h 9h Jh 2h')), [6, 'ba thùng']);
});
test('MB7: máy xếp giúp không bao giờ lủng, đủ 13 lá, nhanh', () => {
  const rng = seeded(5), t0 = performance.now();
  for (let k = 0; k < 20; k++) {
    const g = mb.create(['a'], {}, rng), a = mb.arrange(g.hands.a);
    assert.deepEqual([...a].sort((x, y) => x - y), [...g.hands.a].sort((x, y) => x - y));
    assert.ok(!mb.isFoul(a));
  }
  assert.ok((performance.now() - t0) / 20 < 400);
});

for (const [kind, n] of [['sam', 5], ['phom', 4], ['maubinh', 4]]) {
  test(`${kind}: bot đấu bot ván nào cũng xong, tổng điểm giữ nguyên, không lộ bài`, () => {
    for (let k = 0; k < 24; k++) {
      const rng = seeded(k + 11), seats = 'abcde'.slice(0, 2 + (k % (n - 1))).split('');
      let s = createGame({ seats, kind, points: Object.fromEntries(seats.map((u) => [u, 1000])), rng }), i = 0;
      while (s.phase === 'play' && i++ < 400) {
        const u = publicFor(s).waiting[0], me = privateFor(s, u).view, pub = publicFor(s).view;
        assert.equal(pub.hand, null); assert.ok(!pub.reveal && !pub.rows && !pub.groups && !pub.mine);
        s = i % 9 === 0 ? timeout(s, rng) : submit(s, u, think(kind, me, pub, u, ['easy', 'medium', 'hard'][k % 3], rng), rng);
      }
      assert.equal(s.phase, 'over', `ván ${k}`);
      assert.equal(Object.values(s.points).reduce((x, y) => x + y, 0), 1000 * seats.length);
      if (kind === 'phom') { const g = s.g, all = [...g.draw, ...seats.flatMap((u) => [...g.hands[u], ...g.discards[u]])]; assert.equal(new Set(all).size, 52, 'đủ 52 lá'); assert.equal(all.length, 52); }
    }
  });
}
