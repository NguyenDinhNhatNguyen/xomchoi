// Đập nhanh DN1-DN6, Tìm hình chung TH1-TH6, Đào vàng DV1-DV10 (docs/fun-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as dn from '../js/games/fun/slap.js';
import * as th from '../js/games/fun/spot.js';
import * as dv from '../js/games/fun/gold.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);

// ---------- Đập nhanh ----------
test('DN1: 54 lá, chia đều', () => {
  const g = dn.create(['a', 'b', 'c', 'd'], {}, seeded(1));
  assert.deepEqual(Object.values(g.piles).map((p) => p.length), [13, 13, 13, 13]);
  const all = dn.create(['a', 'b'], {}, seeded(1));
  const cards = [...all.piles.a, ...all.piles.b];
  assert.equal(cards.length, 54);
  assert.equal(cards.filter((x) => x === dn.SLAP).length, 6);
});

test('DN2-DN3: máy lật lần lượt; đập đúng lấy cả chồng giữa', () => {
  const g = dn.create(['a', 'b'], {}, seeded(2));
  g.piles.a = ['🍎', '🍌']; g.piles.b = ['🍎', '🍇'];
  dn.timeout(g); dn.timeout(g);
  assert.deepEqual(g.mid, ['🍎', '🍎']);
  dn.apply(g, 'b', { kind: 'slap', at: g.flips });
  assert.deepEqual(g.piles.b, ['🍇', '🍎', '🍎']);
  assert.equal(g.mid.length, 0);
  g.piles.a = [dn.SLAP];
  dn.timeout(g);
  dn.apply(g, 'a', { kind: 'slap', at: g.flips });
  assert.deepEqual(g.piles.a, [dn.SLAP]);
});

test('DN4: đập sai mất 2 lá, đập trễ thì không sao', () => {
  const g = dn.create(['a', 'b'], {}, seeded(3));
  g.piles.a = ['🍎', '🍌', '🍉']; g.piles.b = ['🍇', '🍓'];
  dn.timeout(g);
  dn.apply(g, 'b', { kind: 'slap', at: g.flips });
  assert.deepEqual(g.piles.b, []);
  assert.deepEqual(g.mid, ['🍇', '🍓', '🍎']);
  assert.throws(() => dn.apply(g, 'a', { kind: 'slap', at: g.flips - 1 }), /Chậm/);
});

test('DN5-DN6: hết lá vẫn đập được; kết thúc khi một người giữ hết bài', () => {
  const g = dn.create(['a', 'b'], {}, seeded(4));
  g.piles.a = [dn.SLAP]; g.piles.b = [];
  dn.timeout(g);
  assert.equal(dn.end(g), null, 'chồng giữa còn lá thì chưa xong');
  dn.apply(g, 'b', { kind: 'slap', at: g.flips });
  assert.deepEqual(dn.end(g).winners, ['b']);
  const h = dn.create(['a', 'b'], {}, seeded(5));
  h.flips = dn.FLIP_CAP;
  assert.ok(dn.end(h));
});

// ---------- Tìm hình chung ----------
test('TH1: 57 lá 8 hình, hai lá bất kỳ có đúng một hình chung', () => {
  const d = th.makeDeck();
  assert.equal(d.length, 57);
  assert.equal(new Set(th.SYMBOLS).size, 57);
  for (const c of d) { assert.equal(c.length, 8); assert.equal(new Set(c).size, 8); }
  for (let i = 0; i < d.length; i++) for (let j = i + 1; j < d.length; j++) assert.equal(d[i].filter((x) => d[j].includes(x)).length, 1);
});

test('TH2-TH4: chạm đúng lấy lá giữa, chạm sai bị khóa tới lá sau', () => {
  const g = th.create(['a', 'b'], {}, seeded(6));
  const right = th.common(g.tops.a, g.mid), wrong = g.tops.a.find((s) => s !== right);
  th.apply(g, 'a', { kind: 'tap', sym: wrong, at: g.deck.length });
  assert.ok(g.locked.includes('a'));
  assert.throws(() => th.apply(g, 'a', { kind: 'tap', sym: right, at: g.deck.length }), /khóa/);
  assert.deepEqual(th.waitingOn(g), ['b']);
  const mid = g.mid, rb = th.common(g.tops.b, mid);
  th.apply(g, 'b', { kind: 'tap', sym: rb, at: g.deck.length });
  assert.deepEqual(g.tops.b, mid);
  assert.equal(g.won.b, 1);
  assert.deepEqual(g.locked, [], 'lá mới thì hết khóa');
});

test('TH5-TH6: hết giờ thì bỏ lá giữa; hết lá thì kết thúc', () => {
  const g = th.create(['a', 'b'], {}, seeded(7));
  const n = g.deck.length;
  th.timeout(g);
  assert.equal(g.deck.length, n - 1);
  while (g.mid) th.timeout(g);
  assert.ok(th.end(g));
});

// ---------- Đào vàng ----------
const dvGame = (n, seed = 1) => dv.create(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'].slice(0, n), {}, seeded(seed));
const card = (s, dead = false) => ({ t: 'path', s, dead });

test('DV1, DV3: số kẻ phá ngầm và số lá trên tay', () => {
  for (const [n, bad, hand] of [[3, 1, 6], [4, 1, 6], [5, 2, 6], [6, 2, 5], [7, 3, 5], [8, 3, 4], [10, 4, 4]]) {
    const g = dvGame(n);
    assert.equal(Object.values(g.role).filter((r) => r === 'bad').length, bad, `${n} người`);
    assert.equal(g.hands.a.length, hand);
  }
  assert.equal(dv.makeDeck(seeded(1)).filter((c) => c.t === 'path').length, 40);
  const g = dvGame(4);
  assert.equal(dv.view(g, 'a').role, g.role.a);
  assert.equal(dv.view(g, 'b').hand, g.hands.b);
  assert.equal(dv.view(g, null).role, null, 'người xem không thấy phe ai');
});

test('DV5: đặt đường hầm phải khớp cạnh và nối về cửa hầm', () => {
  const g = dvGame(3);
  assert.ok(dv.canPlace(g, 2, 1, '0101'), 'nối thẳng từ cửa hầm');
  assert.ok(!dv.canPlace(g, 2, 2, '0101'), 'không chạm lá nào');
  assert.ok(!dv.canPlace(g, 2, 1, '1010'), 'cửa hầm mở sang đông, lá này đóng phía tây');
  g.board[2 * 9 + 1] = { s: '0101', dead: true };
  assert.ok(!dv.canPlace(g, 2, 2, '0101'), 'lá cụt không dẫn tiếp');
  g.board[2 * 9 + 1] = { s: '0101', dead: false };
  assert.ok(dv.canPlace(g, 2, 2, '0101'));
  g.turn = 0; g.broken.a = true; g.hands.a[0] = card('0101');
  assert.throws(() => dv.apply(g, 'a', { kind: 'path', i: 0, r: 2, c: 2 }, seeded(1)), /gãy/);
  assert.ok(dv.placements(g, card('0110')).some((p) => p.flip), 'được xoay lá');
});

test('DV6: gãy cuốc, sửa cuốc, đèn soi, sập hầm', () => {
  const g = dvGame(3);
  g.turn = 0;
  g.hands.a = [{ t: 'break' }, { t: 'peek' }]; g.hands.b = [{ t: 'fix' }, { t: 'collapse' }]; g.hands.c = [{ t: 'fix' }];
  dv.apply(g, 'a', { kind: 'break', i: 0, target: 'b' }, seeded(1));
  assert.equal(g.broken.b, true);
  g.board[2 * 9 + 1] = { s: '0101', dead: false };
  assert.throws(() => dv.apply(g, 'b', { kind: 'collapse', i: 1, r: 2, c: 0 }, seeded(1)), /sập/);
  dv.apply(g, 'b', { kind: 'collapse', i: 1, r: 2, c: 1 }, seeded(1));
  assert.equal(g.board[2 * 9 + 1], null);
  dv.apply(g, 'c', { kind: 'fix', i: 0, target: 'b' }, seeded(1));
  assert.equal(g.broken.b, false);
  dv.apply(g, 'a', { kind: 'peek', i: 0, goal: 1 }, seeded(1));
  assert.deepEqual(dv.view(g, 'a').peeks, [{ goal: 1, gold: g.gold === 1 }]);
  assert.deepEqual(dv.view(g, 'b').peeks, [], 'chỉ người soi mới thấy');
});

test('DV7, DV9: tới vàng thì thợ đào thắng vòng và được 2 điểm', () => {
  const g = dvGame(3, 4);
  for (let c = 1; c <= 7; c++) g.board[g.gold * 2 * 9 + c] = null;
  const row = [0, 2, 4][g.gold];
  // straight tunnel from the start column toward the gold row
  for (let r = Math.min(2, row); r <= Math.max(2, row); r++) g.board[r * 9 + 1] = { s: '1111', dead: false };
  for (let c = 2; c <= 6; c++) g.board[row * 9 + c] = { s: '0101', dead: false };
  g.turn = 0; g.hands.a[0] = card('0101');
  const miners = g.seats.filter((u) => g.role[u] === 'miner');
  dv.apply(g, 'a', { kind: 'path', i: 0, r: row, c: 7 }, seeded(2));
  assert.equal(g.round, 2);
  assert.equal(g.result.minersWin, true);
  for (const u of miners) assert.equal(g.scores[u], 2);
});

test('DV7: chạm ô đá thì lật ra và chơi tiếp', () => {
  const g = dvGame(3, 5);
  const rock = [0, 1, 2].find((i) => i !== g.gold), row = [0, 2, 4][rock];
  for (let r = Math.min(2, row); r <= Math.max(2, row); r++) g.board[r * 9 + 1] = { s: '1111', dead: false };
  for (let c = 2; c <= 6; c++) g.board[row * 9 + c] = { s: '0101', dead: false };
  g.turn = 0; g.hands.a[0] = card('0101');
  dv.apply(g, 'a', { kind: 'path', i: 0, r: row, c: 7 }, seeded(2));
  assert.equal(g.round, 1);
  assert.equal(g.revealed[rock], true);
  assert.equal(dv.view(g, 'b').revealed[rock], true);
});

test('DV8, DV10: hết bài thì kẻ phá ngầm thắng vòng; sau 3 vòng thì kết thúc', () => {
  const g = dvGame(4, 6);
  for (let round = 1; round <= 3; round++) {
    const bad = g.seats.filter((u) => g.role[u] === 'bad');
    const before = bad.map((u) => g.scores[u]);
    g.deck = [];
    for (let k = 0; k < 200 && g.round === round && !g.done; k++) dv.timeout(g, seeded(k));
    bad.forEach((u, k) => assert.equal(g.scores[u], before[k] + 3));
  }
  assert.ok(dv.end(g));
});

// ---------- bots ----------
test('Bot đấu bot: Đập nhanh, Tìm hình chung, Đào vàng đều kết thúc', () => {
  const run = (kind, n, level, seed) => {
    const rng = seeded(seed);
    const seats = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].slice(0, n);
    let s = createGame({ seats, kind, rng });
    for (let k = 0; k < 20000 && s.phase === 'play'; k++) {
      let acted = false;
      for (const u of publicFor(s).waiting) {
        const a = think(kind, privateFor(s, u).view, publicFor(s), u, level, rng);
        if (!a) continue;
        s = submit(s, u, a, rng); acted = true; break;
      }
      if (!acted) s = timeout(s, rng);
    }
    return s;
  };
  for (const level of ['easy', 'hard']) for (const seed of [1, 2]) {
    assert.equal(run('slap', 3, level, seed).phase, 'over', `slap ${level} ${seed}`);
    assert.equal(run('spot', 3, level, seed).phase, 'over', `spot ${level} ${seed}`);
    const g = run('gold', 5, level, seed);
    assert.equal(g.phase, 'over', `gold ${level} ${seed}`);
  }
});

test('DN4: chồng vừa bị lấy thì ai đập sau, kể cả người vừa lấy chạm hai lần, không bị phạt', () => {
  const g = dn.create(['a', 'b'], {}, seeded(3));
  g.piles.a = [dn.SLAP, '🍌', '🍉']; g.piles.b = ['🍇', '🍓', '🍒'];
  dn.timeout(g);
  dn.apply(g, 'a', { kind: 'slap', at: g.flips });
  for (const u of ['a', 'b']) assert.throws(() => dn.apply(g, u, { kind: 'slap', at: g.flips }), /Chậm/);
  assert.deepEqual([g.piles.a.length, g.piles.b.length], [3, 3]);
  dn.timeout(g);
  dn.apply(g, 'a', { kind: 'slap', at: g.flips });
  assert.equal(g.last.ok, false, 'lá mới lật thì đập sai vẫn bị phạt');
});

test('Đập xong thì nói rõ vì sao đúng, vì sao sai', () => {
  const play = (mid, ten) => { const g = dn.create(['a', 'b'], { mode: ten ? 'ten' : 'fruit' }, seeded(3)); g.mid = mid; dn.apply(g, 'a', { kind: 'slap', at: 0 }); return dn.view(g).last.why; };
  assert.match(play([dn.SLAP]), /bàn tay/);
  assert.match(play(['🍎', '🍎']), /giống nhau/);
  assert.match(play(['4', '6'], true), /bằng 10/);
  assert.match(play(['🍎', '🍌']), /khác nhau/);
});
