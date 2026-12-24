// Bot for Khai hoang đảo. Sees only its own view; one action per call.
import { HEX, CORNER, EDGE } from './island-map.js';
import { COST, STOCK, has, villageSpots, townSpots, roadSpots, robberSpots, ownersAt, rates, built } from './island.js';

const pips = (n) => (n ? 6 - Math.abs(7 - n) : 0);
const income = (v, u) => { const a = [0, 0, 0, 0, 0]; for (const [c, [o, lv]] of Object.entries(v.towns)) if (o === u) for (const h of CORNER[c].h) if (v.hexes[h][0] < 5) a[v.hexes[h][0]] += pips(v.hexes[h][1]) * lv; return a; };
function site(v, u, c) { // how good a corner is for a village: many likely numbers, goods we lack, a port
  const mine = income(v, u); let s = 0; const kinds = new Set();
  for (const h of CORNER[c].h) { const [t, n] = v.hexes[h]; if (t === 5) continue; s += pips(n) * (mine[t] ? 1 : 1.35); kinds.add(t); }
  return s + kinds.size * 0.8 + (v.ports.some(([e]) => EDGE[e].a === c || EDGE[e].b === c) ? 1 : 0);
}
const best = (list, f) => list.map((x) => [f(x), x]).reduce((a, b) => (!a || b[0] > a[0] ? b : a), null)?.[1];
const free = (v, c) => !v.towns[c] && !CORNER[c].n.some((n) => v.towns[n]);
function roadWorth(v, u, e) { // leads towards an open site, one or two steps away
  let s = 0;
  for (const c of [EDGE[e].a, EDGE[e].b]) {
    if (CORNER[c].e.some((k) => k !== e && v.roads[k] === u) || v.towns[c]) continue;
    if (free(v, c)) s = Math.max(s, site(v, u, c));
    for (const n of CORNER[c].n) if (free(v, n)) s = Math.max(s, site(v, u, n) * 0.6);
  }
  return s;
}
const missing = (hand, cost) => cost.map((n, i) => Math.max(0, n - hand[i]));
const total = (a) => a.reduce((x, y) => x + y, 0);

export function islandBot(v, u, level, rng = Math.random) {
  if (!v?.hand || v.done) return null;
  const noise = level === 'easy' ? 6 : level === 'hard' ? 0 : 1.5, j = () => rng() * noise, hand = v.hand, b = built(v, u);
  const sites = b.village < STOCK.village ? villageSpots(v, u) : [], ups = b.town < STOCK.town ? townSpots(v, u) : [], ways = b.road < STOCK.road ? roadSpots(v, u) : [];
  const goal = ups.length && (!sites.length || (hand[4] >= 2 && hand[2] >= 1)) ? 'town' : sites.length ? 'village' : ways.some((e) => roadWorth(v, u, e) > 0) && b.village < STOCK.village ? 'road' : ups.length ? 'town' : 'card';
  if (v.phase === 'drop') {
    if (!v.need[u]) return null;
    const left = [...hand], out = [0, 0, 0, 0, 0], keep = COST[goal];
    for (let i = 0; i < v.need[u]; i++) { const k = best([0, 1, 2, 3, 4].filter((x) => left[x]), (x) => left[x] - keep[x] * 1.5); left[k]--; out[k]++; }
    return { kind: 'drop', goods: out };
  }
  if (v.offer && v.cur !== u) {
    if (v.offer.yes.includes(u) || v.offer.no.includes(u)) return null;
    const after = hand.map((n, i) => n - v.offer.want[i] + v.offer.give[i]), ok = has(hand, v.offer.want) && (v.scores[v.cur] ?? 0) < v.target - 2;
    const gain = total(missing(hand, COST[goal])) - total(missing(after, COST[goal])) + (total(v.offer.give) - total(v.offer.want)) * 0.4;
    return { kind: ok && gain > (level === 'easy' ? -0.3 : 0.3) ? 'yes' : 'no' };
  }
  if (v.cur !== u) return null;
  if (v.phase === 'village') return { kind: 'village', v: best(villageSpots(v, u, true), (c) => site(v, u, c) + j()) };
  if (v.phase === 'road') return { kind: 'road', e: best(roadSpots(v, u, v.spot), (e) => roadWorth(v, u, e) + j()) };
  if (v.phase === 'robber') {
    const foes = (h) => ownersAt(v, h).filter((o) => o !== u);
    const h = best(robberSpots(v), (x) => (ownersAt(v, x).includes(u) ? -20 : 0) + HEX[x].c.reduce((s, c) => s + (v.towns[c] && v.towns[c][0] !== u ? v.towns[c][1] * pips(v.hexes[x][1]) * (0.5 + v.scores[v.towns[c][0]] / 6) : 0), 0) + j());
    return { kind: 'robber', h, from: best(foes(h).filter((o) => v.goods[o]), (o) => v.scores[o] * 2 + v.goods[o]) ?? null };
  }
  const can = (c) => !v.played && v.cards.filter((x) => x === c).length > (v.newly[c] ?? 0);
  const blocked = ownersAt(v, v.robber).includes(u);
  if (can('guard') && (blocked || (v.phase === 'main' && level !== 'easy'))) return { kind: 'use', card: 'guard' };
  if (v.phase === 'roll') return { kind: 'roll' };
  if (v.free && ways.length) return { kind: 'road', e: best(ways, (e) => roadWorth(v, u, e) + j()) };
  if (ups.length && has(hand, COST.town)) return { kind: 'town', v: best(ups, (c) => CORNER[c].h.reduce((s, h) => s + pips(v.hexes[h][1]), 0)) };
  if (sites.length && has(hand, COST.village)) return { kind: 'village', v: best(sites, (c) => site(v, u, c) + j()) };
  if (can('roads') && ways.length && goal === 'road') return { kind: 'use', card: 'roads' };
  if (can('plenty')) { const m = missing(hand, COST[goal]); if (total(m) > 0 && total(m) <= 2) { if (total(m) === 1) m[m.indexOf(1)] = 2; return { kind: 'use', card: 'plenty', goods: m }; } }
  if (can('corner')) { const m = missing(hand, COST[goal]), i = m.indexOf(Math.max(...m)); if (m[i] > 0) return { kind: 'use', card: 'corner', good: i }; }
  if (goal === 'road' && has(hand, COST.road)) return { kind: 'road', e: best(ways, (e) => roadWorth(v, u, e) + j()) };
  if (v.deck && has(hand, COST.card) && (goal === 'card' || total(hand) > 7 || level === 'hard' && total(missing(hand.map((n, i) => n - COST.card[i]), COST[goal])) <= total(missing(hand, COST[goal])))) return { kind: 'card' };
  const lack = missing(hand, COST[goal]), r = rates(v, u);
  if (total(lack)) {
    const spare = [0, 1, 2, 3, 4].filter((i) => hand[i] - COST[goal][i] >= r[i]);
    if (spare.length) return { kind: 'bank', give: best(spare, (i) => hand[i] - r[i]), get: lack.indexOf(Math.max(...lack)) };
  }
  return { kind: 'end' };
}
