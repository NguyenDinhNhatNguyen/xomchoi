// Board games milestone 1: shared rules C1-C5, caro K1-K4, xiangqi T1-T6 (docs/board-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, submit, tick, privateFor, publicFor } from '../js/games/board/engine.js';
import * as caro from '../js/games/board/caro.js';
import * as xq from '../js/games/board/xiangqi.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const T0 = 1_000_000;

// ---------- shared ----------
test('C2: chỉ đồng hồ của bên tới lượt chạy, hết giờ thì thua', () => {
  let s = createGame({ seats: ['a', 'b'], kind: 'caro', clock: 5, now: T0 });
  assert.deepEqual(s.clock, [300000, 300000]);
  s = submit(s, 'a', { kind: 'move', key: '7,7' }, T0 + 10000);
  assert.equal(s.clock[0], 290000);
  assert.equal(s.clock[1], 300000);
  s = tick(s, T0 + 10000 + 299999);
  assert.equal(s.phase, 'play');
  s = tick(s, T0 + 10000 + 300001);
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.result, { winner: 'a', reason: 'time' });
});

test('C2: không giới hạn thì không bao giờ hết giờ', () => {
  let s = createGame({ seats: ['a', 'b'], kind: 'caro', clock: 0, now: T0 });
  s = tick(s, T0 + 1e9);
  assert.equal(s.phase, 'play');
});

test('C3: đầu hàng lúc nào cũng được, kể cả không phải lượt mình', () => {
  let s = createGame({ seats: ['a', 'b'], kind: 'caro', clock: 0, now: T0 });
  s = submit(s, 'b', { kind: 'resign' }, T0);
  assert.deepEqual(s.result, { winner: 'a', reason: 'resign' });
});

test('C3: xin hòa khi tới lượt, bên kia đồng ý thì hòa, đi nước thì lời xin hết hiệu lực', () => {
  let s = createGame({ seats: ['a', 'b'], kind: 'caro', clock: 0, now: T0 });
  assert.throws(() => submit(s, 'b', { kind: 'offer' }, T0));
  s = submit(s, 'a', { kind: 'offer' }, T0);
  assert.equal(s.offer, 0);
  assert.throws(() => submit(s, 'a', { kind: 'accept' }, T0));
  const declined = submit(s, 'b', { kind: 'decline' }, T0);
  assert.equal(declined.offer, null);
  const moved = submit(s, 'a', { kind: 'move', key: '0,0' }, T0);
  assert.equal(moved.offer, null);
  s = submit(s, 'b', { kind: 'accept' }, T0);
  assert.deepEqual(s.result, { winner: null, reason: 'agreed' });
});

test('C1: người xem và bên không tới lượt không đi được', () => {
  const s = createGame({ seats: ['a', 'b'], kind: 'caro', clock: 0, now: T0 });
  assert.throws(() => submit(s, 'c', { kind: 'move', key: '0,0' }, T0));
  assert.throws(() => submit(s, 'b', { kind: 'move', key: '0,0' }, T0));
  assert.throws(() => submit(s, 'a', { kind: 'move', key: '99,99' }, T0));
  assert.equal(privateFor(s, 'c'), null);
  assert.ok(privateFor(s, 'a').moves.length > 0);
  assert.equal(privateFor(s, 'b').moves.length, 0);
});

test('C4: bảng công khai có bàn cờ, lượt đi và đồng hồ', () => {
  const s = createGame({ seats: ['a', 'b'], kind: 'xiangqi', clock: 10, now: T0 });
  const p = publicFor(s);
  assert.equal(p.board.cells.length, 90);
  assert.deepEqual(p.toMove, [0]);
  assert.deepEqual(p.clock, [600000, 600000]);
});

// ---------- caro ----------
const caroAt = (moves, opts = {}) => {
  let g = caro.create(opts);
  for (const key of moves) g = caro.apply(g, g.turn, key).g;
  return g;
};

test('K2: 5 quân liền hàng ngang thắng, 6 quân cũng thắng', () => {
  const five = caroAt(['7,3', '0,0', '7,4', '0,2', '7,5', '0,4', '7,6', '0,6', '7,7']);
  assert.deepEqual(caro.end(five), { winner: 0, reason: 'five' });
  const six = caroAt(['7,3', '0,0', '7,4', '0,2', '7,6', '0,4', '7,7', '0,6', '7,8', '0,8', '7,5']);
  assert.deepEqual(caro.end(six), { winner: 0, reason: 'five' });
});

test('K2: chéo và dọc cũng tính', () => {
  const diag = caroAt(['1,1', '0,5', '2,2', '0,7', '3,3', '0,9', '4,4', '0,11', '5,5']);
  assert.equal(caro.end(diag)?.winner, 0);
  const col = caroAt(['14,0', '5,5', '0,0', '6,5', '1,0', '7,5', '2,0', '8,5', '13,13', '9,5']);
  assert.equal(caro.end(col)?.winner, 1);
});

test('K3: bị chặn hai đầu thì không thắng, tắt luật thì thắng, mép bàn không tính là chặn', () => {
  const moves = ['7,3', '7,2', '7,4', '7,8', '7,5', '0,0', '7,6', '0,2', '7,7'];
  assert.equal(caro.end(caroAt(moves)), null);
  assert.equal(caro.end(caroAt(moves, { block: false }))?.winner, 0);
  const edge = caroAt(['7,0', '7,5', '7,1', '0,9', '7,2', '0,11', '7,3', '0,13', '7,4']);
  assert.equal(caro.end(edge)?.winner, 0);
});

test('K1/K4: ô đã có quân không đặt được, bàn đầy thì hòa', () => {
  const g = caroAt(['0,0']);
  assert.ok(!caro.moves(g, 1).some((m) => m.key === '0,0'));
  assert.throws(() => caro.apply(g, 1, '0,0'));
  let small = caro.create({ size: 3 });
  for (const key of ['0,0', '0,1', '0,2', '1,0', '1,1', '1,2', '2,0', '2,1', '2,2']) small = caro.apply(small, small.turn, key).g;
  assert.deepEqual(caro.end(small), { winner: null, reason: 'full' });
});

// ---------- xiangqi ----------
function perft(g, d) {
  if (d === 0) return 1;
  let n = 0;
  for (const m of xq.moves(g, g.turn)) n += perft(xq.apply(g, g.turn, m.key).g, d - 1);
  return n;
}

test('T1-T3: số nước đi từ thế mở đầu, độ sâu 1-3 là 44, 1920, 79666', () => {
  // Published xiangqi perft numbers for the start position.
  const g = xq.create();
  assert.equal(perft(g, 1), 44);
  assert.equal(perft(g, 2), 1920);
  assert.equal(perft(g, 3), 79666);
});

const keysFrom = (g, from) => xq.moves(g, g.turn).filter((m) => m.from === from).map((m) => m.to).sort((a, b) => a - b);
const at = (x, y) => y * 9 + x;

test('T2: không được đi quân chắn cuối cùng giữa hai Tướng', () => {
  // Black king (4,0), red king (4,9), a red cannon (4,5) is the only piece between them (no screen, so no check).
  const g = xq.parse(['4k4', '9', '9', '9', '9', '4C4', '9', '9', '9', '4K4'], 0);
  assert.deepEqual(keysFrom(g, at(4, 5)), [at(4, 1), at(4, 2), at(4, 3), at(4, 4), at(4, 6), at(4, 7), at(4, 8)]);
});

test('T1: Pháo ăn phải nhảy qua đúng một quân, Mã bị cản chân, Tượng không qua sông', () => {
  const cannon = xq.parse(['3k5', '9', '9', '9', '4p4', '4P4', '9', '9', '9', '4CK3'], 0);
  // Cannon e1 (4,9): pawn e5 (4,5) is the screen, black pawn e6 (4,4) is beyond it.
  assert.ok(keysFrom(cannon, at(4, 9)).includes(at(4, 4)));
  assert.ok(!keysFrom(cannon, at(4, 9)).includes(at(4, 5)));
  const horse = xq.parse(['5k3', '9', '9', '9', '9', '9', '9', '3K5', '4P4', '4H4'], 0);
  // Horse e1 (4,9) with its forward leg (4,8) blocked: no jumps to (3,7) or (5,7).
  const hm = keysFrom(horse, at(4, 9));
  assert.ok(!hm.includes(at(3, 7)) && !hm.includes(at(5, 7)));
  assert.ok(hm.includes(at(2, 8)) && hm.includes(at(6, 8)));
  const eleph = xq.parse(['3k5', '9', '9', '9', '9', '2E6', '9', '9', '9', '5K3'], 0);
  // Red elephant on its own river bank (2,5) can only go back to (0,7) or (4,7).
  assert.deepEqual(keysFrom(eleph, at(2, 5)), [at(0, 7), at(4, 7)]);
});

test('T1: Tốt chưa qua sông chỉ đi thẳng, qua sông được đi ngang', () => {
  const g = xq.parse(['3k5', '9', '9', '9', '4P4', '9', '2P6', '9', '9', '5K3'], 0);
  assert.deepEqual(keysFrom(g, at(2, 6)), [at(2, 5)]);
  assert.deepEqual(keysFrom(g, at(4, 4)), [at(4, 3), at(3, 4), at(5, 4)].sort((a, b) => a - b));
});

test('T4: bị chiếu hết thì thua, hết nước đi mà không bị chiếu cũng thua', () => {
  // Two red rooks mate the black king on the back rank.
  const mate = xq.parse(['3k5', 'R8', '9', '9', '9', '9', '9', '9', '9', '4K3R'], 0);
  const after = xq.apply(mate, 0, xq.moves(mate, 0).find((m) => m.from === at(8, 9) && m.to === at(8, 0)).key).g;
  assert.deepEqual(xq.end(after), { winner: 0, reason: 'mate' });
  // Black king d10 boxed in by a red pawn and the facing rule, not in check: black has no move and loses.
  const stale = xq.parse(['3k5', '4P4', '9', '9', '9', '9', '9', '9', '9', '5K3'], 1);
  assert.equal(xq.moves(stale, 1).length, 0);
  assert.deepEqual(xq.end(stale), { winner: 0, reason: 'mate' });
});

test('T5: lặp thế cờ 3 lần thì hòa, bên chiếu mãi thì thua', () => {
  let g = xq.parse(['4k4', '9', '9', '9', '9', '9', '9', '9', '9', 'R4K3'], 0);
  const shuffle = ['0,9-0,8', '4,0-3,0', '0,8-0,9', '3,0-4,0'];
  for (let i = 0; i < 2; i++) for (const k of shuffle) g = xq.apply(g, g.turn, k).g;
  assert.deepEqual(xq.end(g), { winner: null, reason: 'repeat' });
  // Red rook checks from the side every move, black king steps back and forth.
  let c = xq.parse(['9', '3k5', '9', '9', '9', '9', '9', '9', '9', '5K2R'], 0);
  c = xq.apply(c, 0, '8,9-8,1').g;
  const chase = ['3,1-3,0', '8,1-8,0', '3,0-3,1', '8,0-8,1'];
  for (let i = 0; i < 2; i++) for (const k of chase) c = xq.apply(c, c.turn, k).g;
  assert.deepEqual(xq.end(c), { winner: 1, reason: 'perpetual' });
});

test('T6: 120 nước liền không ăn quân thì hòa', () => {
  let g = xq.create();
  g = { ...g, quiet: 119 };
  g = xq.apply(g, 0, xq.moves(g, 0).find((m) => !m.cap).key).g;
  assert.deepEqual(xq.end(g), { winner: null, reason: 'quiet' });
});

test('Máy tự đánh ngẫu nhiên: cờ tướng và caro ván nào cũng kết thúc, mọi nước đều hợp lệ', () => {
  const rng = seeded(7);
  for (const [v, games] of [[xq, 40], [caro, 40]]) {
    for (let i = 0; i < games; i++) {
      let g = v.create({}, rng), k = 0;
      while (!v.end(g) && k++ < 2000) {
        const ms = v.moves(g, g.turn);
        assert.ok(ms.length > 0);
        g = v.apply(g, g.turn, ms[Math.floor(rng() * ms.length)].key).g;
      }
      assert.ok(v.end(g), `${v.id} game did not end`);
    }
  }
});
