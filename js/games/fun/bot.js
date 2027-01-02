// Bots for the party games. think(kind, view, pub, me, level, rng) sees only what that seat may see.
import { botPlay } from './wall.js';
import { botPlay as stackBot } from './stack.js';
import { botPlay as dashBot } from './dash.js';
import { botPlay as hopBot } from './hop.js';
import { landBot } from './land-bot.js';
import { islandBot } from './island-bot.js';
import { conquestBot } from './conquest-bot.js';
import { rank } from '../deck/cards.js';
import { TOPICS, CHAIN } from './content.js';
import { norm, syllables } from './bomb.js';
import { N } from './ships.js';
import { facesBot } from './faces.js';
import { pick, shuffle } from './util.js';
import * as dice from '../dice/bot.js';
import * as bones from '../domino/bot.js';
import * as tay from '../tay/bot.js';
import * as tay2 from '../tay/bot2.js';
import { endSum } from './domino.js';
import { botPlay as tenziBot } from '../dice/tenzi.js';
import { allLines, sidesOf, boxesOf } from './dots.js';
import { legal as legalQ, sow as sowQ } from './oanquan.js';
import { movable, target, abs as absL, HOME, TRACK } from './ludo.js';
import { bestMove as halmaBest, reach as halmaReach } from './halma.js';
import { isSuit as mjSuit } from './mahjong.js';
import { power as tcPower, setsOf as tcSets, fullSet as tcFull } from './tamcuc.js';
import { isWin as mxWin } from './xqmahjong.js';
import { arrange as tsArrange, locked as tsLocked, typeOf as tsType } from './tusac.js';
import { hot as slapHot } from './slap.js';
import { isTrue as bdTrue } from './bluffdeck.js';
import { forgeBot } from './forge-bot.js';
import { exists as bpExists, valid as bpValid, key as bpKey } from './bluffpoker.js';
import { west } from './west-bot.js';
import { caseBot } from './case-bot.js';
import { CLAIM as VA_CLAIM, blockers as vaBlock } from './roles.js';
import { best as pokerBest } from '../deck/poker.js';
import { legal as iceLegal, dropsPenguin } from './ice.js';
import { moves as towerMoves, risk as towerRisk } from './tower.js';
import { DECK as GREED_DECK, roundScore as greedScore, GOAL as GREED_GOAL } from './greed.js';
import { pokerRank } from '../deck/cards.js';
import { common as spotCommon } from './spot.js';
import { placements as goldPlaces, flip as goldFlip, GOALS as GOLD_GOALS, START as GOLD_START } from './gold.js';
import { BOARD, canBuild, canSell, canMortgage, houseCost, unmortgageCost, priceOf, bestFair } from './estate.js';

const rand = (lo, hi, rng) => lo + Math.floor(rng() * (hi - lo + 1));

function guess(v, _p, _me, level, rng) {
  if (level === 'easy' || v.mode === 'bomb') return { kind: 'guess', n: rand(v.lo, v.hi, rng) };
  const mid = Math.floor((v.lo + v.hi) / 2), wobble = level === 'hard' ? 0 : Math.floor((v.hi - v.lo) / 6);
  return { kind: 'guess', n: Math.min(v.hi, Math.max(v.lo, mid + rand(-wobble, wobble, rng))) };
}

// Lật hình: each bot remembers faces it has seen; easy ones forget fast.
const MEM = new Map();
function memory(v, _p, me, level, rng) {
  const key = `${me}:${v.gid}`, keep = { easy: 4, medium: 10, hard: Infinity }[level] ?? 10;
  const m = MEM.get(key) ?? new Map();
  v.faces.forEach((f, i) => { if (f && !v.taken[i]) { m.delete(i); m.set(i, f); } });
  while (m.size > keep) m.delete(m.keys().next().value);
  MEM.set(key, m);
  const dots = (x) => Number(x[0]) + Number(x[2]), same = (x, y) => (v.dom ? dots(x) + dots(y) === 12 : x === y); // LH5
  const free = v.faces.map((_, i) => i).filter((i) => !v.taken[i] && !v.open.includes(i));
  const known = [...m].filter(([i]) => free.includes(i));
  if (v.open.length) {
    const f = v.faces[v.open[0]], mate = known.find(([i, x]) => same(x, f) && i !== v.open[0]);
    if (mate) return { kind: 'flip', i: mate[0] };
  } else {
    const pair = known.find(([i, f]) => known.some(([j, x]) => j !== i && same(x, f)));
    if (pair) return { kind: 'flip', i: pair[0] };
  }
  const unknown = free.filter((i) => !m.has(i));
  return { kind: 'flip', i: pick(unknown.length ? unknown : free, rng) };
}

const oldmaid = (v, _p, _me, _l, rng) => ({ kind: 'draw', i: Math.floor(rng() * v.counts[v.from]) });

function gofish(v, _p, me, level, rng) {
  const by = {};
  for (const c of v.hand) by[rank(c)] = (by[rank(c)] ?? 0) + 1;
  const others = Object.keys(v.counts).filter((u) => u !== me && v.counts[u]);
  if (level === 'hard') { // remember who asked for what: they still hold it
    const hint = [...v.asks].reverse().find((a) => a.u !== me && by[a.r] && others.includes(a.u));
    if (hint) return { kind: 'ask', to: hint.u, rank: hint.r };
  }
  const ranks = Object.keys(by).map(Number);
  const r = level === 'easy' ? pick(ranks, rng) : ranks.sort((a, b) => by[b] - by[a])[0];
  return { kind: 'ask', to: pick(others, rng), rank: r };
}

function bomb(v, _p, _me, _l, rng) {
  const used = new Set(v.used);
  const pool = v.mode === 'chain' ? CHAIN.filter((w) => !v.need || syllables(w)[0] === v.need) : TOPICS[v.topic];
  const free = pool.map(norm).filter((w) => !used.has(w));
  return free.length ? { kind: 'word', text: pick(free, rng) } : null; // nothing fits: hold the bomb
}

const whomost = (_v, p, _me, _l, rng) => ({ kind: 'vote', to: pick(p.seats, rng) });

function ships(v, _p, me, level, rng) {
  if (v.phase === 'place') return { kind: 'ready' };
  const foe = Object.keys(v.boards).find((u) => u !== me), b = v.boards[foe];
  const shot = new Set(b.shots.map(([i]) => i)), sunkCells = new Set(b.sunk.flat());
  const free = [...Array(N * N).keys()].filter((i) => !shot.has(i));
  if (level !== 'easy') { // finish ships that were hit but not sunk
    const open = b.shots.filter(([i, hit]) => hit && !sunkCells.has(i)).map(([i]) => i);
    for (const i of open) {
      const r = Math.floor(i / N), c = i % N;
      const near = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([y, x]) => y >= 0 && y < N && x >= 0 && x < N).map(([y, x]) => y * N + x).filter((x) => !shot.has(x));
      if (near.length) return { kind: 'fire', i: pick(near, rng) };
    }
  }
  const checker = free.filter((i) => (Math.floor(i / N) + i) % 2 === 0); // every ship covers one of these
  return { kind: 'fire', i: pick(level === 'hard' && checker.length ? checker : free, rng) };
}

function liardice(v, _p, me, level, rng) {
  const others = v.total - v.dice.length, mine = (f) => v.dice.filter((d) => d === f).length;
  const expect = (f) => mine(f) + others / 6;
  if (v.bid && v.bid.u !== me) {
    const margin = level === 'easy' ? 2 + rng() * 2 : level === 'hard' ? 0.5 : 1;
    if (v.bid.count > expect(v.bid.face) + margin || v.bid.count >= v.total) return { kind: 'call' };
  }
  const faces = [1, 2, 3, 4, 5, 6].sort((a, b) => mine(b) - mine(a));
  const face = level === 'easy' ? 1 + Math.floor(rng() * 6) : faces[0];
  let count = Math.max(1, Math.floor(expect(face)) - (level === 'hard' ? 1 : 0));
  if (v.bid) while (!(count > v.bid.count || (count === v.bid.count && face > v.bid.face))) count++;
  return count > v.total ? { kind: 'call' } : { kind: 'bid', count, face };
}

function dots(v, _p, _me, level, rng) {
  const free = allLines(v.n).filter((k) => v.lines[k] == null);
  if (level === 'easy') return { kind: 'line', line: pick(free, rng) };
  const sides = (r, c) => sidesOf(r, c).filter((k) => v.lines[k] != null).length;
  const close = free.find((k) => boxesOf(v.n, k).some(([r, c]) => sides(r, c) === 3));
  if (close) return { kind: 'line', line: close };
  const safe = free.filter((k) => boxesOf(v.n, k).every(([r, c]) => sides(r, c) < 2)); // never hand over a third side
  return { kind: 'line', line: pick(safe.length ? safe : free, rng) };
}

function oanquan(v, p, me, level, rng) {
  const side = v.order.indexOf(me), g = { ...v, seats: v.order, turn: side, over: false };
  const opts = legalQ(g, side);
  if (level === 'easy') return { kind: 'sow', ...pick(opts, rng) };
  const value = (m) => {
    const { s, took } = sowQ(g, m.i, m.dir);
    if (level !== 'hard') return took;
    const reply = legalQ({ ...s, turn: 1 - side }, 1 - side).map((r) => sowQ({ ...s, turn: 1 - side }, r.i, r.dir).took);
    return took - Math.max(0, ...reply);
  };
  const scored = opts.map((m) => [value(m), m]);
  const best = Math.max(...scored.map(([x]) => x));
  return { kind: 'sow', ...pick(scored.filter(([x]) => x === best).map(([, m]) => m), rng) };
}

function ludo(v, _p, me, level, rng) {
  if (v.die == null) return { kind: 'roll' };
  const g = { ...v, seats: v.order };
  const can = movable(g, me);
  if (level === 'easy') return { kind: 'move', h: pick(can, rng) };
  const worth = (h) => {
    const to = target(g, me, h, v.die), a = absL(g, me, to);
    const kick = a != null && v.order.some((u) => u !== me && v.horses[u].some((q) => absL(g, u, q) === a));
    return (kick ? 50 : 0) + (to === HOME ? 40 : 0) + (to === 0 ? 30 : 0) + (to >= TRACK ? 20 : 0) + v.horses[me][h] / 10;
  };
  return { kind: 'move', h: can.sort((a, b) => worth(b) - worth(a))[0] };
}

function quiz(v, _p, _me, level, rng) {
  if (!v.q || v.mine != null) return null;
  const right = rng() < (level === 'easy' ? 0.45 : level === 'hard' ? 0.85 : 0.65); // DV5
  const wrong = v.q.a.map((_, i) => i).filter((i) => i !== v.key);
  return { kind: 'answer', i: right ? v.key : wrong[Math.floor(rng() * wrong.length)] };
}

// Tỷ phú đất Việt: keep a cash cushion, buy and build when it is safe, never proposes trades.
function estate(v, _p, me, level) {
  const keep = { easy: 0, medium: 150, hard: 250 }[level];
  const mineCells = Object.keys(v.owner).filter((i) => v.owner[i] === me).map(Number);
  const cash = v.cash[me];
  const cheapest = (list, cost) => list.sort((a, b) => cost(a) - cost(b))[0];
  const manageOrEnd = (endAct) => {
    if (level !== 'easy') {
      const un = cheapest(mineCells.filter((i) => v.mort[i] && cash - unmortgageCost(v, i) >= keep * 2), (i) => unmortgageCost(v, i));
      if (un != null) return { kind: 'unmortgage', cell: un };
      const b = cheapest(mineCells.filter((i) => !canBuild(v, me, i) && cash - houseCost(i) >= keep * 2), houseCost);
      if (b != null) return { kind: 'build', cell: b };
    }
    return endAct;
  };
  // how much a cell is worth to someone, more if it would complete a group for them
  const worthTo = (u, i, owner = v.owner) => {
    const c = BOARD[i];
    let w = v.mort[i] ? priceOf(v, i) / 2 : priceOf(v, i);
    if (c.type === 'land' && BOARD.every((x, j) => x.group !== c.group || x.type !== 'land' || j === i || owner[j] === u)) w *= 1.6;
    return w;
  };
  if (v.phase === 'roll') {
    if (v.jailed[me] != null && v.tickets?.[me]) return { kind: 'useTicket' };
    if (v.jailed[me] != null && level !== 'easy' && cash >= 50 + keep) return { kind: 'payJail' };
    return manageOrEnd({ kind: 'roll' });
  }
  if (v.phase === 'buy') return cash - priceOf(v, v.pos[me]) >= keep ? { kind: 'buy' } : { kind: 'pass' };
  if (v.phase === 'fair') return { kind: 'fair', cell: bestFair(v, me) };
  if (v.phase === 'fly') { // an empty land it can afford, else round to Xuất phát for the bonus
    const free = BOARD.map((_, i) => i).filter((i) => BOARD[i].type === 'land' && v.owner[i] == null && cash - priceOf(v, i) >= keep);
    return { kind: 'fly', cell: level === 'easy' || !free.length ? 0 : free.sort((a, b) => priceOf(v, b) - priceOf(v, a))[0] };
  }
  if (v.phase === 'auction') {
    const a = v.auction, limit = Math.min(worthTo(me, a.cell) * { easy: 0.6, medium: 0.9, hard: 1.05 }[level], cash - keep);
    const next = Math.max(10, a.bid + 10);
    return next <= limit ? { kind: 'bid', amount: next } : { kind: 'pass' };
  }
  if (v.phase === 'trade') {
    const t = v.trade, after = { ...v.owner };
    for (const i of t.give.cells) after[i] = me;
    for (const i of t.get.cells) after[i] = t.from;
    const gain = t.give.cash + t.give.cells.reduce((s, i) => s + worthTo(me, i, after), 0);
    const loss = t.get.cash + t.get.cells.reduce((s, i) => s + worthTo(me, i), 0);
    const helpsThem = t.get.cells.some((i) => worthTo(t.from, i, after) > (v.mort[i] ? priceOf(v, i) / 2 : priceOf(v, i)));
    return { kind: 'answer', ok: gain >= loss * (level === 'easy' ? 1 : 1.2) && (level === 'easy' || !helpsThem) };
  }
  if (v.phase === 'debt') {
    if (cash >= v.debt.amount) return { kind: 'pay' };
    const s = cheapest(mineCells.filter((i) => !canSell(v, me, i)), houseCost);
    if (s != null) return { kind: 'sell', cell: s };
    const m = cheapest(mineCells.filter((i) => !canMortgage(v, me, i)), (i) => priceOf(v, i));
    return m != null ? { kind: 'mortgage', cell: m } : { kind: 'bankrupt' };
  }
  return manageOrEnd({ kind: 'endTurn' });
}

// Cờ nhảy: the move that gains most toward the target tip; easy bots sometimes take any move
function halma(v, _p, me, level, rng) {
  if (level === 'easy' && rng() < 0.3) {
    const k = v.seats.indexOf(me), mine = v.at.flatMap((x, i) => (x === k && halmaReach(v, i).length ? [i] : []));
    if (mine.length) { const from = pick(mine, rng); return { kind: 'move', from, to: pick(halmaReach(v, from), rng) }; }
  }
  const m = halmaBest(v, me);
  return m ? { kind: 'move', from: m.from, to: m.to } : null;
}

// The points a tile would score right now (DM8, DM10, DM12)
function domGain(v, [i, end, out]) {
  const t = v.hand[i];
  if (!v.ends) return 0;
  const val = v.slots.find(([s]) => s === end)[1], o = out ?? (t[0] === val ? t[1] : t[0]), n = t[0] + t[1] - o, g = { line: [...v.line], U: [...v.U], D: [...v.D] };
  if (end === 'L') g.line.unshift([o, n]); else if (end === 'R') g.line.push([n, o]); else g[end].push([n, o]);
  if (v.mode === 'bergen') { const L = g.line[0], R = g.line.at(-1); return L[0] !== R[1] ? 0 : L[0] === L[1] || R[0] === R[1] ? 3 : 2; }
  const s = endSum(g);
  return ['fives', 'allfives'].includes(v.mode) && s % 5 === 0 ? s : 0;
}
function domino(v, _p, _me, level, rng) {
  if (v.mode === 'blind' && !v.flip) return { kind: 'flip' };
  if (v.can.length && v.mode !== 'draw' && v.mode !== 'block') {
    const w = ([i, , out]) => (v.hand ? (v.hand[i][0] + v.hand[i][1]) / 10 - (v.mode === 'matador' && (v.hand[i][0] + v.hand[i][1]) % 7 === 0 ? 5 : 0) - (v.mode === 'matador' && out === 0 ? 0.3 : 0) : 0);
    const c = level === 'easy' || !v.hand ? pick(v.can, rng) : v.can.reduce((b, x) => (domGain(v, x) + w(x) > domGain(v, b) + w(b) ? x : b));
    return { kind: 'play', tile: c[0], end: c[1], out: c[2] };
  }
  if (v.can.length) {
    // hard: shed the heaviest tile first, easy: anything that fits
    const [i, end] = level === 'easy' ? pick(v.can, rng) : v.can.reduce((b, c) => (v.hand[c[0]][0] + v.hand[c[0]][1] > v.hand[b[0]][0] + v.hand[b[0]][1] ? c : b));
    return { kind: 'play', tile: i, end };
  }
  return { kind: v.pile ? 'draw' : 'pass' };
}

function loto(v, _p, _me, level, rng) {
  if (v.auto || !v.cards || v.winners.includes(_me)) return null;
  const nums = v.cards.flat(2).filter((n) => n > 0);
  const todo = nums.filter((n) => v.calls.includes(n) && !v.marks.includes(n));
  if (todo.length && (level !== 'easy' || rng() < 0.7)) return { kind: 'mark', n: todo[0] };
  const ready = v.cards.some((card) => card.some((row) => row.filter((n) => n > 0).every((n) => v.marks.includes(n))));
  return ready && !v.locked ? { kind: 'kinh' } : null;
}

// Mạt chược: keep tiles that touch others, throw the loneliest one.
const mjKeep = (hand, k) => {
  let s = 0;
  for (const x of hand) {
    if (x === k) s += 3;
    else if (mjSuit(k) && mjSuit(x) && Math.floor(x / 9) === Math.floor(k / 9)) s += Math.abs(x - k) === 1 ? 2 : Math.abs(x - k) === 2 ? 1 : 0;
  }
  return s - 3; // the tile itself counted once above
};
function mahjong(v, _p, _me, level, rng) {
  if (v.phase === 'claim') {
    const o = v.claim.mine ?? [];
    if (o.includes('win')) return { kind: 'win' };
    if (o.includes('kong') && level !== 'easy') return { kind: 'kong' };
    if (o.includes('pung') && (level !== 'easy' || rng() < 0.5)) return { kind: 'pung' };
    if (o.includes('chow') && level === 'hard' && v.claim.chows.length) return { kind: 'chow', use: v.claim.chows[0] };
    return { kind: 'pass' };
  }
  if (v.canTsumo) return { kind: 'tsumo' };
  if (v.kongs.length && level !== 'easy') return { kind: 'kong', tile: v.kongs[0] };
  const hand = v.hand;
  if (level === 'easy' && rng() < 0.3) return { kind: 'discard', tile: pick(hand, rng) };
  const tile = hand.reduce((b, k) => (mjKeep(hand, k) < mjKeep(hand, b) ? k : b));
  return { kind: 'discard', tile };
}

// realtime games: a bot gets a chance about every second, so its odds per chance set its speed
const quick = { easy: 0.25, medium: 0.45, hard: 0.7 };
function slap(v, _p, _me, level, rng) {
  const m = v.mid, hot = slapHot({ mid: m, ten: v.ten }); // v.mid keeps the last 3 cards, enough for every rule
  return hot && rng() < (quick[level] ?? 0.45) ? { kind: 'slap', at: v.flips } : null;
}
function spot(v, _p, _me, level, rng) {
  if (!v.mine || !v.mid || v.locked) return null;
  return rng() < (quick[level] ?? 0.45) / 2 ? { kind: 'tap', sym: spotCommon(v.mine, v.mid), at: v.at } : null;
}

function gold(v, _p, me, level, rng) {
  const hand = v.hand, idx = (t) => hand.findIndex((c) => c.t === t);
  if (level === 'easy' && rng() < 0.3) return { kind: 'discard', i: Math.floor(rng() * hand.length) };
  const known = v.peeks.find((p) => p.gold)?.goal;
  const targets = known != null ? [known] : [0, 1, 2].filter((k) => !v.revealed[k] && !v.peeks.some((p) => p.goal === k));
  const aim = (targets.length ? targets : [0, 1, 2]).map((k) => GOLD_GOALS[k]);
  const dist = (r, c) => Math.min(...aim.map(([a, b]) => Math.abs(a - r) + Math.abs(b - c)));
  const others = v.seats.filter((u) => u !== me);
  const paths = hand.map((c, i) => [c, i]).filter(([c]) => c.t === 'path');
  // d: how close the tunnel's open exits get to the target; a card that closes the way scores badly
  const exitDist = (r, c, s) => {
    const ds = [[-1, 0], [0, 1], [1, 0], [0, -1]].flatMap(([dr, dc], k) => {
      const nr = r + dr, nc = c + dc;
      if (s[k] !== '1' || nr < 0 || nc < 0 || nr > 4 || nc > 8) return [];
      const goal = GOLD_GOALS.some(([a, b]) => a === nr && b === nc);
      return goal || !v.board[nr * 9 + nc] ? [dist(nr, nc)] : [];
    });
    return ds.length ? Math.min(...ds) : 99;
  };
  const options = (dead) => paths.filter(([c]) => c.dead === dead).flatMap(([c, i]) => goldPlaces(v, c).map((p) => ({ ...p, i, d: dead ? dist(p.r, p.c) : exitDist(p.r, p.c, p.flip ? goldFlip(c.s) : c.s) })));
  const discard = () => ({ kind: 'discard', i: Math.max(0, hand.findIndex((c) => (v.role === 'bad' ? c.t === 'fix' || (c.t === 'path' && !c.dead) : c.dead || c.t === 'collapse'))) });
  if (v.role === 'bad') {
    const block = options(true).sort((a, b) => a.d - b.d)[0];
    if (block && !v.broken[me]) return { kind: 'path', i: block.i, r: block.r, c: block.c, flip: block.flip };
    if (idx('collapse') >= 0) {
      const cells = v.board.map((c, k) => (c && !c.start && !c.goal ? [Math.floor(k / 9), k % 9] : null)).filter(Boolean).sort((a, b) => dist(...a) - dist(...b));
      if (cells.length) return { kind: 'collapse', i: idx('collapse'), r: cells[0][0], c: cells[0][1] };
    }
    const victim = others.filter((u) => !v.broken[u]).sort((a, b) => v.suspect[a] - v.suspect[b])[0];
    if (idx('break') >= 0 && victim) return { kind: 'break', i: idx('break'), target: victim };
    if (idx('fix') >= 0 && v.broken[me]) return { kind: 'fix', i: idx('fix'), target: me };
    const away = options(false).sort((a, b) => b.d - a.d)[0];
    if (away && !v.broken[me]) return { kind: 'path', i: away.i, r: away.r, c: away.c, flip: away.flip };
    return discard();
  }
  if (idx('fix') >= 0) {
    const friend = [me, ...others].find((u) => v.broken[u] && v.suspect[u] === 0);
    if (friend) return { kind: 'fix', i: idx('fix'), target: friend };
  }
  if (idx('peek') >= 0 && known == null && targets.length > 1) return { kind: 'peek', i: idx('peek'), goal: targets[0] };
  const here = dist(...GOLD_START);
  const best = !v.broken[me] && options(false).sort((a, b) => a.d - b.d)[0];
  if (best && best.d <= here) return { kind: 'path', i: best.i, r: best.r, c: best.c, flip: best.flip };
  const bad = others.filter((u) => !v.broken[u] && v.suspect[u] > 0).sort((a, b) => v.suspect[b] - v.suspect[a])[0];
  if (idx('break') >= 0 && bad) return { kind: 'break', i: idx('break'), target: bad };
  if (best) return { kind: 'path', i: best.i, r: best.r, c: best.c, flip: best.flip };
  return discard();
}

// Bài nói dối: play true cards when it has them, else one lie. Call when the claim cannot fit what is left
// in the deck (8 table-or-Joker cards in all), otherwise now and then, more often for bigger claims.
function bluffdeck(v, _p, _me, level, rng) {
  if (v.must) return { kind: 'call' };
  const good = v.hand.filter((c) => bdTrue(c, v.table));
  if (v.last) {
    if (v.last.n + good.length > 8) return { kind: 'call' };
    const p = (level === 'easy' ? 0.15 : 0.25) + 0.12 * (v.last.n - 1) + (v.hand.length && !good.length ? 0.2 : 0);
    if (rng() < p) return { kind: 'call' };
  }
  if (good.length) return { kind: 'play', ids: good.slice(0, 1 + Math.floor(rng() * Math.min(3, good.length))) };
  return { kind: 'play', ids: [pick(v.hand, rng)] };
}

// Poker nói dối: guess the other hands by dealing the unseen cards at random many times,
// call when the bid looks unlikely, else make the smallest raise that still looks likely.
const BP_BIDS = (() => {
  const out = [];
  for (let type = 0; type <= 8; type++) for (let r = 2; r <= 14; r++) {
    if (type === 2 || type === 6) for (let r2 = 2; r2 <= 14; r2++) out.push({ type, r, r2 });
    else out.push({ type, r });
  }
  return out.filter(bpValid).sort((a, b) => bpKey(a) - bpKey(b));
})();
function bluffpoker(v, _p, _me, level, rng) {
  const unseen = [...Array(52).keys()].filter((c) => !v.hand.includes(c));
  const n = level === 'easy' ? 20 : level === 'hard' ? 120 : 60;
  const pools = Array.from({ length: n }, () => [...v.hand, ...shuffle(unseen, rng).slice(0, v.total - v.hand.length)]);
  const P = (b) => pools.filter((p) => bpExists(b, p)).length / n;
  const doubt = level === 'easy' ? 0.3 : 0.5, safe = level === 'easy' ? 0.4 : 0.6;
  if (v.bid && P(v.bid) < doubt) return { kind: 'call' };
  const from = v.bid ? BP_BIDS.findIndex((b) => bpKey(b) > bpKey(v.bid)) : 0;
  if (from < 0) return { kind: 'call' };
  for (const b of BP_BIDS.slice(from, from + 150)) if (P(b) >= safe) return { kind: 'bid', ...b };
  return v.bid ? { kind: 'call' } : { kind: 'bid', ...BP_BIDS[0] };
}

// Mạo danh: mostly honest. Challenge when all 3 cards of the claimed role are in sight (face up or in its own hand).
const VA_VALUE = { witch: 5, chief: 4, thief: 3, merchant: 2, healer: 1 };
function roles(v, _p, me, level, rng) {
  const mine = v.cards[me].filter((c) => !c.up).map((c) => c.role);
  const seen = (role) => Object.values(v.cards).flat().filter((c) => c.role === role).length;
  const live = Object.keys(v.cards).filter((u) => u !== me && !v.out.includes(u));
  const richest = [...live].sort((a, b) => v.coins[b] - v.coins[a])[0];
  const lie = level === 'easy' ? 0.1 : 0.25, doubt = level === 'easy' ? 0.02 : 0.08;
  if (v.phase === 'lose') return { kind: 'lose', i: v.cards[me].map((c, i) => [c, i]).filter(([c]) => !c.up).sort((a, b) => VA_VALUE[a[0].role] - VA_VALUE[b[0].role])[0][1] };
  if (v.phase === 'swap') {
    const order = v.swapOpts.map((r, i) => [r, i]).sort((a, b) => VA_VALUE[b[0]] - VA_VALUE[a[0]]);
    const keep = [];
    for (const [r, i] of order) if (keep.length < mine.length && !keep.some((j) => v.swapOpts[j] === r)) keep.push(i);
    for (const [, i] of order) if (keep.length < mine.length && !keep.includes(i)) keep.push(i);
    return { kind: 'swap', keep };
  }
  if (v.phase === 'act') {
    const c = v.coins[me];
    if (c >= 10 || (c >= 7 && rng() < 0.7)) return { kind: 'banish', target: pick(live, rng) };
    if (mine.includes('witch') && c >= 3) return { kind: 'hex', target: pick(live, rng) };
    if (mine.includes('chief')) return { kind: 'tax' };
    if (mine.includes('thief') && v.coins[richest] > 0) return { kind: 'steal', target: richest };
    if (mine.includes('merchant') && rng() < 0.4) return { kind: 'swap' };
    if (v.court && mine.includes('healer') && !v.peek && rng() < 0.3) return { kind: 'peek', target: pick(live, rng) };
    if (rng() < lie) return { kind: 'tax' };
    return { kind: rng() < 0.5 ? 'aid' : 'income' };
  }
  if (v.phase === 'react') {
    const { kind, target } = v.pending, role = VA_CLAIM[kind];
    if (role && seen(role) >= 3) return { kind: 'challenge' };
    const can = vaBlock(v.court, kind).filter(() => kind === 'aid' || target === me);
    const own = can.find((r) => mine.includes(r));
    if (own && (kind !== 'aid' || rng() < 0.5)) return { kind: 'block', role: own };
    if (kind === 'hex' && target === me && can.length && (mine.length === 1 ? rng() < 0.6 : rng() < lie)) return { kind: 'block', role: can[0] };
    if (kind === 'steal' && !v.court && target === me && rng() < lie) return { kind: 'block', role: 'thief' };
    if (role && rng() < doubt) return { kind: 'challenge' };
    return { kind: 'pass' };
  }
  if (seen(v.block.role) >= 3 || rng() < doubt) return { kind: 'challenge' };
  return { kind: 'pass' };
}

// Poker đạn: bet on the hand's type, fold weak hands when the stake is high, keep groups when drawing.
// Hand type from 2 to 7 known cards; pokerBest only ranks 5 or 7.
function pokerType(cards) {
  if (cards.length === 6) return Math.max(...cards.map((_, i) => pokerBest(cards.filter((__, k) => k !== i))[0]));
  if (cards.length >= 5) return pokerBest(cards)[0];
  return new Set(cards.map(pokerRank)).size < cards.length ? 1 : 0;
}
function gunpoker(v, _p, _me, level, rng) {
  const type = pokerType([...v.hand, ...(v.board ?? [])]);
  if (v.holdem) {
    if (v.phase === 'draw') return { kind: 'draw', drop: type ? [] : v.hand.map((c, i) => [c, i]).filter(([c]) => pokerRank(c) < 10).map(([, i]) => i) };
    const shared = v.board.length >= 3 ? pokerType(v.board) : 0; // a pair lying on the table helps everyone
    const edge = type - shared;
    if (edge > 0 && v.stake < 6 && rng() < (level === 'easy' ? 0.1 : 0.2) + 0.08 * type) return { kind: 'raise', to: v.stake + 1 };
    if (edge <= 0 && v.stake >= 3 && v.phase !== 'bet1' && rng() < (level === 'easy' ? 0.3 : 0.6)) return { kind: 'fold' };
    return { kind: 'call' };
  }
  if (v.phase === 'draw') {
    if (type >= 4) return { kind: 'draw', drop: [] };
    const n = {};
    for (const c of v.hand) n[pokerRank(c)] = (n[pokerRank(c)] ?? 0) + 1;
    let drop = v.hand.map((c, i) => [c, i]).filter(([c]) => n[pokerRank(c)] === 1);
    if (type === 0) drop = drop.sort((a, b) => pokerRank(a[0]) - pokerRank(b[0])).slice(0, 3); // keep the two highest
    return { kind: 'draw', drop: drop.map(([, i]) => i) };
  }
  const bold = level === 'easy' ? 0.2 : 0.45;
  if (type >= 3 && v.stake < 6 && rng() < bold + 0.1 * type) return { kind: 'raise', to: Math.min(6, v.stake + 1 + (type >= 6 ? 1 : 0)) };
  if (v.phase === 'bet2' && type === 0 && v.stake >= 2 && rng() < 0.7) return { kind: 'fold' };
  if (type === 0 && v.stake >= 4) return { kind: 'fold' };
  return { kind: 'call' };
}

// Tham thì thâm: count the cards not yet seen, stay when the chance to bust gets too high.
function greed(v, _p, me, level, rng) {
  const ins = Object.keys(v.p).filter((u) => v.p[u].state === 'in');
  if (v.phase === 'target') {
    const others = ins.filter((u) => u !== me);
    if (!others.length) return { kind: 'target', who: me };
    const by = (f) => [...others].sort((a, b) => f(b) - f(a))[0];
    return { kind: 'target', who: v.pending === 'freeze' ? by((u) => greedScore(v.p[u])) : by((u) => v.p[u].cards.length) };
  }
  const mine = v.p[me];
  const seen = [...Object.values(v.p).flatMap((p) => [...p.cards, ...p.mods]), ...v.discard];
  const left = [...GREED_DECK];
  for (const c of seen) { const i = left.indexOf(c); if (i >= 0) left.splice(i, 1); }
  const risky = left.filter((c) => mine.cards.includes(c)).length / Math.max(1, left.length);
  const limit = level === 'easy' ? 0.45 : level === 'hard' ? 0.25 : 0.32;
  if (v.scores[me] + greedScore(mine) >= GREED_GOAL && rng() < 0.9) return { kind: 'stay' };
  if (mine.charm || risky < limit) return { kind: 'hit' };
  return { kind: 'stay' };
}

// Phá băng: never drop the penguin if a safe block is left; hard bots prefer blocks that knock others loose.
function ice(v, _p, _me, level, rng) {
  const all = iceLegal(v.cells);
  const safe = all.filter((i) => !dropsPenguin(v.cells, i));
  const pool = safe.length ? safe : all;
  return { kind: 'hit', i: pool[Math.floor(rng() * pool.length)] };
}
// Rút gỗ tháp: easy bots pick any block under 30% risk, hard bots the safest one.
function tower(v, _p, _me, level, rng) {
  const g = { levels: v.levels };
  const m = towerMoves(g).map((x) => ({ ...x, r: towerRisk(g, x.level, x.slot) })).sort((a, b) => a.r - b.r);
  const pool = level === 'hard' ? m.slice(0, 3) : m.filter((x) => x.r < 0.3);
  const p = (pool.length ? pool : m)[Math.floor(rng() * (pool.length || m.length))];
  return { kind: 'pull', level: p.level, slot: p.slot };
}
// Cá sấu răng, Hải tặc đâm thùng: pure luck.
function pickFree(v, _p, _me, _level, rng) {
  const free = v.pressed.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0);
  return { kind: 'pick', i: free[Math.floor(rng() * free.length)] };
}

// Tứ sắc: take a card when it leaves no more loose cards than before (a loose one is discarded right after), throw the loose card with the fewest partners.
function tusac(v, _p, _me, level, rng) {
  const hand = v.hand, less = (use) => { const h = [...hand]; for (const k of use) h.splice(h.indexOf(k), 1); return h; }, loose = (h) => tsArrange(h).loose.length;
  if (v.canWin || v.claim?.win) return { kind: 'win' };
  if (v.claim) {
    if (level === 'easy' && rng() < 0.4) return { kind: 'pass' };
    const now = loose(hand), card = v.open.card;
    const ways = v.claim.eats.map((use) => ({ act: { kind: 'eat', use }, n: loose(less(use)) }));
    if (v.claim.khap) ways.push({ act: { kind: 'khap' }, n: loose(less([card, card])) });
    const best = ways.sort((a, b) => a.n - b.n || b.act.use?.length - a.act.use?.length)[0];
    return best && best.n <= now ? best.act : { kind: 'pass' };
  }
  if (v.phase === 'draw') return { kind: 'draw' };
  const cands = tsArrange(hand).loose, from = cands.length ? cands : hand.filter((k) => !tsLocked(hand, k));
  if (level === 'easy') return { kind: 'discard', card: pick(from, rng) };
  const seen = [...Object.values(v.discards).flat(), ...Object.values(v.melds).flat().flatMap((m) => m.cards)];
  const friends = (k) => { // cards still out that could pair with k, plus trio partners already in the hand
    const t = tsType(k), trio = t === 6 ? [6, 13, 20, 27] : (t < 3 ? [0, 1, 2] : [3, 4, 5]).map((x) => k - t + x);
    const out = 4 - [...seen, ...hand].filter((x) => x === k).length;
    return (level === 'hard' ? out : 0) + 2 * trio.filter((x) => x !== k && hand.includes(x) && !tsLocked(hand, x)).length;
  };
  return { kind: 'discard', card: from.reduce((a, b) => (friends(b) < friends(a) ? b : a)) };
}

// Tam Cúc: counts what is still out. A set is worth playing when few unseen cards can beat it.
function tamcuc(v, _p, me, level, rng) {
  if (v.phase === 'show') return { kind: 'show', yes: true };
  const hand = [...v.hand].sort((a, b) => tcPower([a]) - tcPower([b])), low = hand.slice(0, v.need || 1);
  if (v.phase === 'dump') return { kind: 'play', cards: low };
  const out = tcFull(); // shortcut: only the last trick is remembered, not every card played this hand
  for (const k of [...v.hand, ...(v.last?.plays ?? []).flatMap((p) => p.cards ?? [])]) { const i = out.indexOf(k); if (i >= 0) out.splice(i, 1); }
  const left = v.counts[me], others = v.seats.length - 1, held = Math.min(1, (left * others) / Math.max(1, out.length));
  const chance = (cards) => {
    const p = tcPower(cards);
    if (cards.length === 1) return (1 - held * 0.75) ** out.filter((k) => tcPower([k]) > p).length;
    const better = tcSets(out).filter((s) => s.length === cards.length && tcPower(s) > p).length;
    return (1 - (cards.length === 2 ? 0.16 : 0.1) * held) ** better;
  };
  const noise = () => rng() * (level === 'easy' ? 1.2 : level === 'medium' ? 0.25 : 0.05);
  if (v.phase === 'lead') { // win big, or get rid of a small card
    const best = v.sets.map((s) => ({ s, v: chance(s) * s.length * v.seats.length - (s.length === 1 ? 0.12 * tcPower(s) * (1 - chance(s)) : 0) + noise() })).sort((a, b) => b.v - a.v)[0];
    return { kind: 'play', cards: best.s };
  }
  const mine = tcSets(v.hand).filter((s) => s.length === v.need).map((s) => ({ s, c: chance(s) + noise() * 0.3 })).sort((a, b) => a.c - b.c);
  const good = mine.find((x) => x.c > (level === 'hard' ? 0.45 : 0.35)); // the cheapest set that should be enough
  return { kind: 'play', cards: good ? good.s : v.need > 1 && mine.length ? mine.at(-1).s : low };
}

// Mạt chược cờ tướng: keep the four tiles that most unseen tiles can finish, now or one draw later.
function xqmahjong(v, _p, _me, level, rng) {
  if (v.canWin) return { kind: 'win' };
  if (level === 'easy' && rng() < 0.35) return { kind: 'discard', card: pick(v.hand, rng) };
  const out = tcFull(); for (const k of [...v.hand, ...Object.values(v.discards).flat()]) { const i = out.indexOf(k); if (i >= 0) out.splice(i, 1); }
  const kinds = [...new Set(out)], count = (k) => out.filter((x) => x === k).length, drop = (h, i) => h.filter((_, j) => j !== i);
  const outs = (h) => kinds.reduce((n, k) => n + (mxWin([...h, k]) ? count(k) : 0), 0);
  const value = (h) => { const now = outs(h); return now * 40 + (level === 'medium' && now ? 0 : kinds.reduce((n, k) => { const h5 = [...h, k]; return n + count(k) * Math.max(...h5.map((_, i) => outs(drop(h5, i)))); }, 0)); };
  let best = null, top = -1;
  v.hand.forEach((k, i) => { if (v.hand.indexOf(k) !== i) return; const x = value(drop(v.hand, i)) + rng(); if (x > top) { top = x; best = k; } });
  return { kind: 'discard', card: best };
}

// CH6: solves now and then, so people get time to think
const solver = (v, _p, _me, level, rng) => (v.key && rng() < (level === 'easy' ? 0.04 : level === 'hard' ? 0.12 : 0.07) ? { kind: 'try', ...v.key } : null);

const DICE = Object.fromEntries(Object.entries({ ...dice, ...bones, trio: tay.trio, skull: tay.skull, wine: tay.wine, spy: tay.spy, rats: tay.rats, cuttle: tay.cuttle, regicide: tay.regicide, ...tay2 }).map(([k, f]) => [k, (v, _p, me, level, rng) => f(v, me, level, rng)]));
const BRAINS = { ...DICE, forge: (v, _p, me, level, rng) => forgeBot(v, me, level, rng), tenzi: (_v, p, me, level, rng) => tenziBot(p.view, me, level, rng), faces: (v, _p, _me, level, rng) => facesBot(v, level, rng), conquest: (v, _p, me, level, rng) => conquestBot(v, me, level, rng), island: (v, _p, me, level, rng) => islandBot(v, me, level, rng), land: (_v, p, me, level, rng) => landBot(p.view, me, level, rng), wall: (_v, p, me, level, rng) => botPlay(p.view, me, level, rng), stack: (_v, p, me, level, rng) => stackBot(p.view, me, level, rng), dash: (_v, p, me, level, rng) => dashBot(p.view, me, level, rng), hop: (_v, p, me, level, rng) => hopBot(p.view, me, level, rng), jumble: solver, rebus: solver, west, case: caseBot, ice, tower, croc: pickFree, pirate: pickFree, greed, gunpoker, roles, bluffpoker, bluffdeck, guess, memory, oldmaid, gofish, bomb, whomost, ships, liardice, dots, oanquan, ludo, quiz, estate, halma, domino, loto, mahjong, tusac, tamcuc, xqmahjong, slap, spot, gold };
export function think(kind, view, pub, me, level, rng = Math.random) {
  return view && BRAINS[kind] ? BRAINS[kind](view, pub, me, level, rng) : null;
}
