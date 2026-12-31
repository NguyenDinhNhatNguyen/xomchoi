// Board bot. think(state, side, level, rng) returns an action for engine.submit, or null when the bot has nothing to do.
// Open-board games search the real position (nothing is hidden there). Hidden-piece games use only the bot's own move list.
import { VARIANTS } from './engine.js';
import { distance as hexDistance } from './hex.js';
import { pathLen } from './walls.js';
import { aim } from './chess.js';

const VALUE = {
  chess: { P: 1, N: 3, B: 3.2, R: 5, Q: 9, K: 0 },
  xiangqi: { P: 1, A: 2, E: 2, H: 4, C: 4.5, R: 9, K: 0, B: 14 },
  shogi: { P: 1, L: 3, N: 3, S: 5, G: 6, B: 8, R: 10, K: 0 },
  jungle: { R: 4, C: 2, D: 3, W: 4, P: 5, T: 7, L: 8, E: 9 },
  draughts: { M: 1, K: 3 },
};
const DEPTH = { easy: 1, medium: 2, hard: 3 };
const WIN = 1e6;
// Checking for mate means generating every reply: in these games only do it after a checking move.
const MATE_BY_CHECK = ['chess', 'xiangqi', 'shogi', 'janggi', 'dongson'];
const hidden = (s) => s.kind === 'banqi' || s.kind === 'army' || ['dark', 'fog'].includes(s.opts?.mode);
const pickRandom = (list, rng) => list[Math.floor(rng() * list.length)];

export function think(s, side, level = 'medium', rng = Math.random, budgetMs = 1500) {
  if (s.phase !== 'play') return null;
  const v = VARIANTS[s.kind];
  if (s.offer === 1 - side) return { kind: 'decline' }; // bots never take a draw
  if (!v.toMove(s.g).includes(side)) return null;
  const list = (v.quick ?? v.moves)(s.g, side);
  if (!list.length) return null;
  const key = s.kind === 'go' ? goMove(s.g, side, list, rng)
    : s.kind === 'army' && s.g.phase === 'setup' ? 'ready'
    : s.kind === 'caro' && !s.g.hist ? caroMove(s.g, side, list, level, rng)
    : v.pick ? v.pick(s.g, side, level, rng)
    : hidden(s) ? blindMove(list, level, rng)
    : searchMove(v, s, side, list, level, rng, budgetMs);
  return key == null ? null : { kind: 'move', key }; // go scoring: already agreed
}

// ---------- open-board games: alpha-beta search on material ----------
function material(kind, g, side) {
  if (kind === 'ganh') return g.cells.reduce((n, x) => n + (x == null ? 0 : x === side ? 1 : -1), 0);
  if (kind === 'morris') return g.hand[side] - g.hand[1 - side] + g.cells.reduce((n, x) => n + (x == null ? 0 : x === side ? 1 : -1), 0);
  if (kind === 'hex') return hexDistance(g, 1 - side) - hexDistance(g, side);
  if (kind === 'walls') return pathLen(g, 1 - side) - pathLen(g, side) + 0.3 * (g.walls[side] - g.walls[1 - side]);
  if (VARIANTS[kind].material) return VARIANTS[kind].material(g, side);
  const val = VALUE[kind];
  let sum = 0;
  for (const c of g.cells) if (c?.p) sum += (val[c.p] ?? 0) * (c.s === side ? 1 : -1) + (c.pro ? (c.s === side ? 2 : -2) : 0);
  if (g.hands) for (const s of [0, 1]) for (const [p, n] of Object.entries(g.hands[s])) sum += (val[p] ?? 0) * n * 0.9 * (s === side ? 1 : -1);
  return kind === 'chess' ? aim(g, side, sum) : sum;
}

function searchMove(v, s, side, list, level, rng, budgetMs) {
  if (level === 'easy' && rng() < 0.35) return pickRandom(list, rng).key;
  const deadline = Date.now() + budgetMs, root = v.known?.(s.g, side) ?? s.g;
  const order = (ms) => [...ms].sort((a, b) => (b.cap ? 1 : 0) - (a.cap ? 1 : 0));
  let timeUp = false;
  const lazy = MATE_BY_CHECK.includes(s.kind) && !['anti', 'atomic', 'hill', 'keep', 'three', 'race'].includes(s.g.mode); // those can be won without a check
  const score = (g, me, depth, alpha, beta, chk = true) => {
    const e = !lazy || chk ? v.end(g) : null; // shortcut: misses draws by repetition or stalemate after a quiet move, fine for a casual bot
    if (e) return e.winner == null ? 0 : (e.winner === me ? WIN + depth : -WIN - depth);
    if (depth === 0) return material(s.kind, g, me);
    if (Date.now() > deadline) { timeUp = true; return material(s.kind, g, me); }
    const t = v.toMove(g)[0];
    if (t !== me) return -score(g, 1 - me, depth, -beta, -alpha); // the side to move did not change hands as expected
    let best = -Infinity;
    for (const m of order((v.quick ?? v.moves)(g, me))) {
      if (Date.now() > deadline) { timeUp = true; break; }
      const r = v.apply(g, me, m.key);
      const val = -score(r.g, 1 - me, depth - 1, -beta, -alpha, r.check || r.done);
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best === -Infinity ? 0 : best;
  };
  let best = list[0].key;
  for (let d = 1; d <= DEPTH[level]; d++) { // deepen until the level's depth or the time budget
    let top = -Infinity, pick = [];
    for (const m of order(list)) {
      if (pick.length && Date.now() > deadline) { timeUp = true; break; }
      const r = v.apply(root, side, m.key);
      const val = -score(r.g, 1 - side, d - 1, -Infinity, Infinity, r.check || r.done);
      if (timeUp && d > 1) break;
      if (val > top + 1e-9) { top = val; pick = [m.key]; } else if (Math.abs(val - top) < 1e-9) pick.push(m.key);
    }
    if (timeUp && d > 1) break; // a cut-short deeper pass is not trusted; a cut-short first pass is still better than random
    best = pickRandom(pick, rng); // equal moves: vary the game
    if (timeUp) break;
  }
  return best;
}

// ---------- caro: score each empty cell by the runs it makes for us and blocks for them ----------
const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];
const RUN = [0, 1, 10, 100, 1000, 100000];
function caroMove(g, side, list, level, rng) {
  const n = g.n;
  if (!Object.values(g.cells).some((c) => c != null)) return list.find((m) => m.to === Math.floor(n * n / 2))?.key ?? list[0].key;
  const runAt = (i, who) => {
    let total = 0;
    const r0 = Math.floor(i / n), c0 = i % n;
    for (const [dr, dc] of DIRS) {
      let len = 1, open = 0;
      for (const sg of [1, -1]) {
        let r = r0 + dr * sg, c = c0 + dc * sg;
        while (r >= 0 && c >= 0 && r < n && c < n && g.cells[r * n + c] === who) { len++; r += dr * sg; c += dc * sg; }
        if (r >= 0 && c >= 0 && r < n && c < n && g.cells[r * n + c] == null) open++;
      }
      total += len >= 5 ? RUN[5] : RUN[len] * (open === 2 ? 2 : open === 1 ? 1 : 0.1);
    }
    return total;
  };
  const near = (i) => { const r = Math.floor(i / n), c = i % n; for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) { const rr = r + dr, cc = c + dc; if (rr >= 0 && cc >= 0 && rr < n && cc < n && g.cells[rr * n + cc] != null) return true; } return false; };
  const cand = list.filter((m) => near(m.to));
  const defend = level === 'easy' ? 0.5 : 0.9;
  let best = -1, pick = [];
  for (const m of cand) {
    const val = runAt(m.to, side) + defend * runAt(m.to, 1 - side) + rng() * (level === 'easy' ? 30 : 1);
    if (val > best) { best = val; pick = [m.key]; } else if (val === best) pick.push(m.key);
  }
  return pickRandom(pick.length ? pick : list.map((m) => m.key), rng);
}

// ---------- hidden pieces: only the bot's own moves, captures first ----------
function blindMove(list, level, rng) {
  const caps = list.filter((m) => m.cap && m.from != null);
  if (caps.length && rng() < (level === 'easy' ? 0.4 : 0.85)) return pickRandom(caps, rng).key;
  const plain = list.filter((m) => !m.label);
  return pickRandom(plain.length ? plain : list, rng).key;
}

// ---------- go: capture, save groups in atari, never fill own eyes ----------
function goMove(g, side, list, rng) {
  if (g.phase === 'score') return list.some((m) => m.key === 'agree') ? 'agree' : null;
  const n = g.n, cells = g.cells;
  const near = (i) => [i % n > 0 && i - 1, i % n < n - 1 && i + 1, i >= n && i - n, i < n * n - n && i + n].filter((x) => x !== false);
  const libs = (i) => {
    const s = cells[i].s, seen = new Set([i]), stack = [i], free = new Set();
    while (stack.length) for (const j of near(stack.pop())) {
      if (!cells[j]) free.add(j); else if (cells[j].s === s && !seen.has(j)) { seen.add(j); stack.push(j); }
    }
    return free;
  };
  const scored = [];
  for (const m of list) {
    if (m.to == null) continue;
    const around = near(m.to);
    if (around.every((j) => cells[j]?.s === side)) continue; // own eye
    let val = rng();
    for (const j of around) {
      if (!cells[j]) continue;
      const l = libs(j).size;
      if (cells[j].s !== side && l === 1) val += 10; // capture
      if (cells[j].s === side && l === 1) val += 6; // save
      if (cells[j].s !== side && l === 2) val += 2;
    }
    scored.push([val, m.key]);
  }
  if (!scored.length || (g.passes && rng() < 0.5)) return 'pass';
  scored.sort((a, b) => b[0] - a[0]);
  return scored[0][1];
}
