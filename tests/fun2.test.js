// Góc Tiệc đợt 2: Xúc xắc nói dối, Nối ô vuông, Ô ăn quan, Cờ cá ngựa (docs/fun-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';
import * as xn from '../js/games/fun/liardice.js';
import * as oq from '../js/games/fun/oanquan.js';
import * as cn from '../js/games/fun/ludo.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const fixed = (v) => () => v;
const DIE = { 3: 0.4, 6: 0.99, 1: 0 };

test('XN2-XN4: cược phải cao hơn, bắt đúng thì người cược mất 1 xúc xắc', () => {
  const g = xn.create(['a', 'b', 'c'], {}, seeded(1));
  g.dice = { a: [2, 2, 3, 4, 5], b: [2, 6, 6, 6, 1], c: [1, 1, 1, 1, 1] };
  xn.apply(g, 'a', { kind: 'bid', count: 3, face: 2 });
  assert.throws(() => xn.apply(g, 'b', { kind: 'bid', count: 3, face: 2 }), /cao hơn/);
  xn.apply(g, 'b', { kind: 'bid', count: 3, face: 6 });
  xn.apply(g, 'c', { kind: 'call' }, seeded(2));
  assert.equal(g.reveal.have, 3);
  assert.equal(g.reveal.loser, 'c', 'đủ 3 con mặt 6 thì người bắt sai');
  assert.equal(g.dice.c.length, 4);
  assert.equal(g.seats[g.turn], 'c', 'người thua mở vòng mới');
  g.dice = { a: [2, 2, 2, 2, 2], b: [3, 3, 3, 3, 3], c: [4, 4, 4, 4] };
  xn.apply(g, 'c', { kind: 'bid', count: 6, face: 5 });
  xn.apply(g, 'a', { kind: 'call' }, seeded(3));
  assert.equal(g.reveal.loser, 'c', 'không đủ thì người cược thua');
});

test('XN: xúc xắc của người khác không lộ', () => {
  const s = createGame({ seats: ['a', 'b'], kind: 'liardice', rng: seeded(4) });
  assert.equal(publicFor(s).view.dice, null);
  assert.equal(privateFor(s, 'a').view.dice.length, 5);
  assert.equal(JSON.stringify(privateFor(s, 'a').view).includes(JSON.stringify(s.g.dice.b)), false);
});

test('NO2-NO4: khép ô thì được ô và đi tiếp', () => {
  let s = createGame({ seats: ['a', 'b'], kind: 'dots', opts: { mode: '3' }, rng: seeded(1) });
  s = submit(s, 'a', { kind: 'line', line: 'h,0,0' });
  s = submit(s, 'b', { kind: 'line', line: 'v,0,0' });
  s = submit(s, 'a', { kind: 'line', line: 'h,1,0' });
  assert.equal(publicFor(s).waiting[0], 'b');
  s = submit(s, 'b', { kind: 'line', line: 'v,0,1' });
  assert.equal(s.g.scores.b, 1);
  assert.equal(publicFor(s).waiting[0], 'b', 'khép ô thì đi tiếp');
  assert.throws(() => submit(s, 'b', { kind: 'line', line: 'h,0,0' }), /chưa nối/);
});

test('OQ2-OQ4: rải, bốc ô đầy rải tiếp, cách một ô trống thì ăn', () => {
  const g = oq.create(['a', 'b']);
  const { s, took } = oq.sow(g, 1, 1);
  assert.equal(took, 6);
  assert.equal(s.score[0], 6);
  assert.deepEqual(s.stones, [1, 0, 0, 6, 6, 6, 1, 0, 6, 6, 6, 6]);
  const q = { ...oq.create(['a', 'b']), stones: [0, 0, 0, 1, 0, 0, 2, 5, 5, 5, 5, 5] };
  const r = oq.sow(q, 3, 1);
  assert.equal(r.took, 2 + oq.QUAN, 'ăn ô quan được cả quan');
  assert.equal(r.s.big[1], false);
  assert.throws(() => oq.apply(oq.create(['a', 'b']), 'a', { kind: 'sow', i: 7, dir: 1 }), /của bạn/);
});

test('OQ5-OQ6: hết dân thì rải lại từ điểm, hết quan thì kết thúc', () => {
  const g = { ...oq.create(['a', 'b']), stones: [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0], big: [false, true], score: [7, 3], turn: 1 };
  const r = oq.apply(g, 'b', { kind: 'sow', i: 7, dir: -1 });
  assert.equal(r.g.score[0], 2, 'Đỏ hết dân thì lấy 5 điểm rải lại');
  assert.deepEqual(r.g.stones.slice(1, 6), [1, 1, 1, 1, 1]);
  const e = { ...oq.create(['a', 'b']), stones: [0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3], big: [false, false], score: [20, 20] };
  assert.deepEqual(oq.end(e).winners, ['b'], 'hết quan thì ai về nhà sỏi trên ô mình');
});

test('CN2-CN5: ra 6 mới xuất ngựa, đá ngựa, cần đúng số để về đích', () => {
  const g = cn.create(['a', 'b'], { mode: '6' });
  cn.apply(g, 'a', { kind: 'roll' }, fixed(DIE[3]));
  assert.equal(g.die, null, 'không ra 6 thì không đi được, qua lượt');
  assert.equal(g.seats[g.turn], 'b');
  cn.apply(g, 'b', { kind: 'roll' }, fixed(DIE[6]));
  cn.apply(g, 'b', { kind: 'move', h: 0 });
  assert.equal(g.horses.b[0], 0);
  assert.equal(g.seats[g.turn], 'b', 'ra 6 thì đổ tiếp');
  g.horses.a[0] = 17; // CN1: a's corner 0, absolute 17; b's corner 2 starts 26 cells later, so b at progress 43 is absolute 17
  g.horses.b[1] = 40; g.die = 3;
  cn.apply(g, 'b', { kind: 'move', h: 1 });
  assert.equal(g.horses.a[0], -1, 'đá ngựa đối thủ về chuồng');
  g.turn = 0; g.horses.a[1] = cn.HOME - 2; g.die = 3;
  assert.equal(cn.movable(g, 'a').includes(1), false, 'quá đích thì không đi');
  g.die = 2;
  cn.apply(g, 'a', { kind: 'move', h: 1 });
  assert.equal(g.horses.a[1], cn.HOME);
});

test('Bot đánh với bot đợt 2: ván nào cũng kết thúc', () => {
  const runs = [['liardice', 4, {}], ['dots', 3, { mode: '4' }], ['oanquan', 2, {}], ['ludo', 4, {}], ['ludo', 2, {}]];
  for (const [kind, n, opts] of runs) {
    for (const level of ['easy', 'medium', 'hard']) {
      for (let seed = 1; seed <= 5; seed++) {
        const rng = seeded(seed * 17 + n);
        let s = createGame({ seats: Array.from({ length: n }, (_, i) => `p${i}`), kind, opts, rng });
        for (let k = 0; k < 5000 && s.phase === 'play'; k++) {
          const u = publicFor(s).waiting[0];
          const a = think(kind, privateFor(s, u).view, publicFor(s), u, level, rng);
          s = a ? submit(s, u, a, rng) : timeout(s, rng);
        }
        assert.equal(s.phase, 'over', `${kind} ${level} ${seed}`);
      }
    }
  }
});

test('CN1-CN4: bàn 52 ô, kiểu xuất quân ra 1 hoặc 6, đi 51 ô rồi vào đường về đích', () => {
  const g = cn.create(['a', 'b', 'c', 'd']);
  assert.deepEqual([0, 1, 2, 3].map((k) => cn.abs(g, g.seats[k], 0)), [51, 12, 25, 38], 'xuất phát ở ô ngay sau đầu cột về đích, cách nhau 13 ô');
  cn.apply(g, 'a', { kind: 'roll' }, fixed(DIE[1]));
  assert.deepEqual(cn.movable(g, 'a'), [0, 1, 2, 3], 'mặc định ra 1 cũng xuất được ngựa');
  assert.equal(cn.target(g, 'a', 0, 6), 0);
  const six = cn.create(['a', 'b'], { mode: '6' });
  assert.equal(cn.target(six, 'a', 0, 1), null, 'kiểu chỉ ra 6 thì ra 1 không xuất được');
  g.horses.a[1] = 51;
  assert.equal(cn.abs(g, 'a', 51), 50, 'ô cuối trên vòng là đầu cột về đích, ngay trước ô xuất phát của mình');
  assert.equal(cn.target(g, 'a', 1, 1), 52, 'đi tiếp thì vào ô số 1 của cột về đích');
  assert.equal(cn.abs(g, 'a', 52), null, 'đường về đích không chung với ai');
  assert.equal(cn.target(g, 'a', 1, 6), cn.HOME, 'đúng số thì về đích');
  g.horses.b[0] = 0; // b's start cell is absolute 12, a's progress 13 lands there
  g.horses.a[2] = 12; g.die = 1; g.turn = 0;
  cn.apply(g, 'a', { kind: 'move', h: 2 });
  assert.equal(g.horses.b[0], -1, 'dừng trên ô xuất phát của người khác cũng đá');
});

test('CN9-CN10: luật thêm không vượt ngựa và lên chuồng đúng số', () => {
  const g = cn.create(['a', 'b'], { rules: { noPass: true, exactLane: true } });
  g.horses.a[0] = 3; g.horses.b[0] = 26 - 26 + 3 + 2 - 26 + 52; // b sits two cells ahead of a on the loop
  assert.equal(cn.abs(g, 'b', g.horses.b[0]), cn.abs(g, 'a', 5));
  assert.equal(cn.target(g, 'a', 0, 4), null, 'không được vượt qua ngựa đứng trước');
  assert.equal(cn.target(g, 'a', 0, 2), 5, 'dừng đúng ô có ngựa thì vẫn đá được');
  g.horses.a[1] = 49;
  assert.equal(cn.target(g, 'a', 1, 3), null, 'lên chuồng kiểu Việt Nam: không vượt qua đầu cột');
  assert.equal(cn.target(g, 'a', 1, 2), 51, 'dừng đúng đầu cột');
  g.horses.a[1] = 51;
  assert.equal(cn.target(g, 'a', 1, 2), null, 'ô số 1 phải đổ 1');
  assert.equal(cn.target(g, 'a', 1, 1), 52);
  g.horses.a[1] = 56;
  assert.equal(cn.target(g, 'a', 1, 6), cn.HOME, 'ở ô 5 đổ 6 thì về đích');
  const plain = cn.create(['a', 'b']);
  plain.horses.a[0] = 3; plain.horses.b[0] = g.horses.b[0];
  assert.equal(cn.target(plain, 'a', 0, 4), 7, 'không bật luật thì được vượt');
});

test('CN11: kiểu 2 xúc xắc đi theo tổng, đổ đôi được xuất và đổ tiếp', () => {
  const g = cn.create(['a', 'b'], { mode: '2d' });
  const seq = (...xs) => { let i = 0; return () => (xs[i++] - 1) / 6 + 0.01; };
  cn.apply(g, 'a', { kind: 'roll' }, seq(1, 3));
  assert.equal(g.seats[g.turn], 'b', '1 và 3 không phải cặp 1-6 hay cặp trùng thì không xuất được, qua lượt');
  cn.apply(g, 'b', { kind: 'roll' }, seq(4, 4));
  assert.equal(g.die, 8);
  assert.deepEqual(cn.movable(g, 'b'), [0, 1, 2, 3], 'đổ đôi thì được xuất ngựa');
  cn.apply(g, 'b', { kind: 'move', h: 0 });
  assert.equal(g.seats[g.turn], 'b', 'đổ đôi thì đổ tiếp');
  cn.apply(g, 'b', { kind: 'roll' }, seq(2, 5));
  cn.apply(g, 'b', { kind: 'move', h: 0 });
  assert.equal(g.horses.b[0], 7, 'đi theo tổng hai con');
  g.turn = 0;
  cn.apply(g, 'a', { kind: 'roll' }, seq(6, 1));
  assert.deepEqual(cn.movable(g, 'a'), [0, 1, 2, 3], 'cặp 1-6 thì được xuất ngựa');
  cn.apply(g, 'a', { kind: 'move', h: 0 });
  assert.equal(g.seats[g.turn], 'a', 'cặp 1-6 cũng được đổ tiếp');
});

test('CN9: chặn đường bật sẵn, chặn cả trên vòng đua lẫn trong cột về đích', () => {
  assert.equal(cn.RULES.find(([k]) => k === 'noPass')[2], true);
  const g = cn.create(['a', 'b'], { rules: { noPass: true } });
  g.horses.a = [10, 13, -1, -1];
  assert.equal(cn.target(g, 'a', 0, 2), 12, 'chưa tới ngựa phía trước thì đi được');
  assert.equal(cn.target(g, 'a', 0, 3), null, 'ngựa mình đứng đó');
  assert.equal(cn.target(g, 'a', 0, 5), null, 'không vượt ngựa mình');
  g.horses.a = [10, -1, -1, -1]; g.horses.b[0] = (13 + 26) % 52;
  assert.equal(cn.target(g, 'a', 0, 5), null, 'không vượt ngựa đối thủ');
  assert.equal(cn.target(g, 'a', 0, 3), 13, 'đúng ô thì đá');
  g.horses.b[0] = -1; g.horses.a = [50, 53, -1, -1];
  assert.equal(cn.target(g, 'a', 0, 5), null, 'không vượt ngựa mình trong cột về đích');
  assert.equal(cn.target(g, 'a', 0, 2), 52);
});

test('CN9: bật chặn đường thì bot đấu bot ván nào cũng xong', () => {
  for (const mode of ['16', '6', '2d']) for (const n of [2, 4]) {
    const rng = seeded(7 + n);
    let s = createGame({ seats: ['a', 'b', 'c', 'd'].slice(0, n), kind: 'ludo', opts: { mode, rules: { noPass: true } }, rng });
    for (let i = 0; i < 20000 && s.phase === 'play'; i++) {
      const u = publicFor(s).waiting[0];
      s = submit(s, u, think('ludo', privateFor(s, u).view, publicFor(s), u, 'medium', rng), rng);
    }
    assert.equal(s.phase, 'over', `${mode} ${n} người`);
  }
});

test('CN12: 2 xúc xắc, ngựa đứng sát đích được dùng một con xúc xắc nếu tổng không vừa', () => {
  const g = cn.create(['a', 'b'], { mode: '2d' });
  g.horses.a = [56, -1, -1, -1]; g.pair = [1, 4]; g.die = 5;
  assert.equal(cn.target(g, 'a', 0, 5), cn.HOME, 'cần 1, có con 1');
  g.pair = [3, 4]; g.die = 7;
  assert.equal(cn.target(g, 'a', 0, 7), null);
  g.horses.a[0] = 52; g.pair = [2, 3]; g.die = 5;
  assert.equal(cn.target(g, 'a', 0, 5), cn.HOME, 'tổng vừa thì ưu tiên tổng');
  g.horses.a[0] = 20; g.pair = [6, 6]; g.die = 12; g.rules.noPass = true; g.horses.b[0] = -1; g.horses.a[1] = 28;
  assert.equal(cn.target(g, 'a', 0, 12), null, 'ngoài vòng đua thì chỉ đi theo tổng');
});

test('Ô ăn quan: chiếu lại nước đi từng viên khớp với kết quả, không mất sỏi giữa chừng', () => {
  const rng = seeded(4);
  let g = oq.create(['a', 'b']);
  for (let k = 0; k < 60 && !oq.end(g); k++) {
    const before = g, r = oq.timeout(g, rng); g = r.g;
    const f = oq.replay(g.last);
    assert.equal(f[0].kind, 'lift');
    const count = (x) => x.stones.reduce((a, b) => a + b, 0) + x.hand + x.score[0] + x.score[1] + x.big.filter(Boolean).length * oq.QUAN;
    const want = count({ ...before, hand: 0 });
    for (const x of f) assert.equal(count(x), want, `nước ${k}`);
    const { s } = oq.sow(before, g.last.i, g.last.dir);
    assert.deepEqual([f.at(-1).stones, f.at(-1).big, f.at(-1).score], [s.stones, s.big, s.score]);
    assert.equal(f.filter((x) => x.kind === 'drop').length >= 1, true);
    assert.equal(g.last.no, k + 1);
  }
});
