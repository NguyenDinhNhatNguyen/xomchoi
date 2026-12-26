// Pen-and-paper games with drawn lines, rules in docs/paper-rules.md: BA (Bắc cầu), TL (Thòng lọng).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as BA from '../js/games/board/paper/bridges.js';
import * as TL from '../js/games/board/paper/lasso.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);

test('BA1: 45 vùng, mỗi ván một hình, liền nhau là chung cạnh và có tính qua lại', () => {
  for (let k = 1; k <= 20; k++) {
    const { near, polys } = BA.create({}, seeded(k)).map;
    assert.equal(near.length, 45); near.forEach((l, i) => { assert.ok(l.length >= 1, `vùng ${i} đứng riêng`); l.forEach((j) => assert.ok(near[j].includes(i))); });
    const area = (p) => Math.abs(p.reduce((s, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * y; }, 0)) / 2;
    assert.ok(Math.abs(polys.reduce((s, p) => s + area(p), 0) - BA.W * BA.H) < 400, 'các vùng phủ kín bản đồ'); assert.ok(polys.every((p) => area(p) > 700), 'vùng nào cũng đủ to để chạm');
  }
  assert.notDeepEqual(BA.create({}, seeded(1)).map.polys, BA.create({}, seeded(2)).map.polys);
});
test('BA2-BA3: cầu qua đúng 3 vùng liền nhau còn trống, xong thì cả 3 đóng', () => {
  const g = BA.create({}, seeded(3)), m = BA.moves(g, 0)[0], t = m.key.split('-').map(Number);
  assert.ok(g.map.near[t[0]].includes(t[1]) && g.map.near[t[1]].includes(t[2]) && t[0] !== t[2]);
  const n = BA.apply(g, 0, m.key).g; assert.ok(BA.moves(n, 1).every((x) => x.key.split('-').every((r) => !t.includes(+r))));
  const far = g.map.near.findIndex((l, i) => i !== t[0] && !l.includes(t[0])); assert.throws(() => BA.apply(g, 0, `${t[0]}-${far}-${t[2]}`));
  assert.throws(() => BA.apply(n, 1, m.key));
});
test('BA4: xây cây cầu cuối cùng thì thắng', () => {
  let g = BA.create({}, seeded(4)), last; const rng = seeded(5);
  while (!BA.end(g)) { const s = BA.toMove(g)[0], ms = BA.moves(g, s); last = s; g = BA.apply(g, s, ms[Math.floor(rng() * ms.length)].key).g; }
  assert.deepEqual(BA.end(g), { winner: last, reason: 'lastbridge' });
});

const tl = (g, ...ks) => ks.reduce((s, k) => TL.apply(s, TL.toMove(s)[0], k).g, g);
test('TL1: 25 chấm, kéo từ một chấm tới chấm chưa dùng', () => {
  const g = TL.create(); assert.equal(g.dots.length, 25); assert.equal(TL.moves(g, 0).length, 600);
  const n = tl(g, '0-1'); assert.ok(TL.moves(n, 1).every((m) => m.to !== 0 && m.to !== 1 && m.from !== 1), 'chấm đã dùng không làm đích, chấm bị khoanh không kéo tiếp');
});
test('TL2: mỗi chấm làm điểm đầu tối đa 2 lần', () => {
  const g = tl(TL.create(), '0-1', '0-5'); assert.ok(TL.moves(g, 0).every((m) => m.from !== 0));
  assert.ok(TL.moves(tl(TL.create(), '0-1'), 1).some((m) => m.from === 0));
});
const seg = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
const crossing = (p, q) => p.some((x, i) => i && q.some((y, j) => j && seg(p[i - 1], x, q[j - 1], y)));
test('TL3: máy tìm đường không cắt nét cũ, không ra ngoài, không đi xuyên chấm khác', () => {
  for (let k = 1; k <= 12; k++) {
    let g = TL.create(); const rng = seeded(k);
    while (!TL.end(g)) { const s = TL.toMove(g)[0], ms = TL.moves(g, s); g = TL.apply(g, s, ms[Math.floor(rng() * ms.length)].key).g; }
    g.curves.forEach((c, i) => {
      assert.ok(c.pts.every(([x, y]) => x > 0 && y > 0 && x < TL.SIZE && y < TL.SIZE)); assert.ok(c.pts.length <= TL.MAX_PTS);
      g.curves.slice(0, i).forEach((d) => assert.ok(!crossing(c.pts, d.pts), `ván ${k}: ${c.a}-${c.b} cắt ${d.a}-${d.b}`));
      g.dots.forEach((p, j) => { if (j !== c.a && j !== c.b) for (const q of c.pts) assert.ok(Math.hypot(q[0] - p[0], q[1] - p[1]) > 5, 'xuyên chấm'); });
    });
  }
});
test('TL3: nét vẽ tay hợp lệ thì nhận, cắt nét cũ, ra ngoài hoặc quá dài thì không', () => {
  const g = TL.create(), [x, y] = g.dots[6], [x2] = g.dots[7], line = (f) => Array.from({ length: 12 }, (_, i) => f(i / 11)).map((p) => p.map(Math.round).join(',')).join(';');
  const arc = line((t) => [x + (x2 - x - 11) * t, y - 20 * Math.sin(Math.PI * t)]);
  const n = TL.apply(g, 0, `6-7:${arc}`).g; assert.equal(n.curves[0].b, 7);
  assert.throws(() => TL.apply(g, 0, `1-2:${line((t) => [g.dots[1][0] + 60 * t, g.dots[1][1] - 70 * Math.sin(Math.PI * t)])}`), /ngoài/);
  const [a, b] = g.dots[1], [, b2] = g.dots[11]; const wall = TL.apply(g, 0, '6-8').g; assert.ok(wall);
  const cut = tl(g, `6-7:${arc}`), mx = (x + x2) / 2, down = line((t) => [t < 0.3 ? a + (mx - a) * (t / 0.3) : t > 0.7 ? mx + (g.dots[12][0] - 11 - mx) * ((t - 0.7) / 0.3) : mx, b + (b2 - b) * t]);
  assert.throws(() => TL.apply(cut, 1, `1-12:${down}`), /cắt|chạm/);
  assert.throws(() => TL.apply(g, 0, `6-7:${Array(500).fill('60,60').join(';')}`)); assert.throws(() => TL.apply(g, 0, '6-7:NaN,1;2,3')); assert.throws(() => TL.apply(g, 0, '6-6')); assert.throws(() => TL.apply(g, 0, null));
});
test('TL4: vẽ chiếc cuối cùng thì thắng', () => {
  const g = TL.create(); g.starts = g.starts.map(() => 2); g.starts[0] = 0; g.starts[1] = 0; g.starts[2] = 2;
  const n = TL.apply(g, 0, '0-1').g; assert.deepEqual(TL.end(n), { winner: 0, reason: 'lastlasso' });
});
