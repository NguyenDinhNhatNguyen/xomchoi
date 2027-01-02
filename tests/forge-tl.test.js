import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';
import { pack } from '../js/games/fun/relay.js';
import { print, oddness, toText } from '../js/games/fun/forge-art.js';
import { FACE } from '../js/games/fun/forge-tl.js';
import { instantWin } from '../js/games/deck/tienlen.js';

const seeded = (n) => () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; };
const people = (n) => Array.from({ length: n }, (_, i) => `p${i}`);
const mk = (n, seed = 3) => createGame({ seats: people(n), kind: 'forge', opts: { mode: 'tl' }, rng: seeded(seed) });
const C = (r, s = 0) => ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'].indexOf(r) * 4 + s;
const R = (r) => C(r) / 4;
const rig = (hands, turn = 'p0') => { const s = mk(Object.keys(hands).length); Object.assign(s.g.base, { hands: structuredClone(hands), turn, mustPlay: null }); return s; };
const play = (s, u, cards, paint) => submit(s, u, { kind: 'play', n: s.g.n, cards, paint });
const vote = (s, u, doubt) => submit(s, u, { kind: 'vote', n: s.g.n, doubt });
const trust = (s) => publicFor(s).waiting.reduce((t, u) => vote(t, u, false), s);
const hands = (s) => s.g.base.hands;
const INKED = pack([{ c: 0, w: 0, pts: [[200, 200], [700, 800]] }]);

test('TV1: chia 13 lá, 5 người 10 lá, 6 người 8 lá, lá nhỏ nhất đi trước, không ai tới trắng', () => {
  for (const [n, size] of [[2, 13], [3, 13], [4, 13], [5, 10], [6, 8]]) for (let i = 0; i < 20; i++) {
    const s = mk(n, i + 1), all = Object.values(hands(s)).flat();
    assert.ok(Object.values(hands(s)).every((h) => h.length === size && !instantWin(h, true))); assert.equal(new Set(all).size, all.length); assert.ok(hands(s)[s.g.base.turn].includes(Math.min(...all)));
  }
});

test('TV2-TV3: lá vẽ giữ nguyên chất, bộ xét theo số đã khai', () => {
  const s = rig({ p0: [C('3', 1), C('8', 2), C('K')], p1: [C('4'), C('5')], p2: [C('6'), C('7')] });
  const t = play(s, 'p0', [C('3', 1), C('8', 2)], [{ c: C('3', 1), as: R('8'), ink: INKED }]);
  assert.deepEqual(publicFor(t).view.lead.cards, [C('8', 1), C('8', 2)]); assert.equal(t.g.phase, 'check'); assert.deepEqual(hands(t).p0, [C('K')]);
  assert.throws(() => play(s, 'p0', [C('3', 1), C('8', 2)], []), /không hợp lệ/);
  assert.throws(() => play(rig({ p0: [C('3'), C('8')], p1: [C('4')] }), 'p0', [C('3'), C('8')], [{ c: C('3'), as: R('8'), ink: INKED }]), /trùng/);
  const p = (c) => ({ c, as: R('A'), ink: '' }), many = rig({ p0: [0, 1, 2, 4], p1: [9] });
  assert.throws(() => play(many, 'p0', [0, 1, 2], [0, 1, 2].map(p)), /nhiều nhất 2/);
  for (const bad of [{ c: 0, as: 13, ink: '' }, { c: 9, as: 1, ink: '' }, { c: 0, as: 1, ink: '<b>' }, null]) assert.throws(() => play(many, 'p0', [0], [bad]));
});

test('TV2: lá bắt buộc của nước đầu không được sửa', () => {
  const s = mk(4), u = s.g.base.turn, low = s.g.base.mustPlay;
  assert.throws(() => play(s, u, [low], [{ c: low, as: 11, ink: INKED }]), /bắt buộc/); assert.equal(play(s, u, [low]).g.phase, 'check');
});

test('TV5-TV6: bắt đúng thì người vẽ cầm bài về, mất lượt, nhận thêm lá nhỏ nhất của người bắt', () => {
  let s = rig({ p0: [C('3'), C('K')], p1: [C('4'), C('Q')], p2: [C('6'), C('7')] });
  s = vote(play(s, 'p0', [C('3')], [{ c: C('3'), as: R('9'), ink: INKED }]), 'p2', true); // opening play: the next seat opens instead
  assert.equal(s.g.phase, 'show'); assert.deepEqual(hands(s), { p0: [C('3'), C('6'), C('K')], p1: [C('4'), C('Q')], p2: [C('7')] }); assert.equal(publicFor(s).view.verdict.real, false);
  s = timeout(s); assert.equal(publicFor(s).waiting[0], 'p1'); assert.equal(s.g.base.lead, null); assert.equal(s.g.table, null); assert.equal(s.g.caught.p2, 1);
  s = trust(play(s, 'p1', [C('4')])); // following: a caught player counts as passed and the old card stays on the table
  s = vote(play(s, 'p2', [C('7')], [{ c: C('7'), as: R('A'), ink: INKED }]), 'p0', true); assert.deepEqual(hands(s).p2, [C('3'), C('7')]);
  s = timeout(s); assert.equal(publicFor(s).waiting[0], 'p0'); assert.deepEqual(publicFor(s).view.lead.cards, [C('4')]); assert.deepEqual(publicFor(s).view.table.cards.map((x) => x.c), [C('4')]); assert.deepEqual(s.g.base.passed, ['p2']);
});

test('TV6: bắt nhầm thì người bắt nhận lá nhỏ nhất, cho hết lá cuối là thắng', () => {
  const s = rig({ p0: [C('3'), C('5')], p1: [C('4'), C('Q')] }), t = vote(play(s, 'p0', [C('3')]), 'p1', true);
  assert.deepEqual(hands(t), { p0: [], p1: [C('4'), C('5'), C('Q')] }); assert.equal(t.phase, 'play'); const o = timeout(t); assert.deepEqual(o.result.winners, ['p0']);
  const c = rig({ p0: [C('3'), C('5')], p1: [C('4')] }); assert.deepEqual(timeout(vote(play(c, 'p0', [C('3')], [{ c: C('3'), as: 5, ink: INKED }]), 'p1', true)).result.winners, ['p1']);
});

test('TV7: hết bài bằng lá giả chỉ thắng khi không ai bắt', () => {
  const s = play(rig({ p0: [C('3')], p1: [C('4'), C('Q')] }), 'p0', [C('3')], [{ c: C('3'), as: R('K'), ink: INKED }]); assert.equal(s.phase, 'play');
  assert.deepEqual(trust(s).result.winners, ['p0']); assert.equal(trust(s).g.fooled.p0, 1); assert.equal(timeout(vote(s, 'p1', true)).phase, 'play');
});

test('TV8: hết giờ thì bỏ lượt hoặc đánh lá nhỏ nhất, hết giờ soi là tin, tin nhắn cũ bị từ chối', () => {
  let s = rig({ p0: [C('3'), C('5')], p1: [C('4'), C('Q')] }); const old = s.g.n;
  s = timeout(s); assert.deepEqual(publicFor(s).view.lead.cards, [C('3')]); s = timeout(s); assert.equal(publicFor(s).waiting[0], 'p1'); assert.throws(() => submit(s, 'p1', { kind: 'pass', n: old }));
  s = timeout(s); assert.equal(publicFor(s).waiting[0], 'p0'); assert.equal(s.g.base.lead, null);
});

test('Không lộ lá gốc: khán giả và người khác chỉ thấy hình và số đã khai', () => {
  const s = play(rig({ p0: [C('3'), C('5')], p1: [C('4'), C('Q')] }), 'p0', [C('3')], [{ c: C('3'), as: R('9'), ink: INKED }]);
  for (const v of [publicFor(s).view, privateFor(s, 'p1').view]) { assert.ok(!('play' in v) && !('before' in v) && !('seeds' in v)); assert.deepEqual(Object.keys(v.table.cards[0]), ['c', 'bits']); }
  assert.equal(publicFor(s).view.hand, null); assert.ok(!publicFor(s).log?.some((l) => l.text.includes('3♠')));
});

test('Hình 13 số: sạch với chính nó, khác hẳn số khác', () => {
  for (const a of FACE) { const g = print({ v: a, s: 77 }); assert.ok(oddness(g, a) < 0.07, `${a}`); for (const b of FACE) if (a !== b) assert.ok(oddness(g, b) > 0.12, `${a} ${b} ${oddness(g, b)}`); assert.ok(toText(g).length < 3300); }
});

test('Bot đánh tới hết ván, đủ 52 lá', () => {
  const stat = { steps: [], plays: 0, fake: 0, caught: 0, wrong: 0 }, rng = seeded(9);
  for (const n of [2, 3, 4, 4, 5, 6]) {
    let s = mk(n, n * 7), i = 0;
    for (; s.phase === 'play' && i < 1500; i++) {
      const u = publicFor(s).waiting[0], ph = s.g.phase;
      s = u ? submit(s, u, think('forge', privateFor(s, u).view, publicFor(s), u, ['easy', 'medium', 'hard'][i % 3], rng), rng) : timeout(s, rng);
      if (ph === 'play' && s.g.phase === 'check') { stat.plays++; if (s.g.play.real.some((c, k) => c !== s.g.play.claims[k])) stat.fake++; }
      if (ph === 'check' && s.g.phase === 'show') s.g.verdict.real ? stat.wrong++ : stat.caught++;
      assert.ok(Object.values(hands(s)).flat().length <= 52); assert.ok(JSON.stringify(publicFor(s)).length < 60000);
    }
    assert.equal(s.phase, 'over'); stat.steps.push(i);
  }
  console.log('tl', JSON.stringify(stat)); assert.ok(stat.fake > stat.caught && stat.caught > 0);
});
