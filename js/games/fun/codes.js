// Mật lệnh, ML1-ML7 in docs/fun-rules.md. Two teams; each captain alone sees which words are theirs.
import { fail, shuffle, fold } from './util.js';
import { CODEWORDS } from './wordbank.js';
import { ADULT_CODEWORDS } from '../adultwords.js';
export const RULES = [['adult', 'Bộ từ người lớn', false]]; // ML9

export const id = 'codes', name = 'Mật lệnh', MIN = 4, MAX = 12, noBots = true;
export const TEAMS = ['Đỏ', 'Xanh'];
export const roundClock = true;
export const clockKey = (g) => `${g.turnNo}-${g.phase}`;

export function create(seats, opts, rng) {
  const words = shuffle(opts?.rules?.adult ? ADULT_CODEWORDS : CODEWORDS, rng).slice(0, 25);
  const key = shuffle([...Array(9).fill(0), ...Array(8).fill(1), ...Array(7).fill('n'), 'x'], rng); // ML2: 9 Đỏ, 8 Xanh, 7 dân, 1 bom
  const team = Object.fromEntries(seats.map((u, i) => [u, i % 2])); // ML1: seats alternate
  const captain = [seats[0], seats[1]];
  return { seats: [...seats], words, key, open: Array(25).fill(false), team, captain, turn: 0, turnNo: 0, phase: 'clue', clue: null, left: 0, winner: null, why: null };
}
const members = (g, t) => g.seats.filter((u) => g.team[u] === t && u !== g.captain[t]);
export const waitingOn = (g) => (g.winner != null ? [] : g.phase === 'clue' ? [g.captain[g.turn]] : members(g, g.turn));

export const MAX_TURNS = 30;
function pass(g) {
  g.turn = 1 - g.turn; g.turnNo++; g.phase = 'clue'; g.clue = null; g.left = 0;
  if (g.turnNo >= MAX_TURNS && g.winner == null) { const a = remaining(g, 0), b = remaining(g, 1); g.winner = a === b ? 'draw' : a < b ? 0 : 1; g.why = 'hết lượt'; } // ML7
}
const remaining = (g, t) => g.key.filter((k, i) => k === t && !g.open[i]).length;

export function apply(g, u, act) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  if (g.phase === 'clue') {
    const word = String(act?.word ?? '').trim().slice(0, 24), n = Number(act?.n);
    if (act?.kind !== 'clue' || !word || !(Number.isInteger(n) && n >= 1 && n <= 9)) fail('Gõ một từ gợi ý và một số từ 1 đến 9');
    if (g.words.some((w, i) => !g.open[i] && fold(w) === fold(word))) fail('Gợi ý không được trùng chữ trên bàn'); // ML3
    Object.assign(g, { clue: { word, n }, left: n + 1, phase: 'guess' });
    return { g, text: `gợi ý: ${word} ${n}` };
  }
  if (act?.kind === 'stop') { pass(g); return { g, text: 'dừng đoán' }; }
  const i = Number(act?.i);
  if (act?.kind !== 'pick' || !(i >= 0 && i < 25) || g.open[i]) fail('Chọn một ô chưa lật');
  g.open[i] = true;
  const k = g.key[i], t = g.turn;
  let text = `chọn ${g.words[i]}`;
  if (k === 'x') { g.winner = 1 - t; g.why = 'bom'; return { g, text: `${text}: trúng bom!` }; } // ML5
  if (k === t) { g.left--; text += ': đúng'; } else { text += k === 'n' ? ': dân thường' : ': của đội bạn'; pass(g); }
  for (const team of [0, 1]) if (!remaining(g, team)) { g.winner = team; g.why = 'hết chữ'; } // ML6
  if (g.winner == null && g.phase === 'guess' && g.left <= 0) pass(g);
  return { g, text };
}

export function timeout(g) { pass(g); return { g, text: 'hết giờ' }; }

export function end(g) {
  if (g.winner == null) return null;
  if (g.winner === 'draw') return { winners: [...g.seats], losers: [], text: 'Hết lượt, hai đội bằng nhau' };
  const w = g.seats.filter((u) => g.team[u] === g.winner);
  return { winners: w, losers: g.seats.filter((u) => !w.includes(u)), text: g.why === 'bom' ? `Đội ${TEAMS[1 - g.winner]} chọn trúng bom` : g.why === 'hết lượt' ? `Hết lượt, đội ${TEAMS[g.winner]} còn ít chữ hơn` : `Đội ${TEAMS[g.winner]} tìm đủ chữ` };
}

export function view(g, u) {
  const spy = u != null && g.captain.includes(u) && g.winner == null;
  return {
    words: g.words, open: g.open, shown: g.key.map((k, i) => (g.open[i] || g.winner != null || spy ? k : null)),
    team: g.team, captain: g.captain, turn: g.turn, phase: g.phase, clue: g.clue, left: g.left,
    remaining: [remaining(g, 0), remaining(g, 1)],
  };
}
