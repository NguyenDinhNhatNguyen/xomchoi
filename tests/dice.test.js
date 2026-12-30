// Nhóm Xúc xắc, XX1-XX47 in docs/dice-rules.md, and the court role set of Mạo danh (VA7).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as kn from '../js/games/dice/knuckle.js';
import * as ya from '../js/games/dice/yacht.js';
import * as fa from '../js/games/dice/farkle.js';
import * as de from '../js/games/dice/deca.js';
import * as qx from '../js/games/dice/qwixx.js';
import * as qo from '../js/games/dice/qwinto.js';
import * as ra from '../js/games/dice/rails.js';
import * as te from '../js/games/dice/tenzi.js';
import * as va from '../js/games/fun/roles.js';
import { seedRng as rngOf } from '../js/games/fun/arcade.js';
import { GAMES, createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';

const dice = (...n) => { let i = 0; return () => (n[i++ % n.length] - 0.5) / 6; }; // an rng that makes these faces come up
const S = ['a', 'b', 'c', 'd', 'e', 'f'];
function play(kind, n, opts, seed, levels = {}, clock = 0) {
  const rng = rngOf(seed * 97 + n);
  let s = createGame({ seats: S.slice(0, n), kind, opts, rng });
  for (let k = 0; s.phase === 'play'; k++) {
    assert.ok(k < 4000, `${kind} không kết thúc`);
    if (clock && k % clock === clock - 1) { s = timeout(s, rng); continue; }
    const u = publicFor(s).waiting[0], a = think(kind, privateFor(s, u).view, publicFor(s), u, levels[u] ?? 'medium', rng);
    assert.ok(a, `${kind}: bot phải trả lời`);
    s = submit(s, u, a, rng);
  }
  return s;
}

test('XX3: điểm cột nhân theo số viên trùng', () => {
  assert.deepEqual([[5], [5, 5], [5, 5, 5], [1, 1, 6], []].map(kn.colScore), [5, 20, 45, 10, 0]);
});
test('XX1, XX2, XX4: đặt vào cột, phá viên cùng số ở cột đối diện, đủ 9 viên thì hết', () => {
  const g = kn.create(['a', 'b'], {}, dice(4));
  g.cols.b = [[4, 4, 2], [4], []];
  const r = kn.apply(g, 'a', { kind: 'put', c: 0 }, dice(3));
  assert.deepEqual(g.cols, { a: [[4], [], []], b: [[2], [4], []] });
  assert.match(r.text, /phá 2/);
  assert.throws(() => kn.apply(g, 'a', { kind: 'put', c: 0 }, dice(1)));
  g.cols.b = [[1, 1, 1], [2, 2, 2], [3, 3]];
  assert.throws(() => kn.apply(g, 'b', { kind: 'put', c: 0 }, dice(1)), /đầy/);
  kn.apply(g, 'b', { kind: 'put', c: 2 }, dice(1));
  assert.deepEqual(kn.end(g).winners, ['b']);
});

test('XX6, XX7: mười ba ô tính đúng', () => {
  const p = (c, ...d) => ya.points(c, d);
  assert.deepEqual([p('n3', 2, 3, 3, 3, 5), p('three', 2, 3, 3, 3, 5), p('four', 2, 3, 3, 3, 5), p('four', 3, 3, 3, 3, 5)], [9, 16, 0, 17]);
  assert.deepEqual([p('house', 2, 2, 3, 3, 3), p('house', 2, 2, 3, 3, 4), p('house', 3, 3, 3, 3, 3)], [25, 0, 0]);
  assert.deepEqual([p('small', 1, 2, 3, 4, 6), p('small', 3, 4, 5, 6, 3), p('large', 2, 3, 4, 5, 6), p('large', 1, 2, 3, 4, 6), p('five', 6, 6, 6, 6, 6), p('any', 1, 2, 3, 4, 6)], [30, 30, 40, 0, 50, 16]);
  const card = { n1: 3, n2: 6, n3: 9, n4: 12, n5: 15, n6: 18 };
  assert.deepEqual([ya.total(card), ya.total({ ...card, n1: 2 })], [98, 62]);
});
test('XX5: tối đa 3 lần đổ, giữ viên nào thì viên đó không đổi, mỗi ô một lần', () => {
  const g = ya.create(['a'], {});
  assert.throws(() => ya.apply(g, 'a', { kind: 'score', cat: 'any' }), /Đổ/);
  ya.apply(g, 'a', { kind: 'roll' }, dice(1, 2, 3, 4, 5));
  ya.apply(g, 'a', { kind: 'roll', keep: [0, 4] }, dice(6));
  assert.deepEqual(g.dice, [1, 6, 6, 6, 5]);
  ya.apply(g, 'a', { kind: 'roll', keep: [1, 2, 3] }, dice(6));
  assert.throws(() => ya.apply(g, 'a', { kind: 'roll', keep: [] }, dice(1)), /3 lần/);
  ya.apply(g, 'a', { kind: 'score', cat: 'five' });
  assert.equal(g.cards.a.five, 50);
  ya.apply(g, 'a', { kind: 'roll' }, dice(1));
  assert.throws(() => ya.apply(g, 'a', { kind: 'score', cat: 'five' }));
});
test('XX8: năm viên giống nhau lần nữa', () => {
  const on = { five: 50 };
  assert.deepEqual(ya.options(on, [4, 4, 4, 4, 4], true), { n4: 20 });
  assert.equal(ya.options({ ...on, n4: 12 }, [4, 4, 4, 4, 4], true).large, 40);
  assert.equal(ya.options({ ...on, n4: 12 }, [4, 4, 4, 4, 4], false).large, 0);
  const g = ya.create(['a'], {});
  g.cards.a = { five: 50 }; g.dice = [4, 4, 4, 4, 4]; g.rolls = 1;
  ya.apply(g, 'a', { kind: 'score', cat: 'n4' });
  assert.equal(ya.total(g.cards.a), 170);
});

test('XX10: bảng điểm Đổ nữa không', () => {
  const s = (...d) => fa.setScore(d);
  assert.deepEqual([s(1), s(5), s(1, 1), s(1, 1, 1), s(2, 2, 2), s(6, 6, 6), s(3, 3, 3, 3), s(3, 3, 3, 3, 3), s(3, 3, 3, 3, 3, 3)], [100, 50, 200, 300, 200, 600, 1000, 2000, 3000]);
  assert.deepEqual([s(1, 2, 3, 4, 5, 6), s(2, 2, 3, 3, 4, 4), s(2, 2, 2, 2, 3, 3), s(2, 2, 2, 3, 3, 3), s(1, 5, 5, 5)], [1500, 1500, 1500, 2500, 600]);
  assert.deepEqual([s(2), s(1, 2), s(4, 4), s(2, 2, 2, 3)], [0, 0, 0, 0]);
});
test('XX9, XX11, XX12: giữ rồi đổ tiếp, đổ hụt mất hết, lần đầu cần 500', () => {
  const g = fa.create(['a', 'b'], {});
  fa.apply(g, 'a', { kind: 'roll' }, dice(1, 2, 3, 5, 5, 5));
  assert.throws(() => fa.apply(g, 'a', { kind: 'keep', idx: [0, 1], then: 'bank' }), /không ghi/);
  assert.throws(() => fa.apply(g, 'a', { kind: 'keep', idx: [0], then: 'bank' }), /500/);
  const r = fa.apply(g, 'a', { kind: 'keep', idx: [0, 3, 4, 5], then: 'roll' }, dice(2, 4));
  assert.match(r.text, /mất 600/);
  assert.deepEqual([g.scores.a, fa.waitingOn(g)], [0, ['b']]);
  fa.apply(g, 'b', { kind: 'roll' }, dice(1, 2, 3, 4, 5, 6));
  fa.apply(g, 'b', { kind: 'keep', idx: [0, 1, 2, 3, 4, 5], then: 'roll' }, dice(1, 1, 1, 2, 3, 4));
  assert.equal(g.dice.length, 6, 'dùng hết 6 viên thì đổ lại cả 6');
  fa.apply(g, 'b', { kind: 'keep', idx: [0, 1, 2], then: 'bank' });
  assert.equal(g.scores.b, 1800);
});
test('XX13: tới đích thì người khác còn đúng một lượt', () => {
  const g = fa.create(['a', 'b', 'c'], { mode: '5000' });
  g.scores = { a: 4900, b: 4000, c: 100 };
  const one = (u, ...d) => { fa.apply(g, u, { kind: 'roll' }, dice(...d)); fa.apply(g, u, { kind: 'keep', idx: fa.picks(g.dice)[0].idx, then: 'bank' }); };
  one('a', 1, 2, 3, 4, 6, 6); assert.equal(fa.end(g), null);
  one('b', 2, 2, 2, 3, 3, 3); assert.equal(fa.end(g), null);
  one('c', 1, 2, 3, 4, 6, 6);
  assert.deepEqual(fa.end(g).winners, ['b']);
});

const at = (ev, seats = ['a']) => { const g = de.create(seats, {}, rngOf(3)); g.ev = ev - 1; g.t = null; Object.assign(g, { pos: 0, attempt: 99, outs: seats, height: 99 }); return g; };
// jump straight to an event with known first dice
const event = (ev, first, seats = ['a']) => {
  const g = at(1, seats); g.ev = ev; const e = de.EVENTS[ev];
  Object.assign(g, { order: [...seats], pos: 0, attempt: 1, height: 10, outs: [], best: Object.fromEntries(seats.map((u) => [u, 0])) });
  g.t = e.type === 'sets' ? { frozen: [], cur: first, re: 5 } : e.type === 'long' ? { stage: 'run', frozen: [], cur: first } : e.type === 'height' ? { tries: 3, frozen: [], cur: [] } : { frozen: [], cur: first };
  return g;
};
test('XX14: đủ mười môn đúng thứ tự', () => {
  assert.deepEqual(de.EVENTS.map((e) => e.name), ['Chạy 100 m', 'Nhảy xa', 'Đẩy tạ', 'Nhảy cao', 'Chạy 400 m', 'Chạy vượt rào', 'Ném đĩa', 'Nhảy sào', 'Ném lao', 'Chạy 1500 m']);
});
test('XX16, XX17: chạy, số 6 bị trừ, 5 lần đổ lại cho cả môn', () => {
  assert.equal(de.runScore([5, 5, 4, 3, 5, 4, 2, 6]), 22);
  const g = event(0, [5, 5, 4, 3], ['a', 'b']);
  de.apply(g, 'a', { kind: 'keep' }, dice(6));
  for (let i = 0; i < 5; i++) de.apply(g, 'a', { kind: 'roll' }, dice(5, 4, 2, 6));
  assert.throws(() => de.apply(g, 'a', { kind: 'roll' }, dice(1)), /Hết/);
  de.apply(g, 'a', { kind: 'keep' }, dice(1));
  assert.deepEqual([g.best.a, de.waitingOn(g)], [22, ['b']]);
  const h = event(5, [6, 6, 6, 1, 1], ['a', 'b']);
  de.apply(h, 'a', { kind: 'keep' }, dice(1));
  assert.equal(h.best.a, 20, 'vượt rào: số 6 vẫn cộng');
});
test('XX18: nhảy xa, đà quá 8 là phạm quy, nhảy bằng số viên đã giữ', () => {
  const g = event(1, [1, 2, 6, 6, 6]);
  de.apply(g, 'a', { kind: 'freeze', idx: [0, 1], then: 'roll' }, dice(2, 3, 6));
  de.apply(g, 'a', { kind: 'freeze', idx: [0, 1], then: 'stop' }, dice(6, 6, 5, 1));
  assert.deepEqual([g.t.stage, g.t.run, g.t.cur.length], ['jump', 8, 4]);
  assert.throws(() => de.apply(g, 'a', { kind: 'freeze', idx: [] }, dice(1)), /ít nhất/);
  de.apply(g, 'a', { kind: 'freeze', idx: [0, 1, 2] }, dice(4));
  de.apply(g, 'a', { kind: 'freeze', idx: [0] }, dice(1, 6, 6, 6, 6));
  assert.deepEqual([g.best.a, g.attempt], [21, 2]);
  de.apply(g, 'a', { kind: 'freeze', idx: [0, 1, 2], then: 'roll' }, dice(1));
  assert.match(g.t.foul, /quá 8/);
  de.apply(g, 'a', { kind: 'next' }, dice(1));
  assert.deepEqual([g.best.a, g.attempt, g.last.pts], [21, 3, null]);
});
test('XX19, XX22: đẩy tạ sợ số 1, ném đĩa chỉ giữ số chẵn, ném lao số lẻ', () => {
  const g = event(2, []);
  de.apply(g, 'a', { kind: 'roll' }, dice(5)); de.apply(g, 'a', { kind: 'roll' }, dice(6)); de.apply(g, 'a', { kind: 'stop' }, dice(1));
  assert.equal(g.best.a, 11);
  de.apply(g, 'a', { kind: 'roll' }, dice(1));
  assert.ok(g.t.foul);
  const d = event(6, [6, 6, 1, 3, 5]);
  assert.throws(() => de.apply(d, 'a', { kind: 'freeze', idx: [2], then: 'stop' }, dice(1)), /chẵn/);
  de.apply(d, 'a', { kind: 'freeze', idx: [0, 1], then: 'roll' }, dice(1, 3, 5));
  assert.ok(d.t.foul, 'toàn số lẻ thì phạm quy');
  const j = event(8, [5, 5, 3, 2, 2, 2]);
  de.apply(j, 'a', { kind: 'freeze', idx: [0, 1, 2], then: 'stop' }, dice(1));
  assert.equal(j.best.a, 13);
});
test('XX20, XX21, XX24: nhảy cao và nhảy sào', () => {
  const g = event(3, [], ['a', 'b']);
  de.apply(g, 'a', { kind: 'jump' }, dice(2)); // 10: just enough
  assert.deepEqual([g.best.a, de.waitingOn(g)], [10, ['b']]);
  for (let i = 0; i < 3; i++) de.apply(g, 'b', { kind: 'jump' }, dice(1));
  assert.deepEqual([g.outs, g.height, de.waitingOn(g)], [['b'], 12, ['a']]);
  de.apply(g, 'a', { kind: 'skip' }, dice(1));
  assert.equal(g.height, 14);
  de.apply(g, 'a', { kind: 'jump' }, dice(1));
  assert.throws(() => de.apply(g, 'a', { kind: 'skip' }, dice(1)), /Đã nhảy/);
  const p = event(7, []);
  de.apply(p, 'a', { kind: 'jump', n: 3 }, dice(6, 6, 1));
  assert.equal(p.t.tries, 2, 'có số 1 là hỏng dù đủ điểm');
  de.apply(p, 'a', { kind: 'jump', n: 2 }, dice(5));
  assert.equal(p.best.a, 10);
  de.apply(p, 'a', { kind: 'quit' }, dice(2, 2, 2, 2, 2, 2));
  assert.equal(p.ev, 8);
});
test('XX23: huy chương 3, 2, 1, bằng nhau cùng nhận huy chương tốt hơn', () => {
  const g = event(5, [1, 1, 1, 1, 1], ['a', 'b', 'c', 'd']);
  g.medals = true; g.best = { a: 27, b: 27, c: 25, d: 0 }; g.pos = 3; g.total = { a: 0, b: 0, c: 0, d: 0 };
  de.apply(g, 'd', { kind: 'keep' }, dice(2));
  assert.deepEqual(g.total, { a: 3, b: 3, c: 1, d: 0 });
});

test('XX25, XX28: gạch từ trái sang phải, số cuối cần 5 dấu', () => {
  const g = qx.create(['a', 'b'], {}, rngOf(1));
  g.cards.a.r = [3]; g.cards.a.g = [0, 1, 2, 3];
  assert.deepEqual([qx.canMark(g, 'a', 'r', 5), qx.canMark(g, 'a', 'r', 6), qx.canMark(g, 'a', 'g', 9), qx.canMark(g, 'a', 'g', 8), qx.canMark(g, 'a', 'g', 2)], [false, true, false, true, false]);
  g.cards.a.g.push(5);
  assert.ok(qx.canMark(g, 'a', 'g', 2));
  assert.deepEqual([[0], [0, 1], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4, 10]].map(qx.rowScore), [1, 3, 15, 28]);
});
const table = (over = {}) => { const g = qx.create(['a', 'b'], {}, rngOf(1)); return Object.assign(g, { w: [2, 4], c: { r: 5, y: 1, g: 1, b: 1 }, phase: 'white', picks: {}, used: false }, over); };
test('XX26, XX27, XX30: hai bước, không gạch thì phạt, chọn kín tới khi đủ người', () => {
  const g = table();
  qx.apply(g, 'b', { kind: 'mark', row: 'y' }, rngOf(2));
  assert.deepEqual(g.cards.b.y, [], 'chưa đủ người thì chưa lật');
  assert.equal(qx.view(g, 'a').mine, undefined);
  qx.apply(g, 'a', { kind: 'pass' }, rngOf(2));
  assert.deepEqual([g.cards.b.y, g.phase, qx.waitingOn(g)], [[4], 'colour', ['a']]);
  const h = structuredClone(g);
  qx.apply(g, 'a', { kind: 'mark', row: 'r', w: 1 }, rngOf(2));
  assert.deepEqual([g.cards.a.r, g.cards.a.pen, g.turn], [[7], 0, 1]);
  qx.apply(h, 'a', { kind: 'pass' }, rngOf(2));
  assert.deepEqual([h.cards.a.pen, h.cards.b.pen], [1, 0]);
});
test('XX28, XX29: cùng khóa một hàng, khóa hai hàng là hết', () => {
  const g = table({ w: [6, 6] }), five = [0, 1, 2, 3, 4];
  g.cards.a.r = [...five]; g.cards.b.r = [...five];
  qx.apply(g, 'a', { kind: 'mark', row: 'r' }, rngOf(2)); qx.apply(g, 'b', { kind: 'mark', row: 'r' }, rngOf(2));
  assert.deepEqual([g.closed, g.cards.a.r.at(-1), g.cards.b.r.at(-1), qx.end(g)], [['r'], 10, 10, null]);
  const h = table({ w: [6, 6], closed: ['g'] });
  h.cards.a.y = [...five];
  qx.apply(h, 'b', { kind: 'pass' }, rngOf(2)); qx.apply(h, 'a', { kind: 'mark', row: 'y' }, rngOf(2));
  assert.deepEqual(qx.end(h).winners, ['a']);
});

test('XX31: tờ Ba hàng số có 27 ô, năm cột đủ 3 ô, mỗi cột đó đúng một ngũ giác', () => {
  for (const k of qo.KEYS) assert.equal(qo.SHEET[k].filter((x) => x !== 'x').length, 9);
  const three = [...Array(12).keys()].filter((c) => qo.KEYS.every((k) => qo.field(k, c)));
  assert.equal(three.length, 5);
  for (const c of three) assert.equal(qo.KEYS.filter((k) => qo.SHEET[k][c] === 'p').length, 1);
  assert.equal(qo.KEYS.flatMap((k) => qo.SHEET[k]).filter((x) => x === 'p').length, 5);
});
test('XX33: tăng dần trong hàng, không trùng trong cột', () => {
  const g = qo.create(['a', 'b']), c = g.cards.a;
  c.o[3] = 4; c.o[8] = 9;
  assert.deepEqual([5, 8, 4, 9].map((n) => qo.canWrite(c, 'o', 4, n)), [true, true, false, false]);
  assert.ok(!qo.canWrite(c, 'o', 5, 6), 'chỗ trống không ghi được');
  assert.ok(!qo.canWrite(c, 'y', 3, 4), 'cột đã có số 4');
  assert.ok(qo.canWrite(c, 'y', 3, 5));
});
test('XX32, XX34: đổ lại một lần, ghi đúng màu, người đổ bỏ thì bị phạt', () => {
  const g = qo.create(['a', 'b']);
  assert.throws(() => qo.apply(g, 'a', { kind: 'roll', dice: [] }, dice(1)));
  qo.apply(g, 'a', { kind: 'roll', dice: ['y', 'o'] }, dice(1));
  qo.apply(g, 'a', { kind: 'again' }, dice(3, 5));
  assert.deepEqual([g.phase, g.dice], ['write', ['o', 'y']]);
  assert.throws(() => qo.apply(g, 'b', { kind: 'write', row: 'v', c: 0 }), /Không ghi/);
  qo.apply(g, 'b', { kind: 'write', row: 'y', c: 4 });
  qo.apply(g, 'a', { kind: 'pass' });
  assert.deepEqual([g.cards.b.y[4], g.cards.a.pen, g.cards.b.pen, g.turn], [8, 1, 0, 1]);
});
test('XX35: tính điểm theo ví dụ của luật: 4 + 16 + 6 + 27 - 10 = 43', () => {
  const c = qo.create(['a', 'b']).cards.a, put = (k, o) => { for (const [i, n] of Object.entries(o)) c[k][i] = n; };
  put('o', { 3: 5, 7: 11, 8: 13, 9: 14 });
  put('y', { 1: 2, 2: 3, 3: 4, 4: 6, 5: 8, 7: 9, 8: 10, 9: 15, 10: 16 });
  put('v', { 0: 1, 1: 2, 3: 7, 7: 10, 8: 11, 9: 12 });
  c.pen = 2;
  // full columns 3, 7, 8, 9 -> pentagons o3 = 5, o7 = 11, y8 = 10, v9 = 12
  assert.equal(qo.total(c), 4 + 16 + 6 + 5 + 11 + 10 + 12 - 10);
});

const map = (over = {}) => ({ mine: 35, st: [[3, 0], [1, 0], [0, 3], [2, 0]], bonus: 14, tile: Array(36).fill(0), ovW: false, ovC: false, shares: {}, ...over });
test('XX39: đường thẳng nối hai ga, tính số ô và ô thưởng', () => {
  const m = map({ bonus: 2 });
  for (let c = 0; c < 6; c++) m.tile[c] = [2, 1]; // station 1 (west) to 2 (east) along the top row
  assert.deepEqual(ra.lines(m).best, { 12: { len: 6, bonus: true } });
  assert.equal(ra.score(m).total, 1 + 6 + 2);
  assert.deepEqual(ra.PAIRS, { 34: 5, 24: 4, 23: 3, 14: 3, 13: 2, 12: 1 });
});
test('XX39: nhánh cho đi hai hướng nhưng không quay đầu, giao nhau không rẽ', () => {
  const m = map();
  for (let c = 0; c < 6; c++) m.tile[c] = [2, 1];
  const k = ra.TRACK[6].findIndex((v) => JSON.stringify(v.map((s) => [...s].sort())) === '[[1,3],[0,3]]' || JSON.stringify(v.map((s) => [...s].sort())) === '[[1,3],[0,3]]');
  m.tile[3] = [6, k]; // the branch joins west and north: 1-3 works, 2-3 would have to reverse
  assert.deepEqual(Object.keys(ra.lines(m).best).sort(), ['12', '13']);
  m.tile[3] = [4, 0];
  assert.deepEqual(Object.keys(ra.lines(m).best), ['12'], 'giao nhau không rẽ');
});
test('XX40: ga nối tới mỏ', () => {
  const m = map({ mine: 3 });
  m.tile[3] = 'M'; for (const c of [0, 1, 2, 4, 5]) m.tile[c] = [2, 1];
  assert.deepEqual([ra.lines(m).mines, ra.score(m).minePts, ra.score(m).total], [3, 12, 12], 'ga 3 mở thẳng vào mỏ');
  assert.deepEqual(ra.MINE, [0, 2, 6, 12, 20]);
});
test('XX37: các loại ray có đủ hướng xoay', () => {
  assert.deepEqual(Object.values(ra.TRACK).map((v) => v.length), [4, 2, 2, 1, 4, 8]);
  for (const v of Object.values(ra.TRACK)) assert.equal(new Set(v.map((s) => JSON.stringify(s.map((x) => [...x].sort()).sort()))).size, v.length, 'không trùng hướng');
  assert.ok(ra.TRACK[3].every((v) => new Set(v.flat()).size === 4), 'hai đường cong không chạm nhau');
});
test('XX36, XX38, XX43: dựng bản đồ, 30 ô trống, mỗi viên đổi một lần', () => {
  const g = ra.create(['a'], {}, rngOf(5));
  const s = ra.randomSetup(g, rngOf(6));
  assert.throws(() => ra.apply(g, 'a', { ...s, st: [[0, 1], [0, 2], [1, 1], [2, 1]] }, rngOf(1)), /Mỗi cạnh/);
  assert.throws(() => ra.apply(g, 'a', { ...s, skip: 9 }, rngOf(1)));
  ra.apply(g, 'a', s, rngOf(1));
  const m = g.maps.a;
  assert.deepEqual([ra.free(m).length, m.tile.filter((x) => x === 'H').length], [30, 5]);
  const off = ra.free(m).filter((c) => !ra.inLine(m, g.w).includes(c)), other = (g.c % 6) + 1;
  ra.apply(g, 'a', { kind: 'lay', cell: off[0], type: other, v: 0 }, () => 0.5);
  assert.ok(m.ovW && m.ovC);
  const again = ra.free(m).filter((c) => !ra.inLine(m, g.w).includes(c));
  assert.throws(() => ra.apply(g, 'a', { kind: 'lay', cell: again[0], type: g.c, v: 0 }, rngOf(1)), /viên trắng/);
  assert.throws(() => ra.apply(g, 'a', { kind: 'lay', cell: ra.inLine(m, g.w)[0], type: (g.c % 6) + 1, v: 0 }, rngOf(1)), /viên màu/);
});
test('XX42: cổ phần lấy số nhỏ hơn, gạch bỏ một ô', () => {
  const m = map({ shares: { 12: 5 } });
  for (let c = 0; c < 6; c++) m.tile[c] = [2, 1];
  assert.deepEqual([ra.score(m, true).total, ra.score({ ...m, shares: { 12: 30 } }, true).total, ra.score({ ...m, shares: {} }, true).total], [5, 7, 0]);
});

test('XX44-XX46: gom đủ thì dừng, kiểu 5+5, số của đội', () => {
  assert.deepEqual([te.complete([4, 4, 4, 4, 4, 4, 4, 4, 4, 4], 'ten'), te.complete([4, 4, 4, 4, 4, 2, 2, 2, 2, 2], 'split'), te.complete([4, 4, 4, 4, 4, 4, 2, 2, 2, 2], 'split'), te.complete(Array(10).fill(4), 'team', 5)], [true, true, false, false]);
  assert.deepEqual(te.held([3, 3, 1, 3], 'ten', [3]), [true, true, false, true]);
  assert.equal(te.held(Array(10).fill(3), 'split', [3, 2]).filter(Boolean).length, 5, 'kiểu 5+5 chỉ giữ 5 viên mỗi số');
  const w = te.make(1, 'ten', null, 120000, 0, dice(3, 3, 1, 3, 3, 3, 3, 3, 3, 3));
  te.tick(w, 400); te.press(w); te.choose(w, 3);
  assert.equal(te.press(w), false, 'bấm quá nhanh không tính');
  w.rng = dice(3); te.tick(w, 400); te.press(w);
  assert.deepEqual([w.out, w.ms], [true, 800]);
});
test('XX44, XX46: thắng theo đồng hồ từng máy, đội phải xong cả đội, báo cáo gian bị từ chối', () => {
  const rep = (s, u, o) => submit(s, u, { kind: 'state', ...s.g.runs[u], ...o });
  let s = createGame({ kind: 'tenzi', seats: ['a', 'b'], opts: {}, rng: rngOf(1) });
  assert.throws(() => rep(s, 'a', { t: 1000, ms: 1000, rolls: 2, dice: '3333333332', out: true }));
  assert.throws(() => rep(s, 'a', { t: 1000, rolls: 40, dice: '3333333332' }));
  s = rep(s, 'a', { t: 9000, ms: 9000, rolls: 9, dice: '3333333333', out: true });
  assert.equal(s.phase, 'play', 'b còn có thể nhanh hơn');
  s = rep(s, 'b', { t: 8000, ms: 8000, rolls: 9, dice: '5555555555', out: true });
  assert.deepEqual(s.result.winners, ['b']);
  let t = createGame({ kind: 'tenzi', seats: ['a', 'b', 'c', 'd'], opts: { mode: 'team' }, rng: rngOf(1) });
  const v = publicFor(t).view, full = (u) => String(v.nums[u]).repeat(10);
  assert.equal(v.nums.a, v.nums.c);
  t = rep(t, 'a', { t: 5000, ms: 5000, rolls: 5, dice: full('a'), out: true });
  for (const [u, ms] of [['b', 7000], ['d', 7500]]) t = rep(t, u, { t: ms, ms, rolls: 5, dice: full(u), out: true });
  t = rep(t, 'c', { t: 7600, rolls: 3, dice: '1234561234' });
  assert.deepEqual(t.result.winners, ['b', 'd']);
});

test('VA7: bộ vai Triều đình trong Mạo danh', () => {
  const mk = () => { const g = va.create(['a', 'b', 'c'], { rules: { court: true } }, rngOf(3)); g.cards = { a: [{ role: 'chief' }, { role: 'thief' }], b: [{ role: 'healer' }, { role: 'witch' }], c: [{ role: 'merchant' }, { role: 'merchant' }] }; g.coins = { a: 2, b: 2, c: 0 }; return g; };
  const quiet = (g) => { for (const u of va.waitingOn(g)) va.apply(g, u, { kind: 'pass' }, rngOf(1)); };
  let g = mk(); va.apply(g, 'a', { kind: 'tax' }, rngOf(1)); quiet(g);
  assert.deepEqual(g.coins, { a: 3, b: 1, c: 0 }, 'thu mỗi người có xu 1 xu');
  g = mk(); va.apply(g, 'a', { kind: 'steal', target: 'b' }, rngOf(1));
  assert.throws(() => va.apply(g, 'b', { kind: 'block', role: 'thief' }, rngOf(1)), /chặn/);
  quiet(g); assert.deepEqual(g.coins, { a: 4, b: 1, c: 0 });
  g = mk(); va.apply(g, 'a', { kind: 'peek', target: 'c' }, rngOf(1)); quiet(g);
  assert.deepEqual([va.view(g, 'a').peek, va.view(g, 'b').peek, va.view(g, null).peek], [{ u: 'c', role: 'merchant' }, null, null]);
  g = mk(); g.court = false;
  assert.throws(() => va.apply(g, 'a', { kind: 'peek', target: 'c' }, rngOf(1)));
});

test('Bot đấu bot và hết giờ: mọi trò, mọi kiểu đều kết thúc', () => {
  for (const kind of ['knuckle', 'yacht', 'farkle', 'deca', 'qwixx', 'qwinto', 'rails']) {
    const G = GAMES[kind];
    for (const [mode] of G.MODES ?? [[undefined]]) for (const n of new Set([G.MIN, G.MAX])) for (const clock of [0, 4]) {
      const s = play(kind, n, { mode }, 7 + clock, { a: 'easy', b: 'hard' }, clock);
      assert.ok(s.result.winners.length && s.result.text, `${kind} ${mode} ${n}`);
      assert.ok(JSON.stringify(s).length < 60000, `${kind}: trạng thái quá lớn`);
    }
  }
  for (const mode of ['cards', 'trap']) assert.equal(play('roles', 4, { mode, rules: { court: true } }, 5, {}, 5).phase, 'over');
});
test('Bot khó thắng bot dễ nhiều hơn', () => {
  for (const [kind, n] of [['knuckle', 60], ['yacht', 16], ['farkle', 40], ['deca', 30], ['qwixx', 40], ['qwinto', 24], ['rails', 8]]) {
    let hard = 0, easy = 0;
    for (let k = 1; k <= n; k++) { const s = play(kind, 2, {}, k, k % 2 ? { a: 'hard', b: 'easy' } : { a: 'easy', b: 'hard' }), h = k % 2 ? 'a' : 'b'; if (s.result.winners.length < 2) s.result.winners[0] === h ? hard++ : easy++; }
    console.log(kind, hard, easy);
    assert.ok(hard > easy, `${kind}: khó ${hard}, dễ ${easy}`);
  }
});
test('Gom mười viên: bot ở cả ba kiểu kết thúc ván', () => {
  for (const mode of ['ten', 'split', 'team']) for (let k = 1; k <= 10; k++) {
    const rng = rngOf(k * 13); let s = createGame({ kind: 'tenzi', seats: ['a', 'b', 'c'], opts: { mode }, rng }), n = 0;
    while (s.phase === 'play') { assert.ok(++n < 400); for (const u of publicFor(s).waiting) if (s.phase === 'play') s = submit(s, u, think('tenzi', {}, publicFor(s), u, 'medium', rng)); }
    assert.ok(s.result.winners.length);
  }
});
