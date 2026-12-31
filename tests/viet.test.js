// Cờ Toán, Cờ Mặt Trời, Cờ Đông Sơn and chess "Giữ cao điểm": positions worked out by hand from the written rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/board/maths.js';
import * as S from '../js/games/board/sun.js';
import * as D from '../js/games/board/dongson.js';
import * as C from '../js/games/board/chess.js';
import { createGame, submit, privateFor, publicFor } from '../js/games/board/engine.js';
import { think } from '../js/games/board/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const keys = (m) => [...m.keys()].sort();
const to = (E, g, from, s = 0) => E.moves(g, s).filter((m) => m.from === from).map((m) => m.to).sort((a, b) => a - b);

// ---------- Cờ Toán ----------
const N9 = Array(11).fill('9');
const board = (at, W = 9, H = 11) => Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => at[`${x},${y}`] ?? '1').join(''));
const ZERO = { '4,1': 'a', '4,9': 'A' };
test('Cờ Toán: xếp quân 1 tới 9 từ trái sang, quân 0 đứng trước quân 5', () => {
  const g = M.create();
  assert.deepEqual(g.cells.slice(90).map((c) => c.n), [1, 2, 3, 4, 5, 6, 7, 8, 9]); assert.deepEqual(g.cells.slice(0, 9).map((c) => c.n), [9, 8, 7, 6, 5, 4, 3, 2, 1]);
  assert.deepEqual([g.cells[85], g.cells[13]], [{ s: 0, n: 0 }, { s: 1, n: 0 }]); assert.equal(g.cells.filter(Boolean).length, 20);
  assert.equal(to(M, g, 85).length, 0, 'quân 0 không đi');
});
test('Cờ Toán: các phép tính trong bài viết', () => {
  const g = M.create();
  assert.deepEqual(keys(M.sums(8, 5, g)), [1, 3], '13 lấy 3, 8-5=3, 40 không dùng, 8:5=1 dư 3');
  assert.deepEqual(keys(M.sums(7, 5, g)), [1, 2, 5]); assert.deepEqual(keys(M.sums(2, 4, g)), [6, 8]);
  assert.deepEqual(keys(M.sums(2, 4, { ...g, small: true })), [2, 6, 8]); assert.deepEqual(keys(M.sums(7, 5, { ...g, units: false })), [1, 2]);
  assert.deepEqual(keys(M.sums(9, 5, { ...g, rem: false })), [1, 4, 5]); assert.deepEqual(keys(M.sums(9, 5, g)), [1, 4, 5]);
  assert.deepEqual(keys(M.sums(6, 0, g)), [6], 'quân 0 vẫn làm bạn tính được');
});
test('Cờ Toán: đi tối đa bằng số của mình, không nhảy qua', () => {
  const g = M.parse(board({ ...ZERO, '0,5': 'D', '2,5': 'b' }));
  assert.deepEqual(to(M, g, 45), [18, 21, 27, 29, 36, 37, 46, 54, 55, 63, 65, 72, 75].filter((i) => i !== 21 && i !== 75).concat([21, 75]).sort((a, b) => a - b));
});
test('Cờ Toán: ăn quân nhờ quân bạn đứng sát, đường phải trống', () => {
  const at = { ...ZERO, '2,9': 'I', '2,8': 'F', '2,5': 'd' }, g = M.parse(board(at)), k = `${9 * 9 + 2}-${5 * 9 + 2}`;
  const r = M.apply(g, 0, k); assert.equal(r.g.got[0], 3); assert.equal(r.g.cells[47].n, 8); assert.equal(r.g.cells[74].n, 5, 'quân ở giữa đứng yên'); assert.match(r.text, /8 \+ 5 = 13, lấy 3/);
  assert.ok(!M.moves(M.parse(board({ ...at, '2,6': 'b' })), 0).some((m) => m.key === k), 'có quân cản');
  assert.ok(!M.moves(M.parse(board({ ...at, '2,5': '1', '2,4': 'd' })), 0).some((m) => m.cap && m.from === 83), 'cách 4 ô thì không có phép nào ra 4');
  assert.ok(!M.moves(g, 0).some((m) => m.from === 74 && m.to === 47), 'một mình thì không ăn được');
});
test('Cờ Toán: bắt quân 0 thắng, đủ điểm thắng, hết 300 nước so điểm', () => {
  const g = M.parse(board({ '4,9': 'A', '2,9': 'I', '2,8': 'F', '2,5': 'a', '8,0': 'j' }));
  assert.deepEqual(M.end(M.apply(g, 0, '83-47').g), { winner: 0, reason: 'zero' });
  const p = { ...M.parse(board({ ...ZERO, '2,9': 'I', '2,8': 'F', '2,5': 'd' })), goal: 10, got: [7, 0] };
  assert.deepEqual(M.end(M.apply(p, 0, '83-47').g), { winner: 0, reason: 'enough' });
  assert.deepEqual(M.end({ ...M.create(), ply: 300, got: [4, 9] }), { winner: 1, reason: 'count' }); assert.equal(M.end({ ...M.create(), ply: 300 }).winner, null);
});

// ---------- Cờ Mặt Trời ----------
test('Mặt Trời: xếp quân, đi đúng số chấm, nhảy qua đầu', () => {
  const g = S.create();
  assert.deepEqual(g.cells.slice(35).map((c) => c.n), [1, 2, 3, 4, 3, 2, 1, 4, 3, 2, 0, 2, 3, 4]);
  assert.deepEqual(to(S, g, 38), [10, 14 - 4 + 4].filter((x) => x === 10), 'quân 4 chấm chỉ đi thẳng 4 ô, ăn được quân ở d6');
  assert.deepEqual(to(S, g, 45), [], 'Mặt Trời bị quân nhà vây kín');
  const o = S.parse(['s6', '7', '7', '3B3', '7', '7', '6S']);
  assert.deepEqual(to(S, o, 24), [8, 10, 12, 22, 26, 36, 38, 40]);
});
test('Mặt Trời: mất Mặt Trời là thua, hết nước thì đếm chấm', () => {
  const g = S.parse(['s6', '7', 'B6', '7', '7', '7', '6S']), r = S.apply(g, 0, '14-0');
  assert.deepEqual(S.end(r.g), { winner: 0, reason: 'sun' });
  assert.deepEqual(S.end({ ...S.parse(['s6', '7', 'b6', '7', 'D6', '7', '6S']), ply: S.LIMIT }), { winner: 0, reason: 'count' });
  assert.equal(S.apply(S.parse(['s6', '7', '7', '7', '7', 'C6', '6S']), 0, '35-14').check, false); assert.equal(S.apply(S.parse(['s6', '7', '7', '7', '7', 'B6', '6S']), 0, '35-21').check, false);
  assert.equal(S.apply(S.parse(['s6', '7', '7', '7', 'B6', '7', '6S']), 0, '28-14').check, true);
});

// ---------- Cờ Đông Sơn ----------
const ds = (at, turn = 0, o = {}) => D.parse(board(at, 9, 9), turn, o), sq = (x, y) => y * 9 + x;
test('Đông Sơn: 18 quân mỗi bên, 15 nước mở đầu, cột cuối ghi là k', () => {
  const g = D.create();
  assert.equal(g.cells.filter((c) => c?.s === 0).length, 18);
  assert.equal(D.moves(g, 0).length, 5 + 4 + 6, 'năm Bộ, bốn Đinh, Thần có 6 ô chéo an toàn'); assert.equal(D.at(80), 'k1');
});
test('Đông Sơn: Đinh ăn thẳng, Bộ ăn chéo', () => {
  const g = ds({ '0,8': 'T', '8,1': 't', '2,5': 'D', '2,4': 'b', '6,5': 'B', '6,4': 'b', '7,4': 'b', '5,4': '1' });
  assert.deepEqual(to(D, g, sq(2, 5)), [sq(2, 4)]); assert.deepEqual(to(D, g, sq(6, 5)), [sq(7, 4)], 'trước mặt bị chặn, chỉ ăn chéo');
});
test('Đông Sơn: Voi, Gà, Ngựa nhảy qua quân khác, vào Cung thì không ra', () => {
  const far = { '0,8': 'T', '8,1': 't' };
  assert.deepEqual(to(D, ds({ ...far, '1,3': 'V', '2,2': 'B' }), sq(1, 3)), [sq(3, 1), sq(0, 2), sq(0, 4), sq(2, 4), sq(3, 5)].sort((a, b) => a - b));
  assert.deepEqual(to(D, ds({ ...far, '1,3': 'G', '2,3': 'B' }), sq(1, 3)), [sq(1, 1), sq(3, 3), sq(1, 5)]);
  assert.deepEqual(to(D, ds({ ...far, '3,5': 'N' }), sq(3, 5)), [sq(4, 3), sq(5, 4)], 'Ngựa trong Cung chỉ đi trong Cung');
  assert.deepEqual(to(D, ds({ ...far, '4,4': 'N' }), 40), [], 'Ngựa ở ô Tâm là đứng yên luôn');
  assert.equal(D.attacked(ds({ ...far, '3,5': 'V' }).cells, sq(1, 3), 0), false, 'trong Cung không chiếu ra ngoài'); assert.equal(D.attacked(ds({ ...far, '3,5': 'V' }).cells, sq(4, 4), 0), true);
  assert.equal(D.attacked(ds({ ...far, '2,6': 'V' }).cells, sq(4, 4), 0), true, 'ngoài Cung vẫn chiếu vào trong');
});
test('Đông Sơn: hai Thần không được nhìn thấy nhau, không bỏ Thần bị chiếu', () => {
  const g = ds({ '0,8': 'T', '8,0': 't', '4,4': 'B', '1,8': 'D' });
  assert.ok(!D.moves(g, 0).some((m) => m.from === 40), 'Bộ đang che đường chéo giữa hai Thần');
  assert.ok(!to(D, g, sq(0, 8)).includes(sq(0, 0)), 'ô a9 bị Thần kia nhìn thấy');
});
test('Đông Sơn: phong cấp thành Voi, Ngựa hoặc Gà', () => {
  const g = ds({ '0,8': 'T', '8,3': 't', '3,1': 'D', '6,0': 'l' }), ms = D.moves(g, 0).filter((m) => m.from === sq(3, 1));
  assert.deepEqual(ms.map((m) => m.promo).sort(), ['G', 'N', 'V']); assert.equal(D.apply(g, 0, `${sq(3, 1)}-${sq(3, 0)}N`).g.cells[3].p, 'N');
});
test('Đông Sơn: hoán quân đủ ba điều kiện', () => {
  const base = { '4,8': 'T', '7,8': 'V', '1,8': 'V', '0,0': 't' }, f = { fresh: [[1, 1], [0, 0]] }, can = (at, o = f) => to(D, ds(at, 0, o), 76).includes(79);
  assert.ok(can(base)); assert.ok(!can(base, {}), 'đã đi rồi'); assert.ok(!can({ ...base, '6,8': 'G' }), 'có quân ở giữa'); assert.ok(!can({ ...base, '6,2': 'l' }), 'ô băng qua bị kiểm soát');
  const r = D.apply(ds(base, 0, f), 0, '76-79'); assert.deepEqual([r.g.cells[76].p, r.g.cells[79].p, r.cap], ['V', 'T', false]); assert.deepEqual(r.g.fresh[0], [0, 0]);
});
test('Đông Sơn: Tiến Cung cần Thần ở ô Tâm và Sính lễ không bị ăn', () => {
  const at = { '4,8': 'T', '3,5': 'V', '8,1': 't' }, go = (more) => D.end(D.apply(ds({ ...at, ...more }), 0, '76-40').g);
  assert.deepEqual(go({ '0,0': 'l' }), { winner: 0, reason: 'palace' });
  assert.notEqual(go({ '0,5': 'l' })?.reason, 'palace', 'Lạc ở a4 ăn được Voi'); assert.equal(go({ '0,5': 'l', '5,5': 'V' })?.reason, 'palace', 'còn một Sính lễ an toàn');
  assert.notEqual(go({ '3,5': 'B', '0,0': 'l' })?.reason, 'palace', 'không có Sính lễ trong Cung');
  assert.ok(!D.moves(ds({ ...at, '0,4': 'l' }), 0).some((m) => m.from === 76 && m.to === 40), 'ô Tâm bị kiểm soát thì Thần không vào được');
});
test('Đông Sơn: chiếu hết, một bên chỉ còn Thần thì hòa', () => {
  const g = ds({ '8,7': 'T', '0,0': 't', '0,1': 'd', '1,1': 'd', '7,5': 'L', '7,8': 'L' }), r = D.apply(g, 0, `${sq(7, 5)}-${sq(7, 0)}`);
  assert.equal(r.check, true); assert.deepEqual(D.end(r.g), { winner: 0, reason: 'mate' });
  const b = { '4,8': 'T', '0,1': 't', '7,7': 'L' }; assert.equal(D.end(ds(b)).reason, 'bareGod'); assert.equal(D.end(ds(b, 0, { bare: false })), null);
});

// ---------- Giữ cao điểm ----------
const keep = (fen, cards = ['B', 'B'], more = {}) => ({ ...C.parse(fen, { mode: 'keep' }), cards, used: [false, false], held: [0, 0], killKing: false, ...more });
const run = (g, ...ks) => ks.reduce((x, k) => C.apply(x, x.turn, k).g, g), ck = (g, s = g.turn) => C.moves(g, s).filter((m) => m.card).map((m) => m.key);
test('Giữ cao điểm: trụ qua đúng 2 lượt của đối thủ', () => {
  const g = run(keep('7k/p7/8/8/8/4K3/P7/8 w - -'), 'e3e4'); assert.equal(C.end(g), null);
  const a = run(g, 'a7a6'); assert.equal(C.end(a), null); const b = run(a, 'a2a3', 'a6a5'); assert.deepEqual(C.end(b), { winner: 0, reason: 'keep' });
  assert.equal(C.end(run(a, 'e4e3', 'a6a5')), null, 'ra khỏi đồi thì đếm lại'); assert.deepEqual(run(a, 'e4d5', 'a6a5').held, [2, 0], 'đi trong 4 ô vẫn tính');
});
test('Giữ cao điểm: đang bị chiếu thì phải gỡ xong mới thắng', () => {
  const g = run(keep('r6k/8/8/8/8/4K3/P7/8 w - -'), 'e3e4', 'a8b8', 'a2a3', 'b8b4'); assert.equal(C.end(g), null);
  assert.equal(C.end(run(g, 'e4d5'))?.reason, 'keep'); assert.equal(C.end(run(g, 'e4f5')), null);
});
test('Giữ cao điểm: làm bên kia hết nước đi cũng thắng', () => assert.deepEqual(C.end(run(keep('7k/8/8/6Q1/8/8/8/K7 w - -', ['N', 'N']), 'g5g6')), { winner: 0, reason: 'nomoves' }));
test('Tượng hi sinh: diệt mọi quân trên đường, kể cả quân mình, rồi mất', () => {
  const g = keep('7k/8/7p/8/5n2/8/3P4/K1B5 w - -'), r = C.apply(g, 0, 'B:c1h6');
  assert.equal(r.g.cells.filter(Boolean).length, 2, 'chỉ còn hai Vua'); assert.match(r.text, /diệt 3 quân/); assert.deepEqual(r.g.used, [true, false]); assert.equal(r.g.turn, 1);
  assert.ok(!ck(keep('7k/8/8/8/8/2K5/1B6/8 w - -')).includes('B:b2h8'), 'không chạy qua Vua mình');
  const e = '8/8/8/5k2/8/8/2B5/K7 w - -'; assert.ok(!ck(keep(e)).includes('B:c2h7')); assert.equal(C.end(C.apply(keep(e, ['B', 'B'], { killKing: true }), 0, 'B:c2h7').g).reason, 'king');
});
test('Xe bất tử: chỉ khi còn một Xe, ai ăn Xe thì bị diệt một lần', () => {
  assert.deepEqual(ck(keep('7k/8/8/8/8/8/8/K5RR w - -', ['R', 'B'])), []);
  const g = run(keep('3r3k/8/8/8/8/8/P7/K2R4 w - -', ['R', 'B']), 'R:'); assert.equal(g.turn, 1);
  const r = C.apply(g, 1, 'd8d1'); assert.equal(r.g.cells[59].p, 'R'); assert.equal(r.g.cells[59].s, 0); assert.equal(r.g.cells[3], null); assert.match(r.text, /Xe bất tử/); assert.ok(!r.g.cells[59].sh, 'chỉ một lần');
  const k = run(keep('8/8/8/8/8/8/3R2k1/K7 w - -', ['R', 'B']), 'R:', 'g2f1', 'd2e2'); assert.ok(!C.moves(k, 1).some((m) => m.key === 'f1e2'), 'Vua không tự lao vào Xe bất tử');
});
test('Mã ẩn mình: đổi chỗ với một Tốt của mình', () => {
  const g = keep('7k/8/8/P7/8/2N5/4P3/K7 w - -', ['N', 'B']); assert.deepEqual(ck(g).sort(), ['N:c3a5', 'N:c3e2']);
  const r = run(g, 'N:c3a5'); assert.deepEqual([r.cells[24].p, r.cells[42].p], ['N', 'P']); assert.deepEqual(ck(r, 0), []);
  assert.deepEqual(ck(keep('7k/8/8/P7/8/8/8/K1N5 w - -', ['N', 'B'])), [], 'Tốt không được rơi vào hàng đầu, hàng cuối');
});
test('Giữ cao điểm: lá của ai chỉ người đó thấy', () => {
  const s = createGame({ seats: ['a', 'b'], kind: 'chess', opts: { mode: 'keep' }, rng: seeded(3) });
  assert.ok(privateFor(s, 'a').board.card.name); assert.equal(publicFor(s).board.card, undefined); assert.doesNotMatch(JSON.stringify(publicFor(s)), /hi sinh|bất tử|ẩn mình/);
});

// ---------- bots ----------
for (const [kind, opts] of [['maths', {}], ['sun', {}], ['dongson', {}], ['chess', { mode: 'keep' }]]) test(`Bot đánh ${kind} tới hết ván, không sai luật`, () => {
  const rng = seeded(11);
  for (const lv of [['easy', 'medium'], ['medium', 'easy']]) {
    let s = createGame({ seats: ['a', 'b'], kind, opts, rng }), n = 0;
    while (s.phase === 'play' && n++ < 420) { const side = privateFor(s, 'a').moves.length ? 0 : 1, a = think(s, side, lv[side], rng, 25); assert.ok(a, `${kind} ${n}`); s = submit(s, s.seats[side], a, 0, rng); }
    assert.equal(s.phase, 'over', kind);
  }
});
test('Bot thấy nước thắng ngay', () => {
  const st = (kind, g) => ({ kind, opts: {}, g, phase: 'play', offer: null });
  assert.equal(think(st('sun', S.parse(['s6', '7', 'B6', '7', '7', '7', '6S'])), 0, 'medium', seeded(1)).key, '14-0');
  assert.equal(think(st('maths', M.parse(board({ '4,9': 'A', '2,9': 'I', '2,8': 'F', '2,5': 'a', '8,0': 'j' }))), 0, 'medium', seeded(1)).key, '83-47');
  assert.equal(think(st('dongson', ds({ '4,8': 'T', '3,5': 'V', '8,1': 't', '0,0': 'l' })), 0, 'medium', seeded(1)).key, '76-40');
});
test('Hình cách đi trong Cách chơi khớp luật', async () => {
  const { HOWTO, howtoBoard } = await import('../js/games/board/howto.js');
  const marks = (kind, name) => { const b = howtoBoard(kind, HOWTO[kind].find((c) => c.name.startsWith(name))); return [...b.marks].map(([i, take]) => `${i % b.w},${Math.floor(i / b.w)}${take ? 'x' : ''}`).sort(); };
  assert.equal(marks('maths', 'Đi quân').length, 16); assert.deepEqual(marks('maths', 'Ăn bằng phép cộng'), ['5,5x']); assert.deepEqual(marks('maths', 'Ăn bằng phép chia'), ['4,5x']); assert.deepEqual(marks('maths', 'Bị cản'), []); assert.deepEqual(marks('maths', 'Quân 0'), []);
  assert.equal(marks('sun', 'Quân 2').length, 8); assert.deepEqual(marks('sun', 'Quân 4'), ['0,2', '4,2', '4,6']);
  assert.deepEqual(marks('dongson', 'Bộ'), ['1,5x', '2,5', '3,5x']); assert.deepEqual(marks('dongson', 'Sính lễ'), ['4,3', '5,4']); assert.deepEqual(marks('dongson', 'Hoán'), ['7,8']); assert.equal(marks('dongson', 'Voi').length, 7, '8 ô trừ ô có Bộ của mình');
});
