// Đào vàng, rules DV1-DV10 in docs/fun-rules.md. A tunnel card is { s: 'NESW' with 1 for an open side, dead }.
import { shuffle, fail } from './util.js';

export const id = 'gold', name = 'Đào vàng', MIN = 3, MAX = 10, ROUNDS = 3;
export const COLS = 9, ROWS = 5, START = [2, 0], GOALS = [[0, 8], [2, 8], [4, 8]];
export const SECONDS = [60, 45, 90];
const PATHS = [['0101', 5], ['1010', 4], ['1111', 6], ['1101', 4], ['1110', 4], ['0110', 4], ['0011', 4]];
const DEAD = ['1111', '0101', '1010', '1101', '1110', '0110', '0011', '0100', '0010'];
const ACTIONS = [['break', 6], ['fix', 6], ['peek', 4], ['collapse', 3]];
const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]]; // N E S W
export const saboteurs = (n) => (n <= 4 ? 1 : n <= 6 ? 2 : n <= 9 ? 3 : 4); // DV1
const handSize = (n) => (n <= 5 ? 6 : n <= 7 ? 5 : 4); // DV3
export const flip = (s) => s[2] + s[3] + s[0] + s[1];
const key = (r, c) => r * COLS + c;
const goalAt = (r, c) => GOALS.findIndex(([a, b]) => a === r && b === c);

export function makeDeck(rng) {
  const d = [];
  for (const [s, n] of PATHS) for (let k = 0; k < n; k++) d.push({ t: 'path', s, dead: false });
  for (const s of DEAD) d.push({ t: 'path', s, dead: true });
  for (const [t, n] of ACTIONS) for (let k = 0; k < n; k++) d.push({ t });
  return shuffle(d, rng);
}

function newRound(g, rng) {
  const n = g.seats.length, bad = new Set(shuffle([...g.seats], rng).slice(0, saboteurs(n)));
  const deck = makeDeck(rng), hs = handSize(n);
  const board = Array(ROWS * COLS).fill(null);
  board[key(...START)] = { s: '1111', dead: false, start: true };
  Object.assign(g, {
    role: Object.fromEntries(g.seats.map((u) => [u, bad.has(u) ? 'bad' : 'miner'])),
    hands: Object.fromEntries(g.seats.map((u) => [u, deck.splice(0, hs)])),
    deck, board, gold: Math.floor(rng() * 3), revealed: [false, false, false], peeks: Object.fromEntries(g.seats.map((u) => [u, []])),
    broken: Object.fromEntries(g.seats.map((u) => [u, false])), suspect: Object.fromEntries(g.seats.map((u) => [u, 0])),
    turn: (g.round - 1) % n,
  });
}

export function create(seats, _opts, rng) {
  const g = { seats: [...seats], round: 1, scores: Object.fromEntries(seats.map((u) => [u, 0])), result: null, done: false };
  newRound(g, rng);
  return g;
}

const at = (g, r, c) => (r < 0 || c < 0 || r >= ROWS || c >= COLS ? null : g.board[key(r, c)]);
// cells reachable from the start; dead cards are reached but not passed through
export function reach(g) {
  const seen = new Set([key(...START)]), q = [START];
  while (q.length) {
    const [r, c] = q.shift(), cell = at(g, r, c);
    if (cell.dead) continue;
    DIRS.forEach(([dr, dc], d) => {
      const nb = at(g, r + dr, c + dc);
      if (cell.s[d] !== '1' || !nb || nb.s[(d + 2) % 4] !== '1' || seen.has(key(r + dr, c + dc))) return;
      seen.add(key(r + dr, c + dc)); q.push([r + dr, c + dc]);
    });
  }
  return seen;
}

// DV5
export function canPlace(g, r, c, s) {
  if (r < 0 || c < 0 || r >= ROWS || c >= COLS || at(g, r, c) || goalAt(r, c) >= 0) return false;
  const live = reach(g);
  let linked = false;
  for (const [d, [dr, dc]] of DIRS.entries()) {
    const nb = at(g, r + dr, c + dc);
    if (!nb) continue;
    if (nb.s[(d + 2) % 4] !== s[d]) return false;
    if (s[d] === '1' && live.has(key(r + dr, c + dc)) && !nb.dead) linked = true;
  }
  return linked;
}
export function placements(g, card) {
  const out = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) for (const f of [false, true]) {
    const s = f ? flip(card.s) : card.s;
    if (f && s === card.s) continue;
    if (canPlace(g, r, c, s)) out.push({ r, c, flip: f });
  }
  return out;
}

// DV7: open any goal the live tunnel now touches
function checkGoals(g) {
  for (let again = true; again;) {
    again = false;
    const live = reach(g);
    GOALS.forEach(([r, c], i) => {
      if (g.revealed[i]) return;
      const touch = DIRS.some(([dr, dc], d) => {
        const nb = at(g, r + dr, c + dc);
        return nb && !nb.dead && live.has(key(r + dr, c + dc)) && nb.s[(d + 2) % 4] === '1';
      });
      if (!touch) return;
      g.revealed[i] = true;
      g.board[key(r, c)] = { s: '1111', dead: false, goal: true, gold: i === g.gold };
      if (i !== g.gold) again = true;
    });
  }
  return g.revealed[g.gold];
}

function endRound(g, minersWin, rng) {
  const win = minersWin ? 'miner' : 'bad';
  for (const u of g.seats) if (g.role[u] === win) g.scores[u] += minersWin ? 2 : 3; // DV9
  g.result = { round: g.round, minersWin, roles: { ...g.role }, gold: g.gold };
  if (g.round >= ROUNDS) { g.done = true; return; }
  g.round++;
  newRound(g, rng);
}

const cur = (g) => g.seats[g.turn];
export const waitingOn = (g) => (g.done ? [] : [cur(g)]);

function nextTurn(g, rng) {
  const n = g.seats.length;
  for (let k = 1; k <= n; k++) {
    const t = (g.turn + k) % n;
    if (g.hands[g.seats[t]].length) { g.turn = t; return; }
  }
  endRound(g, false, rng); // DV8
}

export function apply(g, u, act, rng) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  const hand = g.hands[u], i = Number(act?.i), card = hand[i];
  if (!card) fail('Chọn một lá trên tay');
  let text;
  if (act.kind === 'discard') text = 'bỏ một lá';
  else if (act.kind === 'path' && card.t === 'path') {
    if (g.broken[u]) fail('Cuốc đang gãy, chưa đào được');
    const r = Number(act.r), c = Number(act.c), s = act.flip ? flip(card.s) : card.s;
    if (!canPlace(g, r, c, s)) fail('Không đặt lá ở đó được');
    g.board[key(r, c)] = { s, dead: card.dead };
    if (card.dead) g.suspect[u]++;
    text = 'đào một đoạn hầm';
  } else if ((act.kind === 'break' || act.kind === 'fix') && card.t === act.kind) {
    const v = act.target;
    if (!g.seats.includes(v)) fail('Chọn một người');
    if (act.kind === 'break' && (g.broken[v] || v === u)) fail('Không làm gãy cuốc người này được');
    if (act.kind === 'fix' && !g.broken[v]) fail('Cuốc người này không gãy');
    g.broken[v] = act.kind === 'break';
    text = act.kind === 'break' ? 'làm gãy cuốc của một người' : 'sửa cuốc cho một người';
  } else if (act.kind === 'peek' && card.t === 'peek') {
    const k = Number(act.goal);
    if (!(k >= 0 && k < 3) || g.revealed[k]) fail('Chọn một ô đích còn úp');
    g.peeks[u].push({ goal: k, gold: k === g.gold });
    text = 'soi một ô đích';
  } else if (act.kind === 'collapse' && card.t === 'collapse') {
    const r = Number(act.r), c = Number(act.c), cell = at(g, r, c);
    if (!cell || cell.start || cell.goal) fail('Chọn một đoạn hầm để làm sập');
    g.board[key(r, c)] = null;
    g.suspect[u]++;
    text = 'làm sập một đoạn hầm';
  } else fail('Lá này không dùng vậy được');
  hand.splice(i, 1);
  if (g.deck.length) hand.push(g.deck.shift());
  const round = g.round;
  if (act.kind === 'path' && checkGoals(g)) { endRound(g, true, rng); return { g, text: `${text}, tới vàng! Thợ đào thắng vòng ${round}` }; }
  nextTurn(g, rng);
  if (g.round !== round || g.done) text += `. Hết bài, kẻ phá ngầm thắng vòng ${round}`;
  return { g, text };
}

export const timeout = (g, rng) => apply(g, cur(g), { kind: 'discard', i: 0 }, rng); // DV10

export function end(g) {
  if (!g.done) return null;
  const top = Math.max(...Object.values(g.scores)), w = g.seats.filter((u) => g.scores[u] === top);
  return { winners: w, losers: g.seats.filter((u) => !w.includes(u)), text: `Sau ${ROUNDS} vòng, nhiều điểm nhất thắng` };
}

export const view = (g, u) => ({
  board: g.board, revealed: g.revealed, peeks: g.peeks[u] ?? [], role: g.role[u] ?? null, hand: g.hands[u] ?? null,
  broken: g.broken, suspect: g.suspect, counts: Object.fromEntries(g.seats.map((v) => [v, g.hands[v].length])), deck: g.deck.length,
  turn: cur(g), round: g.round, scores: g.scores, result: g.result, seats: g.seats,
});
