// Poker Texas Hold'em, rules PK1-PK9 in docs/deck-rules.md. Pure functions. Amounts are the room's virtual points.
import { deck, pokerRank, suit } from './cards.js';

export const id = 'poker';
export const name = 'Poker';
export const MIN = 2, MAX = 8;
const SB = 5, BB = 10;
const STREET = ['trước khi lật', 'lật 3 lá', 'lá thứ tư', 'lá thứ năm'];
export const HAND_NAME = ['mậu thầu', 'đôi', 'hai đôi', 'ba', 'sảnh', 'thùng', 'cù lũ', 'tứ quý', 'thùng phá sảnh'];

// PK7: a score array for 5 cards; compare with cmp().
export function score5(cs) {
  const r = cs.map(pokerRank).sort((a, b) => b - a);
  const flush = cs.every((c) => suit(c) === suit(cs[0]));
  const uniq = [...new Set(r)];
  let high = 0;
  if (uniq.length === 5) {
    if (r[0] - r[4] === 4) high = r[0];
    else if (r[0] === 14 && r[1] === 5) high = 5; // A-2-3-4-5
  }
  const groups = uniq.map((x) => [r.filter((y) => y === x).length, x]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  const shape = groups.map((g) => g[0]).join('');
  const byGroup = groups.map((g) => g[1]);
  if (high && flush) return [8, high];
  if (shape === '41') return [7, ...byGroup];
  if (shape === '32') return [6, ...byGroup];
  if (flush) return [5, ...r];
  if (high) return [4, high];
  if (shape === '311') return [3, ...byGroup];
  if (shape === '221') return [2, ...byGroup];
  if (shape === '2111') return [1, ...byGroup];
  return [0, ...r];
}
export const cmp = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] ?? 0) - (b[i] ?? 0); if (d) return d; } return 0; };

// Best 5 of up to 7 cards.
export function best(cards) {
  let top = null;
  const n = cards.length;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
    const five = cards.filter((_, i) => i !== a && i !== b);
    if (five.length !== 5) continue;
    const s = score5(five);
    if (!top || cmp(s, top) > 0) top = s;
  }
  return top ?? score5(cards);
}

export const MODES = [['nolimit', 'Không giới hạn cược'], ['pot', 'Giới hạn bằng nồi']]; // PK10
export function create(seats, opts = {}, rng = Math.random) {
  const n = seats.length, button = (opts.round ?? 0) % n;
  const d = deck(rng);
  const stacks = Object.fromEntries(seats.map((u) => [u, opts.points?.[u] ?? 1000]));
  const g = {
    seats: [...seats], button: seats[button], start: { ...stacks }, stacks, bet: {}, total: {}, folded: [], hole: {}, board: [], deck: d,
    street: 0, toAct: null, current: 0, minRaise: BB, acted: [], over: false, reveal: false, potLimit: opts.mode === 'pot',
  };
  for (const u of seats) { g.bet[u] = 0; g.total[u] = 0; g.hole[u] = [d.pop(), d.pop()]; }
  const at = (k) => seats[(button + k) % n];
  const [sb, bb] = n === 2 ? [at(0), at(1)] : [at(1), at(2)]; // PK2
  post(g, sb, SB); post(g, bb, BB);
  g.current = BB;
  g.toAct = nextActor(g, bb);
  if (g.toAct == null) runOut(g);
  return g;
}

function post(g, u, amt) {
  const a = Math.min(amt, g.stacks[u]);
  g.stacks[u] -= a; g.bet[u] += a; g.total[u] += a;
}
const live = (g) => g.seats.filter((u) => !g.folded.includes(u));
const canAct = (g, u) => !g.folded.includes(u) && g.stacks[u] > 0;
function nextActor(g, from) {
  const i = g.seats.indexOf(from);
  for (let k = 1; k <= g.seats.length; k++) {
    const u = g.seats[(i + k) % g.seats.length];
    if (canAct(g, u) && (!g.acted.includes(u) || g.bet[u] < g.current)) return u;
  }
  return null;
}

// PK3, PK6: deal the next street, or run the board out when nobody can bet.
function nextStreet(g) {
  for (const u of g.seats) g.bet[u] = 0;
  g.current = 0; g.minRaise = BB; g.acted = [];
  g.street++;
  if (g.street > 3) { g.over = true; g.reveal = true; return; }
  g.board.push(...g.deck.splice(-(g.street === 1 ? 3 : 1)));
  if (live(g).filter((u) => g.stacks[u] > 0).length < 2) return nextStreet(g);
  g.toAct = nextActor(g, g.button);
}
function runOut(g) {
  while (!g.over) { g.street++; if (g.street > 3) { g.over = true; g.reveal = true; break; } g.board.push(...g.deck.splice(-(g.street === 1 ? 3 : 1))); }
}

export const waitingOn = (g) => (g.over ? [] : [g.toAct]);

export function options(g, u) {
  const toCall = g.current - g.bet[u];
  const pot = g.seats.reduce((s, x) => s + g.total[x], 0);
  const most = Math.min(g.bet[u] + g.stacks[u], g.potLimit ? g.current + pot + Math.max(0, toCall) : Infinity); // PK10
  const minTo = Math.min(most, g.current + g.minRaise);
  return { toCall: Math.min(toCall, g.stacks[u]), canCheck: toCall <= 0, minTo, maxTo: most, canRaise: most > g.current, allIn: most === g.bet[u] + g.stacks[u] };
}

export function apply(g0, u, act) {
  if (g0.over || g0.toAct !== u) throw new Error('Chưa tới lượt bạn');
  const g = structuredClone(g0);
  const o = options(g, u);
  let text;
  if (act.kind === 'fold') { g.folded.push(u); text = 'bỏ bài'; }
  else if (act.kind === 'check') { if (!o.canCheck) throw new Error('Phải theo hoặc bỏ bài'); text = 'xem'; }
  else if (act.kind === 'call') { if (o.canCheck) throw new Error('Không có gì để theo'); post(g, u, o.toCall); text = g.stacks[u] ? `theo ${o.toCall}` : `tất tay ${o.toCall}`; }
  else if (act.kind === 'raise' || act.kind === 'allin') {
    const to = act.kind === 'allin' ? o.maxTo : Math.floor(Number(act.to));
    if (!o.canRaise || !(to > g.current) || to > o.maxTo || (to < o.minTo && to !== o.maxTo)) throw new Error('Mức tố không hợp lệ');
    if (to - g.current >= g.minRaise) g.minRaise = to - g.current;
    post(g, u, to - g.bet[u]);
    g.current = to;
    g.acted = []; // PK4: everyone else must answer
    text = g.stacks[u] ? `tố lên ${to}` : `tất tay ${to}`;
  } else throw new Error('Không hiểu thao tác này');
  g.acted.push(u);
  if (live(g).length === 1) { g.over = true; return { g, text }; } // PK6
  const nx = nextActor(g, u);
  if (nx != null) g.toAct = nx;
  else if (live(g).filter((x) => g.stacks[x] > 0).length < 2 && live(g).every((x) => g.stacks[x] === 0 || g.bet[x] >= g.current)) runOut(g);
  else nextStreet(g);
  return { g, text };
}

export const timeout = (g) => apply(g, g.toAct, { kind: options(g, g.toAct).canCheck ? 'check' : 'fold' }); // PK9

// PK8: split every layer of contributions among the best live hands that reached it.
export function end(g) {
  if (!g.over) return null;
  const stacks = { ...g.stacks };
  const alive = live(g);
  const handOf = (u) => best([...g.hole[u], ...g.board]);
  const levels = [...new Set(g.seats.map((u) => g.total[u]))].filter((x) => x > 0).sort((a, b) => a - b);
  const order = [...g.seats.slice(g.seats.indexOf(g.button) + 1), ...g.seats.slice(0, g.seats.indexOf(g.button) + 1)];
  let prev = 0, winnerAll = null;
  for (const lv of levels) {
    const pot = g.seats.reduce((s, u) => s + Math.min(g.total[u], lv) - Math.min(g.total[u], prev), 0);
    let elig = alive.filter((u) => g.total[u] >= lv);
    if (!elig.length) elig = alive.filter((u) => g.total[u] === Math.max(...alive.map((x) => g.total[x]))); // a folder bet more: it goes back to the live player who went furthest
    let winners = elig;
    if (elig.length > 1) {
      const top = elig.reduce((b, u) => (cmp(handOf(u), handOf(b)) > 0 ? u : b), elig[0]);
      winners = elig.filter((u) => cmp(handOf(u), handOf(top)) === 0);
    }
    winners = order.filter((u) => winners.includes(u));
    const share = Math.floor(pot / winners.length);
    winners.forEach((u, i) => { stacks[u] += share + (i === 0 ? pot - share * winners.length : 0); });
    winnerAll ??= winners[0];
    prev = lv;
  }
  const deltas = Object.fromEntries(g.seats.map((u) => [u, stacks[u] - g.start[u]]));
  const top = Object.entries(deltas).sort((a, b) => b[1] - a[1])[0][0];
  const shown = alive.length > 1 ? `, ${HAND_NAME[handOf(top)[0]]}` : ', mọi người bỏ bài';
  return { winner: top, deltas, text: `ăn nhiều nhất${shown}` };
}

export function view(g, u) {
  const mine = u && g.hole[u];
  return {
    hand: mine ? g.hole[u] : null, board: g.board, street: STREET[Math.min(g.street, 3)], button: g.button,
    stacks: g.stacks, bets: g.bet, pot: g.seats.reduce((s, x) => s + g.total[x], 0), folded: g.folded, turn: g.toAct,
    options: mine && g.toAct === u && !g.over ? options(g, u) : null,
    best: mine && g.board.length >= 3 ? HAND_NAME[best([...g.hole[u], ...g.board])[0]] : null,
    reveal: g.reveal ? Object.fromEntries(live(g).map((x) => [x, g.hole[x]])) : null,
    totals: g.reveal ? Object.fromEntries(live(g).map((x) => [x, HAND_NAME[best([...g.hole[x], ...g.board])[0]]])) : null,
  };
}
