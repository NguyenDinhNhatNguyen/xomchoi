// Xì dách, rules XD1-XD12 in docs/deck-rules.md. Pure functions.
import { deck, pokerRank, points10 } from './cards.js';
import * as casino from './casino.js';

export const id = 'xidach';
export const name = 'Xì dách';
export const MIN = 2, MAX = 8;
export const BETS = [10, 50, 100];
export const MODES = [['nha', 'Nhà cái non 15, con non 16'], ['n16', 'Non 16'], ['n15', 'Non 15'], ['may', 'Sòng bài: mọi người đấu với máy']]; // XD10, XD12
const PAY_OVER = 24; // XD12
export const RULES = [['over24', 'Trên 24 điểm phải đền, dù bên kia cũng quắc', true], [ // XD12
  'check', 'Nhà cái được xét bài từng người trước khi lật', false], ['five', 'Mỗi người làm cái 5 ván rồi mới đổi', false]]; // XD11, XD13
export const minFor = (mode) => (mode === 'may' ? 1 : MIN); // SB1
export const rulesFor = (mode) => (mode === 'may' ? [] : RULES); // SB7
const MULT = { xiban: 3, xidach: 2, ngulinh: 2, normal: 1 }; // XD8
const KIND_NAME = { xiban: 'xì bàn', xidach: 'xì dách', ngulinh: 'ngũ linh', normal: '', bust: 'quắc' };
const isAce = (c) => pokerRank(c) === 14;

// XD3: best total, aces 11 or 1.
export function total(cards) {
  let t = cards.reduce((s, c) => s + (isAce(c) ? 1 : points10(c)), 0);
  for (let a = cards.filter(isAce).length; a > 0 && t + 10 <= 21; a--) t += 10;
  return t;
}

// XD4
export function kind(cards) {
  if (cards.length === 2 && cards.every(isAce)) return 'xiban';
  if (cards.length === 2 && cards.some(isAce) && cards.some((c) => points10(c) === 10)) return 'xidach';
  const t = total(cards);
  if (t > 21) return 'bust';
  return cards.length === 5 ? 'ngulinh' : 'normal';
}
const ORDER = { bust: 0, normal: 1, ngulinh: 2, xidach: 3, xiban: 4 };

// XD7: +1 player wins, -1 dealer wins, 0 draw.
// over24 (XD12): a bust over 24 pays even when the other side is bust too.
export function compare(player, dealer, over24 = false) {
  const p = kind(player), d = kind(dealer);
  if (over24 && p === 'bust' && d === 'bust') return (total(dealer) > PAY_OVER) - (total(player) > PAY_OVER);
  if (p === 'bust' && d === 'bust') return total(dealer) > 28 ? 1 : 0;
  if (ORDER[p] !== ORDER[d]) return ORDER[p] > ORDER[d] ? 1 : -1;
  if (p !== 'normal') return 0;
  return Math.sign(total(player) - total(dealer));
}

export function create(seats, opts = {}, rng = Math.random) {
  if (opts.mode === 'may') return casino.create(seats, opts, rng);
  let dealer = seats[(opts.round ?? 0) % seats.length], held = 1; // XD1
  const prev = opts.rules?.five ? opts.prev : null; // XD13
  if (prev?.dealer) {
    if (seats.includes(prev.dealer) && (prev.held ?? 1) < 5) { dealer = prev.dealer; held = (prev.held ?? 1) + 1; }
    else { const i = prev.seats.indexOf(prev.dealer), line = [...prev.seats.slice(i + 1), ...prev.seats.slice(0, i)]; dealer = line.find((u) => seats.includes(u)) ?? seats[0]; }
  }
  const players = [...seats.slice(seats.indexOf(dealer) + 1), ...seats.slice(0, seats.indexOf(dealer))];
  return { seats: [...seats], dealer, held, five: !!opts.rules?.five, players, bets: {}, hands: {}, draw: deck(rng), phase: 'bet', turn: null, done: [], over: false, min: opts.mode === 'n15' ? 15 : 16, house: opts.mode === 'nha', over24: opts.rules?.over24 ?? opts.mode === 'nha', check: !!opts.rules?.check, checked: {} };
}

const special = (cards) => ['xiban', 'xidach'].includes(kind(cards));

function deal(g) {
  for (const u of [...g.players, g.dealer]) g.hands[u] = [g.draw.pop(), g.draw.pop()];
  g.phase = 'play';
  if (special(g.hands[g.dealer])) { g.over = true; return; } // XD5
  g.done = g.players.filter((u) => special(g.hands[u]));
  nextTurn(g);
}
function nextTurn(g) {
  g.turn = g.players.find((u) => !g.done.includes(u)) ?? g.dealer;
}

const minOf = (g, u) => (g.house && u === g.dealer ? 15 : g.min ?? 16);
export const waitingOn = (g) => (g.casino ? casino.waitingOn(g) : g.over ? [] : g.phase === 'bet' ? g.players.filter((u) => !(u in g.bets)) : [g.turn]);

export function apply(g0, u, act) {
  if (g0.casino) return casino.apply(g0, u, act);
  if (g0.over) throw new Error('Ván đã xong');
  const g = structuredClone(g0);
  if (act.kind === 'bet') {
    if (g.phase !== 'bet' || !g.players.includes(u) || u in g.bets) throw new Error('Không cược lúc này');
    if (!BETS.includes(act.amount)) throw new Error('Mức cược không hợp lệ');
    g.bets[u] = act.amount;
    if (g.players.every((x) => x in g.bets)) deal(g);
    return { g, text: `cược ${act.amount}` };
  }
  if (g.phase !== 'play' || g.turn !== u) throw new Error('Chưa tới lượt bạn');
  const hand = g.hands[u];
  if (act.kind === 'hit') {
    if (hand.length >= 5) throw new Error('Đã đủ 5 lá');
    hand.push(g.draw.pop());
    if (hand.length < 5) return { g, text: 'rút thêm' };
  } else if (act.kind === 'check') { // XD11
    if (!g.check || u !== g.dealer) throw new Error('Không được xét bài');
    if (total(hand) < minOf(g, u)) throw new Error(`Dưới ${minOf(g, u)} điểm thì phải rút`);
    if (!g.players.includes(act.target) || g.checked[act.target]) throw new Error('Người này đã được xét');
    g.checked[act.target] = [...hand];
    if (g.players.every((x) => g.checked[x])) g.over = true;
    return { g, text: `xét bài một tay con${g.over ? ', đã xét hết' : ''}` };
  } else if (act.kind === 'stand') {
    if (total(hand) < minOf(g, u)) throw new Error(`Dưới ${minOf(g, u)} điểm thì phải rút`); // XD6, XD10
  } else throw new Error('Không hiểu thao tác này');
  if (u === g.dealer) { g.over = true; return { g, text: act.kind === 'hit' ? 'rút thêm, đủ 5 lá, lật bài' : 'dằn, lật bài' }; }
  g.done.push(u);
  nextTurn(g);
  return { g, text: act.kind === 'hit' ? 'rút thêm, đủ 5 lá' : 'dằn' };
}

// XD2, XD9
export function timeout(g) {
  if (g.casino) return casino.timeout(g);
  if (g.phase === 'bet') return apply(g, waitingOn(g)[0], { kind: 'bet', amount: BETS[0] });
  return apply(g, g.turn, { kind: total(g.hands[g.turn]) < minOf(g, g.turn) ? 'hit' : 'stand' });
}

export function end(g) {
  if (g.casino) return casino.end(g);
  if (!g.over) return null;
  const transfers = [], final = g.hands[g.dealer];
  for (const u of g.players) {
    const d = g.checked?.[u] ?? final; // XD11: a checked player was settled with the dealer's hand at that time
    const r = compare(g.hands[u], d, g.over24);
    if (!r) continue;
    const winnerKind = kind(r > 0 ? g.hands[u] : d);
    const amt = g.bets[u] * (MULT[winnerKind] ?? 1);
    transfers.push(r > 0 ? [g.dealer, u, amt] : [u, g.dealer, amt]);
  }
  const dk = kind(final);
  return { winner: null, transfers, text: `Nhà cái ${total(final)} điểm${KIND_NAME[dk] ? `, ${KIND_NAME[dk]}` : ''}` };
}

export function view(g, u) {
  if (g.casino) return casino.view(g, u);
  const show = g.over;
  return {
    dealer: g.dealer, held: g.five ? g.held : null, phase: g.phase, turn: g.turn, bets: g.bets, min: minOf(g, u), dealerMin: minOf(g, g.dealer), playerMin: g.min ?? 16, over24: !!g.over24, check: !!g.check, checked: Object.keys(g.checked ?? {}), players: g.players,
    hand: u && g.hands[u] ? g.hands[u] : null, total: u && g.hands[u] ? total(g.hands[u]) : null,
    counts: Object.fromEntries(Object.entries(g.hands).map(([x, h]) => [x, h.length])),
    reveal: show ? Object.fromEntries(Object.entries(g.hands).map(([x, h]) => [x, h])) : null,
    totals: show ? Object.fromEntries(Object.entries(g.hands).map(([x, h]) => [x, `${total(h)}${KIND_NAME[kind(h)] ? ' ' + KIND_NAME[kind(h)] : ''}`])) : null,
  };
}
