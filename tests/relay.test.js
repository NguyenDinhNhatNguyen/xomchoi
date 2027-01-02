// Tam sao thất bản (TS) and the word choices of Vẽ đoán (VD8, VD9) in docs/fun-rules.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, submit, timeout, publicFor, privateFor } from '../js/games/fun/engine.js';
import { pack, unpack, TEXT, clockKey, clockSec } from '../js/games/fun/relay.js';
import { DRAW, DRAW_THEMES } from '../js/games/fun/wordbank.js';
import { fold } from '../js/games/fun/util.js';

const people = (n) => Array.from({ length: n }, (_, i) => `p${i}`);
const ink = (x) => pack([{ c: 1, w: 2, pts: [[x, 10], [500, 1000]] }]);
const page = (s, u) => (s.g.step % 2 ? { kind: 'put', step: s.g.step, ink: ink(s.seats.indexOf(u)) } : { kind: 'put', step: s.g.step, text: `câu ${u} ${s.g.step}` });
const all = (s) => s.seats.reduce((t, u) => submit(t, u, page(t, u)), s);

for (const n of [4, 5, 8, 12]) test(`TS3-TS4: ${n} người, mỗi chuỗi qua mỗi người đúng một lần, viết và vẽ xen kẽ`, () => {
  let s = createGame({ seats: people(n), kind: 'relay' });
  for (let i = 0; i < n; i++) s = all(s);
  assert.equal(s.g.phase, 'show');
  s.g.chains.forEach((c, i) => {
    assert.equal(c[0].u, s.g.seats[i]); assert.equal(new Set(c.map((e) => e.u)).size, n);
    c.forEach((e, k) => assert.ok(k % 2 ? e.ink && !e.text : e.text && !e.ink));
  });
});

test('TS5: mỗi người chỉ thấy trang ngay trước, bàn chung không lộ gì', () => {
  let s = all(createGame({ seats: people(5), kind: 'relay' }));
  for (const u of s.seats) {
    const t = privateFor(s, u).view, from = s.g.seats[(s.g.seats.indexOf(u) + 4) % 5];
    assert.equal(t.type, 'draw'); assert.equal(t.see.text, `câu ${from} 0`);
  }
  s = all(s);
  assert.ok(privateFor(s, 'p0').view.see.ink); assert.equal(privateFor(s, 'p0').view.type, 'guess');
  assert.ok(!JSON.stringify(publicFor(s).view).includes('câu'));
});

test('TS6: gửi rồi vẫn sửa được khi còn người chưa xong, trang tới trễ không lọt sang lượt sau', () => {
  let s = createGame({ seats: people(4), kind: 'relay' });
  s = submit(s, 'p0', { kind: 'put', step: 0, text: 'một' });
  s = submit(s, 'p0', { kind: 'put', step: 0, text: `  hai   ba ${'x'.repeat(200)}` });
  assert.ok(s.g.put.p0.text.startsWith('hai ba')); assert.equal(s.g.put.p0.text.length, TEXT);
  s = all(s);
  assert.throws(() => submit(s, 'p0', { kind: 'put', step: 0, text: 'trễ' }));
  for (const bad of ['', 'zz', '9', '0abc', `0${'a'.repeat(6000)}`, null]) assert.throws(() => submit(s, 'p0', { kind: 'put', step: 1, ink: bad }));
  assert.throws(() => submit(createGame({ seats: people(4), kind: 'relay' }), 'p0', { kind: 'put', step: 0, text: '   ' }));
});

test('TS7: hết giờ thì máy điền, chuỗi vẫn chơi tiếp tới hết', () => {
  let s = createGame({ seats: people(4), kind: 'relay' }), turns = 0;
  while (s.phase === 'play' && turns++ < 100) s = timeout(s);
  assert.equal(s.phase, 'over'); assert.equal(turns, 4 + 4 * 4);
  for (const c of s.g.chains) { assert.ok(c[0].text); assert.equal(c[2].text, c[0].text); assert.ok(c.every((e) => e.late)); }
});

test('TS8: chủ chuỗi hoặc chủ phòng lật trang, bấm trùng không nhảy hai trang', () => {
  let s = createGame({ seats: people(4), kind: 'relay', opts: { host: 'p0' } });
  for (let i = 0; i < 4; i++) s = all(s);
  const owner = s.g.seats[0], other = s.seats.find((u) => u !== owner && u !== 'p0'), go = { kind: 'next', c: 0, k: 0 };
  assert.throws(() => submit(s, other, go));
  const t = submit(s, 'p0', go);
  assert.deepEqual(t.g.at, { c: 0, k: 1 }); assert.throws(() => submit(t, owner, go));
  assert.equal(publicFor(s).view.pages.length, 1); assert.equal(publicFor(t).view.pages.length, 2);
  for (s = t; s.phase === 'play';) s = submit(s, s.g.seats[s.g.at.c], { kind: 'next', ...s.g.at });
  assert.equal(publicFor(s).view.chains.length, 4); assert.deepEqual(s.result.winners, []);
});

test('TS8: mở hết trang cuối thì đồng hồ vẫn đọc được, ván kết thúc bình thường', () => {
  let s = createGame({ seats: people(4), kind: 'relay' });
  for (const keys = new Set(); s.phase === 'play'; s = timeout(s)) { const k = clockKey(s.g); assert.ok(!keys.has(k), k); keys.add(k); }
  assert.doesNotThrow(() => { clockKey(s.g); clockSec(s.g); });
});

test('TS2: ván nhanh chỉ 5 trang mỗi chuỗi', () => {
  assert.equal(createGame({ seats: people(9), kind: 'relay', opts: { mode: 'short' } }).g.steps, 5);
  assert.equal(createGame({ seats: people(4), kind: 'relay', opts: { mode: 'short' } }).g.steps, 4);
});

test('TS9: hình vẽ đóng gói rồi mở ra vẫn đúng, hình quá dài thì tự thưa bớt', () => {
  const one = [{ c: 7, w: 2, pts: [[0, 0], [1000, 1000]] }, { c: 0, w: 0, pts: [[3, 999]] }];
  assert.deepEqual(unpack(pack(one)), one);
  const big = pack(Array.from({ length: 150 }, () => ({ c: 3, w: 1, pts: Array.from({ length: 160 }, (_, i) => [i, i]) })));
  assert.ok(big.length <= 5000 && unpack(big).length === 150);
  assert.deepEqual(unpack(''), []);
});

test('VD8: chọn chủ đề thì từ nào cũng thuộc chủ đề đó', () => {
  assert.equal(new Set(DRAW).size, DRAW.length);
  for (const k of Object.keys(DRAW_THEMES)) {
    assert.ok(DRAW_THEMES[k].length >= 24, `${k} đủ cho 12 người`);
    const g = createGame({ seats: people(12), kind: 'draw', opts: { mode: k } }).g;
    assert.equal(g.words.length, 24); assert.ok(g.words.every((w) => DRAW_THEMES[k].includes(w)));
  }
});

test('VD9: từ của nhóm được dùng trước, thiếu thì lấy thêm, bỏ từ trùng', () => {
  const g = (q, n = 3) => createGame({ seats: people(n), kind: 'draw', opts: { questions: q } }).g.words;
  const few = g(['Trà  đá, lẩu cua', 'TRA DA', '', 'x'.repeat(60)]);
  assert.equal(few.length, 6); assert.deepEqual(new Set(few.slice(0, 2)), new Set(['Trà đá', 'lẩu cua'])); assert.ok(few.slice(2).every((w) => DRAW.includes(w)));
  const own = ['một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy'];
  assert.ok(g(own).every((w) => own.includes(w)));
  assert.equal(new Set(g(['con mèo', 'con chó']).map(fold)).size, 6);
});
