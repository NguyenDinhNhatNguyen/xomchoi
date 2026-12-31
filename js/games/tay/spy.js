// Phản Gián, PG1-PG8 in docs/fun-rules.md (Counter Spy, by Nguyễn Thiện Toàn and Trần Ngọc Tuệ Mẫn).
import { shuffle, fail } from '../fun/util.js';
import { suit, label } from '../deck/cards.js';
import { mk, val, S, C, D, H } from './lib.js';

export const id = 'spy', name = 'Phản Gián', MIN = 2, MAX = 2, GOAL = 3;
export const CARDS = [...[H, D, C].flatMap((s) => [1, 2, 3, 4].map((v) => mk(v, s))), mk(5, S), mk(6, S), mk(7, S)];
const foe = (g, u) => g.seats.find((x) => x !== u);

function deal(g, rng) {
  const d = shuffle(CARDS, rng), a = g.seats[g.first], b = foe(g, a);
  Object.assign(g, { spy: d[0], face: d[1], hands: { [a]: d.slice(2, 9), [b]: d.slice(9) }, front: { [a]: [], [b]: [] }, log: [], turn: g.first });
  for (const u of g.seats) g.hands[u].sort((x, y) => CARDS.indexOf(x) - CARDS.indexOf(y));
}
export function create(seats, _opts, rng) {
  const g = { seats: [...seats], first: 0, no: 1, scores: Object.fromEntries(seats.map((u) => [u, 0])), last: null };
  deal(g, rng);
  return g;
}
export const waitingOn = (g) => (Math.max(...Object.values(g.scores)) >= GOAL ? [] : [g.seats[g.turn]]);
// PG4: everything true about card c among the cards someone holds: [kind, how many]
export function facts(c, held) {
  const all = [...new Set([...held, c])], out = [];
  const s = all.filter((x) => suit(x) === suit(c)).length, n = all.filter((x) => val(x) === val(c)).length, has = (v) => all.some((x) => val(x) === v);
  if (s > 1) out.push(['suit', s]);
  if (n > 1) out.push(['num', n]);
  let a = val(c), b = a;
  while (has(a - 1)) a--;
  while (has(b + 1)) b++;
  if (b - a > 1) out.push(['run', b - a + 1]);
  return out;
}
export const factText = (kind, n) => (kind === 'suit' ? `${n} lá cùng chất` : kind === 'num' ? `${n} lá cùng số` : `dãy ${n} số liên tiếp`);
export const held = (g, u) => [...g.hands[u], ...g.front[u]];

export function apply(g, u, act, rng) {
  if (u !== waitingOn(g)[0]) fail('Chưa tới lượt bạn');
  const o = foe(g, u);
  if (act?.kind === 'give') {
    if (!g.hands[u].includes(act.c)) fail('Bạn không có lá đó');
    const f = facts(act.c, held(g, u)).find(([k]) => k === act.fact);
    if (!f) fail('Thông tin đó không đúng với lá này');
    g.hands[u].splice(g.hands[u].indexOf(act.c), 1);
    g.front[o].push(act.c);
    g.log.push({ u, c: act.c, kind: f[0], n: f[1] });
    g.turn = 1 - g.turn;
    return { g, text: `đưa ${label(act.c)}: nằm trong ${factText(...f)}` };
  }
  if (act?.kind !== 'guess' || !CARDS.includes(act.c)) fail('Chọn một lá');
  const ok = act.c === g.spy;
  g.scores[ok ? u : o] += ok ? 2 : 1;
  g.last = { u, guess: act.c, spy: g.spy, ok, hands: g.hands };
  if (waitingOn(g).length) { g.first = 1 - g.first; g.no++; deal(g, rng); } // PG7
  return { g, text: ok ? `đoán gián điệp là ${label(act.c)}, đúng rồi` : `đoán gián điệp là ${label(act.c)}, sai. Gián điệp là ${label(g.last.spy)}` };
}
// The cards that can still be the spy for player `me`, from what `me` sees (PG8). The bot and the notes use it.
export function suspects(v, me) {
  const o = v.seats.find((x) => x !== me), known = new Set([v.face, ...v.hand, ...v.front[me], ...v.front[o]]), un = CARDS.filter((c) => !known.has(c));
  return un.filter((spy) => {
    const now = un.filter((c) => c !== spy); // then the other hand is exactly this
    return v.log.every((e, i) => {
      if (e.u !== o) return true;
      const before = v.log.slice(0, i), after = v.log.slice(i);
      const heldThen = [...now, ...after.filter((x) => x.u === o).map((x) => x.c), ...before.filter((x) => x.u === me).map((x) => x.c)];
      return facts(e.c, heldThen).some(([k, n]) => k === e.kind && n === e.n);
    });
  });
}
export function timeout(g, rng) {
  const u = g.seats[g.turn];
  for (const c of g.hands[u]) { const f = facts(c, held(g, u))[0]; if (f) return apply(g, u, { kind: 'give', c, fact: f[0] }, rng); }
  return apply(g, u, { kind: 'guess', c: suspects(view(g, u), u)[0] }, rng);
}
export function end(g) {
  if (waitingOn(g).length) return null;
  const [w, l] = [...g.seats].sort((a, b) => g.scores[b] - g.scores[a]);
  return { winners: [w], losers: [l], text: `${g.scores[w]} - ${g.scores[l]} điểm` };
}
export function view(g, u) {
  return { seats: g.seats, no: g.no, face: g.face, front: g.front, log: g.log, scores: g.scores, last: g.last, turn: g.seats[g.turn], hand: g.hands[u] ?? null, counts: Object.fromEntries(g.seats.map((x) => [x, g.hands[x].length])),
    facts: g.hands[u] ? Object.fromEntries(g.hands[u].map((c) => [c, facts(c, held(g, u))])) : null };
}
