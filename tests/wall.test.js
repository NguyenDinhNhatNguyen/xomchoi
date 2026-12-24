// Xây tường, XT1-XT9 (docs/fun-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/games/fun/wall-core.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const start = (seats, mode = 'score') => createGame({ kind: 'wall', seats, opts: { mode }, rng: seeded(5) });
const rep = (s, u, x = {}) => ({ kind: 'state', ...s.g.walls[u], out: false, ...x });
// bottom rows full except column 0, and a given piece standing by
function ready(rows, last) { const w = C.newWall(1, last); for (let i = 1; i <= rows; i++) w.board[C.H - i] = Array(C.W).fill(3).map((v, x) => (x ? v : 0)); return w; }

test('XT1, XT2: cùng hạt giống thì cùng thứ tự khối, mỗi vòng 10 khối đủ 8 loại, khối 3-5 viên', () => {
  for (let bag = 0; bag < 20; bag++) {
    const ks = Array.from({ length: 10 }, (_, i) => C.pieceAt(42, bag * 10 + i));
    assert.deepEqual([...ks].sort(), [0, 0, 1, 1, 2, 3, 4, 5, 6, 7]);
  }
  assert.notDeepEqual(Array.from({ length: 10 }, (_, i) => C.pieceAt(1, i)), Array.from({ length: 10 }, (_, i) => C.pieceAt(2, i)));
  assert.equal(C.SHAPES.length, 8);
  for (const s of C.SHAPES) for (const r of s) assert.ok(r.length >= 3 && r.length <= 5 && r.length === s[0].length);
});

test('XT3: không ra khỏi tường, xoay sát tường được nhích, có gia hạn nhưng không vô tận', () => {
  const w = C.newWall(1);
  for (let i = 0; i < 20; i++) C.move(w, -1);
  assert.equal(Math.min(...C.cells(w.piece).map(([x]) => x)), 0);
  w.piece = { k: 0, r: 1, x: -1, y: 5 }; // standing against the left side
  assert.ok(C.fits(w, w.piece) && C.turn(w) && C.fits(w, w.piece));
  w.piece = { k: 2, r: 0, x: 4, y: C.H - 2 }; w.acc = 0; w.slides = 0;
  const n = w.n; let ms = 0;
  while (w.n === n && ms < 60000) { C.move(w, ms % 200 ? -1 : 1); C.tick(w, 100); ms += 100; }
  assert.ok(ms > 450 && ms < 5000, `${ms}`);
});

test('XT4: 1, 2, 3 hàng được 100, 250, 450; thả thẳng được 1 điểm mỗi ô', () => {
  for (const [rows, pts] of [[1, 100], [2, 250], [3, 450]]) {
    const w = ready(rows);
    w.piece = { k: 0, r: 1, x: -1, y: 0 }; // three bricks upright in column 0
    const fall = C.restY(w); C.drop(w);
    assert.equal(w.score, pts + fall); assert.equal(w.lines, rows); assert.equal(w.sent, 0);
    assert.equal(w.board.flat().filter(Boolean).length, 3 - rows);
  }
});

test('XT5, XT6: nhanh dần; tường đầy thì đứng ngoài', () => {
  const w = C.newWall(1); const slow = C.interval(w); w.lines = 12; assert.ok(C.interval(w) < slow);
  w.lines = 1e4; assert.equal(C.interval(w), 120);
  const z = C.newWall(3, true); z.n = 24; assert.ok(C.interval(z) < slow);
  const f = C.newWall(3); let k = 0; while (!f.out && k++ < 200) C.drop(f);
  assert.ok(f.out && !f.piece); assert.equal(C.drop(f), false); assert.equal(C.tick(f, 1000), false);
});

test('XT7: 2 hàng đẩy 1, 3 hàng đẩy 2; gạch vụn đội từ dưới, một lỗ; vào người nhận ít nhất', () => {
  for (const [rows, sent] of [[1, 0], [2, 1], [3, 2]]) { const w = ready(rows, true); w.piece = { k: 0, r: 1, x: -1, y: 0 }; C.drop(w); assert.equal(w.sent, sent); }
  const w = C.newWall(1, true); w.pend = 2; C.drop(w);
  assert.equal(w.took, 2); assert.equal(w.pend, 0);
  for (const r of w.board.slice(-2)) assert.equal(r.filter((x) => x === C.JUNK).length, C.W - 1);
  const full = C.newWall(1, true); full.board[1][8] = 1; full.pend = 2; C.drop(full); assert.ok(full.out, 'bị đội tràn thì thua');
  let s = start(['a', 'b', 'c'], 'last');
  s = submit(s, 'a', rep(s, 'a', { sent: 2, lines: 3, n: 1 }));
  s = submit(s, 'a', rep(s, 'a', { sent: 3, lines: 5, n: 2 }));
  assert.deepEqual(s.g.junk, { a: 0, b: 2, c: 1 });
  s = submit(s, 'a', rep(s, 'a')); assert.deepEqual(s.g.junk, { a: 0, b: 2, c: 1 }, 'gửi lại không đẩy thêm');
  let t = start(['a', 'b']); t = submit(t, 'a', rep(t, 'a', { sent: 2 })); assert.deepEqual(t.g.junk, { a: 0, b: 0 }, 'Đua điểm không có gạch vụn');
});

test('XT5, XT6: ai thắng', () => {
  let s = start(['a', 'b']);
  s = submit(s, 'a', rep(s, 'a', { score: 500, out: true }));
  assert.equal(s.phase, 'play'); assert.throws(() => submit(s, 'a', rep(s, 'a')));
  s = submit(s, 'b', rep(s, 'b', { score: 300 })); s = timeout(s);
  assert.deepEqual(s.result.winners, ['a'], 'đầy tường vẫn giữ điểm');
  let z = start(['a', 'b', 'c'], 'last');
  z = submit(z, 'a', rep(z, 'a', { score: 900, out: true })); z = submit(z, 'b', { kind: 'gone' });
  assert.equal(z.phase, 'over'); assert.deepEqual(z.result.winners, ['c']);
  let o = start(['a'], 'last'); assert.equal(o.phase, 'play'); o = submit(o, 'a', rep(o, 'a', { out: true })); assert.equal(o.phase, 'over');
});

test('XT8: báo cáo sai bị bỏ, tải lại trang thì chơi tiếp đúng chỗ', () => {
  let s = start(['a', 'b'], 'last');
  s = submit(s, 'a', rep(s, 'a', { score: 100, n: 5 }));
  for (const bad of [{ score: 50 }, { b: 'x' }, { b: '<img>'.padEnd(144, '0') }, { n: 1.5 }, { score: 1e9 }, { took: 3 }, { lines: '9' }]) assert.throws(() => submit(s, 'a', rep(s, 'a', bad)), JSON.stringify(bad));
  const w = C.newWall(s.g.seed, true); for (let i = 0; i < 6; i++) C.autoplay(w);
  s = submit(s, 'b', C.report(w));
  const back = C.newWall(s.g.seed, true, publicFor(s).view.walls.b);
  assert.deepEqual(back.board, w.board); assert.deepEqual(back.piece, w.piece); assert.equal(back.n, 6);
  assert.deepEqual(privateFor(s, 'a').view, {}, 'không gửi lặp phần chung cho từng người');
});

test('XT9: bot chơi được, bot khó trụ lâu hơn bot dễ, ván nào cũng kết thúc', () => {
  for (const mode of ['score', 'last']) {
    let s = start(['bot_1', 'bot_2', 'bot_3'], mode); const rng = seeded(8);
    for (let k = 0; k < 150 && s.phase === 'play'; k++) for (const u of publicFor(s).waiting) {
      if (s.phase !== 'play') break;
      s = submit(s, u, think('wall', {}, publicFor(s), u, u === 'bot_1' ? 'hard' : 'easy', rng));
    }
    if (s.phase === 'play') s = timeout(s);
    assert.equal(s.phase, 'over');
    if (mode === 'score') assert.ok(s.g.walls.bot_1.lines > s.g.walls.bot_2.lines && s.g.walls.bot_1.lines > 30, JSON.stringify(s.g.walls.bot_1.lines));
  }
});
