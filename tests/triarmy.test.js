// Cờ Tư Lệnh, BQ1-BQ21 (docs/board-rules.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/games/board/triarmy.js';
import { createGame, submit } from '../js/games/board/engine.js';
import { think } from '../js/games/board/bot.js';

const { sq } = T;
// at({ e4: 'T', g9: 'i' }): upper case is Đỏ. 'N+IT' is a ship carrying I and T, a trailing * is a hero. Kings and spare units stand far away unless given.
const SPARE = { g1: 'C', g12: 'c', k1: 'I', k12: 'i', a1: 'N', a12: 'n', k2: 'P', k11: 'p', g2: 'H', g11: 'h' };
function at(o, opts = {}, turn = 0, spare = SPARE) {
  const cells = Array(132).fill(null), one = (t) => ({ s: t[0] === t[0].toUpperCase() ? 0 : 1, p: t[0].toUpperCase(), ...(t.includes('*') ? { hero: true } : {}) });
  for (const [n, t] of Object.entries({ ...spare, ...o })) if (t) { const [b, on] = t.split('+'); cells[sq(n)] = { ...one(b), ...(on ? { on: [...on.matchAll(/[A-Za-z]\*?/g)].map((m) => one(m[0])) } : {}) }; }
  return T.start(cells, turn, opts);
}
const ms = (g, from, side = g.turn) => T.moves(g, side).filter((m) => m.from === sq(from));
const to = (g, from, side) => [...new Set(ms(g, from, side).map((m) => 'abcdefghijk'[m.to % 11] + (12 - Math.floor(m.to / 11))))].sort();
const go = (g, key, side = g.turn) => T.apply(g, side, key).g;
const pc = (g, n) => { const c = g.cells[sq(n)]; return c ? (c.s ? c.p.toLowerCase() : c.p) + (c.on?.length ? '+' + c.on.map((q) => q.p).join('') : '') : null; };
const sorted = (...a) => a.sort();

test('BQ1, BQ2: bàn 11x12, mỗi bên 19 quân đúng chỗ, đối xứng', () => {
  const g = T.create(); assert.equal(g.cells.length, 132);
  for (const s of [0, 1]) assert.equal(g.cells.filter((c) => c?.s === s).length, 19);
  assert.deepEqual(['g1', 'f2', 'h2', 'c5', 'k5', 'g5', 'd5', 'j5', 'f4', 'h4', 'd3', 'j3', 'e4', 'i4', 'g3', 'e2', 'i2', 'b2', 'c4'].map((n) => pc(g, n)).join(''), 'CHHIIMEETTAAFFLPPNN');
  assert.equal(pc(g, 'g12'), 'c'); assert.equal(pc(g, 'c9'), 'n'); assert.equal(pc(g, 'd10'), 'a'); assert.equal(g.turn, 0);
  assert.equal(T.end(g), null); assert.ok(T.moves(g, 0).length > 40); assert.deepEqual(T.moves(g, 1), []);
});

test('BQ2: tầm đi của từng quân bộ', () => {
  const f = (p) => to(at({ f4: p }), 'f4');
  assert.deepEqual(f('I'), sorted('e4', 'g4', 'f3', 'f5')); assert.deepEqual(f('E'), f('I')); assert.deepEqual(f('F'), f('I'));
  assert.deepEqual(f('M'), sorted('e4', 'g4', 'f3', 'f5', 'e3', 'e5', 'g3', 'g5'));
  assert.deepEqual(f('T'), sorted('d4', 'e4', 'g4', 'h4', 'f2', 'f3', 'f5', 'f6'));
  assert.deepEqual(f('L'), sorted('d4', 'e4', 'g4', 'h4', 'f2', 'f3', 'f5', 'f6', 'e3', 'e5', 'g3', 'g5'));
  assert.ok(f('A').includes('i4') && f('A').includes('i1') && !f('A').includes('j4') && !f('H').length);
  assert.deepEqual(to(at({ f4: 'T', f5: 'I' }), 'f4').filter((n) => n[0] === 'f'), sorted('f2', 'f3'), 'bị quân nhà chặn');
});

test('BQ2: Tư lệnh đi xa nhưng chỉ ăn 1 bước', () => {
  const g = at({ g1: null, e4: 'C', e9: 'i', e5: 'i', k4: 'e' }); const t = to(g, 'e4'); assert.ok(t.includes('e5') && !t.includes('e9') && t.includes('i4') && !t.includes('k4') && t.includes('c4') && !t.includes('b4'));
});

test('BQ2: Pháo bắn vượt quân, nhưng không đi vượt quân', () => {
  const t = to(at({ f4: 'A', g4: 'I', h4: 'M', i4: 't' }), 'f4'); assert.ok(t.includes('i4') && !t.includes('h4'));
  assert.ok(!to(at({ f4: 'T', g4: 'I', h4: 't' }), 'f4').includes('h4'), 'Xe tăng thì không bắn vượt');
});

test('BQ3: tàu chỉ đi trên nước, vào sông tới trước chỗ cạn', () => {
  const sea = to(at({ c6: 'N' }), 'c6'); assert.ok(sea.includes('d6') && sea.includes('e6') && !sea.includes('f6') && sea.includes('d7') && !sea.includes('d5') && sea.includes('b5'));
  assert.ok(!to(at({ c5: 'N' }), 'c5').includes('d6'), 'không cắt chéo qua đất'); assert.ok(!to(at({ c4: 'I' }), 'c4').includes('b4'), 'quân bộ không xuống biển');
  assert.ok(to(at({ c4: 'T', c5: 'N' }), 'c4').includes('c6'), 'tàu ở bờ không cản quân bộ'); assert.ok(to(at({ c4: 'N', c5: 'I' }), 'c4').includes('c6'), 'quân bộ ở bờ không cản tàu');
});

test('BQ4, BQ5: quân nhẹ qua sông tự do, quân nặng chỉ qua chỗ cạn f và h, hoặc khi bắn trúng', () => {
  assert.ok(to(at({ e6: 'T' }), 'e6').includes('e7')); assert.ok(to(at({ e6: 'I' }), 'e6').includes('e7'));
  for (const p of 'AFL') { assert.ok(!to(at({ e6: p }), 'e6').includes('e7'), p); assert.ok(to(at({ f6: p }), 'f6').includes('f7'), p); assert.ok(to(at({ h6: p }), 'h6').includes('h7'), p); }
  assert.ok(!to(at({ e5: 'A' }), 'e5').includes('g7')); const g = at({ e6: 'A', e8: 'i' }); assert.ok(to(g, 'e6').includes('e8')); assert.equal(pc(go(g, 'Se6e8'), 'e8'), 'A');
});

test('BQ6: bắn tàu ngoài biển và tàu bắn vào đất thì đứng yên, ở bờ thì đi vào', () => {
  let g = go(at({ c4: 'T', b4: 'n' }), 'Sc4b4s'); assert.equal(pc(g, 'c4'), 'T'); assert.equal(pc(g, 'b4'), null);
  g = go(at({ c4: 'N', e4: 'i' }), 'Sc4e4s'); assert.equal(pc(g, 'c4'), 'N'); assert.equal(pc(g, 'e4'), null);
  g = go(at({ c4: 'N', c6: 'i' }), 'Sc4c6'); assert.equal(pc(g, 'c6'), 'N'); assert.ok(!to(at({ b4: 'N', f4: 'i' }), 'b4').includes('f4'), 'súng tàu chỉ bắn 3 bước');
  assert.equal(pc(go(at({ d4: 'T', c4: 'n' }), 'Sd4c4'), 'c4'), 'T');
});

test('BQ7: máy bay ăn xong ở lại hoặc bay về, ăn máy bay thì ở lại, bay vượt mọi quân', () => {
  const g = at({ e4: 'P', f4: 'I', h4: 'i' }); assert.equal(pc(go(g, 'Se4h4'), 'h4'), 'P'); const r = go(g, 'Se4h4r'); assert.equal(pc(r, 'e4'), 'P'); assert.equal(pc(r, 'h4'), null);
  assert.deepEqual(ms(at({ e4: 'P', h4: 'p' }), 'e4').filter((m) => m.to === sq('h4')).map((m) => m.key), ['Se4h4']); assert.ok(!to(at({ c4: 'P' }), 'c4').includes('b4'), 'không đậu trên biển');
});

test('BQ8: tàu bắn cả tàu địch và mục tiêu trên đất trong một lượt', () => {
  let g = go(at({ c4: 'N', e4: 'i', a4: 'n' }), 'Sc4e4s'); assert.equal(g.turn, 0); assert.deepEqual(ms(g, 'c4').map((m) => m.key), ['Sc4a4']);
  const done = go(g, 'Sc4a4'); assert.equal(done.turn, 1); assert.equal(pc(done, 'a4'), 'N'); assert.equal(go(g, 'end').turn, 1);
  assert.equal(go(at({ c4: 'N', e4: 'i' }), 'Sc4e4s').turn, 1, 'không còn mục tiêu thì qua lượt');
});

test('BQ9, BQ10: vùng phòng không và đổi mạng', () => {
  const z = (o) => [...T.airZone(at(o, {}, 0, {}).cells, 1)].reduce((a, b) => a + b, 0); assert.equal(z({ e8: 'f' }), 5); assert.equal(z({ e8: 'l' }), 13); assert.equal(z({ b8: 'n' }), 5);
  const g = at({ e4: 'P', e6: 'f' }); const hit = (n) => ms(g, 'e4').filter((m) => m.to === sq(n)).map((m) => m.key.slice(5));
  assert.deepEqual(hit('e5'), ['d']); assert.deepEqual(hit('e6'), ['k']); assert.deepEqual(hit('e8'), ['d'], 'bay xuyên qua vùng'); assert.deepEqual(hit('d4'), ['']);
  const shot = go(g, 'Se4e8d'); assert.equal(pc(shot, 'e4'), null); assert.equal(pc(shot, 'e8'), null); assert.equal(pc(shot, 'e6'), 'f'); const dive = go(g, 'Se4e6k'); assert.equal(pc(dive, 'e6'), null); assert.equal(pc(dive, 'e4'), null);
  assert.ok(ms(at({ e4: 'P*', e6: 'f' }), 'e4').some((m) => m.key === 'Se4e6'), 'máy bay anh hùng không bị bắn');
});

test('BQ11: ai chở được ai', () => {
  const can = (car, p) => to(at({ e4: p, e5: car }), 'e4').includes('e5');
  assert.deepEqual([...'IMTPAFLE'].filter((p) => can('T', p)).join(''), 'IM'); assert.deepEqual([...'IMTPAFLE'].filter((p) => can('P', p)).join(''), 'IMT'); assert.deepEqual([...'IMTPAFLE'].filter((p) => can('E', p)).join(''), 'AFL');
  const ship = (load, p) => to(at({ c4: p, c5: load }), 'c4').includes('c5'); assert.ok(ship('N', 'I') && ship('N', 'P') && ship('N+T', 'I') && !ship('N+T', 'T') && !ship('N+IM', 'I') && !ship('N', 'A'));
  assert.ok(!can('T+I', 'M')); assert.ok(!to(at({ e4: 'I', e5: 'T' }, { mode: 'easy' }), 'e4').includes('e5'), 'ván dễ không chở quân');
});

test('BQ12: lên xe tốn một lượt, đi chung, hoặc tách ra từng quân trong một lượt', () => {
  let g = go(at({ e4: 'I', e5: 'T' }), 'Se4e5l'); assert.equal(pc(g, 'e5'), 'T+I'); assert.equal(g.turn, 1);
  g = go(at({ e5: 'T+I' }), 'Se5e7'); assert.equal(pc(g, 'e7'), 'T+I'); assert.equal(g.turn, 1);
  g = go(at({ e5: 'T+I', d5: 'm', e7: 'e' }), '0e5d5'); assert.equal(g.turn, 0, 'Xe tăng còn được đi'); assert.equal(pc(g, 'd5'), 'I'); assert.ok(!ms(g, 'd5').length, 'Bộ binh đã đi rồi'); g = go(g, 'Se5e7'); assert.equal(pc(g, 'e7'), 'T'); assert.equal(g.turn, 1); assert.equal(g.pts[0], 20);
  g = go(at({ e5: 'T+I' }), 'Ce5e6'); assert.equal(pc(g, 'e6'), 'T'); assert.equal(pc(g, 'e5'), 'I'); assert.equal(g.turn, 0); g = go(g, 'end'); assert.equal(g.turn, 1); assert.ok(!g.cells.some((c) => c?.used));
  g = go(at({ b5: 'N+IT' }), '0b5c5'); assert.equal(pc(g, 'c5'), 'I'); assert.equal(pc(g, 'b5'), 'N+T'); assert.ok(!ms(g, 'b5').some((m) => m.key.startsWith('C')), 'không bỏ Xe tăng lại giữa biển');
  g = go(at({ e4: 'P+I' }), 'Se4e8D'); assert.equal(pc(g, 'e8'), 'I'); assert.equal(pc(g, 'e4'), 'P');
  assert.equal(pc(go(at({ e4: 'A', f4: 't+im' }), 'Se4f4'), 'f4'), 'A', 'xe bị ăn thì mất cả nhóm');
});

test('BQ21: Công binh cõng quân nặng qua sông ở bất cứ đâu', () => {
  assert.deepEqual(to(at({ e6: 'E+A' }), 'e6').filter((n) => ms(at({ e6: 'E+A' }), 'e6').some((m) => m.key === `Se6${n}`)), ['e7']); assert.equal(pc(go(at({ e6: 'E+A' }), 'Se6e7'), 'e7'), 'E+A');
});

test('BQ13: hai Tư lệnh không nhìn nhau, Sở chỉ huy che Tư lệnh', () => {
  const open = { g1: 'C', g12: 'c', g2: null, g11: null }; assert.ok(!to(at({ ...open, g5: 'I' }), 'g5').some((n) => n[0] !== 'g'), 'quân đang che không được rời cột');
  const g = at({ ...open, g1: null, f1: 'C' }); const t = to(g, 'f1'); assert.ok(!t.includes('g1') && !t.includes('h1') && t.includes('e1'), 'không đứng vào hay đi băng qua đường nhìn');
  const hq = { g11: 'h+c', g12: null }; let r = go(at({ ...hq, f11: 'I' }), 'Sf11g11q'); assert.equal(pc(r, 'g11'), 'c'); assert.equal(pc(r, 'f11'), 'I'); assert.equal(T.end(r), null);
  r = go(at({ ...hq, f11: 'T' }), 'Sf11g11'); assert.deepEqual(T.end(r), { winner: 0, reason: 'general' }); assert.ok(to(at({ g2: null, f1: 'H' }), 'g1').includes('f1'), 'Tư lệnh vào Sở chỉ huy');
});

test('BQ14: chiếu Tư lệnh thì thành anh hùng, đi xa thêm 1 bước và đi chéo', () => {
  const r = T.apply(at({ e12: null, d12: 'T' }), 0, 'Sd12e12'); assert.ok(r.g.cells[sq('e12')].hero); assert.ok(r.check); assert.match(r.text, /anh hùng/);
  assert.deepEqual(to(at({ f4: 'I*' }), 'f4').length, 16); assert.ok(to(at({ f4: 'T*' }), 'f4').includes('i7') === true && to(at({ f4: 'T*' }), 'f4').includes('i4'));
  assert.ok(!T.apply(at({ d12: 'T' }, { mode: 'easy' }), 0, 'Sd12e12').g.cells[sq('e12')].hero); const last = at({ e4: 'I', e5: 'm' }, { rules: { guard: true, check: false } }, 0, { g1: 'C', h12: 'c' }); assert.ok(go(last, 'Se4d4').cells[sq('d4')].hero);
});

test('Ô tick chiếu: không được để Tư lệnh bị chiếu, tắt thì được', () => {
  const o = { g2: null, e1: 't' }; assert.ok(!T.moves(at(o), 0).some((m) => m.from === sq('k1'))); assert.ok(T.moves(at(o, { rules: { check: false } }), 0).some((m) => m.from === sq('k1')));
});

test('BQ15: thắng khi bắt Tư lệnh hoặc diệt hết một binh chủng', () => {
  const w = (o, key) => T.end(go(at(o, { rules: { check: false } }), key)); assert.deepEqual(w({ f12: 'T' }, 'Sf12g12'), { winner: 0, reason: 'general' });
  assert.deepEqual(w({ k10: 'I' }, 'Sk10k11'), { winner: 0, reason: 'noair' }); assert.deepEqual(w({ a10: 'N' }, 'Sa10a12'), { winner: 0, reason: 'nonavy' }); assert.deepEqual(w({ j12: 'I' }, 'Sj12k12'), { winner: 0, reason: 'noland' });
  assert.deepEqual(w({ k2: null, c12: 'P' }, 'Sc12a12k'), { winner: 0, reason: 'nonavy' }, 'máy bay cuối đổi tàu cuối vẫn thắng');
});

test('BQ16: 100 lượt không ăn thì so điểm', () => {
  const g = (pts) => T.end(go({ ...at({}), quiet: 99, pts }, 'Sk1j1')); assert.deepEqual(g([30, 10]), { winner: 0, reason: 'warpoints' }); assert.deepEqual(g([10, 10]), { winner: null, reason: 'warpoints' });
});

test('Quân không tự sinh ra hay mất đi, điểm khớp với quân đã mất', () => {
  let seed = 5; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648; const worth = (g) => g.cells.reduce((n, c) => n + (c ? [c, ...(c.on ?? [])].reduce((a, q) => a + T.POINTS[q.p], 0) : 0), 0), start = worth(T.create());
  for (let k = 0; k < 6; k++) { let g = T.create({ mode: k % 2 ? 'easy' : 'full', rules: { check: k % 3 > 0 } }); for (let n = 0; n < 150 && !T.end(g); n++) { const l = T.moves(g, g.turn); g = go(g, l[Math.floor(rnd() * l.length)].key); const heroes = g.pts[0] + g.pts[1] - (start - worth(g)); assert.ok(heroes >= 0 && heroes % 10 === 0); for (const [i, c] of g.cells.entries()) if (c) assert.ok(c.p === 'N' ? T.isWater(i) : T.isLand(i), `${c.p} ở ${i}`); } }
});

test('Bot đấu bot: ván nào cũng xong', () => {
  for (const [mode, k] of [['easy', 1], ['full', 2]]) { let s = createGame({ seats: ['a', 'b'], kind: 'triarmy', opts: { mode } }), n = 0; while (s.phase === 'play' && n++ < 900) { const side = s.g.turn; s = submit(s, s.seats[side], think(s, side, 'medium', Math.random, 25)); } assert.equal(s.phase, 'over', `${mode} ${k}`); }
});
