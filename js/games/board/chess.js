// Cờ vua, 960, fog of war and five more ways to play, rules V1-V17 in docs/board-rules.md. Pure functions.
// Cell index = row * 8 + file, row 0 is rank 8 (Black's back rank). White (side 0) moves first.
// Move keys are UCI ("e2e4", "e7e8q"); castling is "O-O" or "O-O-O".
export const id = 'chess';
export const name = 'Cờ vua';
export const SIDES = ['Trắng', 'Đen'];
export const MODES = [['standard', 'Cổ điển'], ['960', 'Cờ vua 960'], ['fog', 'Sương mù'],
  ['anti', 'Cờ vua ngược: mất hết quân thì thắng'], ['atomic', 'Cờ vua nổ: ăn quân thì nổ'], ['hill', 'Vua lên đồi: đưa Vua vào giữa bàn'], ['keep', 'Giữ cao điểm: Vua trụ ở giữa 2 lượt, mỗi bên một lá bí mật'], ['three', 'Chiếu ba lần là thắng'], ['race', 'Đua Vua về hàng 8']];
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

// V18-V21 Giữ cao điểm: each side draws one secret card, used once, and using it takes the turn.
export const CARDS = {
  B: ['Tượng hi sinh', 'Một con Tượng của bạn chạy hết một đường chéo. Quân nào trên đường cũng mất, kể cả quân mình, rồi Tượng cũng mất.', 'Chạm Tượng, rồi chạm ô cuối của đường chéo.'],
  R: ['Xe bất tử', 'Chỉ dùng khi bạn còn đúng một Xe. Quân đầu tiên ăn Xe đó sẽ bị diệt, Xe còn nguyên.', 'Bấm nút bên dưới bàn để bật lá.'],
  N: ['Mã ẩn mình', 'Một con Mã đổi chỗ với một Tốt bất kỳ của bạn.', 'Chạm Mã, rồi chạm Tốt muốn đổi chỗ.'],
  // V22 (mình tự đặt): dealt only when the host ticks moreCards.
  P: ['Tốt xung phong', 'Một Tốt tiến thẳng 2 hoặc 3 ô trống, đang đứng ở đâu cũng được. Không ăn quân, không tới hàng cuối.', 'Chạm Tốt, rồi chạm ô muốn tới.'],
  K: ['Vua cưỡi ngựa', 'Vua nhảy một nước như Mã tới ô trống. Không được nhảy vào cao điểm hay ô sát cao điểm.', 'Chạm Vua, rồi chạm ô muốn nhảy tới.'],
  Q: ['Hậu thế thân', 'Vua đổi chỗ với Hậu, kể cả lúc đang bị chiếu. Không dùng được nếu Hậu đang đứng ở cao điểm.', 'Chạm Vua, rồi chạm Hậu.'],
  G: ['Mã phi nước đại', 'Một con Mã nhảy liền hai nước. Ô dừng ở giữa và ô cuối đều phải trống.', 'Chạm Mã, rồi chạm ô cuối.'],
  J: ['Xe vượt rào', 'Một Xe đi thẳng, nhảy qua đúng một quân rồi dừng ở phía sau. Ăn được quân đối thủ, trừ Vua.', 'Chạm Xe, rồi chạm ô muốn tới.'],
};
export const RULES = [['killKing', 'Giữ cao điểm: Tượng hi sinh diệt được cả Vua đối thủ', false], ['moreCards', 'Giữ cao điểm: thêm 5 lá bí mật do Xóm Chơi đặt', false]];
// V12: odds for the stronger player (White) in the standard start: [value, text, White's back row, castling].
export const OPTIONS = [['odds', 'Chấp quân (Trắng bỏ bớt quân)', [['none', 'Không chấp'], ['n', 'Chấp Mã'], ['r', 'Chấp Xe'], ['q', 'Chấp Hậu']]]];
const ODDS = { n: ['R1BQKBNR', 'KQkq'], r: ['1NBQKBNR', 'Kkq'], q: ['RNB1KBNR', 'KQkq'] };
export function create(opts = {}, rng = Math.random) {
  const mode = opts.mode ?? 'standard';
  if (mode === 'race') return parse('8/8/8/8/8/8/krbnNBRK/qrbnNBRQ w - -', { mode }); // V17
  if (mode === 'anti') return parse('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w - -', { mode });
  if (mode === 'keep') {
    const g = parse('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -', { mode });
    return { ...g, cards: [0, 1].map(() => { const pool = opts.rules?.moreCards ? 'BRNPKQGJ' : 'BRN'; return pool[Math.floor(rng() * pool.length)]; }), used: [false, false], held: [0, 0], killKing: !!opts.rules?.killKing };
  }
  const o = ['standard', 'fog'].includes(mode) ? ODDS[opts.opt?.odds] : null;
  if (mode !== '960') return parse(`rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/${o?.[0] ?? 'RNBQKBNR'} w ${o?.[1] ?? 'KQkq'} -`, { mode });
  const b = back960(rng);
  return parse(`${b.toLowerCase()}/pppppppp/8/8/8/8/PPPPPPPP/${b} w KQkq -`, { mode });
}

const posKey = (g) => g.turn + g.cells.map((c) => (c ? (c.s ? c.p.toLowerCase() : c.p) : '.')).join('') + JSON.stringify(g.castle) + g.ep + (g.checks ?? '') + (g.used ? `${g.used}${g.cells.findIndex((c) => c?.sh)}` : '');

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

// V19-V21: what the secret card allows now.
function cardMoves(g, s) {
  const out = [], card = g.cards[s], { cells } = g, mine = (p) => cells.flatMap((c, i) => (c?.s === s && c.p === p ? [i] : []));
  if (card === 'R') { const r = mine('R'); if (r.length === 1) out.push({ card, from: null, to: null, rook: r[0] }); }
  if (card === 'N') for (const from of mine('N')) if (rowOf(from) % 7) for (const to of mine('P')) out.push({ card, from, to }); // a pawn never lands on the first or last row
  if (card === 'B') for (const from of mine('B')) for (const [a, b] of BISHOP) {
    const path = [];
    for (let f = fileOf(from) + a, r = rowOf(from) + b; on(f, r); f += a, r += b) path.push(r * 8 + f);
    if (path.length && !path.some((i) => cells[i]?.p === 'K' && (cells[i].s === s || !g.killKing))) out.push({ card, from, to: path.at(-1), path });
  }
  // V22
  const jump = (i) => KN.map(([a, b]) => [fileOf(i) + a, rowOf(i) + b]).filter(([f, r]) => on(f, r) && !cells[r * 8 + f]).map(([f, r]) => r * 8 + f);
  if (card === 'P') for (const from of mine('P')) for (let n = 1, to = from; n <= 3; n++) {
    to += s === 0 ? -8 : 8;
    if (rowOf(to) % 7 === 0 || cells[to]) break;
    if (n > 1) out.push({ card, from, to });
  }
  if (card === 'K') for (const from of mine('K')) for (const to of jump(from)) if (!HILL.some((h) => touching(h, to))) out.push({ card, from, to });
  if (card === 'Q') for (const from of mine('K')) for (const to of mine('Q')) if (!HILL.includes(to)) out.push({ card, from, to });
  if (card === 'G') for (const from of mine('N')) for (const to of new Set(jump(from).flatMap(jump))) out.push({ card, from, to });
  if (card === 'J') for (const from of mine('R')) for (const [a, b] of ROOK) {
    for (let f = fileOf(from) + a, r = rowOf(from) + b, over = 0; on(f, r); f += a, r += b) {
      const to = r * 8 + f, c = cells[to];
      if (over && (!c || (c.s !== s && c.p !== 'K'))) out.push({ card, from, to, cap: !!c });
      if (c && ++over > 1) break;
    }
  }
  return out;
}

function make(g, m) {
  const cells = [...g.cells];
  if (m.card === 'R') { cells[m.rook] = { ...cells[m.rook], sh: true }; return { cells, taken: null }; }
  if (m.card === 'N' || m.card === 'Q') { [cells[m.from], cells[m.to]] = [cells[m.to], cells[m.from]]; return { cells, taken: null }; }
  if (m.card === 'B') { const dead = m.path.filter((i) => cells[i]); for (const i of [m.from, ...m.path]) cells[i] = null; return { cells, taken: dead.length ? { p: dead.some((i) => g.cells[i].p === 'K') ? 'K' : 'x' } : null, dead: dead.length }; }
  if (cells[m.to]?.sh && m.castle == null) { cells[m.from] = null; const { sh, ...rook } = cells[m.to]; cells[m.to] = rook; return { cells, taken: { p: 'x' }, repelled: true }; } // V20
  const s = cells[m.from].s;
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

const keyOf = (m) => (m.card ? `${m.card}:${m.from == null ? '' : sqName(m.from) + sqName(m.to)}` : m.castle != null ? (m.castle === 0 ? 'O-O' : 'O-O-O') : sqName(m.from) + sqName(m.to) + (m.promo ?? ''));

export const toMove = (g) => (g.kingTaken != null ? [] : [g.turn]);

export function moves(g, side) {
  if (side !== g.turn || g.kingTaken != null) return [];
  let list = pseudo(g, side);
  if (g.cards && !g.used[side]) list = [...list, ...cardMoves(g, side)];
  if (anti(g)) { if (list.some((m) => m.cap)) list = list.filter((m) => m.cap); } // V13
  else if (!fog(g)) list = list.filter((m) => {
    const { cells } = make(g, m);
    if (atomic(g)) { if (kingSq(cells, side) < 0) return false; if (kingSq(cells, 1 - side) < 0) return true; }
    if (g.cards && kingSq(cells, side) < 0) return false; // the king may not run into the shielded rook
    return !inCheck(g, cells, side) && !(g.mode === 'race' && inCheck(g, cells, 1 - side));
  });
  return list.map((m) => ({ ...m, key: keyOf(m), label: m.card === 'R' ? 'Bật Xe bất tử' : m.promo ? PROMO[m.promo] : m.castle != null ? (m.castle === 0 ? 'Nhập thành cánh Vua' : 'Nhập thành cánh Hậu') : undefined }));
}

export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const piece = g.cells[m.from ?? m.rook];
  const { cells, taken, boom, dead, repelled } = make(g, m);
  const castle = g.castle.map((c) => [...c]);
  if (g.cards) for (const s of [0, 1]) for (const w of [0, 1]) if (castle[s][w] != null && (cells[castle[s][w]]?.p !== 'R' || cells[castle[s][w]].s !== s)) castle[s][w] = null;
  if (piece.p === 'K') castle[side] = [null, null];
  for (const s of [0, 1]) for (const w of [0, 1]) if (castle[s][w] === m.from || castle[s][w] === m.to) castle[s][w] = null;
  if (boom) for (const s of [0, 1]) for (const w of [0, 1]) if (castle[s][w] != null && cells[castle[s][w]]?.p !== 'R') castle[s][w] = null;
  const check = !fog(g) && inCheck(g, cells, 1 - side);
  const s = {
    ...g, cells, castle, turn: 1 - side, ep: m.double ? (m.from + m.to) / 2 : null,
    half: piece.p === 'P' || taken ? 0 : g.half + 1, last: { from: m.from ?? m.rook, to: m.castle != null ? m.kTo : m.to ?? m.rook }, lastSide: side,
    kingTaken: atomic(g) ? (kingSq(cells, 1 - side) < 0 ? side : null) : taken?.p === 'K' && !anti(g) ? side : null,
  };
  if (g.checks && check) s.checks = g.checks.map((n, k) => n + (k === side ? 1 : 0)); // V16
  if (g.cards) { // V18: how many turns of the other side each king has stood through
    s.used = g.used.map((x, k) => x || (k === side && !!m.card));
    s.held = g.held.map((n, k) => (!HILL.includes(kingSq(cells, k)) ? 0 : k !== side ? n + 1 : HILL.includes(kingSq(g.cells, k)) ? n : 0));
  }
  s.hist = [...g.hist, posKey(s)];
  const text = m.card ? `dùng lá ${CARDS[m.card][0]}: ${m.card === 'R' ? `Xe ở ${sqName(m.rook)}` : m.card === 'N' ? `Mã ${sqName(m.from)} đổi chỗ với Tốt ${sqName(m.to)}` : m.card === 'Q' ? `Vua ${sqName(m.from)} đổi chỗ với Hậu ${sqName(m.to)}` : m.card !== 'B' ? `${NAME[piece.p]} ${sqName(m.from)}-${sqName(m.to)}${repelled ? ', gặp Xe bất tử nên bị diệt' : ''}` : `Tượng chạy từ ${sqName(m.from)} tới ${sqName(m.to)}, ${dead ? `diệt ${dead} quân` : 'không trúng quân nào'}`}`
    : repelled ? `${NAME[piece.p]} ${sqName(m.from)}-${sqName(m.to)}, gặp Xe bất tử nên bị diệt` : m.castle != null ? m.label : `${NAME[piece.p]} ${sqName(m.from)}-${sqName(m.to)}${m.promo ? ` phong ${PROMO[m.promo]}` : ''}${boom ? `, nổ mất ${boom} quân` : ''}`;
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
  if (g.held) { const s = [0, 1].find((x) => g.held[x] >= 2 && !inCheck(g, g.cells, x)); if (s != null) return { winner: s, reason: 'keep' }; } // V18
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
    if (g.held && !inCheck(g, g.cells, g.turn)) return { winner: 1 - g.turn, reason: 'nomoves' }; // V18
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
  keep: 'Đưa Vua vào 4 ô vàng rồi trụ qua 2 lượt của đối thủ là thắng. Chiếu hết, hoặc làm bên kia hết nước đi, cũng thắng.',
  three: 'Chiếu Vua bên kia đủ 3 lần là thắng. Chiếu hết cũng thắng.',
  race: 'Đưa Vua lên hàng 8 trước là thắng. Không ai được chiếu Vua bên kia. Trắng tới trước thì Đen còn một lượt.',
};

// For the bot: what each way of playing wants besides pieces. sum = piece balance for this side.
export function aim(g, side, sum) {
  if (anti(g)) return -sum;
  const far = (s) => { const k = kingSq(g.cells, s); return k < 0 ? 9 : Math.max(Math.abs(fileOf(k) - 3.5), Math.abs(rowOf(k) - 3.5)); };
  if (g.mode === 'hill') return sum + 0.4 * (far(1 - side) - far(side));
  if (g.held) return sum + 0.25 * (far(1 - side) - far(side)) + 3 * (g.held[side] - g.held[1 - side]);
  if (g.checks) return sum + 2.5 * (g.checks[side] ** 2 - g.checks[1 - side] ** 2);
  if (g.mode === 'race') return sum * 0.4 + 2 * (rowOf(kingSq(g.cells, 1 - side)) - rowOf(kingSq(g.cells, side)));
  return sum;
}

// For the bot: the position without what this side cannot know.
export const known = (g, side) => (g.cards ? { ...g, used: g.used.map((x, k) => x || k !== side) } : g);

// V8: squares a side sees in fog mode: its own pieces and everywhere they can move.
function sight(g, s) {
  const seen = new Set();
  g.cells.forEach((c, i) => { if (c?.s === s) seen.add(i); });
  for (const m of pseudo({ ...g, turn: s }, s)) { seen.add(m.to); if (m.ep) seen.add(m.to + (s === 0 ? 8 : -8)); }
  return seen;
}

export function view(g, side) {
  const cell = (c) => (c ? { t: GLYPH[c.s][c.p], s: c.s, ...(c.sh && { shield: true }) } : null);
  if (!fog(g)) {
    return {
      w: 8, h: 8, grid: 'checker', cells: g.cells.map(cell), last: g.last, check: inCheck(g, g.cells, g.turn) ? kingSq(g.cells, g.turn) : null,
      ...(g.held && { sideNames: SIDES.map((x, s) => `${x}${g.held[s] || HILL.includes(kingSq(g.cells, s)) ? `, giữ cao điểm ${Math.min(2, g.held[s])}/2` : ''}, ${g.used[s] ? 'đã dùng lá' : 'còn lá bí mật'}`),
        ...(side != null && { card: { name: CARDS[g.cards[side]][0], text: CARDS[g.cards[side]][1], how: CARDS[g.cards[side]][2], used: g.used[side] } }) }), // V18: only its owner sees the card
      ...(['hill', 'keep'].includes(g.mode) && { terrain: g.cells.map((_, i) => (HILL.includes(i) ? 'goal' : null)) }),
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
