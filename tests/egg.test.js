// Ổ Trứng Rồng, mốc 4: tests written from docs/egg-rules.md (E1-E14).
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDeck } from '../js/games/egg/cards.js';
import { createGame, submit, resolve, timeout, privateFor, publicFor } from '../js/games/egg/engine.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
let uid = 0;
const C = (v) => ({ id: 'e' + uid++, v });
// Fixed table: hands by seat, draw pile top first.
function T({ hands, draw = [], ext1 = false, turn, left = 1 }) {
  const seats = Object.keys(hands);
  const s = createGame({ seats, ext1, rng: seeded(1) });
  s.hands = Object.fromEntries(seats.map((u) => [u, hands[u].map(C)]));
  s.draw = draw.map(C);
  s.discard = [];
  s.aside = [];
  s.turn = turn ?? seats[0];
  s.left = left;
  return s;
}
const ids = (s, u, ...vs) => { const used = new Set(); return vs.map((v) => { const c = s.hands[u].find((x) => x.v === v && !used.has(x.id)); used.add(c.id); return c.id; }); };
const play = (s, u, vs, extra = {}) => submit(s, u, { kind: 'play', ids: ids(s, u, ...[].concat(vs)), ...extra }, seeded(2));
const act = (s, u, a) => submit(s, u, a, seeded(3));
const done = (s) => resolve(s, seeded(4));
const total = (s) => Object.values(s.hands).reduce((n, h) => n + h.length, 0) + s.draw.length + s.discard.length + s.aside.length + (s.held ? 1 : 0);
const count = (d, v) => d.filter((c) => c.v === v).length;

test('Bộ cơ bản 56 lá đúng số lượng', () => {
  const d = buildDeck({});
  assert.equal(d.length, 56);
  assert.deepEqual(['egg', 'lull', 'nope', 'attack', 'skip', 'favor', 'shuffle', 'future'].map((v) => count(d, v)), [4, 6, 5, 4, 4, 4, 4, 5]);
  for (const p of ['pet1', 'pet2', 'pet3', 'pet4', 'pet5']) assert.equal(count(d, p), 4);
});

test('Mở rộng 1 thêm 20 lá', () => {
  const d = buildDeck({ ext1: true });
  assert.equal(d.length, 76);
  assert.deepEqual(['gray', 'rev', 'bottom', 'tattack', 'alter', 'wildpet'].map((v) => count(d, v)), [1, 4, 4, 3, 4, 4]);
});

test('E14: Tiệc gấp đôi bộ cơ bản, mở rộng 1 không gấp đôi', () => {
  const d = buildDeck({ party: true, ext1: true });
  assert.equal(count(d, 'nope'), 10);
  assert.equal(count(d, 'lull'), 12);
  assert.equal(count(d, 'alter'), 4);
});

test('Số người: cơ bản 2-5, có mở rộng 1 tới 6, Tiệc tới 10', () => {
  const seats = (n) => Array.from({ length: n }, (_, i) => 'p' + i);
  assert.throws(() => createGame({ seats: seats(1) }));
  assert.throws(() => createGame({ seats: seats(6) }));
  assert.ok(createGame({ seats: seats(6), ext1: true, rng: seeded(1) }));
  assert.throws(() => createGame({ seats: seats(7), ext1: true }));
  assert.ok(createGame({ seats: seats(10), mode: 'party', rng: seeded(1) }));
});

test('E4: mỗi người 1 Hát ru và 7 lá, trứng bằng số người trừ 1', () => {
  const s = createGame({ seats: ['a', 'b', 'c', 'd'], rng: seeded(5) });
  for (const u of ['a', 'b', 'c', 'd']) {
    assert.equal(s.hands[u].length, 8);
    assert.equal(count(s.hands[u], 'lull'), 1);
    assert.equal(count(s.hands[u], 'egg'), 0);
  }
  assert.equal(count(s.draw, 'egg'), 3);
  assert.equal(count(s.draw, 'lull'), 2);
  assert.equal(total(s), 55);
});

test('E4: chơi 2 người thì mỗi người 1 Hát ru và 5 lá', () => {
  const s = createGame({ seats: ['a', 'b'], rng: seeded(6) });
  assert.equal(s.hands.a.length, 6);
  assert.equal(count(s.draw, 'egg'), 1);
});

test('E13: có mở rộng 1 thì trứng bằng số người trừ 2, thêm 1 Trứng xám', () => {
  const s = createGame({ seats: ['a', 'b', 'c', 'd'], ext1: true, rng: seeded(7) });
  assert.equal(count(s.draw, 'egg'), 2);
  assert.equal(count(s.draw, 'gray'), 1);
});

test('E1: rút 1 lá thì hết lượt', () => {
  let s = T({ hands: { a: ['pet1'], b: ['pet2'] }, draw: ['skip', 'egg'] });
  s = act(s, 'a', { kind: 'draw' });
  assert.equal(s.hands.a.length, 2);
  assert.equal(s.turn, 'b');
  assert.throws(() => act(s, 'a', { kind: 'draw' }));
});

test('E2: rút trúng trứng có Hát ru thì nhét trứng lại chỗ đã chọn', () => {
  let s = T({ hands: { a: ['lull', 'pet1'], b: ['pet2'] }, draw: ['egg', 'skip', 'favor'] });
  s = act(s, 'a', { kind: 'draw' });
  assert.equal(s.phase, 'bury');
  assert.equal(count(s.hands.a, 'lull'), 0);
  assert.equal(count(s.discard, 'lull'), 1);
  s = act(s, 'a', { kind: 'bury', pos: 1 });
  assert.deepEqual(s.draw.map((c) => c.v), ['skip', 'egg', 'favor']);
  assert.equal(s.turn, 'b');
});

test('E2, E3: không có Hát ru thì bị loại, còn một người thì thắng', () => {
  let s = T({ hands: { a: ['pet1', 'skip'], b: ['pet2'], c: ['pet3'] }, draw: ['egg', 'skip'] });
  s = act(s, 'a', { kind: 'draw' });
  assert.ok(!s.active.includes('a'));
  assert.equal(s.hands.a.length, 0);
  assert.equal(count(s.discard, 'skip'), 1);
  assert.equal(count(s.aside, 'egg'), 1);
  assert.equal(s.turn, 'b');
  s = T({ hands: { a: ['pet1'], b: ['pet2'] }, draw: ['egg'] });
  s = act(s, 'a', { kind: 'draw' });
  assert.equal(s.phase, 'over');
  assert.equal(s.winner, 'b');
});

test('E5: hết giờ lượt thì máy rút giúp, hết giờ nhét trứng thì máy chọn chỗ', () => {
  let s = T({ hands: { a: ['lull'], b: ['pet2'] }, draw: ['egg', 'skip'] });
  s = timeout(s, seeded(1));
  assert.equal(s.phase, 'bury');
  s = timeout(s, seeded(1));
  assert.equal(s.phase, 'turn');
  assert.equal(count(s.draw, 'egg'), 1);
  assert.equal(s.turn, 'b');
});

test('E6-E8: lá chờ 3 giây, chẵn số Không! thì có hiệu lực, lẻ thì bị hủy', () => {
  const base = { hands: { a: ['skip', 'pet1'], b: ['nope', 'nope'], c: ['nope'] }, draw: ['pet3'] };
  let s = play(T(base), 'a', 'skip');
  assert.equal(s.phase, 'stack');
  assert.equal(s.turn, 'a');
  s = done(s);
  assert.equal(s.turn, 'b');
  assert.equal(s.hands.a.length, 1);
  s = play(T(base), 'a', 'skip');
  s = done(act(s, 'b', { kind: 'nope', id: s.hands.b[0].id }));
  assert.equal(s.turn, 'a');
  assert.equal(s.phase, 'turn');
  assert.equal(count(s.discard, 'skip'), 1);
  s = play(T(base), 'a', 'skip');
  s = act(s, 'b', { kind: 'nope', id: s.hands.b[0].id });
  s = act(s, 'c', { kind: 'nope', id: s.hands.c[0].id });
  assert.equal(s.stack.nopes, 2);
  s = done(s);
  assert.equal(s.turn, 'b');
});

test('E6: Hát ru, Trứng và lá thú lẻ không đánh như lá chức năng được', () => {
  const s = T({ hands: { a: ['lull', 'pet1', 'nope'], b: ['pet2'] } });
  assert.throws(() => play(s, 'a', 'lull'));
  assert.throws(() => play(s, 'a', 'pet1'));
  assert.throws(() => play(s, 'a', 'nope'));
});

test('E9: đang chờ Không! thì người tới lượt không rút, không đánh thêm', () => {
  let s = T({ hands: { a: ['skip', 'favor'], b: ['pet2'] }, draw: ['pet3'] });
  s = play(s, 'a', 'skip');
  assert.throws(() => act(s, 'a', { kind: 'draw' }));
  assert.throws(() => play(s, 'a', 'favor', { target: 'b' }));
});

test('Đẩy lượt: người kế chơi 2 lượt, đang bị đẩy mà đẩy tiếp thì người kế chịu thêm', () => {
  let s = T({ hands: { a: ['attack'], b: ['pet2'], c: ['pet3'] }, draw: ['pet1', 'pet1', 'pet1'] });
  s = done(play(s, 'a', 'attack'));
  assert.equal(s.turn, 'b');
  assert.equal(s.left, 2);
  s = act(s, 'b', { kind: 'draw' });
  assert.equal(s.turn, 'b');
  s = act(s, 'b', { kind: 'draw' });
  assert.equal(s.turn, 'c');
  s = T({ hands: { a: ['pet1'], b: ['attack'], c: ['pet3'] }, turn: 'b', left: 2 });
  s = done(play(s, 'b', 'attack'));
  assert.equal(s.turn, 'c');
  assert.equal(s.left, 4);
});

test('Né: hết một lượt, đang bị đẩy thì còn lượt', () => {
  let s = T({ hands: { a: ['skip', 'skip'], b: ['pet2'] }, left: 2 });
  s = done(play(s, 'a', 'skip'));
  assert.equal(s.turn, 'a');
  assert.equal(s.left, 1);
  s = done(play(s, 'a', 'skip'));
  assert.equal(s.turn, 'b');
});

test('Xin xỏ: người bị xin tự chọn lá đưa, hết giờ thì máy đưa ngẫu nhiên', () => {
  let s = T({ hands: { a: ['favor'], b: ['pet2', 'nope'] } });
  s = done(play(s, 'a', 'favor', { target: 'b' }));
  assert.equal(s.phase, 'favor');
  assert.throws(() => act(s, 'a', { kind: 'give', id: s.hands.b[0].id }));
  s = act(s, 'b', { kind: 'give', id: s.hands.b[1].id });
  assert.deepEqual(s.hands.a.map((c) => c.v), ['nope']);
  assert.equal(s.phase, 'turn');
  assert.equal(s.turn, 'a');
  s = timeout(done(play(T({ hands: { a: ['favor'], b: ['pet2'] } }), 'a', 'favor', { target: 'b' })), seeded(1));
  assert.equal(s.hands.a.length, 1);
});

test('Xào bài và Ngó trước', () => {
  let s = T({ hands: { a: ['shuffle', 'future'], b: ['pet2'] }, draw: ['pet1', 'pet2', 'pet3', 'pet4', 'pet5', 'skip'] });
  s = done(play(s, 'a', 'future'));
  assert.deepEqual(privateFor(s, 'a').peek.map((c) => c.v), ['pet1', 'pet2', 'pet3']);
  assert.equal(privateFor(s, 'b').peek, null);
  const before = s.draw.map((c) => c.v).sort();
  s = done(play(s, 'a', 'shuffle'));
  assert.deepEqual(s.draw.map((c) => c.v).sort(), before);
  assert.equal(privateFor(s, 'a').peek, null);
});

test('E10: đôi thú cưng rút ngẫu nhiên 1 lá của người được chọn', () => {
  let s = T({ hands: { a: ['pet1', 'pet1'], b: ['nope', 'skip'] } });
  s = done(play(s, 'a', ['pet1', 'pet1'], { target: 'b' }));
  assert.equal(s.hands.a.length, 1);
  assert.equal(s.hands.b.length, 1);
  assert.throws(() => play(T({ hands: { a: ['pet1', 'pet2'], b: ['nope'] } }), 'a', ['pet1', 'pet2'], { target: 'b' }));
});

test('E11: ba thú cưng gọi tên lá, có thì phải đưa, không có thì thôi', () => {
  let s = T({ hands: { a: ['pet1', 'pet1', 'pet1'], b: ['nope', 'lull'] } });
  s = done(play(s, 'a', ['pet1', 'pet1', 'pet1'], { target: 'b', name: 'lull' }));
  assert.deepEqual(s.hands.a.map((c) => c.v), ['lull']);
  s = T({ hands: { a: ['pet1', 'pet1', 'pet1'], b: ['nope'] } });
  s = done(play(s, 'a', ['pet1', 'pet1', 'pet1'], { target: 'b', name: 'lull' }));
  assert.equal(s.hands.a.length, 0);
  assert.equal(s.hands.b.length, 1);
});

test('E12: năm thú cưng khác loại lấy 1 lá trong chồng bỏ', () => {
  let s = T({ hands: { a: ['pet1', 'pet2', 'pet3', 'pet4', 'pet5'], b: ['nope'] } });
  s.discard = [C('lull')];
  const want = s.discard[0].id;
  s = done(play(s, 'a', ['pet1', 'pet2', 'pet3', 'pet4', 'pet5'], { pick: want }));
  assert.deepEqual(s.hands.a.map((c) => c.v), ['lull']);
});

test('Thú hoang thay cho thú cưng trong đôi và ba, trong bộ năm là một loại riêng', () => {
  let s = T({ hands: { a: ['pet1', 'wildpet'], b: ['nope'] }, ext1: true });
  s = done(play(s, 'a', ['pet1', 'wildpet'], { target: 'b' }));
  assert.equal(s.hands.a.length, 1);
  s = T({ hands: { a: ['pet1', 'wildpet', 'wildpet'], b: ['nope'] }, ext1: true });
  assert.ok(play(s, 'a', ['pet1', 'wildpet', 'wildpet'], { target: 'b', name: 'nope' }));
  s = T({ hands: { a: ['pet1', 'pet2', 'pet3', 'pet4', 'wildpet'], b: ['nope'] }, ext1: true });
  s.discard = [C('skip')];
  assert.ok(play(s, 'a', ['pet1', 'pet2', 'pet3', 'pet4', 'wildpet'], { pick: s.discard[0].id }));
});

test('Trứng xám: lần đầu lật ngửa nhét lại, lần sau bị loại dù có Hát ru, ai cũng thấy vị trí', () => {
  let s = T({ hands: { a: ['lull'], b: ['lull'], c: ['pet3'] }, draw: ['gray', 'skip', 'favor'], ext1: true });
  s = act(s, 'a', { kind: 'draw' });
  assert.equal(s.phase, 'bury');
  assert.equal(count(s.hands.a, 'lull'), 1);
  s = act(s, 'a', { kind: 'bury', pos: 0 });
  assert.equal(publicFor(s).grayPos, 0);
  s = act(s, 'b', { kind: 'draw' });
  assert.ok(!s.active.includes('b'));
  assert.equal(count(s.discard, 'lull'), 1);
  assert.equal(count(s.aside, 'gray'), 1);
});

test('Quay đầu đổi chiều và hết một lượt, Rút đáy rút lá dưới cùng', () => {
  let s = T({ hands: { a: ['rev', 'bottom'], b: ['pet2'], c: ['pet3'] }, draw: ['pet1', 'egg'], ext1: true });
  s = done(play(s, 'a', 'rev'));
  assert.equal(s.dir, -1);
  assert.equal(s.turn, 'c');
  s = T({ hands: { a: ['bottom'], b: ['pet2'] }, draw: ['egg', 'pet4'], ext1: true });
  s = done(play(s, 'a', 'bottom'));
  assert.deepEqual(s.hands.a.map((c) => c.v), ['pet4']);
  assert.equal(s.turn, 'b');
});

test('Đẩy chỉ định: người được chọn chơi 2 lượt', () => {
  let s = T({ hands: { a: ['tattack'], b: ['pet2'], c: ['pet3'] }, ext1: true });
  s = done(play(s, 'a', 'tattack', { target: 'c' }));
  assert.equal(s.turn, 'c');
  assert.equal(s.left, 2);
});

test('Sửa tương lai: xếp lại 3 lá trên cùng, hết giờ thì giữ nguyên', () => {
  let s = T({ hands: { a: ['alter'], b: ['pet2'] }, draw: ['pet1', 'pet2', 'pet3', 'pet4'], ext1: true });
  s = done(play(s, 'a', 'alter'));
  assert.equal(s.phase, 'alter');
  const top = s.draw.slice(0, 3).map((c) => c.id);
  s = act(s, 'a', { kind: 'order', ids: [top[2], top[0], top[1]] });
  assert.deepEqual(s.draw.map((c) => c.v), ['pet3', 'pet1', 'pet2', 'pet4']);
  assert.equal(s.phase, 'turn');
  s = T({ hands: { a: ['alter'], b: ['pet2'] }, draw: ['pet1', 'pet2', 'pet3'], ext1: true });
  s = timeout(done(play(s, 'a', 'alter')), seeded(1));
  assert.deepEqual(s.draw.map((c) => c.v), ['pet1', 'pet2', 'pet3']);
});

test('Độ bền: 300 ván ngẫu nhiên mỗi kiểu luôn kết thúc, giữ tổng số lá', () => {
  for (const [mode, ext1, max] of [['basic', false, 5], ['basic', true, 6], ['party', true, 10]]) {
    for (let g = 0; g < 300; g++) {
      const rng = seeded(g + 51);
      const n = 2 + (g % (max - 1));
      const seats = Array.from({ length: n }, (_, i) => 'p' + i);
      let s = createGame({ seats, mode, ext1, rng });
      const start = total(s);
      let k = 0;
      while (s.phase !== 'over' && k++ < 5000) {
        if (s.phase === 'stack') {
          const u = s.active[Math.floor(rng() * s.active.length)];
          const nope = s.hands[u].find((c) => c.v === 'nope');
          s = nope && rng() < 0.3 ? submit(s, u, { kind: 'nope', id: nope.id }, rng) : resolve(s, rng);
        } else if (rng() < 0.1) s = timeout(s, rng);
        else {
          const u = s.phase === 'favor' ? s.favor.from : s.turn;
          const me = privateFor(s, u);
          const other = s.active.find((v) => v !== u);
          const opts = [];
          if (me.can.draw) opts.push({ kind: 'draw' });
          for (const c of me.hand) if (me.can.play.includes(c.v)) opts.push({ kind: 'play', ids: [c.id], target: other });
          const pair = me.hand.filter((c) => c.v === me.hand.find((x) => x.v.startsWith('pet'))?.v);
          if (me.can.draw && pair.length >= 2) opts.push({ kind: 'play', ids: pair.slice(0, 2).map((c) => c.id), target: other });
          if (me.can.bury) opts.push({ kind: 'bury', pos: Math.floor(rng() * (s.draw.length + 1)) });
          if (me.can.give) opts.push({ kind: 'give', id: me.hand[0].id });
          if (me.can.order) opts.push({ kind: 'order', ids: s.draw.slice(0, 3).map((c) => c.id).reverse() });
          if (!opts.length) { s = timeout(s, rng); continue; }
          s = submit(s, u, opts[Math.floor(rng() * opts.length)], rng);
        }
        assert.equal(total(s), start);
      }
      assert.equal(s.phase, 'over', `${mode} ${ext1} game ${g} did not end`);
    }
  }
});
