import test from 'node:test';
import assert from 'node:assert/strict';
import { CHOPS, PREY, PLAIN, chopsIn, XI, CAO } from '../js/games/deck/ladders.js';
import * as TL from '../js/games/deck/tienlen.js';
import * as SM from '../js/games/deck/sam.js';
import { compare, kind } from '../js/games/deck/xidach.js';
import { score } from '../js/games/deck/baicao.js';
import { xiOdds, casinoOdds, bustChance } from '../js/games/deck/xi-odds.js';
import { SINGLES, TRIOS, power } from '../js/games/fun/tamcuc.js';
import * as HG from '../js/games/tay/haggis.js';
import * as TI from '../js/games/tay/tichu.js';
import { eatRows, ringOf, turnRows } from '../js/games/board/eats.js';

const seeded = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const C = (r, s) => (r === 2 ? 12 : r - 3) * 4 + s;
const near = (x, want, d, msg = '') => assert.ok(Math.abs(x - want) < d, `${msg} ${x} khác ${want}`);

test('Bảng chặt của Tiến lên, Sâm khớp luật của trò', () => {
  const rules = { south: (a, b) => TL.beats(TL.identify(a), TL.identify(b)), north: (a, b) => TL.beats(TL.identify(a, true), TL.identify(b, true), true), sam: (a, b) => SM.beats(SM.identify(a), SM.identify(b)) };
  for (const [k, rows] of Object.entries(CHOPS)) for (const r of rows) for (const [id, [, cards]] of Object.entries(PREY)) {
    if (k !== 'south' && id === 'run3') continue; // no such set there
    if (id === r.id) continue;
    assert.equal(!!rules[k](r.cards, cards), r.eats.includes(id), `${k}: ${r.name} với ${id}`);
  }
  for (const [k, rows] of Object.entries(PLAIN)) for (const [name, cards] of rows) {
    if (name !== 'một lá') { const id = k === 'sam' ? SM.identify(cards) : TL.identify(cards, k === 'north'); assert.equal(id?.type, { 'sảnh': 'straight', 'ba lá': 'triple', 'đôi': 'pair' }[name], `${k} ${name}`); continue; }
    for (let i = 1; i < cards.length; i++) assert.ok(rules[k]([cards[i - 1]], [cards[i]]), `${k}: lá ${i}`);
  }
  assert.deepEqual(chopsIn([...PREY.quad[1], C(5, 0)]), ['quad']);
  assert.deepEqual(chopsIn(CHOPS.south[0].cards), ['run3', 'run4']);
  assert.deepEqual(chopsIn([C(13, 0), C(13, 1), C(14, 0), C(14, 1), C(2, 0), C(2, 1)]), [], 'đôi thông không có 2');
});

test('Bảng Xì dách, Bài cào, Tam Cúc, Bom hoàng gia, Rồng Phượng đứng đúng thứ tự', () => {
  XI.forEach(([id, , cards]) => assert.equal(kind(cards), id));
  for (let i = 1; i < XI.length; i++) assert.equal(compare(XI[i - 1][2], XI[i][2]), 1, XI[i][0]);
  CAO.forEach(([n, cards, , lo, hi], i) => { assert.ok(score(cards) >= lo && score(cards) <= hi, n); if (i) assert.ok(score(CAO[i - 1][1]) > score(cards), n); });
  assert.equal(new Set(SINGLES).size, 14);
  const falling = (l) => l.every((x, i) => !i || l[i - 1] > x);
  assert.ok(falling(SINGLES.map((k) => power([k]))) && falling(TRIOS.map(power)));
  const bombs = HG.BOMBS.map((s) => HG.read(s, 4).find((x) => x.t === 'bomb'));
  assert.ok(bombs.every(Boolean) && falling(bombs.map((b) => b.r)));
  const tb = TI.BOMBS.map(TI.read);
  assert.ok(tb.every((b) => b.t === 'bomb') && TI.beats(tb[0], tb[1]) && TI.beats(tb[1], tb[2]));
  assert.ok(falling(TI.SINGLES.map(TI.rk)));
});

test('Quắc khi rút thêm: đếm đúng số lá', () => {
  assert.equal(bustChance([C(5, 0), C(6, 0)]), 0);
  assert.equal(bustChance([C(10, 0), C(9, 0)]), 42 / 50); // only A and 2 are safe
  assert.equal(bustChance([C(14, 0), C(6, 0)]), 0, 'A đổi thành 1');
});

test('Khả năng thắng Xì dách khớp cách tính tay', () => {
  const rng = seeded(3), P = { role: 'player', min: 16, otherMin: 16, rng, tries: 6000 };
  assert.equal(xiOdds({ ...P, hand: [C(10, 0), C(4, 0)] }).stand, null, 'dưới 16 phải rút');
  assert.equal(xiOdds({ ...P, hand: [C(2, 0), C(3, 0), C(4, 0), C(5, 0), C(6, 0)] }).hit, null);
  const ngu = xiOdds({ ...P, hand: [C(2, 0), C(3, 0), C(4, 0), C(5, 0), C(6, 0)] }).stand;
  assert.ok(ngu.win > 0.95, 'ngũ linh gần như chắc thắng');
  const s = [16, 18, 20].map((n) => xiOdds({ ...P, hand: [C(10, 0), C(n - 10, 0)] }).stand.win);
  assert.ok(s[0] < s[1] && s[1] < s[2], s.join());
  // both sides drawing to 16 by the same rule: as many wins as losses
  const d = xiOdds({ hand: [C(10, 0), C(7, 1)], role: 'dealer', min: 16, otherMin: 16, counts: [2, 3], rng, tries: 4000 });
  assert.ok(d.stand.win > 0.05 && d.stand.win + d.stand.draw < 1);
  // dealer with 20 against one two-card hand: count every pair that may stand
  const hand = [C(10, 0), C(13, 0)], left = Array.from({ length: 52 }, (_, i) => i).filter((c) => !hand.includes(c));
  let n = 0, w = 0, e = 0;
  for (const a of left) for (const b of left) if (a < b) { const k = kind([a, b]); const h = [a, b]; if (!(['xiban', 'xidach'].includes(k) || (k !== 'bust' && compare(h, [C(10, 1), C(5, 1)]) > 0))) continue; n++; const r = compare(h, hand); if (r < 0) w++; else if (!r) e++; }
  const x = xiOdds({ hand, role: 'dealer', min: 16, otherMin: 16, counts: [2], rng, tries: 12000 }).stand;
  near(x.win, w / n, 0.02, 'thắng'); near(x.draw, e / n, 0.02, 'hòa');
});

test('Sòng bài: 20 điểm gặp máy ngửa lá 10 và lá 6', () => {
  const rng = seeded(9), up = (r) => casinoOdds({ hand: [C(10, 0), C(13, 0)], up: C(r, 1), rng, tries: 20000 }).stand;
  // exact chances of the machine's total from one shown card, a fresh card each time
  const V = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], W = (v) => (v === 10 ? 4 : 1) / 13;
  const go = (hard, ace, first) => { const t = ace && hard + 10 <= 21 ? hard + 10 : hard; if (!first && t >= 17) return { [t > 21 ? 22 : t]: 1 }; const o = {}; for (const v of V) { if (first && t + (v === 1 ? 11 : v) === 21) continue; for (const [k, p] of Object.entries(go(hard + v, ace || v === 1, false))) o[k] = (o[k] ?? 0) + p * W(v); } return o; };
  for (const [r, v] of [[10, 10], [6, 6]]) {
    const o = go(v, false, true), sum = Object.values(o).reduce((a, b) => a + b, 0), x = up(r);
    near(x.win, ((o[17] ?? 0) + o[18] + o[19] + o[22]) / sum, 0.015); near(x.draw, o[20] / sum, 0.015);
  }
});

test('Đủ nhanh cho điện thoại', () => {
  const t0 = performance.now(); xiOdds({ hand: [C(10, 0), C(7, 1)], role: 'dealer', min: 16, otherMin: 16, counts: [2, 3, 4, 5, 2, 3, 5] });
  assert.ok(performance.now() - t0 < 500);
});

test('Bảng quân nào ăn quân nào', () => {
  const row = (k, b, p) => eatRows(k, b).find((r) => r.p === p), J = (p, b = {}) => row('jungle', b, p);
  assert.deepEqual(J('E').wins, [...'LTPWDC']);
  assert.deepEqual(J('R').wins, ['E']);
  assert.deepEqual(J('T', { tie: true }).both, ['T']);
  assert.ok(J('T', { dark: true }).wins.includes('T'));
  assert.equal(J('L').eats, 'Hổ tới Chuột');
  const A = (p, gap = 6) => row('army', { gap }, p);
  assert.ok(A('1').wins.includes('M') && !A('9').wins.includes('M'));
  assert.deepEqual(A('9').both, ['9', 'B']);
  assert.equal(A('8', 4), undefined, 'bàn nhỏ không có Quân trưởng');
  const H = (p, w = 10) => row('hideout', { w }, p);
  assert.ok(H('S').wins.includes('T') && H('3').wins.includes('B') && !H('T').wins.includes('B'));
  assert.equal(H('B'), undefined, 'Bom không đi');
});

test('Bảng của Cờ úp lật bài, Đại chiến muông thú, Shogi', () => {
  const B = (p) => eatRows('banqi', {}).find((r) => r.p === p).wins;
  assert.deepEqual(B('K'), [...'KAERHC'], 'Tướng không ăn được Tốt');
  assert.deepEqual(B('P'), ['K', 'P'], 'Tốt ăn được Tướng');
  assert.deepEqual(B('C'), [...'KAERHCP'], 'Pháo nhảy ăn mọi cấp');
  const W = (p) => eatRows('beasts', {}).find((r) => r.p === p).wins;
  assert.deepEqual(W('V'), [...'LNCMT']); assert.deepEqual(W('T'), []);
  const S = turnRows();
  assert.equal(S.find((r) => r.p === 'G').pro, null, 'Kim không lật');
  assert.equal(S.filter((r) => r.pro).length, 6);
});

test('Vòng ăn quân chỉ có ở trò mà con yếu nhất ăn ngược con mạnh nhất', () => {
  assert.equal(ringOf('jungle', {}).join(''), 'ELTPWDCR');
  assert.equal(ringOf('jungle', { dark: true }).at(-1), 'R');
  assert.equal(ringOf('banqi', {}).join(''), 'KAERHCP');
  for (const [k, b] of [['beasts', {}], ['army', { gap: 6 }], ['hideout', { w: 10 }]]) assert.equal(ringOf(k, b), null, k);
});
