// Mạt chược, rules MC1-MC11 in docs/fun-rules.md. A tile is a kind number:
// 0-8 Vạn 1-9, 9-17 Đồng 1-9, 18-26 Sách 1-9, 27-30 gió Đông Nam Tây Bắc, 31-33 rồng Trung Phát Bạch,
// 34-37 Hoa 1-4 and 38-41 Mùa 1-4 (only in the Quảng Đông deck).
import { shuffle, fail } from './util.js';

export const id = 'mahjong', name = 'Mạt chược', MIN = 4, MAX = 4;
export const MODES = [['simple4', 'Đơn giản, 1 vòng gió (4 ván)'], ['simple16', 'Đơn giản, 4 vòng gió (16 ván)'], ['hk4', 'Quảng Đông, 1 vòng gió (4 ván)'], ['hk16', 'Quảng Đông, 4 vòng gió (16 ván)']];
export const SECONDS = [30, 20, 60, 90];
export const HK_MIN = 3, HK_MAX = 13; // MC8 (mình tự quyết)
const SUIT = ['Vạn', 'Đồng', 'Sách'], WIND = ['Đông', 'Nam', 'Tây', 'Bắc'], DRAGON = ['Trung', 'Phát', 'Bạch'];
export const isSuit = (k) => k < 27;
export const isHonor = (k) => k >= 27 && k < 34;
export const isBonus = (k) => k >= 34;
const ORPHANS = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
export function tileName(k) {
  if (isSuit(k)) return `${(k % 9) + 1} ${SUIT[Math.floor(k / 9)]}`;
  if (k < 31) return WIND[k - 27];
  if (k < 34) return DRAGON[k - 31];
  return k < 38 ? `Hoa ${k - 33}` : `Mùa ${k - 37}`;
}

// ---------- hands ----------
const countsOf = (tiles) => { const c = Array(34).fill(0); for (const k of tiles) c[k]++; return c; };
// every way to split the concealed counts into `need` sets plus one pair
function splits(c, need, pair = null, sets = [], out = []) {
  const i = c.findIndex((x) => x > 0);
  if (i < 0) { if (pair != null && sets.length === need) out.push({ pair, sets: [...sets] }); return out; }
  if (c[i] >= 3 && sets.length < need) { c[i] -= 3; sets.push({ type: 'pung', k: i }); splits(c, need, pair, sets, out); sets.pop(); c[i] += 3; }
  if (isSuit(i) && i % 9 <= 6 && c[i + 1] > 0 && c[i + 2] > 0 && sets.length < need) {
    c[i]--; c[i + 1]--; c[i + 2]--; sets.push({ type: 'chow', k: i }); splits(c, need, pair, sets, out); sets.pop(); c[i]++; c[i + 1]++; c[i + 2]++;
  }
  if (c[i] >= 2 && pair == null) { c[i] -= 2; splits(c, need, i, sets, out); c[i] += 2; }
  return out;
}
const sevenPairs = (c, melds) => !melds.length && c.filter((x) => x === 2).length === 7;
const thirteen = (c, melds) => !melds.length && ORPHANS.every((k) => c[k] >= 1) && ORPHANS.reduce((n, k) => n + c[k], 0) === 14;
// MC6: does this concealed hand plus these melds make a winning hand?
export function isWin(hand, melds, mode) {
  const c = countsOf(hand);
  if (splits([...c], 4 - melds.length).length) return true;
  return mode === 'hk' && (sevenPairs(c, melds) || thirteen(c, melds));
}

// MC7 / MC8: the best score over every way to read the hand. ctx: { self, kongDraw, lastTile, seatWind, roundWind, flowers }
export function scoreHand(hand, melds, mode, ctx) {
  const c = countsOf(hand), hk = mode === 'hk', open = melds.some((m) => m.open);
  const reads = splits([...c], 4 - melds.length).map((r) => ({ pair: r.pair, sets: [...r.sets, ...melds.map((m) => ({ type: m.type === 'chow' ? 'chow' : 'pung', k: m.tiles[0] }))] }));
  const tiles = [...hand, ...melds.flatMap((m) => m.tiles)];
  const suits = new Set(tiles.filter(isSuit).map((k) => Math.floor(k / 9))), honors = tiles.some(isHonor);
  const common = (add) => {
    if (ctx.self) add('Tự bốc', 1);
    if (!open) add('Không ăn không phỗng', 1);
    if (ctx.kongDraw) add('Ù quân bốc bù', 1);
    if (ctx.lastTile) add('Ù quân cuối cùng', 1);
    if (!suits.size) add('Toàn chữ', hk ? 10 : 8);
    else if (suits.size === 1 && !honors) add('Thanh một màu', hk ? 7 : 6);
    else if (suits.size === 1) add('Hỗn một màu', 3);
    if (hk) {
      if (!ctx.flowers.length) add('Không có Hoa Mùa', 1);
      const mine = ctx.flowers.filter((f) => (f - 34) % 4 === ctx.seatWind).length;
      if (mine) add('Hoa Mùa đúng ghế', mine);
    }
  };
  const tally = (build) => { const notes = []; let pts = hk ? 0 : 1; build((t, p) => { notes.push(`${t} ${p}`); pts += p; }); return { pts: hk ? Math.min(pts, HK_MAX) : pts, notes }; };
  let best = null;
  const keep = (r) => { if (!best || r.pts > best.pts) best = r; };
  for (const r of reads) {
    keep(tally((add) => {
      common(add);
      const pungs = r.sets.filter((s) => s.type === 'pung');
      const dragons = pungs.filter((s) => s.k >= 31).length;
      if (hk && dragons === 3) add('Tam nguyên lớn', 8);
      else if (hk && dragons === 2 && r.pair >= 31) add('Tam nguyên nhỏ', 5);
      else if (dragons) add('Bộ ba rồng', dragons);
      if (pungs.some((s) => s.k === 27 + ctx.roundWind)) add('Gió vòng', 1);
      if (pungs.some((s) => s.k === 27 + ctx.seatWind)) add('Gió ghế', 1);
      if (pungs.length === 4) add('Toàn bộ ba', 3);
      if (hk && !pungs.length) add('Toàn dây', 1);
    }));
  }
  if (hk && sevenPairs(c, melds)) keep(tally((add) => { common(add); add('Bảy đôi', 4); }));
  if (hk && thirteen(c, melds)) keep({ pts: HK_MAX, notes: ['Mười ba lá lẻ 13'] });
  return best;
}

// ---------- the table ----------
export function create(seats, opts = {}, rng) {
  const mode = MODES.some(([k]) => k === opts.mode) ? opts.mode : 'simple4';
  const g = {
    seats: [...seats], hk: mode.startsWith('hk'), hands: mode.endsWith('16') ? 16 : 4, handNo: 0, dealer: 0,
    scores: Object.fromEntries(seats.map((u) => [u, 0])), last: null, done: false,
  };
  startHand(g, rng);
  return g;
}
const mode = (g) => (g.hk ? 'hk' : 'simple');
export const seatWind = (g, s) => (s - g.dealer + 4) % 4;
const roundWind = (g) => Math.floor(g.handNo / 4) % 4;

function startHand(g, rng) {
  const wall = [];
  for (let k = 0; k < 34; k++) for (let n = 0; n < 4; n++) wall.push(k);
  if (g.hk) for (let k = 34; k < 42; k++) wall.push(k);
  Object.assign(g, {
    wall: shuffle(wall, rng), hand: {}, melds: {}, flowers: {}, discards: {}, claim: null, drawn: null, kongDraw: false, lastTile: false,
    turn: g.dealer, phase: 'discard',
  });
  g.seats.forEach((u, s) => {
    Object.assign(g.hand, { [u]: [] }); g.melds[u] = []; g.flowers[u] = []; g.discards[u] = [];
    for (let n = 0; n < (s === g.dealer ? 14 : 13); n++) g.hand[u].push(g.wall.shift());
    fixFlowers(g, u);
  });
}
// MC3: bonus tiles go aside and are replaced from the back of the wall
function fixFlowers(g, u) {
  let k;
  while ((k = g.hand[u].findIndex(isBonus)) >= 0 && g.wall.length) { g.flowers[u].push(g.hand[u].splice(k, 1)[0]); g.hand[u].push(g.wall.pop()); }
}

function draw(g, s, back, rng) {
  const u = g.seats[s];
  if (!g.wall.length) return endHand(g, null, null, rng); // MC9: wall empty, nobody won
  let k = back ? g.wall.pop() : g.wall.shift();
  while (isBonus(k) && g.wall.length) { g.flowers[u].push(k); k = g.wall.pop(); }
  if (isBonus(k)) { g.flowers[u].push(k); return endHand(g, null, null, rng); }
  g.hand[u].push(k);
  Object.assign(g, { turn: s, phase: 'discard', drawn: k, kongDraw: back, lastTile: !g.wall.length, claim: null });
  return null;
}

function canClaimWin(g, u, tile) {
  const hand = [...g.hand[u], tile];
  if (!isWin(hand, g.melds[u], mode(g))) return false;
  return !g.hk || winScore(g, u, hand, false).pts >= HK_MIN;
}
const winScore = (g, u, hand, self) => {
  const s = g.seats.indexOf(u);
  return scoreHand(hand, g.melds[u], mode(g), { self, kongDraw: self && g.kongDraw, lastTile: g.lastTile, seatWind: seatWind(g, s), roundWind: roundWind(g), flowers: g.flowers[u] });
};
export function chows(hand, tile) {
  if (!isSuit(tile)) return [];
  const n = tile % 9, has = (k) => hand.includes(k), out = [];
  for (const [a, b] of [[-2, -1], [-1, 1], [1, 2]]) if (n + a >= 0 && n + b <= 8 && has(tile + a) && has(tile + b)) out.push([tile + a, tile + b]);
  return out;
}

function afterDiscard(g, s, tile, rng) {
  const opts = {};
  g.seats.forEach((u, t) => {
    if (t === s) return;
    const c = g.hand[u].filter((k) => k === tile).length, o = [];
    if (canClaimWin(g, u, tile)) o.push('win');
    if (c >= 2) o.push('pung');
    if (c >= 3 && g.wall.length) o.push('kong');
    if (t === (s + 1) % 4 && chows(g.hand[u], tile).length) o.push('chow');
    if (o.length) opts[u] = o;
  });
  if (!Object.keys(opts).length) return draw(g, (s + 1) % 4, false, rng);
  Object.assign(g, { phase: 'claim', claim: { tile, from: s, opts, resp: {} } });
  return null;
}

// MC5: everyone with an option has answered; the best claim wins
function resolve(g, rng) {
  const { tile, from, resp } = g.claim;
  const order = [1, 2, 3].map((d) => g.seats[(from + d) % 4]);
  const pick = (kind) => order.find((u) => resp[u]?.kind === kind);
  const winner = pick('win');
  const take = () => { g.discards[g.seats[from]].pop(); };
  if (winner) { take(); return endHand(g, winner, g.seats[from], rng, tile); }
  const pk = pick('pung') ?? pick('kong');
  if (pk) {
    take();
    const kong = resp[pk].kind === 'kong';
    for (let n = 0; n < (kong ? 3 : 2); n++) g.hand[pk].splice(g.hand[pk].indexOf(tile), 1);
    g.melds[pk].push({ type: kong ? 'kong' : 'pung', tiles: Array(kong ? 4 : 3).fill(tile), open: true });
    const s = g.seats.indexOf(pk);
    if (kong) return draw(g, s, true, rng);
    Object.assign(g, { turn: s, phase: 'discard', drawn: null, kongDraw: false, claim: null });
    return null;
  }
  const ch = pick('chow');
  if (ch) {
    take();
    const use = resp[ch].use;
    for (const k of use) g.hand[ch].splice(g.hand[ch].indexOf(k), 1);
    g.melds[ch].push({ type: 'chow', tiles: [...use, tile].sort((a, b) => a - b), open: true });
    Object.assign(g, { turn: g.seats.indexOf(ch), phase: 'discard', drawn: null, kongDraw: false, claim: null });
    return null;
  }
  return draw(g, (from + 1) % 4, false, rng);
}

// MC9, MC10: pay, then the next hand or the end of the game
function endHand(g, winner, payer, rng, tile = null) {
  if (winner) {
    const hand = tile == null ? g.hand[winner] : [...g.hand[winner], tile];
    const sc = winScore(g, winner, hand, payer == null);
    if (payer) { g.scores[payer] -= sc.pts * 3; g.scores[winner] += sc.pts * 3; }
    else for (const u of g.seats) if (u !== winner) { g.scores[u] -= sc.pts; g.scores[winner] += sc.pts; }
    g.last = { winner, payer, pts: sc.pts, notes: sc.notes, hand: [...hand].sort((a, b) => a - b), melds: g.melds[winner] };
  } else g.last = { winner: null };
  g.handNo++;
  if (g.handNo >= g.hands) { g.done = true; return 'done'; }
  g.dealer = (g.dealer + 1) % 4;
  startHand(g, rng);
  return 'next';
}

const cur = (g) => g.seats[g.turn];
export const waitingOn = (g) => (g.done ? [] : g.phase === 'claim' ? Object.keys(g.claim.opts).filter((u) => !g.claim.resp[u]) : [cur(g)]);

export function apply(g, u, act, rng) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  const k = act?.kind;
  if (g.phase === 'claim') {
    const opts = g.claim.opts[u], tile = g.claim.tile;
    if (k !== 'pass' && !opts.includes(k)) fail('Bạn không làm vậy được với quân này');
    if (k === 'chow' && !chows(g.hand[u], tile).some((p) => p.join() === (act.use ?? []).map(Number).join())) fail('Chọn hai quân để ăn');
    g.claim.resp[u] = k === 'chow' ? { kind: k, use: act.use.map(Number) } : { kind: k };
    if (!waitingOn(g).length) {
      const before = g.handNo; resolve(g, rng);
      return { g, text: handText(g, before) ?? claimText(k, tile) };
    }
    return { g, text: k === 'pass' ? '' : claimText(k, tile, true) };
  }
  const hand = g.hand[u], s = g.turn;
  if (k === 'tsumo') {
    if (!isWin(hand, g.melds[u], mode(g)) || (g.hk && winScore(g, u, hand, true).pts < HK_MIN)) fail('Bài chưa ù được');
    const before = g.handNo; endHand(g, u, null, rng);
    return { g, text: handText(g, before) };
  }
  if (k === 'kong') { // MC4: concealed, or adding to an open pung
    const tile = Number(act.tile), n = hand.filter((x) => x === tile).length, pung = g.melds[u].find((m) => m.type === 'pung' && m.tiles[0] === tile);
    if (!g.wall.length || !(n === 4 || (n >= 1 && pung))) fail('Không kháng quân này được');
    if (n === 4) { for (let i = 0; i < 4; i++) hand.splice(hand.indexOf(tile), 1); g.melds[u].push({ type: 'kong', tiles: [tile, tile, tile, tile], open: false }); }
    else { hand.splice(hand.indexOf(tile), 1); pung.type = 'kong'; pung.tiles.push(tile); }
    const before = g.handNo; draw(g, s, true, rng);
    return { g, text: handText(g, before) ?? `kháng ${tileName(tile)}` };
  }
  if (k !== 'discard') fail('Đánh một quân');
  const tile = Number(act.tile), i = hand.indexOf(tile);
  if (i < 0) fail('Bạn không có quân này');
  hand.splice(i, 1);
  g.discards[u].push(tile);
  Object.assign(g, { drawn: null, kongDraw: false });
  const before = g.handNo; afterDiscard(g, s, tile, rng);
  return { g, text: handText(g, before) ?? `đánh ${tileName(tile)}` };
}
const claimText = (k, tile, waiting) => ({ win: 'Ù', pung: `phỗng ${tileName(tile)}`, kong: `kháng ${tileName(tile)}`, chow: `ăn ${tileName(tile)}`, pass: 'bỏ qua' }[k] + (waiting ? ', chờ người khác' : ''));
function handText(g, before) {
  if (g.handNo === before) return null;
  const l = g.last;
  if (!l.winner) return 'Hết quân mà chưa ai ù, ván hòa';
  return `${l.payer ? 'Ù' : 'Tự bốc ù'}: ${l.notes.join(', ')}. Được ${l.pts * 3} điểm`;
}

// MC11
export function timeout(g, rng) {
  if (g.phase === 'claim') {
    let out = null;
    for (const u of waitingOn(g)) out = apply(g, u, { kind: 'pass' }, rng);
    return out;
  }
  const u = cur(g), hand = g.hand[u];
  return apply(g, u, { kind: 'discard', tile: g.drawn != null && hand.includes(g.drawn) ? g.drawn : hand[hand.length - 1] }, rng);
}

export function end(g) {
  if (!g.done) return null;
  const top = Math.max(...Object.values(g.scores)), w = g.seats.filter((u) => g.scores[u] === top);
  return { winners: w, losers: g.seats.filter((u) => !w.includes(u)), text: `Hết ${g.hands} ván, nhiều điểm nhất thắng` };
}

export function view(g, u) {
  const s = g.seats.indexOf(u), mine = s >= 0;
  return {
    seats: g.seats, hk: g.hk, hand: mine ? [...g.hand[u]].sort((a, b) => a - b) : null, drawn: mine && g.turn === s ? g.drawn : null,
    counts: Object.fromEntries(g.seats.map((v) => [v, g.hand[v].length])), melds: g.melds, flowers: g.flowers, discards: g.discards,
    wall: g.wall.length, turn: cur(g), phase: g.phase, scores: g.scores, dealer: g.seats[g.dealer], roundWind: roundWind(g), handNo: g.handNo, hands: g.hands,
    seatWinds: Object.fromEntries(g.seats.map((v, t) => [v, seatWind(g, t)])), last: g.last,
    claim: g.claim && { tile: g.claim.tile, from: g.seats[g.claim.from], mine: mine ? g.claim.opts[u] ?? null : null, chows: mine && g.claim.opts[u]?.includes('chow') ? chows(g.hand[u], g.claim.tile) : [], answered: mine && !!g.claim.resp[u] },
    canTsumo: mine && g.phase === 'discard' && g.turn === s && isWin(g.hand[u], g.melds[u], mode(g)) && (!g.hk || winScore(g, u, g.hand[u], true).pts >= HK_MIN),
    kongs: mine && g.phase === 'discard' && g.turn === s && g.wall.length ? [...new Set(g.hand[u])].filter((k) => g.hand[u].filter((x) => x === k).length === 4 || g.melds[u].some((m) => m.type === 'pung' && m.tiles[0] === k)) : [],
  };
}
