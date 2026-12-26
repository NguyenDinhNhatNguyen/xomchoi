// Caro K7 (endless paper), K8 (3x3, move a mark), K9 (same way up for both), and Thả quân TQ1-TQ4. Rules: docs/board-rules.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as caro from '../js/games/board/caro.js';
import * as drop from '../js/games/board/drop.js';
import { coordsFor } from '../js/games/board/coords.js';
import { createGame, submit, privateFor } from '../js/games/board/engine.js';
import { think } from '../js/games/board/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const go = (V, g, ...ks) => ks.reduce((s, k) => V.apply(s, V.toMove(s)[0], k).g, g);
const N = 99, MID = 49, endless = (opts = {}) => caro.create({ mode: 'endless', ...opts });
const size = (g) => { const [a, b, c, d] = g.box; return [c - a + 1, d - b + 1]; };

test('K7: giấy bắt đầu 15x15, đánh cách mép dưới 5 ô thì nở về đúng phía đó', () => {
  const g = endless(); assert.deepEqual(size(g), [15, 15]); assert.equal(caro.moves(g, 0).length, 225);
  assert.deepEqual(go(caro, g, `${MID},${MID}`).box, g.box, 'đánh giữa thì không nở');
  const [x0, y0, x1, y1] = g.box, box = (r, c) => go(caro, g, `${r},${c}`).box;
  assert.deepEqual(box(MID, x0 + 4), [x0 - 5, y0, x1, y1]); assert.deepEqual(box(MID, x1 - 4), [x0, y0, x1 + 5, y1]);
  assert.deepEqual(box(y0, MID), [x0, y0 - 5, x1, y1]); assert.deepEqual(box(y1, x1), [x0, y0, x1 + 5, y1 + 5]);
  assert.deepEqual(box(MID, x0 + 5), g.box);
  assert.throws(() => caro.apply(g, 0, `${y0 - 1},${MID}`), 'chưa có giấy ở đó');
});
test('K7: tọa độ ô cũ không đổi khi giấy nở, không vượt 99x99', () => {
  const names = (g) => { const b = caro.view(g), [X, Y] = ['x', 'y'].map((a) => coordsFor('caro', b).find((l) => l[0] === a)[2]); return (r, c) => X(c) + Y(r); };
  let g = endless(); const at = names(g)(MID, MID); assert.equal(at, 'H8'); assert.equal(caro.apply(g, 0, `${MID},${MID}`).text, 'X H8');
  const seen = new Set(); for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) seen.add(names(g)(r, c)); assert.equal(seen.size, N * N, 'không có hai ô trùng tên');
  let k = 0; while (g.box[0] > 0 && k++ < 40) { g = go(caro, g, `${k % 2 ? MID : MID + 1},${g.box[0]}`); assert.equal(names(g)(MID, MID), at); }
  assert.equal(g.box[0], 0); assert.ok(size(g)[0] <= N);
});
test('K7: vẫn 5 quân liền là thắng, luật chặn hai đầu vẫn chạy', () => {
  const five = ['49,45', '45,45', '49,46', '45,47', '49,47', '45,49', '49,48', '45,51', '49,49'];
  assert.deepEqual(caro.end(go(caro, endless(), ...five)), { winner: 0, reason: 'five' });
  const both = ['49,45', '49,44', '49,46', '49,50', '49,47', '45,49', '49,48', '45,51', '49,49'];
  assert.equal(caro.end(go(caro, endless({ block: true }), ...both)), null); assert.equal(caro.end(go(caro, endless({ block: false }), ...both)).winner, 0);
});
test('K7: dữ liệu gửi đi gọn', () => {
  let s = createGame({ seats: ['a', 'b'], kind: 'caro', opts: { mode: 'endless' } }); s = submit(s, 'a', { kind: 'move', key: '49,42' });
  assert.ok(JSON.stringify(privateFor(s, 'b')).length < 600); assert.ok(JSON.stringify(s.g).length < 600);
});

test('K8: đủ 3 quân thì phải dời một quân của mình tới ô trống bất kỳ', () => {
  const g = go(caro, caro.create({ mode: 'shift' }), '0,0', '0,1', '1,1', '2,2', '1,2', '1,0');
  const ms = caro.moves(g, 0); assert.equal(ms.length, 9); assert.deepEqual([...new Set(ms.map((m) => m.from))].sort(), [0, 4, 5]); assert.deepEqual([...new Set(ms.map((m) => m.to))].sort(), [2, 6, 7]);
  const r = caro.apply(g, 0, '0,0>2,0'); assert.equal(r.g.cells[0], null); assert.equal(r.g.cells[6], 0); assert.equal(r.text, 'X A3-A1');
  assert.throws(() => caro.apply(g, 0, '0,1>2,0'), 'không dời quân của đối thủ'); assert.throws(() => caro.apply(g, 0, '2,0'));
});
test('K8: 3 quân thẳng hàng thì thắng, lặp thế 3 lần thì hòa', () => {
  let g = go(caro, caro.create({ mode: 'shift' }), '0,0', '1,0', '0,1', '1,1', '2,0', '2,2');
  assert.deepEqual(caro.end(go(caro, g, '2,0>0,2')), { winner: 0, reason: 'five' });
  for (let k = 0; k < 2; k++) { assert.equal(caro.end(g), null); g = go(caro, g, '2,0>2,1', '2,2>1,2'.replace('1,2', '0,2'), '2,1>2,0', '0,2>2,2'); }
  assert.deepEqual(caro.end(g), { winner: null, reason: 'repeat' });
});
test('K9: hai bên cùng nhìn một hướng', () => { for (const [mode] of caro.MODES) assert.ok(caro.view(caro.create({ mode })).noflip, mode); assert.ok(drop.view(drop.create()).noflip); });

test('TQ1-TQ2: bàn 9x7, quân rơi xuống ô trống thấp nhất của cột, cột đầy thì không thả được', () => {
  let g = drop.create(); assert.deepEqual([g.w, g.h, g.k], [9, 7, 5]); assert.deepEqual(['w', 'h', 'k'].map((x) => drop.create({ mode: 'four' })[x]), [7, 6, 4]);
  g = go(drop, g, '3', '3'); assert.equal(g.cells[6 * 9 + 3], 0); assert.equal(g.cells[5 * 9 + 3], 1);
  g = go(drop, g, '3', '3', '3', '3', '3'); assert.ok(!drop.moves(g, g.turn).some((m) => m.key === '3')); assert.throws(() => go(drop, g, '3'));
});
test('TQ3: 5 quân liền ngang, dọc hoặc xéo thì thắng, 4 quân thì chưa', () => {
  assert.equal(drop.end(go(drop, drop.create(), '0', '0', '1', '1', '2', '2', '3')), null);
  assert.deepEqual(drop.end(go(drop, drop.create(), '0', '0', '1', '1', '2', '2', '3', '3', '4')), { winner: 0, reason: 'five' });
  assert.equal(drop.end(go(drop, drop.create(), '0', '1', '0', '1', '0', '1', '0', '1', '0')).winner, 0);
  const put = (dir) => { const g = drop.create(); for (let k = 0; k < 5; k++) g.cells[(6 - k) * 9 + (dir > 0 ? k : 8 - k)] = 1; g.cells[2 * 9 + (dir > 0 ? 4 : 4)] = null; for (let r = 3; r < 7; r++) g.cells[r * 9 + 4] ??= 0; return { ...g, turn: 1 }; };
  for (const d of [1, -1]) assert.equal(drop.end(go(drop, put(d), '4')).winner, 1, `xéo ${d}`);
  assert.equal(drop.end(go(drop, drop.create({ mode: 'four' }), '0', '0', '1', '1', '2', '2', '3')).winner, 0);
});
test('TQ4: đầy bàn mà chưa ai thắng thì hòa', () => {
  const g = drop.create(); g.cells = g.cells.map((_, i) => ((Math.floor(i / 9) >> 1) + (i % 9)) % 2); g.cells[0] = null;
  assert.deepEqual(drop.end(drop.apply({ ...g, turn: 0 }, 0, '0').g), { winner: null, reason: 'full' });
});

test('Bot: chặn và thắng đúng lúc', () => {
  const play = (kind, g, level = 'medium') => think({ kind, opts: {}, g, phase: 'play', offer: null }, g.turn, level, seeded(3), 400).key;
  assert.equal(play('drop', go(drop, drop.create(), '0', '8', '1', '8', '2', '8', '3', '7')), '4');
  assert.equal(play('drop', go(drop, drop.create(), '0', '8', '1', '8', '2', '8', '3')), '4', 'chặn');
  assert.equal(play('caro', go(caro, caro.create({ mode: 'shift' }), '0,0', '1,0', '0,1', '1,1', '2,0', '2,2')), '2,0>0,2');
  const g = go(caro, endless(), '49,45', '40,45'.replace('40', '43'), '49,46', '43,47', '49,47', '43,49', '49,48'); assert.match(play('caro', g), /^49,(44|49)$/);
});
test('Bot đấu bot: mọi kiểu mới, ba mức, ván nào cũng xong', () => {
  for (const [kind, mode] of [['caro', 'endless'], ['caro', 'shift'], ['drop', 'standard'], ['drop', 'four']]) for (const level of ['easy', 'medium', 'hard']) {
    const rng = seeded(level.length + 1); let s = createGame({ seats: ['a', 'b'], kind, opts: { mode }, rng }), k = 0;
    for (; k < 1200 && s.phase === 'play'; k++) { const side = s.g.turn; s = submit(s, s.seats[side], think(s, side, level, rng, 10), 0, rng); }
    assert.equal(s.phase, 'over', `${kind} ${mode} ${level} sau ${k} nước`);
  }
});
