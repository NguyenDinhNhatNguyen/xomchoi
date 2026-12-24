// Vụ án ở làng: what a player can work out from the open answers, and a bot that uses it.
import { CARDS, ofType, steps } from './case.js';
import { pick, shuffle } from './util.js';

// grid[card][player] = true (has it), false (cannot have it) or undefined. depth 0: only cards seen; 1: also who passed; 2: also "must hold one of three" and hand sizes.
export function deduce(v, me, depth = 2) {
  const grid = CARDS.map(() => ({}));
  const has = (c, u) => { let hit = false; for (const x of v.seats) { const val = x === u; if (grid[c][x] !== val) { grid[c][x] = val; hit = true; } } return hit; };
  const not = (c, u) => { if (grid[c][u] !== undefined) return false; grid[c][u] = false; return true; };
  for (const [c, u] of Object.entries(v.known)) has(Number(c), u);
  CARDS.forEach((_, c) => not(c, me));
  if (depth) for (const q of v.cases) for (const u of q.passed) for (const c of q.trio) not(c, u);
  let more = depth === 2;
  while (more) {
    more = false;
    for (const q of v.cases) if (q.shownBy) {
      const open = q.trio.filter((c) => grid[c][q.shownBy] !== false);
      if (open.length === 1 && grid[open[0]][q.shownBy] !== true) more = has(open[0], q.shownBy) || more;
    }
    for (const u of v.seats) {
      const yes = grid.filter((g) => g[u] === true).length, maybe = grid.map((g, c) => c).filter((c) => grid[c][u] === undefined);
      if (yes === v.sizes[u]) for (const c of maybe) more = not(c, u) || more;
      else if (yes + maybe.length === v.sizes[u]) for (const c of maybe) more = has(c, u) || more;
    }
    for (const t of [0, 1, 2]) { // the solution of this kind is found: every other card of the kind sits with someone
      const sol = answerOf(v, grid, t);
      if (sol != null) for (const c of ofType(t)) if (c !== sol) { const may = v.seats.filter((u) => grid[c][u] !== false); if (may.length === 1 && grid[c][may[0]] !== true) more = has(c, may[0]) || more; }
    }
  }
  return grid;
}
const located = (v, grid, c) => v.seats.some((u) => grid[c][u] === true);
export function answerOf(v, grid, t) {
  const cs = ofType(t), none = cs.find((c) => v.seats.every((u) => grid[c][u] === false));
  if (none != null) return none;
  const left = cs.filter((c) => !located(v, grid, c));
  return left.length === 1 ? left[0] : null;
}

export function caseBot(v, _p, me, level, rng) {
  if (v.phase === 'show') {
    const mine = v.ask.trio.filter((c) => v.hand.includes(c));
    const before = mine.find((c) => v.cases.some((q) => q.shownBy === me && q.asker === v.ask.asker && q.card === c)); // show the same card again
    return { kind: 'show', card: before ?? pick(mine, rng) };
  }
  const grid = deduce(v, me, { easy: 0, medium: 1, hard: 2 }[level] ?? 1);
  const sol = [0, 1, 2].map((t) => answerOf(v, grid, t));
  if (sol.every((c) => c != null)) return { kind: 'accuse', who: sol[0], how: sol[1], where: sol[2] };
  const open = [0, 1, 2].map((t) => ofType(t).filter((c) => !located(v, grid, c)));
  const last = v.lastCase;
  if (v.phase === 'after') {
    if (level === 'easy' && last?.asker === me && !last.shownBy && !last.trio.some((c) => v.hand.includes(c))) return { kind: 'accuse', who: last.trio[0], how: last.trio[1], where: last.trio[2] };
    return { kind: 'end' };
  }
  if (v.phase === 'move') {
    const here = v.pos[me], reach = [...Array(9).keys()].filter((p) => steps(here, p) <= v.roll && p !== v.noAsk);
    const goal = sol[2] == null ? open[2].map((c) => c - 12) : ofType(2).filter((c) => c === sol[2] || v.hand.includes(c)).map((c) => c - 12);
    const near = (p) => Math.min(...goal.filter((x) => x !== v.noAsk || goal.length === 1).map((x) => steps(p, x)));
    return { kind: 'move', to: shuffle(reach, rng).reduce((a, b) => (near(b) < near(a) ? b : a)) };
  }
  // ask about cards nobody is known to hold; once a kind is solved, use a card that nobody else can show
  const choose = (t) => (sol[t] == null ? pick(open[t], rng) : pick([sol[t], ...ofType(t).filter((c) => v.hand.includes(c))], rng));
  return { kind: 'ask', who: choose(0), how: choose(1), where: v.walk ? 12 + v.pos[me] : choose(2) };
}
