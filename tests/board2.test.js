// Board games milestone 2: chess V1-V11 and shogi N1-N7 (docs/board-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as ch from '../js/games/board/chess.js';
import * as sh from '../js/games/board/shogi.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const perft = (v, g, d) => (d === 0 ? 1 : v.moves(g, g.turn).reduce((n, m) => n + perft(v, v.apply(g, g.turn, m.key).g, d - 1), 0));
const keys = (v, g) => v.moves(g, g.turn).map((m) => m.key);
const run = (v, g, list) => list.reduce((x, k) => v.apply(x, x.turn, k).g, g);
const sq = (name) => (8 - +name[1]) * 8 + (name.charCodeAt(0) - 97);

// ---------- chess ----------
test('V1/V2: số nước đi khớp số công khai: thế mở đầu 20, 400, 8902', () => {
  const g = ch.create();
  assert.deepEqual([1, 2, 3].map((d) => perft(ch, g, d)), [20, 400, 8902]);
});

test('V1/V2: thế "Kiwipete" có nhập thành, qua đường, phong cấp: 48, 2039, 97862', () => {
  const g = ch.parse('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -');
  assert.deepEqual([1, 2, 3].map((d) => perft(ch, g, d)), [48, 2039, 97862]);
});

test('V1/V2: thế số 3 có ghim quân và qua đường: 14, 191, 2812', () => {
  const g = ch.parse('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -');
  assert.deepEqual([1, 2, 3].map((d) => perft(ch, g, d)), [14, 191, 2812]);
});

test('V1: không nhập thành qua ô bị khống chế', () => {
  const g = ch.parse('4kr2/8/8/8/8/8/8/R3K2R w KQ -');
  assert.ok(!keys(ch, g).includes('O-O'));
  assert.ok(keys(ch, g).includes('O-O-O'));
  const after = ch.apply(g, 0, 'O-O-O').g;
  assert.equal(after.cells[sq('c1')].p, 'K');
  assert.equal(after.cells[sq('d1')].p, 'R');
});

test('V1: bắt tốt qua đường thì tốt bị bắt biến mất', () => {
  const g = ch.parse('4k3/8/8/3pP3/8/8/8/4K3 w - d6');
  const r = ch.apply(g, 0, 'e5d6');
  assert.equal(r.g.cells[sq('d5')], null);
  assert.equal(r.g.cells[sq('d6')].p, 'P');
  assert.equal(r.cap, true);
});

test('V1: phong cấp được chọn 4 quân', () => {
  const g = ch.parse('4k3/P7/8/8/8/8/8/4K3 w - -');
  assert.deepEqual(keys(ch, g).filter((k) => k.startsWith('a7')).sort(), ['a7a8b', 'a7a8n', 'a7a8q', 'a7a8r']);
  assert.equal(ch.apply(g, 0, 'a7a8n').g.cells[sq('a8')].p, 'N');
});

test('V2: chiếu hết thì thắng, hết nước mà không bị chiếu thì hòa', () => {
  const mate = run(ch, ch.create(), ['f2f3', 'e7e5', 'g2g4', 'd8h4']);
  assert.deepEqual(ch.end(mate), { winner: 1, reason: 'mate' });
  assert.deepEqual(ch.end(ch.parse('7k/5Q2/6K1/8/8/8/8/8 b - -')), { winner: null, reason: 'stalemate' });
});

test('V3: thiếu quân, 50 nước, lặp 3 lần thì hòa', () => {
  assert.deepEqual(ch.end(ch.parse('4k3/8/8/8/8/8/8/4KB2 b - -')), { winner: null, reason: 'material' });
  assert.deepEqual(ch.end(ch.parse('4k3/8/8/8/8/8/8/2B1KB2 b - -')), null); // bishops on both colours can mate
  const quiet = { ...ch.parse('4k3/8/8/8/8/8/8/R3K3 w - -'), half: 99 };
  assert.deepEqual(ch.end(ch.apply(quiet, 0, 'a1a2').g), { winner: null, reason: 'fifty' });
  const rep = run(ch, ch.create(), ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8']);
  assert.deepEqual(ch.end(rep), { winner: null, reason: 'repeat' });
});

test('V5: cờ vua 960 xếp hai Tượng khác màu ô, Vua giữa hai Xe, hai bên đối xứng', () => {
  const rng = seeded(3);
  const seen = new Set();
  for (let i = 0; i < 50; i++) {
    const g = ch.create({ mode: '960' }, rng);
    const back = [...Array(8)].map((_, f) => g.cells[56 + f].p);
    seen.add(back.join(''));
    const b = back.map((p, f) => (p === 'B' ? f % 2 : -1)).filter((x) => x >= 0);
    assert.notEqual(b[0], b[1]);
    const k = back.indexOf('K'), r = [back.indexOf('R'), back.lastIndexOf('R')];
    assert.ok(r[0] < k && k < r[1]);
    for (let f = 0; f < 8; f++) assert.equal(g.cells[f].p, back[f]);
  }
  assert.ok(seen.size > 10);
});

test('V6/V7: nhập thành 960, Vua về cột g hoặc c, Xe về cột f hoặc d, chạm Xe để nhập thành', () => {
  const g = ch.parse('1r2k1r1/pppppppp/8/8/8/8/PPPPPPPP/1R2K1R1 w GBgb -', { mode: '960' }); // pawns block the rook files
  const oo = ch.moves(g, 0).find((m) => m.key === 'O-O');
  assert.equal(oo.to, sq('g1'));
  const a = ch.apply(g, 0, 'O-O').g;
  assert.equal(a.cells[sq('g1')].p, 'K');
  assert.equal(a.cells[sq('f1')].p, 'R');
  assert.equal(ch.moves(g, 0).find((m) => m.key === 'O-O-O').to, sq('b1'));
  const b = ch.apply(g, 0, 'O-O-O').g;
  assert.equal(b.cells[sq('c1')].p, 'K');
  assert.equal(b.cells[sq('d1')].p, 'R');
  assert.equal(b.cells[sq('b1')], null);
});

test('V8/V11: sương mù chỉ thấy ô quân mình và ô đi tới được, người xem thấy phần chung', () => {
  const g = ch.create({ mode: 'fog' });
  const w = ch.view(g, 0).cells;
  assert.equal(w[sq('e2')].p, undefined);
  assert.equal(w[sq('e2')].s, 0);
  assert.equal(w[sq('e4')], null); // reachable and empty
  assert.deepEqual(w[sq('e7')], { fog: true });
  assert.deepEqual(w[sq('e5')], { fog: true });
  assert.ok(ch.view(g, null).cells.every((c) => c?.fog));
});

test('V9/V10: sương mù không có chiếu, ăn được Vua là thắng', () => {
  const g = ch.parse('4k3/8/8/8/8/8/3r4/4K3 w - -', { mode: 'fog' });
  assert.ok(keys(ch, g).includes('e1d1'));
  const r = run(ch, g, ['e1d1', 'd2d1']);
  assert.deepEqual(ch.end(r), { winner: 1, reason: 'king' });
});

// ---------- shogi ----------
const usi = (g) => keys(sh, g);

test('N1-N5: số nước đi từ thế mở đầu, độ sâu 1-3 là 30, 900, 25470', () => {
  const g = sh.create();
  assert.deepEqual([1, 2, 3].map((d) => perft(sh, g, d)), [30, 900, 25470]);
});

test('N2: phong cấp được chọn khi vào vùng, bắt buộc khi Tốt tới hàng cuối', () => {
  const g = sh.parse('4k4/P8/9/P8/9/9/9/9/4K4 b - 1');
  const k = usi(g);
  assert.ok(k.includes('9b9a+') && !k.includes('9b9a'));
  assert.ok(k.includes('9d9c+') && k.includes('9d9c'));
});

test('N3: quân ăn được về tay và mất cấp', () => {
  const g = sh.parse('4k4/9/9/9/+p8/9/9/9/R3K4 b - 1');
  const a = sh.apply(g, 0, '9i9e').g;
  assert.deepEqual(a.hands[0], { P: 1 });
  assert.ok(usi(a).length > 0 || a.turn === 1);
});

test('N4: không thả quân vào ô hết nước, không hai Tốt một cột, không thả Tốt chiếu hết', () => {
  const n = usi(sh.parse('4k4/9/9/9/9/9/9/9/4K4 b N 1'));
  assert.ok(n.some((k) => k.startsWith('N*')));
  assert.ok(!n.some((k) => /^N\*\d[ab]$/.test(k)));
  const p = usi(sh.parse('4k4/9/9/9/9/9/4P4/9/4K4 b P 1'));
  assert.ok(!p.some((k) => /^P\*5/.test(k)));
  assert.ok(!p.some((k) => /^P\*\da$/.test(k)));
  const mate = usi(sh.parse('3lkl3/9/3G1G3/9/9/9/9/9/4K4 b P 1'));
  assert.ok(!mate.includes('P*5b'));
  assert.ok(mate.includes('P*5e'));
});

test('N5: bên tới lượt hết nước đi thì thua', () => {
  assert.deepEqual(sh.end(sh.parse('4k4/4G4/4S4/9/9/9/9/9/4K4 w - 1')), { winner: 0, reason: 'mate' });
});

test('N6: lặp thế lần thứ 4 thì hòa, chiếu liên tục thì thua', () => {
  const draw = run(sh, sh.parse('4k4/9/9/9/9/9/9/9/4K4 b - 1'),
    Array(3).fill(['5i4i', '5a4a', '4i5i', '4a5a']).flat());
  assert.deepEqual(sh.end(draw), { winner: null, reason: 'repeat' });
  let g = sh.apply(sh.parse('4k4/8R/9/9/9/9/9/9/4K4 b - 1'), 0, '1b1a').g;
  g = run(sh, g, Array(3).fill(['5a5b', '1a1b', '5b5a', '1b1a']).flat());
  assert.deepEqual(sh.end(g), { winner: 1, reason: 'perpetual' });
});

test('N7: quá 400 lượt đi thì hòa', () => {
  const g = { ...sh.create(), ply: 399 };
  assert.deepEqual(sh.end(sh.apply(g, 0, '7g7f').g), { winner: null, reason: 'long' });
});

test('Máy tự đánh ngẫu nhiên: cờ vua, 960, sương mù, cờ Nhật ván nào cũng kết thúc', () => {
  const rng = seeded(11);
  for (const [v, opts, games] of [[ch, {}, 20], [ch, { mode: '960' }, 20], [ch, { mode: 'fog' }, 20], [sh, {}, 8]]) {
    for (let i = 0; i < games; i++) {
      let g = v.create(opts, rng), k = 0;
      while (!v.end(g) && k++ < 1000) {
        const ms = v.moves(g, g.turn);
        g = v.apply(g, g.turn, ms[Math.floor(rng() * ms.length)].key).g;
      }
      assert.ok(v.end(g), `${v.id} ${opts.mode ?? ''} game did not end`);
    }
  }
});
