// Một Lá, mốc 2: tests written from docs/card-rules.md nhóm 2 (M1-M6, B1-B2, W1-W4, D1-D4).
import test from 'node:test';
import assert from 'node:assert/strict';
import { classicDeck, blitzDeck, allWildDeck, points } from '../js/games/card/deck.js';
import { createGame, submit, timeout, privateFor } from '../js/games/card/engine.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const COLORLESS = ['wild', 'wd4', 'blank', 'shield', 'tgt4', 'storm', 'skip2', 'tgt2'];
let uid = 0;
const C = (s) => {
  const [v, color] = s.includes(':') ? s.split(':').reverse() : COLORLESS.includes(s) || s.startsWith('w-') ? [s.replace(/^w-/, ''), null] : [s.slice(1), s[0]];
  return { id: 't' + uid++, color: color ?? null, v };
};
function T({ hands, top = 'r5', color, draw = [], rules = {}, mode = 'classic', turn, ext = true }) {
  const seats = Object.keys(hands);
  const s = createGame({ seats, rules, mode, ext, rng: seeded(1) });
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
const G = Array(10).fill('g2');

test('M1-M5: bộ có lá mở rộng thêm 2 Khiên, 2 Chỉ định +4, 2 Lốc xoáy, 4 Xả màu, 4 Đổi bài', () => {
  const d = classicDeck({ ext: true });
  assert.equal(d.length, 108 + 14);
  const n = (v) => d.filter((c) => c.v === v).length;
  assert.deepEqual([n('shield'), n('tgt4'), n('storm'), n('purge'), n('trade')], [2, 2, 2, 4, 4]);
  assert.equal(d.filter((c) => c.v === 'purge' && c.color === 'g').length, 1);
});

test('M6: điểm lá mở rộng', () => {
  assert.equal(points(C('rpurge')), 20);
  assert.equal(points(C('storm')), 50);
});

test('M1: Khiên chặn cả chồng dồn, kể cả khi tắt cộng dồn', () => {
  let s = T({ hands: { a: ['rd2', 'g1'], b: ['shield', 'y2'], c: ['r1', 'r2'] }, top: 'r5', draw: G, rules: { L1: false } });
  s = play(s, 'a', 'rd2');
  s = act(play(s, 'b', 'shield'), 'b', { kind: 'color', color: 'y' });
  assert.equal(s.pending, null);
  assert.equal(s.hands.b.length, 1);
  assert.equal(s.turn, 'c');
  assert.equal(s.hands.c.length, 2);
});

test('M1: không bị dồn thì Khiên là lá Đổi màu', () => {
  let s = T({ hands: { a: ['shield', 'g1'], b: ['y2'] }, top: 'r5' });
  s = act(play(s, 'a', 'shield'), 'a', { kind: 'color', color: 'g' });
  assert.equal(s.color, 'g');
  assert.equal(s.turn, 'b');
});

test('M2: Chỉ định +4 cho người được chọn rút 4, lượt sang người kế của người đánh', () => {
  let s = T({ hands: { a: ['tgt4', 'g1'], b: ['y2'], c: ['b3'], d: ['r4'] }, top: 'r5', draw: G });
  s = act(play(s, 'a', 'tgt4'), 'a', { kind: 'color', color: 'g' });
  assert.equal(s.phase, 'target');
  assert.throws(() => act(s, 'a', { kind: 'target', target: 'a' }));
  s = act(s, 'a', { kind: 'target', target: 'c' });
  assert.equal(s.hands.c.length, 5);
  assert.equal(s.turn, 'b');
  assert.equal(s.pending, null);
});

test('M2: Chỉ định +4 không thách được, không cộng dồn được', () => {
  let s = T({ hands: { a: ['rd2', 'g1'], b: ['tgt4', 'y2'], c: ['b3'] }, top: 'r5', draw: G });
  s = play(s, 'a', 'rd2');
  assert.throws(() => play(s, 'b', 'tgt4'));
});

test('M3: Lốc xoáy gom bài, chia lại từ người kế, tổng số lá giữ nguyên', () => {
  let s = T({ hands: { a: ['storm', 'g1', 'g2'], b: ['y2'], c: ['b3', 'b4', 'b5', 'b6', 'b7'] }, top: 'r5' });
  const before = total(s);
  s = act(play(s, 'a', 'storm'), 'a', { kind: 'color', color: 'b' });
  // 2 + 1 + 5 = 8 cards, dealt from b: b 3, c 3, a 2
  assert.deepEqual([s.hands.a.length, s.hands.b.length, s.hands.c.length], [2, 3, 3]);
  assert.equal(total(s), before);
  assert.equal(s.turn, 'b');
});

test('M4: Xả màu bỏ hết lá cùng màu trên tay', () => {
  let s = T({ hands: { a: ['gpurge', 'g1', 'g7', 'r2'], b: ['y2'] }, top: 'g5' });
  s = play(s, 'a', 'gpurge');
  assert.deepEqual(s.hands.a.map((c) => c.v), ['2']);
  assert.equal(s.discard.at(-1).v, 'purge');
  assert.equal(s.color, 'g');
  assert.equal(s.turn, 'b');
});

test('M4: Xả màu làm hết bài thì thắng', () => {
  let s = T({ hands: { a: ['gpurge', 'g1', 'g7'], b: ['y2'] }, top: 'g5' });
  s = play(s, 'a', 'gpurge');
  assert.equal(s.winner, 'a');
});

test('M5: Đổi bài chọn người để đổi cả tay, hết giờ thì đổi với người kế', () => {
  let s = T({ hands: { a: ['rtrade', 'g1', 'g2'], b: ['y2'], c: ['b1', 'b2', 'b3', 'b4'] }, top: 'r5' });
  s = act(play(s, 'a', 'rtrade'), 'a', { kind: 'swap', target: 'c' });
  assert.deepEqual([s.hands.a.length, s.hands.c.length], [4, 2]);
  s = T({ hands: { a: ['rtrade', 'g1', 'g2'], b: ['y2'], c: ['b1', 'b2', 'b3', 'b4'] }, top: 'r5' });
  s = timeout(play(s, 'a', 'rtrade'), seeded(1));
  assert.deepEqual([s.hands.a.length, s.hands.b.length], [1, 2]);
});

test('Lá mở rộng chỉ có khi tick', () => {
  const s = createGame({ seats: ['a', 'b'], rng: seeded(4) });
  assert.equal(total(s), 108);
  assert.equal(total(createGame({ seats: ['a', 'b'], ext: true, rng: seeded(4) })), 122);
});

test('B1, B2: Chớp nhoáng 56 lá, 2-6 người, mỗi người 5 lá', () => {
  const d = blitzDeck();
  assert.equal(d.length, 56);
  assert.equal(d.filter((c) => c.v === '0').length, 0);
  assert.equal(d.filter((c) => c.color === 'r').length, 12);
  const s = createGame({ seats: ['a', 'b', 'c'], mode: 'blitz', rng: seeded(5) });
  assert.equal(s.hands.a.length, 5);
  assert.equal(total(s), 56);
  assert.throws(() => createGame({ seats: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], mode: 'blitz' }));
});

test('W2: Toàn đổi màu 112 lá, không lá nào có màu', () => {
  const d = allWildDeck();
  assert.equal(d.length, 112);
  assert.ok(d.every((c) => c.color === null));
  const n = (v) => d.filter((c) => c.v === v).length;
  assert.deepEqual([n('wild'), n('skip'), n('skip2'), n('rev'), n('d2'), n('wd4'), n('tgt2')], [28, 20, 12, 16, 16, 12, 8]);
});

test('W1, W4: lá nào cũng đánh được, không chọn màu, lá mở đầu là Đổi màu thường', () => {
  const g = createGame({ seats: ['a', 'b', 'c'], mode: 'allwild', rng: seeded(6) });
  assert.equal(g.discard.at(-1).v, 'wild');
  let s = T({ hands: { a: ['w-skip2', 'w-wild'], b: ['w-wild'], c: ['w-wild'], d: ['w-wild'] }, top: 'w-rev', mode: 'allwild' });
  assert.equal(privateFor(s, 'a').playable.length, 2);
  s = play(s, 'a', 'skip2');
  assert.equal(s.phase, 'turn');
  assert.equal(s.turn, 'd');
});

test('W3: Chỉ định +2 cho người được chọn rút 2', () => {
  let s = T({ hands: { a: ['w-tgt2', 'w-wild'], b: ['w-wild'], c: ['w-wild'] }, top: 'w-wild', mode: 'allwild', draw: G });
  s = act(play(s, 'a', 'tgt2'), 'a', { kind: 'target', target: 'c' });
  assert.equal(s.hands.c.length, 3);
  assert.equal(s.turn, 'b');
});

test('W4: L8 coi lá Đổi màu thường như lá số', () => {
  const s = T({ hands: { a: ['w-wild'], b: ['w-wild'] }, top: 'w-wild', mode: 'allwild', rules: { L8: true } });
  assert.equal(play(s, 'a', 'wild').winner, 'a');
});

test('D1: Đồng đội cần đúng 4 người', () => {
  assert.throws(() => createGame({ seats: ['a', 'b', 'c'], mode: 'teams' }));
  assert.equal(createGame({ seats: ['a', 'b', 'c', 'd'], mode: 'teams', rng: seeded(7) }).active.length, 4);
});

test('D2: mỗi người thấy bài của đồng đội', () => {
  const s = createGame({ seats: ['a', 'b', 'c', 'd'], mode: 'teams', rng: seeded(7) });
  assert.deepEqual(privateFor(s, 'a').partner, { uid: 'c', hand: s.hands.c });
  assert.equal(privateFor(s, 'a').partner.hand.length, 7);
});

test('D3: hết bài thì ra khỏi vòng, đội có cả hai người hết bài thì thắng', () => {
  let s = T({ hands: { a: ['r1'], b: ['y2', 'y3'], c: ['g9'], d: ['b1', 'b2'] }, top: 'r5', mode: 'teams', draw: G });
  s = play(s, 'a', 'r1');
  assert.equal(s.phase, 'turn');
  assert.ok(!s.active.includes('a'));
  assert.equal(s.turn, 'b');
  s.turn = 'c';
  s.color = 'g';
  s = play(s, 'c', 'g9');
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.team, ['a', 'c']);
});

test('D4: Đồng đội tắt tính điểm và bị loại', () => {
  const s = createGame({ seats: ['a', 'b', 'c', 'd'], mode: 'teams', rules: { L11: true, L12: true }, rng: seeded(8) });
  assert.equal(s.rules.L11, false);
  assert.equal(s.rules.L12, false);
});

test('Độ bền mốc 2: 200 ván mỗi chế độ, có lá mở rộng, luôn kết thúc và giữ tổng số lá', () => {
  const all = { L1: true, L2: true, L3: true, L4: true, L5: true, L6: true, L7: true, L9: true, L10: true, L12: true };
  for (const mode of ['blitz', 'allwild', 'teams', 'classic']) {
    for (let g = 0; g < 200; g++) {
      const rng = seeded(g + 11);
      const n = mode === 'teams' ? 4 : 2 + (g % (mode === 'blitz' ? 5 : 9));
      const seats = Array.from({ length: n }, (_, i) => 'p' + i);
      let s = createGame({ seats, rules: g % 2 ? all : {}, mode, ext: mode !== 'allwild', rng });
      const start = total(s);
      let k = 0;
      while (s.phase !== 'over' && k++ < 20000) {
        const waited = s.phase === 'color' || s.phase === 'target' ? s.after?.u ?? s.turn : s.turn;
        const u = rng() < 0.85 ? waited : seats[Math.floor(rng() * n)];
        if (!s.active.includes(u)) continue;
        const me = privateFor(s, u);
        const opts = me.playable.map((c) => ({ kind: 'play', ids: [c] }));
        for (const kind of ['draw', 'pass', 'challenge', 'one']) if (me.can[kind]) opts.push({ kind });
        if (me.can.color) opts.push({ kind: 'color', color: 'rygb'[Math.floor(rng() * 4)] });
        if (me.can.swap || me.can.target) opts.push({ kind: me.can.swap ? 'swap' : 'target', target: s.active.find((v) => v !== u) });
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
