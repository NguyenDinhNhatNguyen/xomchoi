// Room chat CH1-CH8 (docs/wolf-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, chatAccess } from '../js/games/wolf/engine.js';
import { createOneNight, chatAccess as oneAccess } from '../js/games/wolf/onenight.js';
import { validVoice, openAccess } from '../js/chatrules.js';

const G = (roles) => createGame({ seats: roles.map((_, i) => 'p' + i), roles, shuffle: false, rng: () => 0.5 });
const sorted = (x) => [...x].sort();

test('CH2: ban đêm chỉ Sói còn sống ở kênh Bầy Sói, Cả làng đóng', () => {
  const s = G(['wolf', 'wolf', 'seer', 'villager', 'villager']);
  s.players.p1.alive = false;
  const a = chatAccess(s);
  assert.deepEqual(a.all, []);
  assert.deepEqual(a.wolf, ['p0']);
});

test('CH3-CH4: ban ngày người còn sống ở Cả làng, người chết luôn ở kênh riêng', () => {
  const s = G(['wolf', 'wolf', 'seer', 'villager', 'villager']);
  s.players.p3.alive = false;
  for (const phase of ['mayor', 'discuss', 'vote', 'prompt']) {
    s.phase = phase;
    const a = chatAccess(s);
    assert.deepEqual(sorted(a.all), ['p0', 'p1', 'p2', 'p4'], phase);
    assert.deepEqual(a.wolf, [], phase);
    assert.deepEqual(a.dead, ['p3'], phase);
  }
  s.phase = 'night';
  assert.deepEqual(chatAccess(s).dead, ['p3'], 'ban đêm người chết vẫn chat được với nhau');
});

test('CH4: Con Ma chết từ đầu vào kênh Người đã chết', () => {
  const s = G(['wolf', 'ghost', 'medium', 'villager', 'villager']);
  assert.ok(chatAccess(s).dead.includes('p1'));
});

test('CH6: hết ván mọi người chat chung', () => {
  const s = G(['wolf', 'seer', 'villager', 'villager', 'villager']);
  s.players.p0.alive = false;
  s.phase = 'over';
  assert.deepEqual(sorted(chatAccess(s).all), ['p0', 'p1', 'p2', 'p3', 'p4']);
});

test('CH5: Một đêm, đêm đóng hết, ngày mở cho mọi người', () => {
  const s = createOneNight({ seats: ['a', 'b', 'c'], roles: ['wolf', 'seer', 'villager', 'villager', 'villager', 'robber'], shuffle: false, rng: () => 0.5 });
  assert.deepEqual(oneAccess(s), { all: [], wolf: [], dead: [] });
  for (const phase of ['day', 'vote', 'over']) { s.phase = phase; assert.deepEqual(sorted(oneAccess(s).all), ['a', 'b', 'c'], phase); }
});

test('CH7: các trò khác mở Cả làng cho mọi người, tắt chat thì đóng hết', () => {
  assert.deepEqual(openAccess(['a', 'b'], true), { all: ['a', 'b'], wolf: [], dead: [] });
  assert.deepEqual(openAccess(['a', 'b'], false), { all: [], wolf: [], dead: [] });
});

test('CH8: chỉ nhận link mời Discord', () => {
  assert.ok(validVoice('https://discord.gg/abc123'));
  assert.ok(validVoice('https://discord.com/invite/abc123'));
  for (const bad of ['http://discord.gg/abc', 'https://discord.gg.evil.com/x', 'https://evil.com/?https://discord.gg/x', 'javascript:alert(1)', 'https://discord.gg/' + 'a'.repeat(90), 'https://discord.gg/a b', '']) assert.ok(!validVoice(bad), bad);
});

// CH9-CH12
test('CH9: Tình nhân mở cả ngày lẫn đêm khi cả hai còn sống', () => {
  const s = G(['wolf', 'cupid', 'seer', 'villager', 'villager']);
  s.lovers = ['p2', 'p3'];
  for (const phase of ['night', 'discuss']) { s.phase = phase; assert.deepEqual(sorted(chatAccess(s).lovers), ['p2', 'p3'], phase); }
  s.players.p3.alive = false;
  assert.deepEqual(chatAccess(s).lovers, []);
});

test('CH10: Anh em kết nghĩa còn sống, từ 2 người', () => {
  const s = G(['wolf', 'brother', 'brother', 'brother', 'villager']);
  s.phase = 'vote';
  assert.deepEqual(sorted(chatAccess(s).bros), ['p1', 'p2', 'p3']);
  s.players.p1.alive = false; s.players.p2.alive = false;
  assert.deepEqual(chatAccess(s).bros, [], 'còn 1 người thì đóng');
});

test('CH11: Ma cà rồng chỉ mở ban đêm', () => {
  const s = G(['wolf', 'vampire', 'seer', 'villager', 'villager', 'wolf', 'wolf', 'guard', 'witch', 'hunter', 'villager', 'villager']); // R4: 12 players
  assert.deepEqual(chatAccess(s).vamp, ['p1']);
  s.players.p3.role = 'vampire';
  assert.deepEqual(sorted(chatAccess(s).vamp), ['p1', 'p3'], 'người hóa Ma cà rồng vào luôn');
  s.phase = 'discuss';
  assert.deepEqual(chatAccess(s).vamp, []);
});

test('CH12: Gọi hồn ban đêm, Con Ma chỉ trả lời Có hoặc Không', () => {
  const s = G(['wolf', 'ghost', 'medium', 'villager', 'villager']);
  const a = chatAccess(s);
  assert.deepEqual(sorted(a.spirit), ['p1', 'p2']);
  assert.deepEqual(a.roles, { spirit: { p1: 'yesno' } });
  s.phase = 'discuss';
  assert.deepEqual(chatAccess(s).spirit, []);
  s.phase = 'night'; s.players.p2.alive = false;
  assert.deepEqual(chatAccess(s).spirit, [], 'Thầy đồng chết thì đóng');
});

test('CH15: mốc xóa chat đổi khi đêm sang ngày và ngày sang đêm, giữ nguyên lúc hết ván', async () => {
  const { chatEpoch } = await import('../js/games/wolf/engine.js');
  const { chatEpoch: oneEpoch } = await import('../js/games/wolf/onenight.js');
  const s = { round: 2, phase: 'night' };
  const n2 = chatEpoch(s);
  assert.equal(chatEpoch({ ...s, phase: 'witch' }), n2, 'lượt Phù Thủy vẫn là đêm đó');
  const d2 = chatEpoch({ ...s, phase: 'mayor' });
  assert.notEqual(d2, n2);
  for (const ph of ['discuss', 'vote', 'prompt']) assert.equal(chatEpoch({ ...s, phase: ph }), d2, ph + ' vẫn là ngày đó');
  assert.notEqual(chatEpoch({ round: 3, phase: 'night' }), d2, 'đêm sau');
  assert.notEqual(chatEpoch({ round: 3, phase: 'night' }), n2, 'đêm sau khác đêm trước');
  assert.equal(chatEpoch({ ...s, phase: 'over' }), null, 'hết ván không xóa');
  assert.notEqual(oneEpoch({ phase: 'night' }), oneEpoch({ phase: 'day' }));
  assert.equal(oneEpoch({ phase: 'day' }), oneEpoch({ phase: 'vote' }));
  assert.equal(oneEpoch({ phase: 'over' }), null);
});

test('CH7: chủ phòng vào lại, chưa đọc được danh sách người thì không ghi quyền chat', async () => {
  const { roomAccess } = await import('../js/chatrules.js');
  assert.equal(roomAccess({}, 'host'), null); // an empty write would revoke everyone's chat for a moment
  assert.equal(roomAccess({ khach: { name: 'K' } }, 'host'), null);
  assert.deepEqual(roomAccess({ host: { name: 'H' }, khach: { name: 'K' }, cu: { online: false } }, 'host').all, ['host', 'khach']);
});
