// Miền Tây bot. It reads only its own view: open roles, who has been attacking the sheriff (v.heat), distances and its hand.
import { pick } from './util.js';

// How much this bot wants to hurt someone; 0 or less = leave alone.
function hate(v, me, t, level) {
  const mine = v.role[me], role = v.role[t], heat = v.heat[t], left = v.seats.length - v.dead.length;
  if (mine === 'outlaw') return role === 'sheriff' ? 10 : heat < 0 ? 4 - heat : heat > 0 ? 0 : 1;
  if (mine === 'traitor') {
    if (role === 'sheriff') return left === 2 ? 10 : 0;
    return 3 + Math.max(0, heat);
  }
  if (role === 'sheriff') return 0;
  const unknown = level === 'easy' ? 2 : 1; // the law side shoots strangers only when nobody looks guilty
  return heat > 0 ? 5 + heat : heat < 0 ? (left <= 3 ? 1 : 0) : unknown;
}

export function west(v, _p, me, level, rng) {
  const hand = v.hand, n = (c) => hand.filter((x) => x === c).length;
  if (v.phase === 'react') {
    const { need, kind } = v.ask;
    if (!n(need)) return { kind: 'pass' };
    if (level === 'easy' && rng() < 0.25) return { kind: 'pass' };
    if (kind === 'wolves' && v.life[me] > 3 && n('shot') === 1 && level === 'hard') return { kind: 'pass' }; // keep the only bullet while healthy
    return { kind: 'use' };
  }
  if (v.phase === 'discard') {
    const keep = ['heal', 'dodge', 'shot', 'duel', 'steal', 'trash', 'gatling', 'wolves'];
    const worth = (c) => { const i = keep.indexOf(c); return i < 0 ? 99 : i; };
    return { kind: 'discard', cards: [...hand].sort((a, b) => worth(b) - worth(a)).slice(0, v.mustDrop) };
  }
  const foes = Object.keys(v.dist), play = (card, extra = {}) => ({ kind: 'play', card, ...extra });
  const by = (list) => list.map((t) => [t, hate(v, me, t, level)]).filter(([, h]) => h > 0).sort((a, b) => b[1] - a[1] || v.life[a[0]] - v.life[b[0]]).map(([t]) => t);
  const targets = by(foes), alive = v.seats.length - v.dead.length, eq = v.equip[me];
  const range = { rapid: 1.5, gun2: 2, gun3: 3, gun4: 4, gun5: 5 }, gun = Math.max(1, ...eq.map((c) => range[c] ?? 1));
  if (n('supply')) return play('supply');
  if (n('heal') && v.life[me] < v.max[me] && alive > 2 && (level !== 'hard' || v.life[me] <= v.max[me] - 1)) return play('heal');
  for (const c of ['barrel', 'horseFar', 'horseNear']) if (n(c) && !eq.includes(c)) return play(c);
  const better = hand.filter((c) => range[c] > gun).sort((a, b) => range[b] - range[a])[0];
  if (better) return play(better);
  if (n('dynamite') && !eq.includes('dynamite') && (level === 'easy' || v.life[me] > 3)) return play('dynamite');
  if (n('jail')) { const t = targets.find((x) => v.role[x] !== 'sheriff' && !v.equip[x].includes('jail')); if (t) return play('jail', { target: t }); }
  for (const c of ['steal', 'trash']) if (n(c)) {
    // things on the table first, then a random hand card
    for (const t of c === 'steal' ? targets.filter((x) => v.dist[x] <= 1) : targets) {
      const thing = v.equip[t].find((x) => x !== 'jail' && x !== 'dynamite');
      if (thing) return play(c, { target: t, from: thing });
      if (v.handSize[t]) return play(c, { target: t, from: 'hand' });
    }
  }
  if (n('gatling') || n('wolves')) {
    const sheriff = foes.find((t) => v.role[t] === 'sheriff');
    if (!sheriff || v.role[me] === 'outlaw' || v.life[sheriff] > 2) return play(n('gatling') ? 'gatling' : 'wolves');
  }
  if (n('duel') && targets.length && (n('shot') >= 1 || level === 'easy')) return play('duel', { target: targets[0] });
  if (n('shot') && v.canShoot) {
    const near = targets.filter((t) => v.dist[t] <= v.range);
    if (near.length) return play('shot', { target: level === 'easy' ? pick(near, rng) : near[0] });
  }
  return { kind: 'end' };
}
