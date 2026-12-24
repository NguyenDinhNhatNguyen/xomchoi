// Tỷ phú đất Việt, TP1-TP21 in docs/fun-rules.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as tp from '../js/games/fun/estate.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
// An rng that rolls the given dice in order: dice(3, 4) rolls a 3 then a 4.
const dice = (...d) => { const q = [...d]; return () => (q.shift() - 1) / 6 + 0.01; };
// most tests use base prices; TP19 checks the hot lands on their own
const game = (seats = ['a', 'b']) => { const g = tp.create(seats, {}, seeded(1)); g.hot = []; return g; };
const total = (g) => Object.values(g.cash).reduce((x, y) => x + y, 0) + g.bank;

test('TP1-TP2: bàn 40 ô, 24 đất trong 8 nhóm 3 ô, mỗi người 1500', () => {
  assert.equal(tp.BOARD.length, 40);
  const lands = tp.BOARD.filter((c) => c.type === 'land');
  assert.equal(lands.length, 24);
  for (let gr = 0; gr < 8; gr++) assert.equal(lands.filter((c) => c.group === gr).length, 3);
  assert.deepEqual([0, 10, 20, 30].map((i) => tp.BOARD[i].type), ['go', 'jail', 'free', 'airport']);
  assert.equal(tp.BOARD.filter((c) => c.type === 'card').length, 4);
  const g = game();
  assert.deepEqual(g.cash, { a: 1500, b: 1500 });
  assert.equal(tp.waitingOn(g)[0], 'a');
});

test('TP2-TP3: đi qua Xuất phát được 200, đôi 3 lần thì vào Kẹt xe', () => {
  let g = game();
  g.pos.a = 36;
  tp.apply(g, 'a', { kind: 'roll' }, dice(3, 4));
  assert.equal(g.pos.a, 3);
  assert.equal(g.cash.a, 1700);
  assert.equal(g.phase, 'buy');
  g = game();
  g.doubles = 2;
  tp.apply(g, 'a', { kind: 'roll' }, dice(1, 1));
  assert.equal(g.pos.a, tp.JAIL);
  assert.equal(g.jailed.a, 0);
  assert.equal(g.phase, 'end');
});

test('TP4: dừng ở Kẹt xe là bị giữ, trả 50 hoặc đổ đôi, trượt lần 3 thì bắt buộc trả', () => {
  let g = game();
  g.pos.a = 7;
  tp.apply(g, 'a', { kind: 'roll' }, dice(1, 2));
  assert.equal(g.pos.a, tp.JAIL);
  assert.equal(g.jailed.a, 0, 'dừng đúng ô Kẹt xe thì bị giữ');
  g = game();
  g.pos.a = tp.JAIL; g.jailed.a = 0;
  tp.apply(g, 'a', { kind: 'roll' }, dice(1, 2));
  assert.equal(g.jailed.a, 1);
  assert.equal(g.pos.a, tp.JAIL);
  assert.equal(g.phase, 'end');
  g = game();
  g.pos.a = tp.JAIL; g.jailed.a = 2;
  tp.apply(g, 'a', { kind: 'roll' }, dice(1, 2));
  assert.equal(g.cash.a, 1450);
  assert.equal(g.jailed.a, null);
  assert.equal(g.pos.a, 13);
  g = game();
  g.pos.a = tp.JAIL; g.jailed.a = 0;
  tp.apply(g, 'a', { kind: 'roll' }, dice(3, 3));
  assert.equal(g.pos.a, 16);
  tp.apply(g, 'a', { kind: 'buy' });
  assert.equal(g.phase, 'end', 'ra bằng đôi thì không đổ thêm');
  g = game();
  g.pos.a = tp.JAIL; g.jailed.a = 0;
  tp.apply(g, 'a', { kind: 'payJail' });
  assert.equal(g.cash.a, 1450);
  assert.equal(g.jailed.a, null);
  assert.equal(g.phase, 'roll');
});

test('TP5: mua đất, không mua thì đấu giá', () => {
  let g = game(['a', 'b', 'c']);
  tp.apply(g, 'a', { kind: 'roll' }, dice(1, 2));
  assert.equal(g.pos.a, 3);
  tp.apply(g, 'a', { kind: 'buy' });
  assert.equal(g.owner[3], 'a');
  assert.equal(g.cash.a, 1500 - tp.BOARD[3].price);
  g = game(['a', 'b', 'c']);
  tp.apply(g, 'a', { kind: 'roll' }, dice(1, 2));
  tp.apply(g, 'a', { kind: 'pass' });
  assert.equal(g.phase, 'auction');
  assert.deepEqual(tp.waitingOn(g), ['b'], 'người kế tiếp trả giá trước');
  assert.throws(() => tp.apply(g, 'b', { kind: 'bid', amount: 5 }), /ít nhất/);
  tp.apply(g, 'b', { kind: 'bid', amount: 50 });
  tp.apply(g, 'c', { kind: 'bid', amount: 60 });
  tp.apply(g, 'a', { kind: 'pass' });
  tp.apply(g, 'b', { kind: 'pass' });
  assert.equal(g.owner[3], 'c');
  assert.equal(g.cash.c, 1440);
  assert.equal(g.phase, 'end');
  assert.equal(total(g), 4500);
});

test('TP6-TP8: tiền thuê đất, bến bãi, công ty', () => {
  const g = game();
  g.owner[1] = 'b';
  assert.equal(tp.rent(g, 1, 7), 6);
  g.owner[3] = 'b';
  assert.equal(tp.rent(g, 1, 7), 6, 'chưa đủ cả 3 ô thì chưa gấp đôi');
  g.owner[4] = 'b';
  assert.equal(tp.rent(g, 1, 7), 12, 'đủ nhóm thì gấp đôi');
  g.houses[1] = 2;
  assert.equal(tp.rent(g, 1, 7), 72);
  g.houses[1] = 5;
  assert.equal(tp.rent(g, 1, 7), 360);
  g.houses[1] = 0; g.mort[1] = true;
  assert.equal(tp.rent(g, 1, 7), 0, 'cầm cố thì không thu');
  g.owner[6] = 'b'; g.owner[15] = 'b';
  assert.equal(tp.rent(g, 6, 7), 50);
  g.owner[12] = 'b';
  assert.equal(tp.rent(g, 12, 7), 28);
  g.owner[28] = 'b';
  assert.equal(tp.rent(g, 12, 7), 70);
  // a real landing pays the owner
  const h = game();
  h.owner[3] = 'b';
  tp.apply(h, 'a', { kind: 'roll' }, dice(1, 2));
  assert.equal(h.cash.a, 1494);
  assert.equal(h.cash.b, 1506);
  assert.equal(h.phase, 'end');
});

test('TP9: ô thuế trả cho ngân hàng', () => {
  const g = game();
  tp.apply(g, 'a', { kind: 'roll' }, dice(1, 4));
  assert.equal(g.pos.a, 5);
  assert.equal(g.cash.a, 1350);
  assert.equal(total(g), 3000);
});

test('TP10-TP12: xây đều, bán nửa giá, cầm cố và chuộc', () => {
  const g = game();
  g.owner[1] = 'a'; g.owner[3] = 'a';
  assert.throws(() => tp.apply(g, 'a', { kind: 'build', cell: 1 }), /đủ cả nhóm/);
  g.owner[4] = 'a';
  assert.throws(() => tp.apply(g, 'b', { kind: 'build', cell: 1 }), /lượt/);
  tp.apply(g, 'a', { kind: 'build', cell: 1 });
  assert.equal(g.houses[1], 1);
  assert.equal(g.cash.a, 1500 - tp.houseCost(1));
  assert.throws(() => tp.apply(g, 'a', { kind: 'build', cell: 1 }), /đều/);
  tp.apply(g, 'a', { kind: 'build', cell: 3 });
  assert.equal(tp.houseCost(3), 30);
  assert.throws(() => tp.apply(g, 'a', { kind: 'mortgage', cell: 4 }), /nhà/);
  const before = g.cash.a;
  tp.apply(g, 'a', { kind: 'sell', cell: 3 });
  assert.equal(g.cash.a, before + 15);
  tp.apply(g, 'a', { kind: 'sell', cell: 1 });
  tp.apply(g, 'a', { kind: 'mortgage', cell: 1 });
  assert.equal(g.mort[1], true);
  assert.throws(() => tp.apply(g, 'a', { kind: 'build', cell: 3 }), /cầm cố/);
  const c = g.cash.a;
  tp.apply(g, 'a', { kind: 'unmortgage', cell: 1 });
  assert.equal(g.cash.a, c - 33);
  assert.equal(total(g), 3000);
});

test('TP13: đổi đất, đồng ý thì chuyển đúng, từ chối thì giữ nguyên', () => {
  let g = game();
  g.owner[1] = 'a'; g.owner[3] = 'b';
  const offer = { kind: 'propose', to: 'b', give: { cells: [1], cash: 50 }, get: { cells: [3], cash: 0 } };
  tp.apply(g, 'a', offer);
  assert.equal(g.phase, 'trade');
  assert.deepEqual(tp.waitingOn(g), ['b']);
  tp.apply(g, 'b', { kind: 'answer', ok: true });
  assert.equal(g.owner[1], 'b');
  assert.equal(g.owner[3], 'a');
  assert.deepEqual(g.cash, { a: 1450, b: 1550 });
  assert.equal(g.phase, 'roll');
  assert.throws(() => tp.apply(g, 'a', offer), /một lần/);
  g = game();
  g.owner[1] = 'a'; g.owner[3] = 'b';
  tp.apply(g, 'a', offer);
  tp.apply(g, 'b', { kind: 'answer', ok: false });
  assert.equal(g.owner[1], 'a');
  assert.deepEqual(g.cash, { a: 1500, b: 1500 });
  g = game();
  g.owner[1] = 'a'; g.owner[3] = 'a'; g.owner[4] = 'a'; g.owner[7] = 'b'; g.houses[3] = 1;
  assert.throws(() => tp.apply(g, 'a', { kind: 'propose', to: 'b', give: { cells: [1], cash: 0 }, get: { cells: [7], cash: 0 } }), /nhà/);
  assert.throws(() => tp.apply(g, 'a', { kind: 'propose', to: 'b', give: { cells: [7], cash: 0 }, get: { cells: [], cash: 0 } }), /không phải/);
});

test('TP14-TP16: nợ thì bán và cầm cố để trả, không đủ thì phá sản', () => {
  let g = game();
  g.cash.a = 10; g.bank = 1490;
  g.owner[1] = 'a'; g.owner[34] = 'b';
  g.pos.a = 31;
  tp.apply(g, 'a', { kind: 'roll' }, dice(1, 2));
  assert.equal(g.phase, 'debt');
  assert.equal(g.debt.amount, 32);
  assert.deepEqual(tp.waitingOn(g), ['a']);
  assert.throws(() => tp.apply(g, 'a', { kind: 'pay' }), /chưa đủ/);
  tp.apply(g, 'a', { kind: 'mortgage', cell: 1 });
  tp.apply(g, 'a', { kind: 'pay' });
  assert.equal(g.cash.a, 40 - 32);
  assert.equal(g.cash.b, 1532);
  assert.equal(g.phase, 'end');
  assert.equal(total(g), 3000);
  g = game();
  g.cash.a = 10; g.bank = 1490;
  g.owner[1] = 'a'; g.owner[34] = 'b'; g.houses[34] = 5;
  g.pos.a = 31;
  tp.apply(g, 'a', { kind: 'roll' }, dice(1, 2));
  tp.apply(g, 'a', { kind: 'bankrupt' });
  assert.equal(g.owner[1], 'b');
  assert.equal(g.cash.b, 1510);
  assert.deepEqual(g.out, ['a']);
  assert.deepEqual(tp.end(g).winners, ['b']);
  assert.equal(total(g), 3000);
});

test('TP15: phá sản với ngân hàng thì đất trở lại chưa có chủ', () => {
  const g = game(['a', 'b', 'c']);
  g.cash.a = 10; g.bank = 1490;
  g.owner[1] = 'a';
  tp.apply(g, 'a', { kind: 'roll' }, dice(1, 4));
  assert.equal(g.phase, 'debt');
  tp.apply(g, 'a', { kind: 'bankrupt' });
  assert.equal(g.owner[1], undefined);
  assert.deepEqual(g.out, ['a']);
  assert.equal(tp.end(g), null);
  assert.deepEqual(tp.waitingOn(g), ['b']);
  assert.equal(total(g), 4500);
});

test('TP17: hết giờ lúc nợ thì máy tự bán nhà và cầm cố', () => {
  let s = createGame({ seats: ['a', 'b'], kind: 'estate', rng: seeded(3) });
  const g = s.g;
  g.hot = [];
  g.cash.a = 10; g.bank = 1490;
  g.owner[1] = 'a'; g.owner[3] = 'a'; g.owner[4] = 'a'; g.houses[1] = 1; g.houses[3] = 1; g.owner[34] = 'b';
  g.phase = 'debt'; g.debt = { u: 'a', to: 'b', amount: 33, after: { kind: 'end' } };
  s = timeout(s);
  assert.equal(s.g.cash.b, 1533);
  assert.equal(s.g.houses[1] ?? 0, 0);
  assert.equal(total(s.g), 3000);
});

test('TP19: đầu ván có 3 mảnh đất giá cao, giá và tiền thuê nhân 1,5', () => {
  const g = tp.create(['a', 'b'], {}, seeded(5));
  assert.equal(new Set(g.hot).size, 3);
  for (const i of g.hot) assert.equal(tp.BOARD[i].type, 'land');
  g.hot = [3];
  assert.equal(tp.priceOf(g, 3), 90);
  assert.equal(tp.priceOf(g, 1), 60);
  tp.apply(g, 'a', { kind: 'roll' }, dice(1, 2));
  tp.apply(g, 'a', { kind: 'buy' });
  assert.equal(g.cash.a, 1410);
  assert.equal(tp.rent(g, 3, 7), 9);
  tp.apply(g, 'a', { kind: 'mortgage', cell: 3 });
  assert.equal(g.cash.a, 1455);
  assert.equal(total(g), 3000);
});

test('TP20: Ghé chợ quê chọn đất mở hội chợ, mỗi lần mở thêm hệ số', () => {
  const g = game();
  g.owner[1] = 'a'; g.owner[3] = 'a'; g.mort[3] = true;
  g.pos.a = 17;
  tp.apply(g, 'a', { kind: 'roll' }, dice(1, 2));
  assert.equal(g.pos.a, tp.FAIR);
  assert.equal(g.phase, 'fair');
  assert.deepEqual(tp.fairChoices(g, 'a'), [1], 'đất cầm cố không mở được');
  assert.throws(() => tp.apply(g, 'a', { kind: 'fair', cell: 3 }), /chưa cầm cố/);
  assert.throws(() => tp.apply(g, 'a', { kind: 'fair', cell: 7 }), /của bạn/);
  tp.apply(g, 'a', { kind: 'fair', cell: 1 });
  assert.deepEqual(g.fair, { cell: 1, mult: 2 });
  assert.equal(tp.rent(g, 1, 7), 12);
  assert.equal(g.phase, 'end');
  // each later opening raises the factor, up to 4, wherever it moves
  for (const want of [2.5, 3, 3.5, 4, 4]) {
    g.phase = 'fair';
    tp.apply(g, 'a', { kind: 'fair', cell: 1 });
    assert.equal(g.fair.mult, want);
  }
  assert.equal(tp.rent(g, 1, 7), 24);
  // no land of your own: nothing happens there
  const h = game();
  h.pos.a = 17;
  tp.apply(h, 'a', { kind: 'roll' }, dice(1, 2));
  assert.equal(h.phase, 'end');
  // the clock runs out: the land with the highest rent gets the fair
  let s = createGame({ seats: ['a', 'b'], kind: 'estate', rng: seeded(3) });
  s.g.hot = [];
  s.g.owner[1] = 'a'; s.g.owner[39] = 'a'; s.g.phase = 'fair';
  s = timeout(s);
  assert.equal(s.g.fair.cell, 39);
});

test('TP21: Sân bay nội địa, chọn ô rồi bay tiếp tới đó, qua Xuất phát vẫn được 200', () => {
  let g = game();
  g.pos.a = 27;
  tp.apply(g, 'a', { kind: 'roll' }, dice(1, 2));
  assert.equal(g.pos.a, 30);
  assert.equal(g.phase, 'fly');
  assert.throws(() => tp.apply(g, 'a', { kind: 'fly', cell: 40 }), /Chọn một ô/);
  tp.apply(g, 'a', { kind: 'fly', cell: 3 });
  assert.equal(g.pos.a, 3);
  assert.equal(g.cash.a, 1700, 'bay vòng qua Xuất phát');
  assert.equal(g.phase, 'buy', 'tới nơi thì xử lý ô đó như thường');
  g = game();
  g.pos.a = 27; g.owner[34] = 'b';
  tp.apply(g, 'a', { kind: 'roll' }, dice(1, 2));
  tp.apply(g, 'a', { kind: 'fly', cell: 34 });
  assert.equal(g.cash.a, 1468, 'bay tới đất người khác thì trả thuê');
  g = game();
  g.pos.a = 27;
  tp.apply(g, 'a', { kind: 'roll' }, dice(1, 2));
  tp.apply(g, 'a', { kind: 'pass' });
  assert.equal(g.pos.a, 30);
  assert.equal(g.phase, 'end');
  let s = createGame({ seats: ['a', 'b'], kind: 'estate', rng: seeded(3) });
  s.g.pos.a = 30; s.g.phase = 'fly';
  s = timeout(s);
  assert.equal(s.g.pos.a, 30, 'hết giờ thì ở lại');
});

test('Bot đấu bot: ván nào cũng kết thúc, tổng tiền giữ nguyên, không thao tác sai', () => {
  for (const n of [2, 4, 6]) {
    for (const level of ['easy', 'medium', 'hard']) {
      const rng = seeded(n * 7 + level.length + 1); // seed moved when the jail ticket card changed the deck order
      const seats = Array.from({ length: n }, (_, i) => `bot_${i}`);
      let s = createGame({ seats, kind: 'estate', rng });
      const used = new Set();
      for (let k = 0; k < 60000 && s.phase === 'play'; k++) {
        const u = publicFor(s).waiting[0];
        const a = think('estate', privateFor(s, u).view, publicFor(s), u, level, rng);
        if (a) used.add(a.kind);
        s = a ? submit(s, u, a, rng) : timeout(s, rng);
        assert.equal(total(s.g), 1500 * n, `${n} ${level}`);
      }
      assert.equal(s.phase, 'over', `${n} người ${level}`);
      assert.ok(used.has('fair') && used.has('fly'), `bot có mở hội chợ và bay (${n} ${level})`);
    }
  }
});

test('TP4, TP22: vé ra khỏi Kẹt xe, và luật thêm đổ tiếp khi ra bằng đôi', () => {
  let g = game();
  g.pos.a = tp.JAIL; g.jailed.a = 0; g.tickets.a = 1;
  tp.apply(g, 'a', { kind: 'useTicket' });
  assert.equal(g.jailed.a, null);
  assert.equal(g.tickets.a, 0, 'dùng vé thì mất vé');
  assert.throws(() => { g.jailed.a = 0; tp.apply(g, 'a', { kind: 'useTicket' }); }, /vé/);
  assert.ok(tp.CARDS.V.some((c) => c.ticket) && tp.CARDS.T.some((c) => c.ticket), 'mỗi chồng lá có một vé');
  g = tp.create(['a', 'b'], { rules: { jailAgain: true } }, () => 0.5);
  g.pos.a = tp.JAIL; g.jailed.a = 0;
  tp.apply(g, 'a', { kind: 'roll' }, dice(3, 3));
  assert.equal(g.pos.a, 16);
  assert.equal(g.again, true, 'bật luật thì ra bằng đôi được đổ tiếp');
});
