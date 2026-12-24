// QT5: restoring the host's saved Ma sói lobby choices (docs/wolf-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { restoreSetup } from '../js/games/wolf/setup.js';

const known = {
  roles: { wolf: { max: 6 }, seer: { max: 1 } }, oneRoles: { wolf: {}, mason: {} }, events: { fog: {}, feast: {} },
  house: ['seerRole', 'elderPunish'], modes: ['classic', 'onenight'], times: { night: [30, 60], vote: [60] },
};
const base = () => ({ mode: 'classic', counts: {}, oneDeck: {}, opts: { seerRole: false, elderPunish: true }, events: ['fog'], eventsOn: false, chance: 0.5, times: {} });

test('QT5: khôi phục đúng các lựa chọn đã lưu', () => {
  const saved = { mode: 'onenight', counts: { wolf: 2, seer: 1 }, oneDeck: { mason: 2 }, opts: { seerRole: true }, events: ['feast'], eventsOn: true, chance: 1, gm: true, noPlain: true, times: { classic: { night: 30 } } };
  const s = restoreSetup(saved, base(), known);
  assert.equal(s.mode, 'onenight');
  assert.deepEqual(s.counts, { wolf: 2, seer: 1 });
  assert.deepEqual(s.oneDeck, { mason: 2 });
  assert.deepEqual(s.opts, { seerRole: true, elderPunish: true });
  assert.deepEqual(s.events, ['feast']);
  assert.equal(s.eventsOn, true); assert.equal(s.chance, 1); assert.equal(s.gm, true); assert.equal(s.noPlain, true);
  assert.deepEqual(s.times, { classic: { night: 30 } });
});

test('QT5: bỏ vai, lá, chế độ, số giây không còn hoặc sai', () => {
  const saved = { mode: 'gone', counts: { wolf: 99, ghostOld: 1, seer: -1, x: 'a' }, oneDeck: { old: 1 }, opts: { seerRole: 'yes', gone: true }, events: ['old', 'fog'], chance: 7, gm: 'true', times: { classic: { night: 999, vote: 60 }, old: { night: 30 } } };
  const s = restoreSetup(saved, base(), known);
  assert.equal(s.mode, 'classic');
  assert.deepEqual(s.counts, {});
  assert.deepEqual(s.oneDeck, {});
  assert.deepEqual(s.opts, { seerRole: false, elderPunish: true });
  assert.deepEqual(s.events, ['fog']);
  assert.equal(s.chance, 0.5); assert.equal(s.gm, undefined);
  assert.deepEqual(s.times, { classic: { vote: 60 } });
});

test('QT5: dữ liệu hỏng thì dùng mặc định', () => {
  for (const bad of [null, 'x', 5, []]) assert.deepEqual(restoreSetup(bad, base(), known), base());
});
