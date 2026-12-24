// Đoán chữ: Đố vui (DV), Sóng não (SN), Mật lệnh (ML), Vẽ đoán (VD) in docs/fun-rules.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';
import * as dv from '../js/games/fun/quiz.js';
import * as sn from '../js/games/fun/wave.js';
import * as ml from '../js/games/fun/codes.js';
import { DRAW, CODEWORDS, PAIRS, QUIZ } from '../js/games/fun/wordbank.js';
import { fold } from '../js/games/fun/util.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);

test('Kho chữ đủ số lượng và không trùng', () => {
  assert.ok(DRAW.length >= 200 && CODEWORDS.length >= 200);
  assert.equal(new Set(DRAW.map(fold)).size, DRAW.length, 'từ vẽ không trùng cả khi bỏ dấu, vì người đoán có thể gõ không dấu');
  assert.equal(new Set(CODEWORDS.map((w) => w.toLowerCase())).size, CODEWORDS.length);
  assert.ok(PAIRS.length >= 40 && PAIRS.every((p) => p.length === 2));
  assert.ok(QUIZ.length >= 120);
  for (const q of QUIZ) assert.equal(new Set(q.slice(1)).size, 4, `đáp án trùng trong: ${q[0]}`);
  assert.equal(new Set(QUIZ.map((q) => q[0])).size, QUIZ.length);
});

test('VD: so chữ bỏ qua dấu, hoa thường và khoảng trắng', () => {
  assert.equal(fold('  Con   MÈO '), fold('con meo'));
  assert.equal(fold('đèn lồng'), 'den long');
});

test('DV1-DV3: cùng trả lời, đúng được 10, người đúng đầu tiên thêm 5', () => {
  let s = createGame({ seats: ['a', 'b', 'c'], kind: 'quiz', opts: { rounds: 5 }, rng: seeded(1) });
  const ok = s.g.qs[0].ok, wrong = (ok + 1) % 4;
  s = submit(s, 'b', { kind: 'answer', i: ok });
  assert.throws(() => submit(s, 'b', { kind: 'answer', i: ok }), /đã trả lời/);
  s = submit(s, 'a', { kind: 'answer', i: ok });
  assert.equal(s.g.at, 0, 'chờ đủ người');
  s = submit(s, 'c', { kind: 'answer', i: wrong });
  assert.deepEqual(s.g.scores, { a: 10, b: 15, c: 0 });
  assert.equal(s.g.at, 1);
  assert.equal(publicFor(s).view.q.ok, undefined, 'không lộ đáp án câu đang hỏi');
  assert.equal(privateFor(s, 'a').view.key, null);
});

test('DV4: câu hỏi riêng của chủ phòng được hỏi trước', () => {
  const s = createGame({ seats: ['a'], kind: 'quiz', opts: { rounds: 5, questions: ['Nhà mình nuôi con gì? | Mèo | Chó | Cá', 'dòng hỏng'] }, rng: seeded(2) });
  assert.equal(s.g.qs[0].q, 'Nhà mình nuôi con gì?');
  assert.equal(s.g.qs[0].a[s.g.qs[0].ok], 'Mèo');
  assert.equal(dv.parseCustom(['a | b']).length, 0);
});

test('SN2-SN4: người gợi ý thấy vị trí, đoán gần được nhiều điểm', () => {
  let s = createGame({ seats: ['a', 'b', 'c'], kind: 'wave', rng: seeded(3) });
  const target = s.g.target;
  assert.equal(privateFor(s, 'a').view.target, target);
  assert.equal(privateFor(s, 'b').view.target, null);
  s = submit(s, 'a', { kind: 'clue', clue: 'kem' });
  s = submit(s, 'b', { kind: 'guess', x: target });
  s = submit(s, 'c', { kind: 'guess', x: target > 50 ? target - 30 : target + 30 });
  assert.deepEqual(s.g.last.pts, { b: 4, c: 0, a: 2 });
  assert.deepEqual([sn.pointsFor(5), sn.pointsFor(12), sn.pointsFor(20), sn.pointsFor(21)], [4, 3, 2, 0]);
  assert.equal(s.g.round, 1);
});

test('ML2-ML6: bàn 25 chữ, đoán đúng đi tiếp, sai thì qua lượt, trúng bom thì thua', () => {
  let s = createGame({ seats: ['a', 'b', 'c', 'd'], kind: 'codes', rng: seeded(4) });
  const key = s.g.key;
  assert.deepEqual([key.filter((k) => k === 0).length, key.filter((k) => k === 1).length, key.filter((k) => k === 'n').length, key.filter((k) => k === 'x').length], [9, 8, 7, 1]);
  assert.equal(publicFor(s).view.shown.every((x) => x == null), true, 'người xem không thấy màu');
  assert.equal(privateFor(s, 'a').view.shown.filter((x) => x != null).length, 25, 'đội trưởng thấy hết');
  assert.equal(privateFor(s, 'c').view.shown.filter((x) => x != null).length, 0);
  const onBoard = s.g.words[0];
  assert.throws(() => submit(s, 'a', { kind: 'clue', word: onBoard.toUpperCase(), n: 1 }), /trùng/);
  s = submit(s, 'a', { kind: 'clue', word: 'qwerty', n: 1 });
  const red = key.indexOf(0), blue = key.indexOf(1), bomb = key.indexOf('x');
  s = submit(s, 'c', { kind: 'pick', i: red });
  assert.equal(s.g.turn, 0, 'đúng thì đoán tiếp');
  s = submit(s, 'c', { kind: 'pick', i: blue });
  assert.equal(s.g.turn, 1, 'chọn ô đội bạn thì qua lượt');
  s = submit(s, 'b', { kind: 'clue', word: 'zxcvb', n: 2 });
  s = submit(s, 'd', { kind: 'pick', i: bomb });
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.result.winners.sort(), ['a', 'c']);
});

test('VD2-VD5: người vẽ thấy từ, đoán đúng thì có điểm, mọi người đúng thì sang lượt', () => {
  let s = createGame({ seats: ['a', 'b', 'c'], kind: 'draw', rng: seeded(5) });
  const w = privateFor(s, 'a').view.word;
  assert.ok(w);
  assert.equal(privateFor(s, 'b').view.word, null);
  s = submit(s, 'a', { kind: 'stroke', pts: [[0, 0], [500, 500]], c: 1, w: 10 });
  assert.throws(() => submit(s, 'a', { kind: 'stroke', pts: [[0, 2000]] }), /không hợp lệ/);
  s = submit(s, 'b', { kind: 'guess', text: 'không phải' });
  assert.equal(s.g.got.length, 0);
  s = submit(s, 'b', { kind: 'guess', text: fold(w).toUpperCase() });
  assert.equal(privateFor(s, 'b').view.word, w, 'đoán đúng thì thấy từ');
  s = submit(s, 'c', { kind: 'guess', text: w });
  assert.deepEqual(s.g.scores, { a: 6, b: 10, c: 8 });
  assert.equal(s.g.round, 1);
  assert.equal(s.g.strokes.length, 0);
});

test('Hết giờ và bot Đố vui: ván nào cũng kết thúc', () => {
  for (const [kind, n] of [['wave', 4], ['codes', 5], ['draw', 3], ['quiz', 4]]) {
    let s = createGame({ seats: Array.from({ length: n }, (_, i) => `p${i}`), kind, rng: seeded(n) });
    for (let k = 0; k < 500 && s.phase === 'play'; k++) s = timeout(s);
    assert.equal(s.phase, 'over', kind);
  }
  for (const level of ['easy', 'medium', 'hard']) {
    const rng = seeded(9);
    let s = createGame({ seats: ['bot_1', 'bot_2', 'bot_3'], kind: 'quiz', opts: { rounds: 20 }, rng });
    while (s.phase === 'play') { const u = publicFor(s).waiting[0]; s = submit(s, u, think('quiz', privateFor(s, u).view, publicFor(s), u, level, rng)); }
    const best = Math.max(...Object.values(s.g.scores));
    assert.ok(best > 0 && best <= 20 * 15);
  }
});
