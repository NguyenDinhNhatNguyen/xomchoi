// Xây tháp, Đua bấm, Nhảy né: TN1-TN4, TH1-TH5, DB1-DB4, NN1-NN5 (docs/fun-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as ST from '../js/games/fun/stack.js';
import * as DA from '../js/games/fun/dash.js';
import * as HO from '../js/games/fun/hop.js';
import { GAMES, createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';

const rngOf = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const start = (kind, seats, mode, sec) => createGame({ kind, seats, opts: { mode, sec }, rng: rngOf(9) });
const rep = (s, u, x) => ({ kind: 'state', ...s.g.runs[u], ...x });
const far = (t) => ({ t, dist: Math.round(HO.distAt(t)) });

test('TN1: 1-6 người, dữ liệu gửi riêng không lặp lại', () => {
  for (const k of ['stack', 'dash', 'hop']) {
    assert.deepEqual([GAMES[k].MIN, GAMES[k].MAX], [1, 6]);
    const s = start(k, ['a', 'b']);
    assert.deepEqual(privateFor(s, 'a').view, {});
    assert.deepEqual(Object.keys(publicFor(s).view.runs), ['a', 'b']);
  }
});

test('TN4: mất kết nối thì đứng ngoài, tải lại thì chơi tiếp từ lần gửi cuối', () => {
  let s = start('stack', ['a', 'b', 'c']);
  s = submit(s, 'a', { kind: 'gone' });
  assert.deepEqual([s.g.outs, s.phase], [['a'], 'play']);
  assert.throws(() => submit(s, 'a', rep(s, 'a', { t: 10 })));
  const w = ST.make(3, 'race', null, 60000); ST.tick(w, 700); ST.press(w);
  const again = ST.make(3, 'race', ST.report(w), 60000);
  assert.deepEqual(ST.report(again), ST.report(w));
  const d = DA.make(3, 'run', null, 60000); DA.tick(d, 500); DA.press(d);
  assert.deepEqual(DA.report(DA.make(3, 'run', DA.report(d), 60000)), DA.report(d));
  const h = HO.make(3, 'three', null, 180000); HO.tick(h, 1000);
  assert.deepEqual(HO.report(HO.make(3, 'three', HO.report(h), 180000)), HO.report(h));
});

// ---------- Xây tháp ----------
const put = (w, x) => ST.land(w, x), miss = (w) => ST.land(w, w.tower.at(-1)[0] - w.wide - 1);
test('TH1: phần lệch bị cắt, khối sau rộng bằng phần khớp', () => {
  const w = ST.make(1, 'race', null, 60000), [x, wide] = w.tower.at(-1);
  put(w, x + 100);
  assert.deepEqual([w.tower.at(-1), w.floors, w.wide], [[x + 100, wide - 100], 1, wide - 100]);
  put(w, x + 50);
  assert.deepEqual(w.tower.at(-1), [x + 100, wide - 150]);
});
test('TH1: khối chạy qua lại trong sân, bấm là thả', () => {
  const w = ST.make(1, 'race', null, 60000), xs = [];
  for (let i = 0; i < 400; i++) { ST.tick(w, 10); xs.push(ST.at(w)); }
  assert.ok(Math.min(...xs) >= 0 && Math.max(...xs) + w.wide <= ST.FIELD && Math.max(...xs) - Math.min(...xs) > 500);
  ST.press(w);
  assert.ok(w.floors === 1 || w.miss);
});
test('TH2: lệch dưới 4% là khớp, khớp 3 lần liền thì rộng thêm 8%, không quá bề rộng đầu', () => {
  const w = ST.make(1, 'race', null, 60000), x = w.tower[0][0];
  put(w, x + 15);
  assert.deepEqual([w.tower.at(-1), w.perfect], [[x, 400], 1]);
  put(w, x + 16);
  assert.equal(w.wide, 384);
  put(w, x + 116); // 284 wide
  for (let k = 0; k < 3; k++) put(w, w.tower.at(-1)[0]);
  assert.equal(w.wide, 284 + 32);
  for (let k = 0; k < 30; k++) put(w, w.tower.at(-1)[0]);
  assert.equal(w.wide, 400);
  assert.ok(w.tower.every(([a, b]) => a >= 0 && a + b <= ST.FIELD));
});
test('TH3: nhanh dần rồi giữ nguyên', () => {
  assert.ok(ST.speed(0) < ST.speed(10) && ST.speed(10) < ST.speed(30));
  assert.equal(ST.speed(200), ST.speed(500));
});
test('TH4: thả trượt mất 3 tầng, hết giờ cao nhất thắng', () => {
  const w = ST.make(1, 'race', null, 60000);
  for (let k = 0; k < 5; k++) put(w, w.tower.at(-1)[0] + 20);
  const wide = w.tower[2][1];
  miss(w);
  assert.deepEqual([w.floors, w.wide, w.out], [2, wide, false]);
  miss(w); assert.equal(w.floors, 0);
  miss(w); assert.deepEqual([w.floors, w.tower.length], [0, 1]);
  let s = start('stack', ['a', 'b'], 'race', 60);
  s = submit(s, 'a', rep(s, 'a', { t: 5000, floors: 9 }));
  s = submit(s, 'b', rep(s, 'b', { t: 5000, floors: 7 }));
  s = submit(s, 'b', rep(s, 'b', { t: 60000, out: true }));
  assert.equal(s.phase, 'play');
  s = submit(s, 'a', rep(s, 'a', { t: 60000, out: true }));
  assert.deepEqual([s.phase, s.result.winners], ['over', ['a']]);
});
test('TH5: Trụ lại, thả trượt là dừng, hòa thì so số lần khớp', () => {
  const w = ST.make(1, 'last', null, 60000);
  put(w, w.tower[0][0]); miss(w);
  assert.deepEqual([w.out, w.floors], [true, 1]);
  let s = start('stack', ['a', 'b', 'c'], 'last');
  s = submit(s, 'a', rep(s, 'a', { t: 9000, floors: 8, perfect: 2, out: true }));
  s = submit(s, 'b', rep(s, 'b', { t: 9000, floors: 8, perfect: 3, out: true }));
  assert.equal(s.phase, 'play');
  s = submit(s, 'c', rep(s, 'c', { t: 9000, floors: 8, perfect: 1 }));
  assert.equal(s.phase, 'play', 'c chưa vượt qua người cao nhất');
  const won = submit(s, 'c', rep(s, 'c', { t: 9900, floors: 9 }));
  assert.deepEqual([won.phase, won.result.winners], ['over', ['c']]);
  assert.deepEqual(submit(s, 'c', rep(s, 'c', { t: 9900, out: true })).result.winners, ['b']);
});

// ---------- Đua bấm ----------
const tap = (w, ms) => { DA.tick(w, ms); DA.press(w); };
test('DB2: 100 bước, mỗi lần bấm một bước, tối đa 12 bước mỗi giây', () => {
  const w = DA.make(1, 'run', null, 60000);
  assert.equal(w.len, 100);
  tap(w, 100); tap(w, 10); tap(w, 10);
  assert.equal(w.pos, 1);
  for (let k = 0; k < 200 && !w.out; k++) tap(w, 100);
  assert.deepEqual([w.pos, w.out, w.ms], [100, true, 10020]);
  const fast = DA.make(1, 'run', null, 60000);
  for (let k = 0; k < 100; k++) tap(fast, 10);
  assert.ok(fast.pos <= 12);
});
test('DB3: đèn đỏ lùi 5 bước, đèn vàng báo trước 0,6 giây, cùng hạt giống cùng đèn', () => {
  const L = DA.lights(5);
  assert.deepEqual(L, DA.lights(5));
  assert.notDeepEqual(L, DA.lights(6));
  L.forEach(([c, a, b], i) => { if (i % 3 === 1) assert.deepEqual([c, b - a], ['yellow', 600]); assert.equal(c, ['green', 'yellow', 'red'][i % 3]); if (i) assert.equal(a, L[i - 1][2]); });
  assert.ok(L.at(-1)[2] >= 60000);
  const w = DA.make(5, 'lights', null, 60000), red = L[2][1];
  assert.equal(w.len, 60);
  while (w.t < L[0][2] - 100) tap(w, 100);
  const p = w.pos;
  DA.tick(w, red - w.t + 10); DA.press(w);
  assert.equal(w.pos, Math.max(0, p - 5));
  DA.tick(w, 200); DA.press(w);
  assert.equal(w.pos, Math.max(0, p - 5), 'đang ngã thì bấm không tính');
  assert.equal(GAMES.dash.MODES[0][0], 'lights');
});
test('DB1, DB4: xếp theo đồng hồ từng máy, người khác có thêm 5 giây', () => {
  let s = start('dash', ['a', 'b', 'c'], 'run');
  s = submit(s, 'a', rep(s, 'a', { t: 12000, pos: 100, ms: 12000, out: true }));
  s = submit(s, 'b', rep(s, 'b', { t: 11000, pos: 90 }));
  s = submit(s, 'c', rep(s, 'c', { t: 16900, pos: 80 }));
  assert.equal(s.phase, 'play');
  s = submit(s, 'b', rep(s, 'b', { t: 11900, pos: 100, ms: 11900, out: true })); // arrived later, ran faster
  s = submit(s, 'c', rep(s, 'c', { t: 17001, pos: 81 }));
  assert.deepEqual([s.phase, s.result.winners], ['over', ['b']]);
  let n = start('dash', ['a', 'b'], 'run');
  n = submit(n, 'a', rep(n, 'a', { t: 5000, pos: 20 }));
  assert.deepEqual(timeout(n).result.winners, ['a']);
});

// ---------- Nhảy né ----------
test('NN1: đường nhanh dần có mức tối đa, giữ lâu thì nhảy cao hơn, cùng hạt giống cùng chướng ngại', () => {
  const v = (t) => HO.distAt(t + 1000) - HO.distAt(t);
  assert.ok(v(0) < v(20000) && Math.abs(v(90000) - v(120000)) < 1e-6);
  const top = (hold) => { const w = HO.make(1, 'one', null, 180000); let m = 0; HO.press(w); if (!hold) HO.release(w); for (let k = 0; k < 60; k++) { HO.tick(w, 1000 / 60); m = Math.max(m, w.y); } return m; };
  assert.ok(top(true) > top(false) * 1.3);
  assert.deepEqual(HO.course(7), HO.course(7));
  assert.notDeepEqual(HO.course(7), HO.course(8));
  assert.deepEqual([...new Set(HO.course(7).map((o) => o.k))].sort(), ['fence', 'puddle', 'straw']);
});
test('NN2: 200 đường khác nhau đều chạy hết 3 phút được', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const w = HO.make(seed, 'one', null, 180000);
    while (!w.out && w.t < 180000) { HO.pilot(w); HO.tick(w, 1000 / 60); }
    assert.ok(w.t >= 180000, `đường ${seed} vấp ở ${Math.round(w.dist)}`);
  }
});
test('NN3, NN4: vấp là dừng, hoặc mất một trong ba mạng và 1,5 giây không vấp tiếp', () => {
  const one = HO.make(4, 'one', null, 180000); HO.tick(one, 20000);
  assert.deepEqual([one.out, one.lives], [true, 0]);
  const w = HO.make(4, 'three', null, 180000);
  while (w.lives === 3) HO.tick(w, 10);
  const t = w.t;
  while (w.t < t + 1450) HO.tick(w, 10);
  assert.equal(w.lives, 2);
  HO.tick(w, 60000);
  assert.deepEqual([w.lives, w.out], [0, true]);
});
test('NN5: người cuối phải vượt người xa nhất thì ván mới dừng', () => {
  let s = start('hop', ['a', 'b'], 'one');
  s = submit(s, 'a', rep(s, 'a', { ...far(20000), lives: 0, out: true }));
  s = submit(s, 'b', rep(s, 'b', far(19000)));
  assert.equal(s.phase, 'play');
  assert.deepEqual(submit(s, 'b', rep(s, 'b', { ...far(19500), lives: 0, out: true })).result.winners, ['a']);
  s = submit(s, 'b', rep(s, 'b', far(20500)));
  assert.deepEqual([s.phase, s.result.winners], ['over', ['b']]);
});

test('Báo cáo gian bị từ chối', () => {
  const no = (kind, mode, x) => { const s = start(kind, ['a', 'b'], mode); assert.throws(() => submit(s, 'a', rep(s, 'a', x)), undefined, `${kind} ${JSON.stringify(x)}`); };
  no('stack', 'race', { t: 1000, floors: 50 });
  no('stack', 'race', { t: 1000, floors: 1.5 });
  no('stack', 'race', { t: 1000, tower: [[0, 9999]] });
  no('stack', 'race', { t: 1000, tower: 'x' });
  no('stack', 'race', { t: -5 });
  no('stack', 'race', { t: 1e9 });
  no('dash', 'run', { t: 1000, pos: 60 });
  no('dash', 'run', { t: 9000, pos: 90, ms: 9000, out: true });
  no('dash', 'run', { t: 20000, pos: 100, ms: 3000, out: true });
  no('hop', 'one', { t: 1000, dist: 9000 });
  no('hop', 'three', { ...far(1000), lives: 9 });
  no('hop', 'three', { ...far(1000), lives: 2, out: true });
});

test('Bot đấu bot: cả sáu kiểu đều kết thúc, bot khó hơn bot dễ', () => {
  for (const kind of ['stack', 'dash', 'hop']) for (const [mode] of GAMES[kind].MODES) {
    const wins = { easy: 0, medium: 0, hard: 0 };
    for (let k = 1; k <= 30; k++) {
      const rng = rngOf(k * 31), lv = { a: 'easy', b: 'medium', c: 'hard' };
      let s = createGame({ kind, seats: ['a', 'b', 'c'], opts: { mode }, rng }), n = 0;
      while (s.phase === 'play') {
        assert.ok(++n < 400, `${kind} ${mode} không kết thúc`);
        for (const u of publicFor(s).waiting) { if (s.phase !== 'play') break; s = submit(s, u, think(kind, {}, publicFor(s), u, lv[u], rng)); }
      }
      for (const u of s.result.winners) wins[lv[u]]++;
    }
    assert.ok(wins.hard > wins.easy, `${kind} ${mode} ${JSON.stringify(wins)}`);
  }
});
