// Board bots: from the plan's requirements, not from the bot's output.
import test from 'node:test';
import assert from 'node:assert/strict';
import { think } from '../js/games/board/bot.js';
import { VARIANTS, createGame, submit } from '../js/games/board/engine.js';
import * as chess from '../js/games/board/chess.js';
import * as xq from '../js/games/board/xiangqi.js';
import * as caro from '../js/games/board/caro.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const wrap = (kind, g, opts = {}) => ({ kind, opts, g, phase: 'play', offer: null });

test('cờ vua: mức vừa và khó thấy nước chiếu hết trong 1 nước', () => {
  for (const level of ['medium', 'hard']) {
    const g = chess.parse('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1');
    const a = think(wrap('chess', g), 0, level, seeded(1));
    assert.deepEqual(chess.end(chess.apply(g, 0, a.key).g)?.winner, 0, level);
  }
});

test('cờ tướng: mức vừa và khó thấy nước chiếu hết trong 1 nước', () => {
  for (const level of ['medium', 'hard']) {
    const g = xq.parse(['3pkp3', 'R8', '9', '9', '9', '8R', '9', '9', '9', '3K5'], 0);
    const a = think(wrap('xiangqi', g), 0, level, seeded(2));
    assert.equal(xq.end(xq.apply(g, 0, a.key).g)?.winner, 0, level);
  }
});

test('cờ vua: mức vừa không để mất Hậu khi có nước tránh', () => {
  const g = chess.parse('4k3/8/8/3p4/4Q3/8/8/4K3 w - - 0 1');
  const a = think(wrap('chess', g), 0, 'medium', seeded(3));
  const after = chess.apply(g, 0, a.key).g;
  for (const r of chess.moves(after, 1)) {
    const next = chess.apply(after, 1, r.key).g;
    assert.ok(next.cells.some((c) => c?.p === 'Q' && c.s === 0), `Hậu mất sau ${a.key} ${r.key}`);
  }
});

test('cờ caro: bot chặn chuỗi 4 của đối thủ', () => {
  const g = caro.create({ block: true });
  const at = (r, c) => r * 15 + c;
  for (const c of [5, 6, 7, 8]) g.cells[at(7, c)] = 1;
  g.cells[at(7, 4)] = 0; g.cells[at(3, 3)] = 0; g.cells[at(10, 12)] = 0;
  for (const level of ['medium', 'hard']) {
    const a = think(wrap('caro', g), 0, level, seeded(4));
    assert.equal(caro.moves(g, 0).find((m) => m.key === a.key).to, at(7, 9), level);
  }
});

test('xin hòa: bot luôn từ chối, không tới lượt thì không làm gì', () => {
  const s = createGame({ seats: ['a', 'bot_1'], kind: 'caro' });
  assert.equal(think(s, 1, 'medium'), null);
  const offered = submit(s, 'a', { kind: 'offer' });
  assert.deepEqual(think(offered, 1, 'medium'), { kind: 'decline' });
});

test('quân úp: bot không đọc quân ẩn', () => {
  const rng = seeded(9);
  for (const [kind, opts] of [['banqi', {}], ['xiangqi', { mode: 'dark' }], ['jungle', { mode: 'dark' }], ['army', { mode: 'small' }]]) {
    let s = createGame({ seats: ['a', 'b'], kind, opts, rng });
    if (kind === 'army') { s = submit(s, 'a', { kind: 'move', key: 'ready' }); s = submit(s, 'b', { kind: 'move', key: 'ready' }); }
    const side = VARIANTS[kind].toMove(s.g)[0];
    // swap two pieces the bot cannot see: face-down cells, or the opponent's ranks in army chess
    const hiddenIdx = s.g.cells.map((c, i) => (c && (c.up === false || c.hid || (kind === 'army' && c.s !== side)) ? i : -1)).filter((i) => i >= 0);
    const [i, j] = hiddenIdx.filter((k) => JSON.stringify(s.g.cells[k]) !== JSON.stringify(s.g.cells[hiddenIdx[0]])).length
      ? [hiddenIdx[0], hiddenIdx.find((k) => JSON.stringify(s.g.cells[k]) !== JSON.stringify(s.g.cells[hiddenIdx[0]]))] : [hiddenIdx[0], hiddenIdx[1]];
    const t = structuredClone(s);
    const swapField = kind === 'army' ? 'p' : 'real' in t.g.cells[i] ? 'real' : 'p';
    [t.g.cells[i][swapField], t.g.cells[j][swapField]] = [t.g.cells[j][swapField], t.g.cells[i][swapField]];
    assert.deepEqual(VARIANTS[kind].view(t.g, side), VARIANTS[kind].view(s.g, side), `${kind}: phần nhìn phải như nhau`);
    assert.deepEqual(think(t, side, 'medium', seeded(5)), think(s, side, 'medium', seeded(5)), kind);
  }
});

test('bot đánh với bot: mọi loại cờ, ván nào cũng kết thúc, không có nước trái luật', () => {
  const rng = seeded(21);
  const kinds = [['caro', {}], ['xiangqi', {}], ['xiangqi', { mode: 'dark' }], ['chess', {}], ['chess', { mode: '960' }], ['chess', { mode: 'fog' }],
    ['shogi', {}], ['banqi', {}], ['jungle', {}], ['jungle', { mode: 'dark' }], ['go', { mode: '9' }], ['army', { mode: 'small' }], ['army', { mode: 'full' }]];
  for (const [kind, opts] of kinds) {
    for (let k = 0; k < 2; k++) {
      let s = createGame({ seats: ['bot_a', 'bot_b'], kind, opts, rng });
      let n = 0;
      while (s.phase === 'play' && n++ < 1500) {
        let acted = false;
        for (const [side, u] of s.seats.entries()) {
          const a = think(s, side, k ? 'easy' : 'medium', rng, 3); // tiny time budget: medium falls back to depth 1 when time runs out
          if (!a) continue;
          s = submit(s, u, a, Date.now(), rng); // throws on an illegal move
          acted = true;
          break;
        }
        assert.ok(acted, `${kind} ${opts.mode ?? ''}: không bot nào đi được`);
      }
      assert.equal(s.phase, 'over', `${kind} ${opts.mode ?? ''} did not end`);
    }
  }
});
