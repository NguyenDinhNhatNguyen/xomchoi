// Ma sói, Thị trấn bí ẩn and the will house rule: TT1-TT4 (docs/wolf-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, submit, advance, setWill, privateFor, publicFor } from '../js/games/wolf/engine.js';

const ROLES = ['wolf', 'wolf', 'seer', 'villager', 'villager', 'villager', 'villager'], S = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
const start = (opts = { mode: 'town' }, roles = ROLES) => createGame({ seats: S.slice(0, roles.length), roles, opts, shuffle: false, rng: () => 0.5 });
const night = (s, acts) => { for (const [u, a] of Object.entries(acts)) s = submit(s, u, a); return advance(s, () => 0.5); };
const wills = (s) => publicFor(s).lines.filter((l) => l.t === 'will');

test('TT1: viết và sửa lúc còn sống, tối đa 300 chữ cái, chỉ mình thấy', () => {
  let s = start();
  s = setWill(s, 'd', 'Tôi nghi a');
  s = setWill(s, 'd', '  Tôi nghi b  ');
  assert.equal(privateFor(s, 'd').will, 'Tôi nghi b');
  assert.equal(setWill(s, 'd', 'x'.repeat(301)), s);
  assert.equal(setWill(s, 'd', 'x'.repeat(300)).wills.d.length, 300);
  assert.equal(setWill(s, 'd', { evil: 1 }), s);
  assert.equal(setWill(s, 'zz', 'người lạ'), s);
  for (const u of S.filter((x) => x !== 'd')) assert.ok(!JSON.stringify(privateFor(s, u)).includes('nghi b'));
  assert.ok(!JSON.stringify(publicFor(s)).includes('nghi b'));
  s = night(s, { a: { target: 'd' }, b: { target: 'd' } });
  assert.equal(setWill(s, 'd', 'chết rồi vẫn viết'), s);
});

test('TT1: sửa di chúc không làm mất lượt đang chọn', () => {
  let s = submit(start(), 'c', { target: 'a' });
  const step = s.step;
  s = setWill(s, 'c', 'Tôi là Tiên Tri');
  assert.deepEqual([s.step, s.acts.c], [step, { target: 'a' }]);
});

test('TT2: chết thì di chúc hiện cho cả làng, vai vẫn giấu', () => {
  let s = night(setWill(start(), 'd', 'Tin c đi'), { a: { target: 'd' }, b: { target: 'd' } });
  assert.deepEqual(wills(s), [{ t: 'will', uid: 'd', text: 'Tin c đi' }]);
  assert.equal(publicFor(s).lines.find((l) => l.t === 'died').role, undefined);
  s = night(start(), { a: { target: 'e' }, b: { target: 'e' } });
  assert.deepEqual(wills(s), [{ t: 'will', uid: 'e', text: '' }]);
});

test('TT3: bầy Sói xé di chúc của người bị cắn, một lần mỗi ván', () => {
  let s = setWill(setWill(start(), 'd', 'bí mật của d'), 'e', 'bí mật của e');
  assert.equal(privateFor(s, 'a').action.tear, true);
  s = night(s, { a: { target: 'd', tear: true }, b: { target: 'd' } });
  assert.deepEqual(wills(s), [{ t: 'will', uid: 'd', torn: true }]);
  assert.ok(!JSON.stringify(publicFor(s)).includes('bí mật'));
  while (s.phase !== 'night') s = advance(s, () => 0.5);
  assert.equal(privateFor(s, 'a').action.tear, false);
  assert.throws(() => submit(s, 'a', { target: 'e', tear: true }));
});

test('TT3: không ai chết vì bị cắn thì vẫn còn lần xé', () => {
  let s = start({ mode: 'town' }, ['wolf', 'guard', 'villager', 'villager', 'villager', 'villager']);
  s = night(s, { a: { target: 'c', tear: true }, b: { target: 'c' } });
  assert.deepEqual(wills(s), []);
  while (s.phase !== 'night') s = advance(s, () => 0.5);
  assert.equal(privateFor(s, 'a').action.tear, true);
});

test('TT4: là ô tick cho chế độ khác, tắt thì không có gì về di chúc', () => {
  const off = start({ mode: 'classic' });
  assert.equal(setWill(off, 'd', 'x'), off);
  assert.equal(publicFor(off).will, false);
  assert.ok(!privateFor(off, 'a').action.tear);
  assert.deepEqual(wills(night(off, { a: { target: 'd' }, b: { target: 'd' } })), []);
  for (const mode of ['classic', 'chaos', 'blitz']) assert.equal(publicFor(start({ mode, will: true })).will, true);
  assert.equal(publicFor(start({ mode: 'town', reveal: true, will: false })).will, true);
  assert.equal(start({ mode: 'town', reveal: true }).opts.reveal, false);
});

test('Sương dày giấu cái chết thì di chúc cũng chờ tới sáng sau', () => {
  let s = setWill(start(), 'd', 'đừng lộ sớm');
  s.ev.thickFog = 1;
  s = night(s, { a: { target: 'd' }, b: { target: 'd' } });
  assert.deepEqual(wills(s), []);
  assert.ok(!JSON.stringify(publicFor(s)).includes('lộ sớm'));
});
