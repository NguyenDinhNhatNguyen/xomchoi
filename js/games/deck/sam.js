// Sâm lốc, SL1-SL9 in docs/deck-rules.md. Pure functions; the shared engine adds the clock and the points.
import { deck, rank, red, label } from './cards.js';

export const id = 'sam', name = 'Sâm lốc', MIN = 2, MAX = 5;
const TWO = 12, ACE = 11, SAM = 200;
const TYPE_NAME = { single: 'lẻ', pair: 'đôi', triple: 'ba', quad: 'tứ quý', straight: 'sảnh' };

// SL2. key decides who is higher; suits never matter.
export function identify(cards) {
  const cs = [...cards].sort((a, b) => a - b), n = cs.length, rs = cs.map(rank);
  if (!n) return null;
  if (rs.every((r) => r === rs[0])) return n <= 4 ? { type: ['single', 'pair', 'triple', 'quad'][n - 1], n, key: rs[0], cards: cs } : null;
  if (n < 3) return null;
  const low = rs.includes(TWO); // with a 2, the 2 and the ace stand below the 3
  const vs = rs.map((r) => (low && r === TWO ? -1 : low && r === ACE ? -2 : r)).sort((a, b) => a - b);
  return vs.every((v, i) => !i || v === vs[i - 1] + 1) ? { type: 'straight', n, key: vs[n - 1], cards: cs } : null;
}
// SL3
export const beats = (a, b) => !!a && (!b || (a.type === b.type && a.n === b.n && a.key > b.key) || (a.type === 'quad' && b.type === 'single' && b.key === TWO));

// SL8
export function instantWin(hand) {
  const rs = hand.map(rank), kinds = new Set(rs);
  if (kinds.size === 10 && !kinds.has(TWO) && Math.max(...rs) - Math.min(...rs) === 9) return 'sảnh 10 lá';
  if (rs.filter((r) => r === TWO).length === 4) return 'tứ quý 2';
  if ([...kinds].reduce((s, k) => s + Math.floor(rs.filter((r) => r === k).length / 2), 0) === 5) return '5 đôi';
  if (hand.length === 10 && hand.every((c) => red(c) === red(hand[0]))) return '10 lá cùng màu';
  return null;
}

export function create(seats, opts = {}, rng = Math.random) {
  const d = deck(rng);
  const hands = opts.hands ?? Object.fromEntries(seats.map((u, i) => [u, d.slice(i * 10, i * 10 + 10).sort((a, b) => a - b)]));
  const turn = seats.includes(opts.first) ? opts.first : seats[Math.floor(rng() * seats.length)];
  const g = { seats: [...seats], hands, played: {}, phase: 'call', calls: {}, sam: null, blockedBy: null, lead: null, passed: [], turn, winner: null, instant: null, chops: [] };
  const by = seats.find((u) => instantWin(hands[u]));
  if (by) { g.winner = by; g.instant = instantWin(hands[by]); }
  return g;
}

const after = (g, u, ok = () => true) => { const i = g.seats.indexOf(u); for (let k = 1; k <= g.seats.length; k++) { const v = g.seats[(i + k) % g.seats.length]; if (ok(v)) return v; } return u; };
export const waitingOn = (g) => (g.winner ? [] : g.phase === 'call' ? g.seats.filter((u) => !(u in g.calls)) : [g.turn]);
const mustHigh = (g, u) => g.hands[after(g, u)].length === 1; // SL6

export function apply(g0, u, act) {
  if (!waitingOn(g0).includes(u)) throw new Error('Chưa tới lượt bạn');
  const g = structuredClone(g0);
  if (g.phase === 'call') { // SL5
    if (act.kind !== 'call') throw new Error('Báo sâm hoặc không báo');
    g.calls[u] = !!act.sam;
    if (!waitingOn(g).length) {
      g.phase = 'play';
      const order = [g.turn]; while (order.length < g.seats.length) order.push(after(g, order.at(-1)));
      g.sam = order.find((x) => g.calls[x]) ?? null;
      if (g.sam) { g.turn = g.sam; return { g, by: g.sam, text: 'báo sâm, được đánh trước' }; }
    }
    return { g, text: '' };
  }
  if (act.kind === 'pass') {
    if (!g.lead || g.lead.by === u) throw new Error('Bạn đang mở vòng, phải đánh');
    g.passed.push(u);
    g.turn = after(g, u, (v) => !g.passed.includes(v));
    if (g.turn === g.lead.by) { g.lead = null; g.passed = []; } // SL4
    return { g, text: 'bỏ lượt' };
  }
  const cards = act.cards ?? [];
  if (act.kind !== 'play' || new Set(cards).size !== cards.length || !cards.every((c) => g.hands[u].includes(c))) throw new Error('Bạn không có những lá này');
  const combo = identify(cards), table = g.lead?.by !== u ? g.lead : null;
  if (!combo) throw new Error('Bộ này không hợp lệ');
  if (!beats(combo, table)) throw new Error('Bộ này không đè được');
  if (combo.type === 'single' && mustHigh(g, u) && combo.key < Math.max(...g.hands[u].map(rank))) throw new Error('Người kế còn 1 lá, đánh lẻ phải đánh lá lớn nhất');
  if (table && table.type !== combo.type) g.chops.push([table.by, u]);
  g.hands[u] = g.hands[u].filter((c) => !cards.includes(c));
  g.played[u] = true;
  const text = `đánh ${TYPE_NAME[combo.type]} ${combo.cards.map(label).join(' ')}`;
  if (g.sam && u !== g.sam) { g.blockedBy = u; g.winner = u; return { g, text: `${text}, chặn được sâm` }; }
  if (!g.hands[u].length) { g.winner = u; return { g, text: `${text}, hết bài` }; }
  g.lead = { ...combo, by: u };
  g.turn = after(g, u, (v) => !g.passed.includes(v));
  if (g.turn === u) { g.lead = null; g.passed = []; }
  return { g, text };
}

export function timeout(g) { // SL9
  const u = waitingOn(g)[0];
  if (g.phase === 'call') return apply(g, u, { kind: 'call', sam: false });
  if (g.lead && g.lead.by !== u) return apply(g, u, { kind: 'pass' });
  const hand = g.hands[u];
  return apply(g, u, { kind: 'play', cards: [mustHigh(g, u) ? hand.at(-1) : hand[0]] });
}

export function end(g) {
  if (!g.winner) return null;
  const w = g.winner, chops = g.chops.map(([a, b]) => [a, b, 100]);
  if (g.instant) return { winner: w, transfers: g.seats.filter((u) => u !== w).map((u) => [u, w, SAM]), text: `tới trắng: ${g.instant}` };
  if (g.blockedBy) return { winner: w, transfers: [...g.seats.filter((u) => u !== g.sam).map((u) => [g.sam, u, SAM]), ...chops], text: 'chặn được sâm' };
  if (g.sam) return { winner: w, transfers: g.seats.filter((u) => u !== w).map((u) => [u, w, SAM]), text: 'sâm thành công' };
  const owe = (u) => (g.played[u] ? g.hands[u].length * 10 : 150) + 50 * g.hands[u].filter((c) => rank(c) === TWO).length; // SL7
  return { winner: w, transfers: [...g.seats.filter((u) => u !== w).map((u) => [u, w, owe(u)]), ...chops], text: 'hết bài trước' };
}

export function view(g, u) {
  return {
    phase: g.phase, hand: g.hands[u] ?? null, counts: Object.fromEntries(g.seats.map((x) => [x, g.hands[x].length])),
    called: Object.keys(g.calls), sam: g.sam, lead: g.lead, turn: g.phase === 'call' ? null : g.turn, passed: g.passed,
    high: g.turn === u && g.phase === 'play' && mustHigh(g, u), reveal: g.winner ? g.hands : null, winner: g.winner,
  };
}
