// Một Lá, đợt 2: tests written from docs/card-rules.md nhóm 4 (E1-E7).
import test from 'node:test';
import assert from 'node:assert/strict';
import { think } from '../js/games/card/bot.js';
import { spinDeck, crowdDeck } from '../js/games/card/deck.js';
import { createGame, submit, timeout, privateFor, publicFor, champions, SPINS } from '../js/games/card/engine.js';

const seeded = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
let uid = 0;
const C = (s) => ({ id: 't' + uid++, ...(['wild', 'wd4'].includes(s) ? { color: null, v: s } : { color: s[0], v: s.slice(1) }) });
function T({ hands, top = 'r5', other = 'g8', draw = ['y1', 'y2', 'y3', 'y4', 'y5', 'y6', 'y7', 'y8', 'y9', 'b1', 'b2', 'b3', 'b4'], rules = {}, mode }) {
  const seats = Object.keys(hands), s = createGame({ seats, rules, mode, rng: seeded(1) });
  s.hands = Object.fromEntries(seats.map((u) => [u, hands[u].map(C)]));
  s.discard = [C(top)]; s.color = s.discard[0].color; s.draw = draw.map(C); s.turn = seats[0];
  if (mode === 'two') { s.other = { discard: [C(other)], color: other[0] }; s.cur = 0; }
  return s;
}
const id = (s, u, v) => s.hands[u].find((c) => (c.color ?? '') + c.v === v).id;
const play = (s, u, v, more = {}, rng = seeded(2)) => submit(s, u, { kind: 'play', ids: [id(s, u, v)], ...more }, rng);
const total = (s) => Object.values(s.hands).flat().length + s.draw.length + s.discard.length + (s.pot?.length ?? 0) + (s.other?.discard.length ?? 0);
const at = (x) => () => x; // a fixed random number

test('E1 Chồng phạt: +2 bỏ lá vào chồng phạt, người kế vẫn được đánh, ai rút thì ôm cả chồng', () => {
  let s = T({ mode: 'pile', hands: { a: ['rd2', 'r1', 'r9'], b: ['r3', 'b7', 'b8'], c: ['g1', 'g2', 'g4'] } });
  const all = total(s);
  s = play(s, 'a', 'rd2');
  assert.equal(s.pending, null);
  assert.equal(publicFor(s).pot, 2);
  assert.ok(privateFor(s, 'b').playable.length);
  s = play(s, 'b', 'r3');
  assert.deepEqual(privateFor(s, 'c').playable, []);
  s = submit(s, 'c', { kind: 'draw' });
  assert.deepEqual([s.hands.c.length, publicFor(s).pot, s.turn], [5, 0, 'a']);
  s = submit(s, 'a', { kind: 'draw' });
  assert.equal(s.hands.a.length, 3, 'chồng phạt trống thì rút 1 lá');
  assert.equal(total(s), all);
  s = T({ mode: 'pile', hands: { a: ['wd4', 'r1'], b: ['r3', 'b7'] } });
  s = submit(play(s, 'a', 'wd4'), 'a', { kind: 'color', color: 'g' });
  assert.equal(publicFor(s).pot, 4);
  assert.ok(!privateFor(s, 'b').can.challenge);
  assert.equal(timeout(s).hands.b.length, 6);
});

test('E2 Hai chồng bài: đánh lên chồng nào cũng được, mỗi chồng giữ màu riêng', () => {
  let s = T({ mode: 'two', hands: { a: ['g1', 'b8', 'r8', 'y3', 'wild'], b: ['r1', 'g2', 'y9'] } });
  const all = total(s), p = privateFor(s, 'a');
  assert.deepEqual(p.playable.map((x) => s.hands.a.find((c) => c.id === x)).map((c) => (c.color ?? '') + c.v), ['g1', 'b8', 'r8', 'wild']);
  assert.deepEqual([p.piles[id(s, 'a', 'g1')], p.piles[id(s, 'a', 'r8')]], [[1], [0, 1]]);
  assert.throws(() => play(s, 'a', 'g1', { pile: 0 }));
  s = play(s, 'a', 'b8', { pile: 1 });
  let v = publicFor(s);
  assert.deepEqual(v.piles.map((x) => x.color), ['r', 'b']);
  s = play(s, 'b', 'r1');
  v = publicFor(s);
  assert.deepEqual(v.piles.map((x) => [x.color, x.top.v]), [['r', '1'], ['b', '8']]);
  s = play(s, 'a', 'wild', { pile: 1 });
  s = submit(s, 'a', { kind: 'color', color: 'y' });
  assert.deepEqual(publicFor(s).piles.map((x) => x.color), ['r', 'y']);
  assert.equal(total(s), all);
  assert.ok(createGame({ seats: ['a', 'b'], mode: 'two', rng: seeded(5) }).other.color);
});

test('E3 Máy bắn bài: một lần bấm ra 0-6 lá, +2 bấm 2 lần, +4 bấm 4 lần', () => {
  const s = T({ mode: 'blaster', hands: { a: ['rd2', 'g1', 'g2'], b: ['b7', 'b8'] } });
  assert.equal(submit(s, 'a', { kind: 'draw' }, at(0)).hands.a.length, 3, 'máy không bắn lá nào');
  assert.equal(submit(s, 'a', { kind: 'draw' }, at(0.999)).hands.a.length, 9);
  const hit = play(s, 'a', 'rd2');
  const big = submit(hit, 'b', { kind: 'draw' }, at(0.999));
  assert.equal(big.hands.b.length, 14);
  assert.deepEqual(big.lines.at(-1), { t: 'blast', uid: 'b', shots: [6, 6] });
  assert.equal(big.turn, 'a');
  const rng = seeded(9);
  let zero = 0;
  for (let k = 0; k < 400; k++) { const n = submit(s, 'a', { kind: 'draw' }, rng).hands.a.length - 3; assert.ok(n >= 0 && n <= 6); zero += n === 0; }
  assert.ok(zero > 160 && zero < 240, `khoảng một nửa không ra lá: ${zero}/400`);
});

test('E4 Vòng quay: 8 lá, người kế quay ra một trong 8 kết quả', () => {
  assert.equal(spinDeck().filter((c) => c.v === 'spin').length, 8);
  assert.deepEqual(SPINS, ['draw1', 'draw3', 'drop', 'dropcolor', 'swap', 'show', 'skip', 'lucky']);
  const run = (k) => { const s = T({ mode: 'spin', hands: { a: ['rspin', 'r1', 'r2'], b: ['b7', 'b8', 'g9', 'y1'], c: ['g1', 'g2'] } }); const n = total(s), e = play(s, 'a', 'rspin', {}, at((k + 0.5) / 8)); assert.equal(total(e), n); assert.equal(publicFor(e).spin.r, SPINS[k]); return e; };
  assert.equal(run(0).hands.b.length, 5);
  assert.equal(run(1).hands.b.length, 7);
  assert.deepEqual(run(2).hands.b.map((c) => c.v), ['7', '8', '1'], 'bỏ lá nhiều điểm nhất');
  assert.deepEqual(run(3).hands.b.map((c) => c.color), ['g', 'y']);
  assert.deepEqual([run(4).hands.b.length, run(4).hands.a.length], [2, 4]);
  let s = run(5);
  assert.deepEqual([publicFor(s).shown.uid, publicFor(s).shown.cards.length], ['b', 4]);
  s = submit(s, 'b', { kind: 'draw' });
  assert.equal(publicFor(s).shown, null);
  assert.equal(run(6).turn, 'c');
  assert.deepEqual([run(7).turn, run(7).hands.b.length], ['b', 4]);
});

test('E4: bỏ hết bài nhờ vòng quay thì người đó thắng', () => {
  const s = T({ mode: 'spin', hands: { a: ['rspin', 'r1'], b: ['b7'] } });
  const e = play(s, 'a', 'rspin', {}, at(2.5 / 8));
  assert.deepEqual([e.phase, e.winner], ['over', 'b']);
});

test('E5 Tiệc đông người: 6-16 người, hai bộ, mỗi người 5 lá, luôn được đánh chen', () => {
  const d = crowdDeck();
  assert.equal(d.length, 216);
  assert.equal(new Set(d.map((c) => c.id)).size, 216);
  const seats = Array.from({ length: 16 }, (_, i) => 'p' + i), s = createGame({ seats, mode: 'crowd', rules: { L4: false }, rng: seeded(3) });
  assert.equal(s.hands.p15.length, 5);
  assert.equal(s.rules.L4, true);
  for (const n of [5, 17]) assert.throws(() => createGame({ seats: Array.from({ length: n }, (_, i) => 'p' + i), mode: 'crowd' }));
});

test('E6 Điểm thấp thắng: cộng điểm còn trên tay, có người chạm 200 thì ai ít điểm nhất thắng', () => {
  let s = T({ mode: 'low', hands: { a: ['r1'], b: ['b7', 'rskip'], c: ['wild'] } });
  s.scores = { a: 10, b: 100, c: 60 };
  s = play(s, 'a', 'r1');
  assert.deepEqual(s.scores, { a: 10, b: 127, c: 110 });
  assert.deepEqual(champions(publicFor(s)), []);
  s = T({ mode: 'low', hands: { a: ['r1'], b: ['b7', 'rskip'], c: ['wild'] } });
  s.scores = { a: 170, b: 180, c: 60 };
  s = play(s, 'a', 'r1');
  assert.deepEqual(champions(publicFor(s)), ['c']);
  assert.deepEqual(champions({ ...publicFor(s), mode: 'classic', rules: { L11: true }, scores: { a: 500, b: 3 } }), ['a']);
});

test('E7 Bẻ màu: cùng số khác màu thì chọn giữ màu cũ hoặc theo màu mới', () => {
  let s = T({ mode: 'bend', hands: { a: ['g5', 'g1', 'r1'], b: ['r3', 'b7'] } });
  s = play(s, 'a', 'g5');
  assert.equal(s.phase, 'color');
  assert.deepEqual(privateFor(s, 'a').colors, ['r', 'g']);
  assert.throws(() => submit(s, 'a', { kind: 'color', color: 'b' }));
  const t = submit(s, 'a', { kind: 'color', color: 'r' });
  assert.deepEqual([t.color, t.turn], ['r', 'b']);
  assert.ok(['r', 'g'].includes(timeout(s).color));
  assert.equal(play(T({ mode: 'bend', hands: { a: ['r1', 'r2'], b: ['r3'] } }), 'a', 'r1').phase, 'turn', 'cùng màu thì không phải chọn');
  assert.equal(play(T({ hands: { a: ['g5', 'r2'], b: ['r3'] } }), 'a', 'g5').color, 'g', 'Cổ điển giữ nguyên luật cũ');
});

test('Bot chơi hết ván ở cả 7 kiểu, không mất lá nào', () => {
  const rng = seeded(11);
  for (const [mode, n, size] of [['pile', 4, 108], ['two', 4, 108], ['blaster', 4, 108], ['spin', 5, 116], ['crowd', 12, 216], ['low', 3, 108], ['bend', 4, 108]]) for (const level of ['easy', 'medium', 'hard']) for (let k = 0; k < 5; k++) {
    let s = createGame({ seats: Array.from({ length: n }, (_, i) => `bot_${i}`), mode, rng }), steps = 0;
    while (s.phase !== 'over' && steps++ < 6000) {
      const pub = publicFor(s), u = s.active.find((x) => think(privateFor(s, x), pub, x, level, () => 0.4));
      assert.ok(u, `${mode} đứng ở ${s.phase}`);
      s = submit(s, u, think(privateFor(s, u), pub, u, level, rng), rng);
      assert.equal(total(s), size, mode);
    }
    assert.equal(s.phase, 'over', `${mode} ${level}`);
  }
});
