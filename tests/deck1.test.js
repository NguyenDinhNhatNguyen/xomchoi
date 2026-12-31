// Bài lá mốc 1: tiến lên TL1-TL11 and the shared engine D1-D3 (docs/deck-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as tl from '../js/games/deck/tienlen.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/deck/engine.js';
import { think } from '../js/games/deck/bot.js';
import { RANKS } from '../js/games/deck/cards.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const S = { s: 0, c: 1, d: 2, h: 3 }; // ♠ ♣ ♦ ♥
const c = (txt) => { const m = txt.match(/^(10|[2-9JQKA])([scdh])$/); return RANKS.indexOf(m[1]) * 4 + S[m[2]]; };
const cs = (txt) => txt.split(' ').map(c);
const id = (txt, north = false) => tl.identify(cs(txt), north);
const beats = (a, b, north = false) => tl.beats(id(a, north), id(b, north), north);

test('TL3: nhận dạng bộ', () => {
  assert.equal(id('5h').type, 'single');
  assert.equal(id('5h 5s').type, 'pair');
  assert.equal(id('5h 5s 5d').type, 'triple');
  assert.equal(id('5h 5s 5d 5c').type, 'quad');
  assert.deepEqual([id('3s 4d 5h').type, id('3s 4d 5h').n], ['straight', 3]);
  assert.equal(id('Kd As 2h'), null, 'sảnh không có heo');
  assert.deepEqual([id('3s 3d 4h 4c 5s 5d').type, id('3s 3d 4h 4c 5s 5d').n], ['pairs', 3]);
  assert.equal(id('Ks Kd As Ah 2s 2d'), null, 'đôi thông không có heo');
  assert.equal(id('3s 4d'), null);
  assert.equal(id('3s 3d 4h 4c'), null, '2 đôi không phải bộ');
});

test('TL1, TL4: đè cùng loại', () => {
  assert.ok(beats('5h', '5s'), 'cùng số so chất');
  assert.ok(!beats('5s', '5h'));
  assert.ok(beats('2s', 'Ah'));
  assert.ok(beats('6s 6c', '5d 5h'));
  assert.ok(beats('4s 5d 6h', '3s 4d 5h'));
  assert.ok(!beats('4s 5d 6h 7c', '3s 4d 5h'), 'khác số lá');
  assert.ok(beats('4s 4d 4h 4c', '3s 3d 3h 3c'));
  assert.ok(!beats('6s 6c', '5h'), 'khác loại');
});

test('TL5: chặt ở miền Nam', () => {
  assert.ok(beats('3s 3d 4h 4c 5s 5d', '2h'), '3 đôi thông chặt 1 heo');
  assert.ok(!beats('3s 3d 4h 4c 5s 5d', '2h 2s'), '3 đôi thông không chặt đôi heo');
  assert.ok(beats('7s 7d 7h 7c', '2h 2s'), 'tứ quý chặt đôi heo');
  assert.ok(beats('7s 7d 7h 7c', '3s 3d 4h 4c 5s 5d'), 'tứ quý chặt 3 đôi thông');
  assert.ok(beats('3s 3d 4h 4c 5s 5d 6s 6d', '7s 7d 7h 7c'), '4 đôi thông chặt tứ quý');
  assert.ok(beats('4s 4d 5h 5c 6s 6d', '3s 3d 4h 4c 5s 5h'), '3 đôi thông lớn hơn');
  assert.ok(!beats('7s 7d 7h 7c', 'Ah'), 'tứ quý không chặt lá thường');
});

test('TL6: miền Bắc', () => {
  assert.equal(id('5s 5d', true), null, 'đôi khác màu');
  assert.equal(id('5s 5c', true).type, 'pair');
  assert.equal(id('3s 4d 5h', true), null, 'sảnh khác chất');
  assert.equal(id('3s 3d 4h 4c 5s 5d', true), null, 'không có đôi thông');
  assert.ok(!beats('6s', '5h', true), 'đè lẻ phải cùng chất');
  assert.ok(beats('6h', '5h', true));
  assert.ok(!beats('6d 6h', '5s 5c', true), 'đè đôi phải cùng màu');
  assert.ok(beats('7s 7d 7h 7c', '2h', true), 'tứ quý chặt heo');
});

test('TL8: tới trắng', () => {
  assert.equal(tl.instantWin(cs('3s 4s 5s 6s 7s 8s 9s 10s Js Qs Ks As 2s')), 'dragon');
  assert.equal(tl.instantWin(cs('2s 2c 2d 2h 3s 5d 7h 9c Js Kd As 4c 6d')), 'fourpigs');
  assert.equal(tl.instantWin(cs('3s 3c 5d 5h 7s 7c 9d 9h Js Jc Kd Kh 2s')), 'sixpairs');
  assert.equal(tl.instantWin(cs('3s 3c 4d 4h 5s 5c 6d 6h 7s 7c 9d Jh 2s')), null, '5 đôi thông không tới trắng');
  assert.equal(tl.instantWin(cs('3s 3c 4d 4h 5s 5c 6d 7h 8s 9c 10d Jh 2s')), null);
});

// A game with chosen hands: seats a, b, c, 13 cards each.
function fixed(hands, opts = {}) {
  let s = createGame({ seats: Object.keys(hands), kind: 'tienlen', opts, points: Object.fromEntries(Object.keys(hands).map((u) => [u, 1000])), rng: seeded(1) });
  s = structuredClone(s);
  s.g.hands = Object.fromEntries(Object.entries(hands).map(([u, t]) => [u, cs(t)]));
  s.g.turn = opts.turn ?? Object.keys(hands)[0];
  s.g.mustPlay = opts.must == null ? null : c(opts.must);
  return s;
}
const play = (s, u, t) => submit(s, u, { kind: 'play', cards: cs(t) });

test('TL2: nước đầu phải có lá 3 bích', () => {
  const s = fixed({ a: '3s 4d 9h', b: '5s 6d 7h', c: '8s 10d Jh' }, { must: '3s' });
  assert.throws(() => play(s, 'a', '4d'));
  const t = play(s, 'a', '3s');
  assert.equal(t.g.turn, 'b');
});

test('TL7: bỏ lượt thì chờ vòng mới, người đánh sau cùng mở vòng', () => {
  let s = fixed({ a: '3s 4d 9h', b: '5s 6d 7h', c: '8s 10d Jh' });
  s = play(s, 'a', '9h');
  s = submit(s, 'b', { kind: 'pass' });
  s = play(s, 'c', 'Jh');
  assert.equal(s.g.turn, 'a', 'b đã bỏ lượt nên bị bỏ qua');
  s = submit(s, 'a', { kind: 'pass' });
  assert.equal(s.g.turn, 'c');
  assert.equal(s.g.lead, null, 'vòng mới');
  assert.throws(() => submit(s, 'c', { kind: 'pass' }), 'mở vòng thì không được bỏ lượt');
});

test('TL9, TL10, D3: hết bài thì thắng, tính điểm, cóng gấp đôi, chặt heo', () => {
  let s = fixed({ a: '3s 4s 4d 5h 5c 6s 6d', b: '2h 9c', c: '8s 10d Jh' });
  s = play(s, 'a', '3s');
  s = play(s, 'b', '2h');
  s = submit(s, 'c', { kind: 'pass' });
  s = play(s, 'a', '4s 4d 5h 5c 6s 6d'); // 3 đôi thông chặt heo, a hết bài
  assert.equal(s.phase, 'over');
  // b: 1 lá còn lại, đã đánh nên 10. Bị chặt 1 heo: 50. c: 3 lá, cóng: 60.
  assert.deepEqual(s.points, { a: 1120, b: 940, c: 940 });
  assert.equal(Object.values(s.points).reduce((x, y) => x + y), 3000);
  const poor = fixed({ a: '3s', b: '4d 5h 6c 7s 8d 9h 10c', c: '8s' });
  poor.points.b = 30;
  const t = play(poor, 'a', '3s');
  assert.equal(t.points.b, 0, 'chỉ trả hết số đang có');
  assert.equal(Object.values(t.points).reduce((x, y) => x + y), 2030);
});

test('TL8: tới trắng thắng ngay khi chia', () => {
  let s = createGame({ seats: ['a', 'b'], kind: 'tienlen', points: { a: 1000, b: 1000 }, rng: seeded(3) });
  const g = tl.create(['a', 'b'], { hands: { a: cs('3s 4s 5s 6s 7s 8s 9s 10s Js Qs Ks As 2s'), b: cs('3c 4c 5c 6c 7c 8c 9c 10c Jc Qc Kc Ac 3d') } });
  assert.equal(tl.end(g).transfers[0][2], 130);
  assert.ok(s);
});

test('TL11: hết giờ thì đánh lá nhỏ nhất hoặc bỏ lượt', () => {
  let s = fixed({ a: '3s 4d 9h', b: '5s 6d 7h', c: '8s 10d Jh' }, { must: '3s' });
  s = timeout(s);
  assert.deepEqual(s.g.lead.cards, [c('3s')]);
  s = timeout(s);
  assert.ok(s.g.passed.includes('b'));
});

test('mỗi người chỉ thấy bài mình', () => {
  const s = createGame({ seats: ['a', 'b', 'c'], kind: 'tienlen', points: { a: 1000, b: 1000, c: 1000 }, rng: seeded(5) });
  assert.equal(privateFor(s, 'a').view.hand.length, 13);
  assert.equal(privateFor(s, 'a').view.hands, undefined);
  assert.equal(publicFor(s).view.hand, null);
  assert.deepEqual(publicFor(s).view.counts, { a: 13, b: 13, c: 13 });
});

test('bot tiến lên: hai miền, mọi mức, ván nào cũng kết thúc, tổng điểm không đổi', () => {
  const rng = seeded(11);
  for (const north of [false, true]) for (const level of ['easy', 'medium', 'hard']) for (let k = 0; k < 15; k++) {
    const seats = ['bot_a', 'bot_b', 'bot_c', 'bot_d'].slice(0, 2 + (k % 3));
    let s = createGame({ seats, kind: 'tienlen', opts: { north }, points: Object.fromEntries(seats.map((u) => [u, 1000])), rng });
    let n = 0;
    while (s.phase !== 'over' && n++ < 500) {
      const u = publicFor(s).waiting[0];
      const a = think(s.kind, privateFor(s, u).view, publicFor(s).view, u, level, rng);
      s = submit(s, u, a, rng);
    }
    assert.equal(s.phase, 'over', `north=${north} ${level} did not end`);
    assert.equal(Object.values(s.points).reduce((x, y) => x + y), seats.length * 1000);
  }
});

test('TL12: chế độ xếp hạng, đánh tới khi còn một người', () => {
  // 3 bích = 0. a hết bài trước, b và c đánh tiếp.
  const hands = { a: [0], b: [4, 8], c: [5, 9] };
  let g = tl.create(['a', 'b', 'c'], { hands, rules: { rank: true } });
  g = tl.apply(g, 'a', { kind: 'play', cards: [0] }).g;
  assert.equal(g.winner, null, 'chưa hết ván khi mới một người về');
  assert.deepEqual(g.out, ['a']);
  assert.equal(g.turn, 'b', 'người kế tiếp được đánh');
  g = tl.apply(g, 'b', { kind: 'play', cards: [4] }).g;
  g = tl.apply(g, 'c', { kind: 'pass' }).g;
  assert.equal(g.turn, 'b', 'c bỏ lượt thì b mở vòng mới');
  g = tl.apply(g, 'b', { kind: 'play', cards: [8] }).g;
  assert.deepEqual(g.out, ['a', 'b', 'c'], 'b về nhì, c về bét');
  assert.equal(g.winner, 'a');
  const e = tl.end(g);
  assert.deepEqual(e.transfers, [['c', 'a', 40]], 'bét trả nhất 20, c chưa đánh lá nào nên trả gấp đôi');
  // Không tick thì hết ván ngay khi có người hết bài (TL9).
  const g2 = tl.apply(tl.create(['a', 'b', 'c'], { hands }), 'a', { kind: 'play', cards: [0] }).g;
  assert.equal(g2.winner, 'a');
});

test('TL12: người về đang giữ vòng, mọi người bỏ lượt thì người kế sau mở vòng', () => {
  const hands = { a: [0, 1], b: [4, 8], c: [5, 9], d: [6, 10] };
  let g = tl.create(['a', 'b', 'c', 'd'], { hands, rules: { rank: true } });
  g = tl.apply(g, 'a', { kind: 'play', cards: [0, 1] }).g; // đôi 3, a hết bài
  for (const u of ['b', 'c', 'd']) g = tl.apply(g, u, { kind: 'pass' }).g;
  assert.equal(g.lead, null);
  assert.equal(g.turn, 'b', 'người ngồi kế sau a mở vòng mới');
});
