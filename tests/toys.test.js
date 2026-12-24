// Phá băng PB1-PB5, Rút gỗ tháp RG1-RG5, Cá sấu răng CS1-CS4, Hải tặc đâm thùng HT1-HT4 (docs/fun-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as ice from '../js/games/fun/ice.js';
import * as tower from '../js/games/fun/tower.js';
import * as croc from '../js/games/fun/croc.js';
import * as pirate from '../js/games/fun/pirate.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const R = seeded(5);

test('PB1-PB2: không gõ được ô giữa, gõ ô còn nguyên', () => {
  const g = ice.create(['a', 'b'], {}, R);
  assert.equal(g.cells.filter(Boolean).length, 49);
  assert.throws(() => ice.apply(g, 'a', { kind: 'hit', i: ice.CENTER }, R));
  ice.apply(g, 'a', { kind: 'hit', i: 0 }, R);
  assert.equal(g.cells[0], false);
  assert.throws(() => ice.apply(g, 'b', { kind: 'hit', i: 0 }, R), /còn nguyên/);
});

test('PB3: ô không nối ra khung hoặc chỉ còn 1 ô giữ thì rơi', () => {
  const g = ice.create(['a', 'b'], {}, R);
  // isolate cell 8 (row 1, col 1): its neighbours 1, 7, 9, 15; it is not on the frame
  for (const i of [1, 7, 9]) g.cells[i] = false;
  ice.apply(g, 'a', { kind: 'hit', i: 15 }, R);
  assert.equal(g.cells[8], false, 'ô 8 hết chỗ bám nên rơi');
  const h = ice.create(['a', 'b'], {}, R);
  for (const i of [1, 7]) h.cells[i] = false;
  ice.apply(h, 'a', { kind: 'hit', i: 9 }, R);
  assert.equal(h.cells[8], false, 'ô 8 chỉ còn ô 15 giữ nên rơi');
  assert.equal(h.cells[0], true, 'ô góc sát khung không rơi');
});

test('PB4: ô giữa rơi thì người vừa gõ thua', () => {
  const g = ice.create(['a', 'b'], {}, R);
  const c = ice.CENTER;
  for (const i of [c - 1, c + 1, c - 7]) g.cells[i] = false;
  ice.apply(g, 'a', { kind: 'hit', i: c + 7 }, R);
  assert.equal(g.cells[c], false);
  assert.deepEqual(ice.end(g).losers, ['a']);
});

test('RG1-RG3: tháp 18 tầng, không rút ở tầng trên cùng, không làm trống tầng', () => {
  const g = tower.create(['a', 'b'], {}, () => 0.99); // never falls
  assert.equal(g.levels.length, 18);
  assert.throws(() => tower.apply(g, 'a', { kind: 'pull', level: 17, slot: 0 }, R));
  tower.apply(g, 'a', { kind: 'pull', level: 0, slot: 1 }, () => 0.99);
  assert.deepEqual(g.levels[0], [true, false, true]);
  assert.deepEqual(g.levels[18], [true, false, false], 'thanh rút ra đặt lên đỉnh');
  assert.throws(() => tower.apply(g, 'b', { kind: 'pull', level: 17, slot: 0 }, R), /tầng/, 'tầng dưới tầng chưa đủ');
  tower.apply(g, 'b', { kind: 'pull', level: 0, slot: 0 }, () => 0.99);
  assert.throws(() => tower.apply(g, 'a', { kind: 'pull', level: 0, slot: 2 }, R), /trống/);
});

test('RG4-RG5: xác suất đổ theo công thức, đổ ở lượt ai thì người đó thua', () => {
  const g = tower.create(['a', 'b'], {}, R);
  assert.ok(Math.abs(tower.risk(g, 0, 1) - (0.02 + 18 * 0.003)) < 1e-9, 'rút thanh giữa: không tạo tầng yếu');
  assert.ok(Math.abs(tower.risk(g, 0, 0) - (0.02 + 18 * 0.003)) < 1e-9);
  g.levels[0] = [true, false, true];
  assert.ok(Math.abs(tower.risk(g, 0, 0) - (0.02 + 0.06 + 0.30 + 18 * 0.003)) < 1e-9, 'còn 1 thanh mép: tầng yếu mới');
  tower.apply(g, 'a', { kind: 'pull', level: 0, slot: 0 }, () => 0.01);
  assert.deepEqual(tower.end(g).losers, ['a']);
});

test('CS1-CS3: ấn trúng răng đau thì thua; kiểu loại dần chơi tới khi còn 1 người', () => {
  const g = croc.create(['a', 'b', 'c'], {}, R);
  assert.equal(g.pressed.length, 13);
  const safe = [...Array(13).keys()].find((i) => i !== g.bad);
  croc.apply(g, 'a', { kind: 'pick', i: safe }, R);
  assert.throws(() => croc.apply(g, 'b', { kind: 'pick', i: safe }, R));
  croc.apply(g, 'b', { kind: 'pick', i: g.bad }, R);
  assert.deepEqual(croc.end(g).losers, ['b']);
  const h = croc.create(['a', 'b', 'c'], { mode: 'last' }, R);
  croc.apply(h, 'a', { kind: 'pick', i: h.bad }, R);
  assert.equal(croc.end(h), null);
  assert.ok(h.out.includes('a'));
  assert.equal(h.pressed.filter(Boolean).length, 0, 'miệng mới');
  croc.apply(h, croc.waitingOn(h)[0], { kind: 'pick', i: h.bad }, R);
  assert.equal(croc.end(h).winners.length, 1);
});

test('HT1-HT3: thùng 24 lỗ, kiểu bật trúng là thắng', () => {
  const g = pirate.create(['a', 'b'], { mode: 'win' }, R);
  assert.equal(g.pressed.length, 24);
  pirate.apply(g, 'a', { kind: 'pick', i: g.bad }, R);
  assert.deepEqual(pirate.end(g).winners, ['a']);
  const h = pirate.create(['a', 'b'], {}, R);
  pirate.apply(h, 'a', { kind: 'pick', i: h.bad }, R);
  assert.deepEqual(pirate.end(h).losers, ['a']);
});

test('PB5, RG5, CS4, HT4: bot đấu bot và hết giờ luôn kết thúc', () => {
  for (const kind of ['ice', 'tower', 'croc', 'pirate']) for (const n of [2, 4, 8]) for (const level of ['easy', 'hard']) for (let seed = 1; seed <= 4; seed++) {
    const rng = seeded(seed * 13 + n);
    let s = createGame({ seats: Array.from({ length: n }, (_, i) => 'p' + i), kind, opts: kind === 'croc' && seed % 2 ? { mode: 'last' } : {}, rng });
    for (let k = 0; k < 3000 && s.phase === 'play'; k++) {
      if (k % 5 === 4) { s = timeout(s, rng); continue; }
      const u = publicFor(s).waiting[0];
      s = submit(s, u, think(kind, privateFor(s, u).view, publicFor(s), u, level, rng), rng);
    }
    assert.equal(s.phase, 'over', `${kind} ${n} người ${level} seed ${seed}`);
  }
});
