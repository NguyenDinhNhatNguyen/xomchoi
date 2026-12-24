// Phỏm, PH1-PH8 in docs/deck-rules.md. Pure functions; the shared engine adds the clock and the points.
import { deck, rank, suit, pokerRank, label } from './cards.js';

export const id = 'phom', name = 'Phỏm', MIN = 2, MAX = 4;
const DROPS = 4;
export const value = (c) => (pokerRank(c) === 14 ? 1 : pokerRank(c));
const sum = (cs) => cs.reduce((s, c) => s + value(c), 0);

// PH2
export function isMeld(cs) {
  if (cs.length < 3) return false;
  if (cs.every((c) => rank(c) === rank(cs[0]))) return true;
  const vs = cs.map(value).sort((a, b) => a - b);
  return cs.every((c) => suit(c) === suit(cs[0])) && vs.every((v, i) => !i || v === vs[i - 1] + 1);
}
function meldsIn(cards) {
  const out = [];
  for (const r of new Set(cards.map(rank))) {
    const same = cards.filter((c) => rank(c) === r);
    if (same.length >= 3) out.push(same);
    if (same.length === 4) for (const c of same) out.push(same.filter((x) => x !== c));
  }
  for (let s = 0; s < 4; s++) {
    const row = cards.filter((c) => suit(c) === s).sort((a, b) => value(a) - value(b));
    for (let i = 0; i < row.length; i++) for (let j = i + 3; j <= row.length && value(row[j - 1]) - value(row[i]) === j - 1 - i; j++) out.push(row.slice(i, j));
  }
  return out;
}
// The melds that leave the fewest points, with every eaten card in a meld of its own (PH3). null when that cannot be done.
export function arrange(cards, eaten = []) {
  const all = meldsIn(cards).filter((m) => m.filter((c) => eaten.includes(c)).length <= 1);
  let best = null;
  (function go(from, used, melds) {
    if (eaten.every((c) => used.includes(c))) {
      const rest = cards.filter((c) => !used.includes(c)), pts = sum(rest);
      if (!best || pts < best.pts || (pts === best.pts && rest.length < best.rest.length)) best = { melds, rest, pts };
    }
    for (let i = from; i < all.length; i++) if (!all[i].some((c) => used.includes(c))) go(i + 1, [...used, ...all[i]], [...melds, all[i]]);
  })(0, [], []);
  return best;
}
// PH6: nine cards in melds, one spare allowed.
const isFull = (hand, eaten) => !arrange(hand, eaten)?.rest.length || hand.some((c) => !eaten.includes(c) && arrange(hand.filter((x) => x !== c), eaten)?.rest.length === 0);
const sorted = (cs) => [...cs].sort((a, b) => value(a) - value(b) || a - b);

export function create(seats, opts = {}, rng = Math.random) {
  const d = opts.deck ? [...opts.deck] : deck(rng), first = seats.includes(opts.first) ? opts.first : seats[Math.floor(rng() * seats.length)];
  const hands = opts.hands ? structuredClone(opts.hands) : Object.fromEntries(seats.map((u) => [u, sorted(d.splice(0, u === first ? 10 : 9))]));
  const each = (f) => Object.fromEntries(seats.map((u) => [u, f()]));
  const g = { seats: [...seats], hands, draw: d, turn: first, phase: 'drop', last: null, eaten: each(() => []), discards: each(() => []), drops: each(() => 0), eats: [], laid: {}, full: null, over: false };
  if (isFull(hands[first], [])) { g.full = first; g.over = true; }
  return g;
}

export const waitingOn = (g) => (g.over ? [] : [g.turn]);
const canEat = (g, u) => !!g.last && !!arrange([...g.hands[u], g.last.c], [...g.eaten[u], g.last.c]);
const canDrop = (g, u) => g.hands[u].filter((c) => !g.eaten[u].includes(c) && arrange(g.hands[u].filter((x) => x !== c), g.eaten[u]));

function lay(g, u) { // PH4
  const { melds, rest } = arrange(g.hands[u], g.eaten[u]);
  const left = [...rest], sent = [];
  if (melds.length) {
    const tables = [...Object.values(g.laid).flatMap((l) => l.melds), ...melds];
    for (let again = true; again;) {
      again = false;
      for (const c of [...left]) { const m = tables.find((x) => isMeld([...x, c])); if (m) { m.push(c); left.splice(left.indexOf(c), 1); sent.push(c); again = true; } }
    }
  }
  g.laid[u] = { melds, rest: left, sent, pts: sum(left), mom: !melds.length, order: Object.keys(g.laid).length };
}

export function apply(g0, u, act) {
  if (waitingOn(g0)[0] !== u) throw new Error('Chưa tới lượt bạn');
  const g = structuredClone(g0);
  if (g.phase === 'take') {
    let text;
    if (act.kind === 'eat') { // PH3, PH7
      if (!canEat(g, u)) throw new Error('Lá này không ghép thành phỏm được');
      const { c, by } = g.last;
      g.eats.push([by, u, g.drops[by] >= DROPS]);
      g.discards[by].pop();
      g.eaten[u].push(c);
      g.hands[u] = sorted([...g.hands[u], c]);
      text = `ăn lá ${label(c)}${g.drops[by] >= DROPS ? ' chốt' : ''}`;
    } else if (act.kind === 'draw') { g.hands[u] = sorted([...g.hands[u], g.draw.pop()]); text = 'bốc một lá'; } else throw new Error('Ăn hoặc bốc');
    g.phase = 'drop';
    if (isFull(g.hands[u], g.eaten[u])) { g.full = u; g.over = true; text += ', ù!'; }
    return { g, text };
  }
  if (act.kind !== 'drop' || !canDrop(g, u).includes(act.c)) throw new Error('Không đánh được lá này');
  g.hands[u] = g.hands[u].filter((c) => c !== act.c);
  g.discards[u].push(act.c);
  g.last = { c: act.c, by: u };
  let text = `đánh ${label(act.c)}`;
  if (++g.drops[u] === DROPS) { lay(g, u); text += g.laid[u].mom ? ', móm' : `, hạ phỏm còn ${g.laid[u].pts} điểm`; }
  g.turn = g.seats[(g.seats.indexOf(u) + 1) % g.seats.length];
  g.phase = 'take';
  if (g.seats.every((x) => g.laid[x])) g.over = true;
  return { g, text };
}

export function timeout(g) { // PH8
  const u = g.turn;
  if (g.phase === 'take') return apply(g, u, { kind: 'draw' });
  const ok = canDrop(g, u), loose = arrange(g.hands[u], g.eaten[u]).rest.filter((c) => ok.includes(c));
  return apply(g, u, { kind: 'drop', c: (loose.length ? loose : ok).reduce((a, b) => (value(b) > value(a) ? b : a)) });
}

const order = (g) => [...g.seats].sort((a, b) => g.laid[a].mom - g.laid[b].mom || (g.laid[a].mom ? 0 : g.laid[a].pts - g.laid[b].pts) || g.laid[a].order - g.laid[b].order);
export function end(g) {
  if (!g.over) return null;
  const eats = g.eats.map(([from, to, last]) => [from, to, last ? 40 : 10]);
  if (g.full) return { winner: g.full, transfers: [...g.seats.filter((u) => u !== g.full).map((u) => [u, g.full, 50]), ...eats], text: 'ù' };
  const o = order(g);
  return { winner: o[0], transfers: [...o.slice(1).map((u, i) => [u, o[0], g.laid[u].mom ? 40 : 10 * (i + 1)]), ...eats], text: g.laid[o[0]].mom ? 'cả bàn móm, hạ trước' : `${g.laid[o[0]].pts} điểm, ít nhất` };
}

export function view(g, u) {
  const me = g.hands[u], a = me && arrange(me, g.eaten[u]), mine = !g.over && g.turn === u;
  const row = (x) => { const l = g.laid[x] ?? (g.over ? arrange(g.hands[x], g.eaten[x]) : null); return l && [...l.melds, l.rest]; };
  return {
    hand: me ?? null, groups: a && [...a.melds, a.rest], left: a?.pts ?? null, counts: Object.fromEntries(g.seats.map((x) => [x, g.laid[x] ? 0 : g.hands[x].length])),
    turn: g.turn, phase: g.phase, last: g.last, deck: g.draw.length, discards: g.discards, eaten: g.eaten, drops: g.drops,
    canEat: mine && g.phase === 'take' && canEat(g, u), canDrop: mine && g.phase === 'drop' ? canDrop(g, u) : [],
    laid: Object.fromEntries(g.seats.filter((x) => g.laid[x]).map((x) => [x, { melds: g.laid[x].melds, rest: g.laid[x].rest, pts: g.laid[x].pts, mom: g.laid[x].mom }])),
    rows: g.over ? Object.fromEntries(g.seats.map((x) => [x, row(x)])) : null,
    totals: g.over ? Object.fromEntries(g.seats.map((x) => [x, g.full === x ? 'ù' : g.full ? '' : g.laid[x].mom ? 'móm' : `${g.laid[x].pts} điểm lẻ`])) : null,
  };
}
