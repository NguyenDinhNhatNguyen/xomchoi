// Cờ tướng Nhật (shogi), rules N1-N7 in docs/board-rules.md. Pure functions.
// Cell index = y * N + x; x = 0 is file N, y = 0 is rank a (Gote's side). Sente (side 0) moves first, upwards.
// N is 9, or 5 for the small board (N8). It is read from the position at every entry point.
// Move keys are USI: "7g7f", "8h2b+", "P*5e". A drop's `from` is "h:P" so the UI can select a piece in hand.
import { JP_NUM } from './coords.js';
export const id = 'shogi';
export const name = 'Cờ tướng Nhật';
export const SIDES = ['Tiên', 'Hậu'];
export const CHAR = { K: ['王', '玉'], R: '飛', B: '角', G: '金', S: '銀', N: '桂', L: '香', P: '歩' };
export const PRO = { R: '龍', B: '馬', S: '全', N: '圭', L: '杏', P: 'と' };
export const NAME = { K: 'Vua', R: 'Xe', B: 'Tượng', G: 'Kim', S: 'Ngân', N: 'Mã', L: 'Hương', P: 'Tốt' };
const HAND_ORDER = 'RBGSNLP';
const RANKS = 'abcdefghi';

// shortcut: module-wide board size set by use() at each exported entry; fine while calls are synchronous.
let N = 9;
const use = (cells) => { N = Math.round(Math.sqrt(cells.length)); };
const sqName = (i) => `${N - (i % N)}${RANKS[Math.floor(i / N)]}`;
const on = (x, y) => x >= 0 && x < N && y >= 0 && y < N;

export function parse(sfen) {
  const [board, turn, hand = '-'] = sfen.trim().split(/\s+/);
  const cells = [];
  let pro = false;
  for (const ch of board.replace(/\//g, '')) {
    if (ch === '+') { pro = true; continue; }
    if (/\d/.test(ch)) cells.push(...Array(+ch).fill(null));
    else cells.push({ s: ch === ch.toUpperCase() ? 0 : 1, p: ch.toUpperCase(), pro });
    pro = false;
  }
  const hands = [{}, {}];
  if (hand !== '-') for (const [, n, ch] of hand.matchAll(/(\d*)([A-Za-z])/g)) {
    const s = ch === ch.toUpperCase() ? 0 : 1;
    hands[s][ch.toUpperCase()] = (hands[s][ch.toUpperCase()] ?? 0) + (n ? +n : 1);
  }
  use(cells);
  const g = { cells, hands, turn: turn === 'w' ? 1 : 0, ply: 0, last: null, hist: [] };
  g.hist.push({ key: posKey(g) });
  return g;
}

export const MODES = [['standard', 'Bàn chuẩn 9x9'], ['mini', 'Bàn nhỏ 5x5 cho người mới']];
export const create = (opts) => parse(opts?.mode === 'mini' ? 'rbsgk/4p/5/P4/KGSBR b - 1' : 'lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b - 1'); // N8

const posKey = (g) => g.turn + g.cells.map((c) => (c ? (c.pro ? '+' : '') + (c.s ? c.p.toLowerCase() : c.p) : '.')).join('') + JSON.stringify(g.hands);

// Steps written for Sente (forward is y - 1); Gote flips dy.
const GOLD = [[0, -1], [-1, -1], [1, -1], [-1, 0], [1, 0], [0, 1]];
const KING = [[0, -1], [-1, -1], [1, -1], [-1, 0], [1, 0], [0, 1], [-1, 1], [1, 1]];
const ORTH = [[0, -1], [0, 1], [-1, 0], [1, 0]];
const DIAG = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
function pattern(c) {
  if (c.pro && 'SNLP'.includes(c.p)) return { step: GOLD };
  switch (c.p) {
    case 'K': return { step: KING };
    case 'G': return { step: GOLD };
    case 'S': return { step: [[0, -1], [-1, -1], [1, -1], [-1, 1], [1, 1]] };
    case 'N': return { step: [[-1, -2], [1, -2]] };
    case 'L': return { slide: [[0, -1]] };
    case 'P': return { step: [[0, -1]] };
    case 'R': return { slide: ORTH, step: c.pro ? DIAG : [] };
    case 'B': return { slide: DIAG, step: c.pro ? ORTH : [] };
  }
}

const ZONE = () => (N === 5 ? 1 : 3); // N8: one row on the small board
const zone = (s, y) => (s === 0 ? y < ZONE() : y >= N - ZONE());
// Rows from which a piece would have no move left (N2, N4).
const dead = (s, p, y) => { const r = s === 0 ? y : N - 1 - y; return (p === 'P' || p === 'L') ? r === 0 : p === 'N' ? r <= 1 : false; };

function boardMoves(cells, s) {
  const out = [];
  cells.forEach((c, i) => {
    if (!c || c.s !== s) return;
    const x = i % N, y = Math.floor(i / N), f = s === 0 ? 1 : -1;
    const add = (to) => {
      const ty = Math.floor(to / N);
      const can = !c.pro && c.p !== 'K' && c.p !== 'G' && (zone(s, y) || zone(s, ty));
      if (can) out.push({ from: i, to, promo: true });
      if (!dead(s, c.p, ty) || c.pro) out.push({ from: i, to, promo: false, choice: can });
    };
    const pat = pattern(c);
    for (const [dx, dy] of pat.step ?? []) {
      const nx = x + dx, ny = y + dy * f;
      if (on(nx, ny) && cells[ny * N + nx]?.s !== s) add(ny * N + nx);
    }
    for (const [dx, dy] of pat.slide ?? []) {
      for (let nx = x + dx, ny = y + dy * f; on(nx, ny); nx += dx, ny += dy * f) {
        const t = cells[ny * N + nx];
        if (t?.s === s) break;
        add(ny * N + nx);
        if (t) break;
      }
    }
  });
  return out;
}

const kingSq = (cells, s) => cells.findIndex((c) => c?.p === 'K' && c.s === s);
const attacked = (cells, sq, by) => boardMoves(cells, by).some((m) => m.to === sq);
export const inCheck = (cells, s) => { use(cells); const k = kingSq(cells, s); return k < 0 || attacked(cells, k, 1 - s); };

function make(g, s, m) {
  const cells = [...g.cells], hands = g.hands.map((h) => ({ ...h }));
  let taken = null;
  if (m.drop) {
    cells[m.to] = { s, p: m.drop, pro: false };
    if (!--hands[s][m.drop]) delete hands[s][m.drop];
  } else {
    taken = cells[m.to];
    if (taken) hands[s][taken.p] = (hands[s][taken.p] ?? 0) + 1; // N3: back to base rank
    const c = cells[m.from];
    cells[m.to] = { ...c, pro: c.pro || m.promo };
    cells[m.from] = null;
  }
  return { cells, hands, taken };
}

function legal(g, s, noDropMateCheck = false) {
  const list = boardMoves(g.cells, s);
  const pawnFiles = new Set(g.cells.map((c, i) => (c?.s === s && c.p === 'P' && !c.pro ? i % N : -1)));
  for (const p of HAND_ORDER) {
    if (!g.hands[s][p]) continue;
    g.cells.forEach((c, i) => {
      if (c || dead(s, p, Math.floor(i / N))) return;
      if (p === 'P' && pawnFiles.has(i % N)) return; // N4: two pawns on a file
      list.push({ from: `h:${p}`, to: i, drop: p });
    });
  }
  return list.filter((m) => {
    const after = make(g, s, m);
    if (inCheck(after.cells, s)) return false;
    if (m.drop === 'P' && !noDropMateCheck && inCheck(after.cells, 1 - s)) { // N4: no mate by pawn drop
      const next = { ...g, cells: after.cells, hands: after.hands, turn: 1 - s };
      if (!legal(next, 1 - s, true).length) return false;
    }
    return true;
  });
}

const keyOf = (m) => (m.drop ? `${m.drop}*${sqName(m.to)}` : sqName(m.from) + sqName(m.to) + (m.promo ? '+' : ''));

export const toMove = (g) => [g.turn];

export function moves(g, side) {
  use(g.cells);
  if (side !== g.turn) return [];
  return legal(g, side).map((m) => ({
    from: m.from, to: m.to, cap: !m.drop && !!g.cells[m.to], key: keyOf(m),
    label: m.promo ? 'Phong cấp' : m.choice ? 'Giữ nguyên' : undefined,
  }));
}

export function apply(g, side, key) {
  use(g.cells);
  const m = legal(g, side).find((x) => keyOf(x) === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const piece = m.drop ? { p: m.drop } : g.cells[m.from];
  const { cells, hands, taken } = make(g, side, m);
  const s = { ...g, cells, hands, turn: 1 - side, ply: g.ply + 1, last: { from: m.drop ? null : m.from, to: m.to } };
  const check = inCheck(cells, 1 - side);
  s.hist = [...g.hist, { key: posKey(s), side, check }];
  const at = (i) => `${N - (i % N)}${JP_NUM[Math.floor(i / N)]}`; // as printed on the board
  const text = m.drop ? `thả ${NAME[m.drop]} xuống ${at(m.to)}` : `${NAME[piece.p]} ${at(m.from)} → ${at(m.to)}${m.promo ? ' phong cấp' : ''}`;
  return { g: s, cap: !!taken, check, text };
}

export function end(g) {
  use(g.cells);
  if (!legal(g, g.turn).length) return { winner: 1 - g.turn, reason: 'mate' }; // N5
  const now = g.hist.at(-1).key;
  if (g.hist.filter((e) => e.key === now).length >= 4) { // N6
    const first = g.hist.findIndex((e) => e.key === now);
    const plies = g.hist.slice(first + 1);
    const always = [0, 1].map((s) => plies.filter((e) => e.side === s).every((e) => e.check));
    if (always[0] !== always[1]) return { winner: always[0] ? 1 : 0, reason: 'perpetual' };
    return { winner: null, reason: 'repeat' };
  }
  if (g.ply >= 400) return { winner: null, reason: 'long' }; // N7
  return null;
}

const glyph = (c) => (c.p === 'K' ? CHAR.K[c.s] : c.pro ? PRO[c.p] : CHAR[c.p]);

export function view(g) {
  use(g.cells);
  const k = kingSq(g.cells, g.turn);
  return {
    w: N, h: N, grid: 'squares',
    cells: g.cells.map((c) => (c ? { t: glyph(c), s: c.s, pro: c.pro || undefined } : null)),
    last: g.last, check: k >= 0 && inCheck(g.cells, g.turn) ? k : null,
    hands: [0, 1].map((s) => HAND_ORDER.split('').filter((p) => g.hands[s][p]).map((p) => ({ key: `h:${p}`, t: CHAR[p], n: g.hands[s][p], name: NAME[p] }))),
  };
}
