// Vụ án ở làng, AN1-AN8 in docs/fun-rules.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/games/fun/case.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const S = ['a', 'b', 'c', 'd', 'e', 'f'];
const [who, how, where] = [(i) => i, (i) => 6 + i, (i) => 12 + i]; // card numbers: 0-5, 6-11, 12-20
// answer: 0, 6, 12. a holds 1 7 13, b holds 2 8 14, c holds the rest
function table(rules = {}) {
  const g = C.create(['a', 'b', 'c'], { rules }, seeded(1));
  g.answer = [who(0), how(0), where(0)];
  g.hand = { a: [who(1), how(1), where(1)], b: [who(2), how(2), where(2)], c: [3, 4, 5, 9, 10, 11, 15, 16, 17, 18, 19, 20] };
  g.turn = 0; g.phase = rules.walk ? 'move' : 'ask'; g.pos = { a: 4, b: 4, c: 4 };
  return g;
}

test('AN1: giấu mỗi loại một lá, chia hết 18 lá còn lại', () => {
  for (let n = 3; n <= 6; n++) for (let s = 1; s < 20; s++) {
    const g = C.create(S.slice(0, n), {}, seeded(s));
    assert.deepEqual(g.answer.map(C.typeOf), [0, 1, 2]);
    const all = [...g.answer, ...Object.values(g.hand).flat()].sort((x, y) => x - y);
    assert.deepEqual(all, Array.from({ length: 21 }, (_, i) => i));
    const sizes = Object.values(g.hand).map((h) => h.length);
    assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1);
  }
  assert.equal(new Set(C.CARDS.map((c) => c.name)).size, 21);
});

test('AN2: đi theo số bước, không đi quá xa', () => {
  assert.equal(C.steps(0, 8), 4);
  assert.equal(C.steps(4, 1), 1);
  const g = table({ walk: true });
  g.roll = 1;
  assert.throws(() => C.apply(g, 'a', { kind: 'move', to: 0 }, seeded(1)), /xa/i);
  C.apply(g, 'a', { kind: 'move', to: 1 }, seeded(1));
  assert.equal(g.pos.a, 1);
  assert.equal(g.phase, 'ask');
  assert.throws(() => C.apply(g, 'a', { kind: 'ask', who: who(1), how: how(1), where: where(5) }, seeded(1)), /đang đứng/);
});

test('AN3: không nêu nghi vấn cùng một nơi hai lượt liền', () => {
  const g = table({ walk: true });
  g.lastAsk = { a: 4 };
  C.apply(g, 'a', { kind: 'move', to: 4 }, seeded(1));
  assert.throws(() => C.apply(g, 'a', { kind: 'ask', who: who(3), how: how(3) }, seeded(1)), /hai lượt/);
  C.apply(g, 'a', { kind: 'end' }, seeded(1));
  assert.deepEqual(C.waitingOn(g), ['b']);
});

test('AN4: người kế không có thì qua, người đầu tiên có thì chọn lá cho xem riêng', () => {
  const g = table();
  C.apply(g, 'a', { kind: 'ask', who: who(3), how: how(3), where: where(3) }, seeded(1));
  assert.deepEqual(C.waitingOn(g), ['c'], 'b không có lá nào nên qua luôn');
  assert.throws(() => C.apply(g, 'c', { kind: 'show', card: who(5) }, seeded(1)), /trong ba lá/i);
  const r = C.apply(g, 'c', { kind: 'show', card: how(3) }, seeded(1));
  assert.ok(!r.text.includes(C.CARDS[how(3)].name), 'nhật ký không lộ lá nào');
  assert.equal(C.view(g, 'a').known[how(3)], 'c');
  assert.equal(C.view(g, 'b').known[how(3)], undefined);
  assert.equal(C.view(g, 'b').lastCase.card, undefined);
  assert.equal(C.view(g, null).lastCase.shownBy, 'c');
  assert.deepEqual(C.view(g, 'b').lastCase.passed, ['b']);
  assert.equal(g.phase, 'after');
  C.apply(g, 'a', { kind: 'end' }, seeded(1));
  assert.deepEqual(C.waitingOn(g), ['b']);
});

test('AN4: không ai bác bỏ được thì cả bàn biết', () => {
  const g = table();
  C.apply(g, 'a', { kind: 'ask', who: who(0), how: how(0), where: where(1) }, seeded(1));
  assert.equal(g.phase, 'after');
  assert.equal(C.view(g, 'b').lastCase.shownBy, null);
  assert.throws(() => C.apply(g, 'a', { kind: 'ask', who: who(0), how: how(0), where: where(1) }, seeded(1)));
});

test('AN5, AN6: kết án đúng thì thắng, sai thì nghỉ nhưng vẫn phải bác bỏ', () => {
  let g = table();
  C.apply(g, 'a', { kind: 'accuse', who: who(0), how: how(0), where: where(0) }, seeded(1));
  assert.deepEqual(C.end(g).winners, ['a']);
  g = table();
  C.apply(g, 'a', { kind: 'accuse', who: who(3), how: how(0), where: where(0) }, seeded(1));
  assert.equal(C.end(g), null);
  assert.deepEqual(C.waitingOn(g), ['b']);
  C.apply(g, 'b', { kind: 'ask', who: who(1), how: how(0), where: where(0) }, seeded(1));
  assert.deepEqual(C.waitingOn(g), ['a'], 'a đã sai vẫn phải đưa lá');
  C.apply(g, 'a', { kind: 'show', card: who(1) }, seeded(1));
  C.apply(g, 'b', { kind: 'accuse', who: who(5), how: how(0), where: where(0) }, seeded(1));
  assert.deepEqual(C.waitingOn(g), ['c']);
  C.apply(g, 'c', { kind: 'accuse', who: who(5), how: how(0), where: where(0) }, seeded(1));
  const e = C.end(g);
  assert.deepEqual(e.winners, []);
  assert.deepEqual(C.view(g, null).answer, g.answer, 'hết ván thì lật đáp án');
});

test('Người kết án sai biết đáp án, người khác thì không, và không ai thấy bài người khác', () => {
  const g = table();
  C.apply(g, 'a', { kind: 'accuse', who: who(3), how: how(0), where: where(0) }, seeded(1));
  assert.deepEqual(C.view(g, 'a').answer, g.answer);
  assert.equal(C.view(g, 'b').answer, null);
  const s = createGame({ seats: S.slice(0, 4), kind: 'case', rng: seeded(6) });
  assert.equal(publicFor(s).view.hand, null);
  assert.equal(publicFor(s).view.answer, null);
  const v = privateFor(s, 'b').view;
  assert.deepEqual(Object.keys(v.known).map(Number).sort((x, y) => x - y), [...s.g.hand.b].sort((x, y) => x - y));
});

test('Bot đấu bot: ván nào cũng xong, và bot khó phá được án', () => {
  let solved = 0, games = 0;
  for (const n of [3, 4, 5, 6]) for (const level of ['easy', 'medium', 'hard']) for (const walk of [false, true]) for (let seed = 1; seed <= 4; seed++) {
    const rng = seeded(seed * 17 + n);
    let s = createGame({ seats: S.slice(0, n), kind: 'case', opts: { rules: { walk } }, rng });
    for (let k = 0; k < 3000 && s.phase === 'play'; k++) { const u = publicFor(s).waiting[0]; s = submit(s, u, think('case', privateFor(s, u).view, publicFor(s), u, level, rng), rng); }
    assert.equal(s.phase, 'over', `${n} ${level} ${walk} ${seed}`);
    if (level !== 'easy') { games++; if (s.result.winners.length) solved++; }
  }
  assert.equal(solved, games, 'bot thường và khó chỉ kết án khi chắc');
});

test('AN8: không ai làm gì thì ván vẫn chạy', () => {
  let s = createGame({ seats: S.slice(0, 3), kind: 'case', rng: seeded(9) });
  for (let k = 0; k < 60; k++) s = timeout(s, seeded(k));
  assert.equal(s.phase, 'play');
});
