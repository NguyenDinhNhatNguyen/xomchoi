// Ba hàng số, XX31-XX35 in docs/dice-rules.md.
import { fail } from '../fun/util.js';
import { roll, sum, each, byScore } from './lib.js';

export const id = 'qwinto', name = 'Ba hàng số', MIN = 2, MAX = 6;
export const ROWS = { o: 'Cam', y: 'Vàng', v: 'Tím' };
export const KEYS = Object.keys(ROWS);
export const SHEET = { o: 'x x o p o x o p o o o o', y: 'x o o o o o x o p o o x', v: 'o o p o x o o o o p x x' }; // x no field, o round, p pentagon
for (const k of KEYS) SHEET[k] = SHEET[k].split(' ');
export const field = (row, c) => SHEET[row][c] !== undefined && SHEET[row][c] !== 'x';

export function canWrite(card, row, c, n) { // XX33
  if (!field(row, c) || card[row][c] != null) return false;
  const r = card[row];
  for (let i = 0; i < 12; i++) if (r[i] != null && (i < c ? r[i] >= n : r[i] <= n)) return false;
  return KEYS.every((k) => k === row || card[k][c] !== n);
}
export const spots = (card, dice, n) => dice.flatMap((row) => SHEET[row].map((_, c) => c).filter((c) => canWrite(card, row, c, n)).map((c) => ({ row, c })));
const fullRow = (card, k) => SHEET[k].every((x, c) => x === 'x' || card[k][c] != null);
export function total(card) { // XX35
  let s = -5 * card.pen;
  for (const k of KEYS) { const got = card[k].filter((x) => x != null); s += fullRow(card, k) ? got.at(-1) : got.length; }
  for (let c = 0; c < 12; c++) if (KEYS.every((k) => field(k, c) && card[k][c] != null)) s += card[KEYS.find((k) => SHEET[k][c] === 'p')][c];
  return s;
}
export function create(seats) {
  return { seats: [...seats], turn: 0, phase: 'choose', dice: [], faces: {}, again: false, picks: {}, cards: each(seats, () => ({ o: Array(12).fill(null), y: Array(12).fill(null), v: Array(12).fill(null), pen: 0 })), over: false, n: 0 };
}
export const waitingOn = (g) => (g.over ? [] : g.phase === 'write' ? g.seats.filter((u) => !(u in g.picks)) : [g.seats[g.turn]]);
const value = (g) => sum(Object.values(g.faces));
const throwDice = (g, rng) => { g.faces = Object.fromEntries(g.dice.map((k) => [k, roll(1, rng)[0]])); g.n++; };

function settle(g) {
  if (g.phase !== 'write' || waitingOn(g).length) return '';
  const n = value(g), me = g.seats[g.turn], pen = !g.picks[me];
  for (const [u, p] of Object.entries(g.picks)) if (p) g.cards[u][p.row][p.c] = n;
  if (pen) g.cards[me].pen++;
  if (g.seats.some((u) => g.cards[u].pen >= 4 || KEYS.filter((k) => fullRow(g.cards[u], k)).length >= 2)) g.over = true;
  Object.assign(g, { turn: (g.turn + 1) % g.seats.length, phase: 'choose', dice: [], faces: {}, again: false, picks: {} });
  return pen ? `{${me}} không ghi số ${n}, bị phạt 5 điểm` : null;
}
function write(g) {
  g.phase = 'write'; g.picks = {};
  for (const u of g.seats) if (!spots(g.cards[u], g.dice, value(g)).length) g.picks[u] = null;
}
export function apply(g, u, act, rng) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  const k = act?.kind;
  if (g.phase === 'choose') {
    const d = KEYS.filter((x) => act?.dice?.includes?.(x));
    if (k !== 'roll' || !d.length) fail('Chọn ít nhất một viên');
    g.dice = d; throwDice(g, rng); g.phase = 'again';
    return { g, text: null };
  }
  if (g.phase === 'again') { // XX32
    if (!['again', 'ok'].includes(k)) fail('Đổ lại hoặc lấy số này');
    if (k === 'again') { throwDice(g, rng); g.again = true; }
    const n = value(g);
    write(g);
    const s = settle(g);
    return { g, text: `đổ ra ${n}${s ? ', không ghi được, bị phạt 5 điểm' : ''}` };
  }
  if (k === 'pass') g.picks[u] = null;
  else {
    if (k !== 'write' || !g.dice.includes(act.row) || !canWrite(g.cards[u], act.row, act.c, value(g))) fail('Không ghi được vào ô này');
    g.picks[u] = { row: act.row, c: act.c };
  }
  const s = settle(g);
  return { g, text: s || null, by: s ? '' : u };
}
export function timeout(g, rng) {
  const u = g.seats[g.turn];
  if (g.phase === 'choose') return { ...apply(g, u, { kind: 'roll', dice: KEYS }, rng), by: u };
  if (g.phase === 'again') return { ...apply(g, u, { kind: 'ok' }, rng), by: u };
  let r;
  for (const x of waitingOn(g)) r = apply(g, x, { kind: 'pass' }, rng);
  return r;
}
export const end = (g) => (g.over ? byScore(g, each(g.seats, (u) => total(g.cards[u]))) : null);
export const view = (g, u) => ({ turn: g.seats[g.turn], phase: g.phase, dice: g.dice, faces: g.faces, again: g.again, value: value(g), cards: g.cards, chosen: Object.keys(g.picks), mine: u && g.picks[u] ? g.picks[u] : null, n: g.n, seats: g.seats, scores: each(g.seats, (x) => total(g.cards[x])) });
