// Ổ Trứng Rồng bot. think(priv, pub, me, level, rng) sees only this player's hand and peek, and returns an action or null.
// Choices that run on every poke depend on the game step, not on rng, so a bot does not flip-flop between pokes.
import { PETS } from './cards.js';

const EGGS = ['egg', 'gray', 'devil', 'timer'];
const ESCAPE = ['skip', 'superskip', 'attack', 'tattack', 'rev', 'shuffle', 'bottom']; // best first
const TARGETED = ['tattack'];
const KEEP = ['lull', 'zombie', 'nope', 'shield', 'skip', 'superskip', 'attack']; // given away last

export function think(priv, pub, me, level = 'medium', rng = Math.random) {
  if (!priv || !pub || pub.phase === 'over' || !pub.active?.includes(me)) return null;
  const { can } = priv;
  const hand = priv.hand.filter((c) => c.v);
  const others = pub.active.filter((u) => u !== me);
  const richest = () => others.reduce((a, b) => (pub.counts[b] > pub.counts[a] ? b : a), others[0]);
  const card = (v) => hand.find((c) => c.v === v);
  const cheapest = () => {
    const rank = (c) => (KEEP.includes(c.v) ? 10 + KEEP.length - KEEP.indexOf(c.v) : PETS.includes(c.v) ? 0 : 1);
    return [...priv.hand].sort((a, b) => rank(a) - rank(b))[0];
  };

  if (can.bury) {
    const pos = level === 'easy' ? Math.floor(rng() * (pub.drawCount + 1)) : pub.left > 1 ? pub.drawCount : 0; // on top for the next player, unless we draw again
    return { kind: 'bury', pos, revive: priv.revive[0] ?? null };
  }
  if (can.give) return { kind: 'give', id: cheapest().id };
  if (can.junk) return { kind: 'junk', id: cheapest().id };
  if (can.order) {
    const ids = priv.peek.map((c) => c.id);
    const bad = new Set(priv.peek.filter((c) => EGGS.includes(c.v)).map((c) => c.id));
    return { kind: 'order', ids: [...ids.filter((id) => !bad.has(id)), ...ids.filter((id) => bad.has(id))] };
  }
  if (can.nope) {
    const st = pub.stack, live = st.nopes % 2 === 0;
    const step = pub.active.indexOf(st.by) + (pub.dir ?? 1);
    const nextOfBy = pub.active[(step + pub.active.length) % pub.active.length];
    const hurts = st.by !== me && (st.target === me || (st.kind === 'attack' && nextOfBy === me));
    const wanted = st.by === me;
    const keen = level !== 'easy' || pub.step % 3 === 0;
    if (keen && ((hurts && live) || (wanted && !live))) return { kind: 'nope', id: card('nope').id };
  }
  if (!can.draw) return null;
  if (can.blind) return { kind: 'draw' };

  const top = priv.peek?.[0];
  const has = (v) => can.play.includes(v);
  const play = (v, extra = {}) => ({ kind: 'play', ids: [card(v).id], ...(TARGETED.includes(v) ? { target: richest() } : {}), ...extra });
  const escape = () => {
    const v = ESCAPE.find(has);
    if (v) return play(v);
    if (has('god')) return play('god', { as: 'skip' });
    return null;
  };
  if (top && EGGS.includes(top.v)) return escape() ?? { kind: 'draw' };
  if (top) return { kind: 'draw' }; // we know the next card is safe
  const danger = others.length / Math.max(1, pub.drawCount);
  if (level !== 'easy' && danger > 0.12) {
    if (has('future5')) return play('future5');
    if (has('future')) return play('future');
  }
  if (danger > 0.4 && !card('lull')) { const e = escape(); if (e) return e; }
  if (level === 'hard') { // a matching pair of pets steals a random card from the richest player
    for (const p of PETS) {
      const same = hand.filter((c) => c.v === p);
      if (same.length >= 2) return { kind: 'play', ids: same.slice(0, 2).map((c) => c.id), target: richest() };
    }
  }
  return { kind: 'draw' };
}
