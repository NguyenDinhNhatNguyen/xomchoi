// Cờ thú J1-J9 and cờ thú úp JU1-JU3 in docs/board-rules.md. Pure functions.
// Cell index = y * 7 + x, y = 0 is side 1's back row. Side 0 (bottom) moves first. Move key is "x,y-x,y".
import { makeFlip } from './flip.js';
import { cellName } from './coords.js';

export const id = 'jungle';
export const name = 'Cờ thú';
export const SIDES = ['Đỏ', 'Xanh'];
export const MODES = [['standard', 'Cổ điển'], ['dark', 'Cờ thú úp']];
export const RULES = [['tie', 'Cùng cấp ăn được nhau, cả hai cùng mất', false], ['trapDie', 'Phá bẫy: con lớn hơn ăn được con đang trú trong bẫy, cả hai cùng mất', false], ['weak', 'Bẫy làm yếu: con địch đứng trong bẫy của bạn thì con nào của bạn cũng ăn được', false], ['dogSwim', 'Chó cũng bơi được', true]]; // J10-J13, classic board only
const W = 7, H = 9;
const RANK = { E: 8, L: 7, T: 6, P: 5, W: 4, D: 3, C: 2, R: 1 };
export const GLYPH = { E: '🐘', L: '🦁', T: '🐯', P: '🐆', W: '🐺', D: '🐶', C: '🐱', R: '🐭' };
export const NAME = { E: 'Voi', L: 'Sư tử', T: 'Hổ', P: 'Báo', W: 'Sói', D: 'Chó', C: 'Mèo', R: 'Chuột' };
const START = ['L5T', '1D3C1', 'R1P1W1E', '7', '7', '7', 'e1w1p1r', '1c3d1', 't5l'].map((r) => r.replace(/[A-Za-z]/g, (c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())));

// JU3: equal or lower rank, the rat beats the elephant, the elephant never takes the rat.
const beats = (a, b) => (a === 'E' && b === 'R' ? false : a === 'R' && b === 'E' ? true : RANK[a] >= RANK[b]);

// One piece attacking another on open ground: 'a' it takes, 'both' both are lost, null it may not.
export const clash = (a, b, { dark: flip, tie } = {}) => (a === b && !flip ? (tie ? 'both' : null) : beats(a, b) ? 'a' : null);

const dark = makeFlip({
  w: 4, h: 4, grid: 'jungle',
  set: { E: 1, L: 1, T: 1, P: 1, W: 1, D: 1, C: 1, R: 1 },
  char: [GLYPH, GLYPH], name: NAME, colors: SIDES, canCap: beats,
});

const water = (x, y) => y >= 3 && y <= 5 && (x === 1 || x === 2 || x === 4 || x === 5);
const DEN = [3 + 8 * W, 3]; // DEN[s] is side s's own den
const TRAP = [[2 + 8 * W, 4 + 8 * W, 3 + 7 * W], [2, 4, 3 + W]]; // TRAP[s] are the traps round side s's den
const inBoard = (x, y) => x >= 0 && x < W && y >= 0 && y < H;
const keyOf = (i) => `${i % W},${Math.floor(i / W)}`;

// Rows from the top, digits are empty cells, upper case is side 0.
export function parse(rows, turn = 0) {
  const cells = [];
  for (const row of rows) for (const ch of row) {
    if (/\d/.test(ch)) cells.push(...Array(+ch).fill(null));
    else cells.push({ s: ch === ch.toUpperCase() ? 0 : 1, p: ch.toUpperCase() });
  }
  if (cells.length !== W * H) throw new Error('bad position');
  return { cells, turn, quiet: 0, last: null };
}

export function create(opts = {}, rng = Math.random) {
  return opts.mode === 'dark' ? dark.create(opts, rng) : { ...parse(START, 0), ...Object.fromEntries(RULES.map(([k, , on]) => [k, !!(opts.rules?.[k] ?? on)])) };
}

function boardMoves(g, side) {
  const out = [], cells = g.cells;
  cells.forEach((c, i) => {
    if (!c || c.s !== side) return;
    const x = i % W, y = Math.floor(i / W);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let nx = x + dx, ny = y + dy;
      if (!inBoard(nx, ny)) continue;
      if (water(nx, ny) && c.p !== 'R' && !(g.dogSwim && c.p === 'D')) {
        if (c.p !== 'L' && c.p !== 'T') continue; // J3
        let blocked = false;
        while (inBoard(nx, ny) && water(nx, ny)) { if (cells[ny * W + nx]) blocked = true; nx += dx; ny += dy; }
        if (blocked || !inBoard(nx, ny)) continue;
      }
      const to = ny * W + nx;
      if (to === DEN[side]) continue; // J7
      const t = cells[to];
      if (!t) { out.push({ from: i, to }); continue; }
      if (t.s === side) continue;
      if (water(x, y) !== water(nx, ny)) continue; // J5: no taking between water and land
      const bigger = c.p !== t.p && beats(c.p, t.p); // J4
      if (TRAP[1 - side].includes(to) ? bigger && g.trapDie : bigger || (g.weak && TRAP[side].includes(to)) || (c.p === t.p && g.tie)) out.push({ from: i, to, cap: true }); // J6, J10, J11, J13
    }
  });
  return out;
}

export const toMove = (g) => [g.turn];

export function moves(g, side) {
  if (g.flip) return dark.moves(g, side);
  if (side !== g.turn) return [];
  return boardMoves(g, side).map((m) => ({ ...m, key: `${keyOf(m.from)}-${keyOf(m.to)}` }));
}

export function apply(g, side, key, rng) {
  if (g.flip) return dark.apply(g, side, key, rng);
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const cells = [...g.cells], c = cells[m.from], t = cells[m.to];
  const both = !!t && (TRAP[1 - side].includes(m.to) || (c.p === t.p && !(g.weak && TRAP[side].includes(m.to)))); // J10, J11
  cells[m.to] = both ? null : c; cells[m.from] = null;
  const s = { ...g, cells, turn: 1 - side, quiet: m.cap ? 0 : g.quiet + 1, last: { from: m.from, to: m.to } };
  return { g: s, cap: !!m.cap, check: false, text: `${NAME[c.p]} ${cellName(m.from, W, H)} → ${cellName(m.to, W, H)}${t ? `, ăn ${NAME[t.p]}${both ? ', cả hai cùng mất' : ''}` : ''}` };
}

export function end(g) {
  if (g.flip) return dark.end(g);
  for (const s of [0, 1]) if (g.cells[DEN[1 - s]]?.s === s) return { winner: s, reason: 'den' }; // J7
  if (!g.cells.some(Boolean)) return { winner: null, reason: 'bothGone' };
  if (!moves(g, g.turn).length) return { winner: 1 - g.turn, reason: 'mate' }; // J8
  if (g.quiet >= 100) return { winner: null, reason: 'quiet' }; // J9
  return null;
}

export function view(g, side) {
  if (g.flip) return { ...dark.view(g, side), dark: true };
  return {
    tie: !!g.tie, trapDie: !!g.trapDie, weak: !!g.weak,
    w: W, h: H, grid: 'jungle',
    cells: g.cells.map((c) => (c ? { t: GLYPH[c.p], s: c.s } : null)),
    terrain: g.cells.map((_, i) => (water(i % W, Math.floor(i / W)) ? 'water' : DEN.includes(i) ? 'den' : TRAP[0].includes(i) || TRAP[1].includes(i) ? 'trap' : null)),
    last: g.last, check: null,
  };
}
