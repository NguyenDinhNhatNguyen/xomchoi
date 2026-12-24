// Tham thì thâm, TT1-TT7 in docs/fun-rules.md: push-your-luck with number cards. Cards are numbers 0..12 or
// strings: '+2'..'+10' and 'x2' (score), 'freeze' (Ngồi im), 'three' (Bốc thêm 3), 'charm' (Bùa hộ mệnh).
import { shuffle, fail } from './util.js';

export const id = 'greed', name = 'Tham thì thâm', MIN = 3, MAX = 8;
export const GOAL = 200, BONUS = 15;
export const DECK = [0, ...Array.from({ length: 12 }, (_, i) => Array(i + 1).fill(i + 1)).flat(), '+2', '+4', '+6', '+8', '+10', 'x2',
  ...Array(3).fill('freeze'), ...Array(3).fill('three'), ...Array(3).fill('charm')]; // TT1

const isNum = (c) => typeof c === 'number';
export function roundScore(p) { // TT6
  if (p.state === 'bust') return 0;
  const sum = p.cards.reduce((s, c) => s + c, 0) * (p.mods.includes('x2') ? 2 : 1);
  const plus = p.mods.filter((m) => m[0] === '+').reduce((s, m) => s + Number(m.slice(1)), 0);
  return sum + plus + (new Set(p.cards).size >= 7 ? BONUS : 0);
}

const live = (g) => g.seats.filter((u) => g.p[u].state === 'in');

function pop(g, rng) {
  if (!g.deck.length) { g.deck = shuffle(g.discard, rng); g.discard = []; } // TT7
  return g.deck.pop();
}

function startRound(g, rng) {
  for (const u of g.seats) g.p[u] = { cards: [], mods: [], charm: false, state: 'in' };
  g.phase = 'turn';
  g.pending = null;
  g.seven = false;
  for (let k = 0; k < g.seats.length && !g.seven; k++) { // TT2: one card each, actions hit the drawer (TT4)
    const u = g.seats[(g.dealer + k) % g.seats.length];
    if (g.p[u].state === 'in') draw(g, u, true, rng);
  }
  if (g.seven || !live(g).length) return endRound(g, rng);
  g.turn = g.seats.indexOf(live(g).find((u) => g.seats.indexOf(u) >= g.dealer) ?? live(g)[0]);
}

function endRound(g, rng) { // TT5-TT7
  for (const u of g.seats) { g.scores[u] += roundScore(g.p[u]); g.discard.push(...g.p[u].cards, ...g.p[u].mods); }
  g.last = Object.fromEntries(g.seats.map((u) => [u, { ...g.p[u], score: roundScore(g.p[u]) }]));
  if (Math.max(...Object.values(g.scores)) >= GOAL) { g.over = true; return; }
  g.round++;
  g.dealer = (g.dealer + 1) % g.seats.length;
  startRound(g, rng);
}

// Draw one card for u. `self` = action cards hit u itself (deal, forced draws); otherwise the drawer picks a target.
function draw(g, u, self, rng) {
  const p = g.p[u], c = pop(g, rng);
  if (isNum(c)) {
    if (p.cards.includes(c)) { // TT3
      if (p.charm) { p.charm = false; g.discard.push(c, 'charm'); } else { p.state = 'bust'; p.cards.push(c); }
      return;
    }
    p.cards.push(c);
    if (new Set(p.cards).size >= 7) g.seven = true; // TT5
    return;
  }
  if (c[0] === '+' || c === 'x2') { p.mods.push(c); return; }
  if (c === 'charm') {
    if (!p.charm) { p.charm = true; return; }
    const to = live(g).find((x) => x !== u && !g.p[x].charm);
    if (to) g.p[to].charm = true; else g.discard.push(c);
    return;
  }
  if (!self) { g.pending = c; g.phase = 'target'; return; } // TT4
  act(g, u, c, rng);
}

function act(g, who, c, rng) {
  g.discard.push(c);
  if (c === 'freeze') { g.p[who].state = 'stay'; return; }
  for (let k = 0; k < 3 && g.p[who].state === 'in' && !g.seven; k++) draw(g, who, true, rng);
}

function nextTurn(g, rng) {
  if (g.seven || !live(g).length) return endRound(g, rng);
  for (let k = 1; k <= g.seats.length; k++) { const j = (g.turn + k) % g.seats.length; if (g.p[g.seats[j]].state === 'in') { g.turn = j; return; } }
}

export function create(seats, _opts, rng) {
  const g = { seats: [...seats], p: {}, scores: Object.fromEntries(seats.map((u) => [u, 0])), deck: shuffle(DECK, rng), discard: [], dealer: 0, round: 1, turn: 0, over: false, last: null };
  startRound(g, rng);
  return g;
}

export const waitingOn = (g) => (g.over ? [] : [g.seats[g.turn]]);

export function apply(g, u, a, rng) {
  if (waitingOn(g)[0] !== u) fail('Chưa tới lượt bạn');
  const round = g.round;
  if (g.phase === 'target') {
    if (a?.kind !== 'target' || g.p[a.who]?.state !== 'in') fail('Chọn một người còn đang chơi');
    const c = g.pending;
    g.pending = null;
    g.phase = 'turn';
    act(g, a.who, c, rng);
    nextTurn(g, rng);
    return { g, text: `${c === 'freeze' ? 'bắt một người ngồi im' : 'bắt một người bốc thêm 3 lá'}` };
  }
  if (a?.kind === 'stay') { g.p[u].state = 'stay'; nextTurn(g, rng); return { g, text: 'dừng, giữ điểm vòng này' }; }
  if (a?.kind !== 'hit') fail('Rút thêm hoặc dừng');
  draw(g, u, false, rng);
  const bust = g.p[u].state === 'bust';
  if (g.phase !== 'target' && g.round === round) nextTurn(g, rng);
  return { g, text: bust ? 'rút trùng số, nổ!' : g.round !== round || g.over ? 'rút và kết thúc vòng' : 'rút thêm 1 lá' };
}

export function timeout(g, rng) { // TT7
  const u = waitingOn(g)[0];
  return apply(g, u, g.phase === 'target' ? { kind: 'target', who: u } : { kind: 'stay' }, rng);
}

export function end(g) {
  if (!g.over) return null;
  const top = Math.max(...Object.values(g.scores));
  const winners = g.seats.filter((u) => g.scores[u] === top);
  return { winners, losers: g.seats.filter((u) => !winners.includes(u)), text: `Đạt ${GOAL} điểm` };
}

export function view(g) {
  return { p: g.p, scores: g.scores, turn: g.seats[g.turn], phase: g.phase, pending: g.pending, round: g.round, deck: g.deck.length, discard: g.discard, last: g.last };
}
