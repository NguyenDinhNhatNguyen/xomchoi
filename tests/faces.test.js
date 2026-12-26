// Đoán người, DG1-DG8 in docs/fun-rules.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../js/games/fun/faces.js';
import { createGame, submit, timeout, publicFor, privateFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const at = (n) => F.FACES.findIndex((f) => f.name === n);
const make = (opts = {}, a = 'An', b = 'Hà') => { let s = createGame({ seats: ['a', 'b'], kind: 'faces', opts, rng: seeded(1) }); s = submit(s, 'a', { kind: 'hide', i: at(a) }); return submit(s, 'b', { kind: 'hide', i: at(b) }); };
const wait = (s) => publicFor(s).waiting;

test('DG1: 24 người, không ai giống hệt ai, đặc điểm nào cũng chia được nhóm', () => {
  assert.equal(F.FACES.length, 24); assert.equal(new Set(F.FACES.map((f) => f.name)).size, 24);
  assert.equal(new Set(F.FACES.map((f) => F.TRAITS.map((t) => f[t.id]).join())).size, 24);
  for (const t of F.TRAITS) t.values.forEach((v, k) => assert.ok(F.FACES.filter((f) => f[t.id] === k).length >= 4, `${t.name} ${v}`));
});
test('DG2: bí mật chỉ mình thấy, người xem không thấy, hết ván mới lật', () => {
  let s = createGame({ seats: ['a', 'b'], kind: 'faces', rng: seeded(1) }); assert.deepEqual(wait(s), ['a', 'b']);
  s = submit(s, 'a', { kind: 'hide', i: 3 }); assert.deepEqual(wait(s), ['b']); assert.throws(() => submit(s, 'a', { kind: 'hide', i: 4 })); assert.throws(() => submit(s, 'b', { kind: 'hide', i: 24 }));
  const x = submit(s, 'b', { kind: 'hide', i: 5 }), y = submit(s, 'b', { kind: 'hide', i: 9 });
  assert.deepEqual(privateFor(x, 'a'), privateFor(y, 'a')); assert.deepEqual(publicFor(x), publicFor(y)); assert.equal(privateFor(x, 'a').view.mine, 3); assert.equal(publicFor(x).view.mine, undefined);
  const z = submit(x, 'a', { kind: 'guess', i: 5 }); assert.equal(z.phase, 'play'); assert.equal(publicFor(z).view.reveal, undefined);
  assert.deepEqual(publicFor(submit(z, 'b', { kind: 'guess', i: 0 })).view.reveal, { a: 3, b: 5 });
});
test('DG3: hỏi đặc điểm, máy trả lời thật, người không khớp tự úp, đổi lượt', () => {
  let s = make(); s = submit(s, 'a', { kind: 'ask', trait: 'hair' }); const v = privateFor(s, 'a').view, gold = F.FACES[at('Hà')].hair;
  assert.deepEqual(v.asked, [['hair', gold]]); F.FACES.forEach((f, i) => assert.equal(v.down.includes(i), f.hair !== gold, f.name));
  assert.match(s.lines.at(-1).text, /^hỏi Màu tóc: Vàng/); assert.deepEqual(wait(s), ['b']);
  s = submit(s, 'b', { kind: 'ask', trait: 'hat' }); assert.throws(() => submit(s, 'a', { kind: 'ask', trait: 'hair' }), /đã hỏi/); assert.throws(() => submit(s, 'a', { kind: 'ask', trait: 'constructor' })); assert.throws(() => submit(s, 'b', { kind: 'ask', trait: 'eyes' }));
});
test('DG4: đoán sai thì mất lượt và gương mặt bị úp, bật luật thêm thì thua ngay', () => {
  let s = submit(make(), 'a', { kind: 'guess', i: at('My') }); assert.deepEqual(wait(s), ['b']); assert.ok(privateFor(s, 'a').view.down.includes(at('My')));
  s = submit(make({ rules: { strict: true } }), 'a', { kind: 'guess', i: at('My') }); assert.deepEqual(s.result.winners, ['b']);
});
test('DG5: bên đi trước đoán đúng thì bên kia còn một lượt đoán cuối', () => {
  const s = submit(make(), 'a', { kind: 'guess', i: at('Hà') }); assert.equal(s.phase, 'play'); assert.deepEqual(wait(s), ['b']); assert.throws(() => submit(s, 'b', { kind: 'ask', trait: 'hat' }), /đoán/);
  assert.deepEqual(submit(s, 'b', { kind: 'guess', i: at('An') }).result.winners, ['a', 'b']); assert.deepEqual(submit(s, 'b', { kind: 'guess', i: at('My') }).result.winners, ['a']); assert.deepEqual(timeout(s).result.winners, ['a']);
  let t = submit(make(), 'a', { kind: 'ask', trait: 'hat' }); t = submit(t, 'b', { kind: 'guess', i: at('An') }); assert.deepEqual(t.result.winners, ['b'], 'bên đi sau đoán đúng thì thắng ngay');
});
test('DG6: tự hỏi bằng lời, bên kia trả lời, tự tay úp gương mặt', () => {
  let s = make({ mode: 'free' }); assert.throws(() => submit(s, 'a', { kind: 'ask', trait: 'hat' }));
  for (const text of ['', '   ', 5, null, {}]) assert.throws(() => submit(s, 'a', { kind: 'ask', text }));
  s = submit(s, 'a', { kind: 'ask', text: `  Tóc   màu gì? ${'x'.repeat(200)}` }); assert.equal(privateFor(s, 'b').view.question.length, 80); assert.match(privateFor(s, 'b').view.question, /^Tóc màu gì\? x/); assert.deepEqual(wait(s), ['b']);
  s = submit(s, 'b', { kind: 'answer', text: 'Vàng nhé' }); assert.deepEqual(wait(s), ['a']); assert.deepEqual(privateFor(s, 'a').view.down, [], 'máy không tự úp');
  assert.throws(() => submit(s, 'a', { kind: 'ask', text: 'nữa' }), 'mỗi lượt một câu'); assert.throws(() => submit(s, 'a', { kind: 'fold', down: [99] }));
  s = submit(s, 'a', { kind: 'fold', down: [1, 2, 2] }); assert.deepEqual(privateFor(s, 'a').view.down, [1, 2]); assert.deepEqual(privateFor(s, 'b').view.down, []); assert.deepEqual(wait(s), ['b']);
  s = submit(s, 'b', { kind: 'ask', text: 'Có kính không?' }); s = submit(s, 'a', { kind: 'answer', text: 'Không' }); s = submit(s, 'b', { kind: 'fold', down: [] });
  s = submit(s, 'a', { kind: 'ask', text: 'Áo gì?' }); s = submit(s, 'b', { kind: 'answer', text: 'Đỏ' }); assert.deepEqual(privateFor(submit(s, 'a', { kind: 'fold', down: [2] }), 'a').view.down, [2], 'lật lại được nếu úp nhầm');
});
test('DG7: hết giờ thì mất lượt, chưa chọn người thì máy chọn', () => {
  let s = timeout(createGame({ seats: ['a', 'b'], kind: 'faces', rng: seeded(2) }), seeded(3)); assert.deepEqual(wait(s), ['a']); assert.ok(Number.isInteger(privateFor(s, 'b').view.mine));
  s = timeout(s); assert.deepEqual(wait(s), ['b']);
  let f = submit(make({ mode: 'free' }), 'a', { kind: 'ask', text: 'Tóc gì?' }); f = timeout(f); assert.deepEqual(wait(f), ['a'], 'không trả lời thì vẫn về người hỏi'); f = timeout(f); assert.deepEqual(wait(f), ['b']);
});
test('DG8: bot không đọc bí mật của đối thủ, kiểu tự hỏi không có bot', () => {
  assert.throws(() => createGame({ seats: ['a', 'bot_1'], kind: 'faces', opts: { mode: 'free' } }), /người thật/); assert.ok(createGame({ seats: ['a', 'bot_1'], kind: 'faces' }));
  const act = (s) => think('faces', privateFor(s, 'a').view, publicFor(s), 'a', 'hard', seeded(5)); assert.deepEqual(act(make({}, 'An', 'Hà')), act(make({}, 'An', 'Quân')));
  const len = { easy: 0, medium: 0, hard: 0 };
  for (const level of Object.keys(len)) for (let k = 1; k <= 60; k++) {
    const rng = seeded(k * 77); let s = createGame({ seats: ['a', 'b'], kind: 'faces', opts: { rules: { strict: k % 2 === 0 } }, rng }), n = 0;
    for (; s.phase === 'play' && n < 80; n++) { const u = wait(s)[0]; s = submit(s, u, think('faces', privateFor(s, u).view, publicFor(s), u, level, rng), rng); }
    assert.equal(s.phase, 'over'); len[level] += n / 60;
  }
  console.log('# trung bình số lượt', JSON.stringify(len)); assert.ok(len.hard <= len.easy);
});
