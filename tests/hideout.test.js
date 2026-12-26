// Trận giấu quân, tests written from docs/board-rules.md (GQ1-GQ9).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as hd from '../js/games/board/hideout.js';
import { createGame, submit, privateFor, publicFor } from '../js/games/board/engine.js';
import { think } from '../js/games/board/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const FULL = { F: 1, B: 6, S: 1, 2: 8, 3: 5, 4: 4, 5: 4, 6: 4, 7: 3, 8: 2, 9: 1, T: 1 }, QUICK = { F: 1, B: 1, S: 1, 2: 2, 3: 2, 6: 1, 9: 1, T: 1 };
const count = (g, s) => g.cells.reduce((o, c) => (c && c.s === s ? { ...o, [c.p]: (o[c.p] ?? 0) + 1 } : o), {});
const at = (x, y) => y * 10 + x;
// A battle in progress: { 'x,y': 'T' } upper case is Đỏ, a trailing ' is Xanh.
const P = (men, extra = {}) => { const g = { ...hd.create({}, seeded(1)), phase: 'play', turn: 0, ...extra }; g.cells = Array(100).fill(null); for (const [k, v] of Object.entries({ '0,9': 'F', '9,0': "F'", '9,1': "4'", '1,9': '4', ...men })) { const [x, y] = k.split(',').map(Number); g.cells[at(x, y)] = { s: v.endsWith("'") ? 1 : 0, p: v[0] }; } return g; };
const go = (g, a, b, s = 0) => hd.apply(g, s, `${a}-${b}`);

test('GQ1-GQ2 Đủ quân, đúng vùng, mọi cách xếp sẵn đều đủ quân', () => {
  for (const [mode, set, n, zone] of [['full', FULL, 10, 4], ['quick', QUICK, 8, 2]]) for (const how of [null, 'attack', 'defend', 'random']) for (const s of [0, 1]) for (let k = 0; k < 6; k++) {
    const rng = seeded(k + 3); let g = hd.create({ mode }, rng); if (how) g = hd.apply(g, s, how, rng).g;
    assert.deepEqual(count(g, s), set, `${mode} ${how}`);
    g.cells.forEach((c, i) => { if (c) assert.ok(c.s === 0 ? Math.floor(i / n) >= n - zone : Math.floor(i / n) < zone); });
  }
});
test('GQ2 Đổi chỗ hai quân của mình khi xếp, xong cả hai bên thì Đỏ đi trước', () => {
  let g = hd.create({}, seeded(2)); const a = g.cells[at(0, 9)].p, b = g.cells[at(5, 6)].p;
  const r = go(g, at(0, 9), at(5, 6)); g = r.g; assert.equal(g.cells[at(5, 6)].p, a); assert.equal(g.cells[at(0, 9)].p, b);
  assert.throws(() => go(g, at(0, 9), at(0, 0))); assert.throws(() => go(g, at(0, 9), at(0, 5)));
  g = hd.apply(g, 0, 'ready').g; assert.deepEqual(hd.toMove(g), [1]); g = hd.apply(g, 1, 'ready').g; assert.deepEqual(hd.toMove(g), [0]);
});
test('GQ3 Đi một ô ngang dọc, không vào hồ. Bom và Cờ đứng yên. Trinh sát đi xa, đánh luôn được', () => {
  const to = (g, i) => hd.moves(g, 0).filter((m) => m.from === i).map((m) => m.to).sort((a, b) => a - b);
  assert.deepEqual(to(P({ '1,5': '7' }), at(1, 5)), [at(1, 4), at(0, 5), at(1, 6)], 'ô 2,5 là hồ');
  assert.equal(to(P({ '5,7': 'B' }), at(5, 7)).length, 0); assert.equal(to(P({}), at(0, 9)).length, 0);
  assert.deepEqual(to(P({ '0,5': '2', '0,2': "5'" }), at(0, 5)), [at(0, 2), at(0, 3), at(0, 4), at(1, 5), at(0, 6), at(0, 7), at(0, 8)]);
});
test('GQ4 So cấp: lớn ăn nhỏ, bằng nhau cùng mất, thắng thì vào ô đó', () => {
  const duel = (a, d) => { const g = P({ '4,5': a, '4,4': `${d}'` }), n = go(g, at(4, 5), at(4, 4)).g; return [n.cells[at(4, 5)], n.cells[at(4, 4)]?.s ?? null]; };
  assert.deepEqual(duel('8', '5'), [null, 0]); assert.deepEqual(duel('5', '8'), [null, 1]); assert.deepEqual(duel('6', '6'), [null, null]);
  assert.deepEqual(duel('T', '9'), [null, 0]); assert.deepEqual(duel('9', 'T'), [null, 1]);
});
test('GQ5 Bom, Công binh, Gián điệp', () => {
  const duel = (a, d) => go(P({ '4,5': a, '4,4': `${d}'` }), at(4, 5), at(4, 4)).g.cells[at(4, 4)]?.s ?? null;
  assert.equal(duel('T', 'B'), 1, 'bom còn nguyên'); assert.equal(duel('3', 'B'), 0); assert.equal(duel('S', 'T'), 0); assert.equal(duel('T', 'S'), 0, 'bị đánh thì Gián điệp thua');
  assert.equal(duel('S', '2'), 1); assert.equal(duel('S', 'S'), null); assert.equal(duel('S', 'B'), 1);
});
test('GQ6 Cướp cờ thì thắng, hết quân đi được thì thua', () => {
  const g = P({ '8,0': '2' }); assert.deepEqual(hd.end(go(g, at(8, 0), at(9, 0)).g), { winner: 0, reason: 'flag' });
  const last = P({ '9,2': '8' }); assert.deepEqual(hd.end(go(last, at(9, 2), at(9, 1)).g), { winner: 0, reason: 'nomoves' });
});
test('GQ7 Đánh xong thì lộ mặt cho đối thủ. Bật ô tick thì úp lại sau nước kế', () => {
  for (const cover of [false, true]) {
    let g = go(P({ '4,5': '8', '4,4': "5'" }, { cover }), at(4, 5), at(4, 4)).g;
    assert.equal(hd.view(g, 1).cells[at(4, 4)].t, '8'); g = go(g, at(9, 1), at(8, 1), 1).g;
    assert.equal(!!hd.view(g, 1).cells[at(4, 4)].hid, cover);
  }
});
test('Không lộ quân úp cho đối thủ và người xem, kể cả trong dòng diễn biến lúc xếp', () => {
  let s = createGame({ seats: ['a', 'b'], kind: 'hideout', opts: {}, rng: seeded(5) });
  const seen = (b) => b.cells.filter((c) => c && c.t !== '?').map((c) => c.s);
  assert.ok(seen(privateFor(s, 'a').board).every((x) => x === 0)); assert.equal(seen(publicFor(s).board).length, 0);
  assert.ok(privateFor(s, 'a').moves.length < 10, 'không gửi mọi cách đổi chỗ');
  s = submit(s, 'a', { kind: 'move', key: `${at(0, 9)}-${at(5, 6)}` }); assert.doesNotMatch(publicFor(s).lines.at(-1).text, /[a-j]\d/);
  assert.doesNotMatch(JSON.stringify(publicFor(s).board), /"p":/);
});
test('GQ8 Không đi qua lại hai ô quá 3 lượt liền. GQ9 100 lượt mỗi bên không đánh nhau thì hòa', () => {
  let g = P({ '5,6': '7' }); const back = [[at(5, 6), at(5, 5)], [at(5, 5), at(5, 6)], [at(5, 6), at(5, 5)]], foe = [[at(9, 1), at(8, 1)], [at(8, 1), at(7, 1)], [at(7, 1), at(6, 1)]];
  back.forEach((m, k) => { g = go(g, ...m).g; g = go(g, ...foe[k], 1).g; });
  assert.ok(!hd.moves(g, 0).some((m) => m.key === `${at(5, 5)}-${at(5, 6)}`)); assert.ok(hd.moves(g, 0).some((m) => m.key === `${at(5, 5)}-${at(4, 5)}`));
  assert.deepEqual(hd.end({ ...P({}), quiet: 200 }), { winner: null, reason: 'nofight' });
});
test('Bot không đọc quân úp: đổi quân úp của đối thủ thì bot vẫn đi y như cũ', () => {
  for (let k = 0; k < 8; k++) {
    let s = createGame({ seats: ['a', 'b'], kind: 'hideout', opts: {}, rng: seeded(k) }); s = submit(submit(s, 'a', { kind: 'move', key: 'ready' }), 'b', { kind: 'move', key: 'ready' });
    const twin = structuredClone(s), foe = twin.g.cells.flatMap((c, i) => (c?.s === 1 ? [i] : [])), men = foe.map((i) => twin.g.cells[i]).reverse(); foe.forEach((i, n) => { twin.g.cells[i] = men[n]; });
    for (const level of ['easy', 'medium', 'hard']) assert.deepEqual(think(s, 0, level, seeded(9)), think(twin, 0, level, seeded(9)));
  }
});
test('Bot đấu bot: ván nào cũng kết thúc, và không phải ván nào cũng hòa', () => {
  let won = 0, n = 0;
  for (const mode of ['full', 'quick']) for (let k = 0; k < 6; k++) for (const level of ['easy', 'medium', 'hard']) {
    const rng = seeded(k * 17 + level.length); let s = createGame({ seats: ['a', 'b'], kind: 'hideout', opts: { mode, rules: { cover: k % 2 === 1 } }, rng }), i = 0;
    for (; i < 4000 && s.phase === 'play'; i++) { const side = hd.toMove(s.g)[0]; s = submit(s, s.seats[side], think(s, side, level, rng), 0, rng); }
    assert.equal(s.phase, 'over', `${mode} ${level}`); n++; if (s.result.winner) won++;
  }
  console.log(`# ${won}/${n} ván có người thắng`); assert.ok(won > n / 2);
});
