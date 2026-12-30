// Bots for the dice games: (view, me, level, rng) -> act. They read only the table everyone sees.
import { sum } from './lib.js';
import { put, score as knScore, colScore } from './knuckle.js';
import { options, UPPER } from './yacht.js';
import { picks, OPEN } from './farkle.js';
import { EVENTS, RUN_MAX } from './deca.js';
import { whites, colours, posOf } from './qwixx.js';
import { KEYS, spots } from './qwinto.js';
import * as R from './rails.js';
import { pick } from '../fun/util.js';

const top = (list, value) => { let best = null, b = -Infinity; for (const x of list) { const v = value(x); if (v > b) { b = v; best = x; } } return best; };

export function knuckle(v, me, level, rng) {
  const seats = Object.keys(v.cols), foe = seats.find((u) => u !== me);
  const c = top([0, 1, 2].filter((i) => v.cols[me][i].length < 3), (i) => {
    if (level === 'easy') return rng();
    const g = { seats, die: v.die, cols: structuredClone(v.cols) };
    put(g, me, i);
    const risk = level === 'hard' ? 0.12 * colScore(g.cols[me][i]) * (g.cols[foe][i].length < 3 ? 1 : 0) : 0; // the other side can still knock these out
    return knScore(g.cols[me]) - knScore(g.cols[foe]) - risk + rng() * 0.1;
  });
  return { kind: 'put', c };
}

const PAR = { n1: 2, n2: 5, n3: 8, n4: 11, n5: 14, n6: 17, three: 21, four: 13, house: 21, small: 25, large: 28, five: 14, any: 22 };
export function yacht(v, me, level, rng) {
  if (!v.rolls) return { kind: 'roll' };
  const card = v.cards[me], worth = (d) => { const o = options(card, d, v.bonus); return Math.max(...Object.entries(o).map(([c, p]) => p - PAR[c] + (UPPER.includes(c) && p >= 3 * Number(c[1]) ? 4 : 0))); };
  const finish = () => ({ kind: 'score', cat: top(Object.entries(options(card, v.dice, v.bonus)), ([c, p]) => p - PAR[c] + (UPPER.includes(c) && p >= 3 * Number(c[1]) ? 4 : 0))[0] });
  if (v.rolls === 3) return finish();
  if (level === 'easy') { const n = top([...new Set(v.dice)], (x) => v.dice.filter((y) => y === x).length * 10 + x); const keep = v.dice.flatMap((x, i) => (x === n ? [i] : [])); return keep.length === 5 ? finish() : { kind: 'roll', keep }; }
  const tries = level === 'hard' ? 90 : 30;
  let best = null, b = worth(v.dice);
  for (let m = 0; m < 31; m++) { // every way to hold some dice
    let s = 0;
    for (let k = 0; k < tries; k++) s += worth(v.dice.map((x, i) => (m & (1 << i) ? x : 1 + Math.floor(rng() * 6))));
    if (s / tries > b) { b = s / tries; best = m; }
  }
  return best == null ? finish() : { kind: 'roll', keep: [0, 1, 2, 3, 4].filter((i) => best & (1 << i)) };
}

const STOP = { 0: 1e9, 6: 1e9, 5: 1500, 4: 700, 3: 400, 2: 250, 1: 200 }; // bank when this many points are at stake with that many dice left
export function farkle(v, me, level) {
  if (v.phase === 'start') return { kind: 'roll' };
  const all = picks(v.dice), f = { easy: 0.45, hard: 1 }[level] ?? 0.75;
  const best = level === 'easy' ? all[0] : top(all, (p) => { const left = v.left - p.idx.length || 6; return p.pts + (left === 6 ? 500 : left * 60); });
  const at = v.acc + best.pts, left = v.left - best.idx.length;
  const need = Math.max(v.scores[me] ? 0 : OPEN, v.closer ? Math.max(...Object.values(v.scores)) - v.scores[me] + 1 : 0);
  if (at < need || (left && left < 6 && at < STOP[left] * f) || (!left && at < 3000 * f)) return { kind: 'keep', idx: best.idx, then: 'roll' };
  return { kind: 'keep', idx: v.acc + all[0].pts >= need ? all[0].idx : best.idx, then: 'bank' };
}

export function deca(v, me, level, rng) {
  const e = EVENTS[v.ev], t = v.t, idx = t.cur.map((_, i) => i), easy = level === 'easy';
  if (t.foul) return { kind: 'next' };
  if (e.type === 'sets') {
    const s = sum(t.cur.map((x) => (x === 6 && !e.plain ? -6 : x))), sets = e.sets - t.frozen.length / e.per;
    const aim = e.plain ? 21 : e.per * (e.per === 1 ? (t.re >= sets ? 4 : 3) : 3) - (t.re < sets ? 1 : 0);
    return { kind: t.re && s < aim - (easy ? 3 : 0) ? 'roll' : 'keep' };
  }
  if (e.type === 'shot') return { kind: t.frozen.length && sum(t.frozen) >= (easy ? 12 : Math.max(18, v.best[me] + 1)) ? 'stop' : 'roll' };
  if (e.type === 'height') {
    if (e.free) return { kind: 'jump', n: Math.max(2, Math.min(8, Math.round(v.height / (easy ? 3.5 : 4.2)))) };
    return { kind: 'jump' };
  }
  if (e.type === 'freeze') {
    const ok = idx.filter((i) => t.cur[i] % 2 === e.odd), hi = 5 + (e.odd ? 0 : 1), bestOnes = ok.filter((i) => t.cur[i] === hi);
    const go = bestOnes.length ? bestOnes : [top(ok, (i) => t.cur[i])], rest = t.cur.length - go.length;
    const got = sum(t.frozen) + sum(go.map((i) => t.cur[i]));
    const stop = rest <= (easy ? 2 : 1) && got > v.best[me];
    if (stop) return { kind: 'freeze', idx: ok, then: 'stop' };
    return { kind: 'freeze', idx: go, then: 'roll' };
  }
  if (t.stage === 'jump') { const hi = idx.filter((i) => t.cur[i] >= 5); return { kind: 'freeze', idx: hi.length ? hi : [top(idx, (i) => t.cur[i])], then: 'roll' }; }
  const low = idx.filter((i) => t.cur[i] === 1), go = low.length ? low : [top(idx, (i) => -t.cur[i])], at = sum(t.frozen) + sum(go.map((i) => t.cur[i]));
  return { kind: 'freeze', idx: go, then: at >= RUN_MAX - (easy ? 3 : 1) || t.cur.length === go.length ? 'stop' : at + 2 > RUN_MAX - 1 && rng() < 0.5 ? 'stop' : 'roll' };
}

export function qwixx(v, me, level, rng) {
  const g = { cards: v.cards, closed: v.closed, w: v.w, c: v.c }, wait = { easy: 3, hard: 1 }[level] ?? 2;
  const gap = (row, val) => posOf(row, val) - (v.cards[me][row].at(-1) ?? -1) - 1 - v.cards[me][row].length * 0.15;
  const mine = v.turn === me;
  if (v.phase === 'white') {
    const row = top(whites(g, me), (r) => -gap(r, v.w[0] + v.w[1]) + rng() * 0.1);
    const cost = gap(row, v.w[0] + v.w[1]);
    return cost <= wait - (mine ? 0 : 0.5) || (mine && !colours(g, me).length && cost <= 4) ? { kind: 'mark', row } : { kind: 'pass' };
  }
  const o = top(colours(g, me), (x) => -gap(x.row, v.w[x.w] + v.c[x.row]) + rng() * 0.1), cost = gap(o.row, v.w[o.w] + v.c[o.row]);
  return cost <= (v.used ? wait - 0.5 : 4) ? { kind: 'mark', ...o } : { kind: 'pass' };
}

export function qwinto(v, me, level, rng) {
  const card = v.cards[me], sd = level === 'easy' ? 4 : 2;
  // how far a number sits from where it belongs in its row
  const cost = ({ c }, n) => { const at = ((n - 2) / 15) * 11; return Math.abs(c - at) + rng() * (level === 'easy' ? 3 : 0.3); };
  const best = (dice, n) => { const s = spots(card, dice, n); if (!s.length) return null; const x = top(s, (p) => -cost(p, n)); return { ...x, cost: cost(x, n) }; };
  if (v.phase === 'choose') {
    const sets = [1, 2, 3, 4, 5, 6, 7].map((m) => KEYS.filter((_, i) => m & (1 << i)));
    const dice = top(sets, (d) => { let s = 0; for (let k = 0; k < 24; k++) { const b = best(d, sum(d.map(() => 1 + Math.floor(rng() * 6)))); s -= b ? Math.min(6, b.cost) : 8; } return s + rng() * sd; });
    return { kind: 'roll', dice };
  }
  const b = best(v.dice, v.value);
  if (v.phase === 'again') return { kind: !b || b.cost > 2.5 ? 'again' : 'ok' };
  return b.cost < (v.turn === me ? 5 : 2.2) ? { kind: 'write', row: b.row, c: b.c } : { kind: 'pass' };
}

export function rails(v, me, level, rng) {
  const m = v.maps[me];
  if (!m) return R.randomSetup({ hills: v.hills }, rng);
  const cells = R.inLine(m, v.w), doors = new Set(m.st.map((s) => R.door(s).join(':')));
  const opens = (cell, side) => { const t = m.tile[cell]; return t === 'M' ? 2 : Array.isArray(t) ? (R.TRACK[t[0]][t[1]].some((s) => s.includes(side)) ? 1 : -1) : t === 0 ? 0 : -1; };
  const fit = ({ cell, v: k }) => {
    const mine = new Set(R.TRACK[v.c][k].flat());
    let s = rng() * (level === 'easy' ? 6 : 0.3);
    for (const d of [0, 1, 2, 3]) {
      const to = R.step(cell, d), there = to == null ? (doors.has(`${cell}:${d}`) ? 2 : -1) : opens(to, (d + 2) % 4);
      s += mine.has(d) ? (there > 0 ? 3 * there : there < 0 ? -2.5 : 0.3) : there > 0 ? -2.5 : 0;
    }
    if (level === 'hard') { const keep = m.tile[cell]; m.tile[cell] = [v.c, k]; s += R.score(m, false).total * 1.2; m.tile[cell] = keep; }
    return s;
  };
  if (v.shares && Math.max(v.w, v.c) >= 5) { // buy into the best line that lacks shares
    const { rows } = R.score(m, false), want = Object.keys(rows).filter((k) => rows[k].pts > (m.shares[k] ?? 0));
    if (want.length || (v.turn > 6 && rng() < 0.25)) {
      const pair = want.length ? top(want, (k) => rows[k].pts - (m.shares[k] ?? 0)) : pick(['34', '24', '14'], rng);
      const dead = top(R.free(m), (c) => -[0, 1, 2, 3].filter((d) => { const to = R.step(c, d); return to != null && opens(to, (d + 2) % 4) > 0; }).length + rng() * 0.5);
      return { kind: 'share', pair, cell: dead };
    }
  }
  const best = top(cells.flatMap((cell) => R.TRACK[v.c].map((_, k) => ({ cell, v: k }))), fit);
  return { kind: 'lay', cell: best.cell, type: v.c, v: best.v };
}
