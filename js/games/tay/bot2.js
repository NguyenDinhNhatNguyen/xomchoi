// Bots for the second set of card games: (view of their own seat, me, level, rng) -> act.
import { pick, shuffle } from '../fun/util.js';
import { suit, pokerRank } from '../deck/cards.js';
import * as F from './fox.js';
import * as P from './parade.js';
import * as A from './safari.js';
import * as Z from './second.js';
import * as N from './ninety.js';
import * as L from './flags.js';
import * as G from './haggis.js';
import * as T from './tichu.js';
import * as X from './rummi.js';

const top = (list, f) => { let best = list[0], b = -Infinity; for (const x of list) { const v = f(x); if (v > b) { b = v; best = x; } } return best; };
const range = (n) => Array.from({ length: n }, (_, i) => i);
const sloppy = (level, rng) => level === 'easy' && rng() < 0.5;

// ---------- Cáo trong rừng ----------
export function fox(v, me, level, rng) {
  const trump = F.suitOf(v.decree), won = v.won[me], left = v.hand.length, foe = v.seats.find((u) => u !== me);
  const avoid = won >= 9 || (won <= 3 && v.won[foe] >= 6 && left <= 5 && won + left < 7); // greedy or humble
  const seen = new Set([v.decree, ...v.hand, ...v.table.map((t) => t.c)]), rest = range(33).filter((c) => !seen.has(c));
  if (v.phase === 'fox') { // make the suit I hold most the trump
    const n = (s) => v.hand.filter((c) => F.suitOf(c) === s).reduce((a, c) => a + F.rankOf(c), 0), s = top([0, 1, 2], (x) => n(x) * (avoid ? -1 : 1)), c = v.hand.filter((x) => F.suitOf(x) === s).sort((a, b) => a - b)[0];
    return s === trump || c === undefined || sloppy(level, rng) ? { kind: 'keep' } : { kind: 'swap', c };
  }
  if (v.phase === 'wood') return { kind: 'bury', c: top(v.hand, (c) => (F.suitOf(c) === trump ? -20 : 0) + (avoid ? F.rankOf(c) : -F.rankOf(c)) + (F.rankOf(c) === 1 ? -4 : 0)) };
  if (sloppy(level, rng)) return { kind: 'play', c: pick(v.can, rng) };
  const lead = v.table[0]?.c;
  if (lead !== undefined) {
    const wins = v.can.filter((c) => F.winner(lead, c, trump) === 1), lose = v.can.filter((c) => !wins.includes(c)), cost = (c) => F.rankOf(c) + (F.suitOf(c) === trump ? 12 : 0);
    const go = avoid ? (lose.length ? top(lose, cost) : top(wins, cost)) : wins.length ? top(wins, (c) => -cost(c)) : top(lose, (c) => -cost(c) + (F.rankOf(c) === 1 ? 5 : 0) - (F.rankOf(c) === 7 ? 4 : 0));
    return { kind: 'play', c: go };
  }
  const p = (c) => { const back = rest.filter((x) => F.suitOf(x) === F.suitOf(c)), pool = back.length ? back : rest; return pool.filter((x) => F.winner(c, x, trump) === 0).length / Math.max(1, pool.length); };
  return { kind: 'play', c: top(v.can, (c) => (avoid ? -p(c) : p(c)) + rng() * 0.05 - (F.rankOf(c) === 7 && !avoid ? 0.1 : 0)) };
}

// ---------- Đoàn diễu hành ----------
export function parade(v, me, level, rng) {
  if (v.phase === 'keep') {
    const pairs = v.hand.flatMap((a, i) => v.hand.slice(i + 1).map((b) => [a, b]));
    return { kind: 'drop', cards: top(pairs, (d) => -P.scoreAll({ ...v.piles, [me]: [...v.piles[me], ...v.hand.filter((c) => !d.includes(c))] })[me].total) };
  }
  if (sloppy(level, rng)) return { kind: 'play', c: pick(v.hand, rng) };
  const mine = v.piles[me], now = P.scoreAll(v.piles)[me].total;
  return { kind: 'play', c: top(v.hand, (c) => {
    const got = P.taken(v.line, c), then = P.scoreAll({ ...v.piles, [me]: [...mine, ...got] })[me].total;
    const news = new Set(got.map(P.col).filter((k) => !mine.some((x) => P.col(x) === k))).size;
    return -(then - now) - got.length * 0.6 - news * 0.8 + P.num(c) * (got.length ? 0 : 0.12) + rng() * 0.1;
  }) };
}

// ---------- Đi săn ảnh ----------
export function safari(v, me, level, rng) {
  const open = v.left.flatMap((n, i) => (n ? [i] : []));
  if (sloppy(level, rng)) return { kind: 'play', c: pick(v.hand, rng), take: open.length ? pick(open, rng) : null };
  const others = v.seats.filter((u) => u !== me), all = [];
  for (const c of v.hand) for (const t of open.length ? open : [null]) all.push({ kind: 'play', c, take: t });
  return top(all, ({ c, take }) => {
    const k = A.kindOf(c), hand = v.hand.filter((x) => x !== c), full = v.stacks[k].length === 5;
    const e = v.stacks.map((s, i) => { // what a figure will be worth: the card on top now, or the ones still to come
      const st = i === k ? [...s, c] : s, on = st.length ? A.num(st.at(-1)) : 2.5, own = hand.filter((x) => A.kindOf(x) === i).map(A.num), stay = full ? 1 : 0.25 + st.length * 0.1;
      return stay * on + (1 - stay) * (own.length ? 0.4 * Math.max(...own) + 1.5 : 2.3);
    });
    const sum = (u) => v.mine[u].reduce((n, x, i) => n + (x + (u === me && i === take ? 1 : 0)) * e[i], 0);
    return sum(me) - others.reduce((n, u) => n + sum(u), 0) / others.length + rng() * 0.1;
  });
}

// ---------- Về nhì mới thắng ----------
export function second(v, me, level, rng) {
  if (v.can.length === 1 || sloppy(level, rng)) return { kind: 'play', c: pick(v.can, rng) };
  const seen = new Set([...v.hand, ...v.table.map((t) => t.c), ...v.seats.flatMap((u) => v.piles[u]), ...(v.trick?.cards ?? []).map((t) => t.c)]);
  const rest = range(50).filter((c) => !seen.has(c) && (v.seats.length > 3 || c > 47 || ![-2, -1, 9].includes(Z.num(c))));
  const sum = (p) => p.reduce((n, c) => n + Z.num(c), 0), i = v.seats.indexOf(me), later = range(v.seats.length - v.table.length - 1).map((k) => v.seats[(i + k + 1) % v.seats.length]);
  const room = v.goal - v.scores[me], value = (p) => { const s = sum(p); return s > room ? room - (s - room) * 2 : s; }; // do not fall off the wall
  const play = (c) => {
    let n = 0; const times = level === 'hard' ? 40 : 15;
    for (let k = 0; k < times; k++) {
      const d = shuffle(rest, rng), table = [...v.table, { u: me, c }];
      for (const u of later) { const h = d.splice(0, Math.min(v.counts[u], 6)); if (h.length) table.push({ u, c: pick(Z.legal(h, table), rng) }); }
      const w = Z.winner(table), s = Z.leadSuit(table), got = [w.c, ...table.filter((t) => t !== w && t.c < 48 && Z.suitOf(t.c) !== s).map((t) => t.c)];
      const d2 = value(Z.merge(v.piles[w.u], got)) - value(v.piles[w.u]);
      n += w.u === me ? d2 : -d2 * 0.1;
    }
    return n / times;
  };
  return { kind: 'play', c: top(v.can, (c) => play(c) + rng() * 0.05) };
}

// ---------- Chín mươi chín ----------
function strength(c, trump, four) { // the chance that a card takes a trick
  const r = pokerRank(c), low = four ? 2 : 6, x = (r - low) / (14 - low);
  return suit(c) === trump ? 0.35 + 0.65 * x : trump === null ? x ** 1.8 * 0.9 : x ** 2.4 * 0.75;
}
export function ninety(v, me, level, rng) {
  const four = v.seats.length === 4;
  if (v.phase === 'bid') {
    const h = v.hand, all = h.reduce((n, c) => n + strength(c, v.trump, four), 0), noise = level === 'easy' ? 3 : level === 'hard' ? 0.2 : 0.8;
    let best = null;
    for (let a = 0; a < h.length; a++) for (let b = a + 1; b < h.length; b++) for (let c = b + 1; c < h.length; c++) {
      const cards = [h[a], h[b], h[c]], e = all - cards.reduce((n, x) => n + strength(x, v.trump, four), 0), d = Math.abs(N.bidOf(cards) - e) + rng() * noise;
      if (!best || d < best.d) best = { cards, d, e };
    }
    return { kind: 'bid', cards: best.cards, offer: level === 'hard' && best.d < 0.3 && rng() < 0.25 ? 'declare' : null };
  }
  if (sloppy(level, rng)) return { kind: 'play', c: pick(v.can, rng) };
  const need = N.bidOf(v.bid) - v.won[me], lead = v.table[0]?.c, str = (c) => strength(c, v.trump, four);
  if (lead === undefined) return { kind: 'play', c: need > 0 && need >= v.hand.length * 0.4 ? top(v.can, str) : need > 0 ? top(v.can, (c) => -Math.abs(str(c) - 0.6)) : top(v.can, (c) => -str(c)) };
  const wins = v.can.filter((c) => N.winner([...v.table, { u: me, c }], v.trump).u === me), lose = v.can.filter((c) => !wins.includes(c)), last = v.table.length === v.seats.length - 1;
  if (need > 0) return { kind: 'play', c: wins.length ? top(wins, (c) => (last ? -str(c) : str(c))) : top(lose, (c) => -str(c)) };
  return { kind: 'play', c: lose.length ? top(lose, str) : top(wins, (c) => (last ? str(c) : -str(c))) };
}

// ---------- Chín lá cờ ----------
export function flags(v, me, level, rng) {
  const o = v.seats.find((u) => u !== me), h = v.hand, troops = h.filter((c) => c < 60);
  if (v.phase === 'draw') return { kind: 'draw', from: v.tdeck && rng() < 0.25 && h.filter((c) => c > 59).length < 2 ? 'tactic' : 'troop' };
  const lone = (c) => troops.filter((x) => x !== c && (L.num(x) === L.num(c) || (L.col(x) === L.col(c) && Math.abs(L.num(x) - L.num(c)) < 3))).length;
  if (v.phase === 'scout') return { kind: 'back', cards: [...h].sort((a, b) => (a > 59 ? 50 : lone(a) * 5 + L.num(a)) - (b > 59 ? 50 : lone(b) * 5 + L.num(b))).slice(0, v.back) };
  const seen = new Set([...h, ...v.lost, ...v.flags.flatMap((f) => Object.values(f.side).flat())]), pool = range(60).filter((c) => !seen.has(c));
  const pts = (b) => (b ? b[0] * 14 + b[1] * 0.5 : 0);
  const worth = (f, cards, hand) => { // what I hold already counts most, what I may still draw counts less
    const n = L.slots(f), miss = n - cards.length;
    if (!cards.length) return 0;
    const sure = L.best(cards, n, hand, f.fog), hope = L.best(cards, n, [...hand, ...pool], f.fog), foe = f.side[o].length ? L.best(f.side[o], n, pool, f.fog) : null;
    const s = Math.max(pts(sure), pts(hope) * [1, 0.62, 0.45, 0.35, 0.3][miss]);
    return s + (miss === 0 && foe ? (pts(sure) > pts(foe) ? 25 : -12) : 0);
  };
  const all = [];
  for (const f of v.room.flatMap((r, i) => (r ? [i] : []))) for (const c of h) {
    if (c > 63 || (c > 59 && !v.ok.includes(c))) continue;
    const F1 = v.flags[f], hand = troops.filter((x) => x !== c), side = F1.side[me];
    all.push([{ kind: 'play', c, f }, worth(F1, [...side, c], hand) - worth(F1, side, troops) - (c > 59 ? 14 : 0)]);
  }
  for (const c of v.ok) {
    if (c === 66 && rng() < 0.4) return { kind: 'play', c, from: range(Math.min(3, v.deck + v.tdeck)).map((i) => (i < v.deck ? 'troop' : 'tactic')) };
    if (c === 68) v.flags.forEach((F1, f) => { if (!F1.owner && F1.side[o].length > 1) { const x = top(F1.side[o], (y) => (y > 59 ? 20 : L.num(y))); all.push([{ kind: 'play', c, from: f, x }, pts(L.best(F1.side[o], L.slots(F1), pool, F1.fog)) * 0.35]); } });
    if (c === 64) v.flags.forEach((F1, f) => { const s = (u) => F1.side[u].reduce((n, x) => n + (x < 60 ? L.num(x) : 8), 0); if (!F1.owner && F1.side[o].length === 3 && F1.side[me].length && s(me) / F1.side[me].length > s(o) / 3 + 1) all.push([{ kind: 'play', c, f }, 20]); });
  }
  if (!all.length) return { kind: 'pass' };
  if (sloppy(level, rng)) { const p = all.filter(([a]) => a.c < 60); return pick(p.length ? p : all, rng)[0]; }
  const [act] = top(all, ([, s]) => s + rng() * (level === 'hard' ? 0.5 : 6));
  return act.c > 59 && all.some(([a]) => a.c < 60) && level === 'easy' ? top(all.filter(([a]) => a.c < 60), ([, s]) => s)[0] : act;
}

// ---------- Bom hoàng gia ----------
export function haggis(v, me, level, rng) {
  if (v.phase === 'gift') return { kind: 'gift', u: top(v.seats.filter((u) => u !== me), (u) => -v.scores[u]) };
  const near = Math.min(...v.seats.filter((u) => u !== me && !v.out.includes(u)).map((u) => v.counts[u])), all = G.plays(v.hand, v.top?.c, v.suits), wilds = (p) => p.cards.filter((c) => c > 44).length;
  if (!v.played[me] && !v.bets[me] && level !== 'easy' && !v.top) { const n = all.reduce((m, p) => Math.max(m, p.cards.length), 0); if (n >= 6 && rng() < 0.5) return { kind: 'bet', n: n >= 8 ? 15 : 5 }; }
  if (!all.length) return { kind: 'pass' };
  if (sloppy(level, rng)) return !v.top || rng() < 0.7 ? { kind: 'play', cards: pick(all, rng).cards } : { kind: 'pass' };
  const out = all.find((p) => p.cards.length === v.hand.length);
  if (out) return { kind: 'play', cards: out.cards, as: out.c };
  const calm = all.filter((p) => p.c.t !== 'bomb'), go = (p) => ({ kind: 'play', cards: p.cards, as: p.c });
  if (!v.top) return go(top(calm.length ? calm : all, (p) => p.cards.length * 3 - p.c.r * 0.55 - wilds(p) * (v.hand.length > 8 ? 5 : 2.5) + (near <= 2 && p.cards.length <= near ? -6 : 0)));
  const cheap = calm.filter((p) => wilds(p) === 0 || near <= 5 || v.hand.length <= 8 || (v.top.c.t === 'one' && rng() < 0.35));
  if (cheap.length) return go(top(cheap, (p) => -p.c.r - wilds(p) * 6));
  const bombs = all.filter((p) => p.c.t === 'bomb');
  return bombs.length && (near <= 5 || v.hand.length <= 7) ? go(top(bombs, (p) => -p.c.r)) : { kind: 'pass' };
}

// ---------- Rồng Phượng ----------
const high = (h) => h.reduce((n, c) => n + (c === T.DRG ? 2 : c === T.PHX ? 2 : c < 52 && T.rk(c) === 14 ? 1 : 0), 0);
export function tichu(v, me, level, rng) {
  const h = v.hand, i = v.seats.indexOf(me), mate = v.seats[(i + 2) % 4], foes = [v.seats[(i + 1) % 4], v.seats[(i + 3) % 4]], count = (r) => h.filter((c) => c < 52 && T.rk(c) === r).length;
  if (v.phase === 'grand') return { kind: 'grand', yes: level === 'hard' && high(h) >= 5 };
  if (v.phase === 'dragon') return { kind: 'dragon', u: top(foes, (u) => v.counts[u]) };
  if (v.phase === 'give') {
    const plain = h.filter((c) => c < 52), low = [...plain].sort((a, b) => count(T.rk(a)) - count(T.rk(b)) || T.rk(a) - T.rk(b)), a = low[0], b = low.find((c) => c !== a && T.rk(c) !== T.rk(a)) ?? low[1];
    const good = h.includes(T.DOG) && level !== 'easy' ? T.DOG : [...plain].filter((c) => c !== a && c !== b).sort((x, y) => (count(T.rk(x)) - count(T.rk(y))) || T.rk(y) - T.rk(x))[0];
    return { kind: 'give', cards: [a, good, b] };
  }
  const all0 = T.plays(h, v.top?.c), all = v.must ? all0.filter((p) => p.cards.some((c) => c < 52 && T.rk(c) === v.wish)) : all0;
  if (!v.played[me] && !v.call[me] && !v.call[mate] && !v.out.length && level !== 'easy' && high(h) >= (level === 'hard' ? 4 : 5)) return { kind: 'tichu' };
  if (!all.length) return { kind: 'pass' };
  const have = new Set(h.filter((c) => c < 52).map(T.rk)), go = (p) => ({ kind: 'play', cards: p.cards, ...(p.cards.includes(T.BIRD) ? { wish: [14, 13, 12, 11, 10].find((r) => !have.has(r)) ?? null } : {}) });
  if (sloppy(level, rng)) return !v.top || v.must || rng() < 0.7 ? go(pick(all, rng)) : { kind: 'pass' };
  const out = all.find((p) => p.cards.length === h.length);
  if (out) return go(out);
  const near = Math.min(...foes.filter((u) => !v.out.includes(u)).map((u) => v.counts[u])), called = foes.some((u) => v.call[u] && !v.out.includes(u));
  const fours = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].filter((r) => count(r) === 4);
  const cost = (p) => p.cards.reduce((n, c) => n + (c === T.PHX ? 7 : c === T.DRG ? 6 : c < 52 && T.rk(c) === 14 ? 3 : 0) + (c < 52 && fours.includes(T.rk(c)) ? 8 : 0), 0) + (p.c.t === 'bomb' ? 25 : 0) + (p.c.t === 'one' ? (count(Math.floor(p.c.r)) - 1) * 2.5 : 0);
  if (!v.top) return go(top(all, (p) => (p.c.t === 'dog' ? (v.out.includes(mate) ? -30 : v.call[mate] ? 30 : h.length > 4 ? 2 : -6) : p.cards.length * 2.6 - p.c.r * 0.5 - cost(p)) - (near === 1 && p.c.t === 'one' ? 25 - p.c.r : 0)));
  if (v.top.u === mate && !v.must) { // the trick is already ours
    const small = all.filter((p) => p.c.t === v.top.c.t && p.c.r <= 9 && cost(p) < 2);
    return small.length && v.top.c.r < 7 && !v.call[mate] ? go(top(small, (p) => -p.c.r)) : { kind: 'pass' };
  }
  const calm = all.filter((p) => p.c.t !== 'bomb'), best = calm.length ? top(calm, (p) => -p.c.r * 0.6 - cost(p)) : null, urgent = near <= 4 || called || h.length <= 6 || v.log.reduce((n, e) => n + e.cards.reduce((m, c) => m + T.value(c), 0), 0) >= 15;
  if (best && (urgent || v.must || cost(best) < 6 || rng() < 0.4)) return go(best);
  const bombs = all.filter((p) => p.c.t === 'bomb');
  if (bombs.length && (v.must || near <= 3 || called)) return go(top(bombs, (p) => -p.c.r));
  return v.must ? go(all[0]) : { kind: 'pass' };
}

// ---------- Xếp số ----------
function cover(tiles, need, rng) { // the disjoint sets that use the most tiles; need: points for the first meld
  const sets = X.setsIn(tiles), info = new Map(sets.map((s) => [s, X.check(s)]));
  let best = [], score = 0, steps = 0;
  const go = (from, left, got, n, pts) => {
    if (n + (pts >= need ? 100 : 0) > score && pts >= need) { score = n + 100; best = got; }
    if (++steps > 4000) return;
    for (let i = from; i < sets.length; i++) { const s = sets[i]; if (s.every((t) => left.has(t))) { const l = new Set(left); for (const t of s) l.delete(t); go(i + 1, l, [...got, s], n + s.reduce((m, t) => m + (X.joker(t) ? 0.4 : 1), 0), pts + info.get(s).value); } }
  };
  sets.sort((a, b) => b.length - a.length || rng() - 0.5);
  go(0, new Set(tiles), [], 0, 0);
  return best;
}
export function rummi(v, me, level, rng) {
  const open = v.open[me], need = open ? 0 : 30;
  if (level === 'easy' && rng() < 0.25) return { kind: 'draw' };
  const sets = cover(v.hand, need, rng);
  if (!open && !sets.length) return { kind: 'draw' };
  let table = [...v.table.map((s) => [...s]), ...sets], hand = v.hand.filter((t) => !sets.flat().includes(t));
  if (open) for (let again = true; again;) {
    again = false;
    for (const t of [...hand]) {
      if (X.joker(t) && hand.length > 3) continue; // a joker waits for a better moment
      let i = table.findIndex((s) => X.check([...s, t]));
      if (i >= 0) { table[i] = X.check([...table[i], t]).tiles; hand = hand.filter((x) => x !== t); again = true; continue; }
      if (level === 'easy') continue;
      i = table.findIndex((s) => { const c = X.check(s); if (c?.kind !== 'run') return false; const k = c.tiles.findIndex((x) => !X.joker(x) && X.col(x) === X.col(t) && X.num(x) === X.num(t)); return k >= 2 && c.tiles.length - k >= 3; });
      if (i >= 0) { const c = X.check(table[i]).tiles, k = c.findIndex((x) => X.num(x) === X.num(t) && !X.joker(x)); const a = [...c.slice(0, k), t], b = c.slice(k); if (X.check(a) && X.check(b)) { table.splice(i, 1, a, b); hand = hand.filter((x) => x !== t); again = true; } }
    }
    if (again || level === 'easy' || hand.length < 2) continue;
    steal: for (let i = 0; i < table.length; i++) { // borrow a spare tile from a long set
      const s = X.check(table[i]);
      if (!s || s.tiles.length < 4) continue;
      for (const f of s.kind === 'run' ? [s.tiles[0], s.tiles.at(-1)] : s.tiles) {
        const rest = s.tiles.filter((x) => x !== f), set = X.check(rest) && X.setsIn([f, ...hand.filter((t) => !X.joker(t))]).find((x) => x.includes(f));
        if (set) { table[i] = rest; table.push(set); hand = hand.filter((t) => !set.includes(t)); again = true; break steal; }
      }
    }
  }
  if (hand.length === v.hand.length || typeof X.judge(v.table, v.hand, open, table) === 'string') return { kind: 'draw' };
  return { kind: 'lay', table };
}
