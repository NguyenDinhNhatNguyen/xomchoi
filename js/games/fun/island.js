// Khai hoang đảo, KH1-KH12 in docs/fun-rules.md: roll for goods, build roads, villages and towns, trade, first to 10 points.
import { fail, shuffle, topOf } from './util.js';
import { HEX, CORNER, EDGE, NEXT, PORT_EDGES } from './island-map.js';

export const id = 'island', name = 'Khai hoang đảo', MIN = 3, MAX = 4;
export const SECONDS = [90, 60, 120, 180], START_SEC = 90;
export const MODES = [['10', 'Đủ 10 điểm'], ['8', 'Ván nhanh, 8 điểm']];
export const RULES = [['mild', 'Cướp nương tay với người từ 2 điểm trở xuống', false]]; // KH11
export const GOODS = ['gỗ', 'gạch', 'lúa', 'cừu', 'đá'];
export const COST = { road: [1, 1, 0, 0, 0], village: [1, 1, 1, 1, 0], town: [0, 0, 2, 0, 3], card: [0, 0, 1, 1, 1] };
export const STOCK = { road: 15, village: 5, town: 4 };
export const CARD = { guard: 'Dân quân', point: 'Công trạng', roads: 'Mở đường', plenty: 'Được mùa', corner: 'Thu mua' };
const CARDS = { guard: 14, point: 5, roads: 2, plenty: 2, corner: 2 };
const ROUNDS = 80, OFFERS = 5;

const sum = (a) => a.reduce((x, y) => x + y, 0);
export const has = (hand, cost) => cost.every((n, i) => hand[i] >= n);
const words = (a) => a.flatMap((n, i) => (n ? [`${n} ${GOODS[i]}`] : [])).join(', ');
const isGoods = (a) => Array.isArray(a) && a.length === 5 && a.every((n) => Number.isInteger(n) && n >= 0 && n < 100);
const isOne = (i) => Number.isInteger(i) && i >= 0 && i < 5;

function layout(rng) { // KH1
  const land = shuffle([0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 5], rng);
  for (;;) {
    const nums = shuffle([2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12], rng);
    const hexes = land.map((t) => [t, t === 5 ? 0 : nums.pop()]), red = (i) => [6, 8].includes(hexes[i][1]);
    if (!hexes.some((_, i) => red(i) && NEXT[i].some(red))) return hexes;
  }
}

export function create(seats, opts, rng) {
  const hexes = layout(rng), all = (f) => Object.fromEntries(seats.map((u) => [u, f()]));
  const kinds = shuffle([0, 1, 2, 3, 4, 5, 5, 5, 5], rng); // 5 = any good, 3 for 1
  return {
    seats: [...seats], target: opts?.mode === '8' ? 8 : 10, mild: !!opts?.rules?.mild, hexes, ports: PORT_EDGES.map((e, i) => [e, kinds[i]]), robber: hexes.findIndex((h) => h[0] === 5),
    towns: {}, roads: {}, hands: all(() => [0, 0, 0, 0, 0]), cards: all(() => []), newly: {}, used: all(() => 0), deck: shuffle(Object.entries(CARDS).flatMap(([k, n]) => Array(n).fill(k)), rng),
    phase: 'village', line: [...seats, ...[...seats].reverse()], cur: seats[0], spot: null, turns: 0, dice: null, need: {}, back: 'main', played: false, free: 0, offer: null, offers: 0, long: null, army: null, done: false,
  };
}

// ---------- what may be built; s is the game or a player's view of it ----------
const near = (s, v) => CORNER[v].n.some((n) => s.towns[n]);
export const villageSpots = (s, u, start) => CORNER.flatMap((c, v) => (!s.towns[v] && !near(s, v) && (start || c.e.some((e) => s.roads[e] === u)) ? [v] : []));
export const townSpots = (s, u) => Object.keys(s.towns).map(Number).filter((v) => s.towns[v][0] === u && s.towns[v][1] === 1);
export const roadSpots = (s, u, from = null) => EDGE.flatMap((e, i) => (!s.roads[i] && [e.a, e.b].some((v) => (from != null ? v === from : s.towns[v] ? s.towns[v][0] === u : CORNER[v].e.some((k) => s.roads[k] === u))) ? [i] : []));
export const built = (s, u) => ({ road: Object.values(s.roads).filter((o) => o === u).length, village: Object.values(s.towns).filter((t) => t[0] === u && t[1] === 1).length, town: Object.values(s.towns).filter((t) => t[0] === u && t[1] === 2).length });
export function rates(s, u) { // KH7
  const r = [4, 4, 4, 4, 4];
  for (const [e, k] of s.ports) if ([EDGE[e].a, EDGE[e].b].some((v) => s.towns[v]?.[0] === u)) for (let i = 0; i < 5; i++) if (k === 5) r[i] = Math.min(r[i], 3); else if (k === i) r[i] = 2;
  return r;
}
export const ownersAt = (s, h) => [...new Set(HEX[h].c.flatMap((v) => (s.towns[v] ? [s.towns[v][0]] : [])))];
export function roadLength(s, u) { // KH9: longest run without using a road twice or passing another player's house
  const walk = (v, seen) => {
    if (seen.size && s.towns[v] && s.towns[v][0] !== u) return 0;
    let best = 0;
    for (const e of CORNER[v].e) if (s.roads[e] === u && !seen.has(e)) { seen.add(e); best = Math.max(best, 1 + walk(EDGE[e].a === v ? EDGE[e].b : EDGE[e].a, seen)); seen.delete(e); }
    return best;
  };
  const ends = new Set(Object.keys(s.roads).filter((e) => s.roads[e] === u).flatMap((e) => [EDGE[e].a, EDGE[e].b]));
  return Math.max(0, ...[...ends].map((v) => walk(v, new Set())));
}
export const open = (s, u) => { const b = built(s, u); return b.village + b.town * 2 + (s.long === u ? 2 : 0) + (s.army === u ? 2 : 0); }; // points everyone can see
const points = (g, u) => open(g, u) + g.cards[u].filter((c) => c === 'point').length;
export function robberSpots(s) { // KH4, KH11
  const all = HEX.map((_, h) => h).filter((h) => h !== s.robber);
  const kind = s.mild ? all.filter((h) => ownersAt(s, h).every((o) => o === s.cur || open(s, o) > 2)) : all;
  return kind.length ? kind : all;
}

function crown(g) { // KH9
  const len = Object.fromEntries(g.seats.map((u) => [u, roadLength(g, u)])), top = Math.max(...Object.values(len)), lead = g.seats.filter((u) => len[u] === top);
  if (top < 5) g.long = null; else if (!lead.includes(g.long)) g.long = lead.length === 1 ? lead[0] : null;
  for (const u of g.seats) if (g.used[u] >= 3 && g.used[u] > (g.army ? g.used[g.army] : 2)) g.army = u;
}
const move = (hand, cost, k) => cost.forEach((n, i) => { hand[i] += k * n; });
function pay(g, u, what) {
  if (built(g, u)[what] >= STOCK[what]) fail(`Bạn đã xây hết số ${{ road: 'đường', village: 'làng', town: 'phố' }[what]}`);
  if (!has(g.hands[u], COST[what])) fail('Không đủ hàng');
  move(g.hands[u], COST[what], -1);
}

function roll(g, rng) {
  g.dice = [1 + Math.floor(rng() * 6), 1 + Math.floor(rng() * 6)];
  const n = g.dice[0] + g.dice[1];
  g.phase = 'main';
  if (n === 7) {
    for (const u of g.seats) if (sum(g.hands[u]) > 7) g.need[u] = Math.floor(sum(g.hands[u]) / 2);
    g.back = 'main';
    g.phase = Object.keys(g.need).length ? 'drop' : 'robber';
    return 'đổ ra 7, bọn cướp tới!';
  }
  const got = {};
  g.hexes.forEach(([t, k], h) => {
    if (k !== n || h === g.robber) return;
    for (const v of HEX[h].c) if (g.towns[v]) { const [u, lv] = g.towns[v]; (got[u] ??= [0, 0, 0, 0, 0])[t] += lv; }
  });
  for (const [u, a] of Object.entries(got)) move(g.hands[u], a, 1);
  return `đổ ra ${n}. ${Object.entries(got).map(([u, a]) => `{${u}} nhận ${words(a)}`).join('. ') || 'Không ai có hàng'}`;
}
function next(g) {
  Object.assign(g, { cur: g.seats[(g.seats.indexOf(g.cur) + 1) % g.seats.length], phase: 'roll', played: false, newly: {}, free: 0, offer: null, offers: 0, dice: null });
  if (++g.turns >= ROUNDS * g.seats.length) g.done = true;
}
export const waitingOn = (g) => {
  if (g.done) return [];
  if (g.phase === 'drop') return Object.keys(g.need);
  return g.offer ? [g.cur, ...g.seats.filter((u) => u !== g.cur && !g.offer.yes.includes(u) && !g.offer.no.includes(u))] : [g.cur];
};

function use(g, u, act) { // KH8
  const c = act.card;
  if (g.played) fail('Mỗi lượt chỉ dùng một lá');
  if (g.phase === 'roll' && c !== 'guard') fail('Đổ xúc xắc trước đã');
  if (c === 'point' || !(c in CARD) || g.cards[u].filter((x) => x === c).length <= (g.newly[c] ?? 0)) fail('Bạn không dùng được lá này');
  let text = `dùng lá ${CARD[c]}`;
  if (c === 'guard') { g.used[u]++; g.back = g.phase; g.phase = 'robber'; }
  if (c === 'roads') { g.free = Math.min(2, STOCK.road - built(g, u).road); if (!roadSpots(g, u).length || !g.free) fail('Không còn chỗ làm đường'); }
  if (c === 'plenty') { if (!isGoods(act.goods) || sum(act.goods) !== 2) fail('Chọn đúng 2 món'); move(g.hands[u], act.goods, 1); text += `, lấy ${words(act.goods)}`; }
  if (c === 'corner') {
    if (!isOne(act.good)) fail('Chọn một món');
    let n = 0;
    for (const o of g.seats) if (o !== u) { n += g.hands[o][act.good]; g.hands[o][act.good] = 0; }
    g.hands[u][act.good] += n; text += `, thu ${n} ${GOODS[act.good]}`;
  }
  g.cards[u].splice(g.cards[u].indexOf(c), 1);
  g.played = true;
  return text;
}

export function apply(g, u, act, rng = Math.random) {
  if (g.done) fail('Ván đã xong');
  const k = act?.kind;
  if (g.phase === 'drop') {
    if (!g.need[u]) fail('Bạn không phải bỏ hàng');
    if (k !== 'drop' || !isGoods(act.goods) || sum(act.goods) !== g.need[u] || !has(g.hands[u], act.goods)) fail(`Chọn đúng ${g.need[u]} món để bỏ`);
    move(g.hands[u], act.goods, -1);
    delete g.need[u];
    if (!Object.keys(g.need).length) g.phase = 'robber';
    return { g, text: `bỏ ${sum(act.goods)} món` };
  }
  if (g.offer && u !== g.cur) {
    if (!['yes', 'no'].includes(k) || !g.seats.includes(u) || g.offer.yes.includes(u) || g.offer.no.includes(u)) fail('Bạn đã trả lời');
    if (k === 'yes' && !has(g.hands[u], g.offer.want)) fail('Bạn không đủ hàng để đổi');
    g.offer[k].push(u);
    return { g, text: k === 'yes' ? 'đồng ý đổi hàng' : null };
  }
  if (u !== g.cur) fail('Chưa tới lượt bạn');
  let text = null;
  if (g.phase === 'village' && k === 'village') { // KH2
    if (!villageSpots(g, u, true).includes(act.v)) fail('Không đặt làng ở đó được');
    g.towns[act.v] = [u, 1]; g.spot = act.v; g.phase = 'road';
    if (g.line.length <= g.seats.length) for (const h of CORNER[act.v].h) if (g.hexes[h][0] < 5) g.hands[u][g.hexes[h][0]]++;
    return { g, text: 'đặt làng' };
  }
  if (g.phase === 'road' && k === 'road') {
    if (!roadSpots(g, u, g.spot).includes(act.e)) fail('Đường phải nằm cạnh làng vừa đặt');
    g.roads[act.e] = u; g.line.shift(); g.spot = null;
    if (g.line.length) { g.cur = g.line[0]; g.phase = 'village'; } else { g.cur = g.seats[0]; g.phase = 'roll'; }
    return { g, text: null };
  }
  if (g.phase === 'robber' && k === 'robber') { // KH4
    if (!robberSpots(g).includes(act.h)) fail('Chọn ô khác cho bọn cướp');
    const marks = ownersAt(g, act.h).filter((o) => o !== u && sum(g.hands[o]));
    if (marks.length ? !marks.includes(act.from) : act.from != null) fail('Chọn người bị lấy hàng');
    g.robber = act.h; g.phase = g.back; text = 'dời bọn cướp';
    if (act.from) { const bag = g.hands[act.from].flatMap((n, i) => Array(n).fill(i)), i = bag[Math.floor(rng() * bag.length)]; g.hands[act.from][i]--; g.hands[u][i]++; text = `dời bọn cướp, lấy 1 món của {${act.from}}`; }
  } else if (g.phase === 'roll' && k === 'roll') text = roll(g, rng);
  else if (['roll', 'main'].includes(g.phase) && k === 'use') text = use(g, u, act);
  else if (g.phase === 'main') {
    if (k === 'end') { next(g); return { g, text: null }; }
    if (k === 'road') {
      if (!roadSpots(g, u).includes(act.e)) fail('Không làm đường ở đó được');
      if (g.free) g.free--; else pay(g, u, 'road');
      g.roads[act.e] = u; text = 'làm đường';
      if (g.free && !roadSpots(g, u).length) g.free = 0;
    } else if (k === 'village') {
      if (!villageSpots(g, u).includes(act.v)) fail('Không xây làng ở đó được');
      pay(g, u, 'village'); g.towns[act.v] = [u, 1]; text = 'xây làng mới';
    } else if (k === 'town') {
      if (!townSpots(g, u).includes(act.v)) fail('Chỉ nâng được làng của mình');
      pay(g, u, 'town'); g.towns[act.v] = [u, 2]; text = 'nâng làng lên phố';
    } else if (k === 'card') {
      if (!g.deck.length) fail('Hết lá phát triển');
      if (!has(g.hands[u], COST.card)) fail('Không đủ hàng');
      move(g.hands[u], COST.card, -1);
      const c = g.deck.pop(); g.cards[u].push(c); g.newly[c] = (g.newly[c] ?? 0) + 1; text = 'mua một lá phát triển';
    } else if (k === 'bank') { // KH7
      if (!isOne(act.give) || !isOne(act.get) || act.give === act.get) fail('Chọn hai món khác nhau');
      const r = rates(g, u)[act.give];
      if (g.hands[u][act.give] < r) fail('Không đủ hàng để đổi');
      g.hands[u][act.give] -= r; g.hands[u][act.get]++; text = `đổi ${r} ${GOODS[act.give]} lấy 1 ${GOODS[act.get]}`;
    } else if (k === 'offer') {
      const { give, want } = act;
      if (!isGoods(give) || !isGoods(want) || !sum(give) || !sum(want) || give.some((n, i) => n && want[i])) fail('Lời rao chưa hợp lệ');
      if (!has(g.hands[u], give)) fail('Bạn không đủ hàng để rao');
      if (g.offers >= OFFERS) fail(`Mỗi lượt rao tối đa ${OFFERS} lần`);
      g.offers++; g.offer = { give, want, yes: [], no: [] };
      return { g, text: `rao đổi ${words(give)} lấy ${words(want)}` };
    } else if (k === 'deal' && g.offer) {
      const { give, want, yes } = g.offer, o = act.with;
      if (!yes.includes(o) || !has(g.hands[u], give) || !has(g.hands[o], want)) fail('Người này không đổi được nữa');
      move(g.hands[u], give, -1); move(g.hands[o], give, 1); move(g.hands[o], want, -1); move(g.hands[u], want, 1);
      text = `đổi hàng với {${o}}`;
    } else if (k !== 'cancel') fail('Không làm được lúc này');
    g.offer = null;
  } else fail('Không làm được lúc này');
  crown(g);
  if (points(g, u) >= g.target) g.done = true; // KH10
  return { g, text };
}

const drops = (g, u) => { const out = [0, 0, 0, 0, 0], left = [...g.hands[u]]; for (let i = 0; i < g.need[u]; i++) { const k = left.indexOf(Math.max(...left)); left[k]--; out[k]++; } return out; };
export function timeout(g, rng = Math.random) { // KH12
  const u = g.cur;
  if (g.phase === 'drop') { for (const o of Object.keys(g.need)) apply(g, o, { kind: 'drop', goods: drops(g, o) }, rng); return { g, text: 'hết giờ, máy bỏ hàng giúp', by: u }; }
  if (g.phase === 'village') return { ...apply(g, u, { kind: 'village', v: villageSpots(g, u, true)[0] }), by: u };
  if (g.phase === 'road') return { ...apply(g, u, { kind: 'road', e: roadSpots(g, u, g.spot)[0] }), by: u };
  if (g.phase === 'roll') return { ...apply(g, u, { kind: 'roll' }, rng), by: u };
  if (g.phase === 'robber') { const h = robberSpots(g)[0]; return { ...apply(g, u, { kind: 'robber', h, from: ownersAt(g, h).find((o) => o !== u && sum(g.hands[o])) ?? null }, rng), by: u }; }
  return { ...apply(g, u, { kind: 'end' }), by: u };
}
export function end(g) {
  if (!g.done) return null;
  const s = Object.fromEntries(g.seats.map((u) => [u, points(g, u)])), winners = s[g.cur] >= g.target ? [g.cur] : topOf(s);
  return { winners, losers: g.seats.filter((u) => !winners.includes(u)), text: `${s[winners[0]]} điểm` };
}
export function view(g, u) {
  const all = (f) => Object.fromEntries(g.seats.map((p) => [p, f(p)])), mine = u && g.seats.includes(u);
  return {
    target: g.target, mild: g.mild, hexes: g.hexes, ports: g.ports, robber: g.robber, towns: g.towns, roads: g.roads, phase: g.phase, cur: g.cur, spot: g.spot, dice: g.dice, need: g.need, free: g.free, offer: g.offer, offers: g.offers,
    long: g.long, army: g.army, used: g.used, played: g.played, deck: g.deck.length, done: g.done,
    goods: all((p) => sum(g.hands[p])), held: all((p) => g.cards[p].length), lengths: all((p) => roadLength(g, p)), scores: all((p) => (g.done || p === u ? points(g, p) : open(g, p))),
    hand: mine ? g.hands[u] : null, cards: mine ? g.cards[u] : null, newly: mine && u === g.cur ? g.newly : {},
  };
}
