// Vẽ bài nói dối (VB) and Họa sĩ giả danh (HS) in docs/fun-rules.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';
import { raster, print, toText, fromText, oddness, W, H } from '../js/games/fun/forge-art.js';
import { forged } from '../js/games/fun/forge-bot.js';
import { LIVES, ROUNDS } from '../js/games/fun/forge.js';
import { pack } from '../js/games/fun/relay.js';
import { DRAW_PAIRS } from '../js/games/fun/wordbank.js';

const seeded = (n) => () => { n = (n * 1103515245 + 12345) % 2147483648; return n / 2147483648; };
const people = (n) => Array.from({ length: n }, (_, i) => `p${i}`);
const mk = (n, opts = {}, seed = 3) => createGame({ seats: people(n), kind: 'forge', opts: { mode: 'lives', ...opts }, rng: seeded(seed) });
const rig = (s, u, v) => { s.g.hands[u][0] = { v, s: 5 }; return s; };
const putAll = (s) => s.seats.filter((u) => !s.g.out.includes(u)).reduce((t, u) => submit(t, u, { kind: 'put', round: t.g.round, i: 0, ink: '' }), s);
const vote = (s, u, doubt) => submit(s, u, { kind: 'vote', round: s.g.round, k: s.g.k, doubt });

test('VB2: 5 lá mỗi người, không quá 4 lá mỗi số, số trên bàn đổi mỗi vòng', () => {
  let s = mk(6);
  const all = Object.values(s.g.hands).flat().map((c) => c.v);
  assert.equal(all.length, 30); for (let v = 1; v <= 9; v++) assert.ok(all.filter((x) => x === v).length <= 4);
  for (let i = 0; i < 3; i++) { const t = s.g.target, r = s.g.round; while (s.g.round === r) s = timeout(s, seeded(9)); assert.notEqual(s.g.target, t); }
});

test('VB4-VB5: lá úp kín tới lúc mở, người khác chỉ nhận được hình', () => {
  let s = mk(3);
  s = submit(s, 'p0', { kind: 'put', round: 1, i: 2, ink: '' });
  s = submit(s, 'p0', { kind: 'put', round: 1, i: 1, ink: pack([{ c: 0, w: 0, pts: [[10, 10], [500, 500]] }]) });
  assert.equal(s.g.put.p0.i, 1); assert.equal(privateFor(s, 'p1').view.card, null);
  for (const bad of [{ i: 9 }, { i: 0, round: 2 }, { i: 0, ink: 'zz' }, { i: 0, ink: 5 }]) assert.throws(() => submit(s, 'p1', { kind: 'put', round: 1, ink: '', ...bad }));
  s = putAll(s);
  assert.equal(s.g.phase, 'judge');
  const v = publicFor(s).view; assert.deepEqual(Object.keys(v.card).sort(), ['bits', 'u']); assert.equal(v.verdict, null); assert.equal(v.hand, null);
  assert.ok(!('real' in privateFor(s, 'p1').view)); assert.throws(() => vote(s, 'p0', true));
});

test('VB6-VB7: lá giả bị bắt thì người vẽ mất 1 mạng, lá thật thì ai bắt nấy mất', () => {
  let s = mk(3); const t = s.g.target;
  rig(s, 'p0', (t % 9) + 1); rig(s, 'p1', t); rig(s, 'p2', (t % 9) + 1);
  s = vote(vote(putAll(s), 'p1', true), 'p2', true);
  assert.deepEqual(s.g.lives, { p0: LIVES - 1, p1: LIVES, p2: LIVES }); assert.deepEqual(s.g.caught, { p0: 0, p1: 1, p2: 1 });
  assert.equal(s.g.verdict.v, (t % 9) + 1); assert.match(s.lines.at(-1).text, /giả/); assert.equal(s.lines.at(-1).uid, 'p0');
  s = vote(vote(timeout(s), 'p0', true), 'p2', false);
  assert.deepEqual(s.g.lives, { p0: LIVES - 2, p1: LIVES, p2: LIVES });
  s = vote(vote(timeout(s), 'p0', false), 'p1', false);
  assert.equal(s.g.fooled.p2, 1); assert.deepEqual(s.g.lives, { p0: LIVES - 2, p1: LIVES, p2: LIVES });
});

test('VB8-VB9: hết mạng thì bị loại, người cuối cùng thắng, cùng ngã thì cùng thắng', () => {
  let s = mk(2); const t = s.g.target; s.g.lives = { p0: 1, p1: 3 }; rig(s, 'p0', (t % 9) + 1);
  s = timeout(vote(putAll(s), 'p1', true));
  assert.equal(s.phase, 'over'); assert.deepEqual(s.result.winners, ['p1']);
  s = mk(3); const k = s.g.target; s.g.lives = { p0: 1, p1: 1, p2: 1 }; s.g.out = ['p0']; s.g.order = ['p1', 'p2']; rig(s, 'p1', k);
  s = timeout(vote(putAll(s), 'p2', true)); assert.deepEqual(s.result.winners, ['p1']);
});

test('VB8: kiểu súng dùng chung luật súng quay', () => {
  let s = mk(2, { mode: 'gun' }); const t = s.g.target; rig(s, 'p0', (t % 9) + 1); s.g.traps.p0.at = 0;
  assert.equal(publicFor(s).view.traps.p0, 6); assert.equal(publicFor(s).view.lives, null);
  s = vote(putAll(s), 'p1', true); assert.deepEqual(s.g.verdict.gone, ['p0']); assert.equal(s.g.traps.p0.left, 5);
});

test('VB10-VB11: không ai bấm gì thì ván vẫn kết thúc sau số vòng tối đa', () => {
  let s = mk(4), n = 0; while (s.phase === 'play' && n++ < 500) s = timeout(s, seeded(n));
  assert.equal(s.phase, 'over'); assert.equal(s.g.round, ROUNDS); assert.ok(s.result.winners.length);
});

test('VB3: hình gửi đi và nhận về giống hệt, lá thật nào cũng ra đúng số', () => {
  const g = raster({ v: 3, s: 8 }, pack([{ c: 0, w: 0, pts: [[200, 200], [200, 800]] }, { c: 1, w: 0, pts: [[700, 300], [700, 400]] }]));
  assert.deepEqual(fromText(toText(g)), g); assert.equal(g.length, W * H); assert.ok(toText(g).length < 3300);
  for (let v = 1; v <= 9; v++) for (let s = 0; s < 30; s++) {
    const o = oddness(print({ v, s }), v); assert.ok(o < 0.1, `${v} ${s} ${o}`);
    for (let x = 1; x <= 9; x++) if (x !== v) assert.ok(oddness(print({ v, s }), x) > 0.15, `${v} giống ${x}`);
  }
});

test('Bot sửa số nào thành số nào cũng giống hơn lúc chưa sửa', () => {
  const rng = seeded(4);
  for (let a = 1; a <= 9; a++) for (let b = 1; b <= 9; b++) if (a !== b) {
    const c = { v: a, s: 11 }, after = oddness(raster(c, pack(forged(c, b, 'hard', rng).list)), b);
    assert.ok(after < oddness(print(c), b) * 0.6, `${a} thành ${b}: ${after}`);
  }
});

test('VB13: 5 lá mỗi người, ván dài 7 lá, bài giữ nguyên qua các vòng', () => {
  for (const n of [2, 4, 6]) assert.ok(Object.values(mk(n, { mode: 'shed' }).g.hands).every((h) => h.length === 5));
  assert.equal(createGame({ seats: people(3), kind: 'forge', rng: seeded(1) }).g.shed, true);
  assert.ok(Object.values(mk(3, { mode: 'shed', rules: { seven: true } }).g.hands).every((h) => h.length === 7));
});

test('VB14: lá lọt thì bớt một lá, bị bắt thì cầm về, bắt nhầm thì rút, phạt nặng thì bị bắt cũng rút', () => {
  for (const strict of [false, true]) { const x = strict ? 1 : 0;
  let s = mk(3, { mode: 'shed', rules: { strict } }); const t = s.g.target, fake = (t % 9) + 1; s.g.order = ['p0', 'p1', 'p2'];
  rig(s, 'p0', fake); rig(s, 'p1', t); rig(s, 'p2', fake); s = putAll(s);
  const n = (y) => s.seats.map((u) => y.g.hands[u].length);
  s = vote(vote(s, 'p1', true), 'p2', false); assert.deepEqual(n(s), [5 + x, 5, 5]); assert.equal(s.g.hands.p0[0].v, fake);
  s = vote(vote(timeout(s), 'p0', true), 'p2', false); assert.deepEqual(n(s), [6 + x, 4, 5]);
  s = vote(vote(timeout(s), 'p0', false), 'p1', false); assert.deepEqual(n(s), [6 + x, 4, 4]); assert.deepEqual(s.g.out, []);
  s = timeout(s); assert.equal(s.g.round, 2); assert.deepEqual(n(s), [6 + x, 4, 4]); assert.equal(publicFor(s).view.counts.p0, 6 + x); }
});

test('VB15: hết bài phải chờ soi xong cả vòng, bắt nhầm phút cuối thì chưa thắng', () => {
  const last = (wrong) => {
    let s = mk(2, { mode: 'shed' }); const t = s.g.target; s.g.order = ['p0', 'p1']; s.g.hands.p0 = [{ v: t, s: 1 }]; rig(s, 'p1', t); s = putAll(s);
    s = timeout(vote(s, 'p1', false)); assert.equal(s.phase, 'play'); return timeout(vote(s, 'p0', wrong));
  };
  assert.deepEqual(last(false).result.winners, ['p0']); assert.equal(last(true).phase, 'play');
});

for (const mode of ['shed', 'lives', 'gun']) test(`Bot đấu bot kiểu ${mode}: ván nào cũng xong, lá giả có lọt có bị bắt`, () => {
  let rounds = 0, fakes = 0, slipped = 0, wrong = 0, reals = 0;
  for (let i = 0; i < 24; i++) {
    const rng = seeded(i + 50), level = ['easy', 'medium', 'hard'][i % 3]; let s = mk(2 + (i % 5), { mode }, i + 1), n = 0;
    while (s.phase === 'play' && n++ < 1000) {
      const u = publicFor(s).waiting[0];
      if (!u) { const o = s.g.verdict; if (o.real) { reals++; wrong += o.doubt.length > 0; } else { fakes++; slipped += !o.doubt.length; } s = timeout(s, rng); continue; }
      s = submit(s, u, think('forge', privateFor(s, u).view, publicFor(s), u, level, rng), rng);
    }
    assert.equal(s.phase, 'over'); rounds = Math.max(rounds, s.g.round); if (mode === 'shed') assert.equal(Object.values(s.g.hands).flat().length + s.g.pile.length + s.g.used.length, s.seats.length > 4 ? 72 : 45);
  }
  console.log(mode, { rounds, fakes, slipped, reals, wrong });
  assert.ok(slipped / fakes > 0.1 && slipped / fakes < 0.7); assert.ok(wrong / reals < 0.7);
});

const fa = (n, opts, seed = 2) => createGame({ seats: people(n), kind: 'fakeart', opts, rng: seeded(seed) });
const ink = (k = 1) => pack(Array.from({ length: k }, () => ({ c: 0, w: 0, pts: [[1, 1], [9, 9]] })));
const draw = (s) => { while (s.g.phase === 'draw') s = submit(s, publicFor(s).waiting[0], { kind: 'stroke', n: publicFor(s).view.n, ink: ink() }); return s; };

test('HS1-HS3: ai cũng biết từ trừ đúng một người, người xem không thấy gì', () => {
  const s = fa(5), know = s.seats.filter((u) => privateFor(s, u).view.word);
  assert.equal(know.length, 4); assert.ok(privateFor(s, s.g.fake).view.isFake); assert.ok(s.g.theme);
  const pub = JSON.stringify(publicFor(s)); assert.ok(!pub.includes(s.g.word)); assert.equal(publicFor(s).view.fake, null);
  assert.ok(['mèo nhà Lan', 'cô Hoa'].includes(fa(3, { questions: ['mèo nhà Lan, cô Hoa'] }).g.word));
});

test('HS4: lần lượt mỗi người đúng một nét, đủ vòng thì bầu', () => {
  let s = fa(4, { mode: '2' }); const first = publicFor(s).waiting[0];
  assert.throws(() => submit(s, s.seats.find((u) => u !== first), { kind: 'stroke', n: 0, ink: ink() }));
  for (const bad of [ink(2), '', 'q']) assert.throws(() => submit(s, first, { kind: 'stroke', n: 0, ink: bad }));
  s = draw(s); assert.equal(s.g.strokes.length, 8); assert.equal(s.g.phase, 'vote');
  for (const u of s.seats) assert.equal(s.g.strokes.filter((x) => x.u === u).length, 2);
});

test('HS5-HS7: bầu trúng thì được đoán từ, đoán trúng vẫn thắng; bầu hòa là lọt', () => {
  const s = draw(fa(4)), f = s.g.fake, other = s.seats.filter((u) => u !== f);
  assert.throws(() => submit(s, f, { kind: 'vote', to: f }));
  const cast = (to) => s.seats.reduce((t, u) => submit(t, u, { kind: 'vote', to: to(u) }), s);
  const hit = cast((u) => (u === f ? other[0] : f)); assert.equal(hit.g.phase, 'guess'); assert.ok(!JSON.stringify(publicFor(hit)).includes(s.g.word));
  assert.deepEqual(submit(hit, f, { kind: 'guess', text: s.g.word.toUpperCase() }).result.winners, [f]);
  assert.deepEqual(submit(hit, f, { kind: 'guess', text: 'sai bét' }).result.winners.sort(), other.sort());
  const tie = cast((u) => (u === f || u === other[1] ? other[0] : u === other[0] ? f : f)); assert.deepEqual(tie.result.winners, [f]);
});

test('HS8: bỏ đi giữa chừng thì ván vẫn xong', () => {
  let s = fa(3), n = 0; while (s.phase === 'play' && n++ < 50) s = timeout(s); assert.equal(s.phase, 'over'); assert.deepEqual(s.result.winners, [s.g.fake]);
});

test('HS10-HS12: mỗi người một tranh, gián điệp có từ khác mà không được báo', () => {
  let s = fa(4, { mode: 'pair' }); const f = s.g.fake, w = (u) => privateFor(s, u).view.word, other = s.seats.filter((u) => u !== f);
  assert.equal(new Set(other.map(w)).size, 1); assert.notEqual(w(f), w(other[0])); assert.ok(!JSON.stringify(privateFor(s, f)).includes('isFake'));
  for (const u of s.seats.slice(0, 3)) s = submit(s, u, { kind: 'sheet', ink: ink(3) });
  s = submit(s, s.seats[0], { kind: 'sheet', ink: ink(2) }); assert.equal(publicFor(s).view.sheets, null); assert.throws(() => submit(s, s.seats[3], { kind: 'sheet', ink: '' }));
  s = timeout(s); assert.equal(s.g.phase, 'vote'); assert.equal(publicFor(s).view.sheets[s.seats[3]], ''); assert.equal(publicFor(s).view.fake, null);
  const pub = JSON.stringify(publicFor(s)); assert.ok(!pub.includes(s.g.word) && !pub.includes(s.g.other));
  const cast = (to) => s.seats.reduce((t, u) => submit(t, u, { kind: 'vote', to: to(u) }), s);
  const hit = cast((u) => (u === f ? other[0] : f)); assert.equal(hit.phase, 'over'); assert.deepEqual(hit.result.winners.sort(), [...other].sort()); assert.ok(hit.result.text.includes(s.g.other));
  assert.deepEqual(cast((u) => (u === other[0] ? other[1] : other[0])).result.winners, [f]);
  const own = fa(3, { mode: 'pair', questions: ['trà đá / trà chanh', 'hỏng', 'x / X'] }); assert.deepEqual([own.g.word, own.g.other].sort(), ['trà chanh', 'trà đá']);
});

test('Cặp từ vẽ: hai từ khác nhau, không cặp nào trùng', () => {
  assert.equal(new Set(DRAW_PAIRS.map((p) => [...p].sort().join('/'))).size, DRAW_PAIRS.length); for (const [a, b] of DRAW_PAIRS) assert.notEqual(a, b);
});
