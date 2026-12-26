// Cờ vua, 960, fog of war and five more ways to play, rules V1-V17 in docs/board-rules.md. Pure functions.
// Cell index = row * 8 + file, row 0 is rank 8 (Black's back rank). White (side 0) moves first.
// Move keys are UCI ("e2e4", "e7e8q"); castling is "O-O" or "O-O-O".
export const id = 'chess';
export const name = 'Cờ vua';
export const SIDES = ['Trắng', 'Đen'];
export const MODES = [['standard', 'Cổ điển'], ['960', 'Cờ vua 960'], ['fog', 'Sương mù'],
  ['anti', 'Cờ vua ngược: mất hết quân thì thắng'], ['atomic', 'Cờ vua nổ: ăn quân thì nổ'], ['hill', 'Vua lên đồi: đưa Vua vào giữa bàn'], ['three', 'Chiếu ba lần là thắng'], ['race', 'Đua Vua về hàng 8']];
const HILL = [27, 28, 35, 36]; // V15: d5 e5 d4 e4 // a list: numeric object keys would sort first
// White uses outline shapes, Black solid ones: ♟ can draw as an emoji that ignores CSS fill, so colour can't tell sides apart.
const GLYPH = [{ K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙' }, { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' }];
export const NAME = { K: 'Vua', Q: 'Hậu', R: 'Xe', B: 'Tượng', N: 'Mã', P: 'Tốt' };
const PROMO = { q: 'Hậu', r: 'Xe', b: 'Tượng', n: 'Mã', k: 'Vua' };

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
  if (g.mode === 'three') g.checks = [0, 0];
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
  if (mode === 'race') return parse('8/8/8/8/8/8/krbnNBRK/qrbnNBRQ w - -', { mode }); // V17
  if (mode === 'anti') return parse('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w - -', { mode });
  const o = ['standard', 'fog'].includes(mode) ? ODDS[opts.opt?.odds] : null;
  if (mode !== '960') return parse(`rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/${o?.[0] ?? 'RNBQKBNR'} w ${o?.[1] ?? 'KQkq'} -`, { mode });
  const b = back960(rng);
  return parse(`${b.toLowerCase()}/pppppppp/8/8/8/8/PPPPPPPP/${b} w KQkq -`, { mode });
}

const posKey = (g) => g.turn + g.cells.map((c) => (c ? (c.s ? c.p.toLowerCase() : c.p) : '.')).join('') + JSON.stringify(g.castle) + g.ep + (g.checks ?? '');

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
const fog = (g) => g.mode === 'fog', anti = (g) => g.mode === 'anti', atomic = (g) => g.mode === 'atomic';
const touching = (a, b) => Math.abs(fileOf(a) - fileOf(b)) <= 1 && Math.abs(rowOf(a) - rowOf(b)) <= 1;
// Is side s in check? V13: never in the reversed game. V14: not while the kings touch, since a king cannot capture.
function inCheck(g, cells, s) {
  const k = kingSq(cells, s);
  if (k < 0 || anti(g)) return false;
  if (atomic(g)) { const o = kingSq(cells, 1 - s); if (o >= 0 && touching(k, o)) return false; }
  return attacked(cells, k, 1 - s);
}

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
          if (t?.s === s || (t && c.p === 'K' && atomic(g))) break;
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
        if (rowOf(to) === last) for (const p of anti(g) ? 'qrbnk' : 'qrbn') add(i, to, { ...extra, promo: p });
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
  let boom = 0;
  if (taken && atomic(g)) cells.forEach((c, i) => { if (c && (i === m.to || (c.p !== 'P' && touching(i, m.to)))) { cells[i] = null; boom++; } }); // V14
  return { cells, taken, boom: boom && boom + 1 };
}

const keyOf = (m) => (m.castle != null ? (m.castle === 0 ? 'O-O' : 'O-O-O') : sqName(m.from) + sqName(m.to) + (m.promo ?? ''));

export const toMove = (g) => (g.kingTaken != null ? [] : [g.turn]);

export function moves(g, side) {
  if (side !== g.turn || g.kingTaken != null) return [];
  let list = pseudo(g, side);
  if (anti(g)) { if (list.some((m) => m.cap)) list = list.filter((m) => m.cap); } // V13
  else if (!fog(g)) list = list.filter((m) => {
    const { cells } = make(g, m);
    if (atomic(g)) { if (kingSq(cells, side) < 0) return false; if (kingSq(cells, 1 - side) < 0) return true; }
    return !inCheck(g, cells, side) && !(g.mode === 'race' && inCheck(g, cells, 1 - side));
  });
  return list.map((m) => ({ ...m, key: keyOf(m), label: m.promo ? PROMO[m.promo] : m.castle != null ? (m.castle === 0 ? 'Nhập thành cánh Vua' : 'Nhập thành cánh Hậu') : undefined }));
}

export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const piece = g.cells[m.from];
  const { cells, taken, boom } = make(g, m);
  const castle = g.castle.map((c) => [...c]);
  if (piece.p === 'K') castle[side] = [null, null];
  for (const s of [0, 1]) for (const w of [0, 1]) if (castle[s][w] === m.from || castle[s][w] === m.to) castle[s][w] = null;
  if (boom) for (const s of [0, 1]) for (const w of [0, 1]) if (castle[s][w] != null && cells[castle[s][w]]?.p !== 'R') castle[s][w] = null;
  const check = !fog(g) && inCheck(g, cells, 1 - side);
  const s = {
    ...g, cells, castle, turn: 1 - side, ep: m.double ? (m.from + m.to) / 2 : null,
    half: piece.p === 'P' || taken ? 0 : g.half + 1, last: { from: m.from, to: m.castle != null ? m.kTo : m.to }, lastSide: side,
    kingTaken: atomic(g) ? (kingSq(cells, 1 - side) < 0 ? side : null) : taken?.p === 'K' && !anti(g) ? side : null,
  };
  if (g.checks && check) s.checks = g.checks.map((n, k) => n + (k === side ? 1 : 0)); // V16
  s.hist = [...g.hist, posKey(s)];
  const text = m.castle != null ? m.label : `${NAME[piece.p]} ${sqName(m.from)}-${sqName(m.to)}${m.promo ? ` phong ${PROMO[m.promo]}` : ''}${boom ? `, nổ mất ${boom} quân` : ''}`;
  return { g: s, cap: !!taken, check, text: fog(g) ? 'đã đi một nước' : text };
}

function noMaterial(cells) {
  const rest = cells.map((c, i) => (c && c.p !== 'K' ? { ...c, i } : null)).filter(Boolean);
  if (rest.some((c) => 'PQR'.includes(c.p))) return false;
  if (rest.length <= 1) return true;
  return rest.every((c) => c.p === 'B') && new Set(rest.map((c) => (fileOf(c.i) + rowOf(c.i)) % 2)).size === 1;
}

export function end(g) {
  if (g.kingTaken != null) return { winner: g.kingTaken, reason: atomic(g) ? 'boom' : 'king' }; // V9, V14
  if (g.mode === 'hill') { const s = [0, 1].find((x) => HILL.includes(kingSq(g.cells, x))); if (s != null) return { winner: s, reason: 'hill' }; }
  if (g.checks) { const s = g.checks.findIndex((n) => n >= 3); if (s >= 0) return { winner: s, reason: 'checks' }; }
  if (g.mode === 'race') { // V17: when White arrives first, Black has one more move to arrive too
    const [w, b] = [0, 1].map((s) => rowOf(kingSq(g.cells, s)) === 0);
    if (w && b) return { winner: null, reason: 'bothHome' };
    if (b) return { winner: 1, reason: 'race' };
    if (w && (g.turn === 0 || !moves(g, 1).some((m) => g.cells[m.from].p === 'K' && rowOf(m.to) === 0))) return { winner: 0, reason: 'race' };
  }
  if (!moves(g, g.turn).length) {
    if (anti(g)) return { winner: g.turn, reason: g.cells.some((c) => c?.s === g.turn) ? 'stuck' : 'lostAll' }; // V13
    if (fog(g)) return { winner: null, reason: 'stalemate' };
    return inCheck(g, g.cells, g.turn) ? { winner: 1 - g.turn, reason: 'mate' } : { winner: null, reason: 'stalemate' };
  }
  if (g.hist.filter((k) => k === g.hist.at(-1)).length >= 3) return { winner: null, reason: 'repeat' };
  if (g.half >= 100) return { winner: null, reason: 'fifty' };
  if (['standard', '960'].includes(g.mode) ? noMaterial(g.cells) : ['atomic', 'three'].includes(g.mode) && g.cells.filter(Boolean).length === 2) return { winner: null, reason: 'material' };
  return null;
}

const NOTE = {
  anti: 'Mất hết quân thì thắng. Ăn được quân thì bắt buộc phải ăn. Vua là quân thường, bị ăn cũng không sao.',
  atomic: 'Ăn quân thì nổ cả 8 ô quanh đó, trừ tốt đứng cạnh. Làm nổ Vua bên kia là thắng. Vua không được ăn quân.',
  hill: 'Đưa Vua vào một trong 4 ô vàng giữa bàn là thắng. Chiếu hết cũng thắng.',
  three: 'Chiếu Vua bên kia đủ 3 lần là thắng. Chiếu hết cũng thắng.',
  race: 'Đưa Vua lên hàng 8 trước là thắng. Không ai được chiếu Vua bên kia. Trắng tới trước thì Đen còn một lượt.',
};

// For the bot: what each way of playing wants besides pieces. sum = piece balance for this side.
export function aim(g, side, sum) {
  if (anti(g)) return -sum;
  const far = (s) => { const k = kingSq(g.cells, s); return k < 0 ? 9 : Math.max(Math.abs(fileOf(k) - 3.5), Math.abs(rowOf(k) - 3.5)); };
  if (g.mode === 'hill') return sum + 0.4 * (far(1 - side) - far(side));
  if (g.checks) return sum + 2.5 * (g.checks[side] ** 2 - g.checks[1 - side] ** 2);
  if (g.mode === 'race') return sum * 0.4 + 2 * (rowOf(kingSq(g.cells, 1 - side)) - rowOf(kingSq(g.cells, side)));
  return sum;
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
    return {
      w: 8, h: 8, grid: 'checker', cells: g.cells.map(cell), last: g.last, check: inCheck(g, g.cells, g.turn) ? kingSq(g.cells, g.turn) : null,
      ...(g.mode === 'hill' && { terrain: g.cells.map((_, i) => (HILL.includes(i) ? 'goal' : null)) }),
      ...(g.mode === 'race' && { terrain: g.cells.map((_, i) => (i < 8 ? 'goal' : null)), noflip: true }),
      ...(g.checks && { sideNames: SIDES.map((x, s) => `${x}, đã chiếu ${g.checks[s]}/3`) }),
      ...(NOTE[g.mode] && { note: NOTE[g.mode] }),
    };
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
