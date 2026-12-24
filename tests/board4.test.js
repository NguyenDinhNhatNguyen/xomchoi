// Board games milestone 4: cờ vây G1-G7 (docs/board-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as go from '../js/games/board/go.js';
import { createGame, submit } from '../js/games/board/engine.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const keys = (g, s = g.turn) => go.moves(g, s).map((m) => m.key);
const run = (g, list) => list.reduce((x, k) => go.apply(x, x.turn, k).g, g);
const E9 = '.........';
// rows from the top, X black, O white
const board = (rows, turn = 0) => go.parse(rows, turn);

test('G1: bàn 9, 13, 19, trống, Đen đi trước, có nước bỏ lượt', () => {
  for (const n of [9, 13, 19]) {
    const g = go.create({ mode: String(n) });
    assert.equal(g.cells.length, n * n);
    assert.ok(g.cells.every((c) => c == null));
    assert.deepEqual(go.toMove(g), [0]);
    assert.equal(keys(g).length, n * n + 1);
    assert.ok(keys(g).includes('pass'));
  }
  assert.equal(go.create({}).cells.length, 81);
});

test('G2: ăn một quân ở góc và ăn cả nhóm', () => {
  const g = board(['O........', 'X........', E9, E9, E9, E9, E9, E9, E9]);
  const r = go.apply(g, 0, '1,0');
  assert.equal(r.g.cells[0], null);
  assert.equal(r.cap, true);
  const g2 = board(['OO.......', 'XX.......', E9, E9, E9, E9, E9, E9, E9]);
  const r2 = go.apply(g2, 0, '2,0');
  assert.equal(r2.g.cells[0], null);
  assert.equal(r2.g.cells[1], null);
  assert.match(r2.text, /ăn 2 quân/);
});

test('G3: không tự sát, trừ khi ăn được quân địch', () => {
  const g = board(['.O.......', 'O........', E9, E9, E9, E9, E9, E9, E9]);
  assert.ok(!keys(g).includes('0,0'), 'đặt vào góc bị vây là tự sát');
  const g2 = board(['.OX......', 'OX.......', 'X........', E9, E9, E9, E9, E9, E9]);
  assert.ok(keys(g2).includes('0,0'), 'đặt vào góc mà ăn được hai quân trắng thì hợp lệ');
});

test('G4: cướp cờ: không ăn lại ngay được, đi chỗ khác rồi mới ăn lại', () => {
  const g = board(['..XO.....', '.XO.O....', '..XO.....', E9, E9, E9, E9, E9, E9], 0);
  const r = go.apply(g, 0, '3,1'); // black captures white (2,1)
  assert.equal(r.g.cells[1 * 9 + 2], null);
  assert.ok(!keys(r.g, 1).includes('2,1'), 'trắng không ăn lại ngay');
  const later = run(r.g, ['8,8', '8,7']);
  assert.ok(keys(later, 1).includes('2,1'), 'đi chỗ khác rồi thì ăn lại được');
});

test('G5: hai bên bỏ lượt liền nhau thì sang đếm điểm, đồng hồ dừng', () => {
  const g = run(go.create({ mode: '9' }), ['4,4', 'pass', 'pass']);
  assert.equal(g.phase, 'score');
  assert.deepEqual(go.toMove(g), [0, 1]);
  const g2 = run(go.create({ mode: '9' }), ['pass', '4,4', 'pass']);
  assert.equal(g2.phase, 'play');
  let s = createGame({ seats: ['a', 'b'], kind: 'go', opts: { mode: '9' }, clock: 5, now: 0 });
  s = submit(s, 'a', { kind: 'move', key: 'pass' }, 1000);
  s = submit(s, 'b', { kind: 'move', key: 'pass' }, 2000);
  const left = [...s.clock];
  s = submit(s, 'a', { kind: 'move', key: 'agree' }, 60000);
  assert.deepEqual(s.clock, left, 'lúc đếm điểm đồng hồ không chạy');
});

test('G6/G7: đánh dấu cả nhóm chết, đổi dấu thì phải đồng ý lại, đánh tiếp thì bỏ dấu, hai bên đồng ý thì tính điểm', () => {
  // black wall at x=4, white wall at x=5, a white pair inside black's area at (1,1),(1,2)
  const rows = Array.from({ length: 9 }, (_, y) => (y === 1 || y === 2 ? '.O..XO...' : '....XO...'));
  let g = run(board(rows), ['pass', 'pass']);
  assert.equal(g.phase, 'score');
  g = go.apply(g, 0, 'agree').g;
  g = go.apply(g, 1, 'd1,1').g;
  assert.ok(g.dead.includes(1 * 9 + 1) && g.dead.includes(2 * 9 + 1), 'cả nhóm bị đánh dấu');
  assert.deepEqual(g.agree, [false, false], 'đổi dấu thì bỏ đồng ý');
  const back = go.apply(g, 1, 'resume').g;
  assert.equal(back.phase, 'play');
  assert.deepEqual(back.dead, []);
  g = go.apply(g, 0, 'agree').g;
  assert.equal(go.end(g), null);
  const r = go.apply(g, 1, 'agree');
  // black: 9 wall + 36 area = 45 ; white: 9 wall + 27 area = 36 + 7.5 = 43.5
  assert.deepEqual(go.score(r.g), [45, 43.5]);
  assert.deepEqual(go.end(r.g), { winner: 0, reason: 'score' });
  assert.match(r.text, /45/);
});

test('G7: không đánh dấu quân chết thì vùng có quân hai màu không ai được', () => {
  const rows = Array.from({ length: 9 }, (_, y) => (y === 1 ? '.O..XO...' : '....XO...'));
  const g = board(rows);
  // the region left of the black wall touches the white stone, so nobody owns it; white gets its stone
  assert.deepEqual(go.score(g), [9, 9 + 1 + 27 + 7.5]);
});

test('Máy tự đánh ngẫu nhiên trên bàn 9x9: ván nào cũng kết thúc', () => {
  const rng = seeded(31);
  for (let i = 0; i < 20; i++) {
    let g = go.create({ mode: '9' }), k = 0;
    while (!go.end(g) && k++ < 2000) {
      const side = g.phase === 'score' && g.agree[0] ? 1 : go.toMove(g)[0];
      const ms = go.moves(g, side);
      const pick = g.phase === 'score' ? ms.find((m) => m.key === 'agree') : rng() < 0.05 ? ms.find((m) => m.key === 'pass') : ms[Math.floor(rng() * ms.length)];
      g = go.apply(g, side, pick.key).g;
    }
    assert.ok(go.end(g), 'game did not end');
  }
});

test('K6: caro 3x3, 3 quân liền là thắng; K5 chỉ đổi cách vẽ', async () => {
  const caro = await import('../js/games/board/caro.js');
  let g = caro.create({ mode: 'three' });
  assert.equal(g.n, 3);
  for (const [s, k] of [[0, '0,0'], [1, '1,0'], [0, '0,1'], [1, '1,1'], [0, '0,2']]) g = caro.apply(g, s, k).g;
  assert.deepEqual(caro.end(g), { winner: 0, reason: 'five' }, 'X đủ 3 quân hàng trên cùng thì thắng');
  assert.equal(caro.view(caro.create({ mode: 'cross' })).grid, 'go', 'đánh ở giao điểm');
  assert.equal(caro.view(caro.create({})).grid, 'squares', 'mặc định vẫn đánh trong ô');
});

test('G8, G9: cờ vây chấp quân và điểm bù', async () => {
  const go = await import('../js/games/board/go.js');
  const g = go.create({ mode: '19', opt: { handicap: '4', komi: '0.5' } });
  assert.equal(g.cells.filter((c) => c?.s === 0).length, 4, '4 quân Đen đặt sẵn');
  assert.equal(g.turn, 1, 'chấp quân thì Trắng đi trước');
  assert.equal(g.komi, 0.5);
  const plain = go.create({ mode: '9' });
  assert.equal(plain.komi, 7.5, 'mặc định vẫn bù 7,5');
  assert.equal(plain.turn, 0);
});

test('X12, V12: chấp quân cờ tướng và cờ vua', async () => {
  const xq = await import('../js/games/board/xiangqi.js');
  const ch = await import('../js/games/board/chess.js');
  const red = (g) => g.cells.filter((c) => c?.s === 0).length;
  assert.equal(red(xq.create({})), 16);
  assert.equal(red(xq.create({ opt: { odds: 'rh' } })), 14, 'chấp Xe và Mã');
  assert.equal(red(ch.create({ opt: { odds: 'q' } })), 15, 'chấp Hậu');
  assert.equal(ch.create({ opt: { odds: 'r' } }).castle[0][1], null, 'chấp Xe cánh Hậu thì mất quyền nhập thành cánh Hậu');
});
