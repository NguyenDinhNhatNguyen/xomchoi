// Hạ bệ hoàng gia, HB1-HB13 in docs/fun-rules.md (Regicide). Everyone wins or loses together.
import { shuffle, fail } from '../fun/util.js';
import { suit, label } from '../deck/cards.js';
import { mk, val, S, C, D, H } from './lib.js';

export const id = 'regicide', name = 'Hạ bệ hoàng gia', MIN = 1, MAX = 4, coop = true;
const JESTERS = [52, 53], isJester = (c) => c > 51;
export const power = (c) => (isJester(c) ? 0 : { 11: 10, 12: 15, 13: 20 }[val(c)] ?? val(c)); // HB11
export const HP = { 11: 20, 12: 30, 13: 40 };
const MAXHAND = [8, 7, 6, 5];
export const cardName = (c) => (isJester(c) ? 'Joker' : label(c));

export function create(seats, _opts, rng) {
  const n = seats.length, row = (v) => shuffle([S, C, D, H].map((s) => mk(v, s)), rng);
  const g = { seats: [...seats], castle: [...row(11), ...row(12), ...row(13)], discard: [], hands: {}, turn: 0, phase: 'play', yields: 0, jokers: n === 1 ? 2 : 0, won: null, last: null, max: MAXHAND[n - 1] };
  const d = [S, C, D, H].flatMap((s) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((v) => mk(v, s))).concat(JESTERS.slice(0, Math.max(0, n - 2)));
  g.tavern = shuffle(d, rng);
  for (const u of seats) g.hands[u] = g.tavern.splice(0, g.max);
  face(g);
  return g;
}
function face(g) { g.enemy = g.castle.shift(); g.dmg = 0; g.plays = []; g.open = false; } // open: a Joker cancelled the immunity
const cur = (g) => g.seats[g.turn];
export const waitingOn = (g) => (g.won ? [] : [cur(g)]);
const immune = (g, s) => suit(g.enemy) === s && !g.open;
export const shield = (g) => (immune(g, S) ? 0 : g.plays.reduce((n, p) => n + (p.cards.some((c) => !isJester(c) && suit(c) === S) ? p.v : 0), 0)); // HB10: counted over all plays, so a Joker brings older spades to life
export const attack = (g) => Math.max(0, power(g.enemy) - shield(g));
const sum = (cs) => cs.reduce((n, c) => n + power(c), 0);
export function valid(cards) { // HB6, HB7, HB9
  if (!cards.length || new Set(cards).size !== cards.length) return false;
  if (cards.length === 1) return true;
  if (cards.some(isJester)) return false;
  if (cards.some((c) => val(c) === 1)) return cards.length === 2;
  return cards.every((c) => val(c) === val(cards[0])) && sum(cards) <= 10;
}
export const canYield = (g) => g.yields < Math.max(1, g.seats.length - 1); // HB8

function start(g) { if (!g.hands[cur(g)].length && !canYield(g) && !g.jokers) g.won = { ok: false, why: 'không còn lá để đánh' }; }
function endTurn(g) { g.turn = (g.turn + 1) % g.seats.length; g.phase = 'play'; start(g); }
function hit(g) { // step 4
  const need = attack(g), h = g.hands[cur(g)];
  if (!need) { endTurn(g); return ' Địch không gây được sát thương.'; }
  g.phase = 'suffer';
  if (sum(h) < need && !g.jokers) { g.won = { ok: false, why: 'không đủ bài chịu đòn' }; return ` Không đủ bài để chịu ${need} sát thương.`; }
  return ` Phải chịu ${need} sát thương.`;
}
function drawFor(g, n) {
  let i = g.turn, got = 0;
  while (got < n && g.tavern.length && g.seats.some((u) => g.hands[u].length < g.max)) {
    const h = g.hands[g.seats[i]];
    if (h.length < g.max) { h.push(g.tavern.shift()); got++; }
    i = (i + 1) % g.seats.length;
  }
  return got;
}
export function apply(g, u, act, rng) {
  if (u !== waitingOn(g)[0]) fail('Chưa tới lượt bạn');
  const h = g.hands[u], k = act?.kind;
  if (k === 'refill' && g.jokers && ['play', 'suffer'].includes(g.phase)) { // HB12
    g.jokers--; g.discard.push(...h.splice(0)); h.push(...g.tavern.splice(0, g.max));
    if (g.phase === 'suffer' && sum(h) < attack(g) && !g.jokers) g.won = { ok: false, why: 'không đủ bài chịu đòn' };
    else if (g.phase === 'play') start(g);
    return { g, text: 'dùng Joker, bỏ hết bài và rút lại đầy tay' };
  }
  if (k === 'next' && g.phase === 'next') {
    if (!g.seats.includes(act.u)) fail('Chọn một người');
    g.turn = g.seats.indexOf(act.u); g.phase = 'play'; start(g);
    return { g, by: act.u, text: 'được chọn đi tiếp' };
  }
  const cards = act?.cards;
  if (k === 'pay' && g.phase === 'suffer') {
    if (!Array.isArray(cards) || new Set(cards).size !== cards.length || cards.some((c) => !h.includes(c))) fail('Chọn lá trên tay');
    if (sum(cards) < attack(g)) fail(`Cần bỏ ít nhất ${attack(g)} điểm`);
    g.hands[u] = h.filter((c) => !cards.includes(c)); g.discard.push(...cards);
    g.last = { u, pay: cards };
    endTurn(g);
    return { g, text: `bỏ ${cards.map(cardName).join(', ')} để chịu đòn` };
  }
  if (g.phase !== 'play') fail('Không làm được lúc này');
  if (k === 'yield') {
    if (!canYield(g)) fail('Mọi người khác vừa nhường, bạn phải đánh');
    g.yields++; g.last = { u, yield: true };
    return { g, text: `nhường lượt.${hit(g)}` };
  }
  if (k !== 'play' || !Array.isArray(cards) || cards.some((c) => !h.includes(c)) || !valid(cards)) fail('Không đánh được các lá đó cùng nhau');
  g.yields = 0;
  g.hands[u] = h.filter((c) => !cards.includes(c));
  const v = sum(cards), names = cards.map(cardName).join(' + ');
  g.plays.push({ u, cards, v }); g.last = { u, cards, v };
  if (isJester(cards[0])) { g.open = true; g.phase = 'next'; return { g, text: 'đánh Joker: địch hết miễn nhiễm. Chọn người đi tiếp' }; }
  const on = (s) => cards.some((c) => suit(c) === s) && !immune(g, s), notes = [];
  if (on(H) && g.discard.length) { const d = shuffle(g.discard, rng), up = d.splice(0, v); g.tavern.push(...up); g.discard = d; notes.push(`hồi ${up.length} lá`); }
  if (on(D)) { const n = drawFor(g, v); notes.push(`cả đội rút ${n} lá`); }
  if (on(S)) notes.push(`giảm ${v} sức đánh`);
  const dealt = v * (on(C) ? 2 : 1);
  g.dmg += dealt;
  const say = `đánh ${names}: ${dealt} sát thương${notes.length ? `, ${notes.join(', ')}` : ''}.`, max = HP[val(g.enemy)];
  if (g.dmg < max) return { g, text: say + hit(g) };
  const exact = g.dmg === max, down = g.enemy;
  if (exact) g.tavern.unshift(down); else g.discard.push(down);
  g.discard.push(...g.plays.flatMap((p) => p.cards));
  g.last = { ...g.last, down, exact };
  if (!g.castle.length) { g.won = { ok: true }; g.plays = []; return { g, text: `${say} Hạ được ${label(down)}, vị vua cuối cùng` }; }
  face(g); start(g); // HB5: the same player goes on against the next one
  return { g, text: `${say} Hạ được ${label(down)}${exact ? ' vừa khít, lá đó lên đầu chồng rút' : ''}` };
}
// The cheapest way to cover the damage: least waste first, then fewest points of tempo
export function cheapest(h, need) {
  let best = null, b = Infinity;
  for (let m = 1; m < 1 << h.length; m++) {
    const cs = h.filter((_, i) => m & (1 << i)), s = sum(cs), w = s * 10 + cs.length + cs.filter((c) => !isJester(c) && val(c) === 1).length * 40 + cs.filter(isJester).length * 90;
    if (s >= need && w < b) { b = w; best = cs; }
  }
  return best;
}
export function timeout(g, rng) {
  const u = cur(g), h = g.hands[u];
  if (g.phase === 'next') return apply(g, u, { kind: 'next', u }, rng);
  if (g.phase === 'suffer') { const cs = cheapest(h, attack(g)); return apply(g, u, cs ? { kind: 'pay', cards: cs } : { kind: 'refill' }, rng); }
  if (!h.length) return apply(g, u, canYield(g) ? { kind: 'yield' } : { kind: 'refill' }, rng);
  return apply(g, u, { kind: 'play', cards: [h[0]] }, rng);
}
export function end(g) {
  if (!g.won) return null;
  const medal = g.seats.length === 1 ? `. Huy chương ${['đồng', 'bạc', 'vàng'][g.jokers]}` : '', left = g.castle.length + 1;
  return g.won.ok ? { winners: g.seats, losers: [], text: `Hạ hết 12 người hoàng gia${medal}` } : { winners: [], losers: g.seats, text: `Thua: ${g.won.why}. Còn ${left} người hoàng gia` };
}
export const view = (g, u) => ({
  seats: g.seats, hand: g.hands[u] ?? null, counts: Object.fromEntries(g.seats.map((x) => [x, g.hands[x].length])), max: g.max, enemy: g.enemy, hp: HP[val(g.enemy)], dmg: g.dmg, attack: attack(g), shield: shield(g), open: g.open,
  plays: g.plays, castle: g.castle.length, tavern: g.tavern.length, discard: g.discard.length, discarded: g.discard, turn: cur(g), phase: g.phase, canYield: canYield(g), jokers: g.jokers, last: g.last, won: g.won,
});
