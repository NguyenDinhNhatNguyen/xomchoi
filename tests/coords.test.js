// The move list must name squares with the letters and numbers printed on the board.
import test from 'node:test';
import assert from 'node:assert/strict';
import { VARIANTS } from '../js/games/board/engine.js';
import { coordsFor } from '../js/games/board/coords.js';
import * as xq from '../js/games/board/xiangqi.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);

test('Mọi loại cờ đều in tọa độ, và dòng nước đi dùng đúng nhãn trên bàn', () => {
  for (const [kind, v] of Object.entries(VARIANTS)) for (const mode of (v.MODES ?? [['standard']]).map((m) => m[0])) {
    if (kind === 'xiangqi' || mode === 'fog' || mode === '960') continue; // xiangqi has its own notation, fog hides moves
    const rng = seeded(7); let g = v.create({ mode }, rng), seen = 0;
    if (kind === 'army') for (const s of [0, 1]) g = v.apply(g, s, 'ready', rng).g;
    const b = v.view(g, 0), axes = coordsFor(kind, b), X = axes.find((a) => a[0] === 'x')[2], Y = axes.find((a) => a[0] === 'y')[2];
    const label = (i) => { const x = i % b.w, y = Math.floor(i / b.w); return `${X(x)}${Y(y)}`; };
    for (let k = 0; k < 80 && !v.end(g); k++) {
      const s = v.toMove(g)[0], ms = v.moves(g, s).filter((m) => m.to != null); if (!ms.length) break;
      const m = ms[Math.floor(rng() * ms.length)], r = v.apply(g, s, m.key, rng); g = r.g;
      if (/^lật ra|nhập thành/i.test(r.text) || kind === 'quoridor') continue;
      assert.ok(r.text.includes(label(m.to)), `${kind} ${mode}: "${r.text}" thiếu ${label(m.to)}`); assert.doesNotMatch(r.text, /\d,\d/, kind);
      if (typeof m.from === 'number' && !/^đánh ở/.test(r.text)) assert.ok(r.text.includes(label(m.from)), `${kind}: "${r.text}" thiếu ${label(m.from)}`);
      seen++;
    }
    assert.ok(seen > 3 || ['banqi', 'quoridor', 'jungle'].includes(kind), `${kind} ${mode} ${seen}`);
  }
});

test('Cờ tướng ghi theo lối quen thuộc: tiến, thoái, bình, cột đếm từ bên phải mỗi bên', () => {
  const s = xq.create(), t = (g, side, key) => xq.apply(g, side, key).text;
  assert.equal(t(s, 0, '7,7-4,7'), 'Pháo 2 bình 5'); assert.equal(t(s, 0, '7,9-6,7'), 'Mã 2 tiến 3'); assert.equal(t(s, 0, '8,9-8,8'), 'Xe 1 tiến 1');
  const b = xq.apply(s, 0, '7,7-4,7').g; assert.equal(t(b, 1, '7,0-6,2'), 'Mã 8 tiến 7'); assert.equal(t(b, 1, '1,2-4,2'), 'Pháo 2 bình 5');
  const two = xq.parse(['3k5', '9', '9', '9', '4R4', '9', '4R4', '9', '9', '5K3'], 0); assert.equal(t(two, 0, '4,4-4,3'), 'Xe trước tiến 1'); assert.equal(t(two, 0, '4,6-4,7'), 'Xe sau thoái 1');
});
