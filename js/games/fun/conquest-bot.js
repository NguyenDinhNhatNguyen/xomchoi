// Bot for Chinh phạt bản đồ. Sees only its own view; one action per call.
import { ISLES, REGIONS } from './conquest-map.js';
import { held, targets, reach, bestSet } from './conquest.js';

const top = (list, f) => list.map((x) => [f(x), x]).reduce((a, b) => (!a || b[0] > a[0] ? b : a), null)?.[1];
const foes = (v, u, i) => REGIONS[i].near.filter((j) => v.own[j] !== u);
function worth(v, u, j) { // how much taking region j helps
  const isle = ISLES[REGIONS[j].isle], mine = isle.list.filter((r) => v.own[r] === u).length, them = v.own[j], goal = v.goal;
  let s = (mine / isle.list.length) * 3 + (mine === isle.list.length - 1 ? isle.bonus : 0);
  if (isle.list.every((r) => v.own[r] === them)) s += isle.bonus; // break a full island
  if (v.count[them] <= 2) s += 3;
  if (goal?.t === 'isles' && [goal.a, goal.b].includes(REGIONS[j].isle)) s += 4;
  if (goal?.t === 'kill' && goal.u === them) s += 4;
  return s;
}

export function conquestBot(v, u, level, rng = Math.random) {
  if (!v || v.done || v.cur !== u || !v.cards) return null;
  const noise = level === 'easy' ? 6 : level === 'hard' ? 0.3 : 2, j = () => rng() * noise, mine = held(v, u), edge = mine.filter((i) => foes(v, u, i).length);
  if (v.phase === 'deploy') {
    if (bestSet(v.cards) && (v.cards.length >= 5 || level !== 'easy')) return { kind: 'trade' };
    const at = top(edge.length ? edge : mine, (i) => Math.max(0, ...foes(v, u, i).map((k) => worth(v, u, k) - v.n[k] * 0.5)) + v.n[i] * 0.35 + j());
    return { kind: 'place', at, n: level === 'easy' ? Math.min(v.left, 2) : v.left };
  }
  if (v.phase === 'march') {
    const { from, to, min, max } = v.march, a = foes(v, u, from).length, b = foes(v, u, to).length;
    return { kind: 'march', n: !a ? max : !b ? min : Math.max(min, Math.ceil(max * 0.7)) };
  }
  const need = level === 'easy' ? 2 : 1, plans = mine.flatMap((i) => targets(v, i).map((k) => ({ from: i, to: k, plus: v.n[i] - 1 - v.n[k] }))).filter((p) => p.plus >= need);
  const best = top(plans, (p) => worth(v, u, p.to) + Math.min(p.plus, 6) * 0.6 + j());
  if (best && !(level === 'easy' && rng() < 0.35)) return { kind: 'attack', from: best.from, to: best.to, all: true };
  const idle = top(mine.filter((i) => v.n[i] > 1 && !foes(v, u, i).length), (i) => v.n[i]); // bring sleeping troops to the front
  if (idle != null) {
    const to = top(reach(v, idle).filter((i) => foes(v, u, i).length), (i) => foes(v, u, i).reduce((n, k) => n + v.n[k], 0) - v.n[i]);
    if (to != null) return { kind: 'move', from: idle, to, n: v.n[idle] - 1 };
  }
  return { kind: 'end' };
}
