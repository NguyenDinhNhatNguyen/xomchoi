// Cờ chín quân CQ1-CQ6, cờ lục giác LG1-LG4, chặn đường CD1-CD5 (docs/board-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as mo from '../js/games/board/morris.js';
import * as hx from '../js/games/board/hex.js';
import * as qd from '../js/games/board/quoridor.js';
import { createGame, submit } from '../js/games/board/engine.js';
import { think } from '../js/games/board/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const m7 = (r, c) => r * 7 + c;
const keys = (mod, g, s) => mod.moves(g, s).map((m) => m.key).sort();
const play = (mod, g, ...ks) => ks.reduce((x, k) => mod.apply(x, x.turn, k).g, g);

// ---------- cờ chín quân ----------
test('CQ1: 24 điểm, 16 hàng 3, mỗi bên 9 quân, Trắng đi trước', () => {
  assert.equal(mo.POINTS.length, 24);
  assert.equal(mo.MILLS.length, 16);
  const g = mo.create();
  assert.deepEqual(g.hand, [9, 9]);
  assert.deepEqual(mo.toMove(g), [0]);
  assert.equal(mo.moves(g, 0).length, 24);
});

test('CQ2, CQ4: đặt tạo hàng 3 thì bắt một quân đối thủ', () => {
  let g = play(mo, mo.create(), `p${m7(0, 0)}`, `p${m7(6, 6)}`, `p${m7(0, 3)}`, `p${m7(6, 3)}`);
  const r = mo.apply(g, 0, `p${m7(0, 6)}`);
  g = r.g;
  assert.equal(g.take, true);
  assert.deepEqual(mo.toMove(g), [0], 'vẫn là Trắng, để bắt quân');
  assert.deepEqual(keys(mo, g, 0), [`x${m7(6, 3)}`, `x${m7(6, 6)}`].sort());
  g = mo.apply(g, 0, `x${m7(6, 6)}`).g;
  assert.equal(g.cells[m7(6, 6)], null);
  assert.equal(g.take, false);
  assert.deepEqual(mo.toMove(g), [1]);
});

test('CQ4: không bắt quân nằm trong hàng 3, trừ khi đối thủ chỉ còn quân trong hàng 3', () => {
  const g = mo.create();
  g.hand = [0, 0];
  for (const p of [m7(6, 0), m7(6, 3), m7(6, 6), m7(3, 6)]) g.cells[p] = 1;
  for (const p of [m7(0, 0), m7(0, 3), m7(1, 1)]) g.cells[p] = 0;
  g.take = true;
  assert.deepEqual(keys(mo, g, 0), [`x${m7(3, 6)}`]);
  g.cells[m7(3, 6)] = null;
  assert.equal(keys(mo, g, 0).length, 3);
});

test('CQ3: đi theo đường kẻ, còn 3 quân thì bay', () => {
  const g = mo.create();
  g.hand = [0, 0];
  for (const p of [m7(0, 0), m7(6, 6), m7(4, 2), m7(5, 5)]) g.cells[p] = 0;
  for (const p of [m7(2, 2), m7(2, 3), m7(2, 4)]) g.cells[p] = 1;
  assert.ok(keys(mo, g, 0).includes(`${m7(0, 0)}-${m7(0, 3)}`));
  assert.ok(!keys(mo, g, 0).includes(`${m7(0, 0)}-${m7(3, 3)}`), 'tâm bàn không phải điểm');
  assert.ok(!keys(mo, g, 0).includes(`${m7(0, 0)}-${m7(6, 0)}`), 'không đi xa khi còn hơn 3 quân');
  g.turn = 1;
  assert.ok(keys(mo, g, 1).includes(`${m7(2, 2)}-${m7(6, 0)}`), 'còn 3 quân thì bay');
});

test('CQ5, CQ6: dưới 3 quân thì thua, hết nước đi thì thua, 50 nước không bắt thì hòa', () => {
  let g = mo.create();
  g.hand = [0, 0];
  for (const p of [m7(0, 0), m7(0, 3), m7(3, 6)]) g.cells[p] = 0;
  for (const p of [m7(6, 0), m7(6, 3), m7(5, 5)]) g.cells[p] = 1;
  g = mo.apply(g, 0, `${m7(3, 6)}-${m7(0, 6)}`).g;
  assert.equal(g.take, true);
  g = mo.apply(g, 0, `x${m7(5, 5)}`).g;
  assert.equal(mo.end(g).winner, 0, 'Đen còn 2 quân');
  const k = mo.create();
  k.hand = [0, 0];
  for (const p of [m7(0, 0), m7(0, 3), m7(0, 6), m7(1, 3)]) k.cells[p] = 0;
  for (const p of [m7(3, 0), m7(3, 6), m7(1, 1), m7(1, 5), m7(2, 3)]) k.cells[p] = 1;
  assert.equal(mo.moves(k, 0).length, 0);
  assert.equal(mo.end(k).winner, 1);
  const q = mo.create();
  q.quiet = 50;
  assert.deepEqual(mo.end(q), { winner: null, reason: 'quiet' });
});

// ---------- cờ lục giác ----------
const hex = (n) => hx.create({ mode: n === 9 ? 'small' : 'standard' });
test('LG1-LG2: bàn 11x11 hoặc 9x9, đặt vào ô trống', () => {
  assert.equal(hex(11).n, 11);
  assert.equal(hex(9).n, 9);
  const g = hex(11);
  assert.equal(hx.moves(g, 0).length, 121);
  const g2 = hx.apply(g, 0, '60').g;
  assert.equal(g2.cells[60], 0);
  assert.throws(() => hx.apply(g2, 1, '60'));
});

test('LG4: Đỏ nối trên dưới, Xanh nối trái phải', () => {
  const n = 9, g = hex(9);
  for (let r = 0; r < n; r++) g.cells[r * n + 4] = 0;
  assert.equal(hx.end(g).winner, 0);
  const h = hex(9);
  for (let c = 0; c < n; c++) h.cells[3 * n + c] = 1;
  assert.equal(hx.end(h).winner, 1);
  const zig = hex(9);
  for (let r = 0; r < n; r++) zig.cells[r * n + (n - 1 - r)] = 0; // the (+1,-1) diagonal is a neighbour line
  assert.equal(hx.end(zig).winner, 0);
  const notLinked = hex(9);
  for (let r = 0; r < n; r++) notLinked.cells[r * n + r] = 0; // (+1,+1) is not a neighbour
  assert.equal(hx.end(notLinked), null);
});

test('LG3: Xanh được đổi bên ở nước đầu tiên của mình', () => {
  let g = hex(9);
  g = hx.apply(g, 0, String(2 * 9 + 5)).g;
  assert.ok(keys(hx, g, 1).includes('swap'));
  g = hx.apply(g, 1, 'swap').g;
  assert.equal(g.cells[2 * 9 + 5], null);
  assert.equal(g.cells[5 * 9 + 2], 1);
  assert.deepEqual(hx.toMove(g), [0]);
  g = hx.apply(g, 0, '0').g;
  assert.ok(!keys(hx, g, 1).includes('swap'));
});

test('LG4: bàn đầy thì luôn có đúng một bên thắng', () => {
  const rng = seeded(4);
  for (let t = 0; t < 30; t++) {
    const g = hex(9);
    g.cells = g.cells.map(() => (rng() < 0.5 ? 0 : 1));
    const e = hx.end(g);
    assert.ok(e && (e.winner === 0 || e.winner === 1));
  }
});

// ---------- chặn đường ----------
const q17 = (r, c) => (2 * r) * 17 + 2 * c;
test('CD1-CD2: vị trí đầu, đi một ô, đặt tường', () => {
  const g = qd.create();
  assert.deepEqual(g.walls, [10, 10]);
  const pawn = qd.moves(g, 0).filter((m) => m.key.startsWith('m:')).map((m) => m.key).sort();
  assert.deepEqual(pawn, ['m:7,4', 'm:8,3', 'm:8,5']);
  assert.equal(qd.moves(g, 0).filter((m) => m.key.startsWith('h:')).length, 64);
  assert.equal(qd.moves(g, 0).filter((m) => m.key.startsWith('v:')).length, 64);
  const g2 = qd.apply(g, 0, 'h:7,4').g;
  assert.equal(g2.walls[0], 9);
  assert.ok(!keys(qd, { ...g2, turn: 0 }, 0).includes('m:7,4'), 'tường chặn đường lên');
  assert.equal(qd.moves(g, 0).find((m) => m.key === 'm:7,4').to, q17(7, 4));
});

test('CD3: tường không chồng, không cắt chéo, không chặn kín', () => {
  let g = qd.create();
  g = qd.apply(g, 0, 'h:3,3').g;
  const k = keys(qd, g, 1);
  assert.ok(!k.includes('h:3,3') && !k.includes('h:3,2') && !k.includes('h:3,4'), 'không chồng');
  assert.ok(!k.includes('v:3,3'), 'không cắt chéo');
  assert.ok(k.includes('h:3,5') && k.includes('v:3,2'));
  // White boxed into row 8 except column 8: the wall that would close that gap is refused
  const s = qd.create();
  s.h = ['7,0', '7,2', '7,4', '7,6'];
  s.turn = 1;
  assert.ok(qd.pathLen(s, 0) > 0);
  assert.ok(!keys(qd, s, 1).includes('v:7,7'), 'không được chặn kín');
  assert.ok(keys(qd, s, 1).includes('v:6,7'));
});

test('CD4: nhảy qua quân đối thủ, bị chặn phía sau thì đi chéo', () => {
  const g = qd.create();
  g.pos = [4 * 9 + 4, 3 * 9 + 4];
  const k = keys(qd, g, 0);
  assert.ok(k.includes('m:2,4'), 'nhảy thẳng');
  assert.ok(!k.includes('m:3,4'));
  g.h = ['2,4']; // wall behind Black
  const k2 = keys(qd, g, 0);
  assert.ok(!k2.includes('m:2,4'));
  assert.ok(k2.includes('m:3,3') && k2.includes('m:3,5'), 'đi chéo');
});

test('CD5: tới hàng đích là thắng', () => {
  let g = qd.create();
  g.pos = [1 * 9 + 4, 7 * 9 + 0];
  g = qd.apply(g, 0, 'm:0,4').g;
  assert.deepEqual(qd.end(g), { winner: 0, reason: 'goal' });
  const d = qd.create();
  d.plies = 200;
  assert.equal(qd.end(d).winner, null);
});

test('Bot đánh với bot ba loại cờ, ván nào cũng kết thúc, không có nước trái luật', () => {
  for (const [kind, opts] of [['morris', {}], ['hex', { mode: 'small' }], ['quoridor', {}]]) {
    for (const level of ['easy', 'medium']) {
      for (let seed = 1; seed <= 2; seed++) {
        const rng = seeded(seed);
        let s = createGame({ seats: ['a', 'b'], kind, opts, rng });
        for (let k = 0; k < 450 && s.phase === 'play'; k++) {
          const side = s.g.turn;
          const a = think(s, side, level, rng, 40);
          s = submit(s, s.seats[side], a, Date.now(), rng);
          if (kind === 'quoridor') assert.ok(qd.pathLen(s.g, 0) >= 0 && qd.pathLen(s.g, 1) >= 0);
        }
        assert.equal(s.phase, 'over', `${kind} ${level} ${seed}`);
      }
    }
  }
});
