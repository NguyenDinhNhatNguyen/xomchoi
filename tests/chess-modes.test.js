// Five extra ways to play chess (V13-V17), Đột phá (DP) and Nối đội hình (NH), from docs/board-rules.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/games/board/chess.js';
import * as BT from '../js/games/board/breakthrough.js';
import * as LA from '../js/games/board/lines.js';
import { createGame, submit } from '../js/games/board/engine.js';
import { think } from '../js/games/board/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const at = (fen, mode) => C.parse(fen, { mode });
const keys = (g) => C.moves(g, g.turn).map((m) => m.key).sort();
const go = (g, ...ks) => ks.reduce((s, k) => C.apply(s, s.turn, k).g, g);
const perft = (V, g, d) => (d === 0 ? 1 : V.end(g) ? 0 : V.moves(g, g.turn).reduce((n, m) => n + perft(V, V.apply(g, g.turn, m.key).g, d - 1), 0));

test('Số thế cờ sau 1, 2, 3 nước khớp con số đã công bố của từng kiểu', () => {
  for (const [mode, want] of [['standard', [20, 400, 8902]], ['anti', [20, 400, 8067]], ['atomic', [20, 400, 8902]], ['hill', [20, 400, 8902]], ['three', [20, 400, 8902]], ['race', [21, 421, 11264]]]) {
    want.forEach((n, k) => assert.equal(perft(C, C.create({ mode }), k + 1), n, `${mode} ${k + 1}`));
  }
});

test('V13 cờ vua ngược: ăn được thì phải ăn, được chọn quân để ăn', () => {
  assert.deepEqual(keys(at('4k3/8/8/3p1p2/4P3/8/8/4K3 w - -', 'anti')), ['e4d5', 'e4f5']);
});
test('V13: Vua là quân thường, bị ăn thì chơi tiếp, tốt phong được thành Vua', () => {
  const g = go(at('4k3/4R3/8/8/8/8/8/R3K3 w - -', 'anti'), 'e7e8');
  assert.equal(C.end(g).winner, 1, 'Đen mất quân cuối cùng thì Đen thắng');
  const h = go(at('4k2r/4R3/8/8/8/8/8/4K3 w - -', 'anti'), 'e7e8');
  assert.equal(C.end(h), null); assert.deepEqual(keys(h), ['h8e8']);
  assert.ok(keys(at('7k/P7/8/8/8/8/8/K7 w - -', 'anti')).includes('a7a8k'));
});
test('V13: hết nước đi thì thắng, không có nhập thành', () => {
  assert.deepEqual(C.end(at('8/8/8/8/8/p7/P7/7n w - -', 'anti')), { winner: 0, reason: 'stuck' });
  assert.ok(C.create({ mode: 'anti' }).castle.flat().every((x) => x == null));
});

test('V14 cờ vua nổ: ăn quân thì nổ 3x3, tốt đứng cạnh không sao', () => {
  const r = C.apply(at('4k3/8/8/2npb3/2PrP3/8/8/3RK3 w - -', 'atomic'), 0, 'd1d4');
  const left = r.g.cells.map((c, i) => (c ? 'abcdefgh'[i % 8] + (8 - (i >> 3)) + c.p : null)).filter(Boolean).sort();
  assert.deepEqual(left, ['c4P', 'd5P', 'e1K', 'e4P', 'e8K'], 'mất Xe ăn, Xe bị ăn, Mã, Tượng');
  assert.match(r.text, /nổ mất 4 quân/);
});
test('V14: nổ Vua kia thì thắng, Vua không ăn quân, không được tự nổ Vua mình', () => {
  const g = go(at('3qk3/3p4/8/8/8/8/8/3RK3 w - -', 'atomic'), 'd1d7');
  assert.deepEqual(C.end(g), { winner: 0, reason: 'boom' });
  assert.ok(!keys(at('4k3/8/8/8/8/8/4p3/4K3 w - -', 'atomic')).includes('e1e2'));
  assert.ok(!keys(at('4k3/8/8/8/8/8/3r4/3RK3 w - -', 'atomic')).includes('d1d2'));
});
test('V14: hai Vua sát nhau thì không bị chiếu', () => {
  const g = at('8/8/8/8/8/8/3k4/r3K3 w - -', 'atomic');
  assert.equal(C.view(g, 0).check, null);
  assert.equal(C.view(at('8/8/8/8/3k4/8/8/r3K3 w - -', 'atomic'), 0).check, 60);
});
test('V14: nổ mất Xe thì mất quyền nhập thành', () => {
  const g = go(at('4k3/8/8/8/8/6b1/8/R3K1NR b KQ -', 'atomic'), 'g3h2');
  assert.ok(C.moves(g, 0).some((m) => m.key === 'O-O-O'));
  const h = go(at('4k3/8/8/8/8/7b/8/R3K1NR b KQ -', 'atomic'), 'h3g2');
  assert.ok(C.moves(h, 0).every((m) => m.castle !== 0));
  const x = go(at('4k3/8/8/8/3b4/8/1P6/R3K3 b Q -', 'atomic'), 'd4b2');
  assert.equal(x.cells[56], null); assert.ok(C.moves(x, 0).every((m) => m.castle == null));
});

test('V15 Vua lên đồi: Vua vào ô giữa an toàn là thắng, ô bị kiểm soát thì không vào được', () => {
  for (const to of ['d4', 'e4']) assert.deepEqual(C.end(go(at('7k/8/8/8/8/3K4/8/8 w - -', 'hill'), `d3${to}`)), { winner: 0, reason: 'hill' });
  assert.ok(!keys(at('3r3k/8/8/8/8/2K5/8/8 w - -', 'hill')).includes('c3d4'));
  assert.equal(C.view(C.create({ mode: 'hill' }), 0).terrain.filter(Boolean).length, 4);
});

test('V16 chiếu ba lần: đủ 3 lần là thắng, chiếu đôi vẫn tính 1', () => {
  let g = at('4k3/8/8/8/8/8/8/R3K3 w - -', 'three');
  g = go(g, 'a1a8', 'e8e7', 'a8a7', 'e7e6'); assert.deepEqual(g.checks, [2, 0]); assert.equal(C.end(g), null);
  g = go(g, 'a7a6'); assert.deepEqual(C.end(g), { winner: 0, reason: 'checks' });
  const d = go(at('4k3/8/8/8/8/8/4N3/K3R3 w - -', 'three'), 'e2f4', 'e8d8'); assert.deepEqual(d.checks, [1, 0]);
  const two = go(at('4k3/8/8/8/4N3/8/8/K3R3 w - -', 'three'), 'e4f6'); assert.deepEqual(two.checks, [1, 0]);
});

test('V17 đua Vua: xếp quân đúng, không được chiếu nhau, Đen còn một lượt', () => {
  const s = C.create({ mode: 'race' }).cells.slice(48).map((c) => (c.s ? c.p.toLowerCase() : c.p)).join('');
  assert.equal(s, 'krbnNBRKqrbnNBRQ');
  assert.ok(!keys(at('8/8/8/8/8/k7/8/4R2K w - -', 'race')).includes('e1a1'));
  const w = go(at('8/k6K/8/8/8/8/8/8 w - -', 'race'), 'h7h8'); assert.equal(C.end(w), null, 'Đen còn về kịp');
  assert.equal(C.end(go(w, 'a7a8')).winner, null);
  assert.deepEqual(C.end(go(w, 'a7a6')), { winner: 0, reason: 'race' });
  assert.deepEqual(C.end(go(at('8/7K/k7/8/8/8/8/8 w - -', 'race'), 'h7h8')), { winner: 0, reason: 'race' });
  assert.deepEqual(C.end(go(at('8/k7/7K/8/8/8/8/8 b - -', 'race'), 'a7a8')), { winner: 1, reason: 'race' });
  assert.ok(C.view(w, 1).noflip, 'cả hai cùng nhìn một hướng');
});

// ---------- Đột phá ----------
const bt = (rows, turn = 0) => ({ ...BT.create(), turn, cells: rows.join('').split('').map((x) => (x === '.' ? null : { s: x === 'w' ? 0 : 1 })) });
const E8 = '........';
test('DP1-DP3: 16 quân mỗi bên, tiến thẳng hoặc chéo, chỉ ăn chéo', () => {
  assert.equal(BT.create().cells.filter(Boolean).length, 32); assert.equal(BT.moves(BT.create(), 0).length, 22);
  const g = bt([E8, E8, E8, '..bbb...', '...w....', E8, E8, 'w.......']);
  assert.deepEqual(BT.moves(g, 0).filter((m) => m.from === 35).map((m) => [m.to, m.cap]), [[26, true], [28, true]]);
});
test('DP4: tới hàng cuối hoặc ăn hết quân thì thắng', () => {
  const g = bt([E8, 'w.......', E8, E8, E8, E8, 'b.......', E8]);
  assert.deepEqual(BT.end(BT.apply(g, 0, '8-0').g), { winner: 0, reason: 'goal' });
  assert.deepEqual(BT.end(BT.apply(bt([E8, E8, E8, 'b.......', '.w......', E8, E8, E8]), 0, '33-24').g), { winner: 0, reason: 'allTaken' });
});

// ---------- Nối đội hình ----------
const la = (rows, turn = 0) => ({ ...LA.create(), turn, cells: rows.join('').split('').map((x) => (x === '.' ? null : { s: x === 'b' ? 0 : 1 })) });
test('NH1-NH2: 12 quân mỗi bên, bốn góc trống, Đen đi trước, có 36 nước đầu', () => {
  const g = LA.create(); assert.deepEqual([0, 7, 56, 63].map((i) => g.cells[i]), [null, null, null, null]);
  assert.deepEqual([0, 1].map((s) => g.cells.filter((c) => c?.s === s).length), [12, 12]);
  assert.equal(LA.SIDES[0], 'Đen'); assert.equal(perft(LA, g, 1), 36);
});
test('NH3: đi đúng số quân trên đường, nhảy qua quân mình, không nhảy qua quân địch', () => {
  const row = (r) => la([E8, E8, E8, r, E8, E8, '....w...', 'b.......']), east = (g, i) => LA.moves(g, 0).filter((m) => m.from === i && m.to > i && m.to < 32).map((m) => m.to);
  assert.deepEqual(east(row('b.....ww'), 24), [27]);
  assert.deepEqual(east(row('bb...w..'), 24), [27], 'nhảy qua quân mình');
  assert.deepEqual(east(row('b.w..w..'), 24), [], 'quân địch chắn');
  assert.deepEqual(east(row('b..w..w.'), 24), [27], 'dừng đúng quân địch thì ăn');
  assert.deepEqual(east(row('b..b..w.'), 24), [], 'không dừng trên quân mình');
});
test('NH4: nối thành một cụm thì thắng, còn một quân cũng là nối', () => {
  assert.deepEqual(LA.end(la(['bb......', '..b.....', E8, E8, E8, E8, 'w......w', E8], 1)), { winner: 0, reason: 'cluster' });
  assert.equal(LA.end(la(['bb......', '...b....', E8, E8, E8, E8, 'w......w', E8], 1)), null);
  assert.deepEqual(LA.end(la(['b......b', E8, E8, E8, E8, E8, 'w.......', E8], 1)), { winner: 1, reason: 'cluster' });
  assert.equal(LA.end(la(['b.......', E8, E8, E8, E8, E8, 'w.......', E8], 1)).winner, 0, 'cả hai cùng nối: người vừa đi thắng');
});

test('Bot đấu bot: mọi kiểu mới, ván nào cũng xong, không có nước sai', () => {
  const list = [...['anti', 'atomic', 'hill', 'three', 'race'].map((mode) => ['chess', { mode }]), ['breakthrough', {}], ['lines', {}]];
  for (const [kind, opts] of list) for (const level of ['easy', 'medium', 'hard']) {
    const rng = seeded(level.length); let s = createGame({ seats: ['a', 'b'], kind, opts, rng }), k = 0;
    for (; k < 600 && s.phase === 'play'; k++) { const side = s.g.turn; s = submit(s, s.seats[side], think(s, side, k < 60 ? level : 'easy', rng, 12), 0, rng); }
    assert.equal(s.phase, 'over', `${kind} ${opts.mode ?? ''} ${level}`);
  }
});
test('Bot thấy cách thắng riêng của từng kiểu', () => {
  const play = (g, kind = 'chess') => think({ kind, opts: { mode: g.mode }, g, phase: 'play', offer: null }, g.turn, 'medium', seeded(2)).key;
  assert.match(play(at('7k/8/8/8/8/3K4/8/8 w - -', 'hill')), /^d3[de]4$/);
  assert.equal(play(at('3qk3/3p4/8/8/8/8/8/3RK3 w - -', 'atomic')), 'd1d7');
  assert.equal(play(at('8/k6K/8/8/8/8/8/8 b - -', 'race')).slice(0, 2), 'a7');
  assert.equal(play(bt([E8, 'w.......', E8, E8, E8, E8, 'b.......', E8]), 'breakthrough').slice(0, 2), '8-');
});
