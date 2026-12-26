// Nối đội hình, rules NH1-NH5 in docs/board-rules.md. i = row * 8 + col. Black (side 0) starts on the top and bottom edges.
import { cellName } from './coords.js';
export const id = 'lines', name = 'Nối đội hình', SIDES = ['Đen', 'Trắng'];
const AXES = [[0, 1], [1, 0], [1, 1], [1, -1]];
const on = (r, c) => r >= 0 && c >= 0 && r < 8 && c < 8;
const posKey = (g) => g.turn + g.cells.map((c) => c?.s ?? '.').join('');

export function create() {
  const g = { cells: Array.from({ length: 64 }, (_, i) => { const r = i >> 3, c = i % 8, a = r === 0 || r === 7, b = c === 0 || c === 7; return a === b ? null : { s: a ? 0 : 1 }; }), turn: 0, last: null, hist: [] };
  g.hist.push(posKey(g));
  return g;
}

export function joined(cells, s) {
  const mine = cells.flatMap((c, i) => (c?.s === s ? [i] : [])), seen = new Set(mine.slice(0, 1)), q = [...seen];
  while (q.length) {
    const i = q.pop();
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const r = (i >> 3) + a, c = (i % 8) + b, j = r * 8 + c;
      if (on(r, c) && cells[j]?.s === s && !seen.has(j)) { seen.add(j); q.push(j); }
    }
  }
  return seen.size === mine.length;
}

function raw(g, side) {
  const out = [];
  g.cells.forEach((p, i) => {
    if (p?.s !== side) return;
    const r = i >> 3, c = i % 8;
    for (const [a, b] of AXES) {
      let n = 1; // NH3: as many cells as there are pieces on the whole line
      for (const k of [1, -1]) for (let y = r + a * k, x = c + b * k; on(y, x); y += a * k, x += b * k) if (g.cells[y * 8 + x]) n++;
      for (const k of [1, -1]) {
        const y = r + a * k * n, x = c + b * k * n, to = y * 8 + x;
        if (!on(y, x) || g.cells[to]?.s === side) continue;
        let free = true;
        for (let t = 1; t < n; t++) if (g.cells[(r + a * k * t) * 8 + c + b * k * t]?.s === 1 - side) free = false;
        if (free) out.push({ key: `${i}-${to}`, from: i, to, cap: !!g.cells[to] });
      }
    }
  });
  return out;
}

export function end(g) {
  for (const s of [1 - g.turn, g.turn]) if (joined(g.cells, s)) return { winner: s, reason: 'cluster' }; // NH4: the side that just moved comes first
  if (!raw(g, g.turn).length) return { winner: 1 - g.turn, reason: 'nomoves' };
  if (g.hist.filter((k) => k === g.hist.at(-1)).length >= 3) return { winner: null, reason: 'repeat' }; // NH5
  return g.hist.length > 400 ? { winner: null, reason: 'long' } : null;
}
export const toMove = (g) => (end(g) ? [] : [g.turn]);
export const moves = (g, side) => (side !== g.turn || end(g) ? [] : raw(g, side));

export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const s = { ...g, cells: [...g.cells], turn: 1 - side, last: { from: m.from, to: m.to } };
  s.cells[m.to] = s.cells[m.from]; s.cells[m.from] = null;
  s.hist = [...g.hist, posKey(s)];
  return { g: s, cap: m.cap, check: false, text: `${SIDES[side]} ${cellName(m.from, 8, 8)}-${cellName(m.to, 8, 8)}${m.cap ? ' ăn quân' : ''}` };
}

// For the bot: how tightly each side stands around its own middle.
function spread(cells, s) {
  const at = cells.flatMap((c, i) => (c?.s === s ? [[i >> 3, i % 8]] : [])), n = at.length || 1;
  const r = at.reduce((t, p) => t + p[0], 0) / n, c = at.reduce((t, p) => t + p[1], 0) / n;
  return at.reduce((t, p) => t + Math.max(Math.abs(p[0] - r), Math.abs(p[1] - c)), 0) / n;
}
export const material = (g, side) => spread(g.cells, 1 - side) - spread(g.cells, side);
export const view = (g) => ({ w: 8, h: 8, grid: 'checker', cells: g.cells.map((c) => (c ? { t: '', s: c.s } : null)), last: g.last, note: 'Số ô phải đi bằng tổng số quân nằm trên đường đó. Nối hết quân của mình thành một cụm là thắng.' });
