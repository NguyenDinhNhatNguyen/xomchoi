// Đại chiến muông thú, rules MT1-MT11 in docs/board-rules.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as MT from '../js/games/board/beasts.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
// Rows from 8 down to 1. Upper case = side 0 (moves up), lower case = side 1. V L N C M T.
const at = (rows, turn = 0) => MT.parse(rows, turn);
const sq = (n) => (8 - +n[1]) * 8 + 'abcdefgh'.indexOf(n[0]);
const E = '........';
const key = (g, from, to, label = null) => { const m = MT.moves(g, g.turn).filter((x) => x.from === sq(from) && x.to === sq(to)); return (label ? m.find((x) => x.label.includes(label)) : m[0])?.key; };
const go = (g, ...steps) => steps.reduce((s, x) => { const k = Array.isArray(x) ? key(s, ...x) : x; assert.ok(k, `không có nước ${x}`); return MT.apply(s, s.turn, k).g; }, g);
const has = (g, n) => g.cells[sq(n)] && `${g.cells[sq(n)].p}${g.cells[sq(n)].s}`;

test('MT1-MT2: mỗi bên 16 quân ở hai hàng của mình, bên đi trước xếp xong rồi tới bên kia', () => {
  let g = MT.create(); const count = (s) => g.cells.filter((c) => c?.s === s).map((c) => c.p).sort().join('');
  assert.equal(count(0), 'CCLMMNNTTTTTTTTV'); assert.equal(count(1), count(0)); assert.deepEqual(MT.toMove(g), [0]);
  const [a, b] = [g.cells[48], g.cells[60]]; g = MT.apply(g, 0, '48-60').g; assert.deepEqual([g.cells[60], g.cells[48]], [a, b]);
  assert.throws(() => MT.apply(g, 0, '48-30'));
  g = MT.apply(g, 0, 'ready').g; assert.deepEqual(MT.toMove(g), [1]); g = MT.apply(g, 1, 'ready').g; assert.deepEqual(MT.toMove(g), [0]); assert.equal(g.phase, 'play');
});
test('MT3: mỗi lượt 1 tới 4 bước, đi ngang dọc một ô, Thỏ không đi lùi', () => {
  let g = at([E, E, E, E, '...T....', E, 't.......', '.......C']);
  assert.deepEqual(MT.moves(g, 0).filter((m) => m.from === sq('d4')).map((m) => m.to).sort((a, b) => a - b), [sq('d5'), sq('c4'), sq('e4')]);
  assert.ok(!MT.moves(g, 0).some((m) => m.key === 'end'), 'chưa đi thì chưa được kết thúc');
  g = go(g, ['h1', 'h2'], ['h2', 'h3']); assert.deepEqual(MT.toMove(g), [0]); assert.ok(MT.moves(g, 0).some((m) => m.key === 'end'));
  assert.deepEqual(MT.toMove(go(g, 'end')), [1]); assert.deepEqual(MT.toMove(go(g, ['h3', 'h4'], ['h4', 'h5'])), [1], 'đủ 4 bước thì tự hết lượt');
});
test('MT4: đẩy quân yếu hơn đứng cạnh, tốn 2 bước', () => {
  const g = at(['t.......', E, E, '...c....', '...N....', E, E, 'T.......']), n = go(g, ['d5', 'd6']);
  assert.equal(has(n, 'd6'), 'C1'); assert.equal(has(n, 'd5'), 'N0'); assert.equal(has(n, 'd4'), null); assert.equal(n.left, 2);
  assert.ok(!MT.moves(at(['t.......', E, E, '...n....', '...N....', E, E, 'T.......']), 0).some((m) => m.from === sq('d5')), 'ngang sức thì không đẩy được');
  assert.ok(!MT.moves(go(g, ['a1', 'a2'], ['a2', 'a3'], ['a3', 'a4']), 0).some((m) => m.from === sq('d5')), 'còn 1 bước thì không đẩy được');
});
test('MT5: kéo quân yếu hơn vào ô mình vừa rời', () => {
  const g = at(['t.......', E, E, '...c....', '...N....', E, E, 'T.......']), n = go(g, ['d4', 'd3', 'Kéo']);
  assert.equal(has(n, 'd3'), 'N0'); assert.equal(has(n, 'd4'), 'C1'); assert.equal(n.left, 2);
  assert.equal(go(g, ['d4', 'd3', 'thường']).left, 3);
});
test('MT6: đứng cạnh quân địch mạnh hơn mà không có bạn bên cạnh thì đứng im', () => {
  const rows = ['t.......', E, E, '...v....', '...N....', E, E, 'T.......'];
  assert.ok(!MT.moves(at(rows), 0).some((m) => m.from === sq('d4')));
  rows[4] = '..TN....'; assert.ok(MT.moves(at(rows), 0).some((m) => m.from === sq('d4')));
});
test('MT7: đứng trên bẫy mà không có bạn bên cạnh thì mất, cả khi bạn vừa bỏ đi', () => {
  const g = at(['t.......', E, E, E, '..C.....', E, E, 'T.......']); assert.equal(has(go(g, ['c4', 'c3']), 'c3'), null);
  const f = at(['t.......', E, E, E, '..C.....', '..M.....', E, 'T.......']); assert.equal(has(f, 'c3'), 'M0'); assert.equal(has(go(f, ['c4', 'c5']), 'c3'), null);
  const p = at(['t.......', E, E, '..m.....', '..N.....', E, E, 'T.......']); const n = go(p, ['c5', 'c6']); assert.equal(has(n, 'c6'), null, 'đẩy địch vào bẫy'); assert.equal(has(n, 'c5'), 'N0');
});
test('MT8: không được kết thúc lượt với thế cờ như đầu lượt, không lặp thế lần thứ ba', () => {
  const g = at(['t.......', E, E, E, '...N....', E, E, 'T.......']), n = go(g, ['d4', 'd5'], ['d5', 'd4']);
  assert.ok(!MT.moves(n, 0).some((m) => m.key === 'end'));
  const k = go(n, ['d4', 'd5']); assert.ok(!MT.moves(k, 0).some((m) => m.from === sq('d5') && m.to === sq('d4')), 'bước thứ 4 đưa về thế cũ thì cấm');
  let r = at(['n......t', E, E, E, E, E, E, 'N......T']);
  const round = () => { r = go(r, ['a1', 'a2'], 'end', ['a8', 'a7'], 'end', ['a2', 'a1'], 'end', ['a7', 'a8'], 'end'); };
  round(); r = go(r, ['a1', 'a2'], 'end', ['a8', 'a7'], 'end', ['a2', 'a1'], 'end', ['a7', 'a8']); assert.ok(!MT.moves(r, 1).some((m) => m.key === 'end'), 'thế này đã có 2 lần');
});
test('MT9: Thỏ về hàng cuối bên kia thì thắng, tính khi hết lượt', () => {
  const g = at([E, 'T.......', E, E, E, '.......t', E, 'T.......']); const n = go(g, ['a7', 'a8']); assert.equal(MT.end(n), null);
  assert.deepEqual(MT.end(go(n, 'end')), { winner: 0, reason: 'home' });
  const both = at([E, '...T....', E, E, E, E, '...t....', '..N.....']); // pushing the enemy rabbit home while reaching home too: the mover wins
  assert.equal(MT.end(go(both, ['c1', 'c2'], ['d2', 'd1'], ['d7', 'd8'])).winner, 0);
  assert.deepEqual(MT.end(go(at(['T.......'.replace('T', '.'), E, '...T....', E, E, E, '...t....', '..N.....']), ['c1', 'c2'], ['d2', 'd1'], 'end')), { winner: 1, reason: 'home' }, 'đẩy Thỏ địch về đích hộ thì địch thắng');
});
test('MT10-MT11: mất hết Thỏ thì thua, tới lượt mà không đi được thì thua', () => {
  assert.deepEqual(MT.end(go(at(['.n......', E, E, '..t.....', '..N.....', E, E, 'T.......']), ['c5', 'c6'], 'end')), { winner: 0, reason: 'rabbits' });
  assert.deepEqual(MT.end(go(at(['t.......', 'V.......', E, E, E, E, E, 'T......C']), ['h1', 'h2'], 'end')), { winner: 0, reason: 'nomoves' });
});
test('Làm lại lượt trả về đúng thế đầu lượt', () => {
  const g = at(['t.......', E, E, '...c....', '...N....', E, E, 'T.......']); const n = go(g, ['d5', 'd6'], 'undo'); assert.deepEqual(n.cells, g.cells); assert.equal(n.left, 4);
});
test('Bot: thấy Thỏ về đích, ván bot đấu bot luôn đúng luật và kết thúc', () => {
  let g = at([E, E, '...T....', E, E, '.......t', '.n......', 'V.......']); const rng = seeded(3);
  while (g.turn === 0 && !MT.end(g)) g = MT.apply(g, 0, MT.pick(g, 0, 'medium', rng, 200)).g;
  assert.deepEqual(MT.end(g), { winner: 0, reason: 'home' });
  for (const level of ['easy', 'medium', 'hard']) { let s = MT.create(), k = 0; for (; k < 1600 && !MT.end(s); k++) s = MT.apply(s, s.turn, MT.pick(s, s.turn, level, rng, 4)).g; assert.ok(MT.end(s), level); }
});
