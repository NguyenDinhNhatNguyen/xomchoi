// Một Lá, mốc 3: tests written from docs/card-rules.md nhóm 3 (S1-S7, F1-F7).
import test from 'node:test';
import assert from 'node:assert/strict';
import { mercyDeck, flipDeck } from '../js/games/card/deck.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/card/engine.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const COLORLESS = ['wild', 'rd4', 'd6', 'd10', 'roulette', 'wd2'];
let uid = 0;
// 'r5', 'gcd4', 'd10'; flip cards as 'r5/p3' (front/back)
const face = (s) => (COLORLESS.includes(s) ? { color: null, v: s } : { color: s[0], v: s.slice(1) });
const C = (s) => {
  const [a, b] = s.split('/');
  return { id: 't' + uid++, ...face(a), ...(b ? { alt: face(b) } : {}) };
};
function T({ hands, top = 'r5', color, draw = [], rules = {}, mode, turn }) {
  const seats = Object.keys(hands);
  const s = createGame({ seats, rules, mode, rng: seeded(1) });
  s.hands = Object.fromEntries(seats.map((u) => [u, hands[u].map(C)]));
  s.discard = [C(top)];
  s.color = color ?? s.discard[0].color;
  s.draw = draw.map(C);
  s.turn = turn ?? seats[0];
  return s;
}
const id = (s, u, v) => s.hands[u].find((c) => (c.color ?? '') + c.v === v || c.v === v).id;
const play = (s, u, v) => submit(s, u, { kind: 'play', ids: [id(s, u, v)] }, seeded(2));
const act = (s, u, a) => submit(s, u, a, seeded(3));
const total = (s) => Object.values(s.hands).reduce((n, h) => n + h.length, 0) + s.draw.length + s.discard.length;
const M = 'mercy', F = 'flip';

test('S1, S2: Sát phạt 144 lá, mỗi người 7 lá', () => {
  const d = mercyDeck();
  assert.equal(d.length, 144);
  const n = (v) => d.filter((c) => c.v === v).length;
  assert.deepEqual([n('cd4'), n('skipall'), n('purge'), n('rd4'), n('d6'), n('d10'), n('roulette')], [8, 8, 8, 4, 4, 4, 4]);
  assert.equal(d.filter((c) => c.color === 'r').length, 32);
  const s = createGame({ seats: ['a', 'b', 'c'], mode: M, rng: seeded(4) });
  assert.equal(s.hands.a.length, 7);
  assert.equal(total(s), 144);
});

test('S3: cộng dồn lá bằng hoặc lớn hơn, kể cả khi tắt L1', () => {
  let s = T({ hands: { a: ['rd2', 'g1'], b: ['gcd4', 'y2'], c: ['d6', 'rd2'], d: ['b1'] }, mode: M, rules: { L1: false }, draw: Array(20).fill('g2') });
  s = play(s, 'a', 'rd2');
  s = play(s, 'b', 'gcd4');
  assert.equal(s.pending.n, 6);
  assert.throws(() => play(s, 'c', 'rd2'));
  s = act(play(s, 'c', 'd6'), 'c', { kind: 'color', color: 'b' });
  assert.equal(s.pending.n, 12);
  s = act(s, 'd', { kind: 'draw' });
  assert.equal(s.hands.d.length, 13);
});

test('S3: Sát phạt không có thách', () => {
  let s = T({ hands: { a: ['gcd4', 'r1'], b: ['y1'] }, top: 'g5', mode: M, draw: Array(6).fill('g2') });
  s = play(s, 'a', 'gcd4');
  assert.equal(privateFor(s, 'b').can.challenge, false);
});

test('S4: luôn bật L3, L5, L12 dù chủ phòng tắt', () => {
  const s = createGame({ seats: ['a', 'b'], mode: M, rules: { L3: false, L5: false, L12: false }, rng: seeded(5) });
  assert.deepEqual([s.rules.L3, s.rules.L5, s.rules.L12], [true, true, true]);
});

test('S5: Cấm hết cho người đánh đi tiếp', () => {
  let s = T({ hands: { a: ['rskipall', 'g1'], b: ['y1'], c: ['b1'] }, mode: M });
  s = play(s, 'a', 'rskipall');
  assert.equal(s.turn, 'a');
});

test('S6: Đảo chiều +4 đổi chiều rồi dồn người kế theo chiều mới', () => {
  let s = T({ hands: { a: ['rd4', 'g1'], b: ['y1'], c: ['b1'] }, mode: M, draw: Array(6).fill('g2') });
  s = act(play(s, 'a', 'rd4'), 'a', { kind: 'color', color: 'g' });
  assert.equal(s.dir, -1);
  assert.equal(s.turn, 'c');
  assert.equal(s.pending.n, 4);
});

test('S7: Quay màu, người kế lật đến khi ra màu đã chọn và mất lượt', () => {
  let s = T({ hands: { a: ['roulette', 'g1'], b: ['y1'], c: ['b1'] }, mode: M, draw: ['r1', 'g2', 'b7', 'y3', 'r9'] });
  s = act(play(s, 'a', 'roulette'), 'a', { kind: 'color', color: 'b' });
  assert.equal(s.hands.b.length, 4);
  assert.equal(s.hands.b.at(-1).v, '7');
  assert.equal(s.turn, 'c');
});

test('F2, F3, F4: Hai mặt 112 lá, lá nào cũng có hai mặt', () => {
  const d = flipDeck(seeded(6));
  assert.equal(d.length, 112);
  assert.ok(d.every((c) => c.alt));
  const light = (v) => d.filter((c) => c.v === v).length;
  const dark = (v) => d.filter((c) => c.alt.v === v).length;
  assert.deepEqual([light('d1'), light('flip'), light('wd2'), light('wild')], [8, 8, 4, 4]);
  assert.deepEqual([dark('d5'), dark('skipall'), dark('roulette'), dark('flip')], [8, 8, 4, 8]);
  assert.ok(d.every((c) => !c.color || 'rygb'.includes(c.color)));
  assert.ok(d.every((c) => !c.alt.color || 'ptov'.includes(c.alt.color)));
  const s = createGame({ seats: ['a', 'b'], mode: F, rng: seeded(7) });
  assert.equal(s.side, 'light');
  assert.equal(total(s), 112);
});

test('F5: Lật đổi cả bàn sang mặt tối, chồng rút đảo thứ tự, màu theo lá trên cùng', () => {
  let s = T({ hands: { a: ['rflip/o5', 'g1/t2'], b: ['y1/v3'] }, top: 'r5/p4', mode: F, draw: ['g3/t1', 'b4/v2'] });
  s = play(s, 'a', 'rflip');
  assert.equal(s.side, 'dark');
  assert.equal(s.discard.at(-1).v, '5');
  assert.equal(s.color, 'o');
  assert.deepEqual(s.hands.a.map((c) => c.color + c.v), ['t2']);
  assert.deepEqual(s.draw.map((c) => c.color + c.v), ['v2', 't1']);
  assert.equal(s.discard.at(-1).alt.v, 'flip');
  assert.equal(s.turn, 'b');
  assert.deepEqual(s.lines.find((l) => l.t === 'play').cards, [{ color: 'r', v: 'flip' }]);
});

test('F5: mặt mới không màu thì người lật chọn màu của mặt mới', () => {
  let s = T({ hands: { a: ['rflip/wild', 'g1/t2'], b: ['y1/v3'] }, top: 'r5/p4', mode: F });
  s = play(s, 'a', 'rflip');
  assert.equal(s.phase, 'color');
  assert.throws(() => act(s, 'a', { kind: 'color', color: 'r' }));
  s = act(s, 'a', { kind: 'color', color: 'v' });
  assert.equal(s.color, 'v');
  assert.equal(s.turn, 'b');
});

test('F5: hết giờ chọn màu ở mặt tối thì máy chọn màu tối', () => {
  let s = T({ hands: { a: ['rflip/wild', 'g1/t2', 'g2/t3'], b: ['y1/v3'] }, top: 'r5/p4', mode: F });
  s = timeout(play(s, 'a', 'rflip'), seeded(1));
  assert.equal(s.color, 't');
});

test('F6: ai cũng thấy mặt sau bài người khác và mặt sau lá đầu chồng rút', () => {
  const s = T({ hands: { a: ['r1/p2', 'g1/t2'], b: ['y1/v3'] }, top: 'r5/p4', mode: F, draw: ['g3/t1'] });
  const p = publicFor(s);
  assert.deepEqual(p.backs.b, [{ color: 'v', v: '3' }]);
  assert.deepEqual(p.drawBack, { color: 't', v: '1' });
});

test('F7: +1 cộng dồn theo L1, Cấm hết và Quay màu ở mặt tối', () => {
  let s = T({ hands: { a: ['rd1/p1', 'g1/t2'], b: ['yd1/v3', 'y2/v4'], c: ['b1/o1'] }, mode: F, draw: Array(5).fill('g2/t2') });
  s = play(play(s, 'a', 'rd1'), 'b', 'yd1');
  assert.equal(s.pending.n, 2);
  s = T({ hands: { a: ['pskipall/r1', 'p2/r2'], b: ['v1/y1'], c: ['o1/b1'] }, top: 'p5/r5', mode: F });
  s.side = 'dark';
  s = play(s, 'a', 'pskipall');
  assert.equal(s.turn, 'a');
  s = T({ hands: { a: ['roulette/wild', 'p2/r2'], b: ['v1/y1'], c: ['o1/b1'] }, top: 'p5/r5', mode: F, draw: ['p1/r1', 'v8/y8', 'o3/b3'] });
  s.side = 'dark';
  s = act(play(s, 'a', 'roulette'), 'a', { kind: 'color', color: 'v' });
  assert.equal(s.hands.b.length, 3);
  assert.equal(s.turn, 'c');
});

test('Độ bền mốc 3: 200 ván Sát phạt và Hai mặt luôn kết thúc, giữ tổng số lá', () => {
  for (const mode of [M, F]) {
    for (let g = 0; g < 200; g++) {
      const rng = seeded(g + 31);
      const n = 2 + (g % 9);
      const seats = Array.from({ length: n }, (_, i) => 'p' + i);
      let s = createGame({ seats, rules: g % 2 ? { L4: true, L7: true, L9: true, L2: true } : {}, mode, rng });
      const start = total(s);
      let k = 0;
      while (s.phase !== 'over' && k++ < 20000) {
        const waited = s.phase === 'color' || s.phase === 'target' ? s.after.u : s.turn;
        const u = rng() < 0.85 ? waited : seats[Math.floor(rng() * n)];
        if (!s.active.includes(u)) continue;
        const me = privateFor(s, u);
        const opts = me.playable.map((c) => ({ kind: 'play', ids: [c] }));
        for (const kind of ['draw', 'pass', 'one']) if (me.can[kind]) opts.push({ kind });
        if (me.can.color) opts.push({ kind: 'color', color: me.colors[Math.floor(rng() * 4)] });
        if (me.can.swap) opts.push({ kind: 'swap', target: s.active.find((v) => v !== u) });
        if (!opts.length) { if (u === waited) s = timeout(s, rng); continue; }
        const plays = opts.filter((o) => o.kind === 'play');
        const pick = plays.length && rng() < 0.85 ? plays : opts;
        s = submit(s, u, pick[Math.floor(rng() * pick.length)], rng);
        assert.equal(total(s), start);
      }
      assert.equal(s.phase, 'over', `${mode} game ${g} did not end`);
    }
  }
});
