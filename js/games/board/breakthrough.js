// Đột phá, rules DP1-DP4 in docs/board-rules.md. i = row * 8 + col, White (side 0) starts at the bottom and moves up.
import { cellName } from './coords.js';
export const id = 'breakthrough', name = 'Đột phá', SIDES = ['Trắng', 'Đen'];

export const create = () => ({ cells: Array.from({ length: 64 }, (_, i) => (i < 16 ? { s: 1 } : i >= 48 ? { s: 0 } : null)), turn: 0, last: null });

export function end(g) {
  if (g.cells.slice(0, 8).some((c) => c?.s === 0)) return { winner: 0, reason: 'goal' };
  if (g.cells.slice(56).some((c) => c?.s === 1)) return { winner: 1, reason: 'goal' };
  for (const s of [0, 1]) if (!g.cells.some((c) => c?.s === s)) return { winner: 1 - s, reason: 'allTaken' };
  return null;
}
export const toMove = (g) => (end(g) ? [] : [g.turn]);

export function moves(g, side) {
  if (side !== g.turn || end(g)) return [];
  const out = [], d = side === 0 ? -8 : 8;
  g.cells.forEach((c, i) => {
    if (c?.s !== side) return;
    for (const a of [-1, 0, 1]) {
      const x = (i % 8) + a, to = i + d + a;
      if (x < 0 || x > 7) continue;
      const t = g.cells[to];
      if (!t || (a && t.s !== side)) out.push({ key: `${i}-${to}`, from: i, to, cap: !!t });
    }
  });
  return out;
}

export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const cells = [...g.cells];
  cells[m.to] = cells[m.from]; cells[m.from] = null;
  return { g: { ...g, cells, turn: 1 - side, last: { from: m.from, to: m.to } }, cap: m.cap, check: false, text: `${SIDES[side]} ${cellName(m.from, 8, 8)}-${cellName(m.to, 8, 8)}${m.cap ? ' ăn quân' : ''}` };
}

// For the bot: pieces, and how far each has come.
export const material = (g, side) => g.cells.reduce((n, c, i) => { if (!c) return n; const far = c.s === 0 ? 7 - (i >> 3) : i >> 3; return n + (c.s === side ? 1 : -1) * (1 + far * far * 0.03); }, 0);
export const view = (g) => ({ w: 8, h: 8, grid: 'checker', cells: g.cells.map((c) => (c ? { t: '', s: c.s } : null)), last: g.last, note: 'Đi thẳng hoặc chéo lên một ô. Chỉ ăn chéo. Tới hàng cuối bên kia là thắng.' });
