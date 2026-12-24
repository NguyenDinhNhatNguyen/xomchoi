// Đoán bài hát, BH1-BH7 (docs/fun-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import * as songs from '../js/games/fun/songs.js';

const start = (seats, opts = {}) => createGame({ kind: 'songs', seats, opts: { rounds: 5, mode: 'turns', host: 'a', ...opts }, rng: () => 0.3 });
const ask = (s, u, answer = 'Mặt Trời Xanh', more = {}) => submit(s, u, { kind: 'ask', type: 'title', answer, clue: 'nhạc thiếu nhi', ...more });
const guess = (s, u, text) => submit(s, u, { kind: 'try', text });

test('BH1: xoay vòng cần 3 người và đổi DJ mỗi câu; chủ phòng làm DJ cả ván', () => {
  assert.throws(() => start(['a', 'b']), /3 người/);
  let s = start(['a', 'b', 'c']);
  const djs = [];
  while (s.phase === 'play') { djs.push(publicFor(s).view.dj); s = timeout(s); }
  assert.deepEqual(djs, ['a', 'b', 'c', 'a', 'b']);
  s = start(['b', 'a', 'c'], { mode: 'host' });
  for (let k = 0; k < 5; k++) { assert.equal(publicFor(s).view.dj, 'a'); s = timeout(s); }
  assert.equal(s.phase, 'over');
  assert.equal(start(['a', 'b'], { mode: 'host' }).phase, 'play');
});

test('BH2: đề phải hợp lệ, gợi ý tối đa 60 chữ cái, không ai ngoài DJ thấy đáp án', () => {
  let s = start(['a', 'b', 'c']);
  assert.throws(() => ask(s, 'b'));
  for (const bad of [{ answer: ' !? ' }, { answer: 'x'.repeat(61) }, { clue: 'x'.repeat(61) }, { type: 'mp3' }, { clue: 'bài mat troi xanh đó' }, { type: 'blank', clue: '' }]) assert.throws(() => ask(s, 'a', 'Mặt Trời Xanh', bad), undefined, JSON.stringify(bad));
  s = ask(s, 'a');
  const seen = [publicFor(s), privateFor(s, 'b'), privateFor(s, 'c')];
  assert.ok(!/trời xanh/i.test(JSON.stringify(seen)));
  assert.equal(privateFor(s, 'a').view.answer, 'Mặt Trời Xanh');
  assert.deepEqual(publicFor(s).view.q.sizes, [3, 4, 4]);
});

test('BH3, BH5: đoán không cần dấu, đoán lại thoải mái, điểm 15 13 11 10, DJ 5 điểm khi không phải ai cũng đoán ra', () => {
  let s = ask(start(['a', 'b', 'c', 'd', 'e', 'f']), 'a');
  assert.throws(() => guess(s, 'a', 'mat troi xanh'));
  for (let k = 0; k < 5; k++) s = guess(s, 'b', 'sai ' + k);
  assert.equal(privateFor(s, 'b').view.tries, 5);
  for (const u of 'bcde') s = guess(s, u, ' MAT troi, xanh! ');
  assert.throws(() => guess(s, 'b', 'mat troi xanh'));
  s = submit(s, 'f', { kind: 'quit' });
  assert.deepEqual(s.g.scores, { a: 5, b: 15, c: 13, d: 11, e: 10, f: 0 });
  assert.equal(publicFor(s).view.last.answer, 'Mặt Trời Xanh');
  s = ask(s, 'b');
  for (const u of 'acdef') s = guess(s, u, 'mặt trời xanh');
  assert.equal(s.g.scores.b, 15, 'ai cũng đoán ra thì DJ không có điểm');
  s = timeout(ask(s, 'c'));
  assert.equal(s.g.scores.c, 13 + 13, 'không ai đoán ra thì DJ không có điểm');
});

test('BH4: chỉ DJ thấy câu đoán sai và tính đúng được', () => {
  let s = guess(ask(start(['a', 'b', 'c']), 'a'), 'b', 'mat troi xang');
  assert.deepEqual(privateFor(s, 'a').view.misses, [{ u: 'b', text: 'mat troi xang' }]);
  assert.equal(privateFor(s, 'c').view.misses, null);
  assert.equal(publicFor(s).view.misses, null);
  assert.throws(() => submit(s, 'c', { kind: 'accept', u: 'b' }));
  assert.throws(() => submit(s, 'a', { kind: 'accept', u: 'c' }), undefined, 'c chưa đoán gì');
  s = submit(s, 'a', { kind: 'accept', u: 'b' });
  assert.equal(s.g.scores.b, 15);
  assert.throws(() => submit(s, 'a', { kind: 'accept', u: 'b' }));
});

test('BH6: DJ có 90 giây ra đề, đoán theo giờ đã chọn; kiểu chủ phòng không tính điểm chủ phòng', () => {
  assert.deepEqual(songs.SECONDS, [60, 90, 120]);
  let s = start(['a', 'b'], { mode: 'host' });
  assert.equal(songs.clockSec(s.g), 90);
  const k = songs.clockKey(s.g);
  s = ask(s, 'a');
  assert.equal(songs.clockSec(s.g), null);
  assert.notEqual(songs.clockKey(s.g), k);
  s = guess(s, 'b', 'mat troi xanh');
  assert.deepEqual(s.g.scores, { b: 15 });
  while (s.phase === 'play') s = timeout(s);
  assert.deepEqual([s.result.winners, s.result.losers], [['b'], []]);
});

test('BH7: chữ đầu chỉ hiện sau nửa thời gian của câu đang đoán', () => {
  let s = start(['a', 'b', 'c']);
  s.g.hinted = true; // the host clock may set this while the DJ is still typing
  s = ask(s, 'a');
  assert.equal(publicFor(s).view.q.first, null);
  s.g.hinted = true;
  assert.deepEqual(publicFor(s).view.q.first, ['M', 'T', 'X']);
});

test('Không ai đoán được câu nào thì không có người thắng; DJ bỏ lượt được', () => {
  let s = start(['a', 'b', 'c']);
  s = submit(s, 'a', { kind: 'skip' });
  assert.equal(publicFor(s).view.dj, 'b');
  while (s.phase === 'play') s = timeout(s);
  assert.deepEqual(s.result.winners, []);
});
