// The seven games played with a normal pack: BB, HD, RD, PG, CB, DB, HB in docs/fun-rules.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as trio from '../js/games/tay/trio.js';
import * as skull from '../js/games/tay/skull.js';
import * as wine from '../js/games/tay/wine.js';
import * as spy from '../js/games/tay/spy.js';
import * as rats from '../js/games/tay/rats.js';
import * as cut from '../js/games/tay/cuttle.js';
import * as reg from '../js/games/tay/regicide.js';
import { mk, val, S, C, D, H } from '../js/games/tay/lib.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const R = () => seeded(7);

// ---------- Bộ ba ----------
const tri = (hands, mid, extra = {}) => { const g = trio.create(['a', 'b', 'c'], extra.opts, R()); return Object.assign(g, { hands, mid }, extra); };
test('BB2: chia đúng số lá theo số người', () => {
  for (const [n, h, m] of [[3, 9, 9], [4, 7, 8], [5, 6, 6], [6, 5, 6]]) {
    const g = trio.create(['a', 'b', 'c', 'd', 'e', 'f'].slice(0, n), {}, R());
    assert.equal(g.hands.a.length, h); assert.equal(g.mid.length, m);
    assert.deepEqual(g.hands.a, [...g.hands.a].sort((x, y) => x - y));
  }
});
test('BB3-BB5: hỏi cùng một người hai lần, đủ ba lá thì được bộ', () => {
  const g = tri({ a: [1, 5], b: [2, 9, 9], c: [3, 4] }, [9, 6, 8, 12, 12, 12]);
  trio.apply(g, 'a', { kind: 'high', u: 'b' });
  trio.apply(g, 'a', { kind: 'high', u: 'b' });
  assert.equal(trio.view(g, 'b').counts.b, 1);
  trio.apply(g, 'a', { kind: 'mid', i: 0 });
  assert.deepEqual(g.sets.a, [9]); assert.deepEqual(g.hands.b, [2]); assert.equal(g.mid[0], 0);
  assert.equal(trio.waitingOn(g)[0], 'b');
});
test('BB4: lật sai thì trả bài về chỗ cũ và mất lượt', () => {
  const g = tri({ a: [1, 5], b: [2, 9, 9], c: [3, 4] }, [9, 6, 8, 12, 12, 12]);
  trio.apply(g, 'a', { kind: 'low', u: 'a' });
  trio.apply(g, 'a', { kind: 'low', u: 'b' });
  assert.deepEqual(g.hands, { a: [1, 5], b: [2, 9, 9], c: [3, 4] });
  assert.equal(g.open.length, 0); assert.equal(trio.waitingOn(g)[0], 'b');
  assert.throws(() => trio.apply(g, 'b', { kind: 'mid', i: 9 }), /Không lật/);
});
test('BB6, BB7: bộ số 7 thắng ngay, kiểu khó cần hai bộ có tổng hoặc hiệu bằng 7', () => {
  const take = (g, n) => { g.mid = [n, n, n, 12, 12, 12]; g.seen = {}; const u = trio.waitingOn(g)[0]; for (const i of [0, 1, 2]) trio.apply(g, u, { kind: 'mid', i }); return u; };
  let g = tri({ a: [1], b: [2], c: [3] }, []); take(g, 7);
  assert.deepEqual(trio.end(g).winners, ['a']);
  g = tri({ a: [1], b: [2], c: [3] }, [], { opts: { mode: 'spicy' } });
  g.sets.a = [4, 5]; g.mid = []; take(g, 10); assert.equal(trio.end(g), null, '4, 5 và 10 không liên quan');
  g.turn = 0; take(g, 11); assert.deepEqual(trio.end(g).winners, ['a'], '11 - 4 = 7');
  assert.ok(trio.linked(1, 6) && trio.linked(12, 5) && !trio.linked(7, 7));
});
test('BB8: chơi đội chia hết bài, hai đồng đội đổi lá, thắng chung', () => {
  const g = trio.create(['a', 'b', 'c', 'd'], { rules: { teams: true } }, R());
  assert.equal(g.hands.a.length, 9); assert.equal(g.mid.length, 0);
  const x = g.hands.a[0], y = g.hands.c[8];
  trio.apply(g, 'a', { kind: 'swap', i: 0 }); trio.apply(g, 'c', { kind: 'swap', i: 8 });
  trio.apply(g, 'b', { kind: 'swap', i: 0 }); const d = [...g.hands.d]; trio.apply(g, 'd', { kind: 'keep' });
  assert.ok(g.hands.a.includes(y) && g.hands.c.includes(x)); assert.deepEqual(g.hands.d, d, 'một người từ chối thì không đổi');
  g.hands = { a: [7, 7, 7], b: [1], c: [2], d: [3] };
  for (let i = 0; i < 3; i++) trio.apply(g, 'a', { kind: 'low', u: 'a' });
  assert.deepEqual(trio.end(g).winners.sort(), ['a', 'c']);
});

test('BB9: không còn bộ nào lật được thì ai nhiều bộ nhất thắng', () => {
  const g = tri({ a: [1, 5, 9], b: [1, 5, 9], c: [1, 5, 9, 9] }, [3, 3, 3]);
  g.hands = { a: [1, 5, 9], b: [2, 5, 8], c: [4, 5, 6] };
  assert.equal(trio.possible(g), true);
  for (const i of [0, 1, 2]) trio.apply(g, 'a', { kind: 'mid', i });
  assert.deepEqual(trio.end(g).winners, ['a'], 'số 5 nằm giữa tay cả ba người');
});

// ---------- Hoa và đầu lâu ----------
const sk = (first) => { const g = skull.create(['a', 'b', 'c'], {}, R()); for (const [u, c] of Object.entries(first)) skull.apply(g, u, { kind: 'put', c }, R()); return g; };
test('HD2-HD6: lật hết bài mình trước rồi mới lật của người khác', () => {
  const g = sk({ a: 'F', b: 'F', c: 'S' });
  skull.apply(g, 'a', { kind: 'put', c: 'F' }, R());
  skull.apply(g, 'b', { kind: 'bid', n: 1 }, R());
  assert.throws(() => skull.apply(g, 'c', { kind: 'bid', n: 1 }, R()), /cao hơn/);
  assert.throws(() => skull.apply(g, 'c', { kind: 'bid', n: 5 }, R()), /quá số lá/);
  skull.apply(g, 'c', { kind: 'pass' }, R());
  skull.apply(g, 'a', { kind: 'bid', n: 3 }, R());
  skull.apply(g, 'b', { kind: 'pass' }, R());
  assert.equal(g.phase, 'flip'); assert.deepEqual(g.up, { a: 2 });
  assert.throws(() => skull.apply(g, 'a', { kind: 'flip', u: 'a' }, R()));
  skull.apply(g, 'a', { kind: 'flip', u: 'b' }, R());
  assert.equal(g.wins.a, 1); assert.equal(g.phase, 'first'); assert.equal(g.turn, 0);
});
test('HD5: hô bằng số lá trên bàn thì lật ngay', () => {
  const g = sk({ a: 'F', b: 'S', c: 'F' });
  skull.apply(g, 'a', { kind: 'bid', n: 3 }, R());
  assert.equal(g.phase, 'flip');
});
test('HD7: đầu lâu của người khác thì mất lá ngẫu nhiên, của mình thì tự chọn', () => {
  let g = sk({ a: 'F', b: 'S', c: 'F' });
  skull.apply(g, 'a', { kind: 'bid', n: 3 }, R()); skull.apply(g, 'a', { kind: 'flip', u: 'b' }, R());
  assert.equal(g.own.a.length, 3); assert.equal(g.phase, 'first');
  g = sk({ a: 'S', b: 'F', c: 'F' });
  skull.apply(g, 'a', { kind: 'bid', n: 3 }, R());
  assert.equal(g.phase, 'lose'); assert.equal(skull.view(g, null).own, null);
  skull.apply(g, 'a', { kind: 'lose', c: 'F' }, R());
  assert.deepEqual(g.own.a, ['F', 'F', 'S']);
});
test('HD8, HD9: mất lá cuối thì bị loại, chủ đầu lâu đi trước; còn một người thì thắng', () => {
  const g = sk({ a: 'F', b: 'S', c: 'F' });
  g.own.a = ['F'];
  skull.apply(g, 'a', { kind: 'bid', n: 3 }, R()); skull.apply(g, 'a', { kind: 'flip', u: 'b' }, R());
  assert.deepEqual(skull.alive(g), ['b', 'c']); assert.equal(g.seats[g.turn], 'b');
  g.own.b = ['S']; g.own.c = ['F'];
  skull.apply(g, 'b', { kind: 'put', c: 'S' }, R()); skull.apply(g, 'c', { kind: 'put', c: 'F' }, R());
  assert.throws(() => skull.apply(g, 'b', { kind: 'put', c: 'F' }, R()), /không còn/);
  skull.apply(g, 'b', { kind: 'bid', n: 1 }, R()); skull.apply(g, 'c', { kind: 'pass' }, R());
  assert.deepEqual(skull.end(g).winners, ['c']);
});
test('HD: người khác không thấy lá úp', () => {
  const g = sk({ a: 'S', b: 'F', c: 'F' }), v = JSON.stringify(skull.view(g, 'b'));
  assert.ok(!v.includes('"a":["S"'));
  assert.equal(skull.view(g, 'b').down.a, 1);
});

// ---------- Rượu hay độc ----------
test('RD2-RD6: rót, đổi ly, ngửa ly, người chia mới ngồi bên phải', () => {
  const g = wine.create(['a', 'b', 'c', 'd'], {}, R());
  assert.throws(() => wine.apply(g, 'a', { kind: 'pour', poison: [] }), /ít nhất/);
  assert.throws(() => wine.apply(g, 'a', { kind: 'pour', poison: ['a', 'b', 'c', 'd'] }), /ít nhất/);
  wine.apply(g, 'a', { kind: 'pour', poison: ['b', 'c'] });
  assert.equal(wine.view(g, 'b').glass, null); assert.equal(wine.view(g, null).glass, null); assert.equal(wine.view(g, 'a').glass.b, 'P');
  wine.apply(g, 'b', { kind: 'swap', u: 'a' });
  wine.apply(g, 'c', { kind: 'drink' });
  assert.throws(() => wine.apply(g, 'd', { kind: 'swap', u: 'c' }), /Không làm/, 'ly đã uống thì không đổi được');
  wine.apply(g, 'd', { kind: 'drink' });
  assert.deepEqual(g.alive, ['b', 'd']); assert.equal(g.dealer, 'd', 'người chia đã chết, người sống bên phải là d');
  wine.apply(g, 'd', { kind: 'pour', poison: ['b'] });
  wine.apply(g, 'b', { kind: 'swap', u: 'd' });
  assert.deepEqual(wine.end(g).winners, ['b']);
});
test('RD8: phô mai đảo ngược ly, lấy được của người khác, cả bàn trúng thì rót lại', () => {
  const g = wine.create(['a', 'b', 'c'], { rules: { cheese: true } }, R());
  assert.throws(() => wine.apply(g, 'a', { kind: 'pour', poison: ['b'], cheese: ['b', 'c'] }), /phô mai/);
  wine.apply(g, 'a', { kind: 'pour', poison: ['a', 'c'], cheese: ['c'] });
  wine.apply(g, 'b', { kind: 'steal', u: 'c' });
  wine.apply(g, 'c', { kind: 'drink' });
  assert.equal(g.alive.length, 3, 'b có phô mai và rượu, a và c độc: ai cũng trúng nên rót lại'); assert.equal(g.phase, 'pour'); assert.ok(g.last.all);
});

// ---------- Phản Gián ----------
const c = (s, v) => mk(v, s);
test('PG2: 15 lá, một gián điệp, một lá ngửa, 7 và 6 lá', () => {
  const g = spy.create(['a', 'b'], {}, R());
  assert.equal(new Set(spy.CARDS).size, 15);
  assert.deepEqual([g.hands.a.length, g.hands.b.length], [7, 6]);
  assert.ok(!JSON.stringify(spy.view(g, null)).includes('"spy"'));
});
test('PG4: thông tin phải đúng và đủ', () => {
  assert.deepEqual(spy.facts(c(H, 2), [c(H, 2), c(H, 4), c(D, 2), c(C, 1), c(C, 3)]), [['suit', 2], ['num', 2], ['run', 4]]);
  assert.deepEqual(spy.facts(c(S, 6), [c(S, 6), c(S, 7)]), [['suit', 2]]);
});
test('PG3, PG4: đưa lá tính cả lá đang nằm trước mặt mình', () => {
  const g = spy.create(['a', 'b'], {}, R());
  Object.assign(g, { spy: c(S, 7), face: c(D, 1), hands: { a: [c(H, 1), c(C, 4)], b: [c(H, 2)] }, front: { a: [c(H, 3)], b: [] } });
  assert.throws(() => spy.apply(g, 'a', { kind: 'give', c: c(C, 4), fact: 'suit' }, R()), /không đúng/);
  spy.apply(g, 'a', { kind: 'give', c: c(H, 1), fact: 'suit' }, R());
  assert.deepEqual(g.front.b, [c(H, 1)]); assert.equal(g.log[0].n, 2);
});
test('PG5-PG7: đoán đúng 2 điểm, sai thì đối thủ 1 điểm, tới 3 là thắng', () => {
  const g = spy.create(['a', 'b'], {}, R());
  spy.apply(g, 'a', { kind: 'guess', c: g.spy }, R());
  assert.deepEqual(g.scores, { a: 2, b: 0 }); assert.equal(spy.waitingOn(g)[0], 'b', 'đổi người đi trước');
  spy.apply(g, 'b', { kind: 'guess', c: g.face }, R());
  assert.deepEqual(spy.end(g).winners, ['a']);
});
test('PG8: suy luận không bao giờ loại nhầm gián điệp thật', () => {
  for (let s = 1; s < 60; s++) {
    const r = seeded(s), g = spy.create(['a', 'b'], {}, r);
    while (g.no === 1 && spy.waitingOn(g).length) {
      for (const u of ['a', 'b']) assert.ok(spy.suspects(spy.view(g, u), u).includes(g.spy));
      const u = spy.waitingOn(g)[0], opts = g.hands[u].flatMap((x) => spy.facts(x, spy.held(g, u)).map(([k]) => ({ kind: 'give', c: x, fact: k })));
      if (!opts.length) break;
      spy.apply(g, u, opts[Math.floor(r() * opts.length)], r);
    }
  }
});

// ---------- Tám chiến binh ----------
test('CB4-CB9: đúng bảng kết quả 8 x 8 của luật gốc', () => {
  // rows and columns 7..0: A row wins, B column wins, x on hold, ! wins the game
  const T = ['xAAAAA!x', 'BxAABAAx', 'BBxAAAAA', 'BBBxBAAx', 'BABAxBBx', 'BBBBAxAx', '!BBBABxx', 'xxBxxxxx'];
  T.forEach((row, i) => [...row].forEach((want, j) => {
    const a = 7 - i, b = 7 - j, r = rats.battle(a, b), got = r.crown ? '!' : r.w === null ? 'x' : 'AB'[r.w];
    assert.equal(got, want, `${a} gặp ${b}`);
    if (r.crown) assert.equal(r.w, a === 1 ? 0 : 1);
  }));
  assert.equal(rats.battle(7, 7, 2, 0).w, 0, '9 thắng 7');
  assert.equal(rats.battle(3, 3, 2, 0).w, 1, '5 gặp 3 thì 3 thắng');
  assert.equal(rats.battle(0, 0, 2, 0).w, null);
});
const go = (g, x, y) => { rats.apply(g, 'a', { kind: 'play', c: x }, R()); return rats.apply(g, 'b', { kind: 'play', c: y }, R()); };
test('CB3, CB8: trận để dành cộng cho người thắng sau, Sứ giả tính 2', () => {
  const g = rats.create(['a', 'b'], {}, R());
  go(g, 0, 7); go(g, 4, 2);
  const k = rats.create(['a', 'b'], {}, R()), r = go(k, 4, 7); assert.equal(r.by, 'b'); assert.match(r.text, /^7 gặp 4/, 'lá của người thắng đứng trước');
  assert.deepEqual(g.wins, { a: 3, b: 0 });
});
test('CB6: Gián điệp bắt đối thủ ngửa trước, Tướng quân cho +2 trận sau, Phù thủy xóa', () => {
  const g = rats.create(['a', 'b'], {}, R());
  go(g, 2, 6);
  assert.deepEqual(rats.waitingOn(g), ['b']); assert.deepEqual(g.bonus, { b: 2 });
  rats.apply(g, 'b', { kind: 'play', c: 4 }, R());
  assert.equal(rats.view(g, 'a').shown, 4);
  const k = rats.create(['a', 'b'], {}, R());
  go(k, 6, 5); assert.deepEqual(k.bonus, {});
  const p = rats.create(['a', 'b'], {}, R());
  rats.apply(p, 'a', { kind: 'play', c: 7 }, R());
  assert.ok(!JSON.stringify(rats.view(p, 'b')).includes('"pick":7'), 'chưa lật thì không lộ');
});
test('CB2, CB11: kiểu công chúa và chia ngẫu nhiên vẫn đủ 16 lá, đánh nhanh cần 3 trận', () => {
  let g = rats.create(['a', 'b'], { mode: 'princess', rules: { fast: true } }, R());
  assert.equal(g.hands.a.filter((x) => x === 7).length, 2); assert.equal(g.hands.b.filter((x) => x === 1).length, 2);
  go(g, 6, 2); go(g, 5, 3); go(g, 4, 0); assert.equal(rats.end(g), null);
  g = rats.create(['a', 'b'], { mode: 'random', rules: { draw3: true } }, R());
  assert.equal(g.hands.a.length, 3);
  assert.deepEqual([...g.hands.a, ...g.hands.b, ...g.piles.a, ...g.piles.b].sort(), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7]);
});

// ---------- Đấu bài 21 ----------
const cu = (a, b, o = {}) => { const g = cut.create(['a', 'b'], { rules: o.rules }, R()); Object.assign(g, { hands: { a, b }, deck: [c(S, 10), c(H, 9), c(D, 8), c(C, 7)] }); const pt = (l) => (l ?? []).map((x) => (Array.isArray(x) ? { c: x[0], jacks: x.slice(1) } : { c: x, jacks: [] })); g.points = { a: pt(o.pa), b: pt(o.pb) }; g.perms = { a: o.ea ?? [], b: o.eb ?? [] }; g.scrap = o.scrap ?? []; return g; };
const pl = (g, u, act) => cut.apply(g, u, act, R());
test('DB1, DB2: 5 và 6 lá, đủ 21 điểm thì thắng, có K thì cần ít hơn', () => {
  const g = cut.create(['a', 'b'], {}, R());
  assert.deepEqual([g.hands.a.length, g.hands.b.length, g.deck.length], [5, 6, 41]);
  let k = cu([c(S, 1)], [c(H, 4)], { pa: [c(S, 10), c(H, 10)] });
  pl(k, 'a', { kind: 'point', c: c(S, 1) }); assert.deepEqual(cut.end(k).winners, ['a']);
  k = cu([c(S, 13)], [c(H, 4)], { pa: [c(S, 10), c(H, 4)] });
  pl(k, 'a', { kind: 'perm', c: c(S, 13) }); assert.deepEqual(cut.end(k).winners, ['a'], '14 điểm với một K');
  assert.deepEqual(cut.GOALS, [21, 14, 10, 7, 5]);
});
test('DB4: phá lá điểm bằng lá lớn hơn, bằng nhau thì so chất', () => {
  let g = cu([c(D, 7)], [c(H, 4)], { pb: [c(C, 7)] });
  pl(g, 'a', { kind: 'scuttle', c: c(D, 7), t: c(C, 7) }); assert.equal(g.points.b.length, 0); assert.equal(g.scrap.length, 2);
  g = cu([c(C, 7)], [c(H, 4)], { pb: [c(D, 7)] });
  assert.throws(() => pl(g, 'a', { kind: 'scuttle', c: c(C, 7), t: c(D, 7) }), /Không đánh/);
});
test('DB6: lá 2 chặn, rồi lá 2 chặn lại lá 2', () => {
  const g = cu([c(S, 5), c(S, 2)], [c(H, 2), c(H, 3)]);
  pl(g, 'a', { kind: 'one', c: c(S, 5) }); assert.deepEqual(cut.waitingOn(g), ['b']);
  pl(g, 'b', { kind: 'two', c: c(H, 2) }); assert.deepEqual(cut.waitingOn(g), ['a']);
  pl(g, 'a', { kind: 'two', c: c(S, 2) });
  if (g.phase === 'counter') pl(g, 'b', { kind: 'ok' });
  assert.equal(g.hands.a.length, 2, 'rút được 2 lá'); assert.equal(g.scrap.length, 3); assert.equal(g.turn, 1);
  const k = cu([c(S, 5)], [c(H, 2), c(H, 3)]);
  pl(k, 'a', { kind: 'one', c: c(S, 5) }); pl(k, 'b', { kind: 'two', c: c(H, 2) });
  assert.equal(k.hands.a.length, 0); assert.equal(k.scrap.length, 2);
});
test('DB7: A bỏ mọi lá điểm, 3 nhặt lại, 4 bỏ hai lá, 7 phải đánh ngay, 9 trả về tay', () => {
  let g = cu([c(S, 1)], [], { pa: [c(S, 9)], pb: [[c(H, 9), c(S, 11)]] });
  pl(g, 'a', { kind: 'one', c: c(S, 1) }); assert.equal(g.scrap.length, 4); assert.equal(g.points.a.length + g.points.b.length, 0);
  g = cu([c(S, 3)], [], { scrap: [c(H, 13), c(H, 12)] });
  pl(g, 'a', { kind: 'one', c: c(S, 3), t: c(H, 13) }); assert.deepEqual(g.hands.a, [c(H, 13)]);
  g = cu([c(S, 4)], [c(H, 5), c(H, 6), c(H, 7)]);
  pl(g, 'a', { kind: 'one', c: c(S, 4) }); pl(g, 'b', { kind: 'ok' });
  assert.equal(g.phase, 'four'); assert.deepEqual(cut.waitingOn(g), ['b']);
  pl(g, 'b', { kind: 'drop', cards: [c(H, 5), c(H, 6)] }); assert.deepEqual(g.hands.b, [c(H, 7)]); assert.equal(g.turn, 1);
  g = cu([c(S, 7)], []);
  pl(g, 'a', { kind: 'one', c: c(S, 7) }); assert.equal(g.phase, 'seven');
  assert.throws(() => pl(g, 'a', { kind: 'draw' })); pl(g, 'a', { kind: 'point', c: c(S, 10) }); assert.equal(cut.score(g, 'a'), 10);
  g = cu([c(S, 9)], [], { eb: [c(H, 13)], rules: { slow9: true } });
  pl(g, 'a', { kind: 'one', c: c(S, 9), t: c(H, 13) }); assert.deepEqual(g.hands.b, [c(H, 13)]);
  assert.throws(() => pl(g, 'b', { kind: 'perm', c: c(H, 13) }), /Không đánh/, 'DB12: phải chờ một lượt'); pl(g, 'b', { kind: 'draw' });
  pl(g, 'a', { kind: 'draw' }); pl(g, 'b', { kind: 'perm', c: c(H, 13) });
});
test('DB7: rút lá J bằng số 7 mà chỉ mình có lá điểm thì phải đưa cho đối thủ', () => {
  const g = cu([c(S, 7)], [], { pa: [c(S, 9)] }); g.deck = [c(H, 11)];
  pl(g, 'a', { kind: 'one', c: c(S, 7) }); assert.deepEqual(cut.moves(g, 'a'), [{ kind: 'jack', c: c(H, 11), t: c(S, 9) }]);
  pl(g, 'a', { kind: 'jack', c: c(H, 11), t: c(S, 9) }); assert.equal(cut.score(g, 'b'), 9);
});
test('DB8: J cướp lá điểm, bỏ J thì lá điểm về chủ cũ, 6 bỏ mọi hiệu ứng', () => {
  const g = cu([c(S, 11), c(S, 6)], [c(H, 2), c(H, 11), c(H, 3)], { pb: [c(H, 10)], ea: [c(S, 13)] });
  pl(g, 'a', { kind: 'jack', c: c(S, 11), t: c(H, 10) }); assert.equal(cut.score(g, 'a'), 10);
  pl(g, 'b', { kind: 'one', c: c(H, 2), t: c(S, 11) }); if (g.phase === 'counter') pl(g, 'a', { kind: 'ok' });
  assert.equal(cut.score(g, 'b'), 10);
  const k = cu([c(S, 6)], [], { pa: [[c(H, 10), c(S, 11)], [c(H, 9), c(C, 11), c(D, 11)]], ea: [c(S, 13)], eb: [c(H, 12), c(H, 8)] });
  pl(k, 'a', { kind: 'one', c: c(S, 6) });
  assert.deepEqual([cut.score(k, 'a'), cut.score(k, 'b')], [9, 10], 'một J về đối thủ, hai J giữ nguyên'); assert.equal(k.perms.a.length + k.perms.b.length, 0);
});
test('DB9, DB10: Q che lá khác trừ Q, không cản phá lá điểm; 8 cho xem bài', () => {
  const g = cu([c(S, 11), c(S, 2), c(S, 10)], [c(H, 5)], { pb: [c(H, 9)], eb: [c(H, 12), c(H, 13)], ea: [c(D, 8)] });
  const kinds = cut.moves(g, 'a').map((m) => `${m.kind}${m.t !== undefined ? val(m.t) : ''}`);
  assert.ok(!kinds.includes('jack9') && !kinds.includes('one13') && kinds.includes('one12') && kinds.includes('scuttle9'));
  assert.deepEqual(cut.view(g, 'a').foeHand, [c(H, 5)]); assert.equal(cut.view(g, 'b').foeHand, null); assert.equal(cut.view(g, null).hand, null);
});
test('DB11: hết chồng bài, ba lần bỏ lượt liên tiếp thì hòa', () => {
  const g = cu([c(S, 4)], [c(H, 5)]); g.deck = [];
  pl(g, 'a', { kind: 'pass' }); pl(g, 'b', { kind: 'pass' }); assert.equal(cut.end(g), null); pl(g, 'a', { kind: 'pass' });
  assert.deepEqual(cut.end(g).winners, []);
});

// ---------- Hạ bệ hoàng gia ----------
const re = (hands, enemy, o = {}) => { const seats = Object.keys(hands), g = reg.create(seats, {}, R()); return Object.assign(g, { hands, enemy, dmg: 0, plays: [], open: false }, o); };
const rp = (g, u, act) => reg.apply(g, u, act, R());
test('HB2, HB3: J trên, Q giữa, K dưới; số Joker và số lá theo số người', () => {
  for (const [n, j, h] of [[1, 0, 8], [2, 0, 7], [3, 1, 6], [4, 2, 5]]) {
    const g = reg.create(['a', 'b', 'c', 'd'].slice(0, n), {}, R());
    assert.equal(g.hands.a.length, h); assert.equal(g.tavern.length + n * h, 40 + j);
    assert.deepEqual([g.enemy, ...g.castle].map(val), [11, 11, 11, 11, 12, 12, 12, 12, 13, 13, 13, 13]);
  }
});
test('HB4: bốn chất và miễn nhiễm của địch', () => {
  let g = re({ a: [c(C, 8), c(H, 10)], b: [c(S, 2)] }, c(H, 11));
  rp(g, 'a', { kind: 'play', cards: [c(C, 8)] }); assert.equal(g.dmg, 16, 'chuồn nhân đôi');
  g = re({ a: [c(C, 8), c(H, 10)], b: [c(S, 2)] }, c(C, 11));
  rp(g, 'a', { kind: 'play', cards: [c(C, 8)] }); assert.equal(g.dmg, 8, 'địch chuồn miễn nhiễm');
  g = re({ a: [c(S, 7), c(H, 3)], b: [c(S, 2)] }, c(H, 11));
  rp(g, 'a', { kind: 'play', cards: [c(S, 7)] }); assert.equal(reg.attack(g), 3);
  g = re({ a: [c(D, 3), c(H, 10)], b: [] }, c(H, 11), { tavern: [c(C, 2), c(C, 3), c(C, 4), c(C, 5)] });
  rp(g, 'a', { kind: 'play', cards: [c(D, 3)] }); assert.deepEqual([g.hands.a.length, g.hands.b.length], [3, 1], 'chia lần lượt từ người đánh');
  g = re({ a: [c(H, 2), c(C, 10)], b: [] }, c(S, 11), { discard: [c(C, 2), c(C, 3), c(C, 4)], tavern: [c(D, 9)] });
  rp(g, 'a', { kind: 'play', cards: [c(H, 2)] }); assert.equal(g.tavern[0], c(D, 9), 'lá hồi nằm dưới đáy'); assert.equal(g.tavern.length, 3);
});
test('HB5: hạ vừa khít thì lá địch lên đầu chồng rút, người đó đánh tiếp', () => {
  let g = re({ a: [c(C, 10), c(D, 2)], b: [c(S, 2)] }, c(H, 11));
  rp(g, 'a', { kind: 'play', cards: [c(C, 10)] });
  assert.equal(g.tavern[0], c(H, 11)); assert.deepEqual(g.discard, [c(C, 10)]); assert.equal(g.turn, 0); assert.equal(g.phase, 'play'); assert.equal(g.castle.length, 10);
  g = re({ a: [c(C, 10), c(D, 2)], b: [c(S, 2)] }, c(H, 11), { dmg: 5 });
  rp(g, 'a', { kind: 'play', cards: [c(C, 10)] }); assert.ok(g.discard.includes(c(H, 11)));
});
test('HB6, HB7: ghép A với một lá, ghép 2-4 lá cùng số tổng không quá 10', () => {
  const ok = (...x) => reg.valid(x);
  assert.ok(ok(c(C, 1), c(D, 8)) && ok(c(C, 1), c(D, 1)) && ok(c(C, 1), c(D, 13)) && ok(c(C, 5), c(D, 5)) && ok(c(C, 3), c(D, 3), c(S, 3)) && ok(c(C, 2), c(D, 2), c(S, 2), c(H, 2)));
  assert.ok(!ok(c(C, 6), c(D, 6)) && !ok(c(C, 1), c(D, 1), c(S, 1)) && !ok(c(C, 1), 52) && !ok(c(C, 3), c(D, 4)) && !ok(c(C, 4), c(D, 4), c(S, 4)));
  const g = re({ a: [c(D, 8), c(C, 1), c(H, 10)], b: [] }, c(H, 11), { tavern: Array.from({ length: 12 }, (_, i) => i) });
  rp(g, 'a', { kind: 'play', cards: [c(D, 8), c(C, 1)] }); assert.equal(g.dmg, 18); assert.equal(g.tavern.length, 3, 'rút 9 lá');
});
test('HB8: chịu đòn, không đủ bài thì cả đội thua, không được nhường khi mọi người vừa nhường', () => {
  let g = re({ a: [c(D, 2), c(H, 6), c(H, 5)], b: [c(S, 10)] }, c(C, 11));
  rp(g, 'a', { kind: 'yield' }); assert.equal(g.phase, 'suffer');
  assert.throws(() => rp(g, 'a', { kind: 'pay', cards: [c(H, 6)] }), /ít nhất 10/);
  rp(g, 'a', { kind: 'pay', cards: [c(H, 6), c(H, 5)] }); assert.equal(reg.waitingOn(g)[0], 'b');
  assert.throws(() => rp(g, 'b', { kind: 'yield' }), /nhường/);
  g = re({ a: [c(D, 2), c(H, 3)], b: [c(S, 10)] }, c(C, 13), { tavern: [] });
  rp(g, 'a', { kind: 'play', cards: [c(D, 2)] }); assert.deepEqual(reg.end(g).losers, ['a', 'b']);
});
test('HB9, HB10: Joker bỏ miễn nhiễm, bích đánh trước đó có tác dụng, chọn người đi tiếp', () => {
  const g = re({ a: [c(S, 6), c(H, 10)], b: [52], c: [c(D, 3)] }, c(S, 11));
  rp(g, 'a', { kind: 'play', cards: [c(S, 6)] }); assert.equal(reg.attack(g), 10);
  rp(g, 'a', { kind: 'pay', cards: [c(H, 10)] }); rp(g, 'b', { kind: 'play', cards: [52] });
  assert.equal(reg.attack(g), 4); assert.equal(g.phase, 'next'); rp(g, 'b', { kind: 'next', u: 'c' }); assert.equal(reg.waitingOn(g)[0], 'c');
});
test('HB11, HB12: J Q K trên tay là 10, 15, 20; chơi một mình có hai lần rút lại', () => {
  assert.deepEqual([c(S, 1), c(S, 11), c(S, 12), c(S, 13), 52].map(reg.power), [1, 10, 15, 20, 0]);
  const g = re({ a: [c(D, 2)] }, c(C, 13));
  rp(g, 'a', { kind: 'yield' }); assert.equal(g.phase, 'suffer'); rp(g, 'a', { kind: 'refill' }); assert.equal(g.hands.a.length, 8); assert.equal(g.jokers, 1);
  rp(g, 'a', { kind: 'pay', cards: reg.cheapest(g.hands.a, 20) }); assert.throws(() => rp(g, 'a', { kind: 'yield' }), /nhường/, 'không nhường hai lượt liền');
  Object.assign(g, { enemy: c(C, 13), castle: [], dmg: 30, plays: [], phase: 'play', hands: { a: [c(H, 10)] } });
  rp(g, 'a', { kind: 'play', cards: [c(H, 10)] }); assert.match(reg.end(g).text, /bạc/);
});

// ---------- cả bảy trò ----------
const RUN = [['trio', 3], ['trio', 6, { mode: 'spicy' }], ['trio', 4, { rules: { teams: true } }], ['trio', 6, { mode: 'spicy', rules: { teams: true } }], ['skull', 3], ['skull', 6], ['wine', 3], ['wine', 8, { rules: { cheese: true } }], ['spy', 2],
  ['rats', 2], ['rats', 2, { mode: 'random', rules: { draw3: true, traitor: true } }], ['rats', 2, { mode: 'princess', rules: { fast: true } }], ['cuttle', 2], ['cuttle', 2, { rules: { rnd4: true, slow9: true } }], ['regicide', 1], ['regicide', 2], ['regicide', 3], ['regicide', 4]];
for (const [kind, n, opts = {}] of RUN) {
  test(`bot chơi hết ván: ${kind} ${n} người ${JSON.stringify(opts)}`, () => {
    for (let s = 1; s <= 8; s++) {
      const rng = seeded(s * 97), seats = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].slice(0, n);
      let g = createGame({ seats, kind, opts, rng }), k = 0;
      while (g.phase === 'play') {
        assert.ok(++k < (s === 8 ? 60000 : 3000), 'ván quá dài'); // s = 8: nobody plays, the clock moves at random
        g = JSON.parse(JSON.stringify(g)); // rooms store the state as JSON
        const p = publicFor(g), u = p.waiting[0];
        assert.ok(u, 'phải có người đi');
        if (s === 8) { g = timeout(g, rng); continue; }
        const act = think(kind, privateFor(g, u).view, p, u, ['easy', 'normal', 'hard'][s % 3], rng);
        g = submit(g, u, act, rng);
      }
      assert.equal(typeof g.result.text, 'string');
      assert.equal(new Set([...g.result.winners, ...g.result.losers]).size, g.result.text.startsWith('Hòa') ? 0 : n);
    }
  });
}
