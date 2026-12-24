// Derived from docs/wolf-rules.md, milestone 5: event cards (E1-E10), Hỗn loạn (H1-H3),
// Chớp nhoáng (K1-K3), Mafia (F1-F4).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, submit, advance, actionFor, privateFor, publicFor, needed } from '../js/games/wolf/engine.js';
import { EVENTS, DEFAULT_EVENTS } from '../js/games/wolf/events.js';
import { total, chaosSet, blitzSet, mafiaSet } from '../js/games/wolf/balance.js';
import { ROLES } from '../js/games/wolf/roles.js';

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
const V = (n) => Array(n).fill('villager');
const events = (s) => s.lines.filter((l) => l.t === 'event').map((l) => l.key);
const ev = (key, extra = {}) => ({ events: [key], eventChance: 1, ...extra });
// Night 1 -> mayor -> discuss -> vote -> night 2 -> morning of day 2 (a card is drawn here).
const toDay2 = (s, night2 = {}) => step(step(step(step(step(s)))), night2);

// ---------- event cards ----------
test('E1 + E4: from day 2 a ticked card is drawn and shown after the deaths', () => {
  let s = G(['wolf', ...V(7)], ev('census'));
  s = step(s, { p0: { target: 'p1' } });
  assert.deepEqual(events(s), [], 'no card on day 1');
  s = toDay2(G(['wolf', ...V(7)], ev('census')), { p0: { target: 'p2' } });
  const i = s.lines.findIndex((l) => l.t === 'event');
  assert.ok(i > s.lines.findIndex((l) => l.t === 'died' && l.uid === 'p2'));
  assert.deepEqual(s.lines.at(-1), { t: 'census', wolves: 1 });
});

test('E1: no card when the room ticked none', () => {
  const s = toDay2(G(['wolf', ...V(7)], { events: [], eventChance: 1 }));
  assert.deepEqual(events(s), []);
});

test('E2: each card comes out once per game', () => {
  let s = G(['wolf', ...V(11)], { events: ['census', 'market'], eventChance: 1 });
  s = toDay2(s);
  for (let d = 0; d < 3; d++) s = step(step(step(s)));
  assert.equal(events(s).length, 2);
  assert.equal(new Set(events(s)).size, 2);
});

test('E3: a useless card is never drawn', () => {
  const s = toDay2(G(['wolf', ...V(7)], ev('whiteNight')));
  assert.deepEqual(events(s), [], 'no seer');
  let t = G(['wolf', ...V(7)], ev('reelect'));
  t = step(step(t), { p1: { target: null } }); // night, nobody is elected mayor
  t = step(step(step(t)));
  assert.deepEqual(events(t), [], 'no mayor');
});

test('E5 + Mưa lớn: a day card works the same day, no vote today', () => {
  const s = toDay2(G(['wolf', ...V(7)], ev('rain')));
  assert.deepEqual(events(s), ['rain']);
  const t = step(s); // discuss ends
  assert.equal(t.phase, 'night');
});

test('E5 + Trăng tròn: a night card works the next night, the pack bites two', () => {
  let s = toDay2(G(['wolf', ...V(7)], ev('fullMoon')));
  assert.equal(events(s)[0], 'fullMoon');
  s = step(step(s));
  assert.equal(actionFor(s, 'p0').two, true);
  s = step(s, { p0: { targets: ['p3', 'p4'] } });
  assert.equal(alive(s, 'p3'), false);
  assert.equal(alive(s, 'p4'), false);
});

test('Nhật thực: nobody acts the next night', () => {
  let s = step(step(toDay2(G(['wolf', 'seer', ...V(6)], ev('eclipse')))));
  assert.equal(s.phase, 'night');
  assert.equal(actionFor(s, 'p0'), null);
  assert.equal(actionFor(s, 'p1'), null);
});

test('Hội làng: each voter has two votes today', () => {
  let s = step(toDay2(G(['wolf', ...V(7)], ev('assembly'))));
  assert.equal(actionFor(s, 'p1').two, true);
  s = step(s, { p1: { targets: ['p3', 'p4'] }, p2: { targets: ['p3', 'p5'] } });
  assert.equal(alive(s, 'p3'), false);
});

test('Bầu lại: the village votes for a mayor again today', () => {
  let s = G(['wolf', ...V(7)], ev('reelect'));
  s = step(step(s), { p1: { target: 'p1' } });
  s = step(step(step(s)));
  assert.equal(s.phase, 'mayor');
});

test('Cúm mùa: two people are muted today', () => {
  const s = toDay2(G(['wolf', ...V(7)], ev('flu')));
  assert.equal(s.lines.filter((l) => l.t === 'muted').length, 2);
});

test('E6: Thư nặc danh names 3 people with at least one wolf; not drawn with fewer than 3 non-wolves', () => {
  const s = toDay2(G(['wolf', ...V(7)], ev('letter')));
  const l = s.lines.find((x) => x.t === 'letter');
  assert.equal(l.list.length, 3);
  assert.ok(l.list.includes('p0'));
  let t = G(['wolf', ...V(4)], ev('letter'));
  t = step(t, { p0: { target: 'p1' } });
  t = step(step(step(t)));
  t = step(t, { p0: { target: 'p2' } }); // morning of day 2: only p3, p4 left besides the wolf
  assert.equal(t.phase, 'discuss');
  assert.deepEqual(events(t), []);
});

test('Đổi chỗ: the seats are shuffled', () => {
  const s = toDay2(G(['wolf', ...V(11)], ev('shuffle')));
  assert.ok(s.lines.some((l) => l.t === 'shuffle'));
  assert.deepEqual([...s.seats].sort(), Array.from({ length: 12 }, (_, i) => 'p' + i).sort());
});

test('Đêm trắng: the seer checks two people the next night', () => {
  let s = step(step(toDay2(G(['wolf', 'seer', ...V(6)], ev('whiteNight')))));
  assert.equal(actionFor(s, 'p1').two, true);
  s = step(s, { p1: { targets: ['p0', 'p2'] } });
  assert.equal(s.notes.p1.filter((n) => n.t === 'seer').length, 2);
});

test('Lời trăng trối: who dies the next night leaves one line', () => {
  let s = step(step(toDay2(G(['wolf', ...V(7)], ev('lastWords')))));
  s = step(s, { p0: { target: 'p5' } });
  assert.equal(actionFor(s, 'p5').kind, 'lastWords');
  s = step(s, { p5: { text: 'p0 là Sói' } });
  assert.ok(s.lines.some((l) => l.t === 'lastWords' && l.uid === 'p5' && l.text === 'p0 là Sói'));
});

test('Phiếu kín: only the result is shown', () => {
  let s = step(toDay2(G(['wolf', ...V(7)], ev('secret'))));
  s = step(s, { p1: { target: 'p3' } });
  const v = s.lines.filter((l) => l.t === 'votes').at(-1);
  assert.equal(v.count, undefined);
  assert.equal(alive(s, 'p3'), false);
});

test('Sương dày: the deaths of the next night are announced the morning after', () => {
  let s = step(step(toDay2(G(['wolf', ...V(9)], ev('thickFog')))));
  s = step(s, { p0: { target: 'p5' } });
  assert.equal(alive(s, 'p5'), false);
  assert.ok(!s.lines.some((l) => l.t === 'died' && l.uid === 'p5'));
  assert.ok(publicFor(s).alive.includes('p5'));
  s = step(step(step(s)));
  assert.ok(s.lines.some((l) => l.t === 'died' && l.uid === 'p5'));
  assert.ok(!publicFor(s).alive.includes('p5'));
});

test('Chợ phiên: one random player gets armor', () => {
  const s = toDay2(G(['wolf', ...V(7)], ev('market')));
  assert.equal(s.seats.filter((u) => s.players[u].armor).length, 1);
});

test('E7: Tráo vai never swaps Con Ma, Thầy đồng or the lovers', () => {
  for (let k = 0; k < 20; k++) {
    let s = createGame({ seats: ['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7'], roles: ['wolf', 'ghost', 'medium', 'cupid', 'seer', 'guard', 'villager', 'villager'],
      opts: ev('swap'), shuffle: false, rng: seeded(k) });
    s = step(s, { p3: { targets: ['p4', 'p5'] } }, seeded(k));
    s = step(step(step(step(s, {}, seeded(k)), {}, seeded(k)), {}, seeded(k)), {}, seeded(k));
    const swapped = s.seats.filter((u) => s.notes[u].some((n) => n.t === 'swap'));
    assert.ok(swapped.every((u) => !['p1', 'p2', 'p4', 'p5'].includes(u)), `swapped ${swapped}`);
  }
});

test('Ma trơi: wolves do not see each other\'s choice', () => {
  const s = step(step(toDay2(G(['wolf', 'wolf', ...V(8)], ev('wisp')))));
  const t = submit(s, 'p0', { target: 'p3' });
  assert.equal(privateFor(t, 'p1').packVotes, undefined);
});

test('E8: by default 8 cards help the wolves and 8 help the village', () => {
  const f = (x) => DEFAULT_EVENTS.filter((k) => EVENTS[k].favor === x).length;
  assert.equal(DEFAULT_EVENTS.length, 24);
  assert.equal(f('wolf'), f('village'));
});

test('E9: Tin đồn says it is a rumour', () => {
  const s = toDay2(G(['wolf', ...V(7)], ev('rumor')));
  const got = s.seats.flatMap((u) => s.notes[u]).filter((n) => n.t === 'rumor');
  assert.equal(got.length, 1);
  assert.equal(typeof got[0].wolf, 'boolean');
});

test('E10: Giếng ước - the hanged guesses a role; right means death, the Elder gives no penalty', () => {
  let s = step(toDay2(G(['wolf', 'elder', 'seer', ...V(5)], ev('well'))));
  s = step(s, { p0: { target: 'p3' }, p2: { target: 'p3' } });
  assert.equal(actionFor(s, 'p3').kind, 'well');
  s = step(s, { p3: { target: 'p1', guess: 'elder' } });
  assert.equal(alive(s, 'p1'), false);
  assert.ok(!s.powersLost);
});

test('Lễ cầu an: the first attack of the night fails', () => {
  let s = step(step(toDay2(G(['wolf', ...V(7)], ev('prayer')))));
  s = step(s, { p0: { target: 'p5' } });
  assert.equal(alive(s, 'p5'), true);
});

test('Trộm đêm: one player loses one use', () => {
  const s = toDay2(G(['wolf', 'veteran', ...V(6)], ev('robbery')));
  assert.equal(s.players.p1.left, 2);
});

test('Đuốc sáng: counts last night\'s visits', () => {
  const s = toDay2(G(['wolf', 'guard', ...V(6)], ev('torch')), { p0: { target: 'p3' }, p1: { target: 'p2' } });
  assert.deepEqual(s.lines.find((l) => l.t === 'torch'), { t: 'torch', count: 2 });
});

test('Kẻ lạ mặt: one more vote for the leader', () => {
  let s = step(toDay2(G(['wolf', ...V(7)], ev('stranger'))));
  s = step(s, { p1: { target: 'p3' }, p2: { target: 'p3' }, p4: { target: 'p5' } });
  assert.equal(s.lines.filter((l) => l.t === 'votes').at(-1).count.p3, 3);
});

// ---------- Hỗn loạn ----------
test('H1 + H2: chaos sets keep C2-C4 and a total between -4 and +4', () => {
  const rng = seeded(5);
  const info = ['seer', 'aura', 'detective', 'observer', 'watcher', 'tracker', 'fox', 'insomniac', 'medium', 'apprentice'];
  for (let n = 5; n <= 20; n++) {
    for (let k = 0; k < 5; k++) {
      const roles = chaosSet(n, rng);
      assert.equal(roles.length, n);
      const t = total(roles);
      assert.ok(t >= -4 && t <= 4, `total ${t} for ${n}`);
      const wolves = roles.filter((r) => ROLES[r].side === 'wolf').length;
      assert.equal(wolves, Math.max(1, Math.floor(n / 4)), `C2 for ${n}: ${roles}`);
      const solo = roles.filter((r) => ROLES[r].side === 'solo');
      assert.ok(solo.length <= (n < 10 ? 1 : 2), `C3 ${roles}`);
      assert.ok(solo.filter((r) => ROLES[r].killer).length <= 1);
      assert.ok(roles.filter((r) => info.includes(r)).length <= 3, `C4 ${roles}`);
      assert.doesNotThrow(() => createGame({ seats: roles.map((_, i) => 'p' + i), roles, opts: { mode: 'chaos' } }));
    }
  }
});

// ---------- Chớp nhoáng ----------
test('K1: blitz sets for 5-8 players', () => {
  for (let n = 5; n <= 8; n++) {
    const roles = blitzSet(n, seeded(n));
    assert.equal(roles.length, n);
    assert.equal(roles.filter((r) => r === 'wolf').length, Math.max(1, Math.floor(n / 4)));
    assert.ok(roles.includes('seer') && roles.includes('guard'));
    assert.equal(roles.filter((r) => !['wolf', 'seer', 'guard', 'villager'].includes(r)).length, 1);
  }
});

test('K2 + K3: blitz has no mayor and no event cards', () => {
  let s = G(blitzSet(6, seeded(1)), { mode: 'blitz', events: DEFAULT_EVENTS, eventChance: 1 });
  s = step(s);
  assert.equal(s.phase, 'discuss');
  s = step(step(step(s)));
  assert.deepEqual(events(s), []);
});

// ---------- Mafia ----------
test('F1 + F2: mafia sets for 6-15 players', () => {
  for (let n = 6; n <= 15; n++) {
    const roles = mafiaSet(n);
    assert.equal(roles.length, n);
    assert.equal(roles.filter((r) => ROLES[r].side === 'wolf').length, Math.max(1, Math.floor(n / 4)));
    assert.ok(roles.includes('godfather') && roles.includes('doctor') && roles.includes('cop'));
    assert.ok(roles.every((r) => ['mafia', 'godfather', 'doctor', 'cop', 'townie'].includes(r)));
  }
});

test('F2: the cop sees the godfather as a townie; the doctor saves, also the same person twice, self once', () => {
  let s = G(['godfather', 'mafia', 'cop', 'doctor', 'townie', 'townie', 'townie', 'townie'], { mode: 'mafia' });
  s = step(s, { p0: { target: 'p4' }, p1: { target: 'p4' }, p2: { target: 'p0' }, p3: { target: 'p4' } });
  assert.equal(alive(s, 'p4'), true);
  assert.equal(s.notes.p2.at(-1).wolf, false);
  s = step(step(step(s)));
  assert.ok(actionFor(s, 'p3').options.includes('p4'), 'same person again');
  s = step(s, { p0: { target: 'p3' }, p1: { target: 'p3' }, p3: { target: 'p3' } });
  assert.equal(alive(s, 'p3'), true);
  s = step(step(s));
  assert.ok(!actionFor(s, 'p3').options.includes('p3'), 'self only once');
});

test('F3 + F4: mafia reveals roles on death, no elder penalty, no events', () => {
  let s = G(['mafia', 'cop', 'doctor', ...Array(5).fill('townie')], { mode: 'mafia', events: DEFAULT_EVENTS, eventChance: 1 });
  s = step(s, { p0: { target: 'p4' } });
  assert.equal(s.lines.find((l) => l.t === 'died').role, 'townie');
  assert.equal(s.opts.elderPenalty, false);
  s = step(step(step(step(s)))); // mayor, discuss, vote, night 2 -> morning of day 2
  assert.equal(s.n, 2);
  assert.deepEqual(events(s), []);
});

test('robustness: 300 random games with all event cards always end without errors', () => {
  const rng = seeded(23);
  const pick = (a) => a[Math.floor(rng() * a.length)];
  for (let g = 0; g < 300; g++) {
    const n = 5 + (g % 16);
    const mode = ['classic', 'chaos', 'mafia'][g % 3];
    const roles = mode === 'chaos' ? chaosSet(n, rng) : mode === 'mafia' && n >= 6 ? mafiaSet(n) : [...Array(Math.max(1, Math.floor(n / 4))).fill('wolf'), 'seer', 'guard', 'witch', 'hunter', ...V(n)].slice(0, n);
    let s = createGame({ seats: roles.map((_, i) => 'p' + i), roles, opts: { mode, events: DEFAULT_EVENTS, eventChance: 1 }, rng });
    let steps = 0;
    while (s.phase !== 'over') {
      assert.ok(++steps < 800, `game ${g} did not end: ${roles.join(',')}`);
      for (const u of needed(s)) {
        const a = actionFor(s, u);
        if (!a || ['pass', 'shoot'].includes(a.kind)) continue;
        const t = a.options?.length ? pick(a.options) : null;
        let act = t ? { target: t } : {};
        if (a.two || ['pair', 'detect', 'bully'].includes(a.kind)) act = a.options.length > 1 ? { targets: [a.options[0], a.options.at(-1)] } : {};
        if (a.kind === 'witch') act = {};
        if (a.kind === 'lastWords') act = { text: 'hi' };
        if (['assassin', 'well'].includes(a.kind)) act = { target: t, guess: pick(a.roles) };
        if (a.kind === 'scapegoat') act = { targets: [] };
        if (['chooseSide', 'thief', 'actor', 'servant', 'martyr', 'trouble'].includes(a.kind)) act = {};
        try { s = submit(s, u, act); } catch { s = submit(s, u, {}); }
      }
      s = advance(s, rng);
    }
  }
});
