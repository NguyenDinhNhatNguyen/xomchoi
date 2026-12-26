// Cờ tướng, rules T1-T6 in docs/board-rules.md. Pure functions.
// Cell index = y * width + x, y = 0 is Black's back rank, the last row is Red's. Red (side 0) moves first. The mini board (X14) is 7x7, all others 9x10.
// A move key is "x,y-x,y".
export const id = 'xiangqi';
export const name = 'Cờ tướng';
export const SIDES = ['Đỏ', 'Đen'];
export const MODES = [['standard', 'Cổ điển'], ['dark', 'Cờ tướng úp'], ['manchu', 'Cờ Mãn Châu'], ['mini', 'Cờ tướng mini (bàn 7x7)']];
const widthOf = (cells) => (cells.length === 49 ? 7 : 9);
const CHAR = [{ K: '帥', A: '仕', E: '相', H: '傌', R: '俥', C: '炮', P: '兵', B: '旗' }, { K: '將', A: '士', E: '象', H: '馬', R: '車', C: '砲', P: '卒', B: '旗' }];
export const NAME = { K: 'Tướng', A: 'Sĩ', E: 'Tượng', H: 'Mã', R: 'Xe', C: 'Pháo', P: 'Tốt', B: 'Kỳ Binh' };
const START = ['rheakaehr', '9', '1c5c1', 'p1p1p1p1p', '9', '9', 'P1P1P1P1P', '1C5C1', '9', 'RHEAKAEHR'];
const MANCHU = ['b1eakae1r', '9', '9', ...START.slice(3)]; // X13
const MINI = ['rchkhcr', 'p1ppp1p', '7', '7', '7', 'P1PPP1P', 'RCHKHCR']; // X14
// X12: Red (the stronger player, moves first) may start without some pieces: [Red back row, Red cannon row].
export const OPTIONS = [['odds', 'Chấp quân (Đỏ bỏ bớt quân)', [['none', 'Không chấp'], ['h', 'Chấp 1 Mã'], ['c', 'Chấp 1 Pháo'], ['r', 'Chấp 1 Xe'], ['hh', 'Chấp 2 Mã'], ['rh', 'Chấp Xe và Mã']]]];
const ODDS = { h: ['RHEAKAE1R'], c: ['RHEAKAEHR', '1C7'], r: ['RHEAKAEH1'], hh: ['R1EAKAE1R'], rh: ['RHEAKAE2'] };

// Rows from Black's side down, digits are empty cells, upper case is Red.
export function parse(rows, turn = 0) {
  const cells = [];
  for (const row of rows) for (const ch of row) {
    if (/\d/.test(ch)) cells.push(...Array(+ch).fill(null));
    else cells.push({ s: ch === ch.toUpperCase() ? 0 : 1, p: ch.toUpperCase() });
  }
  if (cells.length !== 90 && cells.length !== 49) throw new Error('bad position');
  const g = { cells, turn, quiet: 0, last: null, hist: [] };
  g.hist.push({ key: posKey(g) });
  return g;
}

// U1: every piece but the kings is shuffled face down onto its side's starting squares.
export function create(opts = {}, rng = Math.random) {
  if (opts.mode === 'manchu') return parse(MANCHU);
  if (opts.mode === 'mini') return parse(MINI);
  const o = ODDS[opts.opt?.odds];
  const g = parse(o ? [...START.slice(0, 7), o[1] ?? START[7], START[8], o[0]] : START, 0);
  if (opts.mode !== 'dark') return g;
  for (const s of [0, 1]) {
    const spots = g.cells.map((c, i) => (c && c.s === s && c.p !== 'K' ? i : -1)).filter((i) => i >= 0);
    const real = spots.map((i) => g.cells[i].p);
    for (let i = real.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [real[i], real[j]] = [real[j], real[i]]; }
    spots.forEach((i, k) => { g.cells[i] = { ...g.cells[i], hid: true, real: real[k] }; });
  }
  g.hist = [{ key: posKey(g) }];
  return g;
}

const posKey = (g) => g.turn + g.cells.map((c) => (c ? (c.hid ? '?' : '') + (c.s ? c.p.toLowerCase() : c.p) : '.')).join('');
const ORTHO = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

// Moves that follow each piece's pattern (T1), before the king-safety check.
function pseudo(cells, side) {
  const W = widthOf(cells), H = cells.length / W, mini = W === 7, px = (W - 3) / 2;
  const inBoard = (x, y) => x >= 0 && x < W && y >= 0 && y < H;
  const inPalace = (s, x, y) => x >= px && x <= px + 2 && (s === 0 ? y >= H - 3 && y < H : y >= 0 && y <= 2);
  const ownHalf = (s, y) => !mini && (s === 0 ? y >= 5 : y <= 4); // the mini board has no river
  const out = [];
  const at = (x, y) => cells[y * W + x];
  const add = (from, x, y) => {
    const t = at(x, y);
    if (t && t.s === side) return;
    out.push({ from, to: y * W + x, cap: !!t });
  };
  cells.forEach((c, i) => {
    if (!c || c.s !== side) return;
    const x = i % W, y = Math.floor(i / W);
    for (const p of c.p === 'B' ? 'RHC' : c.p) switch (p) { // X13: the banner piece moves as chariot, horse or cannon
      case 'K': for (const [dx, dy] of ORTHO) if (inPalace(side, x + dx, y + dy)) add(i, x + dx, y + dy); break;
      case 'A': for (const [dx, dy] of DIAG) if (c.free ? inBoard(x + dx, y + dy) : inPalace(side, x + dx, y + dy)) add(i, x + dx, y + dy); break; // U4
      case 'E': for (const [dx, dy] of DIAG) {
        const nx = x + 2 * dx, ny = y + 2 * dy;
        if (inBoard(nx, ny) && (c.free || ownHalf(side, ny)) && !at(x + dx, y + dy)) add(i, nx, ny); // U4
      } break;
      case 'H': for (const [dx, dy] of ORTHO) {
        if (!inBoard(x + dx, y + dy) || at(x + dx, y + dy)) continue; // the leg is blocked
        for (const k of [-1, 1]) {
          const nx = x + 2 * dx + (dy ? k : 0), ny = y + 2 * dy + (dx ? k : 0);
          if (inBoard(nx, ny)) add(i, nx, ny);
        }
      } break;
      case 'R': for (const [dx, dy] of ORTHO) {
        for (let nx = x + dx, ny = y + dy; inBoard(nx, ny); nx += dx, ny += dy) { add(i, nx, ny); if (at(nx, ny)) break; }
      } break;
      case 'C': for (const [dx, dy] of ORTHO) {
        let nx = x + dx, ny = y + dy;
        for (; inBoard(nx, ny) && !at(nx, ny); nx += dx, ny += dy) if (c.p === 'C') add(i, nx, ny);
        for (nx += dx, ny += dy; inBoard(nx, ny); nx += dx, ny += dy) {
          const t = at(nx, ny);
          if (t) { if (t.s !== side) add(i, nx, ny); break; }
        }
      } break;
      case 'P': {
        const f = side === 0 ? -1 : 1;
        if (inBoard(x, y + f)) add(i, x, y + f);
        if (!ownHalf(side, y)) for (const dx of [-1, 1]) if (inBoard(x + dx, y)) add(i, x + dx, y);
      } break;
    }
  });
  return out;
}

// T2: the two kings on one file with nothing between them.
function facing(cells) {
  const W = widthOf(cells);
  const k = cells.map((c, i) => (c?.p === 'K' ? i : -1)).filter((i) => i >= 0);
  if (k.length < 2 || k[0] % W !== k[1] % W) return false;
  for (let i = k[0] + W; i < k[1]; i += W) if (cells[i]) return false;
  return true;
}

export function inCheck(cells, side) {
  const king = cells.findIndex((c) => c?.p === 'K' && c.s === side);
  if (king < 0) return true;
  return facing(cells) || pseudo(cells, 1 - side).some((m) => m.to === king);
}

// U3: a hidden piece turns face up as it moves.
const reveal = (c) => (c.hid ? { s: c.s, p: c.real, free: true } : c);
const moved = (cells, m) => { const n = [...cells]; n[m.to] = reveal(n[m.from]); n[m.from] = null; return n; };
const keyOf = (i, W) => `${i % W},${Math.floor(i / W)}`;

export const toMove = (g) => [g.turn];

export function moves(g, side) {
  if (side !== g.turn) return [];
  const W = widthOf(g.cells);
  return pseudo(g.cells, side).filter((m) => !inCheck(moved(g.cells, m), side)) // T3
    .map((m) => ({ ...m, key: `${keyOf(m.from, W)}-${keyOf(m.to, W)}` }));
}

// The usual written form: files count from each side's own right hand; "bình" is sideways, "tiến" forward, "thoái" back.
function written(cells, m, side) {
  const W = widthOf(cells);
  const file = (i) => (side === 0 ? W - (i % W) : (i % W) + 1), row = (i) => Math.floor(i / W), dy = (row(m.from) - row(m.to)) * (side === 0 ? 1 : -1);
  const c = cells[m.from], same = c.hid ? [] : cells.flatMap((o, i) => (o && o.s === side && !o.hid && o.p === c.p && i % W === m.from % W ? [i] : []));
  if (side === 1) same.reverse(); // front piece first
  const k = same.indexOf(m.from), who = same.length > 1 ? (k === 0 ? 'trước' : k === same.length - 1 ? 'sau' : 'giữa') : file(m.from);
  const step = file(m.from) !== file(m.to) ? file(m.to) : Math.abs(dy);
  return `${c.hid ? 'Quân úp cột' : NAME[c.p]} ${who} ${dy === 0 ? 'bình' : dy > 0 ? 'tiến' : 'thoái'} ${step}`;
}

export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const piece = g.cells[m.from], taken = g.cells[m.to];
  const s = { ...g, cells: moved(g.cells, m), turn: 1 - side, quiet: m.cap ? 0 : g.quiet + 1, last: { from: m.from, to: m.to } };
  const check = inCheck(s.cells, 1 - side);
  s.hist = [...g.hist, { key: posKey(s), side, check }];
  const turned = piece.hid ? `, lật ra ${NAME[piece.real]}` : '';
  const eat = taken?.hid ? `, ăn quân úp là ${NAME[taken.real]}` : ''; // U5
  return { g: s, cap: m.cap, check, text: `${written(g.cells, m, side)}${turned}${eat}` };
}

export function end(g) {
  if (!moves(g, g.turn).length) return { winner: 1 - g.turn, reason: 'mate' }; // T4
  const now = g.hist.at(-1).key;
  const seen = g.hist.filter((e) => e.key === now).length;
  if (seen >= 3) { // T5
    const first = g.hist.findIndex((e) => e.key === now);
    const plies = g.hist.slice(first + 1);
    const always = [0, 1].map((s) => plies.filter((e) => e.side === s).every((e) => e.check));
    if (always[0] !== always[1]) return { winner: always[0] ? 1 : 0, reason: 'perpetual' };
    return { winner: null, reason: 'repeat' };
  }
  if (g.quiet >= 120) return { winner: null, reason: 'quiet' }; // T6
  return null;
}

export function view(g) {
  return {
    w: widthOf(g.cells), h: g.cells.length / widthOf(g.cells), grid: 'xiangqi',
    cells: g.cells.map((c) => (c ? (c.hid ? { t: '?', s: c.s, hid: true } : { t: CHAR[c.s][c.p], s: c.s }) : null)),
    last: g.last, check: inCheck(g.cells, g.turn) ? g.cells.findIndex((c) => c?.p === 'K' && c.s === g.turn) : null,
  };
}
