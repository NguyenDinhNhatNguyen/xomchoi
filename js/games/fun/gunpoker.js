// Poker đạn, PD1-PD7 in docs/fun-rules.md: poker with one card swap (two hole cards and five shared, or five-card draw) where the stake is trap openings, not points.
import { shuffle, fail } from './util.js';
import { newTraps, spring, trapView } from './trap.js';
import { best, cmp } from '../deck/poker.js';

export const id = 'gunpoker', name = 'Poker đạn', MIN = 2, MAX = 6;
export const MAX_STAKE = 6;
export const MODES = [['holdem', '2 lá trên tay, 5 lá trên bàn'], ['draw5', '5 lá trên tay, không có lá bàn']];
const DECK = Array.from({ length: 52 }, (_, i) => i);

const alive = (g) => g.seats.filter((u) => !g.out.includes(u));
const inHand = (g) => alive(g).filter((u) => !g.folded.includes(u));
const done = (g) => alive(g).length <= 1;
// Seats still in the hand, in seat order starting after index i (or at i when `from` is set).
function orderFrom(g, i, from) {
  const out = [];
  for (let k = from ? 0 : 1; k < g.seats.length + (from ? 0 : 1); k++) { const u = g.seats[(i + k) % g.seats.length]; if (inHand(g).includes(u)) out.push(u); }
  return out;
}

function deal(g, rng) { // PD1
  g.deck = shuffle(DECK, rng);
  g.discard = [];
  g.board = [];
  for (const u of g.seats) g.hands[u] = [];
  for (const u of alive(g)) g.hands[u] = g.deck.splice(0, g.holdem ? 2 : 5);
  Object.assign(g, { stake: 1, folded: [], phase: 'bet1' });
  g.toAct = orderFrom(g, g.starter, true);
}

export function create(seats, opts, rng) {
  const g = { holdem: opts?.mode === 'holdem', seats: [...seats], hands: {}, out: [], traps: newTraps(seats, rng), starter: 0, reveal: null };
  deal(g, rng);
  return g;
}
export const waitingOn = (g) => (done(g) ? [] : [g.toAct[0]]);

function open(g, u, times) { // BC2, as many times as the stake; stop when caught
  let n = 0, caught = false;
  while (n < times && !caught) { n++; caught = spring(g.traps, u); }
  if (caught) g.out.push(u);
  return { opens: n, caught, left: g.traps[u].left };
}

function nextRound(g, rng) { // PD6
  if (done(g)) return;
  for (let k = 1; k <= g.seats.length; k++) { const j = (g.starter + k) % g.seats.length; if (!g.out.includes(g.seats[j])) { g.starter = j; break; } }
  deal(g, rng);
}

function showdown(g, rng) { // PD5
  const live = inHand(g);
  const score = Object.fromEntries(live.map((u) => [u, best([...g.hands[u], ...g.board])]));
  const top = live.reduce((t, u) => (!t || cmp(score[u], t) > 0 ? score[u] : t), null);
  const winners = live.filter((u) => cmp(score[u], top) === 0);
  const opened = {};
  for (const u of live) if (!winners.includes(u)) opened[u] = open(g, u, g.stake);
  g.reveal = { board: g.board, hands: Object.fromEntries(live.map((u) => [u, g.hands[u]])), type: Object.fromEntries(live.map((u) => [u, score[u][0]])), winners, opened, stake: g.stake };
  nextRound(g, rng);
}

function take(g, rng) {
  if (!g.deck.length) { g.deck = shuffle(g.discard, rng); g.discard = []; }
  return g.deck.pop();
}
function flip(g, rng, n) { for (let i = 0; i < n; i++) g.board.push(take(g, rng)); }

function advance(g, rng) {
  if (inHand(g).length === 1) { // everyone else folded
    g.reveal = { board: [], hands: {}, type: {}, winners: inHand(g), opened: {}, stake: g.stake };
    return nextRound(g, rng);
  }
  if (g.toAct.length) return;
  if (g.phase === 'bet1') { g.phase = 'draw'; g.toAct = orderFrom(g, g.starter, true); return; }
  if (g.phase === 'draw') { g.phase = 'bet2'; if (g.holdem) flip(g, rng, 3); g.toAct = orderFrom(g, g.starter, true); return; }
  if (g.holdem && g.phase !== 'bet4') { g.phase = g.phase === 'bet2' ? 'bet3' : 'bet4'; flip(g, rng, 1); g.toAct = orderFrom(g, g.starter, true); return; } // PD7
  showdown(g, rng);
}

export function apply(g, u, act, rng) {
  if (waitingOn(g)[0] !== u) fail('Chưa tới lượt bạn');
  const k = act?.kind;
  if (g.phase === 'draw') {
    const drop = act?.drop;
    if (k !== 'draw' || !Array.isArray(drop) || new Set(drop).size !== drop.length || !drop.every((i) => Number.isInteger(i) && i >= 0 && i < g.hands[u].length)) fail(`Chọn 0-${g.hands[u].length} lá để đổi`); // PD3
    for (const i of drop) {
      const old = g.hands[u][i];
      g.hands[u][i] = take(g, rng);
      g.discard.push(old);
    }
    g.toAct.shift();
    advance(g, rng);
    return { g, text: drop.length ? `đổi ${drop.length} lá` : 'giữ nguyên bài' };
  }
  if (k === 'call') { g.toAct.shift(); advance(g, rng); return { g, text: `theo ${g.stake} viên` }; }
  if (k === 'raise') {
    const to = Number(act.to);
    if (!Number.isInteger(to) || to <= g.stake || to > MAX_STAKE) fail(`Tố lên mức cao hơn ${g.stake}, trong khoảng 1-${MAX_STAKE}`);
    g.stake = to;
    g.toAct = orderFrom(g, g.seats.indexOf(u), false).filter((x) => x !== u); // PD2: everyone else answers the raise
    advance(g, rng);
    return { g, text: `tố lên ${to} viên` };
  }
  if (k !== 'fold') fail('Theo, tố hoặc bỏ bài');
  g.folded.push(u);
  g.toAct = g.toAct.filter((x) => x !== u);
  const r = open(g, u, 1); // PD5: a fold costs one opening at once
  advance(g, rng);
  return { g, text: `bỏ bài, bóp cò 1 lần: ${r.caught ? 'trúng đạn' : 'thoát'}` };
}

export function timeout(g, rng) {
  const u = waitingOn(g)[0];
  return apply(g, u, g.phase === 'draw' ? { kind: 'draw', drop: [] } : { kind: 'call' }, rng);
}

export function end(g) {
  if (!done(g)) return null;
  const [w] = alive(g);
  return { winners: [w], losers: g.seats.filter((x) => x !== w), text: 'Người cuối cùng thoát' };
}

export function view(g, u) {
  return {
    holdem: g.holdem, board: g.board, phase: g.phase, turn: waitingOn(g)[0] ?? null, stake: g.stake, hand: u && inHand(g).includes(u) ? g.hands[u] : null,
    counts: Object.fromEntries(g.seats.map((x) => [x, g.hands[x].length])),
    folded: g.folded, traps: trapView(g.traps), out: g.out, reveal: g.reveal,
  };
}
