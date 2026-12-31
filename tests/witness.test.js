// Nhân chứng kiệm lời: NC rules in docs/fun-rules.md, checked against the written rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../js/games/fun/witness.js';
import { CASES } from '../js/games/fun/witness-cases.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { hasPic } from '../js/pics.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const start = (seats = ['w', 'a', 'b'], opts = {}, hand) => { const s = createGame({ seats, kind: 'witness', opts: { mode: 'normal', caseNo: 3, ...opts }, rng: seeded(5) }); if (hand) { s.g.deck = [...s.g.hand, ...s.g.deck].filter((k) => !hand.includes(k)); s.g.hand = [...hand, ...s.g.deck.splice(0, W.HAND - hand.length)]; } return s; };
const run = (s, ...acts) => acts.reduce((x, [u, act]) => submit(x, u, act, seeded(9)), s);
const EV = ['w', { kind: 'evidence', i: 0 }], both = (card, q) => [['a', { kind: 'vote', card, q }], ['b', { kind: 'vote', card }]];

test('12 vụ án: đủ mục, vật chứng và lời dẫn không lộ đáp án', () => {
  assert.equal(CASES.length, 12); assert.equal(new Set(CASES.map((c) => c.name)).size, 12);
  for (const c of CASES) {
    const n = c.level === 0 ? 4 : 6, plain = (s) => ` ${s.toLowerCase().normalize('NFC').split(/[^\p{L}\p{N}]+/u).join(' ').trim()} `;
    assert.equal(c.items.length, n, c.name); assert.equal((c.story.match(/\[/g) ?? []).length, n, c.name);
    assert.ok(c.ev.length >= W.ROUNDS + 2, `${c.name}: đủ cho 3 vòng và lá mở thêm`); assert.equal(new Set(c.items.map((i) => i.cat)).size, n);
    for (const it of c.items) {
      assert.ok(it.a && it.hint && W.matches(it, it.a), `${c.name} ${it.cat}`);
      for (const text of [c.name, c.intro, it.hint, ...c.ev]) assert.ok(!plain(text).includes(plain(it.a)), `${c.name}: "${text}" chứa "${it.a}"`);
      assert.equal(c.items.filter((o) => W.matches(o, it.a)).length, 1, `${c.name}: "${it.a}" chỉ đúng cho một mục`);
    }
  }
});
test('Lá điều tra: đủ kiểu, giá 1-3, hình có thật', () => {
  assert.equal(new Set(W.CARDS.map((c) => c.key)).size, W.CARDS.length); assert.ok(W.CARDS.every((c) => [1, 2, 3].includes(c.cost)));
  assert.ok(W.PIC_KEYS.length >= 24 && new Set(W.PIC_KEYS).size === W.PIC_KEYS.length); for (const p of W.PIC_KEYS) assert.ok(hasPic(p), p);
  assert.ok(!start().g.deck.concat(start().g.hand).includes('mime')); const l = start(undefined, { rules: { live: true } }).g; assert.ok([...l.deck, ...l.hand].includes('mime'));
});
test('Chỉ nhân chứng thấy câu chuyện, hết ván mới mở cho mọi người', () => {
  const s = start(), secret = JSON.stringify([publicFor(s), privateFor(s, 'a')]);
  assert.ok(privateFor(s, 'w').view.story.includes('hải đăng')); assert.ok(!secret.includes('hải đăng') && !secret.includes(CASES[3].ev[0]));
  const o = CASES[3].items.reduce((x, it, i) => submit(x, 'a', { kind: 'guess', cat: i, text: it.a }), run(s, EV)); assert.equal(o.phase, 'over'); assert.ok(publicFor(o).view.story);
});
test('Mỗi vòng một vật chứng, giờ theo mức, 2 người được thêm 1 giờ', () => {
  assert.deepEqual(['easy', 'normal', 'hard'].map((mode) => run(start(undefined, { mode }), EV).g.time), [6, 5, 4]); assert.equal(run(start(['w', 'a']), EV).g.time, 6);
  assert.throws(() => run(start(), ['a', { kind: 'evidence', i: 0 }])); assert.equal(start().g.hand.length, 8);
});
test('Dùng lá cần quá nửa nhóm đồng ý và đủ giờ', () => {
  const s = run(start(undefined, {}, ['blurt', 'free', 'more', 'line']), EV), one = submit(s, 'a', { kind: 'vote', card: 'blurt' });
  assert.equal(one.g.phase, 'ask'); assert.equal(one.g.time, 5);
  const two = submit(one, 'b', { kind: 'vote', card: 'blurt' }); assert.equal(two.g.phase, 'answer'); assert.equal(two.g.time, 4); assert.ok(!two.g.hand.includes('blurt'));
  assert.throws(() => submit(s, 'w', { kind: 'vote', card: 'blurt' })); assert.deepEqual([1, 2, 3, 4].map(W.need), [1, 2, 2, 3]);
  const poor = structuredClone(s); poor.g.time = 2; assert.throws(() => submit(poor, 'a', { kind: 'vote', card: 'free' }), /Không đủ giờ/);
});
test('Một từ: tối đa hai tiếng, không chứa chữ của đáp án', () => {
  const s = run(start(undefined, {}, ['blurt']), EV, ...both('blurt'));
  for (const text of ['', 'ánh đèn dầu', 'dầu hỏa', 'đốt', 'Hải đăng']) assert.throws(() => submit(s, 'w', { kind: 'answer', text }), Error, text);
  const r = submit(s, 'w', { kind: 'answer', text: 'cô đơn' }); assert.equal(r.g.phase, 'ask'); assert.deepEqual(r.g.clues, [{ card: 'blurt', q: null, round: 0, text: 'cô đơn' }]);
});
test('Vẽ: đúng số nét, tọa độ hợp lệ', () => {
  const s = run(start(undefined, {}, ['line']), EV, ...both('line')), k = { c: 1, pts: [[0, 0], [500, 400]] };
  assert.throws(() => submit(s, 'w', { kind: 'answer', strokes: [k, k] })); assert.throws(() => submit(s, 'w', { kind: 'answer', strokes: [{ pts: [[0, 2000]] }] })); assert.throws(() => submit(s, 'w', { kind: 'answer', strokes: [] }));
  assert.deepEqual(submit(s, 'w', { kind: 'answer', strokes: [k] }).g.clues[0].strokes, [k]);
});
test('Các kiểu trả lời khác', () => {
  const ask = (card, q, act, pre = (x) => x) => { const s = pre(run(start(undefined, {}, [card]), EV)); s.g.time = 5; const r = run(s, ...both(card, q)); return act ? submit(r, 'w', { kind: 'answer', ...act }).g.clues.at(-1) : r.g.clues.at(-1); };
  assert.deepEqual(ask('count').counts, [4, 2, 1, 2, 1, 2], 'máy tự trả lời');
  assert.equal(ask('torn', null, { cat: 1 }).text, 'H _ _   D _ _'.replace('D _ _', 'D _ _')); assert.equal(ask('echo', null, { cat: 4 }).text, '_ ó _ _');
  assert.equal(ask('pocket', null, { list: [0, 3] }).pics.length, 2); assert.throws(() => ask('pocket', null, { list: [] }));
  assert.deepEqual(ask('hour', null, { at: [9] }).at, [9]); assert.throws(() => ask('ruler', null, { at: [1, 2] }));
  const y = ask('yes', 'Có ai chết không?', { say: 'no' }); assert.deepEqual([y.q, y.say], ['Có ai chết không?', 'no']); assert.throws(() => ask('yes', '', { say: 'no' }));
  assert.deepEqual(ask('sieve', 'lửa, biển , biển, núi', { list: [0, 1] }), { card: 'sieve', q: ['lửa', 'biển', 'núi'], round: 0, hits: [0, 1] });
  assert.equal(ask('about', 2, { text: 'gió' }).q, 2); assert.equal(ask('more', null, { i: 2 }).ev, CASES[3].ev[2]); assert.throws(() => ask('more', null, { i: 0 }), /chưa mở/);
  assert.deepEqual([ask('body', null, { x: 50, y: 120 }).y, ask('sense', null, { i: 1 }).i], [120, 1]); assert.throws(() => ask('thread', null), /hai manh mối/);
  const l = ask('thread', null, { list: [0, 1], cat: 2 }, (s) => { s.g.clues = [{ card: 'blurt', text: 'x' }, { card: 'blurt', text: 'y' }]; return s; }); assert.deepEqual([l.link, l.cat], [[0, 1], 2]);
});
test('Chấm vòng, đổi lá, sang vòng mới, vòng 3 thì nộp lời giải', () => {
  let s = run(start(undefined, {}, ['blurt', 'line']), EV, ['a', { kind: 'guess', cat: 0, text: 'ông gác hải đăng' }], ['b', { kind: 'guess', cat: 0, text: 'thuyền trưởng' }], ...both('stop'));
  assert.equal(s.g.phase, 'check'); assert.deepEqual(privateFor(s, 'w').view.auto, [2, 0, 0, 0, 0, 0], 'đã nói đúng một lần là được tính');
  s = submit(s, 'w', { kind: 'grade', marks: [2, 1, 0, 0, 0, 0] }); assert.deepEqual([s.g.phase, s.g.round], ['evidence', 1]);
  s = run(s, ['a', { kind: 'swap', card: 'line' }]); assert.throws(() => run(s, EV), /chưa mở/);
  s = run(s, ['w', { kind: 'evidence', i: 1 }]); assert.ok(!s.g.hand.includes('line') && s.g.hand.includes('blurt')); assert.deepEqual([s.g.hand.length, s.g.time], [8, 5]);
  s = run(s, ...both('stop'), ['w', { kind: 'grade', marks: [2, 0, 0, 0, 0, 0] }], ['w', { kind: 'evidence', i: 2 }], ...both('stop')); assert.equal(s.g.phase, 'final');
  s = run(s, ...both('stop')); assert.equal(s.g.phase, 'grade'); assert.deepEqual(privateFor(s, 'w').view.auto, [0, 0, 0, 0, 0, 0], 'lời giải cuối chỉ tính câu đang ghi');
  const lose = submit(s, 'w', { kind: 'grade', marks: [2, 2, 2, 2, 1, 0] }); assert.deepEqual(lose.result.winners, []); assert.match(lose.result.text, /9\/12/);
  assert.deepEqual(submit(s, 'w', { kind: 'grade', marks: [2, 2, 2, 2, 1, 1] }).result.winners, ['w', 'a', 'b']); assert.deepEqual([4, 6].map(W.goal), [7, 10]);
});
test('Ghi đúng mọi mục thì thắng ngay với điểm tối đa', () => {
  const s = ['nguoi gac hai dang', 'can dau', 'bao', 'nhom lua', 'song bien', 'ngu dan'].reduce((x, text, cat) => submit(x, 'b', { kind: 'guess', cat, text }), run(start(), EV));
  assert.equal(s.phase, 'over'); assert.match(s.result.text, /12\/12/);
});
test('Hết giờ ở pha nào cũng đi tiếp tới hết ván', () => {
  let s = start(['w', 'a', 'b', 'c', 'd']), n = 0; while (s.phase === 'play' && n++ < 30) s = timeout(s, seeded(n)); assert.equal(s.phase, 'over'); assert.deepEqual(s.result.winners, []);
  const x = timeout(run(start(undefined, {}, ['blurt']), EV, ...both('blurt'))); assert.deepEqual([x.g.phase, x.g.clues[0].none], ['ask', true]);
});
test('Chọn vụ: vụ chưa chơi, vụ chỉ định, chơi hết thì bốc lại', () => {
  const at = (o) => start(undefined, { caseNo: 'auto', ...o }).g.case; assert.equal(at({}), 0); assert.equal(at({ skip: [0, 1] }), 2); assert.equal(at({ caseNo: 7, skip: [7] }), 7); assert.ok(at({ skip: [...CASES.keys()] }) < 12);
});
test('Hình vẽ dày nhất vẫn lọt giới hạn 8000 ký tự của inbox trong database.rules.json', () => {
  const strokes = Array.from({ length: W.MAX_STROKES }, (_, k) => ({ c: k % 5, pts: Array.from({ length: W.MAX_POINTS }, (_, i) => [Math.round(500 + 480 * Math.sin(i / 3 + k)), Math.round(500 + 480 * Math.cos(i / 2 + k))]) }));
  const ink = W.pack(strokes), act = { kind: 'answer', ink };
  assert.ok(JSON.stringify({ round: 99, n: 1798694452495, act }).length <= 8000, `${ink.length}`);
  const s = submit(run(start(undefined, {}, ['free']), EV, ...both('free')), 'w', act), got = s.g.clues[0].strokes;
  assert.equal(got.length, W.MAX_STROKES); assert.deepEqual(got.map((x) => x.c), strokes.map((x) => x.c)); got.forEach((x, i) => { assert.deepEqual(x.pts[0], strokes[i].pts[0]); assert.deepEqual(x.pts.at(-1), strokes[i].pts.at(-1)); });
  const small = [{ c: 2, pts: [[0, 0], [1000, 7], [35, 999]] }, { c: 0, pts: [[5, 5]] }]; assert.deepEqual(W.unpack(W.pack(small)), small, 'hình thưa thì giữ nguyên từng điểm');
  for (const bad of ['', 'zzz', '0a', 5]) assert.throws(() => submit(run(start(undefined, {}, ['free']), EV, ...both('free')), 'w', { kind: 'answer', ink: bad }), Error, String(bad));
});
