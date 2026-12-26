// Games played with a xiangqi set, tests written from docs/board-rules.md (X13-X14, CQ7-CQ8, JG1-JG9, SB1-SB6).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as xq from '../js/games/board/xiangqi.js';
import * as mo from '../js/games/board/morris.js';
import * as jg from '../js/games/board/janggi.js';
import * as sb from '../js/games/board/shobu.js';
import { VARIANTS, createGame, submit } from '../js/games/board/engine.js';
import { think } from '../js/games/board/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const count = (g, s) => g.cells.reduce((o, c) => (c && c.s === s ? { ...o, [c.p]: (o[c.p] ?? 0) + 1 } : o), {});
const dests = (E, g, s, from) => E.moves(g, s).filter((m) => m.from === from).map((m) => m.to).sort((a, b) => a - b);

test('X13 Cờ Mãn Châu: Đen còn một Xe và một Kỳ Binh, không Mã không Pháo, Đỏ đủ quân', () => {
  const g = xq.create({ mode: 'manchu' });
  assert.deepEqual(count(g, 0), { P: 5, C: 2, R: 2, H: 2, E: 2, A: 2, K: 1 });
  assert.deepEqual(count(g, 1), { B: 1, E: 2, A: 2, K: 1, R: 1, P: 5 });
  assert.equal(xq.toMove(g)[0], 0);
});

test('X13 Kỳ Binh đi như Xe, Mã hoặc Pháo, chân Mã vẫn bị cản', () => {
  const at = (x, y) => y * 9 + x;
  const g = xq.parse(['4k4', '9', '9', '9', '2b1P1P2', '9', '1P7', '9', '4P4', '4K4'], 1);
  const to = dests(xq, g, 1, at(2, 4));
  for (const [x, y, why] of [[2, 0, 'Xe'], [4, 4, 'Xe ăn'], [6, 4, 'Pháo nhảy ăn'], [1, 6, 'Mã ăn'], [3, 6, 'Mã'], [4, 5, 'Mã']]) assert.ok(to.includes(at(x, y)), why);
  assert.ok(!to.includes(at(5, 4)), 'không dừng sau quân cản'); assert.equal(new Set(to).size, to.length, 'không trùng nước');
  g.cells[at(2, 5)] = { s: 0, p: 'P' };
  assert.ok(!dests(xq, g, 1, at(2, 4)).includes(at(1, 6)), 'cản chân');
});

test('X14 Cờ tướng mini: bàn 7x7, 12 quân mỗi bên, cung ở giữa ba hàng', () => {
  const g = xq.create({ mode: 'mini' }), b = xq.view(g);
  assert.equal(b.w, 7); assert.equal(b.h, 7);
  for (const s of [0, 1]) assert.deepEqual({ ...count(g, s) }, s ? { R: 2, C: 2, H: 2, K: 1, P: 5 } : { P: 5, R: 2, C: 2, H: 2, K: 1 });
  assert.equal(g.cells.slice(42).map((c) => c.p).join(''), 'RCHKHCR'); assert.equal(g.cells.slice(35, 42).map((c) => (c ? c.p : '.')).join(''), 'P.PPP.P');
  const k = xq.parse(['2k4', '7', '7', '7', '3K3', '7', '7'], 0);
  assert.deepEqual(dests(xq, k, 0, 31), [32, 38], 'không ra khỏi cung, không đối mặt Tướng');
  const p = xq.parse(['2k4', '7', '7', '7', '1P5', '7', '4K2'], 0);
  assert.deepEqual(dests(xq, p, 0, 29), [22, 28, 30], 'Tốt đi ngang từ đầu, không lùi');
});

test('Kiểu Cờ tướng cũ không đổi', () => {
  assert.equal(xq.moves(xq.create(), 0).length, 44); assert.equal(xq.view(xq.create()).w, 9);
});

test('CQ7 Cờ ba quân: xếp sẵn hai hàng, đi theo đường kẻ, chéo chỉ qua tâm', () => {
  const g = mo.create({ mode: 'three' });
  assert.deepEqual(g.cells, [1, 1, 1, null, null, null, 0, 0, 0]);
  assert.deepEqual(dests(mo, g, 0, 6), [3, 4]); assert.deepEqual(dests(mo, g, 0, 7), [4]);
  assert.equal(mo.end(g), null, 'hàng xuất phát không tính thắng');
  const h = { ...g, cells: [1, 1, 1, null, null, null, 0, 0, 0].map((x, i) => (i === 7 ? null : i === 4 ? 0 : x)) };
  assert.ok(!mo.moves(h, 0).some((m) => m.from === 6 && m.to === 5));
});

test('CQ7 Đủ 3 quân thẳng hàng thì thắng, trừ hàng xuất phát của chính mình. CQ8 lặp 3 lần thì hòa', () => {
  const g = { ...mo.create({ mode: 'three' }), cells: [0, 1, 1, 0, null, null, null, 0, 1] };
  assert.equal(mo.end(mo.apply(g, 0, '7-6').g).winner, 0);
  const own = { ...g, cells: [1, 1, null, 1, null, null, 0, 0, null], turn: 0 }; own.cells[4] = 0;
  assert.equal(mo.end(mo.apply(own, 0, '4-8').g), null, 'về lại hàng xuất phát');
  let r = mo.create({ mode: 'three' });
  for (let k = 0; k < 2; k++) for (const [s, key] of [[0, '6-3'], [1, '2-5'], [0, '3-6'], [1, '5-2']]) r = mo.apply(r, s, key).g;
  assert.deepEqual(mo.end(r), { winner: null, reason: 'repeat' });
});

// ---------- cờ tướng Hàn Quốc ----------
const J = (rows, turn = 0) => jg.parse(rows, turn), at = (x, y) => y * 9 + x;
test('JG1-JG2 Bàn đầu: Tướng giữa cung, Đỏ rồi Xanh chọn chỗ Mã Tượng, Xanh đi trước', () => {
  let g = jg.create();
  assert.equal(g.cells[at(4, 8)].p, 'K'); assert.equal(g.cells[at(4, 1)].p, 'K'); assert.deepEqual(jg.toMove(g), [1]);
  assert.deepEqual(count(g, 0), { P: 5, C: 2, K: 1, R: 2, H: 2, E: 2, A: 2 });
  const m = jg.moves(g, 1).filter((x) => x.to != null); assert.equal(m.length, 4, 'mỗi cánh đổi được, chạm quân nào trước cũng được');
  g = jg.apply(g, 1, m[0].key).g; assert.equal(g.cells[at(1, 0)].p, 'E'); assert.equal(g.cells[at(2, 0)].p, 'H');
  g = jg.apply(g, 1, 'ready').g; assert.deepEqual(jg.toMove(g), [0]); g = jg.apply(g, 0, 'ready').g;
  assert.deepEqual(jg.toMove(g), [0]); assert.ok(!jg.moves(g, 0).some((x) => x.key === 'ready'));
});

test('JG3 Pháo phải nhảy qua đúng một quân, không nhảy qua Pháo, không ăn Pháo', () => {
  const g = J(['3k5', '9', '9', '9', '9', 'C1P1p1p2', '9', '9', '4K4', '9']);
  assert.deepEqual(dests(jg, g, 0, at(0, 5)), [at(3, 5), at(4, 5)], 'qua Tốt, tới chỗ trống hoặc ăn quân kế');
  assert.equal(dests(jg, J(['3k5', '9', '9', '9', '9', 'C1c1p4', '9', '9', '4K4', '9']), 0, at(0, 5)).length, 0, 'ngòi là Pháo');
  assert.deepEqual(dests(jg, J(['3k5', '9', '9', '9', '9', 'C1P1c4', '9', '9', '4K4', '9']), 0, at(0, 5)), [at(3, 5)], 'không ăn Pháo');
  assert.equal(dests(jg, J(['3k5', '9', '9', '9', '9', 'C8', '9', '9', '4K4', '9']), 0, at(0, 5)).length, 0, 'không có ngòi thì đứng yên');
});

test('JG4 Đường chéo trong cung: Tướng, Sĩ, Xe, Pháo, Tốt', () => {
  assert.equal(dests(jg, J(['3k5', '9', '9', '9', '9', '9', '9', '9', '4K4', '9']), 0, at(4, 8)).length, 8);
  assert.deepEqual(dests(jg, J(['3k5', '9', '9', '9', '9', '9', '9', '4A4', '9', '3K5']), 0, at(4, 7)), [at(3, 7), at(5, 7), at(4, 8)], 'giữa cạnh không có đường chéo');
  const r = dests(jg, J(['5k3', '9', '3R5', '9', '9', '9', '9', '9', '4K4', '9']), 0, at(3, 2)); assert.ok(r.includes(at(4, 1)) && r.includes(at(5, 0)), 'Xe đi chéo');
  const c = dests(jg, J(['5r3', '3kp4', '3C5', '9', '9', '9', '9', '9', '4K4', '9']), 0, at(3, 2)); assert.ok(c.includes(at(5, 0)), 'Pháo nhảy chéo');
  assert.deepEqual(dests(jg, J(['5k3', '9', '3P5', '9', '9', '9', '9', '9', '4K4', '9']), 0, at(3, 2)), [at(3, 1), at(4, 1), at(2, 2), at(4, 2)], 'Tốt tiến chéo');
  assert.deepEqual(dests(jg, J(['5k3', '9', '9', '9', '3P5', '9', '9', '9', '4K4', '9']), 0, at(3, 4)), [at(3, 3), at(2, 4), at(4, 4)], 'ngoài cung không đi chéo');
});

test('JG5 Mã và Tượng bị cản dọc đường', () => {
  const free = J(['3k5', '9', '9', '9', '4E4', '9', '9', '9', '3K5', '9']); assert.equal(dests(jg, free, 0, at(4, 4)).length, 8);
  const leg = J(['3k5', '9', '9', '4P4', '4E4', '9', '9', '9', '3K5', '9']); assert.equal(dests(jg, leg, 0, at(4, 4)).length, 6);
  const mid = J(['3k5', '9', '5P3', '9', '4E4', '9', '9', '9', '3K5', '9']); assert.ok(!dests(jg, mid, 0, at(4, 4)).includes(at(6, 1)), 'cản ở bước chéo đầu');
  const h = J(['3k5', '9', '9', '4P4', '4H4', '9', '9', '9', '3K5', '9']); assert.equal(dests(jg, h, 0, at(4, 4)).length, 6);
});

test('JG6 Bỏ lượt được, trừ khi đang bị chiếu. JG7 chiếu bí thì thua', () => {
  const g = J(['3k5', '9', '9', '9', '9', '9', '9', '9', '4K4', '9']); assert.ok(jg.moves(g, 0).some((m) => m.key === 'pass'));
  const chk = J(['3k5', '9', '9', '9', '4r4', '9', '9', '9', '4K4', '9']); assert.ok(!jg.moves(chk, 0).some((m) => m.key === 'pass'));
  const mate = J(['3k5', '9', '9', '9', '3r1r3', '9', '4r4', '9', '4K4', '9']); assert.deepEqual(jg.end(mate), { winner: 1, reason: 'mate' });
});

test('JG8 Hai Tướng nhìn nhau mà bên tới lượt không tránh thì hòa, bật ô tick thì tính điểm', () => {
  const rows = ['9', '4k4', '9', '9', '9', '9', '9', '9', '4K4', 'R8'];
  assert.equal(jg.end(J(rows)), null);
  assert.deepEqual(jg.end(jg.apply(J(rows), 0, 'pass').g), { winner: null, reason: 'facing' });
  assert.equal(jg.end(jg.apply(J(rows), 0, `${at(4, 8)}-${at(3, 8)}`).g), null);
  assert.deepEqual(jg.end(jg.apply({ ...J(rows), points: true }, 0, 'pass').g), { winner: 0, reason: 'score' });
  const even = { ...J(['9', '4k4', '9', '9', '9', '9', '9', '9', '4K4', '9']), points: true };
  assert.equal(jg.end(jg.apply(even, 0, 'pass').g).winner, 1, 'bên đi sau cộng 1,5');
});

// ---------- Shōbu ----------
const sq = (n) => (8 - +n[1]) * 8 + 'abcdefgh'.indexOf(n[0]);
// Every board needs a stone of each side, or the game is already over (SB5): the spare ones stand where they cannot go up.
const S = (own, foe) => {
  const g = sb.create(), on = (n) => (n[0] < 'e' ? 'd' : 'h') + (+n[1] < 5 ? 1 : 5); g.cells.fill(null);
  own.forEach((n) => { g.cells[sq(n)] = 0; }); foe.forEach((n) => { g.cells[sq(n)] = 1; });
  for (const low of ['d1', 'h1', 'd5', 'h5']) {
    const top = low[0] + (+low[1] + 3);
    if (!foe.some((n) => on(n) === low)) g.cells[sq(low)] = 1;
    if (!own.some((n) => on(n) === low)) g.cells[sq(g.cells[sq(top)] == null ? top : String.fromCharCode(top.charCodeAt(0) - 1) + top[1])] = 0;
  }
  return g;
};
test('SB1 Bốn bàn 4x4, mỗi bàn 4 quân mỗi bên', () => {
  const g = sb.create(); assert.equal(g.cells.filter((c) => c === 0).length, 16); assert.equal(g.cells.filter((c) => c === 1).length, 16);
  for (const n of ['a1', 'h1', 'a5', 'h5']) assert.equal(g.cells[sq(n)], 0, n); for (const n of ['a4', 'h4', 'a8', 'h8']) assert.equal(g.cells[sq(n)], 1, n);
});
test('SB2 Bước chuẩn bị chỉ ở bàn nhà, không đẩy, không nhảy, và phải còn bước tấn công', () => {
  const g = sb.create(), from = sb.moves(g, 0).map((m) => m.from); assert.ok(from.length && from.every((i) => i >= 32), 'chỉ hai bàn gần mình');
  const h = S(['a1', 'e1'], ['a2', 'e4']); assert.ok(!sb.moves(h, 0).some((m) => m.from === sq('a1') && [sq('a2'), sq('a3')].includes(m.to)));
  assert.ok(!sb.moves(S(['a1'], []), 0).some((m) => m.from === sq('a1') && m.to === sq('a2')), 'mọi quân ở bàn khác màu đều sát mép trên');
});
test('SB3 Bước tấn công: bàn khác màu, cùng hướng, cùng số ô', () => {
  let g = S(['a1', 'b1', 'e1', 'a5'], ['h4']); g = sb.apply(g, 0, `${sq('a1')}-${sq('a3')}`).g;
  assert.deepEqual(sb.toMove(g), [0]); const ms = sb.quick(g, 0);
  assert.deepEqual(ms.map((m) => m.key).sort(), [`${sq('e1')}-${sq('e3')}`, `${sq('a5')}-${sq('a7')}`].sort());
  assert.ok(sb.moves(g, 0).some((m) => m.key === 'back')); assert.deepEqual(sb.apply(g, 0, 'back').g.cells[sq('a1')], 0);
});
test('SB4 Đẩy tối đa một quân đối thủ, đẩy khỏi bàn thì mất, không đẩy quân mình hay hai quân', () => {
  const go = (own, foe, step) => sb.apply(S(own, foe), 0, step).g, step = `${sq('a1')}-${sq('a3')}`;
  let g = sb.apply(go(['a1', 'e2'], ['e3', 'f4'], step), 0, `${sq('e2')}-${sq('e4')}`).g;
  assert.equal(g.cells[sq('e4')], 0); assert.equal(g.cells[sq('f4')], 1); assert.equal(g.cells.filter((c) => c === 1).length, 4, 'quân e3 rơi, còn f4 và ba bàn kia');
  g = sb.apply(go(['a1', 'e1'], ['e2', 'h4'], step), 0, `${sq('e1')}-${sq('e3')}`).g; assert.equal(g.cells[sq('e4')], 1, 'bị đẩy tới e4');
  assert.ok(!sb.moves(S(['a1', 'e1'], ['e2', 'e3']), 0).some((m) => m.key === step), 'hai quân'); assert.ok(!sb.moves(S(['a1', 'e1'], ['e3', 'e4']), 0).some((m) => m.key === step), 'sau lưng còn quân');
  assert.deepEqual(sb.moves(S(['a1', 'e1', 'e3'], ['h4']), 0).filter((m) => m.key === step).length, 0, 'e3 vướng mép bàn, e1 vướng quân mình');
});
test('SB5 Hết quân đối thủ ở một bàn nhỏ thì thắng', () => {
  const g = S(['a1', 'e2'], ['e3', 'a8', 'h8', 'c3']), done = sb.apply(sb.apply(g, 0, `${sq('a1')}-${sq('a3')}`).g, 0, `${sq('e2')}-${sq('e4')}`).g;
  assert.deepEqual(sb.end(done), { winner: 0, reason: 'board' });
});

test('Bot đấu bot: mọi kiểu mới đều chơi hết ván', () => {
  for (const [kind, mode, n] of [['xiangqi', 'mini', 2], ['xiangqi', 'manchu', 1], ['morris', 'three', 3], ['janggi', undefined, 1], ['shobu', undefined, 2]]) for (let k = 0; k < n; k++) for (const level of ['easy', 'medium', 'hard']) {
    const rng = seeded(k * 31 + level.length); let s = createGame({ seats: ['a', 'b'], kind, opts: { mode, rules: {}, opt: {} }, rng }), i = 0;
    for (; i < 1200 && s.phase === 'play'; i++) { const side = VARIANTS[kind].toMove(s.g)[0], act = think(s, side, level, rng, 12); assert.ok(act, `${kind} ${mode} bí`); s = submit(s, s.seats[side], act, 0, rng); }
    assert.equal(s.phase, 'over', `${kind} ${mode} ${level}`);
  }
});

test('Hình cách đi của Cờ tướng Hàn Quốc và Kỳ Binh khớp luật', async () => {
  const { HOWTO, howtoBoard } = await import('../js/games/board/howto.js');
  const marks = (kind, name) => { const b = howtoBoard(kind, HOWTO[kind].find((c) => c.name.startsWith(name))); return [...b.marks].map(([i, take]) => `${i % b.w},${Math.floor(i / b.w)}${take ? 'x' : ''}`); };
  assert.equal(marks('janggi', 'Tướng').length, 8); assert.deepEqual(marks('janggi', 'Pháo').sort(), ['4,5', '5,5', '6,5x']);
  assert.ok(marks('janggi', 'Xe').includes('5,9') && marks('janggi', 'Xe').includes('1,7x')); assert.equal(marks('janggi', 'Mã').length, 6); assert.ok(!marks('janggi', 'Tượng').includes('6,2'));
  const b = marks('xiangqi', 'Kỳ Binh'); assert.ok(b.includes('6,6x') && b.includes('3,4') && b.includes('3,6') && !b.includes('5,6'));
});
