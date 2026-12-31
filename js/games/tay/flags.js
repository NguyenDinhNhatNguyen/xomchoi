// Chín lá cờ, LC1-LC13 in docs/fun-rules.md (Battle Line). Troops are colour * 10 + value - 1 (0-59), tactics are 60-69.
import { shuffle, pick, fail } from '../fun/util.js';

export const id = 'flags', name = 'Chín lá cờ', MIN = 2, MAX = 2;
export const MODES = [['basic', 'Chỉ lá quân'], ['tactics', 'Thêm 10 lá mưu kế']];
export const RULES = [['late', 'Chỉ được chiếm cờ vào đầu lượt', false]];
export const COLOR = ['Đỏ', 'Cam', 'Vàng', 'Lục', 'Lam', 'Tím'];
export const TACTIC = { 60: ['Tướng Đông', 'Thay cho bất kỳ lá quân nào'], 61: ['Tướng Tây', 'Thay cho bất kỳ lá quân nào'], 62: ['Kỵ binh tinh nhuệ', 'Tính là số 8, màu nào cũng được'], 63: ['Lính khiên', 'Tính là số 1, 2 hoặc 3, màu nào cũng được'], 64: ['Sương mù', 'Cờ này chỉ so tổng số'], 65: ['Bùn lầy', 'Cờ này cần 4 lá mỗi bên'], 66: ['Trinh sát', 'Rút 3 lá, rồi úp 2 lá về chồng'], 67: ['Điều quân', 'Chuyển hoặc bỏ một lá của mình'], 68: ['Đào ngũ', 'Bỏ một lá của đối thủ'], 69: ['Phản bội', 'Kéo một lá quân của đối thủ về phía mình'] };
export const FORM = ['Rời', 'Dãy số', 'Cùng màu', 'Cùng số', 'Dãy cùng màu'];
export const col = (c) => Math.floor(c / 10), num = (c) => (c % 10) + 1, card = (k, n) => k * 10 + n - 1;
export const cardName = (c) => (c > 59 ? TACTIC[c][0] : `${num(c)} ${COLOR[col(c)]}`);
const LEADER = [60, 61], isWild = (c) => c >= 60 && c <= 63;
const foe = (g, u) => g.seats.find((x) => x !== u);
export const slots = (f) => (f.mud ? 4 : 3);

const canBe = (w, v) => (w < 62 ? true : w === 62 ? v === 8 : v <= 3);
// Can troops, wild cards and k cards of the pool fill exactly the values R?
function fill(R, troops, wilds, k, has) {
  const left = [...R];
  for (const c of troops) { const i = left.indexOf(num(c)); if (i < 0) return false; left.splice(i, 1); }
  const go = (ws, l) => (!ws.length ? l.length === k && l.every(has) : l.some((v, i) => canBe(ws[0], v) && go(ws.slice(1), l.filter((_, j) => j !== i))));
  return go(wilds, left);
}
const sum = (a) => a.reduce((x, y) => x + y, 0);
// LC5, LC6: the strongest formation [kind, sum] these cards can become with cards of the pool; null when it cannot be completed
export function best(cards, n, pool, fog = false) {
  const troops = cards.filter((c) => c < 60), wilds = cards.filter(isWild), k = n - cards.length;
  if (k < 0 || pool.length < k) return null;
  const wildMax = sum(wilds.map((w) => (w < 62 ? 10 : w === 62 ? 8 : 3))), top = (list) => sum(list.map(num).sort((a, b) => b - a).slice(0, k));
  const host = () => [0, sum(troops.map(num)) + wildMax + top(pool)];
  if (fog) return host();
  const one = new Set(troops.map(col)), colors = one.size > 1 ? [] : one.size ? [...one] : COLOR.map((_, i) => i), set = new Set(pool), any = new Set(pool.map(num));
  const runs = Array.from({ length: 11 - n }, (_, i) => 11 - n - i).map((s) => Array.from({ length: n }, (_, i) => s + i));
  for (const R of runs) if (colors.some((c) => fill(R, troops, wilds, k, (v) => set.has(card(c, v))))) return [4, sum(R)];
  for (let v = 10; v > 0; v--) if (troops.every((c) => num(c) === v) && wilds.every((w) => canBe(w, v)) && pool.filter((c) => num(c) === v).length >= k) return [3, v * n];
  let flush = null;
  for (const c of colors) { const p = pool.filter((x) => col(x) === c); if (p.length >= k) flush = Math.max(flush ?? 0, sum(troops.map(num)) + wildMax + top(p)); }
  if (flush !== null) return [2, flush];
  for (const R of runs) if (fill(R, troops, wilds, k, (v) => any.has(v))) return [1, sum(R)];
  return host();
}
const cmp = (a, b) => a[0] - b[0] || a[1] - b[1];

export function create(seats, opts, rng) {
  const d = shuffle(Array.from({ length: 60 }, (_, i) => i), rng), [a, b] = seats, tac = opts?.mode === 'tactics';
  const h = () => d.splice(0, 7).sort((x, y) => x - y);
  return { tac, rules: opts?.rules ?? {}, seats: [...seats], hands: { [a]: h(), [b]: h() }, deck: d, tdeck: tac ? shuffle(Object.keys(TACTIC).map(Number), rng) : [], flags: Array.from({ length: 9 }, () => ({ side: { [a]: [], [b]: [] }, owner: null, first: null, fog: false, mud: false })), used: { [a]: [], [b]: [] }, lost: [], turn: 0, phase: 'play', idle: 0, last: null, over: null };
}
const cur = (g) => g.seats[g.turn];
export const waitingOn = (g) => (g.over ? [] : [cur(g)]);
const room = (g, u, f) => !g.flags[f].owner && g.flags[f].side[u].length < slots(g.flags[f]);
export const pool = (g) => { const seen = new Set([...g.lost, ...g.flags.flatMap((f) => Object.values(f.side).flat())]); return Array.from({ length: 60 }, (_, i) => i).filter((c) => !seen.has(c)); };
// LC7: u may take flag f when nothing the other side can still do beats it
export function provable(g, u, f) {
  const F = g.flags[f], o = foe(g, u), n = slots(F);
  if (F.owner || F.side[u].length !== n) return false;
  const theirs = best(F.side[o], n, pool(g), F.fog);
  if (!theirs) return true;
  const d = cmp(best(F.side[u], n, [], F.fog), theirs);
  return d > 0 || (d === 0 && F.first === u); // LC8
}
function claim(g, u) {
  const got = [];
  for (let f = 0; f < 9 && !g.over; f++) if (provable(g, u, f)) {
    g.flags[f].owner = u; got.push(f + 1);
    const mine = g.flags.map((x) => x.owner === u);
    if (mine.filter(Boolean).length >= 5) g.over = { u, how: 'Chiếm 5 lá cờ' };
    else if (mine.some((x, i) => x && mine[i + 1] && mine[i + 2])) g.over = { u, how: 'Chiếm 3 lá cờ liền nhau' };
  }
  return got.length ? `. Chiếm cờ ${got.join(', ')}` : '';
}
function touch(g) { // who finished each flag first
  for (const F of g.flags) { const full = (u) => F.side[u].length === slots(F); if (F.first && !full(F.first)) F.first = null; F.first ??= g.seats.find(full) ?? null; }
}
export const troopSpots = (g, u) => (g.hands[u].some((c) => c < 60) ? g.flags.flatMap((_, f) => (room(g, u, f) ? [f] : [])) : []);
export function tacticOk(g, u, c) { // LC9, LC10
  if (g.used[u].length > g.used[foe(g, u)].length) return false;
  const o = foe(g, u), open = (x) => g.flags.some((F) => !F.owner && F.side[x].length), free = g.flags.some((_, f) => room(g, u, f));
  if (LEADER.includes(c)) return free && !g.flags.some((F) => F.side[u].some((x) => LEADER.includes(x)));
  if (c === 62 || c === 63) return free;
  if (c === 64) return g.flags.some((F) => !F.owner && !F.fog);
  if (c === 65) return g.flags.some((F) => !F.owner && !F.mud);
  if (c === 66) return g.deck.length + g.tdeck.length > 0;
  if (c === 67) return open(u);
  if (c === 68) return open(o);
  return free && g.flags.some((F) => !F.owner && F.side[o].some((x) => x < 60));
}
function pass(g) { // the turn goes over; LC12 claims at the start of a turn
  g.phase = 'play'; g.turn = 1 - g.turn;
  return g.rules.late && !g.over ? claim(g, cur(g)) : '';
}
function draw(g, u, from) { const d = from === 'tactic' ? g.tdeck : g.deck; g.hands[u].push(d.pop()); g.hands[u].sort((a, b) => a - b); }
function after(g, u, text) {
  touch(g);
  let t = text + (g.rules.late ? '' : claim(g, u));
  if (g.over) return { g, by: u, text: t };
  if (g.hands[u].length < 7 && g.deck.length && g.tdeck.length) { g.phase = 'draw'; return { g, by: u, text: t }; }
  if (g.hands[u].length < 7 && (g.deck.length || g.tdeck.length)) draw(g, u, g.deck.length ? 'troop' : 'tactic');
  t += pass(g);
  return { g, by: u, text: t };
}
export function apply(g, u, act) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  const h = g.hands[u], o = foe(g, u), k = act?.kind;
  if (g.phase === 'draw') {
    if (k !== 'draw' || !['troop', 'tactic'].includes(act.from)) fail('Chọn chồng để rút');
    draw(g, u, act.from);
    return { g, text: `rút một lá ${act.from === 'tactic' ? 'mưu kế' : 'quân'}${pass(g)}` };
  }
  if (g.phase === 'scout') {
    const cs = act?.cards;
    if (k !== 'back' || !Array.isArray(cs) || cs.length !== g.back || new Set(cs).size !== cs.length || cs.some((c) => !h.includes(c))) fail(`Chọn đúng ${g.back} lá để trả`);
    for (const c of cs) { h.splice(h.indexOf(c), 1); (c < 60 ? g.deck : g.tdeck).push(c); }
    touch(g);
    const t = g.rules.late ? '' : claim(g, u);
    return { g, text: `trả ${cs.length} lá về chồng${t}${g.over ? '' : pass(g)}` };
  }
  if (k === 'pass') {
    if (troopSpots(g, u).length) fail('Bạn còn đặt được lá quân');
    g.idle++;
    if (g.idle >= 2) { // nobody can move any more
      const n = g.seats.map((x) => g.flags.filter((F) => F.owner === x).length);
      g.over = { u: n[0] === n[1] ? null : g.seats[n[0] > n[1] ? 0 : 1], how: 'Hết nước đi, so số cờ' };
      return { g, text: 'bỏ lượt' };
    }
    return { g, text: `bỏ lượt vì không đặt được quân${g.rules.late ? '' : claim(g, u)}${g.over ? '' : pass(g)}` };
  }
  const c = act?.c, f = act?.f, F = g.flags[f];
  if (k !== 'play' || !h.includes(c)) fail('Bạn không có lá đó');
  if (c > 59 && !tacticOk(g, u, c)) fail(g.used[u].length > g.used[o].length ? 'Bạn đã dùng nhiều mưu kế hơn đối thủ một lá' : 'Lúc này không dùng được lá đó');
  const spot = () => { if (!F || !room(g, u, f)) fail('Chọn một cờ còn chỗ'); };
  const take = (who, x) => { const G = g.flags[act.from]; if (!G || G.owner || !G.side[who].includes(x)) fail('Chọn một lá ở cờ chưa ai chiếm'); G.side[who].splice(G.side[who].indexOf(x), 1); };
  let text = `đặt ${cardName(c)} vào cờ ${f + 1}`;
  if (c < 60 || isWild(c)) { spot(); F.side[u].push(c); }
  else if (c === 64 || c === 65) { if (!F || F.owner || F[c === 64 ? 'fog' : 'mud']) fail('Chọn một cờ chưa ai chiếm'); F[c === 64 ? 'fog' : 'mud'] = true; }
  else if (c === 67) {
    const to = act.to === null ? null : g.flags[act.to];
    if (act.to !== null && (act.to === act.from || !to || !room(g, u, act.to))) fail('Chọn một cờ khác còn chỗ, hoặc bỏ lá đó');
    take(u, act.x); if (to) to.side[u].push(act.x); else g.lost.push(act.x);
    text = to ? `Điều quân: chuyển ${cardName(act.x)} sang cờ ${act.to + 1}` : `Điều quân: bỏ ${cardName(act.x)}`;
  } else if (c === 68) { take(o, act.x); g.lost.push(act.x); text = `Đào ngũ: đối thủ mất ${cardName(act.x)}`; }
  else if (c === 69) {
    if (!(act.x < 60) || !g.flags[act.to] || !room(g, u, act.to)) fail('Chọn một lá quân của đối thủ và một cờ còn chỗ');
    take(o, act.x); g.flags[act.to].side[u].push(act.x); text = `Phản bội: kéo ${cardName(act.x)} về cờ ${act.to + 1}`;
  } else if (c === 66) {
    const n = Math.min(3, g.deck.length + g.tdeck.length), from = Array.isArray(act.from) ? act.from : [], t = from.filter((x) => x === 'tactic').length;
    if (from.length !== n || from.some((x) => !['troop', 'tactic'].includes(x)) || t > g.tdeck.length || n - t > g.deck.length) fail(`Chọn đủ ${n} lá từ hai chồng`);
    h.splice(h.indexOf(c), 1); g.used[u].push(c); g.idle = 0;
    for (const x of from) draw(g, u, x);
    g.phase = 'scout'; g.back = Math.min(2, h.length); g.last = { u, c };
    return { g, text: `Trinh sát: rút ${n} lá` };
  }
  h.splice(h.indexOf(c), 1); g.idle = 0;
  if (c > 59) g.used[u].push(c);
  g.last = { u, c, f: f ?? act.to ?? act.from };
  return after(g, u, text);
}
export function timeout(g, rng) {
  const u = cur(g), h = g.hands[u];
  if (g.phase === 'draw') return apply(g, u, { kind: 'draw', from: 'troop' });
  if (g.phase === 'scout') return apply(g, u, { kind: 'back', cards: shuffle(h, rng).slice(0, g.back) });
  const s = troopSpots(g, u);
  return apply(g, u, s.length ? { kind: 'play', c: pick(h.filter((c) => c < 60), rng), f: pick(s, rng) } : { kind: 'pass' });
}
export function end(g) {
  if (!g.over) return null;
  const w = g.over.u;
  return w ? { winners: [w], losers: [foe(g, w)], text: g.over.how } : { winners: [], losers: [], text: 'Hòa' };
}
export const view = (g, u) => {
  const my = !!g.hands[u] && !g.over && cur(g) === u;
  return {
    seats: g.seats, hand: g.hands[u] ?? null, tac: g.tac, late: !!g.rules.late, flags: g.flags, deck: g.deck.length, tdeck: g.tdeck.length, used: g.used, lost: g.lost, turn: cur(g), phase: g.phase, back: g.back ?? 0, last: g.last, over: !!g.over,
    spots: my && g.phase === 'play' ? troopSpots(g, u) : [], room: my ? g.flags.map((_, f) => room(g, u, f)) : [], ok: my && g.phase === 'play' ? g.hands[u].filter((c) => c > 59 && tacticOk(g, u, c)) : [], counts: Object.fromEntries(g.seats.map((x) => [x, g.hands[x].length])),
  };
};
