// Board games milestone 5: cờ quân đội Q1-Q12 (docs/board-rules.md).
// Full board: 5 columns, 12 rows, y = 0 is Xanh's (side 1) back row, y = 11 is Đỏ's (side 0) back row.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as army from '../js/games/board/army.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const count = (list) => list.reduce((o, p) => ({ ...o, [p]: (o[p] ?? 0) + 1 }), {});
const at = (x, y) => y * 5 + x;
const k = (x, y) => `${x},${y}`;
const targets = (g, x, y) => army.moves(g, g.turn).filter((m) => m.from === at(x, y)).map((m) => k(m.to % 5, Math.floor(m.to / 5)));
const put = (g, x, y, s, p) => { g.cells[at(x, y)] = { s, p }; return g; };
const FULL_SET = { 9: 1, 8: 1, 7: 2, 6: 2, 5: 2, 4: 2, 3: 3, 2: 3, 1: 3, B: 2, M: 3, F: 1 };
const CAMPS0 = [at(1, 9), at(3, 9), at(2, 8), at(1, 7), at(3, 7)];
const HQ0 = [at(1, 11), at(3, 11)];

test('Q2-Q4: thế xếp sẵn hợp lệ: đủ 25 quân, Cờ ở sở chỉ huy, Mìn ở hai hàng cuối, Bom không ở hàng đầu, trại trống', () => {
  const rng = seeded(3);
  for (let n = 0; n < 30; n++) {
    const g = army.create({ mode: 'full' }, rng);
    assert.equal(g.cells.length, 60);
    assert.equal(g.phase, 'setup');
    assert.deepEqual(army.toMove(g), [0, 1]);
    for (const s of [0, 1]) assert.deepEqual(count(g.cells.filter((c) => c?.s === s).map((c) => c.p)), Object.fromEntries(Object.entries(FULL_SET).map(([p, v]) => [p, v])));
    const local = (i) => 11 - Math.floor(i / 5); // side 0 row counted from its back row
    g.cells.forEach((c, i) => {
      if (!c || c.s !== 0) return;
      assert.ok(i >= 30, 'quân Đỏ ở nửa dưới');
      assert.ok(!CAMPS0.includes(i), 'trại trống');
      if (c.p === 'F') assert.ok(HQ0.includes(i));
      if (c.p === 'M') assert.ok(local(i) <= 1);
      if (c.p === 'B') assert.ok(local(i) !== 5);
    });
  }
});

test('Q4: chỉ đổi chỗ được nếu thế mới vẫn hợp lệ, hai bên xếp xong thì Đỏ đi trước', () => {
  let g = army.create({ mode: 'full' }, seeded(7));
  const flag = g.cells.findIndex((c) => c?.s === 0 && c.p === 'F');
  const fromFlag = army.moves(g, 0).filter((m) => m.from === flag);
  assert.ok(fromFlag.length >= 1);
  assert.ok(fromFlag.every((m) => HQ0.includes(m.to)), 'Cờ chỉ đổi sang sở chỉ huy kia');
  const mine = g.cells.findIndex((c) => c?.s === 0 && c.p === 'M');
  assert.ok(army.moves(g, 0).filter((m) => m.from === mine).every((m) => 11 - Math.floor(m.to / 5) <= 1), 'Mìn chỉ đổi trong hai hàng cuối');
  const swap = army.moves(g, 0).find((m) => m.from != null);
  const a = g.cells[swap.from], b = g.cells[swap.to];
  g = army.apply(g, 0, swap.key).g;
  assert.deepEqual([g.cells[swap.to], g.cells[swap.from]], [a, b]);
  g = army.apply(g, 0, 'ready').g;
  assert.deepEqual(army.moves(g, 0), [], 'đã xếp xong thì không đổi nữa');
  assert.equal(g.phase, 'setup');
  g = army.apply(g, 1, 'ready').g;
  assert.equal(g.phase, 'play');
  assert.deepEqual(army.toMove(g), [0]);
});

test('Q8: mỗi bên chỉ thấy quân mình, người xem không thấy cấp quân nào', () => {
  const g = army.create({ mode: 'full' }, seeded(5));
  const v1 = army.view(g, 1);
  g.cells.forEach((c, i) => { if (c?.s === 0) assert.deepEqual(v1.cells[i], { t: '?', s: 0, hid: true }); });
  assert.equal(army.view(g, null).cells.filter((c) => c?.hid).length, 50);
});

test('Q5: đường sắt đi thẳng bao xa cũng được, không rẽ; Công binh được rẽ', () => {
  const g = put(army.empty('full'), 0, 10, 0, '6');
  const t = targets(g, 0, 10);
  assert.ok(t.includes('0,1'), 'chạy dọc cột 1 tới hàng 2 của bên kia');
  assert.ok(t.includes('4,10'), 'chạy ngang hàng 2');
  assert.ok(t.includes('1,9'), 'đường chéo vào trại');
  assert.ok(!t.includes('4,9'), 'không rẽ được');
  const e = put(army.empty('full'), 0, 10, 0, '1');
  const te = targets(e, 0, 10);
  assert.ok(te.includes('4,9') && te.includes('4,1') && te.includes('2,5'), 'Công binh rẽ trên đường sắt');
  const blocked = put(put(army.empty('full'), 0, 10, 0, '6'), 0, 7, 0, '3');
  const tb = targets(blocked, 0, 10);
  assert.ok(tb.includes('0,8') && !tb.includes('0,6'), 'có quân chắn thì dừng');
});

test('Q1: chỉ qua tiền tuyến ở cột 1, 3, 5', () => {
  const g = put(put(put(army.empty('full'), 1, 6, 0, '5'), 2, 6, 0, '5'), 0, 6, 0, '5');
  assert.ok(!targets(g, 1, 6).includes('1,5'), 'cột 2 có núi');
  assert.ok(targets(g, 2, 6).includes('2,5'));
  assert.ok(targets(g, 0, 6).includes('0,5'));
});

test('Q5: Mìn, Cờ hiệu và quân trong sở chỉ huy không đi được', () => {
  const g = put(put(put(put(army.empty('full'), 0, 10, 0, 'M'), 1, 11, 0, 'F'), 3, 11, 0, '9'), 2, 10, 0, '2');
  for (const [x, y] of [[0, 10], [1, 11], [3, 11]]) assert.deepEqual(targets(g, x, y), []);
  assert.ok(targets(g, 2, 10).length > 0);
});

test('Q6: đánh nhau theo cấp, cùng cấp cùng mất, Bom, Mìn, Công binh, không đánh quân trong trại', () => {
  const fight = (p, q) => army.apply(put(put(army.empty('full'), 2, 6, 0, p), 2, 5, 1, q), 0, '2,6-2,5');
  let r = fight('7', '5');
  assert.deepEqual([r.g.cells[at(2, 5)], r.g.cells[at(2, 6)]], [{ s: 0, p: '7' }, null]);
  assert.equal(r.cap, true);
  assert.doesNotMatch(r.text, /Sư trưởng|Trung đoàn/);
  r = fight('5', '7');
  assert.deepEqual([r.g.cells[at(2, 5)], r.g.cells[at(2, 6)]], [{ s: 1, p: '7' }, null]);
  r = fight('5', '5');
  assert.deepEqual([r.g.cells[at(2, 5)], r.g.cells[at(2, 6)]], [null, null]);
  r = fight('B', '9');
  assert.deepEqual([r.g.cells[at(2, 5)], r.g.cells[at(2, 6)]], [null, null]);
  r = fight('1', 'M');
  assert.deepEqual(r.g.cells[at(2, 5)], { s: 0, p: '1' });
  r = fight('9', 'M');
  assert.deepEqual([r.g.cells[at(2, 5)], r.g.cells[at(2, 6)]], [{ s: 1, p: 'M' }, null]);
  const camp = put(put(army.empty('full'), 2, 4, 0, '9'), 2, 3, 1, '2'); // (2,3) is a camp of Xanh
  assert.ok(!targets(camp, 2, 4).includes('2,3'));
});

test('Q7: ăn Cờ hiệu thì thắng, mất Tư lệnh thì lộ Cờ hiệu, hết nước thì thua', () => {
  const flag = put(put(put(army.empty('full'), 1, 1, 0, '2'), 1, 0, 1, 'F'), 0, 11, 0, 'F');
  const r = army.apply(flag, 0, '1,1-1,0');
  assert.deepEqual(army.end(r.g), { winner: 0, reason: 'flag' });
  const cmd = put(put(put(put(army.empty('full'), 2, 6, 0, 'B'), 2, 5, 1, '9'), 1, 0, 1, 'F'), 0, 11, 0, 'F');
  const r2 = army.apply(cmd, 0, '2,6-2,5');
  assert.deepEqual(r2.g.flagShown, [false, true]);
  assert.deepEqual(army.view(r2.g, 0).cells[at(1, 0)], { t: '🚩', s: 1 });
  assert.match(r2.text, /Cờ hiệu/);
  const stuck = put(put(put(army.empty('full'), 1, 11, 0, 'F'), 0, 10, 0, 'M'), 2, 2, 1, '5');
  assert.deepEqual(army.end(stuck), { winner: 1, reason: 'mate' });
});

test('Q9: 100 lượt không có trận đánh thì hòa', () => {
  const g = { ...put(put(army.empty('full'), 2, 10, 0, '5'), 2, 1, 1, '5'), quiet: 99 };
  assert.deepEqual(army.end(army.apply(g, 0, '2,10-2,9').g), { winner: null, reason: 'quiet' });
});

test('Q10-Q12: bàn nhỏ 5x8, 10 quân, chỉ đi ngang dọc một bước, qua tiền tuyến cột nào cũng được', () => {
  const rng = seeded(11);
  for (let n = 0; n < 20; n++) {
    const g = army.create({ mode: 'small' }, rng);
    assert.equal(g.cells.length, 40);
    for (const s of [0, 1]) assert.deepEqual(count(g.cells.filter((c) => c?.s === s).map((c) => c.p)), { 9: 1, 7: 1, 5: 2, 3: 2, 1: 1, B: 1, M: 1, F: 1 });
    g.cells.forEach((c, i) => {
      if (c?.s !== 0) return;
      const r = 7 - Math.floor(i / 5);
      if (c.p === 'F') assert.equal(r, 0);
      if (c.p === 'M') assert.ok(r <= 1);
      if (c.p === 'B') assert.ok(r !== 3);
    });
  }
  const g = put(put(army.empty('small'), 0, 7, 0, '5'), 1, 4, 0, '1');
  assert.deepEqual(targets(g, 0, 7).sort(), ['0,6', '1,7']);
  assert.ok(targets(g, 1, 4).includes('1,3'));
});

test('Máy tự đánh ngẫu nhiên: cả hai bản, ván nào cũng kết thúc', () => {
  const rng = seeded(41);
  for (const [mode, games] of [['full', 15], ['small', 40]]) {
    for (let i = 0; i < games; i++) {
      let g = army.create({ mode }, rng);
      g = army.apply(army.apply(g, 0, 'ready').g, 1, 'ready').g;
      let n = 0;
      while (!army.end(g) && n++ < 3000) {
        const ms = army.moves(g, g.turn);
        g = army.apply(g, g.turn, ms[Math.floor(rng() * ms.length)].key, rng).g;
      }
      assert.ok(army.end(g), `${mode} game did not end`);
    }
  }
});
