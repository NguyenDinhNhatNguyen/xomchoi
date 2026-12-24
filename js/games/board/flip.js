// Shared engine for flip games (cờ úp lật bài L1-L8, cờ thú úp JU1-JU3 in docs/board-rules.md).
// Every piece starts face down. cell = { s: colour 0|1, p, up }. Seats are 0 and 1; g.color[seat] is that seat's colour.
// cfg: { w, h, set: { p: count }, char: [{p: glyph}, {p: glyph}], name: {p: text}, colors: [name, name], canCap(a, b), cannon }
import { cellName } from './coords.js';
const ORTHO = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const QUIET = 50; // L8

export function makeFlip(cfg) {
  const { w, h } = cfg;
  const key = (i) => `${i % w},${Math.floor(i / w)}`;

  function create(opts, rng = Math.random) {
    const cells = [];
    for (const s of [0, 1]) for (const [p, n] of Object.entries(cfg.set)) for (let k = 0; k < n; k++) cells.push({ s, p, up: false });
    for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
    return { flip: true, cells, color: null, turn: 0, quiet: 0, last: null };
  }

  function moves(g, side) {
    if (side !== g.turn) return [];
    const out = [];
    g.cells.forEach((c, i) => { if (c && !c.up) out.push({ from: null, to: i, key: `f${key(i)}` }); });
    if (!g.color) return out; // L2: the first move is a flip
    const mine = g.color[side];
    const at = (x, y) => (x >= 0 && x < w && y >= 0 && y < h ? g.cells[y * w + x] : undefined);
    g.cells.forEach((c, i) => {
      if (!c || !c.up || c.s !== mine) return;
      const x = i % w, y = Math.floor(i / w);
      for (const [dx, dy] of ORTHO) {
        const t = at(x + dx, y + dy);
        if (t === undefined) continue;
        const to = (y + dy) * w + x + dx;
        if (!t) out.push({ from: i, to, key: `${key(i)}-${key(to)}` });
        else if (t.up && t.s !== mine && !(cfg.cannon && c.p === 'C') && cfg.canCap(c.p, t.p)) out.push({ from: i, to, cap: true, key: `${key(i)}-${key(to)}` });
        if (cfg.cannon && c.p === 'C') { // L5: jump exactly one piece to capture
          let nx = x + dx, ny = y + dy;
          while (at(nx, ny) === null) { nx += dx; ny += dy; }
          if (!at(nx, ny)) continue;
          for (nx += dx, ny += dy; at(nx, ny) !== undefined; nx += dx, ny += dy) {
            const v = at(nx, ny);
            if (!v) continue;
            if (v.up && v.s !== mine) out.push({ from: i, to: ny * w + nx, cap: true, key: `${key(i)}-${key(ny * w + nx)}` });
            break;
          }
        }
      }
    });
    return out;
  }

  function apply(g, side, k) {
    const m = moves(g, side).find((x) => x.key === k);
    if (!m) throw new Error('Nước đi không hợp lệ');
    const cells = [...g.cells];
    let text, color = g.color;
    if (m.from == null) {
      const c = { ...cells[m.to], up: true };
      cells[m.to] = c;
      if (!color) color = side === 0 ? [c.s, 1 - c.s] : [1 - c.s, c.s];
      text = `lật ra ${cfg.name[c.p]} ${cfg.colors[c.s]}`;
    } else {
      const c = cells[m.from], t = cells[m.to];
      cells[m.to] = c; cells[m.from] = null;
      text = `${cfg.name[c.p]} ${cellName(m.from, w, h)} → ${cellName(m.to, w, h)}${t ? `, ăn ${cfg.name[t.p]}` : ''}`;
    }
    const busy = m.from == null || m.cap;
    return { g: { ...g, cells, color, turn: 1 - side, quiet: busy ? 0 : g.quiet + 1, last: { from: m.from, to: m.to } }, cap: !!m.cap, check: false, text };
  }

  function end(g) {
    if (g.color) {
      for (const s of [0, 1]) if (!g.cells.some((c) => c && c.s === g.color[s])) return { winner: 1 - s, reason: 'wiped' }; // L7
    }
    if (!moves(g, g.turn).length) return { winner: 1 - g.turn, reason: 'mate' };
    if (g.quiet >= QUIET) return { winner: null, reason: 'flipquiet' };
    return null;
  }

  const view = (g) => ({
    w, h, grid: cfg.grid ?? 'squares',
    cells: g.cells.map((c) => (!c ? null : c.up ? { t: cfg.char[c.s][c.p], s: c.s } : { t: '?', s: 'h', hid: true })),
    last: g.last, check: null,
    sideNames: g.color ? g.color.map((c) => cfg.colors[c]) : null,
  });

  return { create, moves, apply, end, view, toMove: (g) => [g.turn] };
}
