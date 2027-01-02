import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/games/wolf/engine.js';
import { suggest } from '../js/games/wolf/balance.js';
import { botAct } from '../js/games/wolf/bot.js';
import { facts, voteTarget, speak, expose, suspicion } from '../js/games/wolf/mind.js';
const rngOf = (a) => () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
const all = ['a', 'b', 'c', 'd', 'e'];

test('BT1: biết Sói thì bầu Sói, không bầu người đã soi sạch', () => {
  const v = { role: 'seer', notes: [{ t: 'seer', target: 'b', wolf: true }, { t: 'seer', target: 'c', wolf: false }] };
  for (let k = 1; k < 30; k++) { assert.equal(voteTarget(v, 'a', all, {}, rngOf(k)), 'b'); assert.notEqual(voteTarget({ ...v, notes: [v.notes[1]] }, 'a', all, {}, rngOf(k)), 'c'); }
  assert.deepEqual(speak(v, 'a', all, {}, rngOf(1)), { target: 'b', sure: true });
  assert.equal(facts(v, 'a').c, -10);
});
test('BT2: dân bầu theo lời người đã soi, bị vu oan thì nghi ngược lại', () => {
  const v = { role: 'villager', notes: [] }, talk = [{ u: 'd', target: 'b', sure: true }];
  for (let k = 1; k < 30; k++) { assert.equal(voteTarget(v, 'a', all, { talk }, rngOf(k)), 'b'); assert.equal(voteTarget(v, 'b', all, { talk }, rngOf(k)), 'd'); }
});
test('BT3: Sói không bầu đồng bọn, kể cả khi đồng bọn bị tố', () => {
  const v = { role: 'wolf', pack: ['a', 'b'], notes: [] }, talk = [{ u: 'd', target: 'b', sure: true }];
  for (let k = 1; k < 30; k++) { assert.notEqual(voteTarget(v, 'a', all, { talk }, rngOf(k)), 'b'); assert.equal(speak(v, 'a', all, { talk }, rngOf(k)).target, 'd'); }
});
test('BT4: tố sai người đã lật vai thì bị mất tin', () => {
  const talk = expose([{ u: 'd', target: 'b', sure: true }], [{ t: 'died', uid: 'b', role: 'villager' }]);
  assert.equal(talk[0].lie, true);
  const s = suspicion({ role: 'villager', notes: [] }, 'a', talk, ['c', 'd', 'e'], () => 0); assert.ok(s.d > s.c);
  assert.equal(expose([{ u: 'd', target: 'b', sure: true }], [{ t: 'died', uid: 'b' }])[0].lie, undefined, 'không lật vai thì không ai biết');
});

function play(n, smart, seed) {
  const rng = rngOf(seed), seats = Array.from({ length: n }, (_, i) => `p${i}`);
  let s = E.createGame({ seats, roles: suggest(n), rng }), talk = [], steps = 0, spoke = 0;
  while (s.phase !== 'over') {
    assert.ok(++steps < 400, `ván ${seed} không kết thúc`);
    const day = smart ? { talk, level: 'medium' } : { level: 'easy', talk: [] };
    if (smart && s.phase === 'discuss' && spoke !== s.n) {
      spoke = s.n;
      const alive = s.seats.filter((u) => s.players[u].alive);
      for (const u of alive) { const c = speak(E.privateFor(s, u), u, alive, { talk, level: 'medium' }, rng); if (c) talk.push({ u, ...c }); }
    }
    for (const u of s.seats) {
      const v = E.privateFor(s, u);
      if (!v.action || u in s.acts) continue;
      try { s = E.submit(s, u, botAct(v, u, rng, { ...day, talk })); } catch { try { s = E.submit(s, u, {}); } catch { /* as the host does */ } }
    }
    s = E.advance(s, rng); talk = expose(talk, s.lines);
  }
  return s.winner;
}
test('Bot đấu bot: biết nghe nhau thì phe Dân thắng nhiều hơn bầu bừa, Sói vẫn còn cửa', () => {
  const rate = (n, smart) => Math.round(100 * Array.from({ length: 200 }, (_, k) => play(n, smart, k + 1)).filter((w) => w === 'village').length / 200);
  const out = Object.fromEntries([6, 8, 12].map((n) => [n, [rate(n, false), rate(n, true)]]));
  console.log(JSON.stringify(out));
  for (const [a, b] of Object.values(out)) { assert.ok(b > a); assert.ok(b <= 85); }
});
