// The nine games of the second set: CR, DH, SA, VN, CC, LC, BH, RP, XS in docs/fun-rules.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as fox from '../js/games/tay/fox.js';
import * as par from '../js/games/tay/parade.js';
import * as saf from '../js/games/tay/safari.js';
import * as sec from '../js/games/tay/second.js';
import * as nin from '../js/games/tay/ninety.js';
import * as fl from '../js/games/tay/flags.js';
import * as hag from '../js/games/tay/haggis.js';
import * as ti from '../js/games/tay/tichu.js';
import * as ru from '../js/games/tay/rummi.js';
import { mk, S, C, D, H } from '../js/games/tay/lib.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const R = () => seeded(7);

// ---------- Cáo trong rừng ----------
const fc = fox.card;
test('CR1, CR2: chia 13 lá, một lá chủ, 6 lá rút', () => {
  const g = fox.create(['a', 'b'], {}, R());
  assert.deepEqual([g.hands.a.length, g.hands.b.length, g.deck.length], [13, 13, 6]); assert.equal(fox.waitingOn(g)[0], 'a');
});
test('CR3, CR4: theo chất; gặp Quốc vương phải ra số 1 hoặc lá lớn nhất', () => {
  const h = [fc(0, 1), fc(0, 4), fc(0, 8), fc(1, 9)];
  assert.deepEqual(fox.legal(h, fc(0, 5)), h.slice(0, 3)); assert.deepEqual(fox.legal(h, fc(0, 11)), [fc(0, 1), fc(0, 8)]); assert.deepEqual(fox.legal(h, fc(2, 5)), h);
});
test('CR5: chất chủ thắng, một Phù thủy tính như chất chủ, hai Phù thủy thì thôi', () => {
  assert.equal(fox.winner(fc(0, 11), fc(2, 2), 2), 1); assert.equal(fox.winner(fc(0, 5), fc(1, 11), 2), 0); assert.equal(fox.winner(fc(0, 5), fc(0, 6), 2), 1);
  assert.equal(fox.winner(fc(0, 11), fc(1, 9), 2), 1); assert.equal(fox.winner(fc(0, 9), fc(2, 8), 2), 0); assert.equal(fox.winner(fc(0, 9), fc(2, 10), 2), 1);
  assert.equal(fox.winner(fc(0, 9), fc(1, 9), 2), 0); assert.equal(fox.winner(fc(0, 9), fc(2, 9), 2), 1);
});
test('CR6: Thiên nga thua thì đánh trước, Cáo đổi lá chủ, Tiều phu rút rồi úp, Kho báu 1 điểm', () => {
  const g = Object.assign(fox.create(['a', 'b'], {}, R()), { hands: { a: [fc(0, 3), fc(0, 7), fc(1, 2)], b: [fc(0, 1), fc(0, 5), fc(0, 8)] }, decree: fc(2, 4), deck: [fc(2, 9)] });
  fox.apply(g, 'a', { kind: 'play', c: fc(0, 3) }, R()); assert.equal(fox.waitingOn(g)[0], 'a');
  fox.apply(g, 'a', { kind: 'swap', c: fc(1, 2) }, R()); assert.equal(g.decree, fc(1, 2)); assert.ok(g.hands.a.includes(fc(2, 4)));
  fox.apply(g, 'b', { kind: 'play', c: fc(0, 1) }, R()); assert.equal(g.won.a, 1); assert.equal(fox.waitingOn(g)[0], 'b');
  fox.apply(g, 'b', { kind: 'play', c: fc(0, 5) }, R()); assert.ok(g.hands.b.includes(fc(2, 9)));
  fox.apply(g, 'b', { kind: 'bury', c: fc(2, 9) }, R()); assert.deepEqual(g.deck, [fc(2, 9)]);
  fox.apply(g, 'a', { kind: 'play', c: fc(0, 7) }, R()); assert.equal(g.gold.a, 1); assert.equal(g.won.a, 2);
});
test('CR7: điểm theo số lượt thắng', () => assert.deepEqual([0, 3, 4, 5, 6, 7, 9, 10, 13].map(fox.trickPoints), [6, 6, 1, 2, 3, 6, 6, 0, 0]));

// ---------- Đoàn diễu hành ----------
const pc = par.card;
test('DH3, DH4: ví dụ trong tờ luật, đánh 3 lục', () => {
  const [red, blue, , green] = [0, 1, 2, 3], line = [pc(blue, 5), pc(green, 0), pc(green, 7), pc(red, 3), pc(blue, 7), pc(red, 1), pc(green, 4)];
  assert.deepEqual(par.taken(line, pc(green, 3)), [pc(green, 0), pc(green, 7), pc(red, 3)]);
  assert.equal(par.taken(line, pc(red, 8)).length, 0); assert.deepEqual(par.taken(line, pc(red, 0)), [pc(green, 0), pc(red, 3), pc(red, 1)]);
});
test('DH7: điểm của ba người trong tờ luật là 35, 27, 31', () => {
  const p = (o) => Object.entries(o).flatMap(([k, ns]) => ns.map((n) => pc(Number(k), n))); // đỏ 0, lam 1, tím 2, lục 3, xám 4, cam 5
  const s = par.scoreAll({ alice: p({ 0: [10, 8, 3], 1: [9, 7, 6, 5, 0], 2: [0], 3: [4, 2], 4: [7, 4, 0] }), hat: p({ 0: [1, 0], 1: [8], 2: [8, 7, 5, 3], 4: [9, 8, 1], 5: [10, 1] }), cat: p({ 0: [7, 6, 5, 2], 1: [4, 3], 2: [2, 1], 3: [9, 8, 7, 6], 4: [10], 5: [3, 2, 0] }) });
  assert.deepEqual([s.alice.total, s.hat.total, s.cat.total], [35, 27, 31]);
});
test('DH8: hai người thì phải hơn 2 lá mới được lật', () => {
  assert.equal(par.scoreAll({ a: [pc(0, 9), pc(0, 8)], b: [pc(0, 1)] }).a.total, 17); assert.equal(par.scoreAll({ a: [pc(0, 9), pc(0, 8)], b: [] }).a.total, 2);
});
test('DH5, DH6: đủ 6 màu thì ai cũng đánh thêm đúng một lượt, còn 4 lá', () => {
  const g = par.create(['a', 'b', 'c'], {}, R());
  g.piles.a = [0, 1, 2, 3, 4].map((k) => pc(k, 1)); g.line = [pc(5, 0), pc(5, 1), pc(5, 2), pc(5, 3), pc(5, 4), pc(5, 5)]; g.hands.a[0] = pc(5, 6); g.hands.a[1] = pc(0, 0);
  par.apply(g, 'a', { kind: 'play', c: pc(0, 0) }); assert.equal(g.left, 3); assert.equal(g.hands.a.length, 5);
  for (const u of ['b', 'c', 'a']) par.apply(g, u, { kind: 'play', c: g.hands[u][0] });
  assert.equal(g.phase, 'keep'); assert.deepEqual(['a', 'b', 'c'].map((u) => g.hands[u].length), [4, 4, 4]);
  for (const u of ['c', 'a', 'b']) par.apply(g, u, { kind: 'drop', cards: g.hands[u].slice(0, 2) });
  assert.ok(par.end(g).winners.length >= 1);
});

// ---------- Đi săn ảnh ----------
test('SA2: số lá để riêng theo số người', () => { for (const [n, k] of [[2, 14], [3, 9], [4, 7], [5, 6]]) assert.equal(saf.create(['a', 'b', 'c', 'd', 'e'].slice(0, n), {}, R()).hands.a.length, k); });
test('SA3-SA6: lấy thú nào cũng được, lá thứ sáu kết thúc vòng, lá trên cùng là giá', () => {
  const g = saf.create(['a', 'b'], { mode: 'one' }, R()), c = saf.card;
  Object.assign(g, { hands: { a: [c(4, 0), c(1, 2)], b: [c(0, 1)] }, stacks: [[c(0, 2)], [c(1, 1)], [c(2, 3)], [c(3, 5)], [1, 2, 3, 4, 5].map((n) => c(4, n))], left: [1, 1, 1, 1, 0], mine: { a: [2, 0, 2, 1, 0], b: [0, 2, 2, 1, 5] } });
  assert.throws(() => saf.apply(g, 'a', { kind: 'play', c: c(4, 0), take: 4 }, R()), /còn trên bàn/);
  saf.apply(g, 'a', { kind: 'play', c: c(4, 0), take: 3 }, R());
  assert.deepEqual(g.last.gain, { a: 4 + 6 + 10, b: 2 + 6 + 5 }); assert.deepEqual(saf.end(g).winners, ['a']);
});

// ---------- Về nhì mới thắng ----------
const sc = sec.card, tb = (...cs) => cs.map((c, i) => ({ u: 'abcde'[i], c }));
test('VN3, VN4: các ví dụ trong tờ luật', () => {
  assert.equal(sec.winner(tb(sc(0, 4), sc(0, 7), sc(0, 9), sc(2, 8))).u, 'b'); assert.equal(sec.winner(tb(sc(0, 4), sc(1, 7), sc(2, 9), sc(3, 8))).u, 'a');
  assert.equal(sec.winner(tb(sc(0, 4), sc(0, 7), sc(0, 9), 49)).u, 'c'); assert.equal(sec.winner(tb(49, sc(0, 7), sc(0, 9), sc(0, 4))).u, 'c');
  assert.deepEqual(sec.legal([sc(0, 1), sc(1, 2), 48], tb(sc(0, 4))), [sc(0, 1), 48]); assert.equal(sec.legal([sc(0, 1), sc(1, 2)], tb(49)).length, 2);
});
test('VN2: ba người bỏ các lá -2, -1, 9', () => { const g = sec.create(['a', 'b', 'c'], {}, R()); assert.ok(Object.values(g.hands).flat().every((c) => ![-2, -1, 9].includes(sec.num(c)))); assert.equal(g.hands.a.length, 12); });
test('VN6: trùng số thì bỏ từng cặp', () => {
  const v = (p, a) => sec.merge(p, a).map(sec.num);
  assert.deepEqual(v([sc(1, 7)], [sc(0, 7), sc(2, 3)]), [3]); assert.deepEqual(v([], [sc(0, 7), sc(1, 7)]), []); assert.deepEqual(v([], [sc(0, 7), sc(1, 7), sc(2, 7)]), [7]); assert.deepEqual(v([sc(0, -3)], [sc(1, 3)]), [-3, 3]);
});
test('VN8, VN9: quá 40 điểm thì không thắng, bằng nhau thì cả hai mất phần', () => {
  assert.deepEqual(sec.champions({ a: 45, b: 38, c: 40 }, 40), ['c']); assert.deepEqual(sec.champions({ a: 45, b: 38, c: 38, d: 20 }, 40), ['d']); assert.deepEqual(sec.champions({ a: 45, b: 38, c: 38 }, 40), []); assert.deepEqual(sec.champions({ a: 45, b: 48, c: 41 }, 40), ['b']);
});

// ---------- Chín mươi chín ----------
const c = (s, v) => mk(v === 14 ? 1 : v, s);
test('CC2: chất của lá cược là số lượt', () => { assert.equal(nin.bidOf([c(C, 6), c(C, 7), c(C, 8)]), 9); assert.equal(nin.bidOf([c(H, 6), c(S, 7), c(D, 8)]), 3); });
test('CC6-CC8: điểm cược 30, 20, 10, thưởng ngửa cược, chất chủ ván sau', () => {
  const b = (n) => ({ 0: [c(D, 6), c(D, 7), c(D, 8)], 3: [c(C, 6), c(D, 7), c(D, 8)], 6: [c(C, 6), c(C, 7), c(D, 8)], 9: [c(C, 6), c(C, 7), c(C, 8)] }[n]);
  let r = nin.settle(['a', 'b', 'c'], { a: 3, b: 6, c: 0 }, { a: b(3), b: b(6), c: b(0) }, null); assert.deepEqual(r.gain, { a: 13, b: 16, c: 10 }); assert.equal(r.trump, C);
  r = nin.settle(['a', 'b', 'c'], { a: 9, b: 0, c: 0 }, { a: b(9), b: b(3), c: b(3) }, { u: 'a', kind: 'reveal' }); assert.deepEqual(r.gain, { a: 99, b: 0, c: 0 }); assert.equal(r.trump, S);
  r = nin.settle(['a', 'b', 'c'], { a: 4, b: 5, c: 0 }, { a: b(3), b: b(3), c: b(0) }, { u: 'a', kind: 'declare' }); assert.deepEqual(r.gain, { a: 4, b: 35, c: 60 });
  r = nin.settle(['a', 'b', 'c', 'd'], { a: 10, b: 0, c: 0, d: 0 }, { a: b(0), b: b(0), c: b(0), d: b(0) }, null); assert.deepEqual(r.gain, { a: 10, b: 0, c: 0, d: 0 }); assert.equal(r.trump, null);
});
test('CC4: ngửa cả bài đè ngửa cược, cùng loại thì người gần bên trái người chia', () => {
  const g = nin.create(['a', 'b', 'c'], {}, R()), bid = (u, offer) => nin.apply(g, u, { kind: 'bid', cards: g.hands[u].slice(0, 3), offer }, R());
  bid('b', 'declare'); bid('c', 'reveal'); bid('a', 'declare'); assert.deepEqual(g.prem, { u: 'c', kind: 'reveal' }); assert.equal(nin.view(g, 'a').prem.hand.length, 9); assert.equal(nin.view(g, 'a').bid.length, 3);
});

// ---------- Chín lá cờ ----------
const q = fl.card, none = [];
test('LC5, LC6: thứ hạng đội hình', () => {
  const k = (...cs) => fl.best(cs, 3, none);
  assert.deepEqual([k(q(0, 4), q(0, 5), q(0, 3)), k(q(0, 8), q(1, 8), q(2, 8)), k(q(1, 2), q(1, 7), q(1, 4)), k(q(2, 4), q(0, 6), q(3, 5)), k(q(2, 5), q(1, 5), q(3, 3))], [[4, 12], [3, 24], [2, 13], [1, 15], [0, 13]]);
});
test('LC5: lá thay thế và Bùn lầy, Sương mù', () => {
  assert.deepEqual(fl.best([q(0, 8), 60, q(0, 10)], 3, none), [4, 27]); assert.deepEqual(fl.best([62, q(1, 8), q(2, 8)], 3, none), [3, 24]); assert.deepEqual(fl.best([63, q(1, 4), q(1, 5)], 3, none), [4, 12]);
  assert.deepEqual(fl.best([q(0, 4), q(0, 5), q(0, 3), q(0, 6)], 4, none), [4, 18]); assert.deepEqual(fl.best([q(0, 4), q(0, 5), q(0, 3)], 3, none, true), [0, 12]);
});
const war = (extra = {}, opts = {}) => Object.assign(fl.create(['a', 'b'], opts, R()), extra);
test('LC7: ba ví dụ chiếm cờ trong tờ luật', () => {
  const g = war(), put = (f, a, b) => { g.flags[f].side = { a, b }; };
  put(0, [q(0, 4), q(0, 5), q(0, 3)], [q(2, 8), q(0, 8), q(3, 8)]); put(1, [q(2, 2), q(0, 2), q(3, 2)], [q(0, 7), q(3, 6)]);
  put(2, [q(5, 4), q(5, 5), q(5, 3)], [q(4, 8)]); assert.ok(fl.provable(g, 'a', 0)); assert.ok(fl.provable(g, 'a', 1)); assert.equal(fl.provable(g, 'a', 2), false);
  put(3, [q(4, 7)], [q(4, 10)]); assert.ok(fl.provable(g, 'a', 2));
});
test('LC8: bằng nhau thì người đủ lá trước được cờ', () => {
  const g = war(); g.flags[0].side = { a: [q(2, 7), q(4, 2), q(3, 1)], b: [q(2, 3), q(4, 3), q(3, 4)] };
  g.flags[0].first = 'b'; assert.equal(fl.provable(g, 'a', 0), false); g.flags[0].first = 'a'; assert.ok(fl.provable(g, 'a', 0));
});
test('LC4, LC11: ba cờ liền nhau thì thắng ngay', () => {
  const g = war({ hands: { a: [q(0, 10)], b: [q(5, 1)] } }); g.flags[3].owner = g.flags[4].owner = 'a'; g.flags[5].side.a = [q(0, 9), q(0, 8)];
  fl.apply(g, 'a', { kind: 'play', c: q(0, 10), f: 5 }); assert.deepEqual(fl.end(g).winners, ['a']);
});
test('LC9, LC10: mưu kế không quá đối thủ một lá, mỗi bên một tướng', () => {
  const g = war({ hands: { a: [60, 61, 68, q(0, 1)], b: [q(5, 1), 64, 67] } }, { mode: 'tactics' }); g.flags[1].side.b = [q(3, 3), q(3, 4)]; g.flags[1].side.a = [q(1, 1)];
  fl.apply(g, 'a', { kind: 'play', c: 60, f: 0 }); assert.equal(g.phase, 'draw'); assert.throws(() => fl.apply(g, 'a', { kind: 'play', c: q(0, 1), f: 0 })); fl.apply(g, 'a', { kind: 'draw', from: 'troop' });
  assert.equal(fl.tacticOk(g, 'a', 68), false); fl.apply(g, 'b', { kind: 'play', c: 64, f: 1 }); fl.apply(g, 'b', { kind: 'draw', from: 'troop' }); assert.ok(g.flags[1].fog);
  assert.equal(fl.tacticOk(g, 'a', 61), false); fl.apply(g, 'a', { kind: 'play', c: 68, from: 1, x: q(3, 4) }); assert.deepEqual(g.flags[1].side.b, [q(3, 3)]); assert.deepEqual(g.lost, [q(3, 4)]);
});
test('LC10: Trinh sát, Điều quân, Phản bội', () => {
  const g = war({ hands: { a: [66, q(0, 1), q(0, 2)], b: [67, 69, q(5, 1)] }, used: { a: [], b: [] } }, { mode: 'tactics' }); g.flags[2].side = { a: [q(1, 9)], b: [q(2, 2)] };
  fl.apply(g, 'a', { kind: 'play', c: 66, from: ['troop', 'tactic', 'troop'] }); assert.equal(g.hands.a.length, 5); fl.apply(g, 'a', { kind: 'back', cards: [q(0, 1), q(0, 2)] }); assert.equal(g.deck.at(-1), q(0, 2)); assert.equal(g.hands.a.length, 3);
  fl.apply(g, 'b', { kind: 'play', c: 67, from: 2, x: q(2, 2), to: 5 }); assert.deepEqual(g.flags[5].side.b, [q(2, 2)]); fl.apply(g, 'b', { kind: 'draw', from: 'troop' });
  g.turn = 1; g.used.a.push(65); fl.apply(g, 'b', { kind: 'play', c: 69, from: 2, x: q(1, 9), to: 5 }); assert.deepEqual(g.flags[5].side.b, [q(2, 2), q(1, 9)]);
});
test('LC12: luật chiếm cờ đầu lượt', () => {
  const g = war({ hands: { a: [q(0, 10), q(1, 1)], b: [q(5, 1), q(5, 2)] } }, { rules: { late: true } }); g.flags[5].side.a = [q(0, 9), q(0, 8)];
  fl.apply(g, 'a', { kind: 'play', c: q(0, 10), f: 5 }); assert.equal(g.flags[5].owner, null); fl.apply(g, 'b', { kind: 'play', c: q(5, 1), f: 0 }); assert.equal(g.flags[5].owner, 'a');
});

// ---------- Bom hoàng gia ----------
const hc = hag.card, one = (cs, n = 4) => hag.read(cs, n).map((x) => [x.t, x.k, x.n, x.r].join());
test('BH2: chia 17 lá, 8 lá để riêng khi hai người, 3 lá khi ba người', () => { for (const [n, k] of [[2, 8], [3, 3]]) { const g = hag.create(['a', 'b', 'c'].slice(0, n), {}, R()); assert.equal(g.hands.a.length, 17); assert.equal(g.haggis.length, k); } });
test('BH4-BH6: đọc bộ', () => {
  const [J, Q, K] = [45, 46, 47];
  assert.deepEqual(one([hc(0, 3), hc(0, 4), hc(0, 5)]), ['run,1,3,5']); assert.deepEqual(one([hc(0, 4), hc(1, 4)]), ['set,2,1,4']); assert.deepEqual(one([hc(0, 4), hc(1, 4), hc(0, 5), hc(1, 5)]), ['run,2,2,5']);
  assert.deepEqual(one([hc(0, 2), hc(0, 3), J, hc(0, 5)]), ['run,1,4,5']); assert.deepEqual(one([hc(0, 4), hc(1, 5)]), []); assert.deepEqual(one([hc(0, 4), hc(1, 5), hc(2, 6)]), []);
  assert.deepEqual([one([J, Q]), one([J, K]), one([Q, K]), one([J, Q, K])], [['bomb,1,1,2'], ['bomb,1,1,3'], ['bomb,1,1,4'], ['bomb,1,1,5']]);
  assert.deepEqual([one([3, 5, 7, 9].map((r) => hc(1, r))), one([3, 5, 7, 9].map((r, i) => hc(i, r))), one([hc(0, 3), hc(0, 5), hc(1, 7), hc(2, 9)])], [['bomb,1,1,6'], ['bomb,1,1,1'], []]);
  assert.ok(one([hc(0, 6), hc(0, 7), K]).includes('run,1,3,8')); assert.ok(one([hc(0, 6), J, K]).includes('set,3,1,6'));
});
test('BH7, BH8: bom chặn mọi bộ, nhưng bài trong lượt về tay đối thủ', () => {
  const g = Object.assign(hag.create(['a', 'b'], {}, R()), { hands: { a: [hc(0, 2), hc(1, 2), hc(0, 9), 47], b: [48, 49, hc(2, 3)] } }), ap = (u, x) => hag.apply(g, u, x, R());
  ap('a', { kind: 'play', cards: [hc(0, 2), hc(1, 2)] }); assert.throws(() => ap('b', { kind: 'play', cards: [hc(2, 3)] }), /cùng kiểu/); ap('b', { kind: 'play', cards: [48, 49] }); ap('a', { kind: 'pass' });
  assert.equal(g.won.a.length, 4); assert.equal(hag.waitingOn(g)[0], 'b');
});
test('BH3, BH9-BH12: cược, hết bài trước được 5 điểm mỗi lá còn lại', () => {
  const g = Object.assign(hag.create(['a', 'b'], {}, R()), { hands: { a: [hc(0, 9)], b: [hc(1, 3), 50] }, haggis: [hc(3, 7)] });
  hag.apply(g, 'a', { kind: 'bet', n: 30 }, R()); assert.throws(() => hag.apply(g, 'a', { kind: 'bet', n: 5 }, R())); hag.apply(g, 'a', { kind: 'play', cards: [hc(0, 9)] }, R());
  assert.deepEqual(g.last.part.a, { left: 10, cards: 1 + 1 + 5 + 1, bet: 30 }); assert.equal(g.scores.b, 0); assert.equal(g.no, 2);
});
test('BH9, BH13: ba người chơi tới khi hai người hết bài', () => {
  const g = Object.assign(hag.create(['a', 'b', 'c'], {}, R()), { hands: { a: [hc(0, 7)], b: [hc(1, 8), hc(1, 2)], c: [hc(2, 9), hc(2, 4), hc(2, 5)] }, haggis: [], bets: { a: 0, b: 5, c: 0 } }), ap = (u, x) => hag.apply(g, u, x, R());
  ap('a', { kind: 'play', cards: [hc(0, 7)] }); assert.equal(g.left.a, 3); ap('b', { kind: 'pass' }); ap('c', { kind: 'pass' }); assert.deepEqual(g.won.a, [hc(0, 7)]); assert.equal(hag.waitingOn(g)[0], 'b');
  ap('b', { kind: 'play', cards: [hc(1, 2)] }); ap('c', { kind: 'pass' }); ap('b', { kind: 'play', cards: [hc(1, 8)] });
  assert.deepEqual(g.last.part, { a: { left: 15, cards: 1 + 2, bet: 5 }, b: { left: 15, cards: 0, bet: 0 }, c: { left: 0, cards: 0, bet: 5 } });
});

// ---------- Rồng Phượng ----------
const tr = (cs) => { const x = ti.read(cs); return x && [x.t, x.n, x.r].join(); }, { BIRD, DOG, PHX, DRG } = ti;
test('RP5-RP9: đọc bộ, Phượng thay một lá, Chim Sẻ là số 1', () => {
  assert.deepEqual([tr([c(S, 8), c(H, 8)]), tr([c(S, 8), PHX]), tr([c(S, 2), c(C, 2), c(D, 2)]), tr([c(S, 5), c(C, 5), c(D, 5), c(S, 9), c(C, 9)]), tr([c(S, 5), c(C, 5), PHX, c(S, 9), c(C, 9)]), tr([c(S, 5), c(C, 5), c(D, 5), PHX, c(C, 9)])], ['two,2,8', 'two,2,8', 'three,3,2', 'full,5,5', 'full,5,9', 'full,5,5']);
  assert.deepEqual([tr([c(S, 11), c(C, 11), c(D, 12), c(S, 12)]), tr([c(S, 11), PHX, c(D, 12), c(S, 12)]), tr([c(S, 3), c(C, 3), c(D, 5), c(S, 5)]), tr([c(S, 4), c(C, 5), c(D, 6), c(S, 7), c(C, 8)]), tr([BIRD, c(C, 2), c(D, 3), c(S, 4), c(C, 5)]), tr([c(S, 4), c(C, 5), PHX, c(S, 7), c(C, 8)])], ['pairs,4,12', 'pairs,4,12', null, 'run,5,8', 'run,5,5', 'run,5,8']);
  assert.deepEqual([tr([S, C, D, H].map((s) => c(s, 7))), tr([4, 5, 6, 7, 8].map((v) => c(S, v))), tr([4, 5, 6, 7].map((v) => c(S, v)).concat(PHX)), tr([c(S, 3), c(C, 3), c(D, 3), c(H, 3), PHX]), tr([BIRD, PHX]), tr([DRG, PHX]), tr([c(S, 11), c(C, 12), c(D, 13), c(S, 14), PHX])], ['bomb,4,7', 'bomb,5,8', 'run,5,8', null, null, null, 'run,5,14']);
});
test('RP8, RP9: Phượng lẻ hơn nửa bậc, thua Rồng; bom dài thắng bom ngắn', () => {
  const t = ti.onto([c(S, 14)]); assert.ok(ti.beats(ti.onto([PHX], t), t)); assert.equal(ti.beats(ti.onto([PHX], ti.read([DRG])), ti.read([DRG])), false); assert.equal(ti.onto([PHX]).r, 1.5);
  assert.ok(ti.beats(ti.read([c(S, 9)]), ti.onto([PHX], ti.read([c(S, 8)])))); assert.ok(ti.beats(ti.read([2, 3, 4, 5, 6].map((v) => c(S, v))), ti.read([S, C, D, H].map((s) => c(s, 14))))); assert.ok(ti.beats(ti.read([S, C, D, H].map((s) => c(s, 2))), ti.read([DRG])));
});
const tg = (hands, extra = {}) => Object.assign(ti.create(['a', 'b', 'c', 'd'], {}, R()), { hands, phase: 'play', turn: 0, call: { a: false, b: false, c: false, d: false }, rest: { a: [], b: [], c: [], d: [] } }, extra), ta = (g, u, x) => ti.apply(g, u, x, R());
test('RP2, RP3: 8 lá, rồi 14 lá, mỗi người đưa 3 lá', () => {
  const g = ti.create(['a', 'b', 'c', 'd'], {}, R()); assert.equal(g.hands.a.length, 8); for (const u of 'abcd') ta(g, u, { kind: 'grand', yes: u === 'b' });
  assert.equal(g.hands.a.length, 14); const pass = g.hands.a.slice(0, 3); for (const u of 'abcd') ta(g, u, { kind: 'give', cards: g.hands[u].slice(0, 3) });
  assert.deepEqual(['b', 'c', 'd'].map((u) => g.got[u].find((e) => e.u === 'a').c), pass); assert.ok(g.hands[ti.waitingOn(g)[0]].includes(BIRD)); assert.equal(new Set(Object.values(g.hands).flat()).size, 56);
});
test('RP7: Chó nhường lượt cho đồng đội, đồng đội hết bài thì người kế', () => {
  let g = tg({ a: [DOG, c(S, 3)], b: [c(S, 4)], c: [c(S, 5)], d: [c(S, 6)] }); ta(g, 'a', { kind: 'play', cards: [DOG] }); assert.equal(ti.waitingOn(g)[0], 'c');
  g = tg({ a: [DOG, c(S, 3)], b: [c(S, 4)], c: [], d: [c(S, 6)] }, { out: ['c'] }); ta(g, 'a', { kind: 'play', cards: [DOG] }); assert.equal(ti.waitingOn(g)[0], 'd');
});
test('RP10: phải làm theo điều ước khi đánh được', () => {
  const g = tg({ a: [BIRD, c(S, 3)], b: [c(S, 8), c(S, 9), c(H, 2)], c: [c(S, 5)], d: [c(D, 8), c(D, 8 + 1)] }); ta(g, 'a', { kind: 'play', cards: [BIRD], wish: 8 });
  assert.throws(() => ta(g, 'b', { kind: 'pass' }), /điều ước/); assert.throws(() => ta(g, 'b', { kind: 'play', cards: [c(S, 9)] }), /điều ước/); ta(g, 'b', { kind: 'play', cards: [c(S, 8)] }); assert.equal(g.wish, null);
});
test('RP9: bom chen ngang ngoài lượt', () => {
  const four = [S, C, D, H].map((s) => c(s, 4)), g = tg({ a: [c(S, 13), c(S, 3)], b: [c(S, 8), c(S, 9)], c: [c(S, 5), c(S, 6)], d: [...four, c(D, 9)] }); assert.throws(() => ta(g, 'd', { kind: 'play', cards: four }), /lượt/); ta(g, 'a', { kind: 'play', cards: [c(S, 13)] });
  assert.throws(() => ta(g, 'd', { kind: 'play', cards: [c(D, 9)] }), /lượt/); ta(g, 'd', { kind: 'play', cards: four }); assert.equal(ti.waitingOn(g)[0], 'a'); for (const u of 'abc') ta(g, u, { kind: 'pass' }); assert.equal(g.won.d.length, 5); assert.equal(ti.waitingOn(g)[0], 'd');
});
test('RP11: Rồng thắng lượt thì tặng bài cho đối thủ', () => {
  const g = tg({ a: [DRG, c(S, 3)], b: [c(S, 8)], c: [c(S, 5)], d: [c(D, 9)] }); ta(g, 'a', { kind: 'play', cards: [DRG] }); for (const u of 'bcd') ta(g, u, { kind: 'pass' });
  assert.throws(() => ta(g, 'a', { kind: 'dragon', u: 'c' }), /đối thủ/); ta(g, 'a', { kind: 'dragon', u: 'b' }); assert.deepEqual(g.won.b, [DRG]); assert.equal(ti.waitingOn(g)[0], 'a');
});
test('RP12-RP15: tính điểm vòng, về nhất nhì được 200, Tichu cộng trừ 100', () => {
  let g = tg({ a: [c(S, 3)], b: [c(S, 8), c(S, 10)], c: [], d: [c(D, 9)] }, { out: ['c'], call: { a: 'small', b: false, c: 'small', d: false } }); ta(g, 'a', { kind: 'play', cards: [c(S, 3)] });
  assert.deepEqual(g.last.pts, [200, 0]); assert.deepEqual(g.last.bonus, [0, 0]); assert.deepEqual(g.score, [200, 0]);
  g = tg({ a: [c(S, 3)], b: [], c: [c(H, 13), c(H, 2)], d: [c(D, 9)] }, { out: ['b'], won: { a: [c(S, 5)], b: [c(D, 10)], c: [DRG], d: [PHX] }, turn: 3 });
  ta(g, 'd', { kind: 'play', cards: [c(D, 9)] }); // b and d are one team
  assert.deepEqual(g.last.pts, [0, 200]);
});
test('RP13: người cuối đưa bài trên tay cho đối thủ, các lượt đã ăn cho người nhất', () => {
  // d is out first, a second, b goes out now, c is last. Team a-c keeps a's 5. Team b-d: d's 10, c's tricks (Dragon 25) and c's hand (K 10) = 45.
  const g = tg({ a: [], b: [c(D, 9)], c: [c(H, 13), c(H, 2)], d: [] }, { out: ['d', 'a'], turn: 1, won: { a: [c(S, 5)], b: [], c: [DRG], d: [c(D, 10)] } });
  ta(g, 'b', { kind: 'play', cards: [c(D, 9)] }); assert.deepEqual(g.last.pts, [5, 45]);
});

// ---------- Xếp số ----------
const t = ru.tile;
test('XS2, XS3: nhóm và dãy, 1 không đi sau 13, joker', () => {
  const k = (s) => { const x = ru.check(s); return x && [x.kind, x.value].join(); };
  assert.deepEqual([k([t(0, 5), t(1, 5), t(2, 5)]), k([t(0, 5), t(0, 5, 1), t(2, 5)]), k([t(2, 3), t(2, 4), t(2, 5)]), k([t(2, 12), t(2, 13), t(2, 1)]), k([t(2, 3), t(2, 4)]), k([t(2, 3), t(1, 4), t(2, 5)]), k([t(0, 12), t(0, 13), 104]), k([t(0, 5), t(1, 5), 104])], ['group,15', null, 'run,12', null, null, null, 'run,36', 'group,15']);
  assert.deepEqual(ru.check([t(0, 7), 104, t(0, 9)]).tiles, [t(0, 7), 104, t(0, 9)]);
});
test('XS4: lần đầu đủ 30 điểm, chỉ bằng quân trên tay', () => {
  const old = [[t(0, 1), t(0, 2), t(0, 3)]], hand = [t(1, 10), t(2, 10), t(3, 10), t(0, 4), t(1, 3), t(2, 3), t(3, 3)];
  assert.match(ru.judge(old, hand, false, [...old, hand.slice(4)]), /30 điểm/); assert.equal(ru.judge(old, hand, false, [...old, hand.slice(0, 3)]).used.length, 3); assert.match(ru.judge(old, hand, false, [[...old[0], t(0, 4)], hand.slice(0, 3)]), /trên tay/);
});
test('XS5-XS7: xếp lại bàn, không được làm mất quân hay để bộ thiếu', () => {
  const run = [4, 5, 6, 7, 8].map((n) => t(1, n)), hand = [t(1, 6, 1), t(0, 2)];
  assert.equal(ru.judge([run], hand, true, [[...run.slice(0, 2), hand[0]], run.slice(2)]).used.length, 1); assert.match(ru.judge([run], hand, true, [run.slice(0, 4)]), /còn đủ/); assert.match(ru.judge([run], hand, true, [run]), /ít nhất một/); assert.match(ru.judge([run], hand, true, [run, [hand[1]]]), /chưa hợp lệ/); assert.match(ru.judge([run], hand, true, [run, [t(3, 1)]]), /không có quân/);
});
test('XS8-XS10: rút là hết lượt, hết quân thì ăn điểm còn lại, joker 30', () => {
  const g = ru.create(['a', 'b'], {}, R()); g.hands = { a: [t(0, 11), t(1, 11), t(2, 11)], b: [104, t(0, 7)] }; ru.apply(g, 'a', { kind: 'lay', table: [g.hands.a] }, R()); assert.deepEqual(g.scores, { a: 37, b: -37 }); assert.deepEqual(ru.end(g).winners, ['a']);
  const e = ru.create(['a', 'b'], {}, R()); e.pool = []; e.hands = { a: [t(0, 9)], b: [t(0, 7)] }; ru.apply(e, 'a', { kind: 'draw' }, R()); ru.apply(e, 'b', { kind: 'draw' }, R()); assert.deepEqual(e.scores, { a: -2, b: 2 });
});

// ---------- cả chín trò ----------
const RUN = [['fox', 2], ['fox', 2, { mode: 'm35' }], ['parade', 2], ['parade', 6], ['safari', 2], ['safari', 5, { mode: 'long' }], ['second', 3], ['second', 5, { mode: 'm25' }], ['ninety', 3], ['ninety', 4, { mode: 'm200' }], ['flags', 2], ['flags', 2, { mode: 'tactics' }], ['flags', 2, { mode: 'tactics', rules: { late: true } }],
  ['haggis', 2], ['haggis', 3], ['haggis', 3, { rules: { flat: true } }], ['tichu', 4], ['tichu', 4, { mode: 'm500' }], ['rummi', 2], ['rummi', 4, { mode: 'full' }]];
for (const [kind, n, opts = {}] of RUN) {
  test(`bot chơi hết ván: ${kind} ${n} người ${JSON.stringify(opts)}`, () => {
    for (let s = 1; s <= 6; s++) {
      const rng = seeded(s * 97), seats = ['a', 'b', 'c', 'd', 'e', 'f'].slice(0, n);
      let g = createGame({ seats, kind, opts, rng }), k = 0;
      while (g.phase === 'play') {
        assert.ok(++k < 20000, 'ván quá dài');
        g = JSON.parse(JSON.stringify(g)); // rooms store the state as JSON
        const p = publicFor(g), u = p.waiting[0];
        assert.ok(u, 'phải có người đi');
        if (s === 6) { g = timeout(g, rng); continue; } // nobody plays, the clock moves
        g = submit(g, u, think(kind, privateFor(g, u).view, p, u, ['easy', 'normal', 'hard'][s % 3], rng), rng);
      }
      assert.equal(typeof g.result.text, 'string');
      assert.equal(new Set([...g.result.winners, ...g.result.losers]).size, g.result.text.startsWith('Hòa') ? 0 : n);
    }
  });
}
