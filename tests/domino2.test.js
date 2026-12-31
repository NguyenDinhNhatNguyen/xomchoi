// Domino DM9-DM13, Lật hình LH5, Chuyến tàu CT, Domino 42 BH (docs/fun-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as dm from '../js/games/fun/domino.js';
import * as mem from '../js/games/fun/memory.js';
import * as tr from '../js/games/domino/train.js';
import * as f42 from '../js/games/domino/forty.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const dom = (mode, line, hands, extra = {}) => {
  const seats = Object.keys(hands), g = dm.create(seats, { mode }, seeded(1));
  Object.assign(g, { must: null, turn: 0, line, ends: line.length ? [line[0][0], line.at(-1)[1]] : null, start: 0, pile: [[0, 0]], hands, ...extra });
  return g;
};
const play = (g, u, tile, end, out) => dm.apply(g, u, { kind: 'play', tile, end, out }, seeded(2));

test('DM10: đôi đầu tiên mở thêm hai đầu sau khi hai bên đã có quân', () => {
  const g = dom('allfives', [], { a: [[5, 5], [2, 5], [5, 6], [0, 0]], b: [[5, 1], [3, 5], [0, 1]] });
  play(g, 'a', 0, 'R');
  assert.equal(g.scores.a, 10, 'đôi 5 mở đầu tính 10');
  assert.throws(() => play(g, 'b', 0, 'U'), /không nối/, 'chưa mở đầu trên');
  play(g, 'b', 0, 'L'); // 1-5 | 5-5: 1 + 10 = 11
  assert.equal(g.scores.b, 0);
  play(g, 'a', 0, 'R'); // 1 .. 2 = 3
  assert.deepEqual(dm.slots(g), [['L', 1], ['R', 2], ['U', 5], ['D', 5]]);
  assert.equal(dm.endSum(g), 3, 'đầu còn trống của đôi không tính');
  play(g, 'b', 0, 'U'); // 1 + 2 + 3 = 6
  assert.equal(dm.endSum(g), 6);
  play(g, 'a', 0, 'D'); // 1 + 2 + 3 + 6 = 12
  assert.equal(dm.endSum(g), 12);
  play(g, 'b', 0, 'L'); // hết quân: 0 + 2 + 3 + 6 = 11, a còn 0-0
  assert.equal(g.roundNo, 2);
});
test('DM10: chỉ đôi đầu tiên là ngã tư, đôi sau thì không, và điểm ván làm tròn tới 5', () => {
  const g = dom('allfives', [[1, 2]], { a: [[2, 2], [4, 4]], b: [[2, 4], [0, 3]] });
  play(g, 'a', 0, 'R'); assert.equal(g.spin, 1); // 1 + 2-2 = 5
  play(g, 'b', 0, 'R');
  play(g, 'a', 0, 'R'); // hết quân; b còn 0-3 = 3, làm tròn thành 5. Hai đầu 1 + 8 = 9
  assert.deepEqual(g.scores, { a: 10, b: 5 }); // a: 5 + 5, b: 1 + 4
  const h = dom('allfives', [[2, 2], [2, 4]], { a: [[4, 4], [1, 1]], b: [[2, 3], [1, 1]] }, { spin: 0 });
  play(h, 'a', 0, 'R'); play(h, 'b', 0, 'L');
  assert.equal(h.spin, 1); assert.equal(h.line[h.spin][0], 2);
  assert.deepEqual(dm.slots(h).slice(2), [['U', 2], ['D', 2]]);
});
test('DM11: chạm nhau cộng 7, bốn quân Matador nối đâu cũng được và tự chọn mặt quay ra', () => {
  const g = dom('matador', [[3, 0]], { a: [[4, 6], [0, 5], [2, 5], [1, 1]], b: [[6, 6], [1, 2]] });
  const can = dm.playable(g, 'a').map((x) => x.join());
  assert.deepEqual(can.sort(), ['0,L,6', '2,L,2', '2,L,5', '2,R,2', '2,R,5'].sort());
  assert.throws(() => dm.apply(g, 'a', { kind: 'draw' }), /nối được/);
  play(g, 'a', 2, 'R', 5);
  assert.deepEqual(g.line, [[3, 0], [2, 5]]); assert.deepEqual(g.ends, [3, 5]);
  play(g, 'b', 1, 'R', 1); // 2 chạm 5
  assert.deepEqual(g.ends, [3, 1]);
  const only = dom('matador', [[3, 0]], { a: [[3, 4], [2, 2]], b: [[1, 1]] });
  dm.apply(only, 'a', { kind: 'draw' });
  assert.equal(only.hands.a.length, 3, 'chỉ còn Matador thì được giữ lại và bốc');
});
test('DM12: hai đầu giống nhau 2 điểm, có đôi ở đầu 3 điểm, hết quân cộng 2, đích 15', () => {
  const g = dom('bergen', [[4, 1]], { a: [[1, 4], [6, 6]], b: [[4, 4], [2, 4]] });
  play(g, 'a', 0, 'R'); assert.equal(g.scores.a, 2);
  play(g, 'b', 0, 'L'); assert.equal(g.scores.b, 3);
  const h = dom('bergen', [[4, 1]], { a: [[1, 3]], b: [[5, 5]] });
  play(h, 'a', 0, 'R'); assert.equal(h.scores.a, 2);
  assert.equal(dm.goalOf(g), 15);
  for (let s = 1; s < 20; s++) {
    const x = dm.create(['a', 'b', 'c'], { mode: 'bergen' }, seeded(s)), d = Object.values(x.hands).flat().filter(([p, q]) => p === q).map((t) => t[0]);
    if (d.length) assert.equal(x.must[0], Math.min(...d), 'đôi nhỏ nhất đi trước');
  }
});
test('DM13: lật quân ngoài cùng bên phải, không nối được thì về bên trái, không ai thấy bài', () => {
  const g = dom('blind', [[1, 2]], { a: [[3, 4], [5, 6]], b: [[0, 2], [1, 2]] }, { pile: [] });
  assert.equal(dm.view(g, 'a').hand, null); assert.deepEqual(dm.view(g, 'a').can, []);
  dm.apply(g, 'a', { kind: 'flip' }, seeded(1));
  assert.deepEqual(g.hands.a, [[5, 6], [3, 4]]);
  dm.apply(g, 'b', { kind: 'flip' }, seeded(1)); // 1-2 fits both ends
  assert.deepEqual(dm.view(g, 'b').flip, [1, 2]); assert.equal(dm.view(g, 'b').can.length, 2);
  play(g, 'b', 1, 'L');
  assert.deepEqual(g.ends, [2, 2]); assert.equal(g.flip, false); assert.equal(g.seats[g.turn], 'a');
  const n = dm.create(['a', 'b', 'c'], { mode: 'blind' }, seeded(3));
  assert.deepEqual([n.hands.a.length, n.pile.length, dm.goalOf(n)], [5, 0, 61]);
});
test('LH5: 28 quân domino, hai quân cộng 12 chấm là một cặp, bàn nào cũng lấy hết được', () => {
  const g = mem.create(['a', 'b'], { mode: 'dom' }, seeded(4));
  assert.equal(g.cells.length, 28); assert.equal(g.cols, 7);
  const at = (a, b) => g.cells.indexOf(dm.TILES.findIndex((t) => t[0] === a && t[1] === b));
  mem.apply(g, 'a', { kind: 'flip', i: at(2, 3) }, seeded(1)); mem.apply(g, 'a', { kind: 'flip', i: at(3, 4) }, seeded(1));
  assert.equal(g.scores.a, 1);
  mem.apply(g, 'a', { kind: 'flip', i: at(6, 6) }, seeded(1)); mem.apply(g, 'a', { kind: 'flip', i: at(0, 1) }, seeded(1));
  assert.equal(g.seats[g.turn], 'b');
});

const rail = (hands, x = {}) => { const g = tr.create(Object.keys(hands), {}, seeded(1)); return Object.assign(g, { hands, turn: 0, pile: [[0, 1]], ...x }); };
const lay = (g, u, tile, to) => tr.apply(g, u, { kind: 'play', tile, to }, seeded(1));
test('CT1-CT3: đầu máy 6-6, chia 7 hoặc 5 quân, chỉ nối tàu mình, tàu chung và tàu đang mở', () => {
  const g = tr.create(['a', 'b', 'c'], {}, seeded(1));
  assert.deepEqual([g.hub, g.hands.a.length, g.pile.length], [6, 5, 12]);
  assert.equal(tr.create(['a', 'b'], {}, seeded(1)).hands.a.length, 7);
  const r = rail({ a: [[6, 1], [2, 3]], b: [[1, 1]] });
  assert.deepEqual(tr.playable(r, 'a'), [[0, 'a'], [0, 'mex']]);
  r.trains.b.open = true;
  assert.deepEqual(tr.playable(r, 'a'), [[0, 'a'], [0, 'mex'], [0, 'b']]);
  lay(r, 'a', 0, 'b');
  assert.deepEqual(r.trains.b.t, [[6, 1]]); assert.equal(r.trains.b.open, true, 'người khác nối thì dấu vẫn còn');
});
test('CT4: không nối được thì bốc một quân, vẫn không được thì mở tàu; tự nối tàu mình thì đóng lại', () => {
  const g = rail({ a: [[1, 2]], b: [[6, 3], [4, 4]] });
  tr.apply(g, 'a', { kind: 'draw' }, seeded(1));
  assert.equal(g.trains.a.open, true); assert.equal(g.seats[g.turn], 'b'); assert.equal(g.hands.a.length, 2);
  lay(g, 'b', 0, 'a');
  g.hands.a = [[3, 5], [0, 0]];
  lay(g, 'a', 0, 'a');
  assert.equal(g.trains.a.open, false);
});
test('CT5-CT7: quân đôi được đánh thêm, đôi chưa nối thì người sau phải nối vào đó', () => {
  const g = rail({ a: [[6, 6], [1, 1], [6, 1], [6, 2], [0, 0]], b: [[1, 3], [6, 5], [0, 0]] });
  g.trains.a.t = [[6, 1]]; g.hands.a = [[1, 1], [6, 2], [0, 0]];
  lay(g, 'a', 0, 'a');
  assert.equal(g.seats[g.turn], 'a'); assert.equal(g.chain, true);
  lay(g, 'a', 0, 'mex');
  assert.equal(g.seats[g.turn], 'b'); assert.deepEqual(g.pend, ['a']);
  assert.deepEqual(tr.playable(g, 'b'), [[0, 'a']], 'phải nối vào đôi dù tàu đang đóng');
  lay(g, 'b', 0, 'a'); assert.deepEqual(g.pend, []);
  const h = rail({ a: [[1, 1], [6, 2], [4, 4]], b: [[6, 5], [0, 0]] }, { pile: [[2, 2]] });
  h.trains.a.t = [[6, 1]]; lay(h, 'a', 0, 'a'); lay(h, 'a', 0, 'mex');
  assert.deepEqual(h.pend, [], 'không còn quân số 1 nào nên đôi hết hiệu lực');
});
test('CT8-CT9: hết quân là thắng, kể cả bằng quân đôi; tắc thì ít chấm nhất; bảy ván cộng chấm phạt', () => {
  const g = rail({ a: [[6, 6]], b: [[1, 3]] }, { pile: [] });
  g.trains.a.t = [[6, 6]]; g.hands.a = [[6, 6]];
  lay(g, 'a', 0, 'a');
  assert.deepEqual(tr.end(g).winners, ['a']); assert.equal(g.pen.b, 4);
  const h = rail({ a: [[1, 2]], b: [[1, 3]] }, { pile: [] });
  tr.apply(h, 'a', { kind: 'pass' }, seeded(1)); tr.apply(h, 'b', { kind: 'pass' }, seeded(1));
  assert.deepEqual(tr.end(h).winners, ['a']);
  const s = tr.create(['a', 'b'], { mode: 'seven' }, seeded(1));
  Object.assign(s, { hands: { a: [[6, 1]], b: [[2, 2]] }, turn: 0 }); lay(s, 'a', 0, 'a');
  assert.equal(tr.end(s), null); assert.equal(s.hub, 5); assert.equal(s.seats[s.turn], 'b'); assert.equal(s.pen.b, 4);
});

test('BH5-BH7: 42 điểm một ván, quân chủ, chất dẫn là số lớn, đôi mạnh nhất', () => {
  assert.equal(dm.TILES.reduce((n, t) => n + f42.worth(t), 0) + 7, 42);
  assert.equal(f42.suitOf([5, 6], 3), 6); assert.equal(f42.suitOf([3, 6], 3), 3); assert.equal(f42.suitOf([5, 6], 5), 5);
  assert.ok(f42.inSuit([5, 6], 5, 3)); assert.ok(!f42.inSuit([3, 5], 5, 3), 'quân có số chủ chỉ là chủ');
  assert.equal(f42.best([[4, 1], [4, 4], [6, 6], [4, 3]], 0), 1);
  assert.equal(f42.best([[4, 1], [4, 4], [0, 2], [0, 1]], 0), 2);
  assert.equal(f42.best([[0, 0], [0, 6], [1, 0], [2, 0]], 5), 0);
});
const deal42 = (x = {}, opts = {}) => Object.assign(f42.create(['a', 'b', 'c', 'd'], opts, seeded(1)), x);
const go = (g, u, act) => f42.apply(g, u, act, seeded(1));
test('BH3-BH4: hô một lượt, cao hơn mức trước, cả bàn bỏ thì chia lại', () => {
  const g = deal42();
  assert.equal(g.hands.a.length, 7);
  assert.throws(() => go(g, 'a', { kind: 'bid', n: 29 }), /không hợp lệ/);
  go(g, 'a', { kind: 'bid', n: 31 });
  assert.throws(() => go(g, 'b', { kind: 'bid', n: 31 }), /không hợp lệ/);
  go(g, 'b', { kind: 'pass' }); go(g, 'c', { kind: 'pass' }); go(g, 'd', { kind: 'bid', n: 32 });
  assert.equal(g.phase, 'trump'); assert.equal(g.seats[g.turn], 'd');
  const p = deal42(); for (const u of 'abcd') go(p, u, { kind: 'pass' });
  assert.equal(p.phase, 'bid'); assert.equal(p.seats[p.turn], 'b');
  assert.ok(!f42.bidsFor(deal42()).includes(84)); assert.deepEqual(f42.bidsFor(deal42({ high: { u: 'a', n: 84 } }, { mode: 'marks' })), [126]);
});
test('BH6, BH8: phải theo chất, đội hô không đủ điểm thì đội kia thắng', () => {
  const g = deal42({ phase: 'play', trump: 6, high: { u: 'a', n: 42 }, turn: 0, hands: { a: [[5, 4], [6, 6]], b: [[5, 5], [1, 1]], c: [[5, 0], [2, 2]], d: [[6, 5], [0, 0]] } });
  go(g, 'a', { kind: 'play', tile: 0 });
  assert.deepEqual(f42.legal(g, 'b'), [0]); go(g, 'b', { kind: 'play', tile: 0 });
  go(g, 'c', { kind: 'play', tile: 0 });
  assert.deepEqual(f42.legal(g, 'd'), [0, 1], '6-5 là chủ, không phải chất 5');
  go(g, 'd', { kind: 'play', tile: 1 });
  assert.deepEqual(f42.end(g).winners, ['b', 'd']); assert.equal(g.pts[1], 16);
});
test('BH9-BH11: luật thêm chỉ có khi được tick, Thua sạch thì đồng đội ngồi ngoài', () => {
  assert.equal(f42.trumpsFor(deal42({ high: { u: 'a', n: 42 } })).length, 7);
  const all = { rules: { follow: true, doubles: true, nello: true } };
  assert.deepEqual(f42.trumpsFor(deal42({ high: { u: 'a', n: 41 } }, all)).slice(7), ['F', 'D']);
  const g = deal42({ phase: 'play', trump: 'N', high: { u: 'a', n: 42 }, turn: 0, hands: { a: [[1, 0]], b: [[1, 1], [2, 1]].slice(1), c: [[6, 6]], d: [[3, 1]] } }, all);
  assert.ok(!f42.inSuit([1, 1], 1, 'N'), 'đôi là chất riêng');
  go(g, 'a', { kind: 'play', tile: 0 }); go(g, 'b', { kind: 'play', tile: 0 });
  assert.equal(g.seats[g.turn], 'd', 'bỏ qua đồng đội c');
  go(g, 'd', { kind: 'play', tile: 0 });
  assert.deepEqual(f42.end(g).winners, ['a', 'c']);
  assert.equal(f42.best([[2, 2], [6, 6], [2, 1]], 'D'), 1); assert.equal(f42.best([[6, 4], [6, 6], [1, 1]], 'F'), 1);
});

const run = (kind, n, opts, levels, seed, cap = 6000) => {
  const rng = seeded(seed), seats = ['a', 'b', 'c', 'd'].slice(0, n);
  let s = createGame({ seats, kind, opts, rng }), k = 0;
  for (; k < cap && s.phase === 'play'; k++) {
    const u = publicFor(s).waiting[0], a = think(kind, privateFor(s, u).view, publicFor(s), u, levels[seats.indexOf(u) % levels.length], rng);
    s = k % 37 === 36 ? timeout(s, rng) : submit(s, u, a, rng);
  }
  assert.equal(s.phase, 'over', `${kind} ${JSON.stringify(opts)} ${n} người, seed ${seed}, ${k} bước`);
  return s;
};
test('Bot đấu bot: mọi kiểu đều tới hết ván', () => {
  for (const seed of [1, 2, 3, 4]) {
    for (const n of [2, 3, 4]) {
      for (const mode of ['allfives', 'matador', 'bergen', 'blind', 'fives']) run('domino', n, { mode }, ['easy', 'hard'], seed * 7 + n);
      for (const mode of ['one', 'seven']) run('train', n, { mode }, ['medium', 'hard'], seed * 11 + n);
      run('memory', n, { mode: 'dom' }, ['medium', 'hard'], seed * 5 + n);
    }
    for (const mode of ['one', 'marks']) run('forty', 4, { mode, rules: { follow: true, doubles: true, nello: true } }, ['medium', 'hard'], seed);
  }
});
test('Thua sạch và các kiểu chủ lạ: bot vẫn đánh đúng luật tới hết', () => {
  for (const t of ['F', 'D', 'N']) for (let seed = 1; seed < 9; seed++) {
    const rng = seeded(seed * 13);
    let s = createGame({ seats: ['a', 'b', 'c', 'd'], kind: 'forty', opts: { rules: { follow: true, doubles: true, nello: true } }, rng });
    s = submit(s, 'a', { kind: 'bid', n: 42 }, rng); for (const u of 'bcd') s = submit(s, u, { kind: 'pass' }, rng);
    s = submit(s, 'a', { kind: 'trump', t }, rng);
    for (let k = 0; k < 40 && s.phase === 'play'; k++) { const u = publicFor(s).waiting[0]; s = submit(s, u, think('forty', privateFor(s, u).view, publicFor(s), u, 'hard', rng), rng); }
    assert.equal(s.phase, 'over');
  }
});
test('Bot khó thắng bot dễ nhiều hơn', () => {
  const rate = (kind, opts, n, games) => { let w = 0; for (let i = 0; i < games; i++) { const s = run(kind, n, opts, i % 2 ? ['hard', 'easy'] : ['easy', 'hard'], 100 + i * 17); if (s.result.winners.includes(i % 2 ? 'a' : 'b')) w++; } return w / games; };
  const r = { allfives: rate('domino', { mode: 'allfives' }, 2, 40), bergen: rate('domino', { mode: 'bergen' }, 2, 40), train: rate('train', { mode: 'seven' }, 2, 40), forty: rate('forty', { mode: 'marks' }, 4, 60) };
  console.log('hard win rate', r);
  assert.ok(r.allfives > 0.5 && r.train > 0.5 && r.forty > 0.5, JSON.stringify(r));
});
test('Dữ liệu phòng bị sửa bậy không chèn được mã vào hình vẽ bàn domino', async () => {
  const { lineSvg } = await import('../js/games/domino/screens.js');
  const v = { mode: 'draw', line: [[1, 2]], U: [], D: [], start: 0, spin: null, slots: [['L', 1], ['R', 2]] };
  assert.match(lineSvg(v, new Set()).html, /số 2/);
  const bad = lineSvg({ ...v, slots: [['L', '</title><img src=x onerror=alert(1)>'], ['R', 2]] }, new Set()).html;
  assert.ok(!bad.includes('<img'));
});
