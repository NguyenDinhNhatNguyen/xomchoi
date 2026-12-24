// Derived from docs/wolf-rules.md, "Chế độ Một đêm" (M1-M9).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createOneNight, actionFor, submit, advance, privateFor, publicFor, suggestSet, TURNS, ONE_ROLES } from '../js/games/wolf/onenight.js';

const seats = (n) => Array.from({ length: n }, (_, i) => 'p' + i);
// Cards are dealt in order: seat i gets roles[i], the last three go to the center.
const G = (roles) => createOneNight({ seats: seats(roles.length - 3), roles, shuffle: false });
// Run the whole night; acts maps a turn name to the acts of that turn.
function night(s, acts = {}) {
  while (s.phase === 'night') {
    for (const [u, a] of Object.entries(acts[s.turn] || {})) s = submit(s, u, a);
    s = advance(s);
  }
  return s;
}
const vote = (s, votes) => {
  s = advance(s); // day -> vote
  for (const [u, t] of Object.entries(votes)) s = submit(s, u, { target: t });
  return advance(s);
};
const notes = (s, u) => privateFor(s, u).notes;

test('M1: 3 to 10 players, cards = players + 3, three in the center', () => {
  assert.throws(() => createOneNight({ seats: seats(2), roles: Array(5).fill('villager') }));
  assert.throws(() => createOneNight({ seats: seats(11), roles: Array(14).fill('villager') }));
  assert.throws(() => createOneNight({ seats: seats(4), roles: Array(6).fill('villager') }));
  const s = G(['wolf', 'seer', 'villager', 'villager', 'wolf', 'robber']);
  assert.equal(s.center.length, 3);
});

test('M2 + M3: every turn runs in order, also for roles not in the game', () => {
  const order = (roles) => {
    let s = G(roles);
    const seen = [];
    while (s.phase === 'night') { seen.push(publicFor(s).turn); s = advance(s); }
    return seen;
  };
  const a = order(['wolf', 'seer', 'villager', 'villager', 'wolf', 'robber']);
  const b = order(['villager', 'villager', 'villager', 'wolf', 'wolf', 'tanner']);
  assert.deepEqual(a, TURNS);
  assert.deepEqual(a, b);
  assert.deepEqual(TURNS.filter((t) => t !== 'doppel2'),
    ['doppel', 'wolf', 'minion', 'mason', 'seer', 'robber', 'troublemaker', 'drunk', 'insomniac', 'revealer']);
});

test('Ma Sói: wolves see each other; a lone wolf may look at one center card', () => {
  let s = night(G(['wolf', 'wolf', 'villager', 'seer', 'robber', 'villager']));
  assert.deepEqual(notes(s, 'p0').find((n) => n.t === 'wolves').all, ['p0', 'p1']);
  let t = G(['wolf', 'villager', 'villager', 'seer', 'wolf', 'robber']);
  t = night(t, { wolf: { p0: { index: 1 } } });
  assert.deepEqual(notes(t, 'p0').find((n) => n.t === 'center'), { t: 'center', cards: [[1, 'wolf']] });
});

test('Tay sai knows the wolves; the wolves do not know the minion', () => {
  const s = night(G(['wolf', 'minion', 'wolf', 'villager', 'seer', 'robber', 'villager']));
  assert.deepEqual(notes(s, 'p1').find((n) => n.t === 'wolves').all, ['p0', 'p2']);
  assert.ok(!notes(s, 'p0').find((n) => n.t === 'wolves').all.includes('p1'));
});

test('Anh em kết nghĩa see each other', () => {
  const s = night(G(['mason', 'mason', 'wolf', 'villager', 'wolf', 'seer']));
  assert.deepEqual(notes(s, 'p0').find((n) => n.t === 'masons').all, ['p0', 'p1']);
});

test('Tiên Tri sees one player or two center cards', () => {
  let s = night(G(['seer', 'wolf', 'villager', 'robber', 'wolf', 'tanner']), { seer: { p0: { target: 'p1' } } });
  assert.deepEqual(notes(s, 'p0').at(-1), { t: 'card', target: 'p1', role: 'wolf' });
  s = night(G(['seer', 'wolf', 'villager', 'robber', 'wolf', 'tanner']), { seer: { p0: { center: [0, 2] } } });
  assert.deepEqual(notes(s, 'p0').at(-1), { t: 'center', cards: [[0, 'robber'], [2, 'tanner']] });
});

test('Kẻ cướp swaps with a player and sees the new card (M4: plays for it)', () => {
  let s = night(G(['robber', 'wolf', 'villager', 'villager', 'seer', 'tanner']), { robber: { p0: { target: 'p1' } } });
  assert.deepEqual(notes(s, 'p0').at(-1), { t: 'card', target: 'p0', role: 'wolf' });
  s = vote(s, { p0: 'p2', p1: 'p0', p2: 'p0' });
  assert.equal(s.winner, 'village', 'the robber holds the wolf card and died');
  assert.ok(s.won.includes('p1') && !s.won.includes('p0'));
});

test('Kẻ phá rối swaps two others without looking; Người mất ngủ sees the final card', () => {
  const s = night(G(['troublemaker', 'insomniac', 'wolf', 'villager', 'seer', 'robber']), { troublemaker: { p0: { targets: ['p1', 'p2'] } } });
  assert.equal(notes(s, 'p0').length, 0);
  assert.deepEqual(notes(s, 'p1').at(-1), { t: 'card', target: 'p1', role: 'wolf' });
});

test('Kẻ say swaps with a center card without looking', () => {
  const s = night(G(['drunk', 'wolf', 'villager', 'tanner', 'seer', 'robber']), { drunk: { p0: { index: 0 } } });
  assert.equal(notes(s, 'p0').length, 0);
  assert.equal(publicFor(vote(s, {})).cards.p0, 'tanner');
});

test('Kẻ song trùng copies a role and acts as it at once; a copied wolf wakes with the wolves', () => {
  let s = night(G(['doppel', 'seer', 'wolf', 'villager', 'villager', 'robber']), {
    doppel: { p0: { target: 'p1' } }, doppel2: { p0: { target: 'p2' } },
  });
  assert.deepEqual(notes(s, 'p0')[0], { t: 'card', target: 'p1', role: 'seer' });
  assert.deepEqual(notes(s, 'p0')[1], { t: 'card', target: 'p2', role: 'wolf' });
  s = night(G(['doppel', 'wolf', 'villager', 'villager', 'seer', 'robber']), { doppel: { p0: { target: 'p1' } } });
  assert.deepEqual(notes(s, 'p1').find((n) => n.t === 'wolves').all, ['p0', 'p1']);
});

test('Kẻ tiết lộ flips a card; a wolf or tanner card is turned back down', () => {
  let s = night(G(['revealer', 'villager', 'wolf', 'seer', 'wolf', 'robber']), { revealer: { p0: { target: 'p1' } } });
  assert.deepEqual(publicFor(s).revealed, { uid: 'p1', role: 'villager' });
  s = night(G(['revealer', 'villager', 'wolf', 'seer', 'wolf', 'robber']), { revealer: { p0: { target: 'p2' } } });
  assert.equal(publicFor(s).revealed, null);
  assert.deepEqual(notes(s, 'p0').at(-1), { t: 'card', target: 'p2', role: 'wolf' });
});

test('M5 + M6: the most voted dies; a tie kills all tied; one vote each kills nobody', () => {
  const roles = ['villager', 'villager', 'wolf', 'villager', 'seer', 'robber', 'tanner'];
  let s = vote(night(G(roles)), { p0: 'p2', p1: 'p2', p2: 'p3', p3: 'p0' });
  assert.deepEqual(s.dead, ['p2']);
  s = vote(night(G(roles)), { p0: 'p2', p1: 'p3', p2: 'p3', p3: 'p2' });
  assert.deepEqual(s.dead.sort(), ['p2', 'p3']);
  s = vote(night(G(roles)), { p0: 'p1', p1: 'p2', p2: 'p3', p3: 'p0' });
  assert.deepEqual(s.dead, []);
});

test('Thợ Săn: when the hunter dies, the person he voted for dies too', () => {
  const s = vote(night(G(['hunter', 'villager', 'wolf', 'villager', 'seer', 'robber', 'tanner'])), { p0: 'p2', p1: 'p0', p3: 'p0', p2: 'p1' });
  assert.deepEqual(s.dead.sort(), ['p0', 'p2']);
  assert.equal(s.winner, 'village');
});

test('M7: wolves win when no wolf dies and the tanner lives', () => {
  const s = vote(night(G(['villager', 'villager', 'wolf', 'villager', 'seer', 'robber', 'tanner'])), { p0: 'p1', p2: 'p1', p3: 'p1' });
  assert.equal(s.winner, 'wolf');
  assert.deepEqual(s.won, ['p2']);
});

test('M7: the tanner wins by dying, the wolves lose', () => {
  const s = vote(night(G(['tanner', 'villager', 'wolf', 'villager', 'seer', 'robber', 'villager'])), { p1: 'p0', p2: 'p0', p3: 'p1' });
  assert.equal(s.winner, 'tanner');
  assert.deepEqual(s.won, ['p0']);
});

test('M7: no wolf among players and nobody dies - the village wins', () => {
  const s = vote(night(G(['villager', 'villager', 'seer', 'wolf', 'wolf', 'robber'])), { p0: 'p1', p1: 'p2', p2: 'p0' });
  assert.equal(s.winner, 'village');
  assert.deepEqual(s.won.sort(), ['p0', 'p1', 'p2']);
});

test('M7: the minion wins with the wolves; with no wolves, wins if someone else dies', () => {
  let s = vote(night(G(['minion', 'villager', 'wolf', 'villager', 'seer', 'robber', 'tanner'])), { p0: 'p1', p2: 'p1', p3: 'p1' });
  assert.ok(s.won.includes('p0') && s.won.includes('p2'));
  s = vote(night(G(['minion', 'villager', 'villager', 'wolf', 'wolf', 'seer'])), { p0: 'p1', p2: 'p1' });
  assert.deepEqual(s.won, ['p0']);
});

test('M8: at the end all cards are shown, the center too', () => {
  const s = vote(night(G(['villager', 'wolf', 'villager', 'seer', 'robber', 'tanner'])), {});
  const pub = publicFor(s);
  assert.equal(pub.phase, 'over');
  assert.deepEqual(pub.center, ['seer', 'robber', 'tanner']);
  assert.deepEqual(pub.cards, { p0: 'villager', p1: 'wolf', p2: 'villager' });
});

test('M9: suggested decks', () => {
  for (let n = 3; n <= 10; n++) {
    const d = suggestSet(n);
    assert.equal(d.length, n + 3);
    assert.equal(d.filter((r) => r === 'wolf').length, 2);
    assert.equal(d.includes('minion'), n >= 6);
    for (const r of ['seer', 'robber', 'troublemaker']) assert.ok(d.includes(r), `${r} for ${n}`);
    assert.ok(d.every((r) => ONE_ROLES[r]));
    assert.doesNotThrow(() => createOneNight({ seats: seats(n), roles: d }));
  }
});

test('robustness: 300 random one-night games always end', () => {
  let x = 7;
  const rng = () => ((x = (x * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const pick = (a) => a[Math.floor(rng() * a.length)];
  for (let g = 0; g < 300; g++) {
    const n = 3 + (g % 8);
    let s = createOneNight({ seats: seats(n), roles: suggestSet(n), rng });
    while (s.phase !== 'over') {
      for (const u of s.seats) {
        const a = actionFor(s, u);
        if (!a) continue;
        const act = a.kind === 'center' ? { center: [0, 1] } : a.kind === 'index' ? { index: Math.floor(rng() * 3) }
          : a.kind === 'targets' ? { targets: a.options.slice(0, 2) } : a.options?.length ? { target: pick(a.options) } : {};
        s = submit(s, u, act);
      }
      s = advance(s, rng);
    }
    assert.ok(s.winner);
  }
});

test('Rule 20 is classic only: in Một đêm nobody votes for themself', () => {
  let s = advance(night(G(['villager', 'wolf', 'villager', 'seer', 'robber', 'tanner'])));
  assert.ok(!actionFor(s, 'p0').options.includes('p0'));
});