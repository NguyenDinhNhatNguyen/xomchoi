// Ma sói, Ngôi làng: NL1-NL10 (docs/wolf-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as V from '../js/games/wolf/village.js';
import { botAct } from '../js/games/wolf/bot.js';

const rngOf = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const S = 'abcdefghijkl'.split('');
const make = (roles) => V.createVillage({ seats: S.slice(0, roles.length), roles, shuffle: false, rng: rngOf(1) });
const go = (s, acts, seed = 7) => { for (const [u, a] of Object.entries(acts)) s = V.submit(s, u, typeof a === 'string' ? { target: a } : a); return V.advance(s, rngOf(seed)); };
const bite = (t) => ({ target: t, use: 'bite' }), trade = (t) => ({ target: t, use: 'trade' });
const last = (s, u) => s.notes[u].at(-1);
const died = (s) => s.lines.filter((l) => l.t === 'died');
const toNight = (s) => { do s = V.advance(s, rngOf(3)); while (s.phase !== 'night' && s.phase !== 'over'); return s; };

test('NL1: mỗi người một nhà có số, ghé nhà người khác hoặc ở nhà', () => {
  const s = make(['wolf:locker', 'doctor', 'sentry', 'finder', 'trapper']);
  assert.deepEqual(S.slice(0, 5).map((u) => s.players[u].house), [1, 2, 3, 4, 5]);
  assert.deepEqual(V.actionFor(s, 'b').options, ['a', 'c', 'd', 'e']);
  assert.throws(() => V.submit(s, 'b', { target: 'b' }));
  assert.deepEqual(V.submit(s, 'b', {}).acts.b, {});
});

test('NL2 Thầy thuốc cứu chủ nhà', () => {
  const s = go(make(['wolf:locker', 'doctor', 'sentry', 'finder', 'trapper']), { a: bite('c'), b: 'c' });
  assert.deepEqual([died(s).length, s.players.c.alive, s.lines.at(-1).t], [0, true, 'peace']);
});

test('NL2 Người khóa cửa: chủ nhà không ra ngoài, và được báo', () => {
  const s = go(make(['wolf:sentry', 'locker', 'sentry', 'finder', 'trapper']), { a: bite('c'), b: 'a', c: 'd' });
  assert.equal(died(s).length, 0);
  assert.equal(last(s, 'a').t, 'locked');
  assert.deepEqual(last(s, 'c').guests, []);
});

test('NL2 Người canh đêm thấy mọi người đã ghé, trừ chính mình', () => {
  const s = go(make(['wolf:locker', 'doctor', 'sentry', 'finder', 'trapper']), { a: bite('e'), b: 'e', c: 'e' });
  assert.deepEqual(last(s, 'c'), { n: 1, t: 'watch', target: 'e', guests: ['a', 'b'] });
});

test('NL2 Người dò la nhận hai vai khác nhau, một vai là thật', () => {
  for (let k = 1; k < 30; k++) {
    const r = last(go(make(['wolf:locker', 'doctor', 'sentry', 'finder', 'trapper']), { d: 'a' }, k), 'd').roles;
    assert.ok(r.length === 2 && r[0] !== r[1] && r.includes('wolf'));
  }
});

test('NL2 Người đặt bẫy: đúng một người khách mất năng lực, nhưng vẫn bị thấy', () => {
  const base = make(['wolf:locker', 'doctor', 'sentry', 'finder', 'trapper', 'finder']);
  const s = go(base, { a: bite('c'), e: 'c' });
  assert.equal(last(s, 'a').t, 'trapped');
  assert.equal(s.players.c.alive, true);
  for (let k = 1; k < 20; k++) {
    const t = go(base, { b: 'c', d: 'c', f: 'c', e: 'c' }, k);
    assert.equal(S.slice(0, 6).filter((u) => t.notes[u].some((x) => x.t === 'trapped')).length, 1);
  }
  const w = go(make(['wolf:locker', 'doctor', 'sentry', 'finder', 'trapper']), { a: bite('d'), e: 'd', c: 'a' });
  assert.equal(w.players.d.alive, true);
});

test('NL2 Người xúi giục: từ đêm 2, hai lần, người đó có sẵn 2 phiếu', () => {
  let s = make(['wolf:locker', 'doctor', 'inciter', 'finder', 'trapper']);
  assert.equal(V.actionFor(s, 'c').can, false);
  s = toNight(go(s, { c: 'a' }));
  assert.equal(s.players.c.left, 2);
  s = go(s, { c: 'a' });
  assert.deepEqual([s.players.c.left, s.incited, V.publicFor(s).incited], [1, { a: 2 }, { a: 2 }]);
  s = V.advance(s);
  assert.equal(s.phase, 'vote');
  s = go(s, { b: 'a', d: 'a' }); // 2 + 2 of 7
  assert.deepEqual(s.lines.find((l) => l.t === 'votes'), { t: 'votes', count: { a: 4 }, need: 4 });
  assert.equal(s.winner, 'village');
});

test('NL3 Người hoang tưởng: không tác dụng, kết quả ngẫu nhiên, không ai biết trước khi hết ván', () => {
  let s = go(make(['wolf:locker', 'dreamer:doctor', 'doctor', 'finder', 'trapper', 'sentry']), { a: bite('e'), b: 'e', d: 'b' });
  assert.equal(s.players.e.alive, false);
  assert.equal(V.privateFor(s, 'b').role, 'doctor');
  assert.ok(last(s, 'd').roles.includes('doctor'));
  for (const u of S.slice(0, 6)) assert.ok(!JSON.stringify(V.privateFor(s, u)).includes('dreamer'));
  assert.ok(!JSON.stringify(V.publicFor(s)).includes('dreamer'));
  s = go(toNight(s), { a: bite('b') });
  assert.equal(died(s).at(-1).role, 'doctor');
  const seen = new Set();
  for (let k = 1; k < 40; k++) seen.add(JSON.stringify(last(go(make(['wolf:locker', 'dreamer:sentry', 'sentry', 'finder', 'trapper', 'doctor']), { b: 'c' }, k), 'b').guests));
  assert.ok(seen.size > 3);
});

test('NL3: tưởng mình khóa cửa thì không bị báo khóa hay bẫy, vì vai thật không bao giờ bị', () => {
  const s = go(make(['wolf:locker', 'dreamer:locker', 'locker', 'finder', 'trapper', 'doctor']), { a: trade('b'), c: 'b', b: 'd', e: 'd' });
  assert.deepEqual(s.notes.b, []);
});

test('NL3: vai tưởng không bao giờ là Người xúi giục và luôn là vai có trong ván', () => {
  for (let k = 1; k < 200; k++) {
    const s = V.createVillage({ seats: S.slice(0, 6 + (k % 7)), rng: rngOf(k) });
    const p = Object.values(s.players).find((x) => x.role === 'dreamer');
    assert.ok(p.fake !== 'inciter' && s.roleList.includes(p.fake));
  }
});

test('NL4 Sói: biết đồng bọn, chọn cắn hoặc nghề, cả bầy cắn tối đa một người', () => {
  const s = make(['wolf:locker', 'wolf:sentry', 'doctor', 'sentry', 'finder', 'trapper', 'inciter']);
  assert.deepEqual(V.privateFor(s, 'a').trades, { a: 'locker', b: 'sentry' });
  assert.equal(V.privateFor(s, 'c').pack, undefined);
  assert.throws(() => V.submit(s, 'a', bite('b')));
  assert.throws(() => V.submit(s, 'a', { target: 'c' }));
  assert.equal(died(go(s, { a: bite('c'), b: bite('d') })).length, 1);
  const t = go(s, { a: trade('c'), b: bite('d'), c: 'd' });
  assert.deepEqual([died(t).map((l) => l.uid), last(t, 'c').t], [['d'], 'locked']);
});

test('NL4 Sói xóa dấu và Sói đổ tội, có tác dụng tới hết ngày hôm sau', () => {
  const R = (x) => ['wolf:' + x, 'wolf:sentry', 'doctor', 'sentry', 'finder', 'trapper', 'inciter'];
  assert.equal(died(go(make(R('eraser')), { a: trade('d'), b: bite('d') }))[0].role, null);
  const s = go(make(R('framer')), { a: trade('d'), b: bite('d') });
  assert.equal(died(s)[0].role, 'wolf');
  assert.ok(!JSON.stringify(V.publicFor(s)).includes('framed'));
  let t = go(toNight(make(R('framer'))), { a: trade('e') });
  t = go(V.advance(t), Object.fromEntries('abcdfg'.split('').map((u) => [u, 'e'])));
  assert.deepEqual([died(t)[0].uid, died(t)[0].role], ['e', 'wolf']);
});

test('NL5 Kẻ sống sót: tự bảo vệ 3 đêm, còn sống thì thắng chung', () => {
  let s = make(['wolf:locker', 'survivor', 'doctor', 'sentry', 'finder']);
  for (let k = 0; k < 3; k++) { s = go(s, { a: bite('b'), b: { protect: true } }); assert.equal(s.players.b.alive, true); s = toNight(s); }
  assert.throws(() => V.submit(s, 'b', { protect: true }));
  s = go(V.advance(go(s, {})), { b: 'a', c: 'a', d: 'a' });
  assert.deepEqual([s.winner, s.won], ['village', ['b', 'c', 'd', 'e']]);
});

test('NL5 Kẻ sát nhân: khóa cửa và bẫy không cản được, Thầy thuốc thì cứu được', () => {
  const s = make(['wolf:sentry', 'killer', 'locker', 'trapper', 'doctor', 'finder']);
  assert.equal(go(s, { b: 'f', c: 'b', d: 'f' }).players.f.alive, false);
  assert.equal(go(s, { b: 'f', e: 'f' }).players.f.alive, true);
});

test('NL5 Kẻ đặt pháo: giấu mỗi đêm một quả, châm thì nổ hết', () => {
  let s = make(['wolf:sentry', 'bomber', 'locker', 'trapper', 'doctor', 'finder', 'sentry']);
  assert.throws(() => V.submit(s, 'b', { detonate: true }));
  s = toNight(go(s, { b: 'c' }));
  assert.ok(!V.actionFor(s, 'b').options.includes('c'));
  s = toNight(go(s, { b: 'd' }));
  s = go(s, { b: { detonate: true }, c: 'b' });
  assert.deepEqual(died(s).map((l) => l.uid), ['c', 'd']);
  assert.deepEqual(s.bombs, []);
});

test('NL7: ngày đầu không bỏ phiếu, từ ngày hai cần quá nửa tổng số phiếu', () => {
  let s = go(make(['wolf:locker', 'doctor', 'sentry', 'finder', 'trapper', 'inciter']), {});
  assert.deepEqual([s.phase, s.n], ['discuss', 1]);
  s = V.advance(s);
  assert.deepEqual([s.phase, s.n], ['night', 2]);
  s = V.advance(go(s, {}));
  assert.equal(s.phase, 'vote');
  const no = go(s, { a: 'b', c: 'b', d: 'b' });
  assert.deepEqual([no.lines.at(-1).t, no.phase, no.n], ['noLynch', 'night', 3]);
  const yes = go(s, { a: 'b', c: 'b', d: 'b', e: 'b' });
  assert.deepEqual(died(yes), [{ t: 'died', uid: 'b', by: 'lynch', role: 'doctor' }]);
});

test('NL8: điều kiện thắng', () => {
  const w = (roles, dead = '') => { const s = make(roles); for (const u of dead) s.players[u].alive = false; return V.winner(s); };
  const R = ['wolf:locker', 'doctor', 'sentry', 'finder', 'killer', 'bomber', 'survivor'];
  assert.equal(w(R), null);
  assert.equal(w(R, 'aef'), 'village');
  assert.equal(w(R, 'cdefg'), 'wolf');
  assert.equal(w(R, 'cdfg'), null); // killer still there
  assert.equal(w(R, 'abcdfg'), 'killer');
  assert.equal(w(R, 'abcdf'), 'killer'); // with a survivor
  assert.equal(w(R, 'abcdeg'), 'bomber');
  assert.equal(w(R, 'abcdg'), null);
  assert.equal(w(R, 'abcdefg'), 'draw');
});

test('NL9: số Sói, Người hoang tưởng từ 6 người, bật tắt từng vai', () => {
  const n = (k, r) => V.suggestSet(k).filter((x) => x === r).length;
  assert.deepEqual([5, 6, 7, 9, 10, 12].map((k) => n(k, 'wolf')), [1, 1, 2, 2, 3, 3]);
  assert.deepEqual([5, 6, 12].map((k) => n(k, 'dreamer')), [0, 1, 1]);
  for (let k = 5; k <= 12; k++) assert.equal(V.suggestSet(k).length, k);
  assert.ok(!V.suggestSet(12, { ...V.DEFAULT_ON, trapper: false }).includes('trapper'));
  assert.ok(V.suggestSet(8, { ...V.DEFAULT_ON, killer: true }).includes('killer'));
  assert.throws(() => V.createVillage({ seats: S.slice(0, 5), on: { ...V.DEFAULT_ON, killer: true, bomber: true, survivor: true } }), /3 người phe Dân/);
  assert.throws(() => V.createVillage({ seats: S.slice(0, 8), on: { dreamer: true } }));
  assert.throws(() => V.createVillage({ seats: S.slice(0, 4) }));
});

test('NL10: kênh chat theo đêm ngày', () => {
  let s = make(['wolf:locker', 'wolf:sentry', 'doctor', 'sentry', 'finder', 'trapper', 'inciter']);
  assert.deepEqual(V.chatAccess(s), { all: [], wolf: ['a', 'b'], dead: [] });
  s = go(s, { a: bite('c') });
  assert.deepEqual(V.chatAccess(s), { all: ['a', 'b', 'd', 'e', 'f', 'g'], wolf: [], dead: ['c'] });
  assert.notEqual(V.chatEpoch(s), V.chatEpoch(toNight(s)));
});

test('Bot đấu bot: ván nào cũng kết thúc, không lộ ai hoang tưởng', () => {
  const wins = {};
  for (let k = 1; k <= 240; k++) {
    const rng = rngOf(k), n = 5 + (k % 8), all = k % 2 && n >= 8;
    let s = V.createVillage({ seats: S.slice(0, n), on: { ...V.DEFAULT_ON, survivor: all, killer: all, bomber: all }, rng });
    let steps = 0;
    while (s.phase !== 'over') {
      assert.ok(++steps < 400, `ván ${k} không kết thúc`);
      for (const u of s.seats) {
        const v = V.privateFor(s, u);
        assert.ok(!JSON.stringify(v).includes('dreamer'));
        if (v.action) s = V.submit(s, u, botAct(v, u, rng));
      }
      assert.ok(!JSON.stringify(V.publicFor(s)).includes('dreamer'));
      if (['night', 'vote'].includes(s.phase)) assert.ok(V.ready(s));
      s = V.advance(s, rng);
    }
    wins[s.winner] = (wins[s.winner] || 0) + 1;
  }
  console.log(JSON.stringify(wins));
  assert.ok(wins.village && wins.wolf);
});

test('Máy chủ phòng nhớ vai đã bật tắt, bỏ qua dữ liệu lạ', async () => {
  const { restoreSetup } = await import('../js/games/wolf/setup.js');
  const known = { roles: {}, oneRoles: {}, events: {}, house: [], modes: ['village'], times: {}, villageRoles: Object.keys(V.DEFAULT_ON) };
  const out = restoreSetup({ mode: 'village', villageOn: { killer: true, trapper: false, evil: true, doctor: 'x' } }, { villageOn: { ...V.DEFAULT_ON } }, known);
  assert.deepEqual(out.villageOn, { ...V.DEFAULT_ON, killer: true, trapper: false });
});
