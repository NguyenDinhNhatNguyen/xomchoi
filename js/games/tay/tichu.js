// Rồng Phượng, RP1-RP18 in docs/fun-rules.md (Tichu Nanking, 4 players). 0-51 are the ones of deck/cards.js, 52-55 the special cards.
import { shuffle, fail } from '../fun/util.js';
import { suit, pokerRank, label } from '../deck/cards.js';

export const id = 'tichu', name = 'Rồng Phượng', MIN = 4, MAX = 4;
export const MODES = [['m1000', 'Tới 1000 điểm'], ['m500', 'Ván ngắn, tới 500 điểm'], ['one', 'Chỉ một vòng']];
export const BIRD = 52, DOG = 53, PHX = 54, DRG = 55;
export const SPECIAL = { 52: 'Chim Sẻ', 53: 'Chó', 54: 'Phượng', 55: 'Rồng' };
export const rk = (c) => (c === BIRD ? 1 : c < 52 ? pokerRank(c) : c === DRG ? 25 : c === PHX ? 14.5 : 0); // rk of the Phoenix is only for sorting
export const cardName = (c) => SPECIAL[c] ?? label(c);
export const value = (c) => ({ 54: -25, 55: 25 }[c] ?? (c < 52 ? { 5: 5, 10: 10, 13: 10 }[pokerRank(c)] ?? 0 : 0)); // RP13
export const rankName = (r) => ({ 1: '1', 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }[r] ?? String(r));
const sort = (h) => h.sort((a, b) => rk(a) - rk(b) || a - b);
export const mate = (g, u) => g.seats[(g.seats.indexOf(u) + 2) % 4];
export const teamOf = (g, u) => g.seats.indexOf(u) % 2;

function deal(g, rng) {
  const d = shuffle(Array.from({ length: 56 }, (_, i) => i), rng), each = (f) => Object.fromEntries(g.seats.map((u) => [u, f(u)]));
  Object.assign(g, { hands: each(() => sort(d.splice(0, 8))), rest: each(() => []), call: each(() => null), played: each(() => false), give: {}, got: {}, won: each(() => []), out: [], top: null, pot: [], passes: 0, wish: null, turn: 0, phase: 'grand', log: [] });
  for (const u of g.seats) g.rest[u] = d.splice(0, 6);
}
export function create(seats, opts, rng) {
  const g = { goal: { m500: 500, one: 0 }[opts?.mode] ?? 1000, seats: [...seats], score: [0, 0], no: 1, last: null, over: false };
  deal(g, rng);
  return g;
}
export const waitingOn = (g) => (g.over ? [] : g.phase === 'grand' ? g.seats.filter((u) => g.call[u] === null) : g.phase === 'give' ? g.seats.filter((u) => !g.give[u]) : g.phase === 'dragon' ? [g.top.u] : [g.seats[g.turn]]);

// RP5-RP9: what these cards are, null when nothing. {t, n, r}; the Phoenix is read as high as it can be
export function read(cards) {
  const n = cards.length, P = cards.includes(PHX), N = cards.filter((c) => c !== PHX), rs = N.map(rk).sort((a, b) => a - b);
  if (!n || new Set(cards).size !== n) return null;
  if (n === 1) return { t: cards[0] === DOG ? 'dog' : 'one', n: 1, r: P ? 1.5 : rk(cards[0]) };
  if (N.some((c) => c === DOG || c === DRG)) return null;
  const by = {}; for (const r of rs) by[r] = (by[r] ?? 0) + 1;
  const ks = Object.keys(by).map(Number).sort((a, b) => a - b), one = by[1];
  if (n === 4 && !P && ks.length === 1) return { t: 'bomb', n: 4, r: ks[0] };
  if (!one) {
    if (n <= 3 && ks.length === 1) return { t: n === 2 ? 'two' : 'three', n, r: ks[0] };
    if (n === 5 && ks.length === 2) { const [a, b] = ks, m = [by[a], by[b]].join(); if (!P && m === '3,2') return { t: 'full', n, r: a }; if (!P && m === '2,3') return { t: 'full', n, r: b }; if (P && m === '2,2') return { t: 'full', n, r: b }; if (P && (m === '3,1' || m === '1,3')) return { t: 'full', n, r: by[a] === 3 ? a : b }; }
    if (n >= 4 && n % 2 === 0 && ks.length === n / 2 && ks.at(-1) - ks[0] === ks.length - 1 && ks.every((k) => by[k] <= 2)) return { t: 'pairs', n, r: ks.at(-1) };
  }
  if (n >= 5 && ks.length === N.length) {
    const lo = ks[0], hi = ks.at(-1), gap = hi - lo + 1 - N.length;
    if (!P && !gap) return { t: !one && N.every((c) => suit(c) === suit(N[0])) ? 'bomb' : 'run', n, r: hi };
    if (P && gap === 1) return { t: 'run', n, r: hi };
    if (P && !gap) return hi < 14 ? { t: 'run', n, r: hi + 1 } : lo > 2 ? { t: 'run', n, r: hi } : null;
  }
  return null;
}
export function beats(a, b) {
  if (!b) return true;
  if (a.t === 'bomb') return b.t !== 'bomb' || a.n > b.n || (a.n === b.n && a.r > b.r);
  return a.t === b.t && a.n === b.n && a.r > b.r;
}
// Helper table, strongest first: bombs, then single cards
export const BOMBS = [[5, 6, 7, 8, 9, 10], [9, 10, 11, 12, 13]].map((l) => l.map((r) => (r - 3) * 4)).concat([[24, 25, 26, 27]]);
export const SINGLES = [DRG, PHX, 44, 40, 48, BIRD];
// The Phoenix alone is half a rank above the card on the table (RP8)
export function onto(cards, top) { const c = read(cards); if (c && cards[0] === PHX && cards.length === 1 && top?.t === 'one' && top.r < 25) return { ...c, r: top.r + 0.5 }; return c; }
export function comboName(c) {
  const R = rankName(Math.floor(c.r));
  return { one: () => `lá ${c.r === 25 ? 'Rồng' : c.r % 1 ? 'Phượng' : c.r === 1 ? 'Chim Sẻ' : R}`, dog: () => 'Chó', two: () => `đôi ${R}`, three: () => `ba lá ${R}`, full: () => `cù lũ ${R}`, pairs: () => `${c.n / 2} đôi liền tới ${R}`, run: () => `sảnh ${c.n} lá tới ${R}`, bomb: () => (c.n === 4 ? `bom bốn lá ${R}` : `bom sảnh ${c.n} lá tới ${R}`) }[c.t]();
}
// One way, natural cards first, to make every combination this hand can put on `top`
export function plays(hand, top) {
  const P = hand.includes(PHX), out = [], by = {}, add = (cards) => { const c = onto(cards, top); if (c && beats(c, top) && (c.t !== 'dog' || !top)) out.push({ cards, c }); };
  for (const c of hand) if (c < 53) (by[rk(c)] ??= []).push(c);
  const rs = Object.keys(by).map(Number), norm = rs.filter((r) => r > 1), want = (t) => !top || top.t === t, two = (r) => (by[r].length > 1 ? by[r].slice(0, 2) : P ? [by[r][0], PHX] : null), three = (r) => (by[r].length > 2 ? by[r].slice(0, 3) : P && by[r].length === 2 ? [...by[r], PHX] : null);
  if (want('one')) for (const c of hand) if (c > 51 || by[rk(c)][0] === c) add([c]);
  if (want('two')) for (const r of norm) if (two(r)) add(two(r));
  if (want('three')) for (const r of norm) if (three(r)) add(three(r));
  if (want('full')) for (const r of norm) if (three(r)) for (const q of norm) if (q !== r) { const t = three(r), p = by[q].length > 1 ? by[q].slice(0, 2) : P && !t.includes(PHX) ? [by[q][0], PHX] : null; if (p) add([...t, ...p]); }
  if (want('pairs')) for (let n = 2; n <= 7; n++) if (!top || top.n === n * 2) for (let r = 2; r + n - 1 <= 14; r++) {
    let ph = P; const cs = [];
    for (let i = r; i < r + n && cs; i++) { const m = by[i] ?? []; if (m.length > 1) cs.push(m[0], m[1]); else if (m.length && ph) { cs.push(m[0], PHX); ph = false; } }
    if (cs.length === n * 2) add(cs);
  }
  for (let n = 5; n <= 14; n++) for (let r = 1; r + n - 1 <= 14; r++) {
    if (want('run') && (!top || top.n === n)) {
      let miss = 0; const cs = [];
      for (let i = r; i < r + n; i++) if (by[i]) cs.push(by[i][0]); else miss++;
      if (miss === 0 || (miss === 1 && P)) { if (miss) cs.push(PHX); if (!miss && read(cs).t === 'bomb') { const i = cs.findIndex((c) => by[rk(c)].length > 1); if (i >= 0) cs[i] = by[rk(cs[i])][1]; } add(cs); }
    }
    if (r > 1) for (let s = 0; s < 4; s++) { const cs = Array.from({ length: n }, (_, i) => (by[r + i] ?? []).find((c) => suit(c) === s)); if (cs.every((c) => c !== undefined)) add(cs); }
  }
  for (const r of norm) if (by[r].length === 4) add([...by[r]]);
  return out;
}
// RP10: plays that satisfy the wish, looked for only when the hand holds that rank
export const wished = (g, hand) => (g.wish && hand.some((c) => c < 52 && rk(c) === g.wish) ? plays(hand, g.top?.c).filter((p) => p.cards.some((c) => c < 52 && rk(c) === g.wish)) : []);
const nextIn = (g, i) => { for (let k = 1; k <= 4; k++) { const j = (i + k) % 4; if (!g.out.includes(g.seats[j])) return j; } return i; };

function scoreRound(g, rng) { // RP12-RP15
  const first = g.out[0], two = g.out.length === 2, pts = [0, 0];
  if (two) pts[teamOf(g, first)] = 200;
  else {
    const tail = g.seats.find((u) => !g.out.includes(u));
    g.won[first].push(...g.won[tail].splice(0));
    for (const u of g.seats) pts[teamOf(g, u)] += g.won[u].reduce((n, c) => n + value(c), 0);
    pts[1 - teamOf(g, tail)] += g.hands[tail].reduce((n, c) => n + value(c), 0);
  }
  const calls = g.seats.filter((u) => g.call[u]).map((u) => ({ u, n: g.call[u] === 'grand' ? 200 : 100, ok: u === first }));
  const bonus = [0, 0];
  for (const c of calls) bonus[teamOf(g, c.u)] += c.ok ? c.n : -c.n;
  g.score = g.score.map((n, i) => n + pts[i] + bonus[i]);
  g.last = { no: g.no, pts, bonus, calls, two, out: [...g.out] };
  if (Math.max(...g.score) >= g.goal && g.score[0] !== g.score[1]) { g.over = true; return; } // RP16
  g.no++; deal(g, rng);
}
const roundDone = (g) => g.out.length === 3 || (g.out.length === 2 && teamOf(g, g.out[0]) === teamOf(g, g.out[1]));
function collect(g, to, rng) {
  const w = g.seats.indexOf(g.top.u);
  g.won[to].push(...g.pot);
  Object.assign(g, { pot: [], top: null, passes: 0, phase: 'play', log: [] });
  if (roundDone(g)) { scoreRound(g, rng); return '. Hết vòng'; }
  g.turn = g.out.includes(g.seats[w]) ? nextIn(g, w) : w;
  return '';
}
function endTrick(g, rng) { // RP11
  if (g.top.c.r === 25 && g.top.c.t === 'one' && !(g.out.length === 2 && roundDone(g))) { g.phase = 'dragon'; return ''; }
  return collect(g, g.top.u, rng);
}
export function apply(g, u, act, rng) {
  const k = act?.kind, h = g.hands[u], my = waitingOn(g).includes(u);
  if (k === 'tichu') { // RP4: any time before one's first card
    if (g.over || g.phase === 'grand' || g.played[u] || g.call[u]) fail('Chỉ hô được trước khi đánh lá đầu tiên');
    g.call[u] = 'small';
    return { g, by: u, text: 'hô Tichu: sẽ hết bài đầu tiên, 100 điểm' };
  }
  const bomb = g.phase === 'play' && k === 'play' && !my && g.top && !g.out.includes(u) && Array.isArray(act.cards) && read(act.cards)?.t === 'bomb'; // RP9: out of turn
  if (!my && !bomb) fail('Chưa tới lượt bạn');
  if (g.phase === 'grand') {
    if (k !== 'grand') fail('Hô Tichu lớn hay không?');
    g.call[u] = act.yes ? 'grand' : false; h.push(...g.rest[u].splice(0)); sort(h);
    if (!waitingOn(g).length) g.phase = 'give';
    return { g, text: act.yes ? 'hô Tichu lớn: sẽ hết bài đầu tiên, 200 điểm' : 'không hô Tichu lớn' };
  }
  if (g.phase === 'give') { // RP3
    const cs = act?.cards;
    if (k !== 'give' || !Array.isArray(cs) || cs.length !== 3 || new Set(cs).size !== 3 || cs.some((c) => !h.includes(c))) fail('Chọn 3 lá, mỗi người khác một lá');
    g.give[u] = cs; g.hands[u] = h.filter((c) => !cs.includes(c));
    if (waitingOn(g).length) return { g, text: 'đã chuyển 3 lá' };
    g.seats.forEach((x, i) => { g.got[x] = [1, 2, 3].map((d) => ({ u: g.seats[(i + d) % 4], c: g.give[g.seats[(i + d) % 4]][3 - d] })); });
    for (const x of g.seats) { g.hands[x].push(...g.got[x].map((e) => e.c)); sort(g.hands[x]); }
    g.phase = 'play'; g.turn = g.seats.findIndex((x) => g.hands[x].includes(BIRD));
    return { g, by: g.seats[g.turn], text: 'giữ Chim Sẻ nên đánh trước' };
  }
  if (g.phase === 'dragon') {
    if (k !== 'dragon' || !g.seats.includes(act.u) || teamOf(g, act.u) === teamOf(g, u)) fail('Chọn một đối thủ nhận các lá trong lượt');
    return { g, text: `thắng bằng Rồng, tặng lượt bài cho đối thủ${collect(g, act.u, rng)}` };
  }
  if (k === 'pass') {
    if (!g.top) fail('Bạn mở lượt nên phải đánh');
    if (wished(g, h).length) fail(`Bạn phải đánh lá ${rankName(g.wish)} theo điều ước`);
    g.turn = nextStop(g);
    if (g.turn >= 0) return { g, text: 'bỏ' };
    const c = comboName(g.top.c);
    return { g, text: `bỏ, ${c} thắng lượt${endTrick(g, rng)}` };
  }
  const cs = act?.cards;
  if (k !== 'play' || !Array.isArray(cs) || cs.some((c) => !h.includes(c))) fail('Bạn không có lá đó');
  const c = onto(cs, g.top?.c);
  if (!c) fail('Các lá này không thành bộ nào');
  if (c.t === 'dog' && g.top) fail('Chó chỉ dùng để mở lượt');
  if (!beats(c, g.top?.c)) fail('Phải cùng kiểu, cùng số lá và lớn hơn, hoặc dùng bom');
  const has = (r) => cs.some((x) => x < 52 && rk(x) === r);
  if (my && g.wish && !has(g.wish) && wished(g, h).length) fail(`Bạn phải đánh lá ${rankName(g.wish)} theo điều ước`);
  g.hands[u] = h.filter((x) => !cs.includes(x)); g.played[u] = true;
  let text = `đánh ${comboName(c)}`;
  if (bomb) text = `chen ngang bằng ${comboName(c)}`;
  if (g.wish && has(g.wish)) { g.wish = null; text += ', điều ước đã xong'; }
  if (cs.includes(BIRD) && Number.isInteger(act.wish) && act.wish >= 2 && act.wish <= 14) { g.wish = act.wish; text += `, ước lá ${rankName(act.wish)}`; }
  if (!g.hands[u].length) { g.out.push(u); text += `, hết bài thứ ${g.out.length}`; }
  if (c.t === 'dog') { // RP7
    g.won[u].push(...cs);
    if (roundDone(g)) { scoreRound(g, rng); return { g, by: u, text: `${text}. Hết vòng` }; }
    const m = g.seats.indexOf(mate(g, u));
    g.turn = g.out.includes(g.seats[m]) ? nextIn(g, m) : m; g.log = [];
    return { g, by: u, text: `${text}, nhường lượt cho đồng đội` };
  }
  g.pot.push(...cs); g.top = { u, c, cards: sort([...cs]) }; g.log.push(g.top);
  if (roundDone(g)) return { g, by: u, text: text + endTrick(g, rng) };
  g.turn = nextIn(g, g.seats.indexOf(u));
  return { g, by: u, text };
}
// The seat that acts after a pass, -1 when the trick has come back to whoever played last
function nextStop(g) {
  const t = g.seats.indexOf(g.top.u);
  for (let k = 1; k <= 4; k++) { const j = (g.turn + k) % 4; if (j === t) return -1; if (!g.out.includes(g.seats[j])) return j; }
  return -1;
}
export function timeout(g, rng) {
  let r;
  if (g.phase === 'grand') { for (const u of waitingOn(g)) r = apply(g, u, { kind: 'grand', yes: false }, rng); return r; }
  if (g.phase === 'give') { for (const u of waitingOn(g)) r = apply(g, u, { kind: 'give', cards: g.hands[u].slice(0, 3) }, rng); return r; }
  const u = waitingOn(g)[0];
  if (g.phase === 'dragon') return apply(g, u, { kind: 'dragon', u: g.seats.find((x) => teamOf(g, x) !== teamOf(g, u)) }, rng);
  const w = wished(g, g.hands[u]);
  if (w.length) return apply(g, u, { kind: 'play', cards: w[0].cards }, rng);
  return apply(g, u, g.top ? { kind: 'pass' } : { kind: 'play', cards: [g.hands[u][0]] }, rng);
}
export function end(g) {
  if (!g.over) return null;
  const w = g.score[0] > g.score[1] ? 0 : 1, side = (t) => g.seats.filter((u) => teamOf(g, u) === t);
  return { winners: side(w), losers: side(1 - w), text: `${g.score[w]} - ${g.score[1 - w]}` };
}
export function view(g, u) {
  const h = g.hands[u];
  return {
    seats: g.seats, hand: h ?? null, counts: Object.fromEntries(g.seats.map((x) => [x, g.hands[x].length])), call: g.call, played: g.played, out: g.out, top: g.top, log: g.log, wish: g.wish, turn: g.phase === 'play' || g.phase === 'dragon' ? waitingOn(g)[0] ?? null : null, phase: g.phase, tricks: Object.fromEntries(g.seats.map((x) => [x, g.won[x].length])),
    score: g.score, goal: g.goal, no: g.no, last: g.last, got: (h && g.got[u]) || null, ready: g.phase === 'give' ? Object.keys(g.give) : [], must: !!h && !g.over && g.phase === 'play' && g.seats[g.turn] === u && wished(g, h).length > 0, over: g.over,
  };
}
