// Bài lá đợt 3: Triều đình (TD), Thư tay (TT), Mâm cỗ Tết (MC) in docs/deck-rules.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/deck/engine.js';
import { think } from '../js/games/deck/bot.js';
import * as td from '../js/games/deck/court.js';
import * as tt from '../js/games/deck/letter.js';
import * as mc from '../js/games/deck/feast.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const pts = (seats, n = 1000) => Object.fromEntries(seats.map((u) => [u, n]));
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const court = (hands) => { const g = td.create(Object.keys(hands), {}, seeded(1)); for (const [u, rs] of Object.entries(hands)) g.hands[u] = rs.map((r) => ({ r })); return g; };

test('TD2-TD4: làm ruộng, thu thuế khi không ai bắt', () => {
  const g = court({ a: ['thue', 'y'], b: ['su', 'su'], c: ['tuong', 'khach'] });
  td.apply(g, 'a', { kind: 'act', act: 'farm' });
  assert.equal(g.coins.a, 3);
  td.apply(g, 'b', { kind: 'act', act: 'thue' });
  assert.deepEqual(td.waitingOn(g).sort(), ['a', 'c']);
  td.apply(g, 'a', { kind: 'pass' }); td.apply(g, 'c', { kind: 'pass' });
  assert.deepEqual(g.coins, { a: 2, b: 4, c: 1 }, 'mỗi người khác nộp 1 lượng');
});

test('TD3: có từ 9 lượng thì phải dâng sớ, dâng sớ không chặn được', () => {
  const g = court({ a: ['thue', 'y'], b: ['su', 'tuong'] });
  g.coins.a = 9;
  assert.throws(() => td.apply(g, 'a', { kind: 'act', act: 'farm' }), /dâng sớ/);
  td.apply(g, 'a', { kind: 'act', act: 'petition', target: 'b' });
  assert.equal(g.phase, 'lose');
  td.apply(g, 'b', { kind: 'lose', i: 1 });
  assert.deepEqual(td.live(g, 'b').map((c) => c.r), ['su']);
  assert.equal(g.coins.a, 3);
});

test('TD6: bắt trúng khai gian thì người khai mất vai, bắt sai thì người bắt mất vai', () => {
  const g = court({ a: ['su', 'y'], b: ['thue', 'tuong'], c: ['khach', 'khach'] });
  td.apply(g, 'a', { kind: 'act', act: 'thue' }); // a has no Quan thuế
  td.apply(g, 'b', { kind: 'challenge' });
  assert.equal(g.shown.truth, false);
  assert.equal(g.loser, 'a');
  td.apply(g, 'a', { kind: 'lose', i: 0 });
  assert.equal(g.coins.a, 2, 'lệnh bị hủy');
  assert.equal(g.seats[g.turn], 'b');
  td.apply(g, 'b', { kind: 'act', act: 'tuong', target: 'c' });
  td.apply(g, 'c', { kind: 'challenge' });
  assert.equal(g.shown.truth, true);
  td.apply(g, 'c', { kind: 'lose', i: 0 });
  assert.equal(td.live(g, 'b').length, 2, 'lá đã lộ được thay bằng lá mới');
  assert.deepEqual([g.coins.b, g.coins.c], [4, 1]);
});

test('TD4-TD6: ám sát bị Thái y chặn, chặn gian thì mất cả hai vai', () => {
  const g = court({ a: ['khach', 'thue'], b: ['y', 'su'], c: ['tuong', 'su'] });
  g.coins.a = 6;
  td.apply(g, 'a', { kind: 'act', act: 'khach', target: 'b' });
  td.apply(g, 'b', { kind: 'pass' }); td.apply(g, 'c', { kind: 'pass' });
  assert.equal(g.phase, 'block');
  td.apply(g, 'b', { kind: 'block' });
  td.apply(g, 'a', { kind: 'pass' }); td.apply(g, 'c', { kind: 'pass' });
  assert.equal(td.live(g, 'b').length, 2);
  assert.equal(g.coins.a, 3, 'tiền đã trả không lấy lại');
  const h = court({ a: ['khach', 'thue'], b: ['su', 'tuong'], c: ['y', 'y'] });
  h.coins.a = 3;
  td.apply(h, 'a', { kind: 'act', act: 'khach', target: 'b' });
  td.apply(h, 'b', { kind: 'pass' }); td.apply(h, 'c', { kind: 'pass' });
  td.apply(h, 'b', { kind: 'block' });
  td.apply(h, 'a', { kind: 'challenge' });
  td.apply(h, 'b', { kind: 'lose', i: 0 });
  assert.equal(td.live(h, 'b').length, 0, 'mất một vai vì chặn gian, một vai vì bị ám sát');
});

test('TD: vai úp của người khác không lộ', () => {
  const s = createGame({ seats: ['a', 'b', 'c'], kind: 'court', points: pts(['a', 'b', 'c']), rng: seeded(4) });
  assert.equal(publicFor(s).view.mine, null);
  assert.equal(JSON.stringify(privateFor(s, 'b').view).includes(JSON.stringify(s.g.hands.a)), false);
});

const letter = (hands, deck, seats = Object.keys(hands)) => {
  const g = tt.create(seats, {}, seeded(2));
  Object.assign(g, { hands: structuredClone(hands), deck: [...deck], turn: 0, out: [], safe: [], played: Object.fromEntries(seats.map((u) => [u, []])) });
  return g;
};

test('TT2-TT4: Mõ làng đoán trúng thì loại, Võ sĩ lá nhỏ hơn bị loại', () => {
  const g = letter({ a: [1, 3], b: [6], c: [6] }, [5, 5, 4]);
  tt.apply(g, 'a', { kind: 'play', i: 0, target: 'b', guess: 6 });
  assert.deepEqual(g.out, ['b']);
  assert.equal(g.seats[g.turn], 'c');
  tt.apply(g, 'c', { kind: 'play', i: 1, target: 'a' }); // c holds 6 and draws 4, duels a's 3
  assert.deepEqual(g.out.sort(), ['a', 'b']);
  assert.equal(tt.end(g).winner, 'c');
});

test('TT5: Lính canh không bị chọn, Hoàng tử bị đoán trúng thì chỉ thay lá', () => {
  const g = letter({ a: [5, 2], b: [1], c: [7] }, [3, 3, 4]);
  tt.apply(g, 'a', { kind: 'play', i: 0 });
  assert.deepEqual(tt.choosable(g, 'b'), ['c']);
  tt.apply(g, 'b', { kind: 'play', i: 0, target: 'c', guess: 7 });
  assert.equal(g.out.includes('c'), false);
  assert.deepEqual(g.played.c, [7]);
  assert.equal(g.hands.c.length, 2, 'c rút lá mới rồi tới lượt rút thêm');
});

test('TT7-TT8: Mật thư đánh ra thì bị loại, hết chồng thì lá lớn nhất thắng', () => {
  const g = letter({ a: [8, 2], b: [3] }, [6]);
  tt.apply(g, 'a', { kind: 'play', i: 0 });
  assert.deepEqual(g.out, ['a']);
  const h = letter({ a: [5, 2], b: [6] }, []);
  tt.apply(h, 'a', { kind: 'play', i: 0 });
  assert.equal(h.over, true);
  assert.deepEqual(tt.winners(h), ['b']);
});

test('MC4-MC5: điểm món ăn', () => {
  assert.equal(mc.roundScore(['chung', 'chung', 'chung', 'chung'], false), 10, 'bộ 3 bánh chưng 10 điểm, lẻ không tính');
  assert.equal(mc.roundScore(['gio', 'gio', 'gio'], false), 7);
  assert.equal(mc.roundScore(['gio', 'gio', 'gio', 'gio'], false), 3, 'ăn nhiều giò thì ngán');
  assert.equal(mc.roundScore(['nem', 'nem', 'nem'], false), 7);
  assert.equal(mc.roundScore(['thit', 'thit', 'dua'], false), 7);
  assert.equal(mc.roundScore(['xoi', 'xoi'], false), 6);
  assert.equal(mc.roundScore(['xoi', 'xoi'], true), 2);
  assert.equal(mc.roundScore(['lx1', 'lx3'], false), 4);
  assert.deepEqual([0, 1, 2, 3, 4, 7].map(mc.mutScore), [0, 1, 3, 6, 10, 15]);
});

test('MC2-MC3: chọn cùng lúc, chuyền bài, 3 vòng', () => {
  let s = createGame({ seats: ['a', 'b', 'c'], kind: 'feast', points: pts(['a', 'b', 'c']), rng: seeded(7) });
  const bHand = [...s.g.hands.b];
  s = submit(s, 'a', { kind: 'pick', i: 0 });
  assert.equal(publicFor(s).view.table.a.length, 0, 'chưa lật khi còn người chưa chọn');
  s = submit(s, 'b', { kind: 'pick', i: 0 });
  s = submit(s, 'c', { kind: 'pick', i: 0 });
  assert.deepEqual(s.g.hands.c, bHand.slice(1), 'vòng 1 chuyền sang người kế tiếp');
  while (s.phase === 'play') s = timeout(s);
  assert.equal(s.g.round, 3);
  assert.equal(s.g.history.length, 3);
  assert.equal(sum(s.points), 3000);
});

test('Bot đánh với bot đợt 3: ván nào cũng kết thúc, tổng điểm giữ nguyên', () => {
  const runs = [['court', 2], ['court', 5], ['letter', 2], ['letter', 5], ['feast', 4], ['feast', 6]];
  for (const [kind, n] of runs) {
    for (const level of ['easy', 'medium', 'hard']) {
      for (let seed = 1; seed <= 5; seed++) {
        const rng = seeded(seed * 13 + n), seats = Array.from({ length: n }, (_, i) => `p${i}`);
        let s = createGame({ seats, kind, points: pts(seats), rng });
        for (let k = 0; k < 4000 && s.phase === 'play'; k++) {
          const u = publicFor(s).waiting[0];
          const a = think(kind, privateFor(s, u).view, publicFor(s).view, u, level, rng);
          s = a ? submit(s, u, a, rng) : timeout(s, rng);
        }
        assert.equal(s.phase, 'over', `${kind} ${n} ${level} ${seed}`);
        assert.equal(sum(s.points), n * 1000);
      }
    }
  }
});
