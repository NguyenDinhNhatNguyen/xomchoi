// Rượu hay độc, RD1-RD8 in docs/fun-rules.md (In Vino Morte). A glass is 'W' (wine) or 'P' (poison).
import { pick, fail } from '../fun/util.js';

export const id = 'wine', name = 'Rượu hay độc', MIN = 3, MAX = 8;
export const RULES = [['cheese', 'Thêm phô mai: đảo ngược ly rượu', false]]; // RD8
export const cheeseMax = (n) => (n < 3 ? 0 : n < 5 ? 1 : n < 7 ? 2 : 3);
const round = (g) => Object.assign(g, { phase: 'pour', glass: {}, drunk: {}, cheese: [], moves: [], turn: g.seats.indexOf(g.dealer) });
export function create(seats, opts) {
  const g = { rules: opts?.rules ?? {}, seats: [...seats], alive: [...seats], dealer: seats[0], no: 1, last: null };
  return round(g);
}
const cur = (g) => g.seats[g.turn];
const over = (g) => g.alive.length < 2;
export const waitingOn = (g) => (over(g) ? [] : [cur(g)]);
const dies = (g, u) => (g.glass[u] === 'P') !== g.cheese.includes(u);
// who may be swapped with: anyone alive whose glass is still covered
export const targets = (g, u) => g.alive.filter((x) => x !== u && !g.drunk[x]);
export const thieves = (g, u) => (g.cheese.includes(u) ? [] : g.cheese.filter((x) => x !== u && !g.drunk[x]));

function advance(g) {
  do g.turn = (g.turn + 1) % g.seats.length; while (!g.alive.includes(cur(g)) && cur(g) !== g.dealer);
  if (cur(g) !== g.dealer) return null;
  const dead = g.alive.filter((u) => dies(g, u)), all = dead.length === g.alive.length; // RD5
  g.last = { no: g.no, dealer: g.dealer, glass: g.glass, cheese: g.cheese, dead: all ? [] : dead, all, moves: g.moves, seats: g.alive };
  if (!all) g.alive = g.alive.filter((u) => !dead.includes(u));
  g.no++;
  if (!over(g)) {
    let i = g.seats.indexOf(g.dealer); // RD6: the living player on the dealer's right
    do i = (i + g.seats.length - 1) % g.seats.length; while (!g.alive.includes(g.seats[i]));
    g.dealer = g.seats[i];
    round(g);
  }
  return all ? 'Ngửa ly: ai cũng trúng độc nên rót lại' : `Ngửa ly: ${dead.length} người trúng độc`;
}
export function apply(g, u, act) {
  if (u !== waitingOn(g)[0]) fail('Chưa tới lượt bạn');
  if (g.phase === 'pour') {
    const poison = act?.poison, cheese = act?.cheese ?? [];
    if (act?.kind !== 'pour' || !Array.isArray(poison) || !Array.isArray(cheese) || [...poison, ...cheese].some((x) => !g.alive.includes(x)) || new Set(poison).size !== poison.length || new Set(cheese).size !== cheese.length) fail('Rót ly chưa đúng');
    if (!poison.length || poison.length === g.alive.length) fail('Phải có ít nhất một ly rượu và một ly độc');
    if (cheese.length > (g.rules.cheese ? cheeseMax(g.alive.length) : 0)) fail('Quá nhiều phô mai');
    g.glass = Object.fromEntries(g.alive.map((x) => [x, poison.includes(x) ? 'P' : 'W']));
    g.cheese = [...cheese]; g.phase = 'drink';
    advance(g);
    return { g, text: 'đã rót xong' };
  }
  const k = act?.kind, to = act?.u;
  let text;
  if (k === 'drink') {
    g.drunk[u] = true; g.moves.push({ u, kind: 'drink', glass: g.glass[u], dead: dies(g, u) });
    text = `uống ly của mình: ${g.glass[u] === 'P' ? 'thuốc độc' : 'rượu'}${g.cheese.includes(u) ? ' kèm phô mai' : ''}${dies(g, u) ? ', gục' : ', vẫn sống'}`;
  } else if (k === 'swap' && targets(g, u).includes(to)) {
    [g.glass[u], g.glass[to]] = [g.glass[to], g.glass[u]]; g.moves.push({ u, kind: 'swap', to });
    text = 'đổi ly';
  } else if (k === 'steal' && thieves(g, u).includes(to)) {
    g.cheese.splice(g.cheese.indexOf(to), 1, u); g.moves.push({ u, kind: 'steal', to });
    text = 'lấy phô mai';
  } else fail('Không làm được lúc này');
  const end = advance(g);
  return { g, text: end ? `${text}. ${end}` : text };
}
export function timeout(g, rng) {
  const u = cur(g);
  if (g.phase !== 'pour') return apply(g, u, { kind: 'drink' });
  return apply(g, u, { kind: 'pour', poison: [pick(g.alive, rng)] });
}
export const end = (g) => (over(g) ? { winners: g.alive, losers: g.seats.filter((u) => !g.alive.includes(u)), text: 'Người cuối cùng còn sống' } : null);
export const view = (g, u) => ({
  seats: g.seats, alive: g.alive, dealer: g.dealer, phase: g.phase, no: g.no, turn: over(g) ? null : cur(g), moves: g.moves, last: g.last, cheese: g.cheese,
  cheeseMax: g.rules.cheese ? cheeseMax(g.alive.length) : 0, drunk: Object.fromEntries(Object.keys(g.drunk).map((x) => [x, g.glass[x]])),
  glass: u && u === g.dealer ? g.glass : null, targets: g.phase === 'drink' && !over(g) ? targets(g, cur(g)) : [], thieves: g.phase === 'drink' && !over(g) ? thieves(g, cur(g)) : [], over: over(g),
});
