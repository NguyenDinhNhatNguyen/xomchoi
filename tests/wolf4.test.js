// Derived from docs/wolf-rules.md, milestone 4: group 5 (P1-P9), group 6 (V1-V7),
// mechanic roles (Sói sương mù, Thợ pháo), group 7 (G1-G9), "Chốt thêm khi làm mốc 4" (M4-1..M4-10).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, submit, advance, actionFor, privateFor, needed, bombTimeout } from '../js/games/wolf/engine.js';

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
const V = (n) => Array(n).fill('villager');
const toNight2 = (s) => step(step(step(s)));
const toNextNight = (s) => step(step(s));
const has = (s, t, extra = {}) => s.lines.some((l) => l.t === t && Object.entries(extra).every(([k, v]) => l[k] === v));
// From the morning of day 1: mayor, discuss, then vote with these acts.
const day1Vote = (s, votes) => step(step(step(s)), votes);

// ---------- group 5 ----------
test('P2: seer sees Người lai as a wolf; G8: the bear does not roar for it', () => {
  let s = G(['seer', 'halfblood', 'bear', 'villager', 'wolf', ...V(3)]);
  s = step(s, { p0: { target: 'p1' } });
  assert.equal(last(s, 'p0').wolf, true);
  assert.ok(!has(s, 'roar'), 'bear neighbours are the halfblood and a villager');
});

test('P3: Người bị nguyền turns into a wolf when bitten, not when guarded; the curse of Sói Cha Nguyền stays', () => {
  let s = G(['wolf', 'accursed', 'guard', ...V(5)]);
  s = step(s, { p0: { target: 'p1' }, p2: { target: 'p1' } });
  assert.equal(s.players.p1.role, 'accursed');
  s = toNight2(s);
  s = step(s, { p0: { target: 'p1' }, p2: { target: 'p3' } });
  assert.equal(alive(s, 'p1'), true);
  assert.equal(s.players.p1.side, 'wolf');
  s = toNextNight(s);
  assert.equal(actionFor(s, 'p1').kind, 'bite', 'P1: wakes with the pack from the next night');
});

test('M4-1: Chó Sói picks a side on night 1', () => {
  let s = G(['wolfdog', 'wolf', ...V(6)]);
  assert.equal(actionFor(s, 'p0').kind, 'chooseSide');
  s = step(s, { p0: { side: 'wolf' } });
  assert.equal(s.players.p0.side, 'wolf');
  let t = G(['wolfdog', 'wolf', ...V(6)]);
  t = step(t, {});
  assert.equal(t.players.p0.side, 'village', 'no choice means village');
});

test('P8: Đứa Trẻ Hoang Dã turns wolf when the idol dies, whatever the cause', () => {
  let s = G(['wildchild', 'wolf', ...V(6)]);
  s = step(s, { p0: { target: 'p2' }, p1: { target: 'p2' } });
  assert.equal(s.players.p0.side, 'wolf');
  assert.deepEqual(last(s, 'p0'), { t: 'wild' });
});

test('P4 + M4-2: Kẻ trộm sees two spare cards (villager or wolf), must take a wolf when both are wolves', () => {
  let s = G(['thief', 'wolf', ...V(6)]);
  const a = actionFor(s, 'p0');
  assert.equal(a.kind, 'thief');
  assert.equal(a.cards.length, 2);
  assert.ok(a.cards.every((c) => c === 'villager' || c === 'wolf'));
  assert.equal(a.must, a.cards.every((c) => c === 'wolf'));
  s = step(s, { p0: { take: 0 } });
  assert.equal(s.players.p0.role, a.cards[0]);
});

test('P5: Người hầu takes the role of the hanged in secret, with its state', () => {
  let s = G(['servant', 'witch', 'wolf', ...V(5)]);
  s = step(s, { p2: { target: 'p3' } });
  s = step(s, { p1: { heal: true } }); // witch uses the heal
  s = day1Vote(s, { p0: { target: 'p1' }, p2: { target: 'p1' }, p4: { target: 'p1' } });
  assert.equal(s.phase, 'prompt');
  assert.equal(actionFor(s, 'p0').kind, 'servant');
  s = step(s, { p0: { take: true } });
  assert.equal(alive(s, 'p1'), false);
  assert.equal(s.players.p0.role, 'witch');
  assert.ok(has(s, 'servant', { uid: 'p0', target: 'p1' }));
  assert.ok(!s.lines.some((l) => l.t === 'servant' && l.role), 'role stays secret');
  assert.equal(s.potions.heal, false, 'used heal stays used');
});

test('M4-3: Diễn Viên uses each of 3 spare info roles once', () => {
  let s = G(['actor', 'wolf', ...V(6)]);
  const a = actionFor(s, 'p0');
  assert.equal(a.choices.length, 3);
  const r = a.choices[0];
  const act = r === 'detective' ? { use: r, targets: ['p1', 'p2'] } : { use: r, target: 'p1' };
  s = step(s, { p0: act });
  assert.equal(s.players.p0.role, 'actor');
  assert.ok(s.notes.p0.length > 0, 'got an info note');
  s = toNight2(s);
  assert.ok(!actionFor(s, 'p0').choices.includes(r));
});

test('P6: Kẻ trộm xác takes the role, side and state of a dead player once', () => {
  let s = G(['graverobber', 'wolf', 'hunter', ...V(5)]);
  assert.equal(actionFor(s, 'p0'), null, 'nobody dead yet');
  s = step(s, { p1: { target: 'p3' } });
  s = toNight2(s);
  s = step(s, { p0: { target: 'p3' } });
  assert.equal(s.players.p0.role, 'villager');
  s = toNextNight(s);
  assert.equal(actionFor(s, 'p0'), null, 'once per game');
});

test('P7: Kẻ song trùng copies role and side on night 1; Cupid becomes villager', () => {
  let s = G(['doppel', 'wolf', ...V(6)]);
  s = step(s, { p0: { target: 'p1' } });
  assert.equal(s.players.p0.role, 'wolf');
  assert.equal(s.players.p0.side, 'wolf');
  let t = G(['doppel', 'cupid', 'wolf', ...V(5)]);
  t = step(t, { p0: { target: 'p1' } });
  assert.equal(t.players.p0.role, 'villager');
});

test('P9: Diễn Viên loses power after the Elder is hanged', () => {
  let s = G(['actor', 'elder', 'wolf', ...V(5)]);
  s = step(s);
  s = day1Vote(s, { p2: { target: 'p1' }, p3: { target: 'p1' } });
  assert.equal(actionFor(s, 'p0'), null);
});

// ---------- group 6 ----------
test('V1: a tie kills Vật Tế Thần, who then picks tomorrow\'s voters', () => {
  let s = G(['scapegoat', 'wolf', ...V(6)]);
  s = step(s);
  s = day1Vote(s, { p2: { target: 'p3' }, p3: { target: 'p2' } });
  assert.equal(alive(s, 'p0'), false);
  assert.equal(actionFor(s, 'p0').kind, 'scapegoat');
  s = step(s, { p0: { targets: ['p2', 'p3'] } });
  s = step(s); // night 2 -> discuss
  s = step(s); // discuss -> vote
  assert.equal(actionFor(s, 'p4'), null);
  assert.equal(actionFor(s, 'p2').kind, 'vote');
});

test('V6: Thẩm phán secretly asks for a second vote once', () => {
  let s = G(['judge', 'wolf', ...V(6)]);
  s = step(s);
  assert.equal(day1Vote(s, {}).phase, 'night');
  s = day1Vote(s, { p0: { target: 'p2', again: true }, p3: { target: 'p2' } });
  assert.equal(s.phase, 'vote');
  assert.equal(alive(s, 'p2'), false);
  s = step(s, { p0: { target: 'p3', again: true } });
  assert.equal(s.phase, 'night', 'once per game');
});

test('Hoàng tử survives the first hanging and keeps the vote', () => {
  let s = G(['prince', 'wolf', ...V(6)]);
  s = step(s);
  s = day1Vote(s, { p2: { target: 'p0' } });
  assert.equal(alive(s, 'p0'), true);
  assert.ok(has(s, 'prince', { uid: 'p0' }));
  s = step(step(s)); // night 2 -> discuss -> vote
  assert.equal(actionFor(s, 'p0').kind, 'vote');
});

test('Người hòa bình can only vote to spare', () => {
  let s = G(['pacifist', 'wolf', ...V(6)]);
  s = step(step(step(s))); // night -> mayor -> discuss -> vote
  assert.deepEqual(actionFor(s, 'p0').options, []);
});

test('V5: Người gác cổng bans a person from tomorrow\'s vote, not the same twice in a row', () => {
  let s = G(['gatekeeper', 'wolf', ...V(6)]);
  s = step(s, { p0: { target: 'p2' } });
  assert.ok(has(s, 'banned', { uid: 'p2' }));
  s = step(step(s));
  assert.equal(actionFor(s, 'p2'), null);
  s = step(s);
  assert.ok(!actionFor(s, 'p0').options.includes('p2'));
});

test('V1: Con quạ adds two votes', () => {
  let s = G(['raven', 'wolf', ...V(6)]);
  s = step(s, { p0: { target: 'p3' } });
  s = day1Vote(s, { p2: { target: 'p4' } });
  assert.equal(alive(s, 'p3'), false);
});

test('Kẻ gây rối: that day the village hangs two', () => {
  let s = G(['trouble', 'wolf', ...V(6)]);
  s = step(step(s));
  assert.equal(actionFor(s, 'p0').kind, 'trouble');
  s = step(s, { p0: { double: true } });
  s = step(s, { p2: { target: 'p3' }, p4: { target: 'p3' }, p5: { target: 'p6' } });
  assert.equal(alive(s, 'p3'), false);
  assert.equal(alive(s, 'p6'), false);
});

test('V3: Xạ thủ shoots in public during the day, two bullets', () => {
  let s = G(['gunner', 'wolf', ...V(6)]);
  s = step(step(s));
  assert.equal(actionFor(s, 'p0').kind, 'shoot');
  s = submit(s, 'p0', { target: 'p3' });
  assert.equal(alive(s, 'p3'), false);
  assert.ok(has(s, 'gunner', { uid: 'p0', target: 'p3' }));
  s = submit(s, 'p0', { target: 'p4' });
  assert.equal(actionFor(s, 'p0'), null, 'out of bullets');
});

test('V1: Người tử đạo can die instead of the person about to be hanged', () => {
  let s = G(['martyr', 'wolf', ...V(6)]);
  s = step(s);
  s = day1Vote(s, { p2: { target: 'p3' } });
  assert.equal(actionFor(s, 'p0').kind, 'martyr');
  s = step(s, { p0: { take: true } });
  assert.equal(alive(s, 'p0'), false);
  assert.equal(alive(s, 'p3'), true);
});

test('V4: Kẻ ôm bom takes the two nearest living neighbours, unblockable', () => {
  let s = G(['villager', 'blaster', 'guard', 'wolf', ...V(4)]);
  s = step(s, { p3: { target: 'p1' }, p2: { target: 'p2' } });
  assert.equal(alive(s, 'p1'), false);
  assert.equal(alive(s, 'p0'), false);
  assert.equal(alive(s, 'p2'), false);
});

test('V7: Pháp sư câm mutes someone for the next day', () => {
  let s = G(['silencer', 'wolf', ...V(6)]);
  s = step(s, { p0: { target: 'p2' } });
  assert.ok(has(s, 'muted', { uid: 'p2' }));
});

// ---------- mechanic roles ----------
test('Sói sương mù: once per game, the next day is skipped', () => {
  let s = G(['fog', 'wolf', ...V(8)]);
  assert.equal(actionFor(s, 'p0').fog, true);
  s = step(s, { p0: { target: 'p2', fog: true } });
  assert.equal(s.phase, 'night');
  assert.equal(s.n, 2);
  assert.equal(alive(s, 'p2'), false, 'deaths are still reported');
  assert.ok(has(s, 'fog'));
  assert.equal(actionFor(s, 'p0').fog, false);
});

test('Thợ pháo: the bomb is passed in public and blows up on the secret pass count', () => {
  let s = G(['grenadier', 'wolf', ...V(6)]);
  s = step(s, { p0: { target: 'p2' } });
  assert.ok(has(s, 'bomb', { uid: 'p2' }));
  const left = s.bomb.left;
  assert.ok(left >= 1 && left <= 13);
  assert.deepEqual(last(s, 'p0'), { t: 'bombCount', left });
  s = step(s); // mayor -> discuss
  let holder = 'p2', from = null;
  for (let i = 1; i <= left; i++) {
    const a = actionFor(s, holder);
    assert.equal(a.kind, 'pass');
    if (from) assert.ok(!a.options.includes(from), 'no passing back');
    const to = a.options.find((u) => u !== 'p1') ?? a.options[0];
    s = submit(s, holder, { target: to });
    from = holder;
    holder = to;
  }
  assert.equal(alive(s, holder), false, 'explodes in the hands of the receiver');
  assert.ok(has(s, 'boom', { uid: holder }));
  assert.equal(s.players.p0.bombLost, holder !== 'p1');
});

test('Thợ pháo: time out explodes the bomb in the holder\'s hands; opening the vote too', () => {
  let s = G(['grenadier', 'wolf', ...V(6)]);
  s = step(s, { p0: { target: 'p2' } });
  s = step(s);
  s = bombTimeout(s);
  assert.equal(alive(s, 'p2'), false);
  let t = G(['grenadier', 'wolf', ...V(6)]);
  t = step(t, { p0: { target: 'p3' } });
  t = step(step(t));
  assert.equal(alive(t, 'p3'), false, 'M4-8');
});

test('Thợ pháo: the bomb skips a banned player', () => {
  let s = G(['grenadier', 'gatekeeper', 'wolf', ...V(5)]);
  s = step(s, { p0: { target: 'p3' }, p1: { target: 'p4' } });
  s = step(s);
  assert.ok(!actionFor(s, 'p3').options.includes('p4'));
});

// ---------- group 7 ----------
test('G1 + G2: Mục sư blessing blocks one night death, even fire', () => {
  let s = G(['priest', 'arsonist', 'wolf', ...V(5)]);
  s = step(s, { p0: { target: 'p3' }, p1: { target: 'p3' } });
  s = toNight2(s);
  s = step(s, { p1: { ignite: true } });
  assert.equal(alive(s, 'p3'), true);
  s = toNextNight(s);
  assert.equal(actionFor(s, 'p0'), null, 'once per game');
});

test('G3: Người cứng cỏi survives the night and dies after the next day vote; healed the same night is fine', () => {
  let s = G(['tough', 'wolf', ...V(6)]);
  s = step(s, { p1: { target: 'p0' } });
  assert.equal(alive(s, 'p0'), true);
  s = step(step(step(s)));
  assert.equal(alive(s, 'p0'), false);
});

test('G4: Người bệnh bitten to death makes the pack skip the next bite', () => {
  let s = G(['sick', 'wolf', ...V(6)]);
  s = step(s, { p1: { target: 'p0' } });
  s = toNight2(s);
  assert.equal(actionFor(s, 'p1'), null);
});

test('G5: Kẻ ngủ nhờ escapes an attack at home, dies with the host or at a wolf\'s house', () => {
  let s = G(['sleeper', 'wolf', ...V(6)]);
  s = step(s, { p0: { target: 'p2' }, p1: { target: 'p0' } });
  assert.equal(alive(s, 'p0'), true);
  s = toNight2(s);
  assert.ok(!actionFor(s, 'p0').options.includes('p2'), 'not the same house twice in a row');
  s = step(s, { p0: { target: 'p3' }, p1: { target: 'p3' } });
  assert.equal(alive(s, 'p0'), false);
  let t = G(['sleeper', 'wolf', ...V(6)]);
  t = step(t, { p0: { target: 'p1' } });
  assert.equal(alive(t, 'p0'), false);
});

test('G6: Người hồi sinh brings back one dead player, announced; not Con Ma', () => {
  let s = G(['reviver', 'wolf', 'ghost', 'medium', ...V(5)]);
  assert.ok(!actionFor(s, 'p0')?.options.includes('p2'));
  s = step(s, { p1: { target: 'p4' } });
  s = toNight2(s);
  s = step(s, { p0: { target: 'p4' } });
  assert.equal(alive(s, 'p4'), true);
  assert.ok(has(s, 'revived', { uid: 'p4' }));
});

test('G7: Kỵ sĩ kiếm rỉ bitten to death kills the nearest wolf on the left the next night', () => {
  let s = G(['villager', 'wolf', 'villager', 'knight', 'wolf', ...V(4)]);
  s = step(s, { p1: { target: 'p3' }, p4: { target: 'p3' } });
  assert.equal(alive(s, 'p3'), false);
  s = toNight2(s);
  s = step(s, {});
  assert.equal(alive(s, 'p1'), false, 'p1 is the nearest wolf going left from p3');
  assert.equal(alive(s, 'p4'), true);
});

test('G8: Thần Gấu roars when a true wolf-side neighbour lives, including the minion', () => {
  let s = G(['minion', 'bear', 'villager', 'wolf', ...V(4)]);
  s = step(s);
  assert.ok(has(s, 'roar'));
});

test('Thợ săn nữ kills once at night', () => {
  let s = G(['huntress', 'wolf', ...V(6)]);
  s = step(s, { p0: { target: 'p1' } });
  assert.equal(alive(s, 'p1'), false);
});

test('M4-4: Người say learns and uses a hidden village role on night 3', () => {
  let s = G(['drunk', 'wolf', ...V(6)]);
  const later = s.players.p0.later;
  assert.ok(later);
  assert.equal(s.players.p0.role, 'drunk');
  s = step(s);
  s = toNight2(s);
  assert.equal(s.players.p0.role, 'drunk');
  s = step(s);
  s = toNextNight(s);
  assert.equal(s.n, 3);
  assert.equal(s.players.p0.role, later);
  assert.deepEqual(last(s, 'p0'), { t: 'sober', role: later });
});

test('Anh em kết nghĩa know each other from the start', () => {
  const s = G(['brother', 'brother', 'wolf', ...V(5)]);
  assert.deepEqual(s.notes.p0[0], { t: 'siblings', all: ['p0', 'p1'] });
});

test('robustness: 400 random games with group 5-7 roles always end without errors', () => {
  const rng = seeded(17);
  const pick = (a) => a[Math.floor(rng() * a.length)];
  const pool = ['halfblood', 'accursed', 'wolfdog', 'wildchild', 'thief', 'servant', 'actor', 'graverobber', 'doppel',
    'scapegoat', 'judge', 'prince', 'pacifist', 'gatekeeper', 'raven', 'trouble', 'gunner', 'martyr', 'blaster',
    'grenadier', 'priest', 'tough', 'sick', 'sleeper', 'reviver', 'knight', 'bear', 'huntress', 'drunk',
    'seer', 'witch', 'guard', 'hunter', 'idiot', 'elder', 'cupid'];
  const act = (a) => {
    if (rng() < 0.1 && !['witch', 'servant', 'martyr'].includes(a.kind)) return {};
    const t = a.options?.length ? pick(a.options) : null;
    switch (a.kind) {
      case 'pair': case 'detect': return a.options.length > 1 ? { targets: [a.options[0], a.options.at(-1)] } : {};
      case 'scapegoat': return { targets: a.options.filter(() => rng() < 0.5) };
      case 'witch': return { heal: a.heal && rng() < 0.5 ? a.bitten || a.poisoned : false, poison: a.poison && rng() < 0.3 ? t : null };
      case 'bite': return { target: t, fog: a.fog && rng() < 0.2 ? true : undefined };
      case 'chooseSide': return { side: rng() < 0.5 ? 'wolf' : 'village' };
      case 'thief': return { take: a.must ? 0 : pick([0, 1, null]) };
      case 'servant': case 'martyr': return { take: rng() < 0.5 };
      case 'trouble': return { double: rng() < 0.5 };
      case 'actor': {
        const use = pick(a.choices);
        return use === 'detective' ? (a.options.length > 1 ? { use, targets: [a.options[0], a.options.at(-1)] } : {}) : { use, target: t };
      }
      case 'vote': return { target: t, again: a.judge && rng() < 0.3 ? true : undefined };
      default: return t ? { target: t } : {};
    }
  };
  for (let g = 0; g < 400; g++) {
    const n = 6 + (g % 13);
    const roles = ['wolf'];
    if (n >= 8) roles.push(rng() < 0.5 ? 'wolf' : 'fog');
    if (rng() < 0.3) roles.push('brother', 'brother');
    const left = pool.filter(() => rng() < 0.5);
    while (roles.length < n && left.length) roles.push(left.splice(Math.floor(rng() * left.length), 1)[0]);
    while (roles.length < n) roles.push('villager');
    let s = createGame({ seats: roles.map((_, i) => 'p' + i), roles, rng });
    let steps = 0;
    while (s.phase !== 'over') {
      assert.ok(++steps < 800, `game ${g} did not end: ${roles.join(',')}`);
      if (s.phase === 'discuss') {
        // day actions apply at once: a few bomb passes and gunner shots
        for (let k = 0; k < 4 && s.phase === 'discuss'; k++) {
          const u = needed(s).find((v) => ['pass', 'shoot'].includes(actionFor(s, v).kind));
          if (!u) break;
          s = submit(s, u, { target: pick(actionFor(s, u).options) });
        }
        if (s.phase !== 'discuss') continue;
      }
      for (const u of needed(s)) {
        const a = actionFor(s, u);
        if (!a || ['pass', 'shoot'].includes(a.kind)) continue;
        s = submit(s, u, act(a));
      }
      s = advance(s, rng);
    }
  }
});

test('Rule 20: in the classic modes a player may vote to hang themself', () => {
  let s = G(['wolf', ...V(7)]);
  s = step(step(step(s))); // night -> mayor -> discuss -> vote
  assert.ok(actionFor(s, 'p2').options.includes('p2'));
  s = step(s, { p2: { target: 'p2' }, p3: { target: 'p2' } });
  assert.equal(alive(s, 'p2'), false);
});