// Bot for Ghép đất: tries every place and turn, and values what gets finished, what grows and what a person there may earn.
import { TILES, mapOf, spots, trace, around, choices, townsBy } from './land.js';

const worth = { road: 1, town: 2 };
function claim(map, v, x, y, i) { // rough value of putting a person on this part
  const s = TILES[map.get(`${x},${y}`)[2]].segs[i];
  if (s.t === 'shrine') return 1.5 + around(map, x, y) * 0.7;
  const f = trace(map, x, y, i);
  if (s.t === 'field') return v.left > 25 ? 0 : townsBy(map, f).filter((c) => !c.open).length * 2.6;
  return f.open ? f.tiles * worth[s.t] * (v.left > 8 ? 0.8 : 0.5) + (s.t === 'town' ? 1.5 : 0.5) - (s.t === 'town' ? f.open / 6 : 0) : f.tiles * worth[s.t];
}
function best(map, v, u, x, y) {
  if (!v.free[u]) return [0, null];
  const keep = v.free[u] === 1 ? 4 : v.free[u] === 2 ? 2.5 : 1.2; // people are worth holding back
  return choices(map, v.men, x, y, v.farm).map((i) => [claim(map, v, x, y, i) - keep, i]).reduce((a, b) => (b[0] > a[0] ? b : a), [0, null]);
}
function grown(map, v, u, x, y) { // effect of the new tile on people already out there
  let sum = 0;
  const did = new Set();
  TILES[map.get(`${x},${y}`)[2]].segs.forEach((s, i) => {
    if (!worth[s.t] || did.has(i)) return;
    const f = trace(map, x, y, i), n = {};
    f.segs.forEach(([a, b, j]) => { if (a === x && b === y) did.add(j); });
    for (const m of v.men) if (f.seen.has(`${m[1]},${m[2]},${m[3]}`)) n[m[0]] = (n[m[0]] ?? 0) + 1;
    const top = Math.max(0, ...Object.values(n));
    if (!top) return;
    const val = f.open ? worth[s.t] * 0.8 : f.tiles * worth[s.t] * 0.6 + 1.5;
    if (n[u] === top) sum += val; else sum -= val * 0.7;
  });
  for (const m of v.men) if (Math.abs(m[1] - x) < 2 && Math.abs(m[2] - y) < 2 && TILES[map.get(`${m[1]},${m[2]}`)[2]].segs[m[3]].t === 'shrine') sum += m[0] === u ? 1 : -0.6;
  return sum;
}
export function landBot(v, u, level, rng = Math.random) {
  if (!v || v.done || v.turn !== u) return null;
  const map = mapOf(v.cells);
  if (v.phase === 'man') return { kind: 'man', s: level === 'easy' && rng() < 0.35 ? null : best(map, v, u, ...v.last)[1] };
  const all = [];
  for (const p of spots(map, v.tile)) for (const r of p.rs) {
    map.set(`${p.x},${p.y}`, [p.x, p.y, v.tile, r]);
    all.push([grown(map, v, u, p.x, p.y) + best(map, v, u, p.x, p.y)[0] + rng() * 0.2, { kind: 'tile', x: p.x, y: p.y, r }]);
    map.delete(`${p.x},${p.y}`);
  }
  all.sort((a, b) => b[0] - a[0]);
  const slip = level === 'easy' ? 0.7 : level === 'hard' ? 0 : 0.2;
  return (rng() < slip ? all[Math.floor(rng() * all.length)] : all[0])[1];
}
