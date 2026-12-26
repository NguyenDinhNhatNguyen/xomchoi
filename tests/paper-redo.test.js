// The pen-and-paper games after their new home (Caro, Cờ vua, Cờ hai người): modes, chain sum, longer games, what the screen needs to explain a result.
import test from 'node:test';
import assert from 'node:assert/strict';
import { VARIANTS, EXTRA, createGame, submit, publicFor } from '../js/games/board/engine.js';
import { think } from '../js/games/board/bot.js';
import { GROUPS, HIDDEN, entry } from '../js/games/catalog.js';
import { boardNews } from '../js/news.js';
const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const { dandelion: BC, chain: CS, sticks: GQ, grapes: CN } = VARIANTS;
const go = (V, g, ...keys) => keys.reduce((s, k) => V.apply(s, V.toMove(s)[0], k).g, g);

test('Siêu caro, Trật tự, Gọi hàng là kiểu của Caro, Truy đuổi quân mã là kiểu của Cờ vua, chơi với bot tới hết ván', () => {
  assert.deepEqual(EXTRA.caro.map((m) => m[0]), ['superxo', 'order', 'callrow']); assert.deepEqual(EXTRA.chess.map((m) => m[0]), ['knights']);
  for (const [kind, list] of Object.entries(EXTRA)) for (const [mode] of list) for (const level of ['easy', 'medium', 'hard']) {
    const rng = seeded(level.length); let s = createGame({ seats: ['a', 'b'], kind, opts: { mode }, rng }), k = 0; assert.equal(publicFor(s).kind, mode);
    for (; k < 200 && s.phase === 'play'; k++) { const side = VARIANTS[mode].toMove(s.g)[0]; s = submit(s, s.seats[side], think(s, side, level, rng, 15), 0, rng); }
    assert.equal(s.phase, 'over', mode);
  }
  assert.equal(createGame({ seats: ['a', 'b'], kind: 'caro', opts: { mode: 'three' } }).kind, 'caro'); assert.equal(createGame({ seats: ['a', 'b'], kind: 'caro', opts: { mode: 'hex' } }).kind, 'caro');
});
test('Không còn mục Giấy bút, phòng cũ mang tên trò cũ vẫn mở được', () => {
  assert.ok(!GROUPS.some((g) => g.id === 'paper')); const duel = GROUPS.find((g) => g.id === 'duel').games;
  for (const id of ['dandelion', 'chain', 'grapes', 'sticks', 'blackhole', 'triangle', 'bridges', 'lasso']) assert.ok(duel.includes(id), id);
  for (const id of ['superxo', 'order', 'callrow', 'knights']) { assert.ok(HIDDEN.includes(id)); assert.equal(entry(id).screen, 'board'); assert.equal(createGame({ seats: ['a', 'b'], kind: id }).kind, id); }
});
test('Chuỗi số: tick tính tổng thì so tổng, không tick thì so số lớn nhất', () => {
  const fill = (sum) => { const g = CS.create({ rules: { sum } }); g.cells = g.cells.map((_, i) => (i === 0 ? { s: 0, n: 9 } : { s: 1, n: 2 })); return CS.end(g); };
  assert.deepEqual(fill(false), { winner: 0, reason: 'highest' }); assert.deepEqual(fill(true), { winner: 1, reason: 'sum' });
  assert.match(CS.view(CS.create({ rules: { sum: true } })).sideNames[0], /tổng 6/); assert.match(CS.view(CS.create()).sideNames[0], /cao nhất 3/);
  const v = CS.view(go(CS, CS.create(), '14-13')); assert.ok(v.links.some((l) => l.a === 14 && l.b === 13 && l.s === 0));
});
test('Bồ công anh: báo trước ô hạt sẽ rơi, cuối ván chỉ ra ô còn trống hoặc báo đã phủ kín', () => {
  const g = go(BC, BC.create(), '14'); const v = BC.view(g); assert.deepEqual(v.land.E, [15, 16, 17]); assert.deepEqual(v.land.N, [2, 8]);
  const h = go(BC, g, 'E'); assert.deepEqual(BC.view(h).wind.src, { 15: 14, 16: 14, 17: 14 }); assert.deepEqual(BC.view(h).wind.d, [0, 1]);
  const gap = { ...BC.create(), cells: Array(36).fill(1).map((x, i) => (i === 34 ? null : x)), used: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W'] }; assert.equal(BC.end(gap).winner, 1); assert.equal(BC.view(gap).terrain[34], 'gap'); assert.match(BC.view(gap).outcome, /1 ô: e1/);
  const full = { ...gap, cells: Array(36).fill(1) }; assert.equal(BC.end(full).winner, 0); assert.match(BC.view(full).outcome, /phủ kín/i);
});
test('Bồ công anh bàn lớn: 8x8, 12 vòng, mỗi hướng thổi được hai lần', () => {
  let g = BC.create({ mode: 'big' }); assert.equal(g.cells.length, 64); g = go(BC, g, '0', 'E', '20'); assert.ok(BC.moves(g, 1).some((m) => m.key === 'E')); g = go(BC, g, 'E', '40'); assert.ok(!BC.moves(g, 1).some((m) => m.key === 'E'));
  assert.equal(BC.end({ ...BC.create({ mode: 'big' }), used: Array(11).fill('N') }), null); assert.equal(BC.end({ ...BC.create({ mode: 'big' }), used: Array(12).fill('N') }).winner, 1);
});
test('Gạch que: màn hình biết lượt vừa rồi lấy mấy que ở hàng nào. Chùm nho có chùm 45 quả', () => {
  assert.deepEqual(GQ.view(go(GQ, GQ.create(), '2-3')).took, { r: 2, k: 3, s: 0 }); assert.equal(CN.view(CN.create({ mode: 'huge' })).skip.filter((x) => !x).length, 45);
});
test('Chùm nho: chọn chỗ xong thì báo ai đi trước', () => {
  const p = (lines) => ({ kind: 'grapes', phase: 'play', round: 1, seats: ['a', 'b'], toMove: [0], lines, board: {} }), l = [{ side: 0, text: 'x' }, { side: 1, text: 'y' }];
  assert.ok(boardNews(p(l.slice(0, 1)), p(l), 'a', (u) => ({ a: 'Bạn', b: 'Bình' })[u]).some((n) => /Bình chọn sau nên đi trước/.test(n.text)));
});
test('Bản dài: mọi trò giấy bút ngắn đều có kiểu lớn hơn, đúng cỡ', () => {
  const V = VARIANTS, make = (k, mode) => V[k].create({ mode }, seeded(3));
  assert.equal(V.chain.moves(make('chain', 'big'), 0).length > 0 && make('chain', 'big').cells.length, 64); assert.deepEqual(make('chain', 'big').cells[63], { s: 1, n: 1 });
  assert.deepEqual(make('sticks', 'big').rows, [1, 3, 5, 7, 9]); assert.equal(V.triangle.quick(make('triangle', 'big'), 0).length, 28); assert.equal(make('bridges', 'big').map.pts.length, 70); assert.equal(V.lasso.moves(make('lasso', 'big'), 0).length, 36 * 35);
  let g = make('blackhole', 'big'), n = 0; assert.equal(V.blackhole.moves(g, 0).length, 45); while (!V.blackhole.end(g)) { const s = V.blackhole.toMove(g)[0]; g = V.blackhole.apply(g, s, V.blackhole.moves(g, s)[0].key).g; n++; } assert.equal(n, 44); assert.equal(Math.max(...g.cells.filter(Boolean).map((c) => c.n)), 22);
  g = make('callrow', 'big'); assert.equal(V.callrow.moves(g, 0).length, 12); g.cells = g.cells.map((_, i) => (i < 3 ? 0 : null)); assert.equal(V.callrow.end(g), null); g.cells[3] = 0; assert.deepEqual(V.callrow.end(g), { winner: 0, reason: 'four' });
  g = make('order', 'big'); assert.equal(g.cells.length, 64); g.cells = g.cells.map((_, i) => (i < 6 ? 1 : null)); assert.equal(V.order.end(g), null, '6 dấu liền tính hai hàng'); assert.match(V.order.view(g).sideNames[0], /2\/3/); g.cells[6] = 1; assert.deepEqual(V.order.end(g), { winner: 0, reason: 'lines' }); assert.equal(make('order', 'hard').need, 4);
});
test('Chùm nho CN5: tick thì ong bay thẳng qua quả héo tới quả tươi đầu tiên, ong kia chặn đường', () => {
  const at = { at: [0, 5], gone: [1, 2] }, to = (g) => CN.moves({ ...g, ...at }, 0).map((m) => m.to).sort((a, b) => a - b);
  assert.deepEqual(to(CN.create({})), [6]); assert.deepEqual(to(CN.create({ rules: { fly: true } })), [3, 6]);
  assert.deepEqual(CN.moves({ ...CN.create({ rules: { fly: true } }), at: [0, 3], gone: [1, 2] }, 0).map((m) => m.to), [6]); assert.ok(CN.create({ mode: 'huge' }).fly);
});
test('Truy đuổi quân mã bàn 10x10: không bắt quân, chỉ thua khi hết đường', () => {
  const K = VARIANTS.knights, g = { ...K.create({ mode: 'long' }), at: [55, 63] }; assert.equal(g.gone.length, 100); assert.ok(!K.moves(g, 0).some((m) => m.to === 63)); assert.ok(K.moves(g, 0).length > 3);
});
test('Kiểu của Caro và Cờ vua chọn được cỡ bàn của riêng nó', () => {
  const s = createGame({ seats: ['a', 'b'], kind: 'caro', opts: { mode: 'callrow', size: 'big' } }); assert.equal(s.kind, 'callrow'); assert.equal(s.g.cells.length, 36);
  assert.equal(createGame({ seats: ['a', 'b'], kind: 'caro', opts: { mode: 'callrow' } }).g.cells.length, 16);
});
