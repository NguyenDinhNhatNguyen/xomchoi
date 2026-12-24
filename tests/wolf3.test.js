// Derived from docs/wolf-rules.md, milestone 3: group 3 (S1-S6), group 4 (R1-R7)
// and "Chốt thêm khi làm mốc 3" (M3-1..M3-8).
// Act shapes: a pack wolf sends { target } and, for wolves with a second power,
// { extra } (lock, mute, extra bite, betray), { curse: true }, { meteor: true };
// Sói thần bí sends { see } instead of a bite. During Sói con's rage: { targets: [a, b] }.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, submit, advance, actionFor, privateFor, needed, winner } from '../js/games/wolf/engine.js';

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
const alive = (s, u) => s.players[u].alive;
const last = (s, u) => s.notes[u].at(-1);
const night = (s, acts) => step(s, acts);
const toNight2 = (s) => step(step(step(s)));
const toNextNight = (s) => step(step(s));
const V = (n) => Array(n).fill('villager');

test('S1: minion and wolf witch do not count as wolves for the win', () => {
  const s = G(['wolf', 'minion', 'wolfwitch', ...V(3)]);
  s.players.p0.alive = false;
  assert.equal(winner(s), 'village');
  const t = G(['wolf', 'minion', ...V(2)]);
  t.players.p2.alive = false;
  assert.equal(winner(t), null, '1 wolf vs 2 others');
  t.players.p3.alive = false;
  assert.equal(winner(t), 'wolf');
});

test('S2 + R3: seer sees wise wolf, minion, wolf witch, other solos as not wolf; white wolf as wolf', () => {
  for (const [r, wolf] of [['wise', false], ['minion', false], ['wolfwitch', false], ['cub', true], ['whitewolf', true], ['killer', false], ['goblin', false]]) {
    let s = G(['seer', r, 'wolf', ...V(5)]);
    s = night(s, { p0: { target: 'p1' } });
    assert.equal(last(s, 'p0').wolf, wolf, r);
  }
});

test('minion knows the pack, the pack does not know the minion; minion does not bite', () => {
  const s = G(['wolf', 'minion', ...V(4)]);
  assert.deepEqual(privateFor(s, 'p1').pack, ['p0']);
  assert.deepEqual(privateFor(s, 'p0').pack, ['p0']);
  assert.equal(actionFor(s, 'p1'), null);
});

test('S3: curse turns the bitten into a wolf once; guard blocks it and keeps the curse; elder converts at once', () => {
  let s = G(['cursed', 'guard', 'elder', ...V(4)]);
  s = night(s, { p0: { target: 'p3', curse: true }, p1: { target: 'p3' } });
  assert.equal(s.players.p3.role, 'villager', 'guarded');
  s = toNight2(s);
  s = night(s, { p0: { target: 'p2', curse: true }, p1: { target: 'p4' } });
  assert.equal(alive(s, 'p2'), true);
  assert.equal(s.players.p2.role, 'wolf', 'elder converted, no spare life used');
  assert.equal(s.players.p2.side, 'wolf');
  s = toNextNight(s);
  assert.equal(actionFor(s, 'p2').kind, 'bite', 'wakes with the pack from next night');
  assert.equal(actionFor(s, 'p0').curse, false, 'curse used');
});

test('cub: when Sói con dies, the pack bites two people the next night', () => {
  let s = G(['cub', 'wolf', 'hunter', ...V(6)]);
  s = night(s, { p0: { target: 'p2' }, p1: { target: 'p2' } });
  s = step(s, { p2: { target: 'p0' } }); // hunter shoots the cub
  assert.equal(alive(s, 'p0'), false);
  s = toNight2(s);
  assert.equal(actionFor(s, 'p1').two, true);
  s = night(s, { p1: { targets: ['p3', 'p4'] } });
  assert.equal(alive(s, 'p3'), false);
  assert.equal(alive(s, 'p4'), false);
  s = toNextNight(s);
  assert.ok(!actionFor(s, 'p1').two, 'only one night');
});

test('Sói Trùm bites one more person alone each night until a wolf dies', () => {
  let s = G(['bigbad', 'wolf', ...V(8)]);
  s = night(s, { p0: { target: 'p2', extra: 'p3' }, p1: { target: 'p2' } });
  assert.equal(alive(s, 'p2'), false);
  assert.equal(alive(s, 'p3'), false);
  s = step(s); // mayor
  s = step(s); // discuss
  s = step(s, { p0: { target: 'p1' }, p4: { target: 'p1' }, p5: { target: 'p1' }, p6: { target: 'p1' } });
  assert.equal(alive(s, 'p1'), false);
  assert.equal(actionFor(s, 'p0').extra, undefined, 'no extra bite after a wolf died');
});

test('Sói đầu đàn breaks a pack tie', () => {
  let s = G(['alpha', 'wolf', ...V(6)]);
  s = night(s, { p0: { target: 'p2' }, p1: { target: 'p3' } });
  assert.equal(alive(s, 'p2'), false);
  assert.equal(alive(s, 'p3'), true);
});

test('S4: Sói gây mê blocks an active power that night, not the elder spare life', () => {
  let s = G(['sedative', 'seer', 'elder', ...V(4)]);
  s = night(s, { p0: { target: 'p2', extra: 'p1' }, p1: { target: 'p0' } });
  assert.deepEqual(last(s, 'p1'), { t: 'blocked' });
  assert.equal(alive(s, 'p2'), true, 'elder life is passive');
});

test('Phù thủy Sói does not wake with the pack and checks for the seer', () => {
  let s = G(['wolf', 'wolfwitch', 'seer', ...V(4)]);
  assert.deepEqual(privateFor(s, 'p0').pack, ['p0']);
  assert.equal(privateFor(s, 'p1').pack, undefined);
  assert.equal(actionFor(s, 'p1').kind, 'seekSeer');
  s = night(s, { p1: { target: 'p2' } });
  assert.deepEqual(last(s, 'p1'), { t: 'wolfwitch', target: 'p2', seer: true });
});

test('Sói cô độc wins only as the last wolf alive', () => {
  let s = G(['lone', 'wolf', ...V(2)]);
  s.players.p2.alive = false;
  s.players.p3.alive = false;
  s = { ...s, phase: 'vote', acts: {} };
  s = step(s);
  assert.equal(s.winner, 'wolf');
  assert.ok(s.won.includes('p1'));
  assert.ok(!s.won.includes('p0'), 'another wolf lives');
});

test('Sói mơ sleeps on night 1 and does not know the pack, then joins', () => {
  let s = G(['dream', 'wolf', ...V(6)]);
  assert.equal(actionFor(s, 'p0'), null);
  assert.equal(privateFor(s, 'p0').pack, undefined);
  assert.deepEqual(privateFor(s, 'p1').pack, ['p1']);
  s = night(s, { p1: { target: 'p2' } });
  s = toNight2(s);
  assert.equal(actionFor(s, 'p0').kind, 'bite');
  assert.deepEqual(privateFor(s, 'p0').pack, ['p0', 'p1']);
});

test('Sói thần bí sees the exact role but then does not vote the bite', () => {
  let s = G(['mystic', 'wolf', 'witch', ...V(5)]);
  s = night(s, { p0: { see: 'p2' }, p1: { target: 'p3' } });
  if (s.phase === 'witch') s = step(s);
  assert.deepEqual(last(s, 'p0'), { t: 'mystic', target: 'p2', role: 'witch' });
  assert.equal(alive(s, 'p3'), false);
  assert.throws(() => submit(toNight2(s), 'p0', { see: 'p2', target: 'p3' }));
});

test('Sói câm: the village sees who is muted the next day', () => {
  let s = G(['mute', ...V(6)]);
  s = night(s, { p0: { target: 'p1', extra: 'p2' } });
  assert.ok(s.lines.some((l) => l.t === 'muted' && l.uid === 'p2'));
});

test('Sói thiên thạch bites one more person once and is revealed', () => {
  let s = G(['meteor', 'wolf', ...V(8)]);
  s = night(s, { p0: { target: 'p2', extra: 'p3', meteor: true }, p1: { target: 'p2' } });
  assert.equal(alive(s, 'p3'), false);
  assert.ok(s.lines.some((l) => l.t === 'meteor' && l.uid === 'p0'));
  s = toNight2(s);
  assert.equal(actionFor(s, 'p0').meteor, false);
});

test('Sói Trắng bites with the pack, kills a wolf every second night, wins alone', () => {
  let s = G(['whitewolf', 'wolf', ...V(6)]);
  assert.deepEqual(privateFor(s, 'p1').pack, ['p0', 'p1'], 'the pack sees it as a wolf');
  assert.equal(actionFor(s, 'p0').extra, undefined, 'not on night 1');
  s = night(s, { p0: { target: 'p2' }, p1: { target: 'p2' } });
  s = toNight2(s);
  assert.ok(actionFor(s, 'p0').extra.options.includes('p1'));
  s = night(s, { p0: { target: 'p3', extra: 'p1' }, p1: { target: 'p3' } });
  assert.equal(alive(s, 'p1'), false);
  const t = G(['whitewolf', 'villager']);
  t.players.p1.alive = false;
  assert.equal(winner(t), 'whitewolf');
});

test('Người Thổi Sáo charms two a night, charmed know each other, wins when all others are charmed', () => {
  let s = G(['piper', 'wolf', 'villager', 'villager', 'villager']);
  s = night(s, { p0: { targets: ['p1', 'p2'] }, p1: { target: 'p3' } });
  assert.deepEqual(last(s, 'p2'), { t: 'charmed', all: ['p1', 'p2'] });
  s = step(s);
  s = step(s);
  s = step(s);
  s = night(s, { p0: { targets: ['p4'] } }); // only one uncharmed person left
  assert.throws(() => submit(G(['piper', 'wolf', ...V(3)]), 'p0', { targets: ['p0', 'p1'] }), 'not self');
  assert.equal(s.winner, 'piper');
});

test('R5: Sát nhân kills each night, survives the first bite, dies to the second', () => {
  let s = G(['killer', 'wolf', ...V(6)]);
  s = night(s, { p0: { target: 'p2' }, p1: { target: 'p0' } });
  assert.equal(alive(s, 'p2'), false);
  assert.equal(alive(s, 'p0'), true);
  s = toNight2(s);
  s = night(s, { p1: { target: 'p0' } });
  assert.equal(alive(s, 'p0'), false);
});

test('Ma cà rồng converts the bitten; biting a wolf kills it; guard blocks it', () => {
  let s = G(['vampire', 'wolf', 'guard', ...V(9)]);
  s = night(s, { p0: { target: 'p3' }, p2: { target: 'p4' } });
  assert.equal(s.players.p3.role, 'vampire');
  assert.equal(s.players.p3.side, 'solo', 'group 4: vampires are a solo side');
  assert.deepEqual(privateFor(s, 'p3').coven, ['p0', 'p3']);
  s = toNight2(s);
  s = night(s, { p0: { target: 'p1' }, p3: { target: 'p1' }, p1: { target: 'p5' } });
  assert.equal(alive(s, 'p1'), false);
  assert.throws(() => G(['vampire', 'wolf', ...V(9)]), 'R4: 12 players');
});

test('Chupacabra only kills wolves while wolves live', () => {
  let s = G(['chupacabra', 'wolf', 'wolf', ...V(5)]);
  s = night(s, { p0: { target: 'p3' }, p1: { target: 'p4' } });
  assert.equal(alive(s, 'p3'), true);
  s = toNight2(s);
  s = night(s, { p0: { target: 'p1' }, p2: { target: 'p5' } });
  assert.equal(alive(s, 'p1'), false);
});

test('R2: village does not win while a solo killer lives; R7: last wolf and killer die together is a draw', () => {
  const s = G(['wolf', 'arsonist', 'villager']);
  s.players.p0.alive = false;
  assert.equal(winner(s), null);
  let t = G(['wolf', 'killer', 'villager']);
  t.players.p2.alive = false;
  t = night(t, { p0: { target: 'p1' }, p1: { target: 'p0' } });
  assert.equal(alive(t, 'p1'), true, 'killer spare life');
  t = G(['wolf', 'killer', 'villager']);
  t.players.p2.alive = false;
  t.players.p1.elderLife = 0;
  t = night(t, { p0: { target: 'p1' }, p1: { target: 'p0' } });
  assert.equal(t.winner, 'draw');
});

test('R1: Chán đời wins when lynched and the game goes on', () => {
  let s = G(['fool', 'wolf', 'wolf', ...V(6)]);
  s = night(s, {});
  s = step(s);
  s = step(s);
  s = step(s, { p3: { target: 'p0' }, p4: { target: 'p0' } });
  assert.equal(alive(s, 'p0'), false);
  assert.equal(s.phase, 'night');
  assert.ok(s.personal.includes('p0'));
});

test('R1: Thiên thần wins if it dies on night 1 or day 1, not later', () => {
  let s = G(['angel', 'wolf', ...V(6)]);
  s = night(s, { p1: { target: 'p0' } });
  assert.ok(s.personal.includes('p0'));
  let t = G(['angel', 'wolf', ...V(6)]);
  t = night(t, {});
  t = toNight2(t);
  t = night(t, { p1: { target: 'p0' } });
  assert.ok(!t.personal.includes('p0'));
});

test('Côn đồ picks two on night 1, wins at the end if both died', () => {
  let s = G(['bully', 'wolf', ...V(4)]);
  assert.equal(actionFor(s, 'p0').kind, 'bully');
  s = night(s, { p0: { targets: ['p2', 'p3'] }, p1: { target: 'p2' } });
  s.players.p3.alive = false;
  s.players.p4.alive = false;
  s.players.p5.alive = false;
  s = { ...s, phase: 'vote', acts: {} };
  s = step(s);
  assert.equal(s.winner, 'wolf');
  assert.ok(s.won.includes('p0'));
});

test('Kẻ nhận hợp đồng: target lynched wins; target dies otherwise turns into Chán đời', () => {
  let s = G(['contract', 'wolf', ...V(6)]);
  const target = s.players.p0.contract;
  assert.ok(target && target !== 'p0');
  assert.deepEqual(s.notes.p0[0], { t: 'contract', target });
  const t = structuredClone(s);
  s = night(s, {});
  s = step(s);
  s = step(s);
  const voters = s.seats.filter((u) => u !== target && alive(s, u));
  s = step(s, Object.fromEntries(voters.map((u) => [u, { target }])));
  if (s.players[target].role !== 'idiot') assert.ok(s.personal.includes('p0'));
  let u = night(t, target === 'p1' ? {} : { p1: { target } });
  if (target !== 'p1') assert.equal(u.players.p0.role, 'fool');
});

test('Yêu tinh alive at the end steals the win; needs 8 players', () => {
  const s = G(['goblin', 'wolf', ...V(6)]);
  s.players.p1.alive = false;
  assert.equal(winner(s), 'goblin');
  assert.throws(() => G(['goblin', 'wolf', ...V(4)]));
});

test('robustness: 400 random games with group 3-4 roles always end without errors', () => {
  const rng = seeded(13);
  const pick = (a) => a[Math.floor(rng() * a.length)];
  const wolves = ['wolf', 'cub', 'cursed', 'bigbad', 'alpha', 'sedative', 'minion', 'wolfwitch', 'lone', 'dream', 'mystic', 'wise', 'mute', 'meteor'];
  const solos = ['whitewolf', 'piper', 'killer', 'chupacabra', 'fool', 'bully', 'angel', 'contract', 'arsonist'];
  const vil = ['seer', 'witch', 'guard', 'hunter', 'elder', 'idiot', 'cupid', 'jailor', 'veteran', 'apprentice'];
  const act = (a) => {
    if (rng() < 0.1 && a.kind !== 'witch') return {};
    const t = a.options?.length ? pick(a.options) : null;
    switch (a.kind) {
      case 'pair': case 'detect': case 'bully': case 'charm':
        return a.options.length > 1 ? { targets: [a.options[0], a.options.at(-1)] } : {};
      case 'witch': return { heal: a.heal && rng() < 0.5 ? a.bitten || a.poisoned : false, poison: a.poison && rng() < 0.3 ? pick(a.options) : null };
      case 'bite': {
        if (a.two) return a.options.length > 1 ? { targets: [a.options[0], a.options.at(-1)] } : { target: t };
        if (a.see && rng() < 0.3) return { see: pick(a.see) };
        const r = { target: t };
        if (a.extra?.options.length && rng() < 0.6) r.extra = pick(a.extra.options);
        if (a.curse && rng() < 0.3) r.curse = true;
        if (a.meteor && r.extra && rng() < 0.3) r.meteor = true;
        return r;
      }
      case 'douse': return a.canIgnite && rng() < 0.3 ? { ignite: true } : { target: t };
      case 'execute': return { execute: rng() < 0.5 };
      case 'alert': return { alert: rng() < 0.4 };
      default: return t ? { target: t } : {};
    }
  };
  for (let g = 0; g < 400; g++) {
    const n = 5 + (g % 14);
    const roles = [pick(wolves)];
    if (n >= 7) roles.push(pick(wolves));
    if (rng() < 0.7) roles.push(pick(solos));
    if (n >= 8 && rng() < 0.3) roles.push('goblin');
    if (n >= 12 && rng() < 0.3) roles.push('vampire');
    const pool = vil.filter(() => rng() < 0.5);
    while (roles.length < n && pool.length) roles.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
    while (roles.length < n) roles.push('villager');
    if (roles.includes('apprentice') && !roles.includes('seer')) roles[roles.indexOf('apprentice')] = 'villager';
    if (!roles.some((r) => ['wolf', 'cub', 'cursed', 'bigbad', 'alpha', 'sedative', 'lone', 'dream', 'mystic', 'wise', 'mute', 'meteor'].includes(r))) roles[0] = 'wolf';
    const uniq = roles.map((r, i) => (r !== 'wolf' && r !== 'villager' && roles.indexOf(r) !== i ? 'villager' : r));
    let s = createGame({ seats: uniq.map((_, i) => 'p' + i), roles: uniq, rng });
    let steps = 0;
    while (s.phase !== 'over') {
      assert.ok(++steps < 600, `game ${g} did not end: ${uniq.join(',')}`);
      for (const u of needed(s)) s = submit(s, u, act(actionFor(s, u)));
      s = advance(s, rng);
    }
    assert.ok(Array.isArray(s.won));
  }
});
