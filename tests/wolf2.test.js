// Derived from docs/wolf-rules.md, milestone 2: groups 1 and 2 (N1-N11, T1-T7),
// Ti Hí, Con Ma, Thầy đồng, and "Chốt thêm khi làm mốc 2" (M2-1..M2-6).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, submit, advance, actionFor, privateFor, needed } from '../js/games/wolf/engine.js';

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
const witchOf = (s) => s.seats.find((u) => s.players[u].role === 'witch');
function night(s, acts, witch) {
  s = step(s, acts);
  if (s.phase === 'witch') s = step(s, witch ? { [witchOf(s)]: witch } : {});
  return s;
}
const alive = (s, u) => s.players[u].alive;
const last = (s, u) => s.notes[u].at(-1);
// From the morning after night 1 to the next night, nobody voted, nobody jailed.
const toNight2 = (s) => step(step(step(s)));
const toNextNight = (s) => step(step(s));

test('N5 + M2-4: jail is chosen in discussion; the jailed cannot be bitten nor act', () => {
  let s = G(['wolf', 'jailor', 'seer', 'villager', 'villager', 'villager']);
  s = night(s, {});
  s = step(s); // mayor -> discuss
  assert.equal(actionFor(s, 'p1').kind, 'jail');
  assert.throws(() => submit(s, 'p1', { target: 'p1' }), 'not self');
  s = step(s, { p1: { target: 'p2' } }); // discuss -> vote
  s = step(s); // vote -> night 2
  assert.equal(actionFor(s, 'p2'), null, 'jailed seer has no action');
  s = night(s, { p0: { target: 'p2' } });
  assert.equal(alive(s, 'p2'), true);
  assert.deepEqual(last(s, 'p2'), { t: 'blocked' }, 'T1');
  assert.equal(s.phase, 'discuss');
  assert.throws(() => submit(s, 'p1', { target: 'p2' }), 'not the same person two days in a row');
});

test('N5 + M2-6: a jailed wolf cannot bite, the pack still bites', () => {
  let s = G(['wolf', 'wolf', 'jailor', 'villager', 'villager', 'villager', 'villager', 'villager']);
  s = night(s, {});
  s = step(s);
  s = step(s, { p2: { target: 'p0' } });
  s = step(s);
  assert.equal(actionFor(s, 'p0'), null);
  s = night(s, { p1: { target: 'p3' } });
  assert.equal(alive(s, 'p3'), false);
});

test('N5: execution kills the jailed even when guarded, once per game', () => {
  let s = G(['wolf', 'jailor', 'guard', 'villager', 'villager', 'villager', 'villager']);
  s = night(s, {});
  s = step(s);
  s = step(s, { p1: { target: 'p0' } });
  s = step(s);
  assert.equal(actionFor(s, 'p1').kind, 'execute');
  s = night(s, { p1: { execute: true }, p2: { target: 'p0' } });
  assert.equal(alive(s, 'p0'), false);
});

test('N3 + M2-3: armor blocks one night attack then is gone; smith cannot arm self, two uses', () => {
  let s = G(['wolf', 'smith', 'villager', 'villager', 'villager', 'villager', 'villager']);
  assert.throws(() => submit(s, 'p1', { target: 'p1' }));
  s = night(s, { p1: { target: 'p2' }, p0: { target: 'p2' } });
  assert.equal(alive(s, 'p2'), true);
  s = toNight2(s);
  s = night(s, { p1: { target: 'p3' }, p0: { target: 'p2' } });
  assert.equal(alive(s, 'p2'), false, 'armor used up');
  s = toNextNight(s);
  assert.equal(actionFor(s, 'p1'), null, 'no armor left');
});

test('N4: fire kills every doused person through guard; only the jailed escape', () => {
  let s = G(['wolf', 'arsonist', 'guard', 'jailor', 'villager', 'villager', 'villager', 'villager', 'villager']);
  s = night(s, { p1: { target: 'p4' } });
  s = toNight2(s);
  s = night(s, { p1: { target: 'p5' } });
  s = toNextNight(s);
  s = night(s, { p1: { target: 'p6' } });
  s = step(s, { p3: { target: 'p5' } }); // day 3: jail p5 for night 4
  s = step(s);
  s = night(s, { p1: { ignite: true }, p2: { target: 'p4' } });
  assert.equal(alive(s, 'p4'), false, 'guard does not stop fire');
  assert.equal(alive(s, 'p6'), false);
  assert.equal(alive(s, 'p5'), true, 'jailed that night');
});

test('N6 + M2-6: veteran on alert kills visitors (not the guard); a biting wolf dies, veteran lives', () => {
  let s = G(['wolf', 'veteran', 'guard', 'seer', 'villager', 'villager', 'villager']);
  s = night(s, { p1: { alert: true }, p0: { target: 'p1' }, p2: { target: 'p1' }, p3: { target: 'p1' } });
  assert.equal(alive(s, 'p1'), true);
  assert.equal(alive(s, 'p0'), false, 'the wolf who went to bite');
  assert.equal(alive(s, 'p2'), true, 'guard spared');
  assert.equal(alive(s, 'p3'), false, 'seer visited');
  assert.equal(s.winner, 'village');
});

test('N6: veteran has three alerts', () => {
  let s = G(['wolf', 'veteran', 'villager', 'villager', 'villager', 'villager', 'villager', 'villager', 'villager']);
  for (let i = 0; i < 3; i++) {
    s = night(s, { p1: { alert: true } });
    s = i === 0 ? toNight2(s) : toNextNight(s);
  }
  assert.equal(actionFor(s, 'p1'), null);
});

test('N7 + M2-1: poison kills after the next day vote; witch sees it and saves one person; guard blocks', () => {
  let s = G(['wolf', 'poisoner', 'witch', 'guard', 'villager', 'villager', 'villager', 'villager']);
  s = step(s, { p1: { target: 'p4' }, p0: { target: 'p5' } });
  const w = actionFor(s, 'p2');
  assert.equal(w.bitten, 'p5');
  assert.equal(w.poisoned, 'p4');
  assert.throws(() => submit(s, 'p2', { heal: 'p6' }), 'only the bitten or the poisoned');
  s = step(s, { p2: { heal: 'p5' } });
  assert.equal(alive(s, 'p5'), true);
  assert.equal(alive(s, 'p4'), true, 'still alive during the day');
  s = step(s); // mayor
  s = step(s); // discuss
  s = step(s); // vote
  assert.equal(alive(s, 'p4'), false);
  assert.ok(s.lines.some((l) => l.t === 'died' && l.uid === 'p4' && l.by === 'poison'));

  let t = G(['wolf', 'poisoner', 'guard', 'villager', 'villager', 'villager', 'villager']);
  t = night(t, { p1: { target: 'p3' }, p2: { target: 'p3' } });
  t = toNight2(t);
  assert.equal(alive(t, 'p3'), true);
});

test('N8 + M2-2: assassin and poisoner do not bite; a right guess kills, through the elder life', () => {
  let s = G(['wolf', 'assassin', 'poisoner', 'elder', 'villager', 'villager', 'villager', 'villager', 'villager']);
  assert.equal(actionFor(s, 'p1').kind, 'assassin');
  assert.equal(actionFor(s, 'p2').kind, 'poison');
  s = night(s, { p1: { target: 'p4', guess: 'seer' } });
  assert.equal(alive(s, 'p4'), true, 'wrong guess does nothing');
  s = toNight2(s);
  s = night(s, { p1: { target: 'p3', guess: 'elder' } });
  assert.equal(alive(s, 'p3'), false);
});

test('N8: seer sees the assassin as a wolf; assassin counts as a wolf for the win', () => {
  let s = G(['assassin', 'seer', 'villager', 'villager', 'villager']);
  s = night(s, { p1: { target: 'p0' } });
  assert.equal(last(s, 'p1').wolf, true);
  let t = G(['assassin', 'villager', 'villager', 'villager', 'villager']);
  t = night(t, { p0: { target: 'p1', guess: 'villager' } });
  t = step(t);
  t = step(t);
  t = step(t, { p0: { target: 'p2' }, p3: { target: 'p2' } });
  t = night(t, { p0: { target: 'p3', guess: 'villager' } });
  assert.equal(t.winner, 'wolf');
});

test('N9: wolves cannot win while a solo killer lives', () => {
  let s = G(['wolf', 'arsonist', 'villager', 'villager', 'villager']);
  s = night(s, { p0: { target: 'p2' } });
  s = step(s);
  s = step(s);
  s = step(s, { p0: { target: 'p3' }, p1: { target: 'p3' } });
  // wolf 1, others 2 (arsonist + villager)
  s = night(s, { p0: { target: 'p4' } });
  assert.equal(s.winner, null, 'arsonist still alive');
});

test('N11: avenger drags the chosen person, unblockable, chains with lovers', () => {
  let s = G(['wolf', 'avenger', 'guard', 'cupid', 'villager', 'villager', 'villager', 'villager']);
  s = night(s, { p1: { target: 'p4' }, p3: { targets: ['p4', 'p5'] } });
  s = toNight2(s);
  s = night(s, { p0: { target: 'p1' }, p2: { target: 'p4' } });
  assert.equal(alive(s, 'p1'), false);
  assert.equal(alive(s, 'p4'), false);
  assert.equal(alive(s, 'p5'), false, 'lover of the dragged one');
});

test('exorcist kills a solo role, spares others, once per game', () => {
  let s = G(['wolf', 'exorcist', 'arsonist', 'villager', 'villager', 'villager', 'villager']);
  s = night(s, { p1: { target: 'p3' } });
  assert.equal(alive(s, 'p3'), true);
  s = toNight2(s);
  assert.equal(actionFor(s, 'p1'), null, 'used');
  let t = G(['wolf', 'exorcist', 'arsonist', 'villager', 'villager', 'villager', 'villager']);
  t = night(t, { p1: { target: 'p2' } });
  assert.equal(alive(t, 'p2'), false);
});

test('T2: aura seer sees special roles; plain villager and plain wolf are not special', () => {
  let s = G(['wolf', 'aura', 'assassin', 'villager', 'villager', 'villager', 'villager', 'villager']);
  s = night(s, { p1: { target: 'p0' } });
  assert.deepEqual(last(s, 'p1'), { t: 'aura', target: 'p0', special: false });
  s = toNight2(s);
  s = night(s, { p1: { target: 'p2' } });
  assert.equal(last(s, 'p1').special, true);
});

test('T3: detective compares current sides', () => {
  let s = G(['wolf', 'detective', 'assassin', 'villager', 'villager', 'villager', 'villager', 'villager']);
  s = night(s, { p1: { targets: ['p0', 'p2'] } });
  assert.deepEqual(last(s, 'p1'), { t: 'detective', targets: ['p0', 'p2'], same: true });
  s = toNight2(s);
  s = night(s, { p1: { targets: ['p0', 'p3'] } });
  assert.equal(last(s, 'p1').same, false);
});

test('T4: observer learns the seer on night 1; apprentice needs a seer and inherits the role', () => {
  let s = G(['wolf', 'observer', 'seer', 'apprentice', 'villager', 'villager']);
  assert.equal(actionFor(s, 'p3'), null);
  s = night(s, { p0: { target: 'p2' } });
  assert.deepEqual(s.notes.p1[0], { t: 'observer', seer: 'p2' });
  s = toNight2(s);
  assert.equal(actionFor(s, 'p3').kind, 'see');
  let t = G(['wolf', 'observer', 'villager', 'villager', 'villager']);
  t = night(t, {});
  assert.deepEqual(t.notes.p1[0], { t: 'observer', seer: null });
  assert.throws(() => G(['wolf', 'apprentice', 'villager', 'villager', 'villager']));
});

test('T5: watcher sees every visitor incl. guard and the biting wolf, not the heal', () => {
  let s = G(['wolf', 'watcher', 'guard', 'witch', 'villager', 'villager', 'villager']);
  s = night(s, { p1: { target: 'p4' }, p2: { target: 'p4' }, p0: { target: 'p4' } }, { heal: true });
  assert.equal(alive(s, 'p4'), true);
  const n = last(s, 'p1');
  assert.equal(n.t, 'watcher');
  assert.deepEqual([...n.visitors].sort(), ['p0', 'p2']);
});

test('tracker sees whom the target visited; insomniac knows if anyone came', () => {
  let s = G(['wolf', 'tracker', 'seer', 'insomniac', 'villager', 'villager']);
  s = night(s, { p1: { target: 'p2' }, p2: { target: 'p3' } });
  assert.deepEqual(last(s, 'p1'), { t: 'tracker', target: 'p2', visited: ['p3'] });
  assert.deepEqual(last(s, 'p3'), { t: 'insomniac', visited: true });
  s = toNight2(s);
  s = night(s, {});
  assert.deepEqual(last(s, 'p3'), { t: 'insomniac', visited: false });
});

test('T6: fox checks target and nearest living neighbours; no wolf means the fox loses its power', () => {
  // ring: p0 fox, p1 villager, p2 villager, p3 villager, p4 wolf, p5 villager
  let s = G(['fox', 'villager', 'villager', 'villager', 'wolf', 'villager']);
  s = night(s, { p0: { target: 'p5' } }); // neighbours p4 and p0
  assert.deepEqual(last(s, 'p0'), { t: 'fox', target: 'p5', wolf: true });
  s = toNight2(s);
  s = night(s, { p0: { target: 'p2' } }); // p1, p2, p3
  assert.equal(last(s, 'p0').wolf, false);
  s = toNextNight(s);
  assert.equal(actionFor(s, 'p0'), null);
});

test('T7: hanging the elder takes group 1 and 2 powers too', () => {
  let s = G(['wolf', 'elder', 'jailor', 'watcher', 'villager', 'villager', 'villager']);
  s = night(s, {});
  s = step(s);
  s = step(s);
  s = step(s, { p4: { target: 'p1' }, p5: { target: 'p1' } });
  assert.equal(actionFor(s, 'p3'), null);
  s = night(s, {}); // -> discussion of day 2
  assert.equal(s.phase, 'discuss');
  assert.equal(actionFor(s, 'p2'), null, 'jailor cannot jail');
});

test('Con Ma dies at the start of night 1, unblockable, sees visits; Thầy đồng asks yes/no, 3 times max', () => {
  let s = G(['wolf', 'ghost', 'medium', 'guard', 'villager', 'villager', 'villager']);
  assert.equal(alive(s, 'p1'), false);
  assert.throws(() => submit(s, 'p3', { target: 'p1' }), 'nobody can protect the ghost');
  s = step(s, { p2: { question: 'Bình có phải Sói không?' }, p0: { target: 'p4' }, p3: { target: 'p4' } });
  assert.equal(s.phase, 'prompt');
  assert.equal(actionFor(s, 'p1').kind, 'ghostAnswer');
  assert.equal(actionFor(s, 'p1').question, 'Bình có phải Sói không?');
  assert.ok(s.notes.p1.some((n) => n.t === 'visits' && n.list.some(([a, b]) => a === 'p0' && b === 'p4')));
  s = step(s, { p1: { answer: true } });
  assert.deepEqual(last(s, 'p2'), { t: 'ghost', question: 'Bình có phải Sói không?', answer: true });
  assert.ok(s.lines.some((l) => l.t === 'died' && l.uid === 'p1'));
  for (let i = 0; i < 2; i++) {
    s = i === 0 ? toNight2(s) : toNextNight(s);
    s = step(s, { p2: { question: 'Câu ' + i } });
    s = step(s, { p1: { answer: false } });
  }
  s = toNextNight(s);
  assert.equal(actionFor(s, 'p2'), null, 'three questions used');
  assert.throws(() => G(['wolf', 'ghost', 'villager', 'villager', 'villager']), 'always paired');
});

test('M2-5: Ti Hí sees the pack choice while peeking; longer peeks get caught', () => {
  let s = G(['wolf', 'tihi', 'villager', 'villager', 'villager']);
  assert.equal(actionFor(s, 'p1').kind, 'peek');
  s = submit(s, 'p0', { target: 'p2' });
  s = submit(s, 'p1', { peeking: true, held: 3 });
  assert.deepEqual(privateFor(s, 'p1').peek, { votes: [['p0', 'p2']], letters: 3 });
  s = submit(s, 'p1', { peeking: false, held: 0 });
  s = advance(s, () => 0);
  assert.ok(!s.notes.p0.some((n) => n.t === 'peeker'), 'held 0 seconds: never caught');
  s = toNight2(s);
  s = submit(s, 'p1', { peeking: false, held: 5 });
  s = advance(s, () => 0.39); // 5 s -> 40%
  assert.deepEqual(last(s, 'p0'), { t: 'peeker', uid: 'p1' });
});

test('robustness: 400 random games with group 1-2 roles always end without errors', () => {
  const rng = seeded(11);
  const pick = (a) => a[Math.floor(rng() * a.length)];
  const extra = ['assassin', 'poisoner', 'arsonist', 'jailor', 'avenger', 'exorcist', 'veteran', 'smith', 'apprentice',
    'aura', 'detective', 'observer', 'watcher', 'tracker', 'fox', 'insomniac', 'tihi', 'seer', 'witch', 'guard', 'hunter',
    'cupid', 'elder', 'idiot'];
  const act = (a) => {
    if (rng() < 0.1 && a.kind !== 'witch') return {};
    switch (a.kind) {
      case 'pair': case 'detect': return a.options.length > 1 ? { targets: [a.options[0], a.options.at(-1)] } : {};
      case 'witch': {
        const heal = a.heal && rng() < 0.5 ? (a.poisoned && rng() < 0.5 ? a.poisoned : a.bitten || a.poisoned) : false;
        return { heal, poison: a.poison && rng() < 0.3 ? pick(a.options) : null };
      }
      case 'assassin': return { target: pick(a.options), guess: pick(a.roles) };
      case 'douse': return a.canIgnite && rng() < 0.3 ? { ignite: true } : { target: pick(a.options) };
      case 'execute': return { execute: rng() < 0.5 };
      case 'alert': return { alert: rng() < 0.4 };
      case 'peek': return { peeking: false, held: Math.floor(rng() * 6) };
      case 'ask': return { question: 'Có phải Sói không?' };
      case 'ghostAnswer': return { answer: rng() < 0.5 };
      default: return a.options?.length ? { target: pick(a.options) } : {};
    }
  };
  for (let g = 0; g < 400; g++) {
    const n = 5 + (g % 14);
    const roles = ['wolf'];
    if (g % 3 === 0 && n >= 7) roles.push('ghost', 'medium');
    const pool = extra.filter(() => rng() < 0.5);
    while (roles.length < n && pool.length) roles.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
    if (roles.includes('apprentice') && !roles.includes('seer')) roles.splice(roles.indexOf('apprentice'), 1);
    while (roles.length < n) roles.push(rng() < 0.2 ? 'wolf' : 'villager');
    let s = createGame({ seats: roles.map((_, i) => 'p' + i), roles, rng });
    let steps = 0;
    while (s.phase !== 'over') {
      assert.ok(++steps < 600, `game ${g} did not end: ${roles.join(',')}`);
      for (const u of needed(s)) s = submit(s, u, act(actionFor(s, u)));
      s = advance(s, rng);
    }
  }
});
