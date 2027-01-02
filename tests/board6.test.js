// Cờ đam D1-D6 and cờ gánh G1-G6 (docs/board-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../js/games/board/draughts.js';
import * as gn from '../js/games/board/ganh.js';
import { createGame, submit } from '../js/games/board/engine.js';
import { think } from '../js/games/board/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const at = (r, c, n = 8) => r * n + c;
const empty = (n) => ({ cells: Array(n * n).fill(null), turn: 0, quiet: 0, last: null });
const keys = (g, s) => d.moves(g, s).map((m) => m.key).sort();

test('D1-D2: thế đầu và quân thường đi chéo lên', () => {
  const g = d.create();
  assert.equal(g.cells.filter((c) => c?.s === 0).length, 12);
  assert.ok(g.cells.every((c, i) => !c || (Math.floor(i / 8) + (i % 8)) % 2 === 1), 'quân chỉ ở ô tối');
  assert.equal(d.moves(g, 0).length, 7);
  assert.ok(d.moves(g, 0).every((m) => Math.floor(m.to / 8) === 4));
  assert.deepEqual(d.moves(g, 1), [], 'chưa tới lượt Đen');
});

test('D3: bắt buộc ăn, ăn liên tiếp, ăn lùi', () => {
  const g = empty(8);
  g.cells[at(5, 2)] = { p: 'M', s: 0 };
  g.cells[at(4, 3)] = { p: 'M', s: 1 };
  g.cells[at(2, 3)] = { p: 'M', s: 1 };
  g.cells[at(6, 7)] = { p: 'M', s: 0 };
  assert.deepEqual(keys(g, 0), ['5,2-3,4-1,2'], 'ăn được thì chỉ còn nước ăn, và phải ăn hết');
  const r = d.apply(g, 0, '5,2-3,4-1,2');
  assert.equal(r.g.cells.filter((c) => c?.s === 1).length, 0);
  const b = empty(8);
  b.cells[at(3, 2)] = { p: 'M', s: 0 };
  b.cells[at(4, 3)] = { p: 'M', s: 1 };
  assert.deepEqual(keys(b, 0), ['3,2-5,4'], 'quân thường ăn lùi được');
});

test('D4: phong vua, vua đi xa và ăn xa', () => {
  const g = empty(8);
  g.cells[at(1, 2)] = { p: 'M', s: 0 };
  g.cells[at(7, 0)] = { p: 'M', s: 1 };
  const r = d.apply(g, 0, '1,2-0,1');
  assert.equal(r.g.cells[at(0, 1)].p, 'K');
  const k = empty(8);
  k.cells[at(7, 0)] = { p: 'K', s: 0 };
  k.cells[at(3, 4)] = { p: 'M', s: 1 };
  assert.deepEqual(keys(k, 0), ['7,0-2,5', '7,0-1,6', '7,0-0,7'].sort(), 'vua nhảy qua quân xa và đáp ô bất kỳ phía sau');
});

test('D5-D6: hết nước thì thua, lâu không ăn thì hòa', () => {
  const g = empty(8);
  g.cells[at(7, 0)] = { p: 'M', s: 0 };
  g.cells[at(6, 1)] = { p: 'M', s: 0 };
  g.cells[at(0, 7)] = { p: 'M', s: 1 };
  g.turn = 1;
  g.cells[at(1, 6)] = { p: 'M', s: 0 };
  g.cells[at(2, 5)] = { p: 'M', s: 0 };
  assert.deepEqual(d.end(g), { winner: 0, reason: 'nomoves' });
  const q = { ...d.create(), quiet: 60 };
  assert.equal(d.end(q).winner, null);
});

test('G1-G2: thế đầu cờ gánh, đi theo đường kẻ', () => {
  const g = gn.create();
  assert.equal(g.cells.filter((x) => x === 0).length, 8);
  assert.equal(g.cells.filter((x) => x === 1).length, 8);
  assert.deepEqual(gn.neighbours(at(1, 2, 5)).sort((a, b) => a - b), [at(0, 2, 5), at(1, 1, 5), at(1, 3, 5), at(2, 2, 5)], 'điểm lẻ không có đường chéo');
  assert.equal(gn.neighbours(at(2, 2, 5)).length, 8);
});

test('G3-G4: gánh đổi màu 2 quân, vây đổi màu cả nhóm', () => {
  const g = empty(5);
  g.cells[at(2, 1, 5)] = 1; g.cells[at(2, 3, 5)] = 1; g.cells[at(3, 2, 5)] = 0; g.cells[at(4, 4, 5)] = 1;
  const r = gn.apply(g, 0, '3,2-2,2');
  assert.equal(r.g.cells[at(2, 1, 5)], 0);
  assert.equal(r.g.cells[at(2, 3, 5)], 0);
  assert.equal(r.g.cells[at(4, 4, 5)], 1, 'quân không bị kẹp thì giữ màu');
  const v = empty(5);
  v.cells[at(0, 0, 5)] = 1; v.cells[at(0, 1, 5)] = 0; v.cells[at(1, 1, 5)] = 0; v.cells[at(2, 0, 5)] = 0; v.cells[at(4, 4, 5)] = 1;
  const r2 = gn.apply(v, 0, '2,0-1,0');
  assert.equal(r2.g.cells[at(0, 0, 5)], 0, 'quân góc bị vây kín thì đổi màu');
});

test('G5: hết quân thì thua', () => {
  const g = empty(5);
  g.cells[at(2, 2, 5)] = 0;
  g.turn = 1;
  assert.deepEqual(gn.end(g), { winner: 0, reason: 'allTaken' });
});

test('G7: Cờ gánh đi đủ 400 nước thì hòa, trừ khi nước cuối đã phân thắng bại', () => {
  const play = (n) => { let g = gn.create(); for (let k = 0; k < n; k++) g = { ...gn.apply({ ...g, quiet: 0 }, g.turn, gn.moves({ ...g, quiet: 0 }, g.turn)[0].key).g }; return g; };
  assert.equal(play(3).plies, 3);
  const g = { ...gn.create(), plies: 399 };
  assert.equal(gn.end(g), null);
  const last = gn.apply(g, 0, gn.moves(g, 0)[0].key).g;
  assert.deepEqual(gn.end(last), { winner: null, reason: 'plies' });
  assert.deepEqual(gn.moves(last, 1), []);
  const won = { ...empty(5), plies: 400 };
  won.cells[at(2, 2, 5)] = 0;
  assert.deepEqual(gn.end(won), { winner: 0, reason: 'allTaken' });
});

test('Bot đánh với bot cờ đam và cờ gánh, ván nào cũng kết thúc', () => {
  for (const kind of ['draughts', 'ganh']) {
    for (const level of ['easy', 'medium']) {
      for (let seed = 1; seed <= 3; seed++) {
        const rng = seeded(seed);
        let s = createGame({ seats: ['a', 'b'], kind, rng });
        for (let k = 0; k < 400 && s.phase === 'play'; k++) {
          const side = s.g.turn, a = think(s, side, level, rng, 40);
          s = submit(s, s.seats[side], a, Date.now(), rng);
        }
        assert.equal(s.phase, 'over', `${kind} ${level} ${seed}`);
      }
    }
  }
});
