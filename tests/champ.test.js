import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { pack } from '../js/games/fun/relay.js';
import { TITLES, NAME } from '../js/games/fun/champ.js';

const seeded = (n) => () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; };
const mk = (n, opts = {}, seed = 5) => createGame({ seats: Array.from({ length: n }, (_, i) => `p${i}`), kind: 'champ', opts, rng: seeded(seed) });
const ink = (k) => pack([{ c: 0, w: 1, pts: [[k, k], [k + 50, 500]] }]);
const put = (s, u, name = `của ${u}`, k = 10) => submit(s, u, { kind: 'put', n: s.g.n, ink: ink(k), name }, seeded(7));
const vote = (s, u, to) => submit(s, u, { kind: 'vote', n: s.g.n, to }, seeded(7));
const all = (s) => s.seats.reduce((t, u, i) => put(t, u, `${u} bước ${s.g.step}`, 10 + i), s);
const voteAll = (s, to) => publicFor(s).waiting.reduce((t, u) => vote(t, u, to), s);

test('NV2-NV3: mỗi người một danh hiệu riêng, rồi vẽ đối thủ cho nhân vật của người khác mà không biết danh hiệu', () => {
  for (const n of [3, 6, 10]) {
    let s = mk(n); const mine = s.seats.map((u) => privateFor(s, u).view.title); assert.equal(new Set(mine).size, n); assert.ok(mine.every((t) => TITLES.includes(t)));
    assert.ok(!mine.some((t) => JSON.stringify(publicFor(s)).includes(t)));
    s = all(s); assert.equal(s.g.step, 1); const seen = s.seats.map((u) => { const v = privateFor(s, u).view; assert.deepEqual(Object.keys(v), ['see']); assert.notEqual(v.see.name, `${u} bước 0`); return v.see.name; }); assert.equal(new Set(seen).size, n);
  }
});

test('NV4: hai người đang đấu không được bầu, chưa bầu xong thì chưa lộ ai vẽ', () => {
  let s = all(all(mk(5))); const { a, b } = s.g.bout, v = publicFor(s).view;
  assert.equal(s.g.phase, 'vote'); assert.deepEqual([v.bout.a.u, v.bout.b.u], [undefined, undefined]); assert.equal(v.voters.length, 3); assert.throws(() => vote(s, a.u, 'a'), /không được bầu/); assert.throws(() => vote(s, b.u, 'a'));
  assert.equal(v.bout.title, s.g.task[a.u]); assert.equal(s.g.made[1][b.u].name, b.name); assert.throws(() => vote(s, v.voters[0], 'c'));
  const n = s.g.n; s = voteAll(s, 'b'); assert.equal(publicFor(s).view.bout.b.u, b.u); assert.throws(() => submit(s, v.voters[0], { kind: 'vote', n, to: 'a' }), /đã qua/);
});

test('NV5: mỗi phiếu 10, thắng thêm 20, hòa mỗi bên 10', () => {
  const s = all(all(mk(6))), { a, b } = s.g.bout, [w, x, y, z] = publicFor(s).view.voters, t = vote(vote(vote(s, w, 'a'), x, 'a'), y, 'b');
  const win = vote(t, z, 'a'); assert.deepEqual([win.g.scores[a.u], win.g.scores[b.u]], [50, 10]); const tie = vote(t, z, 'b'); assert.deepEqual([tie.g.scores[a.u], tie.g.scores[b.u]], [30, 30]); assert.equal(tie.g.verdict.win, null);
});

test('NV6-NV7: đấu loại, lẻ người thì có người vào thẳng, người thắng trận cuối vô địch', () => {
  for (const n of [3, 4, 5, 7, 10]) {
    let s = all(mk(n, { mode: 'cup' })), bouts = 0; const fought = {};
    while (s.phase === 'play') { if (s.g.phase === 'vote') { bouts++; for (const k of ['a', 'b']) fought[s.g.bout[k].u] = 1; s = voteAll(s, bouts % 2 ? 'a' : 'b'); } else s = timeout(s, seeded(3)); }
    assert.equal(bouts, n - 1); assert.equal(Object.keys(fought).length, n); const last = s.g.past.at(-1); assert.equal(last.left, 2); assert.deepEqual(s.result.winners, [last[last.win].u]); assert.equal(s.g.cups[last[last.win].u], 1);
  }
});

test('NV6: không ai được vào thẳng hai lần liền, hòa thì tung đồng xu', () => {
  let s = all(mk(5, { mode: 'cup' })); const bye = s.g.alive[4]; for (const _ of [1, 2]) s = timeout(voteAll(s, 'a')); assert.equal(s.g.bout.left, 3); assert.equal(s.g.bout.a.u, bye);
  const t = timeout(all(mk(4, { mode: 'cup' })), seeded(1)); assert.equal(t.g.verdict.coin, true); assert.ok(t.g.verdict.win); assert.deepEqual(t.g.verdict.pts, { a: 0, b: 0 });
});

test('NV8: hết giờ thì để trống và thua, cả hai trống thì không ai có điểm', () => {
  let s = mk(4); for (const u of s.seats.slice(0, 3)) s = put(s, u); s = timeout(s); assert.equal(s.g.step, 1); s = all(s);
  while (s.phase === 'play') { if (s.g.phase === 'show' && s.g.bout.a.u === 'p3') { assert.equal(s.g.verdict.win, 'b'); assert.deepEqual(s.g.verdict.pts, { a: 0, b: 20 }); } s = s.g.phase === 'vote' ? voteAll(s, 'a') : timeout(s); }
  for (const mode of ['duel', 'cup']) { let e = mk(3, { mode }), i = 0; while (e.phase === 'play' && i++ < 60) e = timeout(e, seeded(i)); assert.equal(e.phase, 'over'); }
});

test('NV9: hai vòng cộng điểm, danh hiệu không lặp, nộp lại được khi còn người chưa xong', () => {
  let s = mk(4, { rules: { two: true } }); s = put(put(s, 'p0', 'A'), 'p0', 'B'); assert.equal(s.g.made[0].p0.name, 'B');
  s = all(s); const used = []; while (s.phase === 'play') { if (s.g.phase === 'make') s = all(s); else if (s.g.phase === 'vote') { used.push(s.g.bout.title); s = voteAll(s, 'a'); } else s = timeout(s); }
  assert.equal(used.length, 8); assert.equal(new Set(used).size, 8); assert.equal(s.g.past.at(-1).round, 2);
});

test('NV10: danh hiệu riêng dùng trước, tên được cắt gọn, nét vẽ lạ bị từ chối', () => {
  let s = mk(3, { questions: ['Vua lớp 9A', '', 'Trùm bida', 'Vua lớp 9A'] }); const t = s.seats.map((u) => privateFor(s, u).view.title); assert.ok(t.includes('Vua lớp 9A') && t.includes('Trùm bida')); assert.equal(new Set(t).size, 3);
  s = put(s, 'p0', '  Tên   dài '.repeat(9)); assert.ok(s.g.made[0].p0.name.length <= NAME); assert.equal(put(s, 'p1', ' ').g.made[0].p1.name, 'Nhân vật không tên');
  for (const bad of ['', '<svg>', 'a'.repeat(6000), null]) assert.throws(() => submit(s, 'p1', { kind: 'put', n: s.g.n, ink: bad }));
  assert.equal(new Set(TITLES).size, TITLES.length); assert.ok(TITLES.length >= 20);
});
