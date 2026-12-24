// Mâm cỗ Tết, MC1-MC6 in docs/deck-rules.md. Our own dishes: keep one card, pass the rest, three rounds.
export const id = 'feast';
export const name = 'Mâm cỗ Tết';
export const MIN = 2, MAX = 6;
const STAKE = 20, ROUNDS = 3;
// key: [name, icon, copies]
export const DISHES = {
  chung: ['Bánh chưng', '🟩', 15], gio: ['Giò lụa', '🍥', 15], nem: ['Nem rán', '🥟', 15], thit: ['Thịt kho', '🍖', 14],
  dua: ['Dưa hành', '🧅', 14], xoi: ['Xôi gấc', '🍚', 12], mut: ['Mứt Tết', '🍬', 10], lx1: ['Lì xì 1', '🧧', 5], lx2: ['Lì xì 2', '🧧', 5], lx3: ['Lì xì 3', '🧧', 5],
};
const HAND = { 2: 10, 3: 9, 4: 8, 5: 7, 6: 6 };
const GIO = [0, 2, 4, 7];
const MUT = [0, 1, 3, 6, 10, 15];

function shuffle(a, rng) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export function create(seats, opts = {}, rng = Math.random) {
  const deck = shuffle(Object.entries(DISHES).flatMap(([k, [, , n]]) => Array(n).fill(k)), rng);
  const g = { seats: [...seats], deck, round: 0, hands: {}, table: {}, picks: {}, mut: Object.fromEntries(seats.map((u) => [u, 0])), scores: Object.fromEntries(seats.map((u) => [u, 0])), history: [], over: false };
  deal(g);
  return g;
}
function deal(g) {
  g.round++;
  for (const u of g.seats) { g.hands[u] = g.deck.splice(0, HAND[g.seats.length]); g.table[u] = []; }
  g.picks = {};
}
export const waitingOn = (g) => (g.over ? [] : g.seats.filter((u) => g.picks[u] == null));

const count = (cards, k) => cards.filter((c) => c === k).length;
// MC4: the score of one round's table; xôi gấc needs to know who else has any.
export function roundScore(cards, othersXoi) {
  const n = (k) => count(cards, k);
  const nem = n('nem'), thit = n('thit'), xoi = n('xoi');
  return Math.floor(n('chung') / 3) * 10 + (n('gio') >= 4 ? 3 : GIO[n('gio')]) + (nem ? 1 + 3 * (nem - 1) : 0)
    + thit * 2 + Math.min(thit, n('dua')) * 3 + (xoi ? (othersXoi ? 1 : 3) * xoi : 0) + n('lx1') + n('lx2') * 2 + n('lx3') * 3;
}
export const mutScore = (m) => MUT[Math.min(m, 5)];

function closeRound(g) {
  const pts = {};
  for (const u of g.seats) {
    const othersXoi = g.seats.some((x) => x !== u && g.table[x].includes('xoi'));
    pts[u] = roundScore(g.table[u], othersXoi);
    g.scores[u] += pts[u];
    g.mut[u] += count(g.table[u], 'mut');
  }
  g.history.push(pts);
  if (g.round < ROUNDS) return deal(g);
  for (const u of g.seats) g.scores[u] += mutScore(g.mut[u]); // MC5
  g.over = true;
}

export function apply(g, u, act) {
  if (!waitingOn(g).includes(u)) throw new Error('Bạn đã chọn món');
  const i = Number(act?.i);
  if (act?.kind !== 'pick' || !(i >= 0 && i < g.hands[u].length)) throw new Error('Chọn một món');
  g.picks[u] = i;
  if (waitingOn(g).length) return { g, text: null };
  // MC2: everyone shows at once, then hands pass left in rounds 1 and 3, right in round 2.
  for (const x of g.seats) { g.table[x].push(g.hands[x][g.picks[x]]); g.hands[x].splice(g.picks[x], 1); }
  g.picks = {};
  const dir = g.round === 2 ? -1 : 1, n = g.seats.length, old = g.seats.map((x) => g.hands[x]);
  g.seats.forEach((x, k) => { g.hands[x] = old[(k - dir + n) % n]; });
  if (!g.hands[g.seats[0]].length) closeRound(g);
  return { g, text: null };
}

export function timeout(g) {
  let r;
  for (const u of waitingOn(g)) r = apply(g, u, { kind: 'pick', i: 0 });
  return r;
}

export function end(g) {
  if (!g.over) return null;
  const key = (u) => g.scores[u] * 100 + g.mut[u]; // MC6: ties go to more mứt
  const top = Math.max(...g.seats.map(key)), w = g.seats.filter((u) => key(u) === top);
  const share = Math.floor(STAKE / w.length), transfers = [];
  for (const u of g.seats) if (!w.includes(u)) w.forEach((x, i) => transfers.push([u, x, share + (i === 0 ? STAKE - share * w.length : 0)]));
  return { winner: w[0], transfers, text: `${g.scores[w[0]]} điểm` };
}

export function view(g, u) {
  return {
    hand: u && g.hands[u] ? g.hands[u] : null, picked: u ? g.picks[u] ?? null : null,
    table: g.table, mut: g.mut, scores: g.scores, round: g.round, history: g.history,
    totals: g.over ? Object.fromEntries(g.seats.map((x) => [x, `${g.scores[x]} điểm`])) : null,
  };
}
