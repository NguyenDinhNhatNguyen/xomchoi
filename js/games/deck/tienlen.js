// Tiến lên, rules TL1-TL11 in docs/deck-rules.md. Pure functions; the shared engine adds turns' clock and points.
import { deck, rank, suit, red, label } from './cards.js';

export const id = 'tienlen';
export const name = 'Tiến lên';
export const MIN = 2, MAX = 4;
export const MODES = [['south', 'Miền Nam'], ['north', 'Miền Bắc']];
// TL12: optional ranking mode (nhất, nhì, ba, bét) instead of ending at the first player out.
export const RULES = [['end3', 'Kết 3 bích: hết bài bằng lá 3 bích thì ăn gấp đôi', false], ['run4', 'Miền Nam: tới trắng khi có 4 đôi thông từ 3 tới 6, có 3 bích, chỉ ván đầu', false], ['rank', 'Đánh tới khi xếp hạng nhất, nhì, ba, bét', false], ['thoi', 'Thối heo: thua mà còn heo thì phạt thêm', false], ['chain', 'Chặt chồng: chặt lại người vừa chặt thì người đó chịu hết', false]]; // TL12-TL16
// TL14 (mình tự quyết): what each chopping set is worth
const CHOP_VALUE = (x) => (x.type === 'pairs' ? (x.n >= 4 ? 100 : 60) : x.type === 'quad' ? 80 : 50 * x.n);
const PIG = 12; // rank of the 2
const THREE = 0; // 3 of spades
const TYPE_NAME = { single: 'lẻ', pair: 'đôi', triple: 'ba', quad: 'tứ quý', straight: 'sảnh', pairs: 'đôi thông' };

const runOf = (ranks) => ranks.every((r, i) => i === 0 || r === ranks[i - 1] + 1) && !ranks.includes(PIG);

// TL3 / TL6: what a set of cards is, or null. key = the card that decides who is higher.
export function identify(cards, north = false) {
  const cs = [...cards].sort((a, b) => a - b);
  const n = cs.length, rs = cs.map(rank), top = cs[n - 1];
  if (!n) return null;
  if (rs.every((r) => r === rs[0])) {
    const type = ['single', 'pair', 'triple', 'quad'][n - 1];
    if (!type) return null;
    if (north && type === 'pair' && red(cs[0]) !== red(cs[1])) return null;
    return { type, n, key: type === 'quad' ? rs[0] : top, cards: cs };
  }
  if (n >= 3 && new Set(rs).size === n && runOf(rs)) {
    if (north && !cs.every((x) => suit(x) === suit(cs[0]))) return null;
    return { type: 'straight', n, key: top, cards: cs };
  }
  if (!north && n >= 6 && n % 2 === 0) {
    const pairRanks = [];
    for (let i = 0; i < n; i += 2) { if (rs[i] !== rs[i + 1]) return null; pairRanks.push(rs[i]); }
    if (new Set(pairRanks).size === pairRanks.length && runOf(pairRanks)) return { type: 'pairs', n: n / 2, key: top, cards: cs };
  }
  return null;
}

const pigs = (x) => (x.type === 'single' || x.type === 'pair') && rank(x.key) === PIG;
// TL6: the colour or suit a follow must match in the north.
const sig = (x) => (x.type === 'single' || x.type === 'straight' ? suit(x.key) : x.type === 'pair' ? red(x.cards[0]) : null);

// TL4-TL6: can a beat b (b = what is on the table)?
export function beats(a, b, north = false) {
  if (!a) return false;
  if (!b) return true;
  if (a.type === b.type && a.n === b.n && a.key > b.key) return !north || sig(a) === sig(b);
  if (north) return a.type === 'quad' && pigs(b);
  if (a.type === 'pairs' && a.n === 3) return b.type === 'single' && rank(b.key) === PIG;
  if (a.type === 'quad') return pigs(b) || (b.type === 'pairs' && b.n === 3);
  if (a.type === 'pairs' && a.n >= 4) return pigs(b) || (b.type === 'pairs' && b.n === 3) || b.type === 'quad';
  return false;
}

// TL8: a hand that wins on the deal.
// first: four 3s, and the four pairs in a row from the 3 of spades, only win in the first game. run4: that one is optional (TL16).
export function instantWin(hand, first = false, run4 = false) {
  const count = Array(13).fill(0);
  for (const c of hand) count[rank(c)]++;
  if (count.slice(0, 12).every((n) => n >= 1)) return 'dragon';
  if (count[PIG] === 4) return 'fourpigs';
  if (first && count[0] === 4) return 'fourthrees';
  if (count.reduce((s, n) => s + Math.floor(n / 2), 0) >= 6) return 'sixpairs';
  if (run4 && first && hand.includes(THREE) && count.slice(0, 4).every((n) => n >= 2)) return 'run4';
  return null;
}
const INSTANT = { dragon: 'sảnh rồng', fourpigs: 'tứ quý heo', fourthrees: 'tứ quý 3 ván đầu', sixpairs: '6 đôi', run4: '4 đôi thông có 3 bích' };

// opts: north, first (winner of the last game), hands (tests only).
export function create(seats, opts = {}, rng = Math.random) {
  const d = deck(rng);
  const hands = opts.hands ?? Object.fromEntries(seats.map((u, i) => [u, d.slice(i * 13, i * 13 + 13).sort((a, b) => a - b)]));
  const g = { seats: [...seats], north: !!(opts.north ?? opts.mode === 'north'), hands, played: {}, lead: null, passed: [], turn: null, mustPlay: null, winner: null, instant: null, chops: [], rank: !!opts.rules?.rank, thoi: !!opts.rules?.thoi, chain: !!opts.rules?.chain, trick: [], out: [] };
  g.end3 = !!opts.rules?.end3; g.closed = false; // TL15; closed: the winner went out on it
  const win = (u) => instantWin(hands[u], !opts.first, opts.rules?.run4 && !g.north), instantBy = seats.find(win);
  if (instantBy) { g.winner = instantBy; g.instant = win(instantBy); return g; }
  if (opts.first && seats.includes(opts.first)) g.turn = opts.first; // TL2
  else {
    const low = Math.min(...seats.flatMap((u) => hands[u]));
    g.turn = seats.find((u) => hands[u].includes(low));
    g.mustPlay = g.end3 ? null : low; // it may be kept for the last play
  }
  return g;
}

export const waitingOn = (g) => (g.winner ? [] : [g.turn]);
const live = (g, v) => !g.out?.includes(v);
const next = (g, u) => { const i = g.seats.indexOf(u); for (let k = 1; k < g.seats.length; k++) { const v = g.seats[(i + k) % g.seats.length]; if (live(g, v) && !g.passed.includes(v)) return v; } return u; };

export function apply(g0, u, act) {
  if (g0.winner || g0.turn !== u) throw new Error('Chưa tới lượt bạn');
  const g = structuredClone(g0);
  if (act.kind === 'pass') {
    if (!g.lead || g.lead.by === u) throw new Error('Bạn đang mở vòng, phải đánh');
    g.passed.push(u);
    const nx = next(g, u);
    if (nx === g.lead.by) { g.turn = nx; g.lead = null; g.passed = []; } // TL7: everyone else passed
    else if (nx === u) { // TL12: the leader is out and every live player passed: the next live player after the leader opens
      const by = g.lead.by; g.passed = []; g.lead = null; g.turn = next(g, by);
    } else g.turn = nx;
    return { g, text: 'bỏ lượt' };
  }
  if (act.kind !== 'play') throw new Error('Không hiểu thao tác này');
  const cards = act.cards ?? [];
  if (new Set(cards).size !== cards.length || !cards.every((x) => g.hands[u].includes(x))) throw new Error('Bạn không có những lá này');
  if (g.mustPlay != null && !cards.includes(g.mustPlay)) throw new Error(`Nước đầu phải có lá ${label(g.mustPlay)}`);
  const combo = identify(cards, g.north);
  if (!combo) throw new Error('Bộ này không hợp lệ');
  const table = g.lead && g.lead.by !== u ? g.lead : null;
  if (!beats(combo, table, g.north)) throw new Error('Bộ này không đè được');
  if (!table) g.trick = []; // a new round of play
  const chop = table && (table.type !== combo.type || table.type === 'pairs' || table.type === 'quad') && (pigs(table) || table.type === 'pairs' || table.type === 'quad');
  if (chop && g.chain && g.trick.length) { // TL14: the last one chopped carries every chop of this round
    const total = g.trick.reduce((n, e) => n + e[3], 0) + CHOP_VALUE(table);
    g.chops = g.chops.filter((e) => !g.trick.includes(e));
    const e = [table.by, u, table.n, total];
    g.chops.push(e); g.trick = [e];
  } else if (chop && pigs(table)) { // TL10: chopped pigs
    const e = [table.by, u, table.n, 50 * table.n];
    g.chops.push(g.chain ? e : [table.by, u, table.n]);
    if (g.chain) g.trick = [e];
  }
  g.hands[u] = g.hands[u].filter((x) => !cards.includes(x));
  g.played[u] = true;
  g.mustPlay = null;
  g.lead = { ...combo, by: u };
  let text = `đánh ${TYPE_NAME[combo.type]} ${combo.cards.map(label).join(' ')}`;
  if (!g.hands[u].length) {
    if (g.end3 && cards.length === 1 && cards[0] === THREE && !g.out?.length) { g.closed = true; text += ', kết 3 bích ăn gấp đôi'; }
    if (!g.rank) { g.winner = u; return { g, text: text + ', hết bài' }; }
    g.out.push(u); // TL12
    const left = g.seats.filter((v) => live(g, v));
    if (left.length <= 1) { g.out.push(...left); g.winner = g.out[0]; return { g, text: text + ', hết bài' }; }
    g.turn = next(g, u);
    return { g, text: `${text}, hết bài, về thứ ${g.out.length}` };
  }
  g.turn = next(g, u);
  if (g.turn === u) { g.lead = null; g.passed = []; } // everyone else had already passed
  return { g, text };
}

// TL11
export function timeout(g, rng) {
  const u = g.turn;
  if (g.lead && g.lead.by !== u) return apply(g, u, { kind: 'pass' });
  const low = g.mustPlay ?? Math.min(...g.hands[u]);
  return apply(g, u, { kind: 'play', cards: [low] });
}

// TL13: 20 for each black pig, 40 for each red one left in hand.
const pigFine = (hand) => hand.filter((x) => rank(x) === PIG).reduce((s, x) => s + (red(x) ? 40 : 20), 0);

// TL8-TL10: who pays whom.
export function end(g) {
  if (!g.winner) return null;
  const w = g.winner;
  const transfers = [];
  if (g.rank && !g.instant) {
    // TL12: last pays first 20, third pays second 10 (4 players); a player who never played pays double.
    const o = g.out, n = o.length;
    for (let k = 0; k < Math.floor(n / 2); k++) {
      const from = o[n - 1 - k];
      transfers.push([from, o[k], (n / 2 - k >= 1 ? 20 - 10 * k : 10) * (g.played[from] ? 1 : 2) * (g.closed && !k ? 2 : 1)]);
    }
    for (const [from, to, n2, amt] of g.chops) transfers.push([from, to, amt ?? 50 * n2]);
    if (g.thoi) { const last = o.at(-1); const v = pigFine(g.hands[last]); if (v && last !== o[0]) transfers.push([last, o[0], v]); } // TL13
    return { winner: w, transfers, text: 'xếp hạng ' + o.map((x, i) => `${i + 1}`).join(', ') };
  }
  for (const u of g.seats) {
    if (u === w) continue;
    const cards = g.instant ? 13 : g.hands[u].length;
    transfers.push([u, w, g.instant ? 130 : cards * 10 * (g.played[u] ? 1 : 2) * (g.closed ? 2 : 1)]);
  }
  for (const [from, to, n, amt] of g.chops) transfers.push([from, to, amt ?? 50 * n]);
  if (g.thoi && !g.instant) for (const u of g.seats) if (u !== w && pigFine(g.hands[u])) transfers.push([u, w, pigFine(g.hands[u])]); // TL13
  return { winner: w, transfers, text: g.instant ? `tới trắng: ${INSTANT[g.instant]}` : 'hết bài trước' };
}

export function view(g, u) {
  return {
    hand: u && g.hands[u] ? g.hands[u] : null,
    counts: Object.fromEntries(g.seats.map((x) => [x, g.hands[x].length])),
    lead: g.lead && { cards: g.lead.cards, by: g.lead.by, type: g.lead.type, n: g.lead.n, key: g.lead.key },
    turn: g.turn, passed: g.passed, mustPlay: g.turn === u ? g.mustPlay : null, north: g.north,
    reveal: g.winner ? g.hands : null, winner: g.winner, rank: g.rank, out: g.out ?? [],
  };
}
