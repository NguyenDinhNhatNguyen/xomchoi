// Tìm hình chung, rules TH1-TH6 in docs/fun-rules.md. Cards are the lines of the projective plane of order 7.
import { shuffle, fail } from './util.js';

export const id = 'spot', name = 'Tìm hình chung', MIN = 2, MAX = 8;
export const SYMBOLS = ['🐶', '🐱', '🐭', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧',
  '🐦', '🦆', '🦉', '🐴', '🦄', '🐝', '🐛', '🦋', '🐌', '🐞', '🐢', '🐍', '🐙', '🦀', '🐠', '🐬',
  '🐳', '🦈', '🐘', '🦒', '🍎', '🍌', '🍉', '🍇', '🍓', '🥕', '🌽', '🍄', '🌵', '🌻', '🌙', '⭐',
  '☀️', '⚡', '❄️', '🔥', '💧', '🎈', '🎁', '⚽', '🎸'];
export const SECONDS = [30, 20, 45];
export const roundClock = true;
export const realtime = true;
export const MODES = [['classic', 'Lấy lá giữa, nhiều lá nhất thắng'], ['reverse', 'Ngược: bỏ lá của mình ra giữa, hết chồng trước thắng']]; // TH7
// The step counter: deck size in the classic mode, cards still in hands in the reverse mode.
const atOf = (g) => (g.reverse ? Object.values(g.stacks).reduce((n, s) => n + s.length, 0) + Object.values(g.tops).filter(Boolean).length : g.deck.length);
export const clockKey = (g) => atOf(g);

// TH1: 57 cards of 8 symbol numbers each
export function makeDeck() {
  const p = 7, pt = (x, y) => x * p + y, slopeInf = (m) => p * p + m, INF = p * p + p;
  const cards = [];
  for (let m = 0; m < p; m++) for (let b = 0; b < p; b++) cards.push([...Array.from({ length: p }, (_, x) => pt(x, (m * x + b) % p)), slopeInf(m)]);
  for (let c = 0; c < p; c++) cards.push([...Array.from({ length: p }, (_, y) => pt(c, y)), INF]);
  cards.push([...Array.from({ length: p }, (_, m) => slopeInf(m)), INF]);
  return cards;
}
export const common = (a, b) => a.find((s) => b.includes(s));

export function create(seats, opts, rng) {
  const deck = shuffle(makeDeck().map((c) => shuffle(c, rng)), rng);
  if (opts?.mode === 'reverse') { // TH7: deal everything but the middle card
    const mid = deck.pop(), per = Math.floor(deck.length / seats.length);
    const stacks = Object.fromEntries(seats.map((u, k) => [u, deck.slice(k * per, (k + 1) * per)]));
    const tops = Object.fromEntries(seats.map((u) => [u, stacks[u].pop()]));
    return { reverse: true, seats: [...seats], stacks, tops, won: Object.fromEntries(seats.map((u) => [u, 0])), deck: [], mid, locked: [], last: null };
  }
  const tops = Object.fromEntries(seats.map((u) => [u, deck.pop()]));
  return { seats: [...seats], tops, won: Object.fromEntries(seats.map((u) => [u, 0])), deck, mid: deck.pop(), locked: [], last: null };
}

export const waitingOn = (g) => (end(g) ? [] : g.seats.filter((u) => !g.locked.includes(u)));

function nextMid(g) { g.mid = g.deck.length ? g.deck.pop() : null; g.locked = []; }

export function apply(g, u, act) {
  if (act?.kind !== 'tap') fail('Chạm một hình');
  if (Number(act.at) !== atOf(g)) fail('Chậm rồi');
  if (g.locked.includes(u)) fail('Bạn đang bị khóa tới lá sau');
  const s = Number(act.sym);
  if (s !== common(g.tops[u], g.mid)) { g.locked.push(u); g.last = { u, ok: false }; return { g, text: 'chạm sai, bị khóa tới lá sau' }; }
  g.last = { u, ok: true, sym: s };
  if (g.reverse) { g.mid = g.tops[u]; g.tops[u] = g.stacks[u].pop() ?? null; g.won[u]++; g.locked = []; return { g, text: `tìm ra ${SYMBOLS[s]}` }; } // TH7
  g.tops[u] = g.mid; g.won[u]++;
  nextMid(g);
  return { g, text: `tìm ra ${SYMBOLS[s]}` };
}

export function timeout(g) { g.last = null; if (g.reverse) { g.locked = []; return { g, text: 'Không ai tìm ra, mở khóa cho mọi người', by: '' }; } nextMid(g); return { g, text: 'Không ai tìm ra, lật lá mới', by: '' }; }

export function end(g) {
  if (g.reverse) { const w = g.seats.filter((u) => !g.tops[u]); return w.length ? { winners: w, losers: g.seats.filter((u) => !w.includes(u)), text: 'Hết chồng lá trước' } : null; }
  if (g.mid) return null;
  const top = Math.max(...Object.values(g.won)), w = g.seats.filter((u) => g.won[u] === top);
  return { winners: w, losers: g.seats.filter((u) => !w.includes(u)), text: 'Hết lá, lấy nhiều lá nhất thắng' };
}

export const view = (g, u) => ({ reverse: !!g.reverse, mine: g.tops[u] ?? null, mid: g.mid, at: atOf(g), left: g.reverse ? atOf(g) : g.deck.length + (g.mid ? 1 : 0), scores: g.reverse ? Object.fromEntries(g.seats.map((x) => [x, g.stacks[x].length + (g.tops[x] ? 1 : 0)])) : g.won, locked: g.locked.includes(u), last: g.last });
