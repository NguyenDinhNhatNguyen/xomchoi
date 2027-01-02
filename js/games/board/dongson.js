// Cờ Đông Sơn (codongson.vn), rules DS1-DS14 in docs/board-rules.md. i = y * 9 + x, y = 0 is row 9. Side 0 is Thủy at the bottom and moves first.
export const id = 'dongson', name = 'Cờ Đông Sơn', SIDES = ['Thủy', 'Sơn'];
export const RULES = [['bare', 'Một bên chỉ còn Thần thì hòa', true]];
export const NAME = { T: 'Thần', L: 'Lạc', B: 'Bộ', D: 'Đinh', V: 'Voi chín ngà', N: 'Ngựa chín hồng mao', G: 'Gà chín cựa' };
const FISH = { V: 'Cá Voi', N: 'Cá Ngựa', G: 'Cá Gà' }, nameOf = (p, s) => (s === 0 && FISH[p]) || NAME[p]; // DS15: gifts of the water side
const W = 9, FILES = 'abcdefghk', CENTRE = 40, HOME = [76, 4];
const X = (i) => i % W, Y = (i) => Math.floor(i / W), on = (x, y) => x >= 0 && y >= 0 && x < W && y < W;
export const at = (i) => FILES[X(i)] + (W - Y(i));
export const palace = (i) => X(i) > 2 && X(i) < 6 && Y(i) > 2 && Y(i) < 6;
const ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]], DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], ALL = [...ORTH, ...DIAG];
const JUMP = { V: DIAG.flatMap(([a, b]) => [[a, b], [2 * a, 2 * b]]), G: ORTH.map(([a, b]) => [2 * a, 2 * b]), N: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]] };
const posKey = (g) => g.turn + g.cells.map((c) => (c ? (c.s ? c.p.toLowerCase() : c.p) : '.')).join('') + g.fresh.map((f) => f.join('')).join('/');

export function parse(rows, turn = 0, opts = {}) {
  const cells = rows.flatMap((row) => [...row].flatMap((ch) => (/\d/.test(ch) ? Array(+ch).fill(null) : [{ s: ch === ch.toUpperCase() ? 0 : 1, p: ch.toUpperCase() }])));
  if (cells.length !== W * W) throw new Error('bad position');
  const g = { cells, turn, bare: opts.bare ?? true, fresh: opts.fresh ?? [[0, 0], [0, 0]], quiet: 0, last: null, hist: [] }; // fresh: may still swap with the elephant on b and on h
  g.hist.push(posKey(g));
  return g;
}
export const create = (opts = {}) => parse(['lvngtgnvl', 'b1b1b1b1b', '1d1d1d1d1', '9', '9', '9', '1D1D1D1D1', 'B1B1B1B1B', 'LVNGTGNVL'], 0, { bare: opts.rules?.bare ?? true, fresh: [[1, 1], [1, 1]] });

const kingAt = (cells, s) => cells.findIndex((c) => c?.p === 'T' && c.s === s);
export function attacked(cells, sq, by) {
  const x = X(sq), y = Y(sq), is = (dx, dy, p) => { if (!on(x + dx, y + dy)) return false; const c = cells[(y + dy) * W + x + dx]; return c?.s === by && c.p === p; };
  const f = by === 0 ? 1 : -1; // the attacker stands one row behind
  if (is(1, f, 'B') || is(-1, f, 'B') || is(0, f, 'D')) return true;
  for (const p of 'VNG') for (const [a, b] of JUMP[p]) if (is(a, b, p) && (palace(sq) || !palace((y + b) * W + x + a))) return true; // DS7
  for (const [k, [a, b]] of ALL.entries()) for (let nx = x + a, ny = y + b; on(nx, ny); nx += a, ny += b) {
    const c = cells[ny * W + nx];
    if (c) { if (c.s === by && (c.p === 'T' || (c.p === 'L' && k < 4))) return true; break; }
  }
  return false;
}
const inCheck = (cells, s) => { const k = kingAt(cells, s); return k >= 0 && attacked(cells, k, 1 - s); };

function pseudo(g, s) {
  const out = [], { cells } = g, put = (from, to, more) => out.push({ from, to, cap: !!cells[to] && !more?.swap, ...more });
  cells.forEach((c, i) => {
    if (c?.s !== s) return;
    const x = X(i), y = Y(i);
    if (c.p === 'T' || c.p === 'L') {
      for (const [a, b] of c.p === 'T' ? ALL : ORTH) for (let nx = x + a, ny = y + b; on(nx, ny); nx += a, ny += b) {
        const t = cells[ny * W + nx];
        if (t?.s !== s) put(i, ny * W + nx);
        if (t) break;
      }
    } else if (JUMP[c.p]) {
      for (const [a, b] of JUMP[c.p]) if (on(x + a, y + b)) { const to = (y + b) * W + x + a; if (cells[to]?.s !== s && (!palace(i) || palace(to))) put(i, to); } // DS6
    } else {
      const f = s === 0 ? -1 : 1, last = s === 0 ? 0 : 8, step = (to) => { if (Y(to) === last) for (const p of 'VNG') put(i, to, { promo: p }); else put(i, to); }; // DS8
      if (!on(x, y + f)) return;
      const t = cells[(y + f) * W + x];
      if (!t || (c.p === 'D' && t.s !== s)) step((y + f) * W + x);
      if (c.p === 'B') for (const a of [-1, 1]) if (on(x + a, y + f)) { const to = (y + f) * W + x + a; if (cells[to] && cells[to].s !== s) step(to); }
    }
  });
  const k = HOME[s]; // DS9: Thần and elephant change places
  g.fresh[s].forEach((ok, w) => {
    const d = w ? 1 : -1, path = [0, 1, 2, 3].map((n) => k + d * n);
    if (ok && !cells[path[1]] && !cells[path[2]] && !path.some((q) => attacked(cells, q, 1 - s))) put(k, path[3], { swap: true });
  });
  return out;
}
function make(cells0, m) {
  const cells = [...cells0], c = cells[m.from], t = cells[m.to];
  cells[m.to] = m.promo ? { s: c.s, p: m.promo } : c; cells[m.from] = m.swap ? t : null;
  return cells;
}
export { legal as list };
const legal = (g, s) => pseudo(g, s).filter((m) => !inCheck(make(g.cells, m), s));
export const toMove = (g) => [g.turn];
export const moves = (g, side) => (side !== g.turn ? [] : legal(g, side).map((m) => ({ ...m, key: `${m.from}-${m.to}${m.promo ?? ''}`, label: m.promo ? `Đổi thành ${nameOf(m.promo, side)}` : m.swap ? 'Hoán quân' : undefined })));

export function apply(g, side, key) {
  const [, f, to, p] = /^(\d+)-(\d+)([VNG]?)$/.exec(key) ?? [], m = side === g.turn && pseudo(g, side).find((x) => x.from === +f && x.to === +to && (x.promo ?? '') === p);
  const cells = m && make(g.cells, m);
  if (!m || inCheck(cells, side)) throw new Error('Nước đi không hợp lệ');
  const c = g.cells[m.from], t = m.swap ? null : g.cells[m.to], used = [m.from, m.to];
  const s = { ...g, cells, turn: 1 - side, last: { from: m.from, to: m.to }, quiet: t || 'BD'.includes(c.p) ? 0 : g.quiet + 1,
    fresh: g.fresh.map((pair, q) => pair.map((ok, w) => (ok && !used.includes(HOME[q]) && !used.includes(HOME[q] + (w ? 3 : -3)) ? 1 : 0))) };
  s.hist = [...(s.quiet ? g.hist : []), posKey(s)]; // a capture or a foot soldier's step cannot be undone
  return { g: s, cap: !!t, check: inCheck(cells, 1 - side), done: kingAt(cells, side) === CENTRE,
    text: `${nameOf(c.p, side)} ${at(m.from)} → ${at(m.to)}${m.swap ? `, hoán quân với ${side ? 'Voi' : 'Cá Voi'}` : ''}${t ? `, ăn ${nameOf(t.p, t.s)}` : ''}${m.promo ? `, đổi thành ${nameOf(m.promo, side)}` : ''}` };
}

const gifts = (cells, s) => cells.flatMap((c, i) => (c?.s === s && JUMP[c.p] && palace(i) ? [i] : []));
export function end(g) {
  const s = 1 - g.turn;
  let list = null;
  if (kingAt(g.cells, s) === CENTRE) { // DS10: Thần on the drum's heart and a gift in the palace that the other side cannot take
    const safe = gifts(g.cells, s);
    if (safe.length) { list = legal(g, g.turn); if (safe.some((i) => !list.some((m) => m.to === i))) return { winner: s, reason: 'palace' }; }
  }
  if (!(list ?? legal(g, g.turn)).length) return inCheck(g.cells, g.turn) ? { winner: s, reason: 'mate' } : { winner: null, reason: 'stalemate' }; // DS11
  const left = [0, 1].map((q) => g.cells.filter((c) => c?.s === q).length);
  if ((left[0] === 1 && left[1] === 1) || (g.bare && left.includes(1))) return { winner: null, reason: 'bareGod' }; // DS12
  if (g.hist.filter((k) => k === g.hist.at(-1)).length >= 3) return { winner: null, reason: 'repeat' }; // DS13
  return g.quiet >= 100 ? { winner: null, reason: 'fiftySoldier' } : null; // DS14
}
const VALUE = { T: 0, L: 6, N: 5, V: 4, G: 3, B: 2, D: 1 };
export function material(g, side) {
  const one = (s) => { const k = kingAt(g.cells, s), n = gifts(g.cells, s).length; return g.cells.reduce((v, c) => v + (c?.s === s ? VALUE[c.p] : 0), 0) + (n ? 0.8 - 0.06 * Math.max(Math.abs(X(k) - 4), Math.abs(Y(k) - 4)) : 0); };
  return one(side) - one(1 - side);
}
export const view = (g) => ({
  w: W, h: W, grid: 'dongson', cells: g.cells.map((c) => (c ? { t: c.p, s: c.s } : null)), last: g.last, check: inCheck(g.cells, g.turn) ? kingAt(g.cells, g.turn) : null,
  terrain: g.cells.map((_, i) => (palace(i) ? 'palace' : null)),
  note: 'Thắng bằng cách chiếu hết Thần, hoặc Tiến Cung: Thần đứng ô giữa trống đồng, có Sính lễ của mình (Voi, Ngựa, Gà hoặc ba loài cá) trong Cung mà bên kia không ăn được.',
});
