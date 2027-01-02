// V22: five extra secret cards for the "Giữ cao điểm" way of playing chess.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/games/board/chess.js';

const at = (fen, card) => ({ ...C.parse(fen, { mode: 'keep' }), cards: [card, 'B'], used: [false, false], held: [0, 0], killKing: false });
const ck = (g) => C.moves(g, 0).filter((m) => m.card).map((m) => m.key).sort();
const sq = (g, n) => { const c = g.cells[(8 - +n[1]) * 8 + 'abcdefgh'.indexOf(n[0])]; return c ? `${c.s}${c.p}` : null; };

test('V22 Tốt xung phong: tiến 2 hoặc 3 ô trống, không nhảy qua quân, không tới hàng cuối', () => {
  assert.deepEqual(ck(at('7k/8/8/8/4P3/8/8/K7 w - -', 'P')), ['P:e4e6', 'P:e4e7']);
  assert.deepEqual(ck(at('7k/8/4p3/8/4P3/8/8/K7 w - -', 'P')), []);
  assert.deepEqual(ck(at('7k/8/4P3/8/8/8/8/K7 w - -', 'P')), []);
  const r = C.apply(at('7k/8/8/8/4P3/8/8/K7 w - -', 'P'), 0, 'P:e4e7').g;
  assert.equal(sq(r, 'e7'), '0P'); assert.equal(sq(r, 'e4'), null); assert.equal(r.ep, null); assert.deepEqual(r.used, [true, false]); assert.equal(r.turn, 1);
});

test('V22 Vua cưỡi ngựa: nhảy như Mã tới ô trống, không vào cao điểm hay ô sát cao điểm, không vào ô bị chiếu, mất quyền nhập thành', () => {
  const k = ck(at('7k/8/8/8/8/2K5/8/8 w - -', 'K'));
  assert.ok(k.includes('K:c3b5')); assert.ok(!k.includes('K:c3d5') && !k.includes('K:c3e4'), 'không nhảy thẳng vào cao điểm');
  assert.ok(!ck(at('1r5k/8/8/8/8/2K5/8/8 w - -', 'K')).includes('K:c3b5'));
  assert.deepEqual(ck(at('7k/8/8/8/8/8/8/4K3 w - -', 'K')), ['K:e1c2', 'K:e1g2'], 'd3, f3 sát cao điểm');
  const g = C.apply(at('7k/8/8/8/8/8/8/4K2R w K -', 'K'), 0, 'K:e1g2').g;
  assert.equal(sq(g, 'g2'), '0K'); assert.deepEqual(g.castle[0], [null, null]);
});

test('V22 Hậu thế thân: Vua đổi chỗ với Hậu, gỡ được chiếu, không dùng để vào cao điểm', () => {
  const g = at('4r2k/8/8/8/8/8/8/Q3K3 w - -', 'Q');
  assert.deepEqual(ck(g), ['Q:e1a1']);
  const r = C.apply(g, 0, 'Q:e1a1').g;
  assert.equal(sq(r, 'a1'), '0K'); assert.equal(sq(r, 'e1'), '0Q');
  assert.deepEqual(ck(at('7k/8/8/8/3Q4/8/8/4K3 w - -', 'Q')), []);
  assert.deepEqual(ck(at('7k/8/8/8/8/8/8/4K3 w - -', 'Q')), [], 'mất Hậu thì không dùng được');
});

test('V22 Mã phi nước đại: hai nước Mã liền, ô giữa và ô cuối đều phải trống', () => {
  const k = ck(at('7k/8/8/8/8/8/8/N6K w - -', 'G'));
  assert.ok(!k.includes('G:a1b2'), 'từ a1 tới b2 cần bốn nước Mã'); assert.ok(k.includes('G:a1d4') && k.includes('G:a1c5') && k.includes('G:a1a3'));
  assert.ok(!k.includes('G:a1a1'));
  assert.deepEqual(ck(at('7k/8/8/8/8/1p6/2p5/N6K w - -', 'G')), [], 'hai ô giữa đều có quân');
  assert.ok(!ck(at('7k/8/8/2p5/8/8/8/N6K w - -', 'G')).includes('G:a1c5'), 'không ăn quân');
});

test('V22 Xe vượt rào: nhảy qua đúng một quân, ăn được quân địch nhưng không ăn Vua, gặp Xe bất tử thì bị diệt', () => {
  const k = ck(at('7k/8/8/8/p7/8/P7/R6K w - -', 'J'));
  assert.ok(k.includes('J:a1a3') && k.includes('J:a1a4')); assert.ok(!k.includes('J:a1a5'), 'không nhảy qua hai quân'); assert.ok(!k.includes('J:a1b1'));
  const r = C.apply(at('7k/8/8/8/p7/8/P7/R6K w - -', 'J'), 0, 'J:a1a4');
  assert.equal(sq(r.g, 'a4'), '0R'); assert.equal(r.cap, true);
  assert.ok(!ck(at('k7/8/8/8/8/8/P7/R6K w - -', 'J')).includes('J:a1a8'));
  const g = at('7k/8/8/8/r7/8/P7/R6K w - -', 'J'); g.cells[32] = { ...g.cells[32], sh: true };
  const b = C.apply(g, 0, 'J:a1a4').g; assert.equal(sq(b, 'a1'), null); assert.equal(sq(b, 'a4'), '1R');
});

test('V22: chỉ chia lá mới khi chủ phòng tick, lá nào cũng có tên và lời giải thích', () => {
  const draw = (rules) => new Set(Array.from({ length: 400 }, (_, i) => C.create({ mode: 'keep', rules }, () => ((i * 37) % 400) / 400).cards[0]));
  assert.deepEqual([...draw({})].sort(), ['B', 'N', 'R']);
  assert.equal(draw({ moreCards: true }).size, 8);
  for (const c of draw({ moreCards: true })) { const v = C.view({ ...at('7k/8/8/8/8/8/8/K7 w - -', c) }, 0).card; assert.ok(v.name && v.text && v.how); }
});
