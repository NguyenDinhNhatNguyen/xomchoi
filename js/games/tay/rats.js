// Tám chiến binh, CB1-CB11 in docs/fun-rules.md (BraveRats / R).
import { shuffle, pick, fail } from '../fun/util.js';

export const id = 'rats', name = 'Tám chiến binh', MIN = 2, MAX = 2;
export const MODES = [['same', 'Mỗi bên đủ 0 tới 7'], ['random', 'Chia ngẫu nhiên 16 lá'], ['princess', 'Hai hoàng tử đấu hai công chúa']];
export const RULES = [['fast', 'Đánh nhanh: 3 trận thắng là đủ', false], ['traitor', 'Kẻ phản bội: đổi nhau một lá ngẫu nhiên', false], ['draw3', 'Chỉ cầm 3 lá, đánh một rút một', false]];
export const WHO = ['Nhạc công', 'Công chúa', 'Gián điệp', 'Sát thủ', 'Sứ giả', 'Phù thủy', 'Tướng quân', 'Hoàng tử'];
export const POWER = ['Hủy trận này, để dành cho trận sau', 'Gặp Hoàng tử thì thắng cả ván', 'Trận sau đối thủ phải ngửa bài trước', 'Ai nhỏ hơn thì thắng, trừ Hoàng tử', 'Thắng thì tính 2 trận', 'Xóa năng lực của lá đối thủ', 'Trận sau lá của bạn được +2', 'Thắng mọi lá, trừ Công chúa và Nhạc công'];
const need = (g) => (g.rules.fast ? 3 : 4);

function deal(g, rng) {
  const [a, b] = g.seats, all = [0, 1, 2, 3, 4, 5, 6, 7];
  let x = [...all], y = [...all];
  if (g.mode === 'random') { const d = shuffle([...all, ...all], rng); x = d.slice(0, 8); y = d.slice(8); }
  if (g.mode === 'princess') { x[1] = 7; y[7] = 1; }
  if (g.rules.traitor) { const i = Math.floor(rng() * 8), j = Math.floor(rng() * 8); [x[i], y[j]] = [y[j], x[i]]; }
  Object.assign(g, { hands: {}, piles: {}, wins: { [a]: 0, [b]: 0 }, held: [], bonus: {}, first: null, picks: {}, log: [], won: null });
  for (const [u, h] of [[a, x], [b, y]]) {
    const d = g.rules.draw3 ? shuffle(h, rng) : h;
    g.hands[u] = (g.rules.draw3 ? d.splice(0, 3) : d.splice(0)).sort((p, q) => p - q);
    g.piles[u] = d;
  }
}
export function create(seats, opts, rng) {
  const g = { mode: MODES.some(([m]) => m === opts?.mode) ? opts.mode : 'same', rules: opts?.rules ?? {}, seats: [...seats], no: 1, last: null, redeals: 0 };
  deal(g, rng);
  return g;
}
export const waitingOn = (g) => (g.won ? [] : g.first && !(g.first in g.picks) ? [g.first] : g.seats.filter((u) => !(u in g.picks)));

// CB4-CB9: who takes the battle, 0 or 1, null when it is put on hold. crown: it wins the whole game.
export function battle(a, b, pa = 0, pb = 0) {
  const wiz = a === 5 || b === 5, high = a + pa === b + pb ? null : a + pa > b + pb ? 0 : 1;
  if (wiz) return { w: high };
  if (a === 0 || b === 0) return { w: null };
  if (a === 1 && b === 7) return { w: 0, crown: true };
  if (b === 1 && a === 7) return { w: 1, crown: true };
  if (a === 7 !== (b === 7)) return { w: a === 7 ? 0 : 1 };
  if (a === 3 || b === 3) return { w: high === null ? null : 1 - high };
  return { w: high };
}
export function apply(g, u, act, rng) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  if (act?.kind !== 'play' || !g.hands[u].includes(act.c)) fail('Bạn không có lá đó');
  g.picks[u] = act.c;
  if (g.seats.some((x) => !(x in g.picks))) return { g, text: g.first === u ? `ngửa trước lá ${act.c}, ${WHO[act.c]}` : 'đã chọn xong' };
  const [a, b] = g.seats, x = g.picks[a], y = g.picks[b], r = battle(x, y, g.bonus[a], g.bonus[b]);
  for (const s of g.seats) { g.hands[s].splice(g.hands[s].indexOf(g.picks[s]), 1); if (g.piles[s].length) { g.hands[s].push(g.piles[s].pop()); g.hands[s].sort((p, q) => p - q); } }
  const active = (s, c) => g.picks[s] === c && g.picks[s === a ? b : a] !== 5; // the wizard erases the other card's power
  const row = { [a]: x, [b]: y, bonus: g.bonus, w: r.w === null ? null : g.seats[r.w], n: 0, no: g.log.length + 1 };
  const two = (s) => (active(s, 4) ? 2 : 1); // CB8
  g.first = active(a, 2) && !active(b, 2) ? b : active(b, 2) && !active(a, 2) ? a : null;
  const bonus = Object.fromEntries(g.seats.filter((s) => active(s, 6)).map((s) => [s, 2]));
  if (r.w === null) g.held.push({ [a]: two(a), [b]: two(b) });
  else { row.n = two(row.w) + g.held.reduce((n, e) => n + e[row.w], 0); g.wins[row.w] += row.n; g.held = []; }
  g.log.push(row); g.last = row; g.picks = {}; g.bonus = bonus;
  const vs = row.w === b ? `${y} gặp ${x}` : `${x} gặp ${y}`; // the winner's card first, the line starts with his name
  if (r.crown) { g.won = { u: row.w, crown: true }; return { g, by: row.w, text: `${vs}: Công chúa gặp Hoàng tử, thắng cả ván` }; }
  if (row.w && g.wins[row.w] >= need(g)) { g.won = { u: row.w }; return { g, by: row.w, text: `${vs}: thắng trận quyết định` }; }
  if (!g.hands[a].length) { // CB10
    g.no++; g.redeals++;
    if (g.redeals < 5) deal(g, rng); else g.won = { u: null };
    return { g, by: row.w ?? a, text: `${vs}. Hết bài mà chưa ai đủ trận thắng${g.won ? ', ván hòa' : ', chia lại'}` };
  }
  return { g, by: row.w ?? a, text: row.w ? `${vs}: thắng ${row.n > 1 ? `${row.n} trận` : 'trận này'}` : `${vs}: trận này để dành` };
}
export function timeout(g, rng) { let r; for (const u of waitingOn(g)) if (!g.won && waitingOn(g).includes(u)) r = apply(g, u, { kind: 'play', c: pick(g.hands[u], rng) }, rng); return r; }
export function end(g) {
  if (!g.won) return null;
  const w = g.won.u;
  return w ? { winners: [w], losers: g.seats.filter((u) => u !== w), text: g.won.crown ? 'Công chúa cưới Hoàng tử' : `${g.wins[w]} - ${g.wins[g.seats.find((u) => u !== w)]}` } : { winners: [], losers: [], text: 'Hòa' };
}
export const view = (g, u) => ({
  mode: g.mode, seats: g.seats, hand: g.hands[u] ?? null, need: need(g), wins: g.wins, held: g.held.length, bonus: g.bonus, first: g.first, no: g.no, log: g.log, last: g.last, picked: Object.keys(g.picks), pick: g.picks[u] ?? null,
  shown: g.first && g.first in g.picks ? g.picks[g.first] : null, counts: Object.fromEntries(g.seats.map((x) => [x, g.hands[x].length + g.piles[x].length])), over: !!g.won, draw3: !!g.rules.draw3,
});
