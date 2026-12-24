// Tứ sắc, rules TS1-TS12 in docs/fun-rules.md. A card is a kind number: colour * 7 + type, four copies of each.
import { shuffle, fail } from './util.js';

export const id = 'tusac', name = 'Tứ sắc', MIN = 2, MAX = 4;
export const MODES = [['h4', '4 ván'], ['h1', '1 ván'], ['h8', '8 ván']];
export const RULES = [['double', 'Có quằn thì nhân đôi điểm', false], ['blame', 'Người đánh ra lá cho người khác tới phải trả thay cả bàn', false]];
export const TYPES = ['Tướng', 'Sĩ', 'Tượng', 'Xe', 'Pháo', 'Mã', 'Chốt'], COLORS = ['đỏ', 'vàng', 'xanh', 'trắng'];
export const typeOf = (k) => k % 7, colorOf = (k) => Math.floor(k / 7);
export const cardName = (k) => `${TYPES[typeOf(k)]} ${COLORS[colorOf(k)]}`;
const isGeneral = (k) => typeOf(k) === 0;
const count = (a, k) => a.filter((x) => x === k).length;
const same = (a, b) => [...a].sort((x, y) => x - y).join() === [...b].sort((x, y) => x - y).join();

// ---------- melds (TS2, TS8) ----------
export function meldPoints(m) {
  if (m.kind === 'quan') return m.dealt || isGeneral(m.cards[0]) ? 8 : 6;
  return { tuong: 1, pair: 0, khap: m.dealt ? 3 : 1, command: 1, field: 1, chot3: 1, chot4: 2 }[m.kind];
}
// Groups only ever form inside one of these parts, so each part is solved alone: general+guard+elephant and
// chariot+cannon+horse of one colour, and the four soldiers across colours.
const PARTS = [
  ...[0, 1, 2, 3].flatMap((c) => [['command', [0, 1, 2]], ['field', [3, 4, 5]]].map(([trio, ts]) => ({ kinds: ts.map((t) => c * 7 + t), sets: [[trio, [0, 1, 2]]] }))),
  { kinds: [6, 13, 20, 27], sets: [['chot4', [0, 1, 2, 3]], ['chot3', [0, 1, 2]], ['chot3', [0, 1, 3]], ['chot3', [0, 2, 3]], ['chot3', [1, 2, 3]]] },
];
// Best split of one part: fewest loose cards, then most points.
function solve(n, part) {
  const i = n.findIndex((x) => x > 0);
  if (i < 0) return { cost: 0, groups: [], loose: [] };
  const k = part.kinds[i], ways = [[null, [i]]];
  if (isGeneral(k)) ways.push(['tuong', [i]]);
  else { if (n[i] >= 2) ways.push(['pair', [i, i]]); if (n[i] >= 3) ways.push(['khap', [i, i, i]]); }
  for (const s of part.sets) if (s[1].includes(i) && s[1].every((j) => n[j] > 0)) ways.push(s);
  let best = null;
  for (const [kind, use] of ways) {
    const left = [...n];
    for (const j of use) left[j]--;
    const r = solve(left, part), m = { kind, cards: use.map((j) => part.kinds[j]), dealt: false };
    const cost = r.cost + (kind ? -meldPoints(m) : 1000);
    if (!best || cost < best.cost) best = { cost, groups: kind ? [m, ...r.groups] : r.groups, loose: kind ? r.loose : [k, ...r.loose] };
  }
  return best;
}
// Sort a hand into melds and loose cards. `extra` is the face-up card being added to it (TS7). Three alike already in the hand stay together (TS3).
export function arrange(hand, extra = null) {
  const n = Array(28).fill(0), groups = [], loose = [];
  for (const k of hand) n[k]++;
  let add = extra;
  for (let k = 0; k < 28; k++) if (n[k] >= 3) {
    const four = n[k] === 4 || add === k;
    if (n[k] === 3 && four) add = null;
    groups.push({ kind: four ? 'quan' : 'khap', cards: Array(four ? 4 : 3).fill(k), dealt: n[k] === 4 || !four });
    n[k] = 0;
  }
  if (add != null) n[add]++;
  for (const p of PARTS) { const r = solve(p.kinds.map((k) => n[k]), p); groups.push(...r.groups); loose.push(...r.loose); }
  return { groups, loose };
}
export const locked = (hand, k) => count(hand, k) >= 3;
// TS5: the hand cards that can meet this card in a new meld (khạp and quằn are separate claims)
export function eats(hand, card) {
  const free = (k) => count(hand, k) > 0 && !locked(hand, k), t = typeOf(card), base = card - t, out = [];
  if (t === 0) out.push([]);
  else if (count(hand, card) === 1) out.push([card]);
  if (t < 6) {
    const others = (t < 3 ? [0, 1, 2] : [3, 4, 5]).filter((x) => x !== t).map((x) => base + x);
    if (others.every(free)) out.push(others);
  } else {
    const o = [6, 13, 20, 27].filter((k) => k !== card && free(k));
    if (o.length === 3) out.push(o);
    for (let i = 0; i < o.length; i++) for (let j = i + 1; j < o.length; j++) out.push([o[i], o[j]]);
  }
  return out;
}
const kindOf = (use, card) => (!use.length ? 'tuong' : use.length === 1 ? 'pair' : typeOf(card) === 6 ? (use.length === 3 ? 'chot4' : 'chot3') : typeOf(card) < 3 ? 'command' : 'field');
// TS7, TS8: null when some card is loose
export function scoreWin(hand, melds, extra) {
  const { groups, loose } = arrange(hand, extra);
  if (loose.length) return null;
  const all = [...melds, ...groups];
  return { pts: all.reduce((s, m) => s + meldPoints(m), 0), groups: all };
}

// ---------- the table ----------
export function create(seats, opts = {}, rng) {
  const mode = MODES.some(([k]) => k === opts.mode) ? opts.mode : 'h4';
  const g = { seats: [...seats], rules: opts.rules ?? {}, hands: Number(mode.slice(1)), handNo: 0, dealer: 0, scores: Object.fromEntries(seats.map((u) => [u, 0])), last: null, done: false };
  deal(g, rng);
  return g;
}
function deal(g, rng) {
  Object.assign(g, { stock: shuffle(Array.from({ length: 112 }, (_, i) => i % 28).sort((a, b) => a - b), rng), hand: {}, melds: {}, discards: {}, open: null, claim: null, turn: g.dealer, phase: 'discard' });
  g.seats.forEach((u, s) => {
    g.hand[u] = g.stock.splice(0, s === g.dealer ? 21 : 20);
    g.discards[u] = [];
    g.melds[u] = [];
    for (let k = 0; k < 28; k++) if (count(g.hand[u], k) === 4) { g.hand[u] = g.hand[u].filter((x) => x !== k); g.melds[u].push({ kind: 'quan', cards: [k, k, k, k], dealt: true }); } // TS3
  });
}
const cur = (g) => g.seats[g.turn];
const around = (g, s) => g.seats.map((_, d) => g.seats[(s + d) % g.seats.length]);
const canWinNow = (g, u) => g.phase === 'discard' && cur(g) === u && !!scoreWin(g.hand[u], g.melds[u], null);

// A card lies face up: who may take it (TS4, TS6, TS7)?
function reveal(g, card, s, drawn, rng) {
  const from = g.seats[s], next = g.seats[(s + 1) % g.seats.length], opts = {};
  g.open = { card, from, drawn };
  for (const u of g.seats) {
    if (u === from && !drawn) continue;
    const hand = g.hand[u], n = count(hand, card);
    const o = { win: !!scoreWin(hand, g.melds[u], card), quan: n === 3, khap: n === 2 && !isGeneral(card), eats: u === next || (drawn && u === from) ? eats(hand, card) : [] };
    if (o.win || o.quan || o.khap || o.eats.length) opts[u] = o;
  }
  const four = Object.keys(opts).find((u) => opts[u].quan);
  if (four) for (const u of Object.keys(opts)) if (u !== four && !opts[u].win) delete opts[u]; // nothing but a win beats a quằn
  g.phase = 'claim';
  g.claim = { opts, resp: {} };
  if (four && !opts[four].win) g.claim.resp[four] = { kind: 'quan' }; // TS6: automatic
  if (!waitingOn(g).length) settle(g, rng);
}

function settle(g, rng) {
  const { card, from, drawn } = g.open, { opts, resp } = g.claim, s = g.seats.indexOf(from);
  const order = drawn ? around(g, s) : around(g, s + 1);
  const said = (kind) => order.find((u) => resp[u]?.kind === kind);
  const w = said('win');
  if (w) return finishHand(g, w, card, drawn ? null : from, rng);
  const u = said('quan') ?? said('khap') ?? said('eat');
  g.claim = null;
  if (!u) { // nobody wants it: it stays in front of whoever turned it up, and the next player draws
    g.discards[from].push(card);
    Object.assign(g, { open: null, turn: (s + 1) % g.seats.length, phase: 'draw' });
    return;
  }
  const kind = resp[u].kind, use = kind === 'eat' ? resp[u].use : Array(kind === 'quan' ? 3 : 2).fill(card);
  for (const k of use) g.hand[u].splice(g.hand[u].indexOf(k), 1);
  g.melds[u].push({ kind: kind === 'eat' ? kindOf(use, card) : kind, cards: [...use, card], dealt: false });
  Object.assign(g, { open: null, turn: g.seats.indexOf(u), phase: 'discard' });
}

// TS8-TS11: pay, then the next hand or the end
function finishHand(g, winner, extra, payer, rng) {
  if (winner) {
    const r = scoreWin(g.hand[winner], g.melds[winner], extra);
    const pts = r.pts * (g.rules.double && r.groups.some((m) => m.kind === 'quan') ? 2 : 1), losers = g.seats.filter((u) => u !== winner);
    for (const u of losers) g.scores[g.rules.blame && payer ? payer : u] -= pts;
    g.scores[winner] += pts * losers.length;
    g.last = { winner, payer, pts, groups: r.groups };
    g.dealer = g.seats.indexOf(winner);
  } else {
    g.last = { winner: null };
    g.dealer = (g.dealer + 1) % g.seats.length;
  }
  g.handNo++;
  if (g.handNo >= g.hands) { g.done = true; g.claim = null; return; }
  deal(g, rng);
}

export const waitingOn = (g) => (g.done ? [] : g.phase === 'claim' ? Object.keys(g.claim.opts).filter((u) => !g.claim.resp[u]) : [cur(g)]);

export function apply(g, u, act, rng) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  const k = act?.kind, before = g.handNo;
  const done = (text) => ({ g, text: g.handNo === before ? text : handText(g) });
  if (g.phase === 'claim') {
    const o = g.claim.opts[u], card = g.open.card;
    let r = { kind: k };
    if (k === 'eat') {
      const use = o.eats.find((e) => Array.isArray(act.use) && same(e, act.use.map(Number)));
      if (!use) fail('Bài bạn không ghép được lá này');
      r = { kind: 'eat', use };
    } else if (k === 'pass') { if (o.quan) r = { kind: 'quan' }; } // TS6: a quằn is never passed up
    else if (!['win', 'quan', 'khap'].includes(k) || !o[k]) fail('Bạn không làm vậy được với lá này');
    g.claim.resp[u] = r;
    if (!waitingOn(g).length) {
      const four = Object.keys(g.claim.resp).find((x) => g.claim.resp[x].kind === 'quan');
      settle(g, rng);
      const took = g.handNo === before && g.phase === 'discard' ? cur(g) : null;
      const out = done(took ? `${four ? 'làm quằn' : g.melds[took].at(-1).kind === 'khap' ? 'làm khạp' : 'ăn'} ${cardName(card)}` : null);
      return { ...out, by: g.handNo !== before ? g.last.winner ?? u : took ?? u };
    }
    return { g, text: null };
  }
  if (k === 'win') {
    if (!canWinNow(g, u)) fail('Bài chưa tới');
    finishHand(g, u, null, null, rng);
    return done(null);
  }
  if (g.phase === 'draw') {
    if (k !== 'draw') fail('Khui một lá từ nọc');
    if (!g.stock.length) { finishHand(g, null, null, null, rng); return done(null); } // TS9
    const card = g.stock.pop();
    reveal(g, card, g.turn, true, rng);
    return done(`khui ${cardName(card)}`);
  }
  if (k !== 'discard') fail('Đánh ra một lá');
  const card = Number(act.card), i = g.hand[u].indexOf(card);
  if (i < 0) fail('Bạn không có lá này trên tay');
  if (locked(g.hand[u], card)) fail('Lá này nằm trong khạp, không đánh ra được');
  g.hand[u].splice(i, 1);
  reveal(g, card, g.turn, false, rng);
  return done(`đánh ${cardName(card)}`);
}
function handText(g) {
  const l = g.last;
  return l.winner ? `tới! Bài ${l.pts} điểm` : 'khui hết nọc mà chưa ai tới, ván hòa';
}

// TS12
export function timeout(g, rng) {
  if (g.phase === 'claim') { let r = null; for (const u of waitingOn(g)) r = apply(g, u, { kind: 'pass' }, rng); return r; }
  const u = cur(g);
  if (g.phase === 'draw') return apply(g, u, { kind: 'draw' }, rng);
  if (canWinNow(g, u)) return apply(g, u, { kind: 'win' }, rng);
  const { loose } = arrange(g.hand[u]);
  return apply(g, u, { kind: 'discard', card: loose.at(-1) ?? g.hand[u].find((k) => !locked(g.hand[u], k)) }, rng);
}

export function end(g) {
  if (!g.done) return null;
  const top = Math.max(...Object.values(g.scores)), w = g.seats.filter((u) => g.scores[u] === top);
  return { winners: w, losers: g.seats.filter((u) => !w.includes(u)), text: g.hands === 1 && !g.last.winner ? 'Hết nọc mà chưa ai tới' : `Hết ${g.hands} ván, nhiều điểm nhất thắng` };
}

export function view(g, u) {
  const mine = g.seats.includes(u), o = mine ? g.claim?.opts[u] : null;
  return {
    seats: g.seats, hand: mine ? [...g.hand[u]].sort((a, b) => a - b) : null, counts: Object.fromEntries(g.seats.map((v) => [v, g.hand[v].length])),
    melds: g.melds, discards: g.discards, stockLeft: g.stock.length, turn: cur(g), phase: g.phase, open: g.open,
    claim: o && !g.claim.resp[u] ? o : null, canWin: mine && canWinNow(g, u),
    scores: g.scores, dealer: g.seats[g.dealer], handNo: g.handNo, hands: g.hands, last: g.last, out: [],
  };
}
