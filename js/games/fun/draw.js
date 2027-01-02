// Vẽ đoán, VD1-VD6 in docs/fun-rules.md. One player draws a hidden word, the others type guesses.
import { fail, shuffle, fold, topOf } from './util.js';
import { DRAW, DRAW_THEMES } from './wordbank.js';
import { ADULT_DRAW } from '../adultwords.js';
export const RULES = [['adult', 'Bộ từ người lớn', false]]; // VD7

export const id = 'draw', name = 'Vẽ đoán', MIN = 3, MAX = 12, noBots = true;
export const MODES = [['all', 'Trộn mọi chủ đề'], ['animal', 'Con vật'], ['food', 'Đồ ăn'], ['thing', 'Đồ vật'], ['nature', 'Thiên nhiên và nơi chốn'], ['move', 'Xe cộ'], ['who', 'Người và nhân vật']], modeLabel = 'Chủ đề từ'; // VD8
export const roundClock = true;
export const clockKey = (g) => g.round;
export const SECONDS = [60, 90, 120];
export const MAX_STROKES = 150, MAX_POINTS = 200; // VD3: keeps each saved drawing small
export const COLORS = ['#111111', '#e5484d', '#3e7bfa', '#2fb37a', '#f0b429', '#8a5cf6', '#ffffff'];

// VD9: the group's own words come first, the chosen list fills the gap.
function wordsFor(n, opts, rng) {
  const seen = new Set(), fresh = (w) => { const f = fold(w); return f && w.length <= 40 && !seen.has(f) && seen.add(f); };
  const own = (opts?.questions ?? []).flatMap((l) => l.split(',')).map((w) => w.normalize('NFC').replace(/\s+/g, ' ').trim()).filter(fresh);
  const bank = opts?.rules?.adult ? ADULT_DRAW : DRAW_THEMES[opts?.mode] ?? DRAW;
  return [...shuffle(own, rng), ...shuffle(bank, rng).filter(fresh)].slice(0, n);
}

export function create(seats, opts, rng) {
  return { seats: [...seats], words: wordsFor(seats.length * 2, opts, rng), round: 0, swapped: false, strokes: [], got: [], scores: Object.fromEntries(seats.map((u) => [u, 0])), last: null, misses: [] };
}
const done = (g) => g.round >= g.seats.length;
const drawer = (g) => g.seats[g.round];
const word = (g) => g.words[g.round * 2 + (g.swapped ? 1 : 0)];
export const waitingOn = (g) => (done(g) ? [] : g.seats.filter((u) => u === drawer(g) || !g.got.includes(u)));

function next(g) {
  g.last = { word: word(g), drawer: drawer(g), got: [...g.got] };
  Object.assign(g, { round: g.round + 1, swapped: false, strokes: [], got: [], misses: [] });
}

export function apply(g, u, act) {
  if (done(g)) fail('Ván đã xong');
  const k = act?.kind;
  if (u === drawer(g)) {
    if (k === 'stroke') {
      const pts = Array.isArray(act.pts) ? act.pts.slice(0, MAX_POINTS) : [];
      if (pts.length < 1 || g.strokes.length >= MAX_STROKES || pts.some((p) => !Array.isArray(p) || p.length !== 2 || p.some((x) => !Number.isInteger(x) || x < 0 || x > 1000))) fail('Nét vẽ không hợp lệ');
      g.strokes.push({ c: COLORS[Number(act.c)] ? Number(act.c) : 0, w: [4, 10, 24].includes(act.w) ? act.w : 4, pts });
      return { g, text: null };
    }
    if (k === 'undo') { g.strokes.pop(); return { g, text: null }; }
    if (k === 'clear') { g.strokes = []; return { g, text: null }; }
    if (k === 'swap' && !g.swapped && !g.strokes.length) { g.swapped = true; return { g, text: 'đổi từ khác' }; } // VD2
    if (k === 'skip') { next(g); return { g, text: 'bỏ lượt vẽ' }; }
    fail('Người vẽ không đoán');
  }
  if (k !== 'guess' || g.got.includes(u)) fail('Bạn đã đoán đúng rồi');
  const text = String(act.text ?? '').trim().slice(0, 40);
  if (!text) fail('Gõ từ bạn đoán');
  if (fold(text) !== fold(word(g))) { g.misses = [...g.misses, { u, text }].slice(-8); return { g, text: null }; }
  // VD4: earlier right guesses score more, the drawer scores for each.
  g.scores[u] += Math.max(4, 10 - 2 * g.got.length);
  g.scores[drawer(g)] += 3;
  g.got.push(u);
  if (g.got.length === g.seats.length - 1) next(g);
  return { g, text: 'đoán đúng!' };
}

export function timeout(g) { next(g); return { g, text: 'hết giờ' }; }

export function end(g) {
  if (!done(g)) return null;
  const winners = topOf(g.scores);
  return { winners, losers: g.seats.filter((u) => !winners.includes(u)), text: `${g.scores[winners[0]]} điểm` };
}

export function view(g, u) {
  const live = !done(g), isDrawer = live && u === drawer(g);
  const w = live ? word(g) : '';
  return {
    round: g.round, total: g.seats.length, drawer: live ? drawer(g) : null, strokes: g.strokes, got: g.got, scores: g.scores, last: g.last, misses: g.misses,
    word: isDrawer || (u && g.got.includes(u)) ? w : null, hint: live ? w.split(' ').map((p) => p.length).join(' ') : null, swapped: g.swapped,
  };
}
