// Cờ vua, 960 and fog of war, rules V1-V11 in docs/board-rules.md. Pure functions.
// Cell index = row * 8 + file, row 0 is rank 8 (Black's back rank). White (side 0) moves first.
// Move keys are UCI ("e2e4", "e7e8q"); castling is "O-O" or "O-O-O".
export const id = 'chess';
export const name = 'Cờ vua';
export const SIDES = ['Trắng', 'Đen'];
export const MODES = [['standard', 'Cổ điển'], ['960', 'Cờ vua 960'], ['fog', 'Sương mù']]; // a list: numeric object keys would sort first
// White uses outline shapes, Black solid ones: ♟ can draw as an emoji that ignores CSS fill, so colour can't tell sides apart.
const GLYPH = [{ K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙' }, { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' }];
export const NAME = { K: 'Vua', Q: 'Hậu', R: 'Xe', B: 'Tượng', N: 'Mã', P: 'Tốt' };
const PROMO = { q: 'Hậu', r: 'Xe', b: 'Tượng', n: 'Mã' };

const fileOf = (i) => i % 8, rowOf = (i) => i >> 3;
const sqName = (i) => 'abcdefgh'[fileOf(i)] + (8 - rowOf(i));
const sqIdx = (n) => (8 - +n[1]) * 8 + (n.charCodeAt(0) - 97);
const on = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8;
const HOME = [7, 0]; // back row of each side

// FEN; castling may use KQkq or file letters (Shredder style) for 960.
export function parse(fen, opts = {}) {
  const [board, turn, cas = '-', ep = '-'] = fen.trim().split(/\s+/);
  const cells = [];
  for (const ch of board.replace(/\//g, '')) {
    if (/\d/.test(ch)) cells.push(...Array(+ch).fill(null));
    else cells.push({ s: ch === ch.toUpperCase() ? 0 : 1, p: ch.toUpperCase() });
  }
  const castle = [[null, null], [null, null]]; // [side][0 king side, 1 queen side] = rook square
  for (const ch of cas === '-' ? '' : cas) {
    const s = ch === ch.toUpperCase() ? 0 : 1, row = HOME[s];
    const king = cells.findIndex((c, i) => c?.p === 'K' && c.s === s && rowOf(i) === row);
    const rooks = cells.map((c, i) => (c?.p === 'R' && c.s === s && rowOf(i) === row ? i : -1)).filter((i) => i >= 0);
    const u = ch.toUpperCase();
    let r;
    if (u === 'K') r = rooks.filter((i) => i > king).at(-1);
    else if (u === 'Q') r = rooks.filter((i) => i < king)[0];
    else r = row * 8 + (u.charCodeAt(0) - 65);
    if (r == null || king < 0) continue;
    castle[s][r > king ? 0 : 1] = r;
  }
  const g = { mode: opts.mode ?? 'standard', cells, turn: turn === 'b' ? 1 : 0, castle, ep: ep === '-' ? null : sqIdx(ep), half: 0, last: null, lastSide: null, kingTaken: null, hist: [] };
  g.hist.push(posKey(g));
  return g;
}

function back960(rng) {
  const row = Array(8).fill(null);
  const free = () => row.map((p, i) => (p ? -1 : i)).filter((i) => i >= 0);
  const put = (p, list) => { row[list[Math.floor(rng() * list.length)]] = p; };
  put('B', [0, 2, 4, 6]); put('B', [1, 3, 5, 7]);
  put('Q', free()); put('N', free()); put('N', free());
  const [a, b, c] = free();
  row[a] = 'R'; row[b] = 'K'; row[c] = 'R'; // V5: king between the rooks
  return row.join('');
}

// V12: odds for the stronger player (White) in the standard start: [value, text, White's back row, castling].
export const OPTIONS = [['odds', 'Chấp quân (Trắng bỏ bớt quân)', [['none', 'Không chấp'], ['n', 'Chấp Mã'], ['r', 'Chấp Xe'], ['q', 'Chấp Hậu']]]];
const ODDS = { n: ['R1BQKBNR', 'KQkq'], r: ['1NBQKBNR', 'Kkq'], q: ['RNB1KBNR', 'KQkq'] };
export function create(opts = {}, rng = Math.random) {
  const mode = opts.mode ?? 'standard';
  const o = ODDS[opts.opt?.odds];
  if (mode !== '960') return parse(`rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/${o?.[0] ?? 'RNBQKBNR'} w ${o?.[1] ?? 'KQkq'} -`, { mode });
  const b = back960(rng);
  return parse(`${b.toLowerCase()}/pppppppp/8/8/8/8/PPPPPPPP/${b} w KQkq -`, { mode });
}

const posKey = (g) => g.turn + g.cells.map((c) => (c ? (c.s ? c.p.toLowerCase() : c.p) : '.')).join('') + JSON.stringify(g.castle) + g.ep;

const KN = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const KG = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const ROOK = KG.slice(0, 4), BISHOP = KG.slice(4);

export function attacked(cells, sq, by) {
  const f = fileOf(sq), r = rowOf(sq);
  const is = (ff, rr, ps) => { if (!on(ff, rr)) return false; const c = cells[rr * 8 + ff]; return c && c.s === by && ps.includes(c.p); };
  const dir = by === 0 ? 1 : -1; // a white pawn attacks from the row below
  if (is(f - 1, r + dir, 'P') || is(f + 1, r + dir, 'P')) return true;
  if (KN.some(([a, b]) => is(f + a, r + b, 'N')) || KG.some(([a, b]) => is(f + a, r + b, 'K'))) return true;
  for (const [dirs, ps] of [[ROOK, 'RQ'], [BISHOP, 'BQ']]) {
    for (const [a, b] of dirs) {
      for (let ff = f + a, rr = r + b; on(ff, rr); ff += a, rr += b) {
        const c = cells[rr * 8 + ff];
        if (c) { if (c.s === by && ps.includes(c.p)) return true; break; }
      }
    }
  }
  return false;
}

const kingSq = (cells, s) => cells.findIndex((c) => c?.p === 'K' && c.s === s);
const fog = (g) => g.mode === 'fog';

// Moves that follow piece patterns; in fog mode these are also the legal moves (V9).
function pseudo(g, s) {
  const out = [], cells = g.cells;
  const add = (from, to, extra = {}) => out.push({ from, to, cap: !!cells[to] || !!extra.ep, ...extra });
  cells.forEach((c, i) => {
    if (!c || c.s !== s) return;
    const f = fileOf(i), r = rowOf(i);
    const step = (dirs, slide) => {
      for (const [a, b] of dirs) {
        for (let ff = f + a, rr = r + b; on(ff, rr); ff += a, rr += b) {
          const t = cells[rr * 8 + ff];
          if (t?.s === s) break;
          add(i, rr * 8 + ff);
          if (t || !slide) break;
        }
      }
    };
    if (c.p === 'N') step(KN, false);
    else if (c.p === 'K') step(KG, false);
    else if (c.p === 'R') step(ROOK, true);
    else if (c.p === 'B') step(BISHOP, true);
    else if (c.p === 'Q') step(KG, true);
    else {
      const d = s === 0 ? -1 : 1, last = s === 0 ? 0 : 7, start = s === 0 ? 6 : 1;
      const push = (to, extra) => {
        if (rowOf(to) === last) for (const p of 'qrbn') add(i, to, { ...extra, promo: p });
        else add(i, to, extra);
      };
      const one = (r + d) * 8 + f;
      if (on(f, r + d) && !cells[one]) {
        push(one);
        const two = (r + 2 * d) * 8 + f;
        if (r === start && !cells[two]) add(i, two, { double: true });
      }
      for (const a of [-1, 1]) {
        if (!on(f + a, r + d)) continue;
        const to = (r + d) * 8 + f + a;
        if (cells[to] && cells[to].s !== s) push(to);
        else if (to === g.ep) add(i, to, { ep: true });
      }
    }
  });
  // V6: castling, standard or 960.
  const k = kingSq(cells, s);
  for (const side of [0, 1]) {
    const rook = g.castle[s][side];
    if (rook == null || k < 0) continue;
    const row = HOME[s], kTo = row * 8 + (side === 0 ? 6 : 2), rTo = row * 8 + (side === 0 ? 5 : 3);
    const span = [k, kTo, rook, rTo];
    const lo = Math.min(...span), hi = Math.max(...span);
    let clear = true;
    for (let x = lo; x <= hi; x++) if (x !== k && x !== rook && cells[x]) clear = false;
    if (!clear) continue;
    if (!fog(g)) {
      const a = Math.min(k, kTo), b = Math.max(k, kTo);
      let safe = true;
      for (let x = a; x <= b; x++) if (attacked(cells, x, 1 - s)) safe = false;
      if (!safe) continue;
    }
    out.push({ from: k, to: g.mode === '960' ? rook : kTo, castle: side, rook, kTo, rTo, cap: false });
  }
  return out;
}

function make(g, m) {
  const cells = [...g.cells], s = cells[m.from].s;
  let taken = cells[m.to];
  if (m.castle != null) {
    const king = cells[m.from], rook = cells[m.rook];
    cells[m.from] = null; cells[m.rook] = null;
    cells[m.kTo] = king; cells[m.rTo] = rook;
    taken = null;
  } else {
    cells[m.to] = m.promo ? { s, p: m.promo.toUpperCase() } : cells[m.from];
    cells[m.from] = null;
    if (m.ep) { const behind = m.to + (s === 0 ? 8 : -8); taken = cells[behind]; cells[behind] = null; }
  }
  return { cells, taken };
}

const keyOf = (m) => (m.castle != null ? (m.castle === 0 ? 'O-O' : 'O-O-O') : sqName(m.from) + sqName(m.to) + (m.promo ?? ''));

export const toMove = (g) => (g.kingTaken != null ? [] : [g.turn]);

export function moves(g, side) {
  if (side !== g.turn || g.kingTaken != null) return [];
  const list = pseudo(g, side).filter((m) => fog(g) || !attacked(make(g, m).cells, kingSq(make(g, m).cells, side), 1 - side));
  return list.map((m) => ({ ...m, key: keyOf(m), label: m.promo ? PROMO[m.promo] : m.castle != null ? (m.castle === 0 ? 'Nhập thành cánh Vua' : 'Nhập thành cánh Hậu') : undefined }));
}

export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const piece = g.cells[m.from];
  const { cells, taken } = make(g, m);
  const castle = g.castle.map((c) => [...c]);
  if (piece.p === 'K') castle[side] = [null, null];
  for (const s of [0, 1]) for (const w of [0, 1]) if (castle[s][w] === m.from || castle[s][w] === m.to) castle[s][w] = null;
  const s = {
    ...g, cells, castle, turn: 1 - side, ep: m.double ? (m.from + m.to) / 2 : null,
    half: piece.p === 'P' || taken ? 0 : g.half + 1, last: { from: m.from, to: m.castle != null ? m.kTo : m.to }, lastSide: side,
    kingTaken: taken?.p === 'K' ? side : null,
  };
  s.hist = [...g.hist, posKey(s)];
  const check = !fog(g) && attacked(cells, kingSq(cells, 1 - side), side);
  const text = m.castle != null ? m.label : `${NAME[piece.p]} ${sqName(m.from)}-${sqName(m.to)}${m.promo ? ` phong ${PROMO[m.promo]}` : ''}`;
  return { g: s, cap: !!taken, check, text: fog(g) ? 'đã đi một nước' : text };
}

function noMaterial(cells) {
  const rest = cells.map((c, i) => (c && c.p !== 'K' ? { ...c, i } : null)).filter(Boolean);
  if (rest.some((c) => 'PQR'.includes(c.p))) return false;
  if (rest.length <= 1) return true;
  return rest.every((c) => c.p === 'B') && new Set(rest.map((c) => (fileOf(c.i) + rowOf(c.i)) % 2)).size === 1;
}

export function end(g) {
  if (g.kingTaken != null) return { winner: g.kingTaken, reason: 'king' }; // V9
  if (!moves(g, g.turn).length) {
    if (fog(g)) return { winner: null, reason: 'stalemate' };
    return attacked(g.cells, kingSq(g.cells, g.turn), 1 - g.turn) ? { winner: 1 - g.turn, reason: 'mate' } : { winner: null, reason: 'stalemate' };
  }
  if (g.hist.filter((k) => k === g.hist.at(-1)).length >= 3) return { winner: null, reason: 'repeat' };
  if (g.half >= 100) return { winner: null, reason: 'fifty' };
  if (!fog(g) && noMaterial(g.cells)) return { winner: null, reason: 'material' };
  return null;
}

// V8: squares a side sees in fog mode: its own pieces and everywhere they can move.
function sight(g, s) {
  const seen = new Set();
  g.cells.forEach((c, i) => { if (c?.s === s) seen.add(i); });
  for (const m of pseudo({ ...g, turn: s }, s)) { seen.add(m.to); if (m.ep) seen.add(m.to + (s === 0 ? 8 : -8)); }
  return seen;
}

export function view(g, side) {
  const cell = (c) => (c ? { t: GLYPH[c.s][c.p], s: c.s } : null);
  if (!fog(g)) {
    const k = kingSq(g.cells, g.turn);
    return { w: 8, h: 8, grid: 'checker', cells: g.cells.map(cell), last: g.last, check: k >= 0 && attacked(g.cells, k, 1 - g.turn) ? k : null };
  }
  let seen;
  if (side == null) { const a = sight(g, 0), b = sight(g, 1); seen = new Set([...a].filter((x) => b.has(x))); } // V11
  else seen = sight(g, side);
  return {
    w: 8, h: 8, grid: 'checker',
    cells: g.cells.map((c, i) => (seen.has(i) ? cell(c) : { fog: true })),
    last: side != null && g.lastSide === side ? g.last : null, check: null,
  };
}
