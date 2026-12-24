// Card-game bots. think(kind, view, pubView, me, level, rng) gets this player's view and the public view of a game that waits on it.
import { identify, beats } from './tienlen.js';
import { BETS, total } from './xidach.js';
import { best } from './poker.js';
import { rank, pokerRank, points10, suit } from './cards.js';
import { CLAIM } from './cheat.js';
import { identify as samSet, beats as samBeats } from './sam.js';
import { arrange as phomArrange, value as phomValue } from './phom.js';
import { arrange as mbArrange } from './maubinh.js';

export function think(kind, view, pub, me, level = 'medium', rng = Math.random) {
  return view ? BRAINS[kind](view, pub, me, level, rng) : null;
}

// ---------- tiến lên: every subset of the hand (13 cards = 8192 sets) is cheap to check ----------
function tienlen(v, pub, me, level, rng) {
  const hand = v.hand, table = v.lead && v.lead.by !== me ? v.lead : null;
  const options = [];
  for (let mask = 1; mask < 1 << hand.length; mask++) {
    const cards = hand.filter((_, i) => mask & (1 << i));
    if (v.mustPlay != null && !cards.includes(v.mustPlay)) continue;
    const combo = identify(cards, v.north);
    if (combo && beats(combo, table, v.north)) options.push(combo);
  }
  if (!options.length) return { kind: 'pass' };
  if (level === 'easy' && rng() < 0.3) return table && rng() < 0.3 ? { kind: 'pass' } : { kind: 'play', cards: options[Math.floor(rng() * options.length)].cards };
  const others = Object.entries(pub.counts).filter(([u]) => u !== me).map(([, n]) => n);
  const danger = Math.min(...others) <= 3; // someone is close to going out: stop saving big cards
  const precious = (o) => o.cards.filter((c) => rank(c) === 12).length * 3 + (o.type === 'quad' || o.type === 'pairs' ? 4 : 0);
  const cost = (o) => {
    let c = rank(Math.max(...o.cards)) - o.cards.length * (table ? 0 : 1.5); // lead: shed many low cards at once
    if (!danger && o.cards.length < hand.length) c += precious(o) * 5;
    if (o.cards.length === hand.length) c -= 100; // going out
    return c;
  };
  options.sort((a, b) => cost(a) - cost(b));
  const best = options[0];
  // hard bots keep pigs and bombs for later unless the only way to follow costs nothing precious
  if (level === 'hard' && table && !danger && precious(best) && best.cards.length < hand.length) return { kind: 'pass' };
  return { kind: 'play', cards: best.cards };
}

// ---------- xì dách: bet by level, draw to 17 like a casino dealer ----------
function casino(v, me, level, rng) { // short version of the usual table strategy
  if (v.phase === 'bet') { const can = BETS.filter((b) => b <= v.points[me]); return { kind: 'bet', amount: level === 'easy' && can.length ? can[Math.floor(rng() * can.length)] : level === 'hard' && can.includes(50) ? 50 : 10 }; }
  if (!v.options) return null;
  const { cards } = v.hands[me][v.options.hand], t = total(cards), up = points10(v.house[0]), soft = cards.some((c) => points10(c) === 1) && cards.reduce((s, c) => s + points10(c), 0) + 10 === t;
  if (level === 'easy') return { kind: t < 15 + Math.floor(rng() * 3) ? 'hit' : 'stand' };
  if (v.options.split && [1, 8].includes(points10(cards[0]))) return { kind: 'split' };
  if (v.options.double && !soft && (t === 11 || (t === 10 && up > 1 && up < 10))) return { kind: 'double' };
  if (soft) return { kind: t < 18 ? 'hit' : 'stand' };
  return { kind: t < (up > 1 && up < 7 ? 12 : 17) ? 'hit' : 'stand' };
}
function xidach(v, pub, me, level, rng) {
  if (v.casino) return casino(v, me, level, rng);
  if (v.phase === 'bet') return { kind: 'bet', amount: level === 'easy' ? BETS[Math.floor(rng() * BETS.length)] : level === 'hard' ? BETS[1] : BETS[0] };
  const stop = level === 'easy' ? 15 + Math.floor(rng() * 4) : 17;
  const min = v.min ?? 16;
  // XD11: a dealer who may check settles with each player it already beats, then plays on
  if (v.check && me === v.dealer && v.total >= min && v.total <= 21) {
    const left = v.players.filter((u) => !v.checked.includes(u));
    if (left.length && v.total >= 18) return { kind: 'check', target: left[0] };
  }
  return { kind: v.total < Math.max(min, stop) ? 'hit' : 'stand' };
}

// ---------- poker: rough hand strength 0..1 from own cards and the open board only ----------
function strength(hand, board) {
  if (board.length >= 3) return [0.1, 0.35, 0.55, 0.65, 0.75, 0.8, 0.9, 0.97, 1][best([...hand, ...board])[0]];
  const [a, b] = hand.map(pokerRank).sort((x, y) => y - x);
  return Math.min(1, (a === b ? 0.5 + a / 30 : (a + b) / 40) + (suit(hand[0]) === suit(hand[1]) ? 0.05 : 0));
}
function poker(v, pub, me, level, rng) {
  const o = v.options;
  if (!o) return null;
  let s = strength(v.hand, v.board);
  if (level === 'easy') s += (rng() - 0.5) * 0.4;
  if (level === 'hard' && rng() < 0.1) s = 0.85; // occasional bluff
  const pot = pub.pot || 1;
  if (s > 0.8 && o.canRaise) return { kind: 'raise', to: Math.min(o.maxTo, Math.max(o.minTo, Math.floor(o.minTo + pot / 2))) };
  if (o.canCheck) return { kind: 'check' };
  if (o.toCall / (pot + o.toCall) < s - 0.15 || s > 0.6) return { kind: 'call' };
  return { kind: 'fold' };
}

function baucua(v, _p, me, level, rng) {
  const keys = ['bau', 'cua', 'tom', 'ca', 'ga', 'nai'], budget = v.points[me] ?? 0;
  const per = Math.max(0, Math.min(level === 'easy' ? 10 : level === 'hard' ? 20 : 30, Math.floor(budget / 3)));
  const n = level === 'easy' ? 1 + Math.floor(rng() * 3) : level === 'hard' ? 1 : 2;
  const bets = {};
  for (let i = 0; i < n && per; i++) bets[keys[Math.floor(rng() * 6)]] = per;
  return { kind: 'bet', bets };
}

function cheat(v, _p, me, level, rng) {
  const want = CLAIM[v.claim % 13], mine = v.hand.filter((c) => rank(c) === want);
  if (v.last && v.last.u !== me) {
    const held = v.hand.filter((c) => rank(c) === CLAIM[v.last.claim % 13]).length;
    if (held + v.last.n > 4) return { kind: 'call' }; // more than four of a rank cannot exist
    if (level === 'hard' && v.counts[v.last.u] === 0) return { kind: 'call' };
    if (rng() < (level === 'easy' ? 0.15 : level === 'hard' ? 0.1 + 0.1 * held : 0.2 * held)) return { kind: 'call' };
  }
  if (mine.length) return { kind: 'play', cards: mine.slice(0, 4) };
  const lie = level === 'easy' ? 1 + Math.floor(rng() * 2) : 1;
  return { kind: 'play', cards: [...v.hand].sort(() => rng() - 0.5).slice(0, lie) };
}

function hearts(v, _p, _me, level, rng) {
  const l = v.legal, hi = (a, b) => pokerRank(b) - pokerRank(a);
  if (level === 'easy') return { kind: 'play', card: l[Math.floor(rng() * l.length)] };
  if (!v.trick.length) return { kind: 'play', card: [...l].sort((a, b) => pokerRank(a) - pokerRank(b))[0] };
  const led = suit(v.trick[0].c), top = Math.max(...v.trick.filter((t) => suit(t.c) === led).map((t) => pokerRank(t.c)));
  if (suit(l[0]) === led && l.every((c) => suit(c) === led)) {
    const under = l.filter((c) => pokerRank(c) < top).sort(hi);
    if (under.length) return { kind: 'play', card: under[0] }; // highest card that still loses the trick
    return { kind: 'play', card: [...l].sort(hi)[v.trick.length === 3 && level === 'hard' ? 0 : l.length - 1] };
  }
  const dump = l.find((c) => c === 36) ?? [...l].filter((c) => suit(c) === 3).sort(hi)[0] ?? [...l].sort(hi)[0];
  return { kind: 'play', card: dump };
}

const KEEP = ['khach', 'thue', 'tuong', 'y', 'su']; // roles a bot would rather keep, best first
function court(v, _p, me, level, rng) {
  const mine = v.mine.filter((c) => !c.lost).map((c) => c.r), others = Object.keys(v.alive).filter((u) => u !== me && v.alive[u]);
  const seen = (r) => mine.filter((x) => x === r).length + Object.values(v.lost).flat().filter((x) => x === r).length;
  const bluff = level === 'easy' ? 0.35 : level === 'hard' ? 0.12 : 0.22;
  const rich = [...others].sort((a, b) => v.coins[b] - v.coins[a] || v.alive[b] - v.alive[a])[0];
  if (v.phase === 'lose') return { kind: 'lose', i: mine.indexOf([...mine].sort((a, b) => KEEP.indexOf(b) - KEEP.indexOf(a))[0]) };
  if (v.phase === 'exchange') { const all = [...mine, v.offer], worst = [...all].sort((a, b) => KEEP.indexOf(b) - KEEP.indexOf(a))[0]; return { kind: 'return', i: all.indexOf(worst) }; }
  if (v.phase === 'block') return mine.includes('y') || rng() < (v.alive[me] === 1 ? 0.5 : bluff) ? { kind: 'block' } : { kind: 'allow' };
  if (v.phase === 'respond' || v.phase === 'respondBlock') {
    const role = v.phase === 'respond' ? v.p.act : 'y';
    if (seen(role) >= 3) return { kind: 'challenge' }; // all three copies accounted for
    const hit = v.phase === 'respond' && v.p.target === me && v.p.act === 'khach';
    return rng() < (hit ? 0.35 : level === 'easy' ? 0.2 : 0.06 + 0.1 * (seen(role) - 1)) ? { kind: 'challenge' } : { kind: 'pass' };
  }
  const c = v.coins[me];
  if (c >= 9 || (c >= 6 && level !== 'easy')) return { kind: 'act', act: 'petition', target: rich };
  const has = (r) => mine.includes(r) || rng() < bluff;
  if (c >= 3 && has('khach')) return { kind: 'act', act: 'khach', target: rich };
  if (has('thue') && others.some((u) => v.coins[u])) return { kind: 'act', act: 'thue' };
  if (has('tuong')) return { kind: 'act', act: 'tuong', target: rich };
  if (mine.includes('su') && level !== 'easy') return { kind: 'act', act: 'su' };
  return { kind: 'act', act: 'farm' };
}

function letter(v, _p, me, level, rng) {
  if (v.phase === 'tutor') return { kind: v.hand[0] <= 3 ? 'swap' : 'keep' };
  const others = Object.keys(v.played).filter((u) => u !== me && !v.out.includes(u) && !v.safe.includes(u));
  const h = v.hand, score = (i) => {
    const card = h[i], other = h[1 - i];
    if (card === 8) return -100;
    if (card === 4) return other >= 5 ? 6 : other <= 2 ? -5 : 0;
    if (card === 1) return 3;
    if (card === 5) return 2 + (level === 'hard' ? 2 : 0);
    if (card === 7) return -2;
    return 1;
  };
  const i = level === 'easy' && h[0] !== 8 && h[1] !== 8 ? Math.floor(rng() * 2) : score(0) >= score(1) ? 0 : 1;
  const t = others[Math.floor(rng() * others.length)], t2 = others.find((x) => x !== t);
  const known = v.peek && others.includes(v.peek.u) && v.peek.v !== 1 ? v.peek : null;
  const guess = known ? known.v : 2 + Math.floor(rng() * (level === 'hard' ? 3 : 7)); // low cards are the most common
  return { kind: 'play', i, target: known && h[i] === 1 ? known.u : t, target2: t2, guess };
}

const DISH_VALUE = { chung: 3.3, gio: 2.2, nem: 2.5, thit: 2, dua: 1.5, xoi: 2, mut: 1.6, lx1: 1, lx2: 2, lx3: 3 };
function feast(v, _p, me, level, rng) {
  const mine = v.table[me], n = (k) => mine.filter((c) => c === k).length;
  const gain = (k) => {
    if (k === 'chung') return n('chung') % 3 === 2 ? 10 : 3;
    if (k === 'gio') return n('gio') >= 3 ? -4 : n('gio') === 2 ? 3 : 2;
    if (k === 'nem') return n('nem') ? 3 : 1.5;
    if (k === 'dua') return n('thit') > n('dua') ? 3 : 0.8;
    if (k === 'thit') return 2 + (n('dua') > n('thit') ? 3 : 0);
    return DISH_VALUE[k];
  };
  const opts = v.hand.map((k, i) => [level === 'easy' ? rng() : gain(k) + (level === 'hard' ? 0 : rng()), i]).sort((a, b) => b[0] - a[0]);
  return { kind: 'pick', i: opts[0][1] };
}

// ---------- sâm lốc ----------
function sam(v, pub, me, level, rng) {
  const hand = v.hand, twos = hand.filter((c) => rank(c) === 12).length;
  if (v.phase === 'call') return { kind: 'call', sam: level !== 'easy' && (twos === 3 || (twos === 2 && new Set(hand.map(rank)).size <= 5)) };
  const table = v.lead && v.lead.by !== me ? v.lead : null, top = Math.max(...hand.map(rank)), opts = [];
  for (let m = 1; m < 1 << hand.length; m++) {
    const s = samSet(hand.filter((_, i) => m & (1 << i)));
    if (s && samBeats(s, table) && !(v.high && s.type === 'single' && s.key < top)) opts.push(s);
  }
  if (!opts.length) return { kind: 'pass' };
  if (level === 'easy' && table && rng() < 0.25) return { kind: 'pass' };
  const hurry = v.sam && v.sam !== me; // someone called sâm: stopping them is all that counts
  const danger = hurry || v.sam === me || Math.min(...Object.entries(pub.counts).filter(([u]) => u !== me).map(([, n]) => n)) <= 3;
  // breaking a pair or a triple to play a single costs a little; twos and four of a kind are kept for later
  const cost = (s) => (s.n === hand.length ? -100 : 0) + s.key - s.n * (table ? 0 : 2) + (danger ? 0 : s.cards.filter((c) => rank(c) === 12).length * 12 + (s.type === 'quad' ? 15 : 0))
    + (s.type === 'single' && hand.filter((c) => rank(c) === s.key).length > 1 ? 3 : 0);
  const best = opts.reduce((a, b) => (cost(b) < cost(a) ? b : a));
  if (level === 'hard' && table && !danger && best.key === 12 && best.n < hand.length) return { kind: 'pass' };
  return { kind: 'play', cards: best.cards };
}

// ---------- phỏm: throw the card that leaves the fewest points and the most cards one step from a phỏm ----------
function phom(v, _p, me, level, rng) {
  if (v.phase === 'take') return { kind: v.canEat && (level !== 'easy' || rng() < 0.7) ? 'eat' : 'draw' };
  const near = (a, b) => rank(a) === rank(b) || (suit(a) === suit(b) && Math.abs(phomValue(a) - phomValue(b)) <= 2);
  const cost = (c) => {
    const a = phomArrange(v.hand.filter((x) => x !== c), v.eaten[me]);
    const pairs = level === 'easy' || v.drops[me] >= 3 ? 0 : a.rest.filter((x) => a.rest.some((y) => y !== x && near(x, y))).length;
    return a.pts - pairs * 4;
  };
  return { kind: 'drop', c: v.canDrop.map((c) => [cost(c), c]).reduce((a, b) => (b[0] < a[0] ? b : a))[1] };
}

const maubinh = (v) => ({ kind: 'set', cards: mbArrange(v.hand) });

const BRAINS = { tienlen, xidach, poker, baicao: () => null, baucua, cheat, hearts, court, letter, feast, sam, phom, maubinh }; // bài cào has no choices
