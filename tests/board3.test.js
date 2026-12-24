// Board games milestone 3: cờ tướng úp U1-U6, cờ úp lật bài L1-L8, cờ thú J1-J9, cờ thú úp JU1-JU3 (docs/board-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as xq from '../js/games/board/xiangqi.js';
import * as bq from '../js/games/board/banqi.js';
import * as jg from '../js/games/board/jungle.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const keys = (v, g) => v.moves(g, g.turn).map((m) => m.key);
const count = (list) => list.reduce((o, p) => ({ ...o, [p]: (o[p] ?? 0) + 1 }), {});

// ---------- cờ tướng úp ----------
test('U1: hai Tướng ngửa, 15 quân mỗi bên úp ở đúng 15 vị trí ban đầu, đủ loại quân', () => {
  const std = xq.create();
  const g = xq.create({ mode: 'dark' }, seeded(5));
  for (let i = 0; i < 90; i++) {
    assert.equal(!!g.cells[i], !!std.cells[i]);
    if (!g.cells[i]) continue;
    assert.equal(g.cells[i].s, std.cells[i].s);
    assert.equal(!!g.cells[i].hid, std.cells[i].p !== 'K');
  }
  for (const s of [0, 1]) {
    const real = g.cells.filter((c) => c?.s === s && c.hid).map((c) => c.real);
    assert.deepEqual(count(real), { A: 2, E: 2, H: 2, R: 2, C: 2, P: 5 });
  }
});

test('U2/U3: quân úp ở góc đi như Xe, đi rồi thì lật ra đúng quân của nó', () => {
  const g = xq.create({ mode: 'dark' }, seeded(9));
  const k = keys(xq, g);
  assert.ok(k.includes('0,9-0,8') && k.includes('0,9-0,7') && !k.includes('0,9-0,6'));
  const real = g.cells[81].real;
  const r = xq.apply(g, 0, '0,9-0,8');
  assert.deepEqual({ p: r.g.cells[72].p, hid: !!r.g.cells[72].hid }, { p: real, hid: false });
});

test('U4: Sĩ và Tượng đã lật được ra khỏi cung và qua sông', () => {
  const g = xq.parse(['3k5', '9', '9', '9', '9', '9', '9', '9', '9', '5K3'], 0);
  g.cells[4 * 9 + 2] = { s: 0, p: 'A', free: true }; // across the river, far from the palace
  g.cells[6 * 9 + 6] = { s: 0, p: 'E', free: true };
  const k = keys(xq, g);
  assert.ok(k.includes('2,4-1,3') && k.includes('2,4-3,5'));
  assert.ok(k.includes('6,6-4,4') && k.includes('6,6-8,4'));
});

test('U1/U5: màn hình không lộ quân úp, quân úp bị ăn thì báo ra', () => {
  const g = xq.create({ mode: 'dark' }, seeded(2));
  for (const who of [0, 1, null]) {
    const v = xq.view(g, who);
    assert.equal(v.cells.filter((c) => c?.hid).length, 30);
    assert.ok(!JSON.stringify(v).includes('real'));
  }
  // red's hidden cannon square fires down the b-file at black's hidden horse square
  const r = xq.apply(g, 0, '1,7-1,0');
  assert.match(r.text, /ăn quân úp/);
  assert.equal(r.cap, true);
});

// ---------- cờ úp lật bài ----------
const bqBoard = (list, turn = 0) => {
  const g = bq.create({}, seeded(1));
  const cells = Array(32).fill(null);
  for (const [i, s, p, up = true] of list) cells[i] = { s, p, up };
  return { ...g, cells, color: [0, 1], turn };
};

test('L1/L2: 32 quân úp kín bàn, nước đầu chỉ được lật, quân lật đầu quyết định màu', () => {
  const g = bq.create({}, seeded(4));
  assert.equal(g.cells.filter((c) => c && !c.up).length, 32);
  for (const s of [0, 1]) assert.deepEqual(count(g.cells.filter((c) => c.s === s).map((c) => c.p)), { K: 1, A: 2, E: 2, R: 2, H: 2, C: 2, P: 5 });
  const ms = bq.moves(g, 0);
  assert.equal(ms.length, 32);
  assert.ok(ms.every((m) => m.from == null));
  const r = bq.apply(g, 0, ms[7].key);
  const col = g.cells[ms[7].to].s;
  assert.deepEqual(r.g.color, [col, 1 - col]);
});

test('L3/L4: đi một ô, ăn theo cấp, Tướng không ăn Tốt, Tốt ăn được Tướng', () => {
  // row 0: K(red) at 0, black P at 1 ; red P at 9 beside black K at 10 ; red H at 20, black R at 21
  const g = bqBoard([[0, 0, 'K'], [1, 1, 'P'], [9, 0, 'P'], [10, 1, 'K'], [20, 0, 'H'], [21, 1, 'R'], [22, 0, 'R'], [30, 1, 'H']]);
  const m = bq.moves(g, 0);
  const has = (a, b) => m.some((x) => x.from === a && x.to === b);
  assert.ok(!has(0, 1), 'Tướng không ăn Tốt');
  assert.ok(has(9, 10), 'Tốt ăn Tướng');
  assert.ok(!has(20, 21), 'Mã không ăn Xe');
  assert.ok(has(22, 21), 'Xe ăn Xe');
  assert.ok(has(0, 8), 'đi một ô xuống ô trống');
  assert.ok(!m.some((x) => x.from === 0 && x.to === 16), 'không đi hai ô');
});

test('L5/L6: Pháo nhảy qua đúng một quân để ăn mọi cấp, không ăn sát bên, không ăn quân úp', () => {
  const g = bqBoard([[0, 0, 'C'], [1, 1, 'P'], [2, 1, 'P', false], [3, 1, 'K'], [8, 1, 'R', false], [16, 1, 'A', false], [24, 1, 'E']]);
  const m = bq.moves(g, 0);
  const has = (b) => m.some((x) => x.from === 0 && x.to === b);
  assert.ok(!has(1), 'không ăn sát bên');
  assert.ok(!has(2), 'nhảy qua 1 quân nhưng đích còn úp');
  assert.ok(!has(3), 'qua 2 quân thì không ăn');
  assert.ok(has(16) === false, 'đích còn úp');
  assert.ok(!has(24), 'qua 2 quân theo cột');
  const g2 = bqBoard([[0, 0, 'C'], [8, 1, 'R', false], [16, 1, 'K']]);
  assert.ok(bq.moves(g2, 0).some((x) => x.from === 0 && x.to === 16), 'Pháo ăn Tướng qua một quân úp');
});

test('L7/L8: hết quân hoặc hết nước thì thua, 50 lượt không lật không ăn thì hòa', () => {
  assert.deepEqual(bq.end(bqBoard([[0, 0, 'P'], [31, 0, 'K']], 1)), { winner: 0, reason: 'wiped' });
  const stuck = bqBoard([[0, 0, 'P'], [1, 1, 'R'], [8, 1, 'R'], [31, 1, 'K']], 0); // red pawn boxed in, can't take rooks
  assert.deepEqual(bq.end(stuck), { winner: 1, reason: 'mate' });
  const quiet = { ...bqBoard([[0, 0, 'R'], [31, 1, 'R']]), quiet: 49 };
  assert.deepEqual(bq.end(bq.apply(quiet, 0, bq.moves(quiet, 0).find((m) => m.from === 0).key).g), { winner: null, reason: 'flipquiet' });
});

// ---------- cờ thú ----------
const W = 7, idx = (x, y) => y * W + x;

test('J1: thế ban đầu đúng chỗ, bên dưới đi trước', () => {
  const g = jg.create();
  const at = (x, y) => g.cells[idx(x, y)];
  assert.deepEqual(at(0, 0), { s: 1, p: 'L' });
  assert.deepEqual(at(6, 0), { s: 1, p: 'T' });
  assert.deepEqual(at(0, 2), { s: 1, p: 'R' });
  assert.deepEqual(at(6, 2), { s: 1, p: 'E' });
  assert.deepEqual(at(0, 8), { s: 0, p: 'T' });
  assert.deepEqual(at(6, 8), { s: 0, p: 'L' });
  assert.deepEqual(at(6, 6), { s: 0, p: 'R' });
  assert.deepEqual(at(0, 6), { s: 0, p: 'E' });
  assert.equal(g.turn, 0);
});

test('J2/J3: chỉ Chuột xuống nước, Sư tử nhảy qua hồ, có Chuột dưới nước thì không nhảy được', () => {
  // upper case is side 0 (bottom), lower case side 1
  const g2 = jg.parse(['l6', '7', '7', '7', '7', '7', '1R1L3', '7', '6e'], 0);
  const k2 = keys(jg, g2);
  assert.ok(k2.includes('1,6-1,5'), 'Chuột xuống nước');
  const g3 = jg.parse(['l6', '7', '7', '7', '7', '7', '1L5', '7', '6e'], 0);
  const k3 = keys(jg, g3);
  assert.ok(!k3.includes('1,6-1,5'), 'Sư tử không xuống nước');
  assert.ok(k3.includes('1,6-1,2'), 'Sư tử nhảy dọc qua hồ');
  const g4 = jg.parse(['l6', '7', '7', '7', '1r5', '7', '1L5', '7', '6e'], 0);
  assert.ok(!keys(jg, g4).includes('1,6-1,2'), 'Chuột dưới nước chặn đường nhảy');
  const g5 = jg.parse(['l6', '7', '7', '7', 'T6', '7', '7', '7', '6e'], 0);
  assert.ok(keys(jg, g5).includes('0,4-3,4'), 'Hổ nhảy ngang qua hồ');
});

test('J4/J5: ăn theo cấp, Chuột ăn Voi, Voi không ăn Chuột, Chuột dưới nước không ăn lên bờ', () => {
  const g = jg.parse(['l6', '7', '7', '7', '7', '7', 'Er1Ww2', '7', '6e'], 0);
  // E(0,6) vs rat (1,6) ; W(3,6) vs wolf w(4,6)
  const k = keys(jg, g);
  assert.ok(!k.includes('0,6-1,6'), 'Voi không ăn Chuột');
  assert.ok(!k.includes('3,6-4,6'), 'cùng cấp thì không ăn được (người dùng đổi luật 24/12/2026)');
  const g2 = jg.parse(['l6', '7', '7', '7', '7', '7', 'eR5', '7', '6E'], 0);
  assert.ok(keys(jg, g2).includes('1,6-0,6'), 'Chuột ăn Voi');
  const g3 = jg.parse(['l6', '7', '7', '7', '7', 'eR5', '7', '7', '6E'], 0); // rat at (1,5) is in water
  assert.ok(!keys(jg, g3).includes('1,5-0,5'), 'Chuột dưới nước không ăn lên bờ');
  const g4 = jg.parse(['l6', '7', '7', '7', '7', 'Wr5', '7', '7', '6E'], 0);
  assert.ok(!keys(jg, g4).includes('0,5-1,5'), 'trên bờ không ăn Chuột dưới nước');
});

test('J6/J7: con địch trong bẫy của mình vẫn bị ăn theo cấp, không vào hang mình, vào hang địch thì thắng', () => {
  const g = jg.parse(['7', '7', '7', '7', '7', '7', '7', '2Re3', '2C1l2'], 0); // black lion on red trap (4,8)
  const k = keys(jg, g);
  assert.ok(k.includes('2,8-3,8') === false, 'không vào hang mình');
  const trap = jg.parse(['l6', '7', '7', '7', '7', '7', '7', '7', '1Ce4'], 0); // black elephant on red trap (2,8), red cat beside
  assert.ok(!keys(jg, trap).includes('1,8-2,8'), 'Mèo không ăn được Voi trong bẫy, vẫn theo cấp (người dùng đổi luật 25/12/2026)');
  const den = jg.parse(['2R3l', '7', '7', '7', '7', '7', '7', '7', '6e'], 0); // red rat next to black den (3,0)
  const r = jg.apply(den, 0, '2,0-3,0');
  assert.deepEqual(jg.end(r.g), { winner: 0, reason: 'den' });
});

test('J8/J9: hết quân thì thua, 100 lượt không ăn thì hòa', () => {
  assert.deepEqual(jg.end(jg.parse(['7', '7', '7', '7', '7', '7', '7', '7', 'R6'], 1)), { winner: 0, reason: 'mate' });
  const q = { ...jg.parse(['l6', '7', '7', '7', '7', '7', '7', '7', '6L'], 0), quiet: 99 };
  assert.deepEqual(jg.end(jg.apply(q, 0, '6,8-5,8').g), { winner: null, reason: 'quiet' });
});

// ---------- cờ thú úp ----------
test('JU1-JU3: 4x4 úp kín, Chuột ăn Voi, Voi không ăn Chuột, cùng cấp ăn được', () => {
  const g = jg.create({ mode: 'dark' }, seeded(8));
  assert.equal(g.cells.length, 16);
  assert.ok(g.cells.every((c) => c && !c.up));
  for (const s of [0, 1]) assert.deepEqual(count(g.cells.filter((c) => c.s === s).map((c) => c.p)).E, 1);
  const set = (list) => {
    const cells = Array(16).fill(null);
    for (const [i, s, p] of list) cells[i] = { s, p, up: true };
    return { ...g, cells, color: [0, 1], turn: 0 };
  };
  const b = set([[0, 0, 'R'], [1, 1, 'E'], [4, 0, 'E'], [5, 1, 'R'], [8, 0, 'D'], [9, 1, 'D']]);
  const m = jg.moves(b, 0);
  const has = (a, c) => m.some((x) => x.from === a && x.to === c);
  assert.ok(has(0, 1), 'Chuột ăn Voi');
  assert.ok(!has(4, 5), 'Voi không ăn Chuột');
  assert.ok(has(8, 9), 'Chó ăn Chó');
});

test('Máy tự đánh ngẫu nhiên: cờ tướng úp, cờ úp lật bài, cờ thú, cờ thú úp ván nào cũng kết thúc', () => {
  const rng = seeded(21);
  for (const [v, opts, games] of [[xq, { mode: 'dark' }, 30], [bq, {}, 60], [jg, {}, 40], [jg, { mode: 'dark' }, 60]]) {
    for (let i = 0; i < games; i++) {
      let g = v.create(opts, rng), k = 0;
      while (!v.end(g) && k++ < 3000) {
        const ms = v.moves(g, g.turn);
        g = v.apply(g, g.turn, ms[Math.floor(rng() * ms.length)].key, rng).g;
      }
      assert.ok(v.end(g), `${v.id} ${opts.mode ?? ''} game did not end`);
    }
  }
});
