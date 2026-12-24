// Xì dách kiểu Sòng bài, SB1-SB7 in docs/deck-rules.md: everyone plays their own hands against the machine. Virtual points only.
import { deck, pokerRank, points10 } from './cards.js';
import { total } from './xidach.js';

export const BETS = [10, 50, 100];
const DECKS = 6;
export const natural = (cards) => cards.length === 2 && total(cards) === 21;
const newHand = (cards, bet, x = {}) => ({ cards, bet, done: total(cards) >= 21, ...x });
const spent = (g, u) => g.hands[u].reduce((s, x) => s + x.bet, 0);
export const active = (g, u) => (g.hands[u] ?? []).findIndex((x) => !x.done);

export function create(seats, opts, rng) {
  const g = { casino: true, seats: [...seats], players: [...seats], points: Object.fromEntries(seats.map((u) => [u, opts.points?.[u] ?? 1000])), draw: [], bets: {}, hands: {}, house: [], phase: 'bet', over: false };
  for (let i = 0; i < DECKS; i++) g.draw.push(...deck(rng));
  for (let i = g.draw.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [g.draw[i], g.draw[j]] = [g.draw[j], g.draw[i]]; }
  return g;
}
export const waitingOn = (g) => (g.over ? [] : g.phase === 'bet' ? g.seats.filter((u) => !(u in g.bets)) : g.seats.filter((u) => active(g, u) >= 0));

function finish(g) { // SB5: the machine draws only while somebody still has a hand to beat
  g.over = true;
  if (g.seats.some((u) => g.hands[u].some((x) => total(x.cards) <= 21 && !(natural(x.cards) && !x.split)))) while (total(g.house) < 17) g.house.push(g.draw.pop());
}
function deal(g) {
  for (const u of g.seats) g.hands[u] = [newHand([g.draw.pop(), g.draw.pop()], g.bets[u])];
  g.house = [g.draw.pop(), g.draw.pop()];
  g.phase = 'play';
  if (natural(g.house)) g.over = true; // SB4
  else if (!waitingOn(g).length) finish(g);
}
// SB3: what this player may do with the hand in turn
export function options(g, u) {
  const i = active(g, u);
  if (g.over || g.phase !== 'play' || i < 0) return null;
  const x = g.hands[u][i], room = g.points[u] - spent(g, u) >= x.bet, two = x.cards.length === 2;
  return { hand: i, double: two && room, split: two && room && g.hands[u].length === 1 && points10(x.cards[0]) === points10(x.cards[1]) };
}

export function apply(g0, u, act) {
  const g = structuredClone(g0);
  if (g.over || !g.seats.includes(u)) throw new Error('Ván đã xong');
  if (act?.kind === 'bet') {
    if (g.phase !== 'bet' || u in g.bets) throw new Error('Không cược lúc này');
    if (!BETS.includes(act.amount) || (act.amount > g.points[u] && act.amount !== BETS[0])) throw new Error('Mức cược không hợp lệ');
    g.bets[u] = Math.min(act.amount, g.points[u]);
    if (!waitingOn(g).length) deal(g);
    return { g, text: `cược ${g.bets[u]}` };
  }
  const o = options(g, u);
  if (!o) throw new Error('Chưa tới lượt bạn');
  const x = g.hands[u][o.hand];
  let text;
  if (act?.kind === 'hit') { x.cards.push(g.draw.pop()); x.done = total(x.cards) >= 21; text = 'rút thêm'; }
  else if (act?.kind === 'stand') { x.done = true; text = 'dằn'; }
  else if (act?.kind === 'double' && o.double) { x.bet *= 2; x.cards.push(g.draw.pop()); x.done = true; text = 'gấp đôi cược'; }
  else if (act?.kind === 'split' && o.split) {
    const aces = pokerRank(x.cards[0]) === 14;
    g.hands[u] = x.cards.map((c) => { const y = newHand([c, g.draw.pop()], x.bet, { split: true }); return aces ? { ...y, done: true } : y; });
    text = 'tách đôi';
  } else throw new Error('Không làm được lúc này');
  if (total(x.cards) > 21) text += ', quắc';
  if (!waitingOn(g).length) finish(g);
  return { g, text };
}

export function timeout(g0) { // SB6
  let g = g0;
  for (const u of waitingOn(g0)) while (g.phase === g0.phase && waitingOn(g).includes(u)) g = apply(g, u, g0.phase === 'bet' ? { kind: 'bet', amount: BETS[0] } : { kind: 'stand' }).g;
  return { g, text: g0.phase === 'bet' ? 'hết giờ, máy cược giúp 10' : 'hết giờ, dằn' };
}

export function worth(x, house) { // SB4: what one hand wins or loses
  const t = total(x.cards), d = total(house), mine = natural(x.cards) && !x.split, its = natural(house);
  if (t > 21) return -x.bet;
  if (mine || its) return mine && its ? 0 : mine ? Math.floor(x.bet * 1.5) : -x.bet;
  return d > 21 || t > d ? x.bet : t < d ? -x.bet : 0;
}
export function end(g) {
  if (!g.over) return null;
  const d = total(g.house);
  return { winner: null, deltas: Object.fromEntries(g.seats.map((u) => [u, g.hands[u].reduce((s, x) => s + worth(x, g.house), 0)])), text: `Máy ${natural(g.house) ? 'xì dách' : d > 21 ? `${d} điểm, quắc` : `${d} điểm`}` };
}
const word = (x) => `${total(x.cards)}${total(x.cards) > 21 ? ' quắc' : natural(x.cards) && !x.split ? ' xì dách' : ''}`;
export function view(g, u) {
  return {
    casino: true, phase: g.phase, bets: g.phase === 'bet' ? g.bets : Object.fromEntries(g.seats.map((p) => [p, spent(g, p)])), points: g.points, players: g.players,
    hands: Object.fromEntries(Object.entries(g.hands).map(([p, hs]) => [p, hs.map((x) => ({ cards: x.cards, bet: x.bet, done: x.done, text: word(x) }))])),
    house: g.over ? g.house : g.house.slice(0, 1), houseText: g.over ? word({ cards: g.house }) : null, // the second card stays with the host until the end
    options: u && g.seats.includes(u) ? options(g, u) : null,
  };
}
