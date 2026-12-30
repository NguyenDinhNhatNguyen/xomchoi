// Chơi liên tiếp nhiều ván (NV1-NV6 in docs/fun-rules.md) and the endless option (KG1-KG4).
import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, record, winnersOf, leaders, WAIT } from '../js/series.js';
import { createGame, submit, timeout, stop, publicFor, GAMES } from '../js/games/fun/engine.js';

const over = (round, winners, seats = ['a', 'b', 'c']) => ({ phase: 'over', round, seats, result: { winners } });
const seeded = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;

test('NV1: người thắng của từng loại màn hình', () => {
  assert.deepEqual(winnersOf(over(1, ['a'])), ['a']);
  assert.deepEqual(winnersOf({ seats: ['a', 'b'], result: { winner: 'b' } }), ['b']);
  assert.deepEqual(winnersOf({ seats: ['a', 'b'], result: { winner: null } }), []);
  assert.deepEqual(winnersOf({ seats: ['a', 'b', 'c'], result: { winner: null, change: { a: 10, b: -20, c: 10 } } }), ['a', 'c']);
  assert.deepEqual(winnersOf({ seats: ['a', 'b'], result: { winner: null, change: { a: 0, b: 0 } } }), []);
  assert.deepEqual(winnersOf({ seats: ['a', 'b', 'c', 'd'], team: ['a', 'c'], winner: 'a' }), ['a', 'c']);
  assert.deepEqual(winnersOf({ seats: ['a', 'b'], winner: 'a' }), ['a']);
  assert.deepEqual(winnersOf(over(1, ['a', 'b', 'c'])), [], 'cả bàn cùng thắng là hòa');
});

test('NV2: tỉ số tăng sau mỗi ván và hẹn giờ sang ván mới', () => {
  let s = record(fresh(3), over(1, ['a']), 1000);
  assert.deepEqual(s.wins, { a: 1, b: 0, c: 0 });
  assert.equal(s.played, 1);
  assert.equal(s.nextAt, 1000 + WAIT);
  assert.equal(record(s, over(1, ['a']), 2000), s, 'một ván không tính hai lần');
  s = record(s, over(2, []), 3000);
  assert.deepEqual([s.played, s.wins.a, s.last], [2, 1, []], 'hòa không cộng cho ai');
});

test('NV3: đủ số ván thì xong trận, hòa điểm thì cùng dẫn đầu', () => {
  let s = fresh(3);
  for (const [r, w] of [[1, ['a']], [2, ['b']], [3, ['c']]]) s = record(s, over(r, w), 0);
  assert.equal(s.done, true);
  assert.equal(s.nextAt, null);
  assert.deepEqual(leaders(s), ['a', 'b', 'c']);
});

test('NV4: hai người thì dừng khi một bên thắng quá nửa, ba người thì không', () => {
  let s = record(record(fresh(3), over(1, ['a'], ['a', 'b']), 0), over(2, ['a'], ['a', 'b']), 0);
  assert.equal(s.done, true);
  s = record(record(fresh(3), over(1, ['a']), 0), over(2, ['a']), 0);
  assert.equal(s.done, false);
});

test('NV5: không giới hạn thì không tự xong, một ván thì không ghi tỉ số', () => {
  let s = fresh(0);
  for (let r = 1; r <= 30; r++) s = record(s, over(r, ['a'], ['a', 'b']), 0);
  assert.deepEqual([s.done, s.played, s.wins.a], [false, 30, 30]);
  const one = fresh(1);
  assert.equal(record(one, over(1, ['a']), 0), one);
});

const endless = (kind, extra = {}) => createGame({ seats: ['a', 'b'], kind, opts: { rules: { endless: true }, ...extra }, rng: seeded() });

test('KG1: Ghép đất hết chồng thì xáo thêm, chủ phòng dừng thì tính điểm', () => {
  const rng = seeded(3);
  let s = endless('land', { mode: 'short' });
  for (let i = 0; i < 400 && s.g.cells.length < 60; i++) s = timeout(s, rng);
  assert.equal(s.phase, 'play');
  assert.ok(s.g.cells.length >= 60, `mới ghép ${s.g.cells.length} ô`);
  s = stop(s);
  assert.equal(s.phase, 'over');
  assert.ok(s.result.winners.length);
});

test('KG2: Xếp chữ và Nhìn hình ra câu mới mãi', () => {
  for (const kind of ['jumble', 'rebus']) {
    const rng = seeded(5);
    let s = endless(kind, { rounds: 5 }), keys = new Set();
    for (let i = 0; i < 50; i++) { keys.add(String(GAMES[kind].clockKey(s.g))); s = timeout(s, rng); }
    assert.equal(s.phase, 'play', kind);
    assert.equal(keys.size, 50, 'mỗi câu có đồng hồ riêng');
    assert.equal(publicFor(s).view.at, 50);
    assert.equal(publicFor(s).view.total, null);
    assert.equal(stop(s).phase, 'over');
  }
});

test('KG3: Lật hình hết bàn thì ra bàn mới, điểm cộng dồn', () => {
  let s = endless('memory');
  const gid = s.g.gid, first = [...s.g.cells];
  for (let f = 0; f < 8; f++) for (const i of first.flatMap((c, k) => (c === f ? [k] : []))) s = submit(s, s.g.seats[s.g.turn], { kind: 'flip', i }, seeded(9));
  assert.equal(s.phase, 'play');
  assert.notEqual(s.g.gid, gid);
  assert.ok(s.g.taken.every((x) => x == null));
  assert.equal(s.g.scores.a, 8);
  assert.deepEqual(stop(s).result.winners, ['a']);
});

test('KG4: không bật thì không dừng giữa chừng được', () => {
  for (const kind of ['land', 'jumble', 'memory']) assert.throws(() => stop(createGame({ seats: ['a', 'b'], kind, rng: seeded() })), /không giới hạn/);
});
