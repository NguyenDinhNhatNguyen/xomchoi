// Chinh phạt bản đồ, CP1-CP12 (docs/fun-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/games/fun/conquest.js';
import { ISLES, REGIONS, SEA } from '../js/games/fun/conquest-map.js';
import { createGame, submit, timeout, publicFor, privateFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const at = (n) => REGIONS.findIndex((r) => r.name === n);
const dice = (...d) => { let i = 0; return () => (d[i++ % d.length] - 0.5) / 6; };
const fresh = (seats = ['a', 'b', 'c'], opts = {}) => createGame({ kind: 'conquest', seats, opts, rng: seeded(5) });
// All regions belong to b with 1 soldier, except those given: { name: [owner, n] }
const set = (o, g = {}, seats, opts) => { const s = fresh(seats, opts); s.g.own = REGIONS.map(() => 'b'); s.g.n = REGIONS.map(() => 1); for (const [k, [u, n]] of Object.entries(o)) { s.g.own[at(k)] = u; s.g.n[at(k)] = n; } Object.assign(s.g, { phase: 'attack', left: 0 }, g); return s; };
const count = { t: 'count', n: 30 }, idle = { a: count, b: count, c: count };

test('CP1: 30 vùng, 6 đảo, kề nhau hai chiều, đi được khắp bản đồ', () => {
  assert.equal(REGIONS.length, 30); assert.equal(ISLES.length, 6); assert.equal(new Set(REGIONS.map((r) => r.name)).size, 30);
  REGIONS.forEach((r, i) => { assert.ok(r.near.length >= 2, r.name); assert.equal(new Set(r.near).size, r.near.length); for (const j of r.near) assert.ok(REGIONS[j].near.includes(i) && (REGIONS[j].isle === r.isle || SEA.some((e) => e.includes(i) && e.includes(j)))); });
  assert.equal(C.reach({ own: REGIONS.map(() => 'a'), far: true }, 0).length, 29); for (const e of SEA) assert.ok(e.every((i) => i >= 0));
});

test('CP2: chia vùng đều, tổng quân đúng bảng, người sau hơn 1 quân', () => {
  for (let k = 2; k <= 6; k++) { const seats = [...'abcdef'].slice(0, k), v = publicFor(fresh(seats)).view, c = Object.values(v.count); assert.ok(Math.max(...c) - Math.min(...c) <= 1); seats.forEach((u, i) => assert.equal(v.troops[u], C.TROOPS[k] + i)); }
});

test('CP3: số quân nhận, thưởng đảo, đặt hết mới được đánh', () => {
  const own = REGIONS.map(() => 'b'); ISLES[5].list.forEach((r) => { own[r] = 'a'; }); assert.equal(C.income({ own }, 'a'), 5); assert.equal(C.income({ own: own.map((u, i) => (i < 11 ? 'a' : 'b')) }, 'a'), 3 + 3 + 4);
  let s = set({ 'Mũi Gió': ['a', 1] }, { phase: 'deploy', left: 3, goals: idle }); assert.throws(() => submit(s, 'a', { kind: 'attack', from: at('Mũi Gió'), to: at('Đồi Sương') })); assert.throws(() => submit(s, 'a', { kind: 'place', at: at('Đồi Sương'), n: 1 })); assert.throws(() => submit(s, 'a', { kind: 'place', at: at('Mũi Gió'), n: 4 })); assert.throws(() => submit(s, 'b', { kind: 'end' }));
  s = submit(s, 'a', { kind: 'place', at: at('Mũi Gió'), n: 2 }); assert.equal(s.g.phase, 'deploy'); s = submit(s, 'a', { kind: 'place', at: at('Mũi Gió'), n: 1 }); assert.equal(s.g.phase, 'attack'); assert.equal(s.g.n[at('Mũi Gió')], 4);
});

test('CP4, CP5: đánh vùng kề, so xúc xắc, bằng nhau thì bên đánh mất', () => {
  const from = at('Mũi Gió'), to = at('Đồi Sương'), s = set({ 'Mũi Gió': ['a', 5], 'Đồi Sương': ['b', 4] }, { goals: idle });
  assert.throws(() => submit(s, 'a', { kind: 'attack', from, to: at('Đỉnh Mây') })); assert.throws(() => submit(set({ 'Mũi Gió': ['a', 1] }, { goals: idle }), 'a', { kind: 'attack', from, to }));
  let r = submit(s, 'a', { kind: 'attack', from, to }, dice(6, 3, 1, 5, 3)); assert.deepEqual(r.g.dice, { a: [6, 3, 1], d: [5, 3], la: 1, ld: 1 }); assert.equal(r.g.n[from], 4); assert.equal(r.g.n[to], 3);
  r = submit(set({ 'Mũi Gió': ['a', 2], 'Đồi Sương': ['b', 4] }, { goals: idle }), 'a', { kind: 'attack', from, to }, dice(6, 2, 2)); assert.equal(r.g.dice.a.length, 1); assert.equal(r.g.dice.ld, 1); assert.equal(r.g.dice.la, 0);
  r = submit(s, 'a', { kind: 'attack', from, to, all: true }, dice(1, 1, 1, 6, 6)); assert.equal(r.g.n[from], 1); assert.equal(r.g.phase, 'attack');
});

test('CP6: chiếm vùng, đưa quân sang, loại người và lấy thẻ', () => {
  const from = at('Mũi Gió'), to = at('Đồi Sương'); let s = set({ 'Mũi Gió': ['a', 6], 'Đồi Sương': ['c', 1] }, { goals: idle, cards: { a: [0], b: [], c: [1, 2] } });
  s = submit(s, 'a', { kind: 'attack', from, to }, dice(6, 6, 6, 1)); assert.equal(s.g.own[to], 'a'); assert.deepEqual(s.g.march, { from, to, min: 3, max: 5 }); assert.deepEqual(s.g.cards.a, [0, 1, 2]); assert.match(s.lines.at(-1).text, /\{c\} bị loại/);
  assert.throws(() => submit(s, 'a', { kind: 'march', n: 6 })); assert.throws(() => submit(s, 'a', { kind: 'march', n: 2 })); assert.throws(() => submit(s, 'a', { kind: 'end' }));
  s = submit(s, 'a', { kind: 'march', n: 5 }); assert.equal(s.g.n[from], 1); assert.equal(s.g.n[to], 5); s = submit(s, 'a', { kind: 'end' }); assert.equal(s.g.cur, 'b'); s.g.phase = 'attack'; assert.equal(submit(s, 'b', { kind: 'end' }).g.cur, 'a', 'bỏ qua người bị loại');
});

test('CP7: dời quân một lần rồi hết lượt', () => {
  const o = { 'Mũi Gió': ['a', 5], 'Đồi Sương': ['a', 1], 'Vịnh Bạc': ['a', 1] }, act = { kind: 'move', from: at('Mũi Gió'), to: at('Vịnh Bạc'), n: 4 };
  assert.ok(!REGIONS[act.from].near.includes(act.to)); const s = submit(set(o, { goals: idle }), 'a', act); assert.equal(s.g.n[act.to], 5); assert.equal(s.g.cur, 'b');
  assert.throws(() => submit(set(o, { goals: idle }), 'a', { ...act, n: 5 })); assert.throws(() => submit(set(o, { goals: idle, far: false }), 'a', act)); assert.equal(submit(set(o, { goals: idle, far: false }), 'a', { ...act, to: at('Đồi Sương') }).g.n[at('Đồi Sương')], 5);
});

test('CP8: thẻ tiếp tế', () => {
  const get = (c) => C.bestSet(c)?.get ?? 0; assert.deepEqual([[0, 0, 0], [1, 1, 1], [2, 2, 2], [0, 1, 2], [0, 0, 1], [0, 0, 3], [0, 1, 3], [1, 3, 3]].map(get), [4, 6, 8, 10, 0, 4, 10, 10]); assert.deepEqual(C.bestSet([0, 1, 2, 3]).use, [0, 1, 2], 'giữ thẻ đa năng');
  for (const c of [[0, 0, 1, 1, 2], [3, 0, 0, 1, 1], [2, 2, 0, 0, 3]]) assert.ok(get(c), '5 thẻ luôn đổi được'); 
  let s = set({ 'Mũi Gió': ['a', 1] }, { phase: 'deploy', left: 3, goals: idle, cards: { a: [0, 0, 1, 1, 2], b: [], c: [] } }); assert.throws(() => submit(s, 'a', { kind: 'place', at: at('Mũi Gió'), n: 1 }), /đổi thẻ/); s = submit(s, 'a', { kind: 'trade' }); assert.equal(s.g.left, 13); assert.equal(s.g.cards.a.length, 2);
  s = set({ 'Mũi Gió': ['a', 6] }, { goals: idle }); s = submit(s, 'a', { kind: 'attack', from: at('Mũi Gió'), to: at('Đồi Sương') }, dice(6, 6, 6, 1)); s = submit(submit(s, 'a', { kind: 'march', n: 3 }), 'a', { kind: 'end' }); assert.equal(s.g.cards.a.length, 1);
  assert.equal(submit(set({ 'Mũi Gió': ['a', 6] }, { goals: idle }), 'a', { kind: 'end' }).g.cards.a.length, 0); assert.equal(submit(set({ 'Mũi Gió': ['a', 6] }, { goals: idle, took: true, cardsOn: false }), 'a', { kind: 'end' }).g.cards.a.length, 0);
});

test('CP9: nhiệm vụ bí mật: đủ loại, không ai phải tự loại mình, xong là thắng', () => {
  for (let k = 0; k < 40; k++) { const s = createGame({ kind: 'conquest', seats: ['a', 'b', 'c', 'd', 'e', 'f'], opts: {}, rng: seeded(k + 1) }); assert.equal(Object.keys(s.g.goals).length, 6); for (const [u, m] of Object.entries(s.g.goals)) assert.ok(m && m.u !== u); assert.equal(new Set(Object.values(s.g.goals).map((m) => JSON.stringify(m))).size, 6); }
  const hit = (goal, o, n = 6) => { let s = set({ 'Mũi Gió': ['a', n], ...o }, { goals: { ...idle, a: goal } }); s = submit(s, 'a', { kind: 'attack', from: at('Mũi Gió'), to: at('Đồi Sương') }, dice(6, 6, 6, 1)); return s.g.phase === 'march' ? submit(s, 'a', { kind: 'march', n: 3 }) : s; };
  const isle = (i) => Object.fromEntries(ISLES[i].list.filter((r) => !['Mũi Gió', 'Đồi Sương'].includes(REGIONS[r].name)).map((r) => [REGIONS[r].name, ['a', 1]]));
  assert.deepEqual(hit({ t: 'isles', a: 0, b: 4 }, { ...isle(0), ...isle(4) }).result?.winners, ['a']); assert.equal(hit({ t: 'isles', a: 0, b: 5 }, { ...isle(0), ...isle(4) }).phase, 'play');
  assert.equal(hit({ t: 'count', n: 2 }, {}).phase, 'over'); assert.equal(hit({ t: 'thick', n: 2 }, {}, 4).phase, 'play'); assert.equal(hit({ t: 'thick', n: 2 }, {}, 6).phase, 'over');
  assert.equal(hit({ t: 'kill', u: 'c', n: 17 }, { 'Đồi Sương': ['c', 1] }).phase, 'over');
  let s = set({ 'Mũi Gió': ['a', 6], 'Đồi Sương': ['c', 1] }, { goals: { ...idle, b: { t: 'kill', u: 'c', n: 17 } } }); s = submit(s, 'a', { kind: 'attack', from: at('Mũi Gió'), to: at('Đồi Sương') }, dice(6, 6, 6, 1)); assert.deepEqual(s.g.goals.b, { t: 'count', n: 17 });
});

test('CP10, CP11: hết vòng thì tính điểm, chiếm hết thì thắng', () => {
  let s = set({ 'Mũi Gió': ['a', 9], 'Hẻm Đá': ['c', 1] }, { round: 12, cur: 'c' }, undefined, { mode: 'rounds' }); s = submit(s, 'c', { kind: 'end' }); assert.deepEqual(s.result.winners, ['b']); assert.match(s.result.text, /Hết 12 vòng/);
  s = set({}, {}, ['a', 'b'], { mode: 'all' }); s.g.own = REGIONS.map((_, i) => (i === at('Đồi Sương') ? 'b' : 'a')); s.g.n[at('Mũi Gió')] = 4; s = submit(s, 'a', { kind: 'attack', from: at('Mũi Gió'), to: at('Đồi Sương') }, dice(6, 6, 6, 1)); assert.deepEqual(s.result.winners, ['a']);
});

test('Nhiệm vụ và thẻ của người khác không lộ', () => {
  const s = fresh(); s.g.cards.b = [1]; for (const v of [publicFor(s).view, privateFor(s, 'a').view]) { assert.equal(v.goals, null); assert.equal(v.held.b, 1); assert.ok(!JSON.stringify(v).includes('killer')); }
  assert.equal(publicFor(s).view.goal, null); assert.deepEqual(privateFor(s, 'a').view.goal, s.g.goals.a);
});

test('CP12: hết giờ liên tục vẫn chạy tới hết ván', () => {
  let s = fresh(undefined, { mode: 'rounds' }); const rng = seeded(3); for (let k = 0; k < 200 && s.phase === 'play'; k++) s = timeout(s, rng); assert.equal(s.phase, 'over');
});

test('Bot: ván nào cũng xong, quân không âm, bot khó thắng bot dễ nhiều hơn', () => {
  let hard = 0, early = 0, n = 0;
  for (const mode of ['mission', 'rounds', 'all']) for (let k = 1; k <= 8; k++) {
    const rng = seeded(k * 31), seats = ['b1', 'b2', 'b3', 'b4'].slice(0, 2 + (k % 3)); let s = createGame({ kind: 'conquest', seats, opts: { mode }, rng }), t = 0;
    while (s.phase === 'play' && t++ < 9000) { const p = publicFor(s), u = p.waiting[0], a = think('conquest', privateFor(s, u).view, p, u, u === seats[k % seats.length] ? 'hard' : 'easy', rng); s = submit(s, u, a, rng); assert.ok(s.g.n.every((x) => x >= 1)); }
    assert.equal(s.phase, 'over', mode); n++; if (s.result.winners.includes(seats[k % seats.length])) hard++; if (!/Hết/.test(s.result.text)) early++;
  }
  console.log({ hard, early, n }); assert.ok(hard >= n / 2);
});

test('Thông báo: chỉ báo việc liên quan tới mình, và người bị loại', async () => {
  const { tableNews } = await import('../js/news.js'), you = (u) => (u === 'a' ? 'Bạn' : u.toUpperCase());
  const p = (lines) => ({ kind: 'conquest', phase: 'play', round: 1, seats: ['a', 'b', 'c'], waiting: ['b'], lines, step: lines.length });
  const news = (uid, text) => tableNews(p([]), p([{ uid, text }]), 'a', you).map((n) => n.text);
  assert.deepEqual(news('a', 'đánh Mũi Gió của {b} từ Hẻm Đá, mất 0, diệt 1, chiếm được Mũi Gió'), ['Chiếm được Mũi Gió!']); assert.deepEqual(news('b', 'đánh Mũi Gió của {a} từ Hẻm Đá, mất 0, diệt 1, chiếm được Mũi Gió'), ['B chiếm Mũi Gió của bạn!']);
  assert.deepEqual(news('b', 'đánh Mũi Gió của {c} từ Hẻm Đá, mất 0, diệt 1, chiếm được Mũi Gió'), []); assert.deepEqual(news('b', 'đánh Mũi Gió của {c} từ Hẻm Đá, mất 0, diệt 1, chiếm được Mũi Gió. {c} bị loại'), ['C bị loại!']);
});
