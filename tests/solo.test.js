// Chơi một mình, SO1-SO27 in docs/solo-rules.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SOLO } from '../js/games/solo/engine.js';
import { RANKS, SUITS, suit } from '../js/games/deck/cards.js';
import { val } from '../js/games/solo/cards.js';
import { solutions, clash } from '../js/games/solo/sudoku.js';
import { near, count } from '../js/games/solo/mines.js';
import { solvable } from '../js/games/solo/dominocell.js';
import { canRun, canArm } from '../js/games/solo/dungeon.js';
import { line, mayDrop } from '../js/games/solo/pairs.js';

const seeded = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const c = (t) => RANKS.indexOf(t.slice(0, -1)) * 4 + SUITS.indexOf(t.slice(-1));
const cs = (t) => t.split(' ').filter(Boolean).map(c);
const { klondike: K, freecell: F, sudoku: S, mines: M, merge: G, dominocell: D, dungeon: H, pairs: P } = SOLO;
const mv = (from, to, n = 1) => ({ kind: 'move', from, to, n });

test('SO1: Klondike chia 1 tới 7 lá, chỉ lá cuối ngửa, còn 24 lá', () => {
  const s = K.create('1', seeded());
  assert.deepEqual(s.tabs.map((t) => t.length), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(s.down, [0, 1, 2, 3, 4, 5, 6]);
  assert.equal(new Set([...s.stock, ...s.tabs.flat()]).size, 52);
  assert.equal(s.stock.length, 24);
});
test('SO2: Klondike xen màu giảm dần, cột trống chỉ nhận K, lật lá úp', () => {
  let s = { step: 1, stock: [], waste: cs('Q♥'), found: [0, 0, 0, 0], tabs: [cs('5♦ K♠'), cs('8♠ 7♦'), cs('8♣'), [], cs('K♥'), cs('A♠'), cs('2♠')], down: [1, 0, 0, 0, 0, 0, 0] };
  assert.throws(() => K.act(s, mv('w', 't3')), /Không chuyển/);
  assert.ok(!K.can(s, 'w', 't4'), 'Q đỏ không lên K đỏ');
  s = K.act(s, mv('w', 't0'));
  assert.ok(K.can(s, 't1', 't2'));
  s = K.act(s, mv('t0', 't3', 2));
  assert.deepEqual([s.tabs[3], s.tabs[0], s.down[0]], [cs('K♠ Q♥'), cs('5♦'), 0], 'chuyển cả nhóm và lật lá dưới');
  assert.ok(!K.can(s, 't6', 'f'), 'chưa có A thì chưa để 2');
  s = K.act(K.act(s, mv('t5', 'f')), mv('t6', 'f'));
  assert.equal(s.found[suit(c('2♠'))], 2);
  s = K.act({ ...s, tabs: s.tabs.map((t, i) => (i === 0 ? cs('3♦') : t)) }, mv('f0', 't0'));
  assert.deepEqual(s.tabs[0], cs('3♦ 2♠'), 'lấy lá từ đích xuống được');
});
test('SO3: Klondike lật 1 hoặc 3 lá, hết thì úp lại đúng thứ tự', () => {
  for (const mode of ['1', '3']) {
    let s = K.create(mode, seeded()); const first = [...s.stock];
    s = K.act(s, { kind: 'draw' });
    assert.equal(s.waste.length, Number(mode));
    while (s.stock.length) s = K.act(s, { kind: 'draw' });
    s = K.act(s, { kind: 'draw' });
    assert.deepEqual(s.stock, first);
  }
});
test('SO4-SO6: FreeCell chia hết 52 lá ngửa, bốn ô tạm, số lá chuyển theo chỗ trống', () => {
  assert.deepEqual(F.create('', seeded()).tabs.map((t) => t.length), [7, 7, 7, 7, 6, 6, 6, 6]);
  const s = { cells: cs('K♠ K♣ K♥').concat(null), found: [0, 0, 0, 0], tabs: [cs('9♠ 8♥ 7♠'), cs('10♦'), cs('4♠'), cs('4♣'), cs('6♠'), cs('6♣'), cs('9♣'), cs('A♥')] };
  assert.ok(!F.can(s, 't0', 't1', 3), 'một ô tạm trống chỉ chuyển được 2 lá');
  assert.ok(F.can({ ...s, cells: [null, null, null, null] }, 't0', 't1', 3));
  assert.ok(F.can({ ...s, tabs: s.tabs.with(7, []) }, 't0', 't1', 3), 'cột trống nhân đôi');
  assert.ok(!F.can({ ...s, tabs: s.tabs.with(7, []) }, 't0', 't7', 3), 'cột trống đang nhận thì không được tính');
  const t = F.act(F.act(s, mv('t2', 'c3')), mv('t7', 'f'));
  assert.deepEqual([t.cells[3], t.found[suit(c('A♥'))]], [c('4♠'), 1]);
  assert.throws(() => F.act(t, mv('t3', 'c3')));
  const stuck = { cells: cs('K♠ K♣ K♥ K♦'), found: [0, 0, 0, 0], tabs: ['2♠', '2♣', '2♦', '2♥', '4♠', '4♣', '6♠', '6♣'].map(cs) };
  assert.equal(F.status(stuck), 'lost');
});
test('Bài không mất lá sau hàng trăm nước ngẫu nhiên', () => {
  const spots = ['w', 'f', ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => ['t' + i, 'c' + i, 'f' + i])];
  for (const V of [K, F]) {
    const rng = seeded(11); let done = 0;
    for (let deal = 0; deal < 40; deal++) { // random play gets stuck soon, so many deals
      let s = V.create('1', rng);
      for (let k = 0; k < 1500 && !V.status(s); k++) {
        const a = rng() < 0.1 ? { kind: 'draw' } : mv(spots[Math.floor(rng() * spots.length)], spots[Math.floor(rng() * spots.length)], 1 + Math.floor(rng() * 3));
        try { s = V.act(s, a); done++; } catch { /* illegal */ }
      }
      const home = s.found.reduce((a, b) => a + b, 0), out = [...(s.stock ?? []), ...(s.waste ?? []), ...(s.cells ?? []).filter((x) => x != null), ...s.tabs.flat()];
      assert.equal(new Set(out).size, out.length);
      assert.equal(out.length + home, 52);
      assert.ok(out.every((x) => val(x) > s.found[suit(x)]));
    }
    assert.ok(done > 150, `${V.id}: chỉ đi được ${done} nước`);
  }
});
test('SO7-SO9: Domino FreeCell chia 0-3-3-3-4-4-4, xếp theo số dưới, về nhà theo thứ tự', () => {
  const s = D.create('', seeded());
  assert.deepEqual(s.tabs.map((t) => t.length), [0, 3, 3, 3, 4, 4, 4]);
  assert.equal(new Set(s.tabs.flat().map(String)).size, 21);
  assert.ok(solvable(s));
  const t = { home: [0, 0, 0, 0, 0, 0, 0], moves: 0, tabs: [[], [[3, 3]], [[4, 2]], [[6, 4], [5, 3], [2, 2]], [[4, 1]], [[1, 1]], []] };
  assert.ok(D.can(t, 't2', 't1'), 'ví dụ trong bài: 4-2 dưới 3-3');
  assert.ok(!D.can(t, 't1', 't2'));
  assert.ok(D.can(t, 't3', 't0', 3), 'cả nhóm giảm dần vào cột trống');
  assert.ok(!D.can(t, 't2', 'f'));
  const u = D.act(D.act(t, mv('t4', 'f')), mv('t2', 'f'));
  assert.equal(u.home[4], 2);
  assert.equal(D.status({ ...t, home: [0, 1, 2, 3, 4, 5, 6] }), 'won');
});
test('SO10-SO12: Sudoku có đúng một đáp án, đúng số cho sẵn', () => {
  for (const [mode, n] of [['easy', 40], ['medium', 32], ['hard', 30]]) for (const seed of [3, 4, 5]) {
    const s = S.create(mode, seeded(seed)), given = s.given.filter(Boolean).length;
    assert.equal(solutions(s.given), 1);
    assert.ok(mode === 'hard' ? given <= n && given >= 24 : given === n, `${mode} ${given}`);
  }
  let s = S.create('easy', seeded()); const i = s.given.indexOf(0), g = s.given.findIndex(Boolean);
  assert.throws(() => S.act(s, { kind: 'set', i: g, v: 1 }), /cho sẵn/);
  s = S.act(s, { kind: 'note', i, v: 4 });
  assert.equal(s.notes[i], 1 << 4);
  const bad = [1, 2, 3, 4, 5, 6, 7, 8, 9].find((v) => clash({ cells: s.cells.with(i, v) }, i));
  assert.ok(clash(S.act(s, { kind: 'set', i, v: bad }), i));
  while (!S.status(s)) s = S.act(s, { kind: 'hint' });
  assert.deepEqual(s.cells, s.full);
});
test('SO13-SO15: Dò mìn, lần đầu luôn an toàn, đủ mìn, mở lan và mở nhanh', () => {
  for (const [mode, n] of [['easy', 10], ['medium', 28], ['hard', 48]]) for (let seed = 1; seed <= 30; seed++) {
    const rng = seeded(seed), a = M.create(mode), i = Math.floor(rng() * a.open.length), s = M.act(a, { kind: 'open', i }, rng);
    assert.equal(s.mines.filter(Boolean).length, n);
    assert.equal(count(s, i), 0);
    assert.ok(near(s, i).every((j) => s.open[j]) && s.hit == null);
  }
  let s = { w: 3, h: 1, n: 1, mines: [true, false, false], open: [false, false, false], flag: [false, false, false], hit: null };
  s = M.act(s, { kind: 'open', i: 1 });
  assert.throws(() => M.act(s, { kind: 'open', i: 1 }), /đủ cờ/);
  s = M.act(s, { kind: 'flag', i: 0 });
  assert.throws(() => M.act(s, { kind: 'open', i: 0 }), /cắm cờ/);
  assert.equal(M.status(M.act(s, { kind: 'open', i: 1 })), 'won');
  assert.equal(M.status(M.act(M.act(s, { kind: 'flag', i: 0 }), { kind: 'open', i: 0 })), 'lost');
});
test('SO16-SO17: 2048 mỗi ô chỉ ghép một lần, không trượt được thì không ra số mới', () => {
  const base = { n: 4, points: 0, last: null, cells: [2, 2, 2, 2, 4, 4, 8, 0, 0, 0, 0, 0, 0, 0, 0, 0] };
  const s = G.act(base, { dir: 'left' }, () => 0.999);
  assert.deepEqual(s.cells.slice(0, 8), [4, 4, 0, 0, 8, 8, 0, 0]);
  assert.equal(G.score(s), 16);
  assert.deepEqual(G.act(base, { dir: 'right' }, () => 0).cells.slice(4, 8), [0, 0, 8, 8].with(0, 0));
  assert.throws(() => G.act({ ...base, cells: [2, 4, 0, 0, ...Array(12).fill(0)] }, { dir: 'left' }, () => 0), /không trượt/);
  assert.equal(G.status({ ...base, cells: [2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2] }), 'over');
});
test('SO18-SO20: Hầm ngục 44 lá, làm 3 lá thì sang phòng, không chạy hai lần liền', () => {
  let s = H.create('', seeded());
  assert.equal(s.deck.length + s.room.length, 44);
  const four = [...s.room];
  s = H.act(s, { kind: 'run' });
  assert.deepEqual([...s.deck.slice(0, 4)].sort(), four.sort());
  assert.ok(!canRun(s));
  s = { ...s, room: cs('2♦ 3♦ 4♦ 5♦') };
  for (let i = 0; i < 3; i++) s = H.act(s, { kind: 'take', i: 0 });
  assert.equal(s.room.length, 4);
  assert.equal(s.room[0], c('5♦'), 'lá thứ tư ở lại');
  assert.ok(canRun(s));
});
test('SO21-SO22: vũ khí chỉ đánh con nhỏ hơn con vừa hạ, một bình mỗi phòng', () => {
  let s = { hp: 20, deck: cs('2♣ 3♣ 4♣ 5♣'), room: cs('5♦ Q♠ 6♣ Q♣'), done: 0, ran: false, drank: false, weapon: null, slain: [], bonus: 0 };
  assert.throws(() => H.act(s, { kind: 'take', i: 1, armed: true }));
  s = H.act(H.act(s, { kind: 'take', i: 0 }), { kind: 'take', i: 0, armed: true });
  assert.equal(s.hp, 13, 'Q 12 trừ vũ khí 5 còn mất 7');
  assert.ok(!canArm(s, c('Q♣')) && canArm(s, c('6♣')), 'bằng nhau thì không được');
  let t = { ...s, hp: 10, room: cs('3♥ 9♥ 2♥ 2♦'), done: 0 };
  t = H.act(t, { kind: 'take', i: 0 });
  t = H.act(t, { kind: 'take', i: 0 });
  assert.equal(t.hp, 13, 'bình thứ hai vô ích');
  assert.equal(H.act({ ...s, hp: 18, room: cs('9♥') }, { kind: 'take', i: 0 }).hp, 20);
});
test('SO23: điểm Hầm ngục khi thắng và khi thua', () => {
  const base = { deck: [], done: 0, ran: false, drank: false, weapon: null, slain: [], bonus: 0 };
  let s = H.act({ ...base, hp: 20, room: cs('10♥') }, { kind: 'take', i: 0 });
  assert.deepEqual([H.status(s), H.score(s)], ['won', 30]);
  s = H.act({ ...base, hp: 5, room: cs('5♠'), deck: cs('5♣ 9♣ K♠ 4♥') }, { kind: 'take', i: 0 });
  assert.deepEqual([H.status(s), H.score(s)], ['lost', -27], 'ví dụ trong luật: 0 - 5 - 9 - 13');
  for (let seed = 1; seed < 40; seed++) { // always ends
    const rng = seeded(seed); let g = H.create('', rng), k = 0;
    while (!H.status(g) && k++ < 200) { const i = Math.floor(rng() * g.room.length); g = H.act(g, { kind: 'take', i, armed: H.typeOf(g.room[i]) === 'monster' && canArm(g, g.room[i]) }); }
    assert.ok(H.status(g));
  }
});
test('SO24-SO27: Ghép cặp xúc xắc', () => {
  const rng = seeded();
  let s = { ...P.create('', rng), dice: [1, 2, 3, 4, 6] };
  s = P.act(s, { pairs: [[0, 4], [2, 3]] }, rng); // the article's example
  assert.deepEqual([s.marks[7], s.dropped], [2, { 2: 1 }]);
  s = { ...s, dropped: { 2: 1, 4: 1, 6: 1 }, dice: [1, 1, 2, 3, 5] };
  assert.deepEqual([0, 1, 2, 3, 4].map((i) => mayDrop(s, i)), [false, false, true, false, false]);
  const free = P.act({ ...s, dice: [1, 1, 3, 3, 5] }, { pairs: [[0, 1], [2, 3]] }, rng);
  assert.deepEqual(free.dropped, { 2: 1, 4: 1, 6: 1 }, 'viên tự do không ghi');
  assert.equal(P.status(P.act({ ...s, dropped: { 2: 7 }, dice: [2, 1, 1, 1, 1] }, { pairs: [[1, 2], [3, 4]] }, rng)), 'over');
  assert.deepEqual([0, 1, 4, 5, 6, 10, 13].map((n) => line(12, n)), [0, -200, -200, 0, 100, 500, 500]);
  assert.equal(line(7, 8), 90);
});
