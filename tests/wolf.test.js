// Derived from docs/wolf-rules.md (milestone 1: rules 1-19, N3, V2, C1-C2).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, submit, advance, actionFor, needed } from '../js/games/wolf/engine.js';
import { suggest, total } from '../js/games/wolf/balance.js';

function seeded(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const G = (roles, opts = {}) =>
  createGame({ seats: roles.map((_, i) => 'p' + i), roles, opts, shuffle: false, rng: seeded(1) });

function step(s, acts = {}, rng = seeded(2)) {
  for (const [u, a] of Object.entries(acts)) s = submit(s, u, a);
  return advance(s, rng);
}
// Runs the night (and the witch step if any) and returns the state after night resolution.
function night(s, acts, witch) {
  s = step(s, acts);
  if (s.phase === 'witch') s = step(s, witch ? { [Object.keys(s.players).find((u) => s.players[u].role === 'witch')]: witch } : {});
  return s;
}
const alive = (s, u) => s.players[u].alive;
const died = (s) => s.lines.filter((l) => l.t === 'died').map((l) => l.uid);

test('1: wolves kill on night 1', () => {
  let s = G(['wolf', 'villager', 'villager', 'villager', 'villager']);
  assert.equal(s.phase, 'night');
  s = night(s, { p0: { target: 'p1' } });
  assert.equal(alive(s, 'p1'), false);
});

test('2: wolves split - plurality wins, tie picks one of the tied', () => {
  let s = G(['wolf', 'wolf', 'wolf', 'villager', 'villager', 'villager', 'villager', 'villager', 'villager']);
  s = night(s, { p0: { target: 'p3' }, p1: { target: 'p3' }, p2: { target: 'p4' } });
  assert.deepEqual(died(s), ['p3']);
  let t = G(['wolf', 'wolf', 'villager', 'villager', 'villager', 'villager', 'villager', 'villager']);
  t = night(t, { p0: { target: 'p2' }, p1: { target: 'p3' } });
  assert.equal(died(t).length, 1);
  assert.ok(['p2', 'p3'].includes(died(t)[0]));
});

test('3: wolves win when wolves >= the rest', () => {
  let s = G(['wolf', 'villager', 'villager']);
  s = night(s, { p0: { target: 'p1' } });
  assert.equal(s.phase, 'over');
  assert.equal(s.winner, 'wolf');
});

test('4: village wins when no wolves are left', () => {
  let s = G(['wolf', 'villager', 'villager', 'villager', 'villager']);
  s = night(s, { p0: { target: 'p1' } });
  s = step(s, { p0: { target: 'p2' }, p2: { target: 'p2' }, p3: { target: 'p2' }, p4: { target: 'p2' } }); // mayor vote
  s = step(s); // discussion -> vote
  s = step(s, { p2: { target: 'p0' }, p3: { target: 'p0' }, p4: { target: 'p0' } });
  assert.equal(s.winner, 'village');
});

function toVote(roles, opts, mayor) {
  let s = G(roles, opts);
  s = night(s, {}); // nobody bitten
  const votes = Object.fromEntries(s.seats.filter((u) => alive(s, u)).map((u) => [u, { target: mayor }]));
  s = step(s, votes);
  assert.equal(s.mayor, mayor);
  return step(s); // discussion -> vote
}

test('5: lynch tie - mayor decides, without mayor nobody dies', () => {
  const roles = ['wolf', 'villager', 'villager', 'villager', 'villager', 'villager'];
  let s = toVote(roles, {}, 'p5');
  s = step(s, { p1: { target: 'p0' }, p2: { target: 'p1' } });
  assert.equal(s.phase, 'prompt');
  assert.equal(actionFor(s, 'p5').kind, 'mayorTie');
  s = step(s, { p5: { target: 'p0' } });
  assert.equal(s.winner, 'village');

  let t = G(roles);
  t = night(t, {});
  t = step(t, {}); // nobody elected
  assert.equal(t.mayor, null);
  t = step(t);
  t = step(t, { p1: { target: 'p0' }, p2: { target: 'p1' } });
  assert.ok(t.lines.some((l) => l.t === 'noLynch'));
  assert.ok(alive(t, 'p0') && alive(t, 'p1'));
});

test('8: roles are not revealed on death unless the house rule is on', () => {
  let s = G(['wolf', 'seer', 'villager', 'villager', 'villager']);
  s = night(s, { p0: { target: 'p1' } });
  assert.equal(s.lines.find((l) => l.t === 'died').role, undefined);
  let t = G(['wolf', 'seer', 'villager', 'villager', 'villager'], { reveal: true });
  t = night(t, { p0: { target: 'p1' } });
  assert.equal(t.lines.find((l) => l.t === 'died').role, 'seer');
});

test('9: seer sees only the faction, or the role with the house rule', () => {
  let s = G(['wolf', 'seer', 'villager', 'villager', 'villager']);
  s = night(s, { p1: { target: 'p0' } });
  assert.deepEqual(s.notes.p1.at(-1), { t: 'seer', target: 'p0', wolf: true });
  s = step(s); s = step(s); s = step(s); // mayor, discuss, vote (no votes)
  s = night(s, { p1: { target: 'p2' } });
  assert.deepEqual(s.notes.p1.at(-1), { t: 'seer', target: 'p2', wolf: false });
  let t = G(['wolf', 'seer', 'villager', 'villager', 'villager'], { seerRole: true });
  t = night(t, { p1: { target: 'p0' } });
  assert.equal(t.notes.p1.at(-1).role, 'wolf');
});

test('10: guard may protect self, never the same person two nights in a row', () => {
  let s = G(['wolf', 'guard', 'villager', 'villager', 'villager', 'villager']);
  s = night(s, { p0: { target: 'p1' }, p1: { target: 'p1' } });
  assert.equal(alive(s, 'p1'), true);
  s = step(s); s = step(s); s = step(s);
  assert.throws(() => submit(s, 'p1', { target: 'p1' }));
  assert.doesNotThrow(() => submit(s, 'p1', { target: 'p2' }));
});

test('11: witch - one heal and one poison per game, sees the victim, both in one night, self heal', () => {
  let s = G(['wolf', 'witch', 'villager', 'villager', 'villager', 'villager', 'villager']);
  s = step(s, { p0: { target: 'p1' } });
  assert.equal(s.phase, 'witch');
  assert.equal(actionFor(s, 'p1').bitten, 'p1');
  s = step(s, { p1: { heal: true, poison: 'p2' } });
  assert.equal(alive(s, 'p1'), true);
  assert.equal(alive(s, 'p2'), false);
  s = step(s); s = step(s); s = step(s);
  s = step(s, { p0: { target: 'p3' } });
  // no potions left: witch step is skipped
  assert.notEqual(s.phase, 'witch');
  assert.equal(alive(s, 'p3'), false);
});

test('12 + N3: guard and witch saving the same person keeps them alive; guard blocks poison', () => {
  let s = G(['wolf', 'witch', 'guard', 'villager', 'villager', 'villager', 'villager']);
  s = night(s, { p0: { target: 'p3' }, p2: { target: 'p3' } }, { heal: true, poison: null });
  assert.equal(alive(s, 'p3'), true);
  let t = G(['wolf', 'witch', 'guard', 'villager', 'villager', 'villager', 'villager']);
  t = night(t, { p0: { target: 'p5' }, p2: { target: 'p4' } }, { heal: false, poison: 'p4' });
  assert.equal(alive(t, 'p4'), true);
});

test('13: hunter shoots when dying by any cause', () => {
  let s = G(['wolf', 'hunter', 'villager', 'villager', 'villager', 'villager']);
  s = night(s, { p0: { target: 'p1' } });
  assert.equal(s.phase, 'prompt');
  assert.equal(actionFor(s, 'p1').kind, 'hunter');
  s = step(s, { p1: { target: 'p0' } });
  assert.equal(alive(s, 'p0'), false);
  assert.equal(s.winner, 'village');
});

test('14: cupid links two people (self allowed), one dies so does the other', () => {
  let s = G(['wolf', 'cupid', 'villager', 'villager', 'villager', 'villager', 'villager']);
  s = night(s, { p1: { targets: ['p1', 'p2'] }, p0: { target: 'p2' } });
  assert.equal(alive(s, 'p2'), false);
  assert.equal(alive(s, 'p1'), false);
});

test('15: a wolf + non-wolf couple is a third side and wins when only they remain', () => {
  let s = G(['wolf', 'cupid', 'villager', 'villager']);
  s = night(s, { p1: { targets: ['p0', 'p2'] }, p0: { target: 'p3' } });
  assert.ok(alive(s, 'p0') && alive(s, 'p2'));
  assert.notEqual(s.winner, 'wolf', 'the wolf in the couple does not count for the pack');
  s = step(s, { p0: { target: 'p0' }, p1: { target: 'p0' }, p2: { target: 'p0' } });
  s = step(s);
  s = step(s, { p0: { target: 'p1' }, p2: { target: 'p1' } });
  assert.equal(s.winner, 'lovers');
});

test('16: elder survives the first bite; a blocked bite does not use the extra life', () => {
  let s = G(['wolf', 'elder', 'guard', 'villager', 'villager', 'villager', 'villager']);
  s = night(s, { p0: { target: 'p1' }, p2: { target: 'p1' } });
  assert.equal(s.players.p1.elderLife, 1);
  s = step(s); s = step(s); s = step(s);
  s = night(s, { p0: { target: 'p1' }, p2: { target: 'p3' } });
  assert.equal(alive(s, 'p1'), true);
  assert.equal(s.players.p1.elderLife, 0);
  s = step(s); s = step(s);
  s = night(s, { p0: { target: 'p1' }, p2: { target: 'p1' } });
  assert.equal(alive(s, 'p1'), true, 'still protected');
  s = step(s); s = step(s);
  s = night(s, { p0: { target: 'p1' }, p2: { target: 'p4' } });
  assert.equal(alive(s, 'p1'), false);
});

test('17: elder hanged - village power roles lose powers; other causes do not punish', () => {
  const roles = ['wolf', 'elder', 'seer', 'villager', 'villager', 'villager', 'villager'];
  let s = toVote(roles, {}, 'p6');
  s = step(s, { p3: { target: 'p1' }, p4: { target: 'p1' } });
  assert.equal(alive(s, 'p1'), false);
  assert.equal(actionFor(s, 'p2'), null, 'seer has no action at night any more');
  assert.equal(s.phase, 'night');

  let t = G(['wolf', 'elder', 'witch', 'villager', 'villager', 'villager', 'villager']);
  t = night(t, { p0: { target: 'p3' } }, { heal: false, poison: 'p1' });
  assert.equal(alive(t, 'p1'), false);
  assert.equal(t.powersLost, false);

  let u = toVote(roles, { elderPenalty: false }, 'p6');
  u = step(u, { p3: { target: 'p1' }, p4: { target: 'p1' } });
  assert.notEqual(actionFor(u, 'p2'), null);
});

test('18: idiot survives the first hanging and loses the vote, dies on the second', () => {
  const roles = ['wolf', 'idiot', 'villager', 'villager', 'villager', 'villager'];
  let s = toVote(roles, {}, 'p5');
  s = step(s, { p2: { target: 'p1' }, p3: { target: 'p1' } });
  assert.equal(alive(s, 'p1'), true);
  assert.equal(s.players.p1.canVote, false);
  s = night(s, {});
  s = step(s);
  assert.equal(actionFor(s, 'p1'), null, 'idiot cannot vote');
  s = step(s, { p2: { target: 'p1' }, p3: { target: 'p1' } });
  assert.equal(alive(s, 'p1'), false);
});

test('19: mayor vote counts double; a dying mayor names the successor', () => {
  const roles = ['wolf', 'villager', 'villager', 'villager', 'villager', 'villager'];
  let s = toVote(roles, {}, 'p5');
  s = step(s, { p5: { target: 'p1' }, p2: { target: 'p3' } });
  assert.equal(alive(s, 'p1'), false, 'mayor 2 votes beat 1');
  s = night(s, { p0: { target: 'p5' } });
  assert.equal(s.phase, 'prompt');
  assert.equal(actionFor(s, 'p5').kind, 'mayorPass');
  s = step(s, { p5: { target: 'p2' } });
  assert.equal(s.mayor, 'p2');
});

test('V2: skip votes count for nobody', () => {
  let s = toVote(['wolf', 'villager', 'villager', 'villager', 'villager', 'villager'], {}, 'p5');
  s = step(s, { p1: { target: null }, p2: { target: null }, p3: { target: 'p0' } });
  assert.equal(alive(s, 'p0'), false);
});

test('C1-C2: suggested sets for 5-20 players', () => {
  for (let n = 5; n <= 20; n++) {
    const roles = suggest(n);
    assert.equal(roles.length, n);
    assert.equal(roles.filter((r) => r === 'wolf').length, Math.max(1, Math.floor(n / 4)), `wolves for ${n}`);
    const t = total(roles);
    assert.ok(t >= -2 && t <= 2, `total ${t} for ${n}`);
  }
});

test('robustness: 300 random games with suggested sets always end', () => {
  const rng = seeded(7);
  const pick = (a) => a[Math.floor(rng() * a.length)];
  const roles = ['wolf', 'wolf', 'seer', 'witch', 'guard', 'hunter', 'cupid', 'elder', 'idiot', 'villager'];
  for (let g = 0; g < 300; g++) {
    const n = 5 + (g % 16);
    const set = g % 2 ? suggest(n) : roles;
    let s = createGame({ seats: set.map((_, i) => 'p' + i), roles: set, rng, opts: { elderPenalty: g % 3 !== 0 } });
    let steps = 0;
    while (s.phase !== 'over') {
      assert.ok(++steps < 500, `game ${g} did not end`);
      for (const u of needed(s)) {
        const a = actionFor(s, u);
        const act = a.kind === 'pair'
          ? { targets: [a.options[0], a.options[1]] }
          : a.kind === 'witch'
            ? { heal: a.heal && rng() < 0.5, poison: a.poison && rng() < 0.3 ? pick(a.options) : null }
            : { target: rng() < 0.15 ? null : pick(a.options) };
        s = submit(s, u, act);
      }
      s = advance(s, rng);
    }
    assert.ok(['village', 'wolf', 'lovers', 'draw'].includes(s.winner));
  }
});
// C6 (docs/wolf-rules.md)
import { ROLES as C6_ROLES } from '../js/games/wolf/roles.js';
test('C6: ai cũng có chức năng, không Dân thường, vẫn cân bằng', () => {
  const INFO = ['seer', 'aura', 'detective', 'observer', 'watcher', 'tracker', 'fox', 'insomniac', 'medium', 'apprentice'];
  for (let n = 5; n <= 20; n++) {
    const roles = suggest(n, { noPlain: true });
    assert.equal(roles.length, n);
    assert.ok(!roles.includes('villager'), `no villager for ${n}`);
    for (const r of ['cupid', 'ghost', 'medium', 'apprentice', 'brother']) assert.ok(!roles.includes(r), `${r} for ${n}`);
    assert.equal(roles.filter((r) => C6_ROLES[r].side === 'wolf').length, Math.max(1, Math.floor(n / 4)), `wolf side for ${n}`);
    const t = total(roles);
    assert.ok(t >= -4 && t <= 4, `total ${t} for ${n}`);
    assert.ok(roles.filter((r) => INFO.includes(r)).length <= 3, `C4 for ${n}`);
    const nonWolf = roles.filter((r) => r !== 'wolf');
    assert.equal(new Set(nonWolf).size, nonWolf.length, `one card per role for ${n}`);
  }
});
