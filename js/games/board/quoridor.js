// Chặn đường, rules CD1-CD5 in docs/board-rules.md. Pawns stand on a 9x9 grid, cell = r * 9 + c.
// A wall 'h:r,c' lies under row r across columns c and c+1; 'v:r,c' lies right of column c across rows r and r+1.
// The screen uses a 17x17 grid: even rows and columns are cells, odd ones the grooves between them.
export const id = 'quoridor';
export const name = 'Chặn đường';
export const SIDES = ['Trắng', 'Đen'];
const N = 9, W = 17, MAX_PLIES = 200; // CD5 (mình tự quyết)
const GOAL = [0, N - 1];
const rc = (i) => [Math.floor(i / N), i % N];
const g17 = (r, c) => 2 * r * W + 2 * c;

export function create() {
  return { pos: [(N - 1) * N + 4, 4], walls: [10, 10], h: [], v: [], turn: 0, plies: 0, last: null };
}

// is the step from (r, c) by (dr, dc) open: on the board and not through a wall?
function open(g, r, c, dr, dc) {
  const y = r + dr, x = c + dc;
  if (y < 0 || x < 0 || y >= N || x >= N) return false;
  const has = (list, a, b) => list.includes(`${a},${b}`);
  if (dr === 1) return !has(g.h, r, c) && !has(g.h, r, c - 1);
  if (dr === -1) return !has(g.h, y, c) && !has(g.h, y, c - 1);
  if (dc === 1) return !has(g.v, r, c) && !has(g.v, r - 1, c);
  return !has(g.v, r, x) && !has(g.v, r - 1, x);
}
const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

// CD5: fewest steps for side s to its goal row, ignoring pawns; -1 when walled off.
export function pathLen(g, s) {
  const start = g.pos[s], dist = new Map([[start, 0]]), queue = [start];
  while (queue.length) {
    const i = queue.shift(), [r, c] = rc(i);
    if (r === GOAL[s]) return dist.get(i);
    for (const [dr, dc] of DIRS) {
      const j = (r + dr) * N + c + dc;
      if (open(g, r, c, dr, dc) && !dist.has(j)) { dist.set(j, dist.get(i) + 1); queue.push(j); }
    }
  }
  return -1;
}

function pawnTargets(g, side) {
  const [r, c] = rc(g.pos[side]), foe = g.pos[1 - side], out = [];
  for (const [dr, dc] of DIRS) {
    if (!open(g, r, c, dr, dc)) continue;
    const y = r + dr, x = c + dc;
    if (y * N + x !== foe) { out.push([y, x]); continue; }
    if (open(g, y, x, dr, dc)) { out.push([y + dr, x + dc]); continue; } // CD4: jump straight
    for (const [sr, sc] of dr ? [[0, -1], [0, 1]] : [[-1, 0], [1, 0]]) if (open(g, y, x, sr, sc)) out.push([y + sr, x + sc]); // or sideways
  }
  return out;
}

function wallOk(g, type, r, c) {
  const k = `${r},${c}`;
  if (g.h.includes(k) || g.v.includes(k)) return false; // CD3: same spot, or crossing at the centre
  if (type === 'h' && (g.h.includes(`${r},${c - 1}`) || g.h.includes(`${r},${c + 1}`))) return false;
  if (type === 'v' && (g.v.includes(`${r - 1},${c}`) || g.v.includes(`${r + 1},${c}`))) return false;
  const t = { ...g, [type]: [...g[type], k] };
  return pathLen(t, 0) >= 0 && pathLen(t, 1) >= 0;
}

export const end = (g) => {
  for (const s of [0, 1]) if (Math.floor(g.pos[s] / N) === GOAL[s]) return { winner: s, reason: 'goal' };
  return g.plies >= MAX_PLIES ? { winner: null, reason: 'long' } : null;
};
export const toMove = (g) => (end(g) ? [] : [g.turn]);

export function moves(g, side) {
  if (g.turn !== side || end(g)) return [];
  const [pr, pc] = rc(g.pos[side]);
  const out = pawnTargets(g, side).map(([y, x]) => ({ key: `m:${y},${x}`, from: g17(pr, pc), to: g17(y, x) }));
  if (g.walls[side] > 0) {
    for (let r = 0; r < N - 1; r++) for (let c = 0; c < N - 1; c++) {
      if (wallOk(g, 'h', r, c)) out.push({ key: `h:${r},${c}`, from: null, to: (2 * r + 1) * W + 2 * c });
      if (wallOk(g, 'v', r, c)) out.push({ key: `v:${r},${c}`, from: null, to: 2 * r * W + 2 * c + 1 });
    }
  }
  return out;
}

const label = (r, c) => `${String.fromCharCode(97 + c)}${N - r}`;
export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const [type, rest] = key.split(':'), [r, c] = rest.split(',').map(Number);
  const s = { ...g, pos: [...g.pos], walls: [...g.walls], h: [...g.h], v: [...g.v], turn: 1 - side, plies: g.plies + 1, last: { from: m.from, to: m.to } };
  if (type === 'm') { s.pos[side] = r * N + c; return { g: s, cap: false, check: false, text: `${SIDES[side]} đi tới ${label(r, c)}` }; }
  s[type].push(rest);
  s.walls[side]--;
  return { g: s, cap: false, check: false, text: `${SIDES[side]} đặt tường ${type === 'h' ? 'ngang' : 'dọc'} ở ${label(r, c)}` };
}

export function view(g) {
  const terrain = Array(W * W).fill(null), cells = Array(W * W).fill(null);
  for (let r = 0; r < W; r++) for (let c = 0; c < W; c++) if (r % 2 || c % 2) terrain[r * W + c] = r % 2 && c % 2 ? 'knot' : 'groove';
  for (const k of g.h) { const [r, c] = k.split(',').map(Number); for (let d = 0; d < 3; d++) terrain[(2 * r + 1) * W + 2 * c + d] = 'wallon'; }
  for (const k of g.v) { const [r, c] = k.split(',').map(Number); for (let d = 0; d < 3; d++) terrain[(2 * r + d) * W + 2 * c + 1] = 'wallon'; }
  g.pos.forEach((p, s) => { const [r, c] = rc(p); cells[g17(r, c)] = { t: '', s }; });
  return {
    w: W, h: W, grid: 'wall', terrain, cells, last: g.last,
    note: `Tường còn lại: Trắng ${g.walls[0]}, Đen ${g.walls[1]}. Chạm vào rãnh giữa hai ô để đặt tường dài 2 ô. Trắng lên hàng trên cùng, Đen xuống hàng dưới cùng.`,
  };
}
