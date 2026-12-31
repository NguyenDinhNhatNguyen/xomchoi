// Bots for the 52-card games: (view of their own seat, me, level, rng) -> act.
import { pick } from '../fun/util.js';
import { suit } from '../deck/cards.js';
import { val, C as CLUB, D as DIAMOND, H as HEART, S as SPADE } from './lib.js';
import { cheeseMax } from './wine.js';
import { suspects } from './spy.js';
import { battle } from './rats.js';
import { cheapest, valid, power } from './regicide.js';

const top = (list, f) => { let best = list[0], b = -Infinity; for (const x of list) { const v = f(x); if (v > b) { b = v; best = x; } } return best; };

export function trio(v, me, level, rng) {
  if (v.swap) { const odd = v.hand.findIndex((n) => v.hand.filter((x) => x === n).length === 1); return odd < 0 || rng() < 0.3 ? { kind: 'keep' } : { kind: 'swap', i: odd }; }
  const open = (i) => v.open.some((o) => o.from === 'mid' && o.i === i), mem = level === 'easy' ? 0.45 : level === 'hard' ? 1 : 0.8;
  const turned = (u) => v.open.some((o) => o.from === u);
  const known = []; // [number, act] whose result is known
  v.mid.forEach((x, i) => { if (x && !open(i) && v.seen[i] && rng() < mem) known.push([v.seen[i], { kind: 'mid', i }]); });
  if (v.hand.length) known.push([v.hand[0], { kind: 'low', u: me }], [v.hand.at(-1), { kind: 'high', u: me }]);
  for (const [u, p] of Object.entries(v.peek)) if (u !== me && v.counts[u] && !turned(u)) for (const s of ['low', 'high']) if (p[s] && rng() < mem) known.push([p[s], { kind: s, u }]);
  // what I have not seen yet: covered cards, and ends of hands nobody has shown
  const isKnown = (a) => known.some(([, k]) => k.kind === a.kind && k.i === a.i && k.u === a.u);
  const fresh = v.mid.flatMap((x, i) => (x && !open(i) && !v.seen[i] ? [{ kind: 'mid', i }] : []));
  const ends = v.seats.filter((u) => u !== me && v.counts[u]).flatMap((u) => [{ kind: 'low', u }, { kind: 'high', u }]).filter((a) => !isKnown(a));
  const all = () => pick([...v.mid.flatMap((x, i) => (x && !open(i) ? [{ kind: 'mid', i }] : [])), ...v.seats.filter((u) => v.counts[u]).flatMap((u) => [{ kind: 'low', u }, { kind: 'high', u }])], rng);
  const guess = (n) => {
    const e = ends.filter((a) => (n <= 6 ? a.kind === 'low' : a.kind === 'high')), l = (n <= 4 || n >= 9) && e.length ? e : fresh.length ? fresh : e.length ? e : ends;
    return l.length ? pick(l, rng) : all();
  };
  if (v.open.length) { const n = v.open[0].n, hit = known.find(([m]) => m === n); return hit ? hit[1] : guess(n); }
  // the same end of my own hand gives several copies in a row
  const worth = (n) => known.filter(([m, a]) => m === n && a.u !== me).length + (v.hand[0] === n || v.hand.at(-1) === n ? v.hand.filter((x) => x === n).length : 0) + (n === 7 ? 0.5 : 0);
  const best = known.length ? top(known, ([n]) => worth(n) + rng() * 0.3) : null;
  if (best && worth(best[0]) >= 3) return best[1];
  if (fresh.length + ends.length) return pick(fresh.length && rng() < 0.7 ? fresh : ends.length ? ends : fresh, rng); // look first, the known pair waits
  return all();
}

export function skull(v, me, level, rng) {
  const mine = v.mine, bluff = mine.includes('S'), others = v.total - mine.length;
  const max = mine.length + (level === 'easy' ? Math.floor(others * rng()) : Math.min(others, 1 + (rng() < 0.75 ? 1 : 0) + (level === 'hard' && others > 3 && rng() < 0.35 ? 1 : 0)));
  if (v.phase === 'first' || (v.phase === 'put' && v.hand.length && !(v.total > v.seats.length && rng() < 0.45))) {
    const f = v.hand.filter((c) => c === 'F').length, s = v.hand.includes('S');
    return { kind: 'put', c: !f ? 'S' : !s ? 'F' : rng() < (v.phase === 'first' ? 0.3 : 0.2) ? 'S' : 'F' };
  }
  if (v.phase === 'put') return { kind: 'bid', n: bluff ? 1 + Math.floor(rng() * 2) : Math.max(1, Math.min(max, mine.length)) };
  if (v.phase === 'bid') {
    const n = v.bid.n + 1;
    if (n > v.total) return { kind: 'pass' };
    if (bluff) return rng() < 0.2 && n <= v.total - 2 ? { kind: 'bid', n } : { kind: 'pass' };
    return n <= max ? { kind: 'bid', n } : { kind: 'pass' };
  }
  if (v.phase === 'lose') return { kind: 'lose', c: v.own.filter((c) => c === 'F').length > 2 || !v.own.includes('S') ? 'F' : 'S' };
  const can = v.seats.filter((u) => u !== me && v.down[u] > (v.up[u]?.length ?? 0));
  return { kind: 'flip', u: level === 'easy' ? pick(can, rng) : top(can, (u) => (v.bids[u] ?? 0) * 0.5 + (v.counts[u] < 4 ? 0.1 : 0) + rng() * 0.6) }; // whoever bid is more likely to have put flowers
}

export function wine(v, me, level, rng) {
  if (v.phase === 'pour') {
    const others = v.alive.filter((u) => u !== me), poison = others.filter(() => rng() < 0.5);
    if (!poison.length) poison.push(pick(others, rng));
    if (rng() < 0.25 && poison.length < others.length) poison.push(me);
    const cheese = v.cheeseMax ? [...v.alive].sort(() => rng() - 0.5).slice(0, Math.floor(rng() * (cheeseMax(v.alive.length) + 1))) : [];
    return { kind: 'pour', poison, cheese };
  }
  if (v.thieves.length && rng() < 0.3) return { kind: 'steal', u: pick(v.thieves, rng) };
  if (!v.targets.length || rng() < 0.5) return { kind: 'drink' };
  const passed = v.moves.filter((m) => m.to === me); // someone gave me his glass: he did not trust it
  if (level !== 'easy' && v.targets.includes(v.dealer) && rng() < (passed.length ? 0.6 : 0.35)) return { kind: 'swap', u: v.dealer };
  return { kind: 'swap', u: pick(v.targets, rng) };
}

export function spy(v, me, level, rng) {
  const sus = suspects(v, me), o = v.seats.find((u) => u !== me);
  if (sus.length === 1) return { kind: 'guess', c: sus[0] };
  const gifts = v.hand.flatMap((c) => v.facts[c].map(([k, n]) => ({ kind: 'give', c, fact: k, n })));
  const act = ({ kind, c, fact }) => ({ kind, c, fact });
  if (!gifts.length) return { kind: 'guess', c: pick(sus, rng) };
  if (level === 'easy') return act(pick(gifts, rng));
  const unknown = (spyCard) => known(v, me, o, spyCard);
  const worlds = level === 'hard' ? sus : sus.slice(0, 2);
  // how many suspects the other side keeps after this gift, on average over what I still think possible
  const keeps = (x) => worlds.reduce((n, w) => n + suspects({ seats: v.seats, face: v.face, hand: unknown(w), front: { [me]: v.front[me], [o]: x ? [...v.front[o], x.c] : v.front[o] }, log: x ? [...v.log, { u: me, c: x.c, kind: x.fact, n: x.n }] : v.log }, o).length, 0) / worlds.length;
  const best = top(gifts, (x) => keeps(x) + rng() * 0.05);
  if (keeps(best) <= 1.34 && sus.length <= 3) return { kind: 'guess', c: pick(sus, rng) }; // the other side is about to know
  return act(best);
}
// the other hand if `spyCard` is the spy
function known(v, me, o, spyCard) {
  const seen = new Set([v.face, spyCard, ...v.hand, ...v.front[me], ...v.front[o]]);
  return Array.from({ length: 52 }, (_, i) => i).filter((c) => !seen.has(c) && inPack(c));
}
const inPack = (c) => (suit(c) === SPADE ? [5, 6, 7].includes(val(c)) : val(c) < 5);

export function rats(v, me, level, rng) {
  const o = v.seats.find((u) => u !== me), all = [0, 1, 2, 3, 4, 5, 6, 7];
  if (level === 'easy') return { kind: 'play', c: pick(v.hand, rng) };
  const foe = v.shown !== null ? [v.shown] : v.mode === 'same' ? all.filter((c) => !v.log.some((r) => r[o] === c)) : all;
  const worth = (c, y) => {
    const r = battle(c, y, v.bonus[me], v.bonus[o]);
    if (r.w === null) return -0.05;
    const n = v.held + ((r.w ? y : c) === 4 ? 2 : 1), mine = r.w === 0;
    if (r.crown || (v.wins[mine ? me : o] + n >= v.need)) return mine ? 6 : -6;
    return mine ? n : -n;
  };
  const cost = [0.1, 0.15, 0.1, 0.1, 0.1, 0.25, 0.2, 0.45];
  const score = v.hand.map((c) => foe.reduce((n, y) => n + worth(c, y), 0) / foe.length - (v.shown !== null ? cost[c] : cost[c] / 2));
  if (v.shown !== null) return { kind: 'play', c: v.hand[score.indexOf(Math.max(...score))] };
  const heat = level === 'hard' ? 3 : 1.5, w = score.map((s) => Math.exp(s * heat)); // never predictable
  let r = rng() * w.reduce((a, b) => a + b, 0);
  return { kind: 'play', c: v.hand[Math.max(0, w.findIndex((x) => (r -= x) <= 0))] };
}

export function cuttle(v, me, level, rng) {
  const o = v.seats.find((u) => u !== me), my = v.scores[me], his = v.scores[o], goal = v.goals[me], near = his >= v.goals[o] - 10;
  const NEXT = { 21: 14, 14: 10, 10: 7, 7: 5, 5: 5 }, permWorth = { 8: 4, 12: 5, 13: 7 };
  const jackOf = (t) => { for (const u of v.seats) for (const p of v.points[u]) if (p.jacks.includes(t)) return p; return null; };
  const targetWorth = (t) => { const p = jackOf(t); return p ? (my + val(p.c) >= goal ? 900 : val(p.c) * 1.6) : permWorth[val(t)] + (near && val(t) === 13 ? 5 : 0); };
  if (v.phase === 'four') return { kind: 'drop', cards: [...v.hand].sort((a, b) => keep(a) - keep(b)).slice(0, 2) };
  if (v.phase === 'counter') {
    const twos = v.hand.filter((c) => val(c) === 2), s = v.stack, x = val(s.c);
    if (!twos.length || (level === 'easy' && rng() < 0.6)) return { kind: 'ok' };
    const hurt = s.u === me ? 9 : { 1: my - his, 2: s.t === undefined ? 0 : 6, 3: 3, 4: 5, 5: 4, 6: v.perms[me].length * 5 - v.perms[o].length * 4, 7: 3, 9: s.t === undefined ? 0 : 4 }[x];
    return hurt >= (twos.length > 1 ? 4 : 6) ? { kind: 'two', c: twos[0] } : { kind: 'ok' };
  }
  if (level === 'easy' && rng() < 0.45) return pick(v.moves, rng);
  const value = (m) => {
    const x = m.c === undefined ? 0 : val(m.c);
    switch (m.kind) {
      case 'draw': return 3 + (v.hand.length < 4 ? 2.5 : 0) - (near ? 2 : 0);
      case 'pass': return 0;
      case 'point': return my + x >= goal ? 1000 : x * 0.75 - (v.hand.length < 3 ? 1 : 0);
      case 'perm': return x === 13 ? (my >= NEXT[goal] ? 1000 : 6.5) : x === 12 ? (my + v.perms[me].length ? 5.5 : 3) : v.perms[me].some((c) => val(c) === 8) ? 0 : 4.2;
      case 'scuttle': return val(m.t) * 1.1 - x * 0.35 + (near ? 6 : 0) + 2 * v.points[o].find((p) => p.c === m.t).jacks.length;
      case 'jack': return v.points[me].some((p) => p.c === m.t) ? -val(m.t) : my + val(m.t) >= goal ? 1000 : val(m.t) * 1.5 + (near ? 6 : 0);
      default: return { 1: () => (his - my) * 1.1 - 3 + (near ? 4 : 0), 2: () => targetWorth(m.t) - 1.5, 3: () => 1.5 + keep(m.t) * 0.6, 4: () => 3.6, 5: () => 5.6 - v.hand.length * 0.3, 6: () => (v.perms[o].reduce((n, c) => n + permWorth[val(c)], 0) - v.perms[me].reduce((n, c) => n + permWorth[val(c)], 0)) - 2, 7: () => 4.4, 9: () => targetWorth(m.t) * 0.6 - 1 }[x]();
    }
  };
  return top(v.moves, (m) => value(m) + rng() * (level === 'hard' ? 0.1 : 1));
}
const keep = (c) => ({ 11: 9, 13: 8, 10: 7, 12: 6, 2: 6.5, 9: 5, 8: 5, 5: 5, 7: 5, 1: 4, 6: 3 })[val(c)] ?? 2; // what a card is worth in the hand

// Weights found by random search over full games
export const RW = [5.45, 1.37, 7.58, 2.92, 0.33, 0.22, 39.16, 11.89, 0.35, 1.21, 0.67, 1.32, 0.66];
export function regicide(v, me, level, rng) {
  const h = v.hand, need = v.attack;
  if (v.phase === 'next') return { kind: 'next', u: top(v.seats, (u) => v.counts[u] + (u === me ? 0.5 : 0)) };
  if (v.phase === 'suffer') { const cs = cheapest(h, need); return cs ? { kind: 'pay', cards: cs } : { kind: 'refill' }; }
  if (!h.length) return v.canYield ? { kind: 'yield' } : { kind: 'refill' };
  if (level === 'easy' && rng() < 0.4) return { kind: 'play', cards: [pick(h, rng)] };
  const sets = [];
  for (let m = 1; m < 1 << h.length; m++) { const cs = h.filter((_, i) => m & (1 << i)); if (cs.length < 5 && valid(cs)) sets.push(cs); }
  const sum = (cs) => cs.reduce((n, c) => n + power(c), 0), left = v.hp - v.dmg, imm = (s) => suit(v.enemy) === s && !v.open;
  const room = v.seats.reduce((n, u) => n + v.max - v.counts[u], 0);
  const w = RW, few = v.tavern < 12;
  const value = (cs) => {
    if (cs[0] > 51) return suit(v.enemy) === SPADE || suit(v.enemy) === CLUB ? w[0] : w[0] / 3;
    const x = sum(cs), on = (s) => cs.some((c) => suit(c) === s) && !imm(s), rest = h.filter((c) => !cs.includes(c));
    const dealt = x * (on(CLUB) ? 2 : 1), heal = on(HEART) ? Math.min(x, v.discard) : 0, draw = on(DIAMOND) ? Math.min(x, room + cs.length, v.tavern + heal) : 0;
    let s = Math.min(dealt, left) * w[1] + draw * w[2] + heal * (few ? w[3] : w[4]) - x * w[5];
    if (dealt === left) s += w[6]; else if (dealt > left) s += w[7] - (dealt - left) * w[8];
    if (dealt < left) {
      const hit = Math.max(0, need - (on(SPADE) ? x : 0)), mineDraw = Math.ceil(draw / v.seats.length);
      if (on(SPADE)) s += Math.min(x, need) * w[9] * Math.min(3, 1 + (left - dealt) / 20);
      if (sum(rest) + mineDraw * 5 < hit) s -= 500; else if (hit) { const pay = cheapest(rest, hit); s -= pay ? sum(pay) * w[10] + pay.length * w[11] : 30; }
    }
    return s - cs.length * w[12] - (cs.some((c) => val(c) === 1) && cs.length === 1 ? 2 : 0);
  };
  const best = top(sets, value);
  if (v.jokers && value(best) < -100) return { kind: 'refill' };
  if (value(best) < -100 && v.canYield && sum(h) >= need) return { kind: 'yield' };
  return { kind: 'play', cards: best };
}
