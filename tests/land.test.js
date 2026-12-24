// Ghép đất, GD1-GD8 (docs/fun-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/games/fun/land.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const start = (seats = ['a', 'b'], opts = {}, seed = 4) => createGame({ kind: 'land', seats, opts, rng: seeded(seed) });
const seg = (t, k, n = 0) => L.TILES[t].segs.flatMap((s, i) => (s.t === k ? [i] : []))[n];
// a game with a chosen table: next tile, people out, whose turn
const table = (cells, tile, x = {}) => { const s = start(['a', 'b'], x.opts); Object.assign(s.g, { cells, tile, men: x.men ?? [], phase: 'tile', deck: x.deck ?? [0, 0, 0] }); return s; };
const put = (s, x, y, r, man) => { const u = s.g.seats[s.g.turn]; s = submit(s, u, { kind: 'tile', x, y, r }); return s.phase === 'play' && s.g.phase === 'man' ? submit(s, u, { kind: 'man', s: man ?? null }) : s; };

test('GD1: 60 ô, ván nhanh 36 ô; mọi điểm cạnh của mỗi ô thuộc đúng một phần', () => {
  assert.equal(start().g.deck.length + 2, 60); assert.equal(start(['a', 'b'], { mode: 'short' }).g.deck.length + 2, 36);
  for (const [t, { segs, edge }] of L.TILES.entries()) {
    assert.deepEqual(segs.flatMap((s) => s.p).sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], `ô ${t}`);
    assert.equal(edge.length, 4);
    for (const s of segs) assert.ok(s.at.every((v) => v >= 8 && v <= 92), `ô ${t} ${s.at}`);
  }
  const fields = (t) => L.TILES[t].segs.filter((s) => s.t === 'field').map((s) => s.p);
  assert.deepEqual(fields(0), [[0, 8, 9, 10, 11], [2, 3, 4, 5, 6]], 'đường thẳng chia đồng làm hai');
  assert.equal(fields(2).length, 3); assert.equal(fields(3).length, 4); assert.equal(fields(5).length, 1, 'đường cụt không chia đồng');
  assert.equal(fields(19).length, 2); assert.equal(fields(20).length, 0);
});

test('GD2: chỉ đặt cạnh ô đã có và mọi cạnh phải khớp; ô không đặt được thì bỏ ra', () => {
  const m = L.mapOf([[0, 0, 7, 0]]); // town north, road east-west, field south
  assert.ok(L.legal(m, 1, 0, 0, 1)); assert.ok(!L.legal(m, 1, 0, 0, 0)); assert.ok(L.legal(m, 0, -1, 6, 2)); assert.ok(!L.legal(m, 0, -1, 6, 0));
  assert.ok(!L.legal(m, 0, 0, 0, 0)); assert.ok(!L.legal(m, 5, 5, 4, 0)); assert.ok(!L.legal(m, 1, 1, 4, 0), 'chéo góc không tính là cạnh');
  let s = table([[0, 0, 4, 0]], 4, { deck: [4, 20] }); // a full-town tile fits nowhere among fields
  s = put(s, 1, 0, 0);
  assert.equal(s.g.tossed, 1); assert.equal(s.g.tile, 4);
  assert.throws(() => submit(s, s.g.seats[s.g.turn], { kind: 'tile', x: 0.5, y: 0, r: 0 })); assert.throws(() => submit(s, 'a', { kind: 'tile', x: 2, y: 0, r: 0 }));
});

test('GD3, GD4: xong đường và thành thì có điểm ngay, người về tay; phần đã có người thì không đặt thêm', () => {
  let s = table([[0, 0, 6, 0]], 6); // two caps facing each other close a town
  s = put(s, 0, -1, 2, seg(6, 'town'));
  assert.equal(s.g.by.a.town, 4); assert.equal(L.free(s.g, 'a'), 6); assert.match(s.lines.at(-1).text, /xong thành 2 ô, \{a\} được 4 điểm/);
  let r = table([[0, 0, 5, 1]], 0); // a road ending at a shrine, heading west
  r = put(r, -1, 0, 1, seg(0, 'road'));
  assert.equal(L.free(r.g, 'a'), 5); r.g.tile = 0;
  r = submit(r, 'b', { kind: 'tile', x: -2, y: 0, r: 1 });
  assert.equal(r.g.seats[r.g.turn], 'a', 'đường đã có người của a nên b không có gì để đặt, tự qua lượt');
  assert.equal(L.free(r.g, 'b'), 6); r.g.tile = 5;
  r = put(r, -3, 0, 3);
  assert.equal(r.g.by.a.road, 4); assert.equal(L.free(r.g, 'a'), 6);
});

test('GD4: miếu đủ 8 ô xung quanh được 9 điểm', () => {
  const ring = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1]].map(([x, y]) => [x, y, 4, 0]);
  let s = table([[0, 0, 4, 0], ...ring], 4, { men: [['b', 0, 0, seg(4, 'shrine')]] });
  s = put(s, 1, 1, 0);
  assert.equal(s.g.by.b.shrine, 9); assert.equal(s.g.men.length, 0);
});

test('GD5: bằng số người thì cùng được đủ điểm, nhiều hơn thì được một mình', () => {
  const cells = [[0, 0, 6, 1], [2, 0, 6, 3]]; // caps facing a gap; a through-town joins them
  const men = [['a', 0, 0, 0], ['b', 2, 0, 0]];
  let s = put(table(cells, 16, { men }), 1, 0, 0); assert.deepEqual([s.g.by.a.town, s.g.by.b.town], [6, 6]);
  s = put(table(cells, 16, { men: [...men, ['b', 2, 0, 0]] }), 1, 0, 0); assert.deepEqual([s.g.by.a.town, s.g.by.b.town], [0, 6]);
});

test('GD6: hết ô thì phần dở tính 1 điểm mỗi ô, miếu tính số ô quanh nó', () => {
  let s = table([[0, 0, 14, 0], [0, 1, 4, 0]], 4, { deck: [], men: [['a', 0, 0, 0], ['b', 0, 1, seg(4, 'shrine')]] });
  s = put(s, 0, 2, 0);
  assert.equal(s.phase, 'over'); assert.equal(s.g.by.a.town, 1); assert.equal(s.g.by.b.shrine, 3); assert.deepEqual(s.result.winners, ['b']);
});

test('GD7: nông dân chỉ khi bật, ở lại tới hết, 3 điểm mỗi thành khép kín giáp đồng', () => {
  const cells = [[0, 0, 6, 0], [0, -1, 6, 2]]; // one closed town between two fields
  const off = L.choices(L.mapOf(cells), [], 0, 0, false), on = L.choices(L.mapOf(cells), [], 0, 0, true);
  assert.ok(!off.includes(seg(6, 'field')) && on.includes(seg(6, 'field')));
  let s = table(cells, 4, { opts: { rules: { farm: true } }, deck: [], men: [['a', 0, 0, seg(6, 'field')]] });
  s = put(s, 0, 1, 0);
  assert.equal(s.g.by.a.field, 3);
  let z = table([[0, 0, 6, 0]], 4, { opts: { rules: { farm: true } }, deck: [], men: [['a', 0, 0, seg(6, 'field')]] });
  assert.equal(put(z, 0, 1, 0).g.by.a.field, 0, 'thành chưa khép không tính');
});

test('GD8: hết giờ thì máy đặt giúp và ván vẫn chạy tới hết; chồng ô không lộ', () => {
  let s = start(['a', 'b', 'c'], { mode: 'short' }); let k = 0;
  assert.ok(!('deck' in publicFor(s).view)); assert.deepEqual(privateFor(s, 'a').view, {});
  while (s.phase === 'play' && k++ < 100) s = timeout(s);
  assert.equal(s.phase, 'over'); assert.equal(s.g.cells.length + s.g.tossed, 36);
});

test('Bot: ván nào cũng xong, luật luôn giữ, bot khó hơn bot dễ', () => {
  let hard = 0, easy = 0;
  for (let k = 1; k <= 6; k++) {
    const rng = seeded(k * 31); let s = start(['bot_1', 'bot_2'], { rules: { farm: k % 2 === 0 } }, k), n = 0;
    while (s.phase === 'play' && n++ < 300) { const u = publicFor(s).waiting[0]; s = submit(s, u, think('land', {}, publicFor(s), u, u === 'bot_1' ? 'hard' : 'easy', rng), rng); for (const p of s.g.seats) assert.ok(L.free(s.g, p) >= 0); }
    assert.equal(s.phase, 'over');
    const m = L.mapOf(s.g.cells); assert.equal(m.size, s.g.cells.length);
    for (const c of s.g.cells.slice(1)) { m.delete(`${c[0]},${c[1]}`); assert.ok(L.legal(m, ...c)); m.set(`${c[0]},${c[1]}`, c); }
    hard += publicFor(s).view.scores.bot_1; easy += publicFor(s).view.scores.bot_2;
  }
  assert.ok(hard > easy * 1.3, `${hard} ${easy}`);
});
