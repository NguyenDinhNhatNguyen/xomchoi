// Tránh cơ, TC1-TC6 in docs/deck-rules.md. Four players, one hand of 13 tricks, no passing.
import { deck, suit, pokerRank } from './cards.js';

export const id = 'hearts';
export const name = 'Tránh cơ';
export const MIN = 4, MAX = 4;
const STAKE = 20;
export const TWO_CLUBS = 49, QUEEN_SPADES = 36, HEART = 3;
export const penalty = (c) => (suit(c) === HEART ? 1 : c === QUEEN_SPADES ? 13 : 0);

export function create(seats, opts = {}, rng = Math.random) {
  const d = deck(rng), hands = Object.fromEntries(seats.map((u) => [u, []]));
  d.forEach((c, i) => hands[seats[i % 4]].push(c));
  for (const u of seats) hands[u].sort((a, b) => suit(a) - suit(b) || pokerRank(a) - pokerRank(b));
  const lead = seats.findIndex((u) => hands[u].includes(TWO_CLUBS));
  return { seats: [...seats], hands, turn: lead, trick: [], broken: false, taken: Object.fromEntries(seats.map((u) => [u, 0])), tricks: 0, lastTrick: null };
}
export const waitingOn = (g) => (g.tricks === 13 ? [] : [g.seats[g.turn]]);

// TC2-TC3: follow suit if you can; hearts may not lead until broken; the first trick takes no penalty cards if avoidable.
export function legal(g, u) {
  const hand = g.hands[u];
  if (g.tricks === 0 && !g.trick.length) return hand.includes(TWO_CLUBS) ? [TWO_CLUBS] : [];
  if (g.trick.length) {
    const led = suit(g.trick[0].c), follow = hand.filter((c) => suit(c) === led);
    if (follow.length) return follow;
    if (g.tricks === 0) { const safe = hand.filter((c) => !penalty(c)); if (safe.length) return safe; }
    return hand;
  }
  const noHeart = hand.filter((c) => suit(c) !== HEART);
  return g.broken || !noHeart.length ? hand : noHeart;
}

export function apply(g, u, act) {
  if (g.tricks === 13 || u !== g.seats[g.turn]) throw new Error('Chưa tới lượt bạn');
  const c = Number(act?.card);
  if (act?.kind !== 'play' || !legal(g, u).includes(c)) throw new Error('Không đánh được lá này');
  g.hands[u] = g.hands[u].filter((x) => x !== c);
  g.trick.push({ u, c });
  if (suit(c) === HEART) g.broken = true;
  if (g.trick.length < 4) { g.turn = (g.turn + 1) % 4; return { g, text: null }; }
  const led = suit(g.trick[0].c); // TC4: the highest card of the led suit takes the trick
  const win = g.trick.filter((t) => suit(t.c) === led).sort((a, b) => pokerRank(b.c) - pokerRank(a.c))[0];
  const pts = g.trick.reduce((n, t) => n + penalty(t.c), 0);
  g.taken[win.u] += pts;
  g.lastTrick = { cards: g.trick, by: win.u, pts };
  g.trick = [];
  g.tricks++;
  g.turn = g.seats.indexOf(win.u);
  return { g, text: `ăn nước ${g.tricks}${pts ? `, dính ${pts} điểm phạt` : ''}`, by: win.u };
}

export const timeout = (g) => { const u = g.seats[g.turn], l = legal(g, u); return apply(g, u, { kind: 'play', card: l[0] }); };

// TC5: taking all 26 penalty points flips them onto the other three.
export function scores(g) {
  const moon = g.seats.find((u) => g.taken[u] === 26);
  return Object.fromEntries(g.seats.map((u) => [u, moon ? (u === moon ? 0 : 26) : g.taken[u]]));
}

// TC6: fewest penalty points wins; each other player pays 20, split among tied winners.
export function end(g) {
  if (g.tricks < 13) return null;
  const s = scores(g), low = Math.min(...Object.values(s));
  const winners = g.seats.filter((u) => s[u] === low), share = Math.floor(STAKE / winners.length), transfers = [];
  for (const u of g.seats) if (!winners.includes(u)) winners.forEach((w, i) => transfers.push([u, w, share + (i === 0 ? STAKE - share * winners.length : 0)]));
  const moon = g.seats.find((u) => g.taken[u] === 26);
  return { winner: winners[0], transfers, text: moon ? 'ăn trọn cả 26 điểm phạt' : `${low} điểm phạt` };
}

export function view(g, u) {
  const s = g.tricks === 13 ? scores(g) : null;
  return {
    hand: u && g.hands[u] ? g.hands[u] : null, legal: u && g.hands[u] ? legal(g, u) : [],
    trick: g.trick, lastTrick: g.lastTrick, taken: g.taken, counts: Object.fromEntries(g.seats.map((x) => [x, g.hands[x].length])),
    broken: g.broken, tricks: g.tricks, turn: g.seats[g.turn],
    totals: s && Object.fromEntries(g.seats.map((x) => [x, `${s[x]} điểm phạt`])),
  };
}
