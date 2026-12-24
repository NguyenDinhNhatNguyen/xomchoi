// Bầu cua tôm cá, BT1-BT5 in docs/deck-rules.md. Everyone bets at once, then the machine rolls 3 dice.
export const id = 'baucua';
export const name = 'Bầu cua tôm cá';
export const MIN = 2, MAX = 10;
export const ANIMALS = [['bau', 'Bầu', '🎃'], ['cua', 'Cua', '🦀'], ['tom', 'Tôm', '🦐'], ['ca', 'Cá', '🐟'], ['ga', 'Gà', '🐓'], ['nai', 'Hươu', '🦌']];
const KEYS = ANIMALS.map(([k]) => k);
const NAME = Object.fromEntries(ANIMALS.map(([k, n]) => [k, n]));

export function create(seats, opts = {}) {
  return { seats: [...seats], points: Object.fromEntries(seats.map((u) => [u, opts.points?.[u] ?? 0])), placed: {}, done: [], dice: null };
}
export const waitingOn = (g) => (g.dice ? [] : g.seats.filter((u) => !g.done.includes(u)));

function roll(g, rng) { g.dice = [0, 1, 2].map(() => KEYS[Math.floor(rng() * 6)]); }

// BT2: one message holds all of a player's bets; together they may not exceed the player's points.
export function apply(g, u, act, rng = Math.random) {
  if (g.dice || !waitingOn(g).includes(u)) throw new Error('Bạn đã đặt xong');
  if (act?.kind !== 'bet' || typeof act.bets !== 'object' || !act.bets) throw new Error('Cược không hợp lệ');
  const bets = {};
  for (const [k, v] of Object.entries(act.bets)) {
    if (!KEYS.includes(k) || !Number.isInteger(v) || v < 0) throw new Error('Cược không hợp lệ');
    if (v) bets[k] = v;
  }
  const sum = Object.values(bets).reduce((a, b) => a + b, 0);
  if (sum > g.points[u]) throw new Error('Không đủ điểm');
  g.placed[u] = bets;
  g.done.push(u);
  if (!waitingOn(g).length) roll(g, rng);
  return { g, text: sum ? `đặt ${Object.entries(bets).map(([k, v]) => `${NAME[k]} ${v}`).join(', ')}` : 'không đặt' };
}

// BT3: whoever has not bet when the clock runs out sits this round out.
export function timeout(g, rng = Math.random) {
  for (const u of waitingOn(g)) g.done.push(u);
  roll(g, rng);
  return { g, text: '' };
}

// BT4: an animal that shows k times pays k times the stake, one that does not show loses the stake.
export const netOf = (bets, dice) => Object.entries(bets ?? {}).reduce((n, [k, v]) => {
  const hits = dice.filter((d) => d === k).length;
  return n + (hits ? v * hits : -v);
}, 0);

// BT5: the table is the bank. Losses go into a pool shared out to the winners by their winnings;
// a short pool pays the winners less, a full one hands the rest back to the losers.
export function end(g) {
  if (!g.dice) return null;
  const net = Object.fromEntries(g.seats.map((u) => [u, netOf(g.placed[u], g.dice)]));
  const W = g.seats.reduce((s, u) => s + Math.max(0, net[u]), 0), L = g.seats.reduce((s, u) => s + Math.max(0, -net[u]), 0);
  const paid = Math.min(W, L), deltas = Object.fromEntries(g.seats.map((u) => [u, 0]));
  if (paid > 0) {
    let pool = 0;
    for (const u of g.seats) if (net[u] < 0) { deltas[u] = -Math.floor((-net[u] * paid) / L); pool -= deltas[u]; }
    let given = 0;
    for (const u of g.seats) if (net[u] > 0) { deltas[u] = Math.floor((net[u] * pool) / W); given += deltas[u]; }
    deltas[g.seats.find((u) => net[u] > 0)] += pool - given; // rounding left over goes to the first winner, so the room's total stays the same
  }
  const best = g.seats.filter((u) => deltas[u] > 0).sort((a, b) => deltas[b] - deltas[a])[0] ?? null;
  return { winner: null, deltas, text: `Ra ${g.dice.map((d) => NAME[d]).join(', ')}${best ? '' : '. Không ai thắng'}` };
}

export function view(g) {
  return {
    placed: g.placed, done: g.done, dice: g.dice, points: g.points,
    totals: g.dice ? Object.fromEntries(g.seats.map((u) => [u, Object.entries(g.placed[u] ?? {}).map(([k, v]) => `${NAME[k]} ${v}`).join(', ') || 'không đặt'])) : null,
  };
}
