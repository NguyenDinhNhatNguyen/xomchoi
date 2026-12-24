// Khai hoang đảo, KH1-KH12 (docs/fun-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as I from '../js/games/fun/island.js';
import { HEX, CORNER, EDGE, NEXT, PORT_EDGES } from '../js/games/fun/island-map.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const S = ['a', 'b', 'c'];
const fresh = (opts = {}, seed = 6) => createGame({ kind: 'island', seats: S, opts, rng: seeded(seed) });
const dice = (x, y) => { const q = [x, y].map((n) => (n - 0.5) / 6); return () => q.shift() ?? 0.01; };
// past the opening, on a's turn, with an empty island
const main = (x = {}, opts) => { const s = fresh(opts); Object.assign(s.g, { phase: 'main', line: [], cur: 'a' }, x); return s; };
// n roads in a row along the shore from corner 0
const path = (n) => { const out = [], seen = new Set([0]); let v = 0; while (out.length < n) { const e = CORNER[v].e.find((k) => EDGE[k].h.length === 1 && !out.includes(k) && !seen.has(EDGE[k].a === v ? EDGE[k].b : EDGE[k].a)); out.push(e); v = EDGE[e].a === v ? EDGE[e].b : EDGE[e].a; seen.add(v); } return out; };
const roads = (es, u) => Object.fromEntries(es.map((e) => [e, u]));
const total = (h) => h.reduce((x, y) => x + y, 0);

test('KH1: 19 ô, 54 góc, 72 cạnh, đủ loại đất và số, 6 và 8 không kề nhau, 9 bến ngoài rìa', () => {
  assert.deepEqual([HEX.length, CORNER.length, EDGE.length], [19, 54, 72]);
  assert.equal(new Set(PORT_EDGES).size, 9); const pv = PORT_EDGES.flatMap((e) => [EDGE[e].a, EDGE[e].b]);
  assert.ok(PORT_EDGES.every((e) => EDGE[e].h.length === 1)); assert.equal(new Set(pv).size, 18, 'không góc nào có hai bến');
  for (let k = 1; k <= 30; k++) {
    const { hexes, robber, ports } = fresh({}, k).g;
    assert.deepEqual([0, 1, 2, 3, 4, 5].map((t) => hexes.filter((h) => h[0] === t).length), [4, 3, 4, 4, 3, 1]);
    assert.equal(hexes[robber][0], 5); assert.equal(hexes[robber][1], 0); assert.ok(!hexes.some((h) => h[1] === 7));
    hexes.forEach((h, i) => { if ([6, 8].includes(h[1])) assert.ok(NEXT[i].every((j) => ![6, 8].includes(hexes[j][1]))); });
    assert.deepEqual(ports.map((p) => p[1]).sort(), [0, 1, 2, 3, 4, 5, 5, 5, 5]);
  }
});

test('KH2: đặt xuôi rồi ngược, làng cách nhau 2 cạnh, làng thứ hai cho hàng', () => {
  let s = fresh(); const order = [];
  for (let k = 0; k < 6; k++) {
    const u = s.g.cur; order.push(u);
    const v = I.villageSpots(s.g, u, true)[0]; s = submit(s, u, { kind: 'village', v });
    assert.ok(!I.villageSpots(s.g, u, true).some((x) => x === v || CORNER[v].n.includes(x)));
    const e = CORNER[v].e[0]; assert.throws(() => submit(s, u, { kind: 'road', e: EDGE.findIndex((q) => q.a !== v && q.b !== v) })); s = submit(s, u, { kind: 'road', e });
    if (k < 3) assert.equal(total(s.g.hands[u]), 0); else assert.equal(total(s.g.hands[u]), CORNER[v].h.filter((h) => s.g.hexes[h][0] < 5).length);
  }
  assert.equal(order.join(''), 'abccba'); assert.equal(s.g.phase, 'roll'); assert.equal(s.g.cur, 'a');
});

test('KH3: làng được 1, phố được 2, ô có cướp không ra hàng', () => {
  const s = main({ phase: 'roll' }), h = s.g.hexes.findIndex((x) => x[1] === 8), [t] = s.g.hexes[h];
  s.g.hexes = s.g.hexes.map((x, i) => (i !== h && x[1] === 8 ? [x[0], 3] : x)); s.g.towns = { [HEX[h].c[0]]: ['a', 1], [HEX[h].c[2]]: ['b', 2] };
  const r = submit(s, 'a', { kind: 'roll' }, dice(4, 4)); assert.equal(r.g.hands.a[t], 1); assert.equal(r.g.hands.b[t], 2); assert.equal(r.g.phase, 'main');
  s.g.robber = h; assert.equal(total(submit(s, 'a', { kind: 'roll' }, dice(4, 4)).g.hands.b), 0);
});

test('KH4: ra 7 thì trên 7 món bỏ một nửa, dời cướp, lấy 1 món', () => {
  let s = main({ phase: 'roll', hands: { a: [1, 0, 0, 0, 0], b: [9, 0, 0, 0, 0], c: [7, 0, 0, 0, 0] } }); const h = s.g.robber === 0 ? 1 : 0; s.g.towns = { [HEX[h].c[0]]: ['b', 1] };
  s = submit(s, 'a', { kind: 'roll' }, dice(3, 4)); assert.deepEqual(s.g.need, { b: 4 }); assert.throws(() => submit(s, 'b', { kind: 'drop', goods: [3, 0, 0, 0, 0] })); assert.throws(() => submit(s, 'a', { kind: 'robber', h, from: 'b' }));
  s = submit(s, 'b', { kind: 'drop', goods: [4, 0, 0, 0, 0] }); assert.equal(s.g.phase, 'robber');
  assert.throws(() => submit(s, 'a', { kind: 'robber', h: s.g.robber, from: null })); assert.throws(() => submit(s, 'a', { kind: 'robber', h, from: null }), 'phải chọn người'); assert.throws(() => submit(s, 'a', { kind: 'robber', h, from: 'c' }));
  s = submit(s, 'a', { kind: 'robber', h, from: 'b' }); assert.equal(total(s.g.hands.a), 2); assert.equal(total(s.g.hands.b), 4); assert.equal(s.g.phase, 'main');
});

test('KH5, KH6: trả đúng giá, đúng chỗ, đúng số lượng', () => {
  const [e0, e1] = path(2), s = main({ hands: { a: [5, 5, 5, 5, 5], b: [0, 0, 0, 0, 0], c: [0, 0, 0, 0, 0] }, towns: { 0: ['a', 1] } });
  let r = submit(s, 'a', { kind: 'road', e: e0 }); assert.deepEqual(r.g.hands.a, [4, 4, 5, 5, 5]); assert.throws(() => submit(s, 'a', { kind: 'road', e: e1 }), 'phải nối');
  r = submit(r, 'a', { kind: 'road', e: e1 }); const v = [EDGE[e1].a, EDGE[e1].b].find((x) => ![EDGE[e0].a, EDGE[e0].b].includes(x));
  assert.throws(() => submit(r, 'a', { kind: 'village', v: CORNER[0].n[0] }), 'quá gần'); r = submit(r, 'a', { kind: 'village', v }); assert.deepEqual(r.g.hands.a, [2, 2, 4, 4, 5]);
  r = submit(r, 'a', { kind: 'town', v }); assert.deepEqual(r.g.hands.a, [2, 2, 2, 4, 2]); assert.throws(() => submit(r, 'a', { kind: 'town', v })); assert.throws(() => submit(r, 'a', { kind: 'town', v: 0 }), 'thiếu đá'); assert.throws(() => submit(r, 'b', { kind: 'end' }));
  const far = path(3), z = main({ roads: roads([far[0]], 'a'), towns: { [EDGE[far[0]].a === 0 ? EDGE[far[0]].b : EDGE[far[0]].a]: ['b', 1] } }); assert.ok(!I.roadSpots(z.g, 'a').includes(far[1]), 'không đi xuyên nhà người khác');
  const full = main({ hands: { ...s.g.hands }, roads: roads(EDGE.map((_, i) => i).slice(0, 15), 'a') }); assert.throws(() => submit(full, 'a', { kind: 'road', e: I.roadSpots(full.g, 'a')[0] }), /hết/);
});

test('KH7: kho 4, bến 3, bến riêng 2; rao đổi phải có người nhận lời', () => {
  const s = main({ hands: { a: [4, 0, 0, 0, 0], b: [0, 2, 0, 0, 0], c: [0, 0, 0, 0, 0] } }); assert.deepEqual(submit(s, 'a', { kind: 'bank', give: 0, get: 4 }).g.hands.a, [0, 0, 0, 0, 1]);
  const own = s.g.ports.find((p) => p[1] === 0)[0], any = s.g.ports.find((p) => p[1] === 5)[0];
  assert.deepEqual(I.rates({ ...s.g, towns: { [EDGE[own].a]: ['a', 1] } }, 'a'), [2, 4, 4, 4, 4]); assert.deepEqual(I.rates({ ...s.g, towns: { [EDGE[any].b]: ['a', 1] } }, 'a'), [3, 3, 3, 3, 3]);
  let r = submit(s, 'a', { kind: 'offer', give: [1, 0, 0, 0, 0], want: [0, 1, 0, 0, 0] });
  assert.throws(() => submit(r, 'c', { kind: 'yes' }), 'không có gạch'); assert.throws(() => submit(r, 'a', { kind: 'deal', with: 'b' })); r = submit(r, 'b', { kind: 'yes' });
  assert.throws(() => submit(r, 'a', { kind: 'deal', with: 'c' })); r = submit(r, 'a', { kind: 'deal', with: 'b' }); assert.deepEqual([r.g.hands.a, r.g.hands.b, r.g.offer], [[3, 1, 0, 0, 0], [1, 1, 0, 0, 0], null]);
  for (const bad of [{ give: [9, 0, 0, 0, 0], want: [0, 1, 0, 0, 0] }, { give: [1, 0, 0, 0, 0], want: [1, 0, 0, 0, 0] }, { give: [-1, 1, 0, 0, 0], want: [0, 0, 1, 0, 0] }, { give: 'x' }, { give: [0, 0, 0, 0, 0], want: [0, 1, 0, 0, 0] }]) assert.throws(() => submit(s, 'a', { kind: 'offer', ...bad }));
});

test('KH8: mỗi lượt một lá, không dùng lá vừa mua, mỗi lá đúng tác dụng', () => {
  const hands = () => ({ a: [0, 0, 1, 1, 1], b: [2, 0, 0, 0, 0], c: [3, 1, 0, 0, 0] }); let s = main({ hands: hands(), deck: ['plenty'] });
  s = submit(s, 'a', { kind: 'card' }); assert.equal(total(s.g.hands.a), 0); assert.throws(() => submit(s, 'a', { kind: 'use', card: 'plenty', goods: [2, 0, 0, 0, 0] }));
  s = main({ hands: hands(), cards: { a: ['plenty', 'corner', 'point'], b: [], c: [] } }); assert.throws(() => submit(s, 'a', { kind: 'use', card: 'point' })); assert.throws(() => submit(s, 'a', { kind: 'use', card: 'plenty', goods: [3, 0, 0, 0, 0] }));
  let r = submit(s, 'a', { kind: 'use', card: 'corner', good: 0 }); assert.equal(r.g.hands.a[0], 5); assert.deepEqual([r.g.hands.b[0], r.g.hands.c], [0, [0, 1, 0, 0, 0]]); assert.throws(() => submit(r, 'a', { kind: 'use', card: 'plenty', goods: [2, 0, 0, 0, 0] }));
  s = main({ cards: { a: ['roads', 'guard'], b: [], c: [] }, towns: { 0: ['a', 1] } }); r = submit(s, 'a', { kind: 'use', card: 'roads' }); const p = path(3); r = submit(submit(r, 'a', { kind: 'road', e: p[0] }), 'a', { kind: 'road', e: p[1] }); assert.throws(() => submit(r, 'a', { kind: 'road', e: p[2] }), 'chỉ 2 đường miễn phí');
  s.g.phase = 'roll'; assert.throws(() => submit(s, 'a', { kind: 'use', card: 'roads' })); r = submit(s, 'a', { kind: 'use', card: 'guard' }); assert.equal(r.g.phase, 'robber'); r = submit(r, 'a', { kind: 'robber', h: I.robberSpots(r.g)[0], from: null }); assert.equal(r.g.phase, 'roll', 'dùng trước khi đổ thì còn phải đổ');
});

test('KH9: đường dài nhất từ 5, bị nhà người khác cắt; đông dân quân từ 3; phải hơn hẳn', () => {
  const p = path(6), s = main({ roads: roads(p, 'a') }); assert.equal(I.roadLength(s.g, 'a'), 6);
  const cut = CORNER.findIndex((c) => c.e.includes(p[2]) && c.e.includes(p[3])); s.g.towns = { [cut]: ['b', 1] }; assert.equal(I.roadLength(s.g, 'a'), 3);
  let r = main({ towns: { 0: ['a', 1] }, roads: roads(p.slice(0, 4), 'a'), hands: { a: [1, 1, 0, 0, 0], b: [0, 0, 0, 0, 0], c: [0, 0, 0, 0, 0] } }); r = submit(r, 'a', { kind: 'road', e: p[4] }); assert.equal(r.g.long, 'a'); assert.equal(I.open(r.g, 'a'), 3);
  const w = (used, army) => submit(main({ used, army, cards: { a: ['guard'], b: [], c: [] } }), 'a', { kind: 'use', card: 'guard' }).g.army;
  assert.equal(w({ a: 1, b: 0, c: 0 }, null), null); assert.equal(w({ a: 2, b: 0, c: 0 }, null), 'a'); assert.equal(w({ a: 2, b: 3, c: 0 }, 'b'), 'b'); assert.equal(w({ a: 3, b: 3, c: 0 }, 'b'), 'a');
});

test('KH10: đủ điểm trong lượt mình thì thắng, tính cả Công trạng', () => {
  const towns = { 0: ['a', 2], 20: ['a', 2], 30: ['a', 2], 40: ['a', 1] }, hands = { a: [0, 0, 2, 0, 3], b: [0, 0, 0, 0, 0], c: [0, 0, 0, 0, 0] };
  let s = main({ towns, hands, cards: { a: ['point', 'point'], b: [], c: [] } }); assert.equal(publicFor(s).view.scores.a, 7, 'điểm kín không lộ'); assert.equal(privateFor(s, 'a').view.scores.a, 9);
  s = submit(s, 'a', { kind: 'town', v: 40 }); assert.equal(s.phase, 'over'); assert.deepEqual(s.result.winners, ['a']); assert.equal(fresh({ mode: '8' }).g.target, 8);
});

test('KH11: cướp nương tay', () => {
  const h = 9, base = { robber: 0, cur: 'a', towns: { [HEX[h].c[0]]: ['b', 1] } }; assert.ok(I.robberSpots({ ...base, mild: false, roads: {} }).includes(h)); assert.ok(!I.robberSpots({ ...base, mild: true, roads: {} }).includes(h));
});

test('Hàng và lá của người khác không lộ; KH12: hết giờ liên tục vẫn chạy được', () => {
  let s = main({ hands: { a: [1, 2, 0, 0, 0], b: [0, 0, 3, 0, 0], c: [0, 0, 0, 0, 0] }, cards: { a: ['guard'], b: ['point'], c: [] } });
  for (const v of [publicFor(s).view, privateFor(s, 'a').view]) { assert.ok(!('hands' in v)); assert.equal(v.goods.b, 3); assert.equal(v.held.b, 1); assert.equal(typeof v.deck, 'number'); } assert.equal(publicFor(s).view.hand, null);
  s = fresh(); const rng = seeded(3); for (let k = 0; k < 400 && s.phase === 'play'; k++) s = timeout(s, rng); assert.ok(s.g.turns > 50);
});

test('Bot: ván nào cũng xong, thường đạt đủ điểm, không ai âm hàng', () => {
  let full = 0; const wins = { bot_1: 0, bot_2: 0, bot_3: 0 };
  for (let k = 1; k <= 12; k++) {
    const rng = seeded(k * 17); let s = createGame({ kind: 'island', seats: ['bot_1', 'bot_2', 'bot_3'], opts: {}, rng }), n = 0;
    while (s.phase === 'play' && n++ < 6000) { const p = publicFor(s); let did = false; for (const u of p.waiting) { const a = think('island', privateFor(s, u).view, p, u, u === 'bot_1' ? 'hard' : 'easy', rng); if (a) { s = submit(s, u, a, rng); did = true; break; } } assert.ok(did); for (const u of s.g.seats) assert.ok(s.g.hands[u].every((x) => x >= 0)); }
    assert.equal(s.phase, 'over'); for (const w of s.result.winners) wins[w]++; if (Math.max(...Object.values(publicFor(s).view.scores)) >= 10) full++;
  }
  assert.ok(full >= 10, `${full}`); assert.ok(wins.bot_1 >= 5, JSON.stringify(wins));
});
