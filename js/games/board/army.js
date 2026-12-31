// Lục quân kỳ, rules Q1-Q12 in docs/board-rules.md. Pure functions.
// Cell index = y * 5 + x. y = 0 is Xanh's (side 1) back row; Đỏ (side 0) sits at the bottom and moves first.
// Pieces: '9'..'1' ranks (1 = Công binh), 'B' bom, 'M' mìn, 'F' cờ hiệu. Move key "x,y-x,y"; setup keys "sI-J", "random", "ready".
import { cellName } from './coords.js';
export const id = 'army';
export const name = 'Lục quân kỳ';
export const SIDES = ['Đỏ', 'Xanh'];
export const MODES = [['full', 'Lục quân đầy đủ'], ['small', 'Bàn nhỏ dễ chơi']];
export const NAME = { 9: 'Tư lệnh', 8: 'Quân trưởng', 7: 'Sư trưởng', 6: 'Lữ trưởng', 5: 'Trung đoàn trưởng', 4: 'Tiểu đoàn trưởng', 3: 'Đại đội trưởng', 2: 'Trung đội trưởng', 1: 'Công binh', B: 'Bom', M: 'Mìn', F: 'Cờ hiệu' };
export const GLYPH = { 1: '⛏', B: '💣', M: '💥', F: '🚩' };
const LEGEND = 'Số to ăn số nhỏ, cùng số thì cả hai cùng mất. ⛏ Công binh gỡ được Mìn 💥. 💣 Bom đụng quân nào thì cả hai cùng mất. Ăn được 🚩 Cờ hiệu là thắng.';
const W = 5;

const CONFIG = {
  full: { rows: 6, set: { 9: 1, 8: 1, 7: 2, 6: 2, 5: 2, 4: 2, 3: 3, 2: 3, 1: 3, B: 2, M: 3, F: 1 }, camps: [[1, 2], [3, 2], [2, 3], [1, 4], [3, 4]], hq: [[1, 0], [3, 0]], cross: [0, 2, 4], rails: true },
  small: { rows: 4, set: { 9: 1, 7: 1, 5: 2, 3: 2, 1: 1, B: 1, M: 1, F: 1 }, camps: [], hq: [], cross: [0, 1, 2, 3, 4], rails: false },
};

// Board geometry per mode, built once.
const GEO = {};
function geo(mode) {
  if (GEO[mode]) return GEO[mode];
  const c = CONFIG[mode], H = c.rows * 2, N = W * H;
  const idx = (x, y) => y * W + x;
  const glob = (s, x, r) => idx(x, s === 0 ? H - 1 - r : r); // r counts from side s's back row
  const camps = new Set(), hq = new Set();
  for (const s of [0, 1]) { for (const [x, r] of c.camps) camps.add(glob(s, x, r)); for (const [x, r] of c.hq) hq.add(glob(s, x, r)); }
  const adj = Array.from({ length: N }, () => new Map()); // neighbour -> is it a rail link
  const link = (a, b, rail) => { adj[a].set(b, rail || adj[a].get(b) || false); adj[b].set(a, rail || adj[b].get(a) || false); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (x + 1 < W) link(idx(x, y), idx(x + 1, y), false);
    if (y + 1 < H && (y + 1 !== c.rows || c.cross.includes(x))) link(idx(x, y), idx(x, y + 1), false); // Q1: mountains
  }
  for (const i of camps) {
    const x = i % W, y = Math.floor(i / W);
    for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < W && ny >= 0 && ny < H && (ny < c.rows) === (y < c.rows)) link(i, idx(nx, ny), false);
    }
  }
  if (c.rails) { // Q2
    for (const y of [1, 5, 6, 10]) for (let x = 0; x + 1 < W; x++) link(idx(x, y), idx(x + 1, y), true);
    for (const x of [0, 4]) for (let y = 1; y < 10; y++) link(idx(x, y), idx(x, y + 1), true);
    link(idx(2, 5), idx(2, 6), true);
  }
  const edges = [];
  adj.forEach((m, a) => m.forEach((rail, b) => { if (a < b) edges.push([a, b, rail ? 'rail' : 'road']); }));
  return (GEO[mode] = { ...c, H, N, idx, glob, camps, hq, adj, edges });
}

const localRow = (G, s, i) => (s === 0 ? G.H - 1 - Math.floor(i / W) : Math.floor(i / W));
const half = (G, s) => [...Array(G.N).keys()].filter((i) => localRow(G, s, i) >= 0 && localRow(G, s, i) < G.rows && !G.camps.has(i));

// Q4 / Q11: where a piece may stand at the start.
function allowed(G, mode, s, p, i) {
  const r = localRow(G, s, i);
  if (p === 'F') return mode === 'full' ? G.hq.has(i) : r === 0;
  if (p === 'M') return r <= 1;
  if (p === 'B') return r !== G.rows - 1;
  return true;
}
const validSide = (G, mode, cells, s) => half(G, s).every((i) => !cells[i] || cells[i].s !== s || allowed(G, mode, s, cells[i].p, i));

function layout(G, mode, cells, s, rng) {
  for (const i of half(G, s)) if (cells[i]?.s === s) cells[i] = null;
  const pieces = Object.entries(G.set).flatMap(([p, n]) => Array(n).fill(p));
  const order = ['F', 'M', 'B'];
  pieces.sort((a, b) => (order.includes(b) ? 3 - order.indexOf(b) : 0) - (order.includes(a) ? 3 - order.indexOf(a) : 0));
  for (const p of pieces) {
    const free = half(G, s).filter((i) => !cells[i] && allowed(G, mode, s, p, i));
    cells[free[Math.floor(rng() * free.length)]] = { s, p };
  }
}

export function empty(mode = 'full') {
  const G = geo(mode);
  return { mode, cells: Array(G.N).fill(null), phase: 'play', ready: [true, true], turn: 0, quiet: 0, last: null, flagShown: [false, false], over: null };
}

export function create(opts = {}, rng = Math.random) {
  const mode = opts.mode === 'small' ? 'small' : 'full';
  const g = { ...empty(mode), phase: 'setup', ready: [false, false] };
  const G = geo(mode);
  for (const s of [0, 1]) layout(G, mode, g.cells, s, rng);
  return g;
}

export const toMove = (g) => (g.over ? [] : g.phase === 'setup' ? [0, 1] : [g.turn]);
const keyOf = (i) => `${i % W},${Math.floor(i / W)}`;

function playMoves(g, side) {
  const G = geo(g.mode), cells = g.cells, out = [];
  const add = (from, to) => {
    const t = cells[to];
    if (t?.s === side) return false;
    if (t && G.camps.has(to)) return false; // Q6: no attacks into a camp
    out.push({ from, to, cap: !!t });
    return true;
  };
  cells.forEach((c, i) => {
    if (!c || c.s !== side || c.p === 'M' || c.p === 'F' || G.hq.has(i)) return; // Q5
    const seen = new Set([i]);
    const push = (to) => { if (!seen.has(to)) { seen.add(to); add(i, to); } };
    for (const j of G.adj[i].keys()) push(j);
    if (c.p === '1') { // engineer: any path along empty rails
      const queue = [i], visited = new Set([i]);
      while (queue.length) {
        const a = queue.shift();
        for (const [b, rail] of G.adj[a]) {
          if (!rail || visited.has(b)) continue;
          visited.add(b);
          if (cells[b]) push(b); else { push(b); queue.push(b); }
        }
      }
    } else {
      for (const [b, rail] of G.adj[i]) {
        if (!rail) continue;
        const step = b - i;
        let a = i, nb = b;
        while (G.adj[a].get(nb) === true) { // straight along the rail
          push(nb);
          if (cells[nb]) break;
          a = nb; nb = nb + step;
          if (Math.abs(step) === 1 && Math.floor(nb / W) !== Math.floor(a / W)) break;
          if (nb < 0 || nb >= G.N) break;
        }
      }
    }
  });
  return out.map((m) => ({ ...m, key: `${keyOf(m.from)}-${keyOf(m.to)}` }));
}

export function moves(g, side) {
  if (!toMove(g).includes(side)) return [];
  if (g.phase !== 'setup') return playMoves(g, side);
  if (g.ready[side]) return [];
  const G = geo(g.mode), spots = half(G, side), out = [];
  for (const i of spots) {
    if (g.cells[i]?.s !== side) continue;
    for (const j of spots) {
      if (j === i) continue;
      const c = [...g.cells]; [c[i], c[j]] = [c[j], c[i]];
      if (validSide(G, g.mode, c, side)) out.push({ from: i, to: j, key: `s${i}-${j}` });
    }
  }
  out.push({ key: 'random', label: 'Xếp ngẫu nhiên' }, { key: 'ready', label: 'Xếp xong' });
  return out;
}

// Q6: 'a' attacker wins, 'd' defender stays, 'both' both go.
export const piecesOf = (rows) => Object.keys(Object.values(CONFIG).find((c) => c.rows === rows).set);
export function fight(a, d) {
  if (a === 'B' || d === 'B') return 'both';
  if (d === 'M') return a === '1' ? 'a' : 'd';
  if (d === 'F') return 'a';
  return +a > +d ? 'a' : +a < +d ? 'd' : 'both';
}

export function apply(g, side, key, rng = Math.random) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const G = geo(g.mode);
  if (g.phase === 'setup') {
    const cells = [...g.cells], ready = [...g.ready];
    let text = 'đổi chỗ quân';
    if (key === 'random') { layout(G, g.mode, cells, side, rng); text = 'xếp quân ngẫu nhiên'; }
    else if (key === 'ready') { ready[side] = true; text = 'xếp quân xong'; }
    else { [cells[m.from], cells[m.to]] = [cells[m.to], cells[m.from]]; }
    const go = ready[0] && ready[1];
    return { g: { ...g, cells, ready, phase: go ? 'play' : 'setup', turn: 0 }, cap: false, check: false, text: go ? `${text}, bắt đầu đánh` : text };
  }
  const cells = [...g.cells], c = cells[m.from], t = cells[m.to];
  const flagShown = [...g.flagShown];
  cells[m.from] = null;
  const at = (i) => cellName(i, W, cells.length / W);
  let text = `đi ${at(m.from)} → ${at(m.to)}`, over = null;
  if (t) {
    const r = fight(c.p, t.p);
    if (r === 'a') cells[m.to] = c;
    if (r === 'both') cells[m.to] = null;
    text = `đánh ở ${at(m.to)}: ${t.p === 'F' ? 'ăn được Cờ hiệu' : r === 'a' ? 'bên tấn công thắng' : r === 'd' ? 'bên bị đánh thắng' : 'cả hai cùng mất'}`; // Q8: no ranks
    if (t.p === 'F') over = { winner: side, reason: 'flag' };
    for (const [piece, gone] of [[c, r !== 'a'], [t, r !== 'd']]) {
      if (piece.p === '9' && gone) { flagShown[piece.s] = true; text += `. Tư lệnh ${SIDES[piece.s]} đã mất, lộ chỗ Cờ hiệu`; } // Q7
    }
  } else cells[m.to] = c;
  const s = { ...g, cells, flagShown, over, turn: 1 - side, quiet: t ? 0 : g.quiet + 1, last: { from: m.from, to: m.to } };
  return { g: s, cap: !!t, check: false, text };
}

export function end(g) {
  if (g.over) return g.over;
  if (g.phase === 'setup') return null;
  if (!moves(g, g.turn).length) return { winner: 1 - g.turn, reason: 'mate' };
  if (g.quiet >= 100) return { winner: null, reason: 'quiet' }; // Q9
  return null;
}

export function view(g, side) {
  const G = geo(g.mode);
  const cell = (c) => {
    if (!c) return null;
    if (c.s === side || (c.p === 'F' && g.flagShown[c.s])) return { t: GLYPH[c.p] ?? c.p, s: c.s };
    return { t: '?', s: c.s, hid: true };
  };
  let note = LEGEND;
  if (g.phase === 'setup') {
    const wait = g.ready.map((r, s) => (r ? '' : SIDES[s])).filter(Boolean).join(' và ');
    note = `Xếp quân: chạm hai quân của bạn để đổi chỗ, xong thì bấm "Xếp xong". Đang chờ: ${wait}. ${LEGEND}`;
  }
  return {
    w: W, h: G.H, grid: 'army', gap: G.rows,
    cells: g.cells.map(cell), last: g.last, check: null,
    edges: G.edges, camps: [...G.camps], hq: [...G.hq], note,
  };
}
