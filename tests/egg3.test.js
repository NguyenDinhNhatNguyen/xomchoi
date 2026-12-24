// Ổ Trứng Rồng, mốc 6: tests written from docs/egg-rules.md (Hồi sinh H1-H4, Thiện và Ác G1-G2, lá tự thiết kế T1-T3, Công thức).
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDeck, RECIPES } from '../js/games/egg/cards.js';
import { createGame, submit, resolve, timeout, privateFor, publicFor } from '../js/games/egg/engine.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const ALL = { ext1: true, ext2: true, ext3: true, zombie: true, gve: true, own: true };
let uid = 0;
const C = (v) => ({ id: 'y' + uid++, v });
function T({ hands, draw = [], discard = [], aside = [], turn, active }) {
  const seats = Object.keys(hands);
  const s = createGame({ seats, ...ALL, rng: seeded(1) });
  s.hands = Object.fromEntries(seats.map((u) => [u, hands[u].map(C)]));
  s.draw = draw.map(C);
  s.discard = discard.map(C);
  s.aside = aside.map(C);
  s.turn = turn ?? seats[0];
  if (active) s.active = active;
  return s;
}
const pick = (s, u, v) => s.hands[u].find((c) => c.v === v).id;
const play = (s, u, v, extra = {}) => resolve(submit(s, u, { kind: 'play', ids: [pick(s, u, v)], ...extra }, seeded(2)), seeded(5));
const act = (s, u, a) => submit(s, u, a, seeded(3));
const vs = (cards) => cards.map((c) => c.v);
const count = (d, v) => d.filter((c) => c.v === v).length;
const total = (s) => Object.values(s.hands).reduce((n, h) => n + h.length, 0) + s.draw.length + s.discard.length + s.aside.length
  + (s.held ? 1 : 0) + Object.values(s.chest).reduce((n, c) => n + c.length, 0) + s.pool.length + (s.timer ? 1 : 0);

test('Số lá các bộ mốc 6', () => {
  const d = buildDeck({ zombie: true, gve: true, own: true });
  assert.deepEqual(['zombie', 'clone', 'arma', 'god', 'devil', 'timer', 'shield', 'swaphand'].map((v) => count(d, v)), [4, 3, 2, 1, 1, 1, 2, 2]);
});

test('G: Thần Rồng và Quỷ Rồng không nằm trong chồng rút hay trên tay', () => {
  const s = createGame({ seats: ['a', 'b', 'c'], gve: true, rng: seeded(9) });
  assert.deepEqual(vs(s.pool).sort(), ['devil', 'god']);
  const inPlay = [...s.draw, ...Object.values(s.hands).flat()];
  assert.equal(count(inPlay, 'god') + count(inPlay, 'devil'), 0);
});

test('H1: còn Hát ru thì dùng Hát ru trước Rồng con', () => {
  const s = act(T({ hands: { a: ['zombie', 'lull'], b: ['pet1'] }, draw: ['egg', 'skip'] }), 'a', { kind: 'draw' });
  assert.equal(s.phase, 'bury');
  assert.deepEqual(vs(s.hands.a), ['zombie']);
});

test('H2, H3: Rồng con cứu bạn, bạn chọn người được hồi sinh', () => {
  let s = T({ hands: { a: ['zombie'], b: ['pet1'], c: [], d: ['pet2'] }, draw: ['egg', 'skip'], discard: ['favor', 'pet3', 'pet4'],
    aside: ['egg'], active: ['a', 'b', 'd'] });
  s = act(s, 'a', { kind: 'draw' });
  assert.equal(s.phase, 'bury');
  assert.deepEqual(privateFor(s, 'a').revive, ['c']);
  s = act(s, 'a', { kind: 'bury', pos: 0, revive: 'c' });
  assert.deepEqual(s.active, ['a', 'b', 'c', 'd']);
  assert.equal(s.hands.c.length, 2);
  assert.equal(count(s.aside, 'egg'), 0);
  assert.equal(count(s.draw, 'egg'), 2);
  assert.equal(s.turn, 'b');
});

test('H2: không ai bị loại thì Rồng con chỉ như Hát ru, hết giờ thì máy chọn người hồi sinh', () => {
  let s = act(T({ hands: { a: ['zombie'], b: ['pet1'] }, draw: ['egg', 'skip'] }), 'a', { kind: 'draw' });
  assert.deepEqual(privateFor(s, 'a').revive, []);
  s = act(s, 'a', { kind: 'bury', pos: 0 });
  assert.deepEqual(s.active, ['a', 'b']);
  s = T({ hands: { a: ['zombie'], b: ['pet1'], c: [] }, draw: ['egg', 'skip'], aside: ['egg'], active: ['a', 'b'] });
  s = timeout(act(s, 'a', { kind: 'draw' }), seeded(4));
  assert.deepEqual(s.active, ['a', 'b', 'c']);
});

test('Sao chép: có tác dụng như lá chức năng trên cùng chồng bỏ', () => {
  let s = play(T({ hands: { a: ['clone'], b: ['pet1'] }, discard: ['skip'] }), 'a', 'clone');
  assert.equal(s.turn, 'b');
  s = play(T({ hands: { a: ['clone'], b: ['pet1'] }, discard: ['pet3'] }), 'a', 'clone');
  assert.equal(s.turn, 'a');
  assert.equal(s.phase, 'turn');
  const s0 = T({ hands: { a: ['clone'], b: ['lull'], c: ['pet2'] }, discard: ['favor'] });
  assert.throws(() => submit(s0, 'a', { kind: 'play', ids: [pick(s0, 'a', 'clone')] }));
  s = play(s0, 'a', 'clone', { target: 'b' });
  assert.equal(s.phase, 'favor');
});

test('Thần Rồng: đánh như lá chức năng bất kỳ, trừ Không!, Sao chép và chính nó', () => {
  const s0 = T({ hands: { a: ['god'], b: ['pet1'] } });
  assert.throws(() => submit(s0, 'a', { kind: 'play', ids: [pick(s0, 'a', 'god')], as: 'nope' }));
  assert.throws(() => submit(s0, 'a', { kind: 'play', ids: [pick(s0, 'a', 'god')], as: 'clone' }));
  assert.equal(play(s0, 'a', 'god', { as: 'skip' }).turn, 'b');
});

test('Tận thế, G1: người bị chọn nhận Thần Rồng hoặc Quỷ Rồng, lá còn lại ở lại', () => {
  let got = new Set();
  for (let k = 1; k < 30 && got.size < 2; k++) {
    let s = T({ hands: { a: ['arma'], b: ['lull'], c: ['pet1'] } });
    s = resolve(submit(s, 'a', { kind: 'play', ids: [pick(s, 'a', 'arma')], target: 'b' }, seeded(2)), seeded(k));
    assert.equal(s.pool.length, 1);
    if (count(s.hands.b, 'god')) got.add('god');
    else {
      got.add('devil');
      assert.equal(s.phase, 'bury');
      assert.equal(count(s.hands.b, 'lull'), 0);
      s = act(s, 'b', { kind: 'bury', pos: 0 });
      assert.equal(s.draw[0].v, 'devil');
      assert.equal(s.turn, 'a'); // G2
    }
  }
  assert.equal(got.size, 2);
});

test('Quỷ Rồng: không có Hát ru thì bị loại, Ôm trứng không ôm được', () => {
  let s = T({ hands: { a: ['skip'], b: ['hug', 'pet1'], c: ['pet2'] }, draw: ['devil', 'pet3'], turn: 'b' });
  s = act(s, 'b', { kind: 'draw' });
  assert.ok(!s.active.includes('b'));
});

test('Trứng hẹn giờ: nở sau 3 lượt nữa với người đang giữ, Hát ru cứu được', () => {
  let s = T({ hands: { a: ['lull'], b: ['pet1'], c: ['pet2'] }, draw: ['timer', 'pet3', 'pet4', 'pet5', 'skip', 'skip'] });
  s = act(s, 'a', { kind: 'draw' });
  assert.deepEqual(publicFor(s).timer, { holder: 'a', n: 3 });
  s = act(s, 'b', { kind: 'draw' });
  s = act(s, 'c', { kind: 'draw' });
  assert.equal(publicFor(s).timer.n, 1);
  s = act(s, 'a', { kind: 'draw' });
  assert.equal(s.phase, 'bury');
  assert.equal(s.burier, 'a');
  assert.equal(s.turn, 'b');
  s = act(s, 'a', { kind: 'bury', pos: 0 });
  assert.equal(s.draw[0].v, 'timer');
  assert.equal(s.turn, 'b');
  assert.equal(publicFor(s).timer, null);
});

test('T1: Đẩy lượt chuyển Trứng hẹn giờ cho người phải chơi tiếp. T2: người giữ bị loại thì trứng về chồng rút', () => {
  let s = T({ hands: { a: ['attack'], b: ['pet1'], c: ['pet2'] }, draw: ['timer', 'pet3', 'pet4'] });
  s = act(s, 'a', { kind: 'draw' });
  s.turn = 'a';
  s.hands.a.push(C('attack'));
  s = play(s, 'a', 'attack');
  assert.equal(publicFor(s).timer.holder, 'b');
  s = T({ hands: { a: ['pet1'], b: ['pet1'], c: ['pet2'] }, draw: ['timer', 'pet3', 'egg', 'skip'] });
  s = act(s, 'a', { kind: 'draw' });
  s.turn = 'a';
  s = act(s, 'a', { kind: 'draw' });
  s = act(s, 'b', { kind: 'draw' });
  assert.ok(!s.active.includes('b'));
  s = T({ hands: { a: ['pet1'], b: ['pet1'], c: ['pet2'] }, draw: ['timer', 'egg', 'skip'] });
  s = act(s, 'a', { kind: 'draw' });
  s.turn = 'a';
  s = act(s, 'a', { kind: 'draw' });
  assert.ok(!s.active.includes('a'));
  assert.equal(count(s.draw, 'timer'), 1);
  assert.equal(publicFor(s).timer, null);
});

test('T3: Khiên chặn lá chọn đúng mình, không chặn Đẩy lượt thường', () => {
  let s = play(T({ hands: { a: ['favor'], b: ['shield', 'pet1'], c: ['pet2'] } }), 'a', 'favor', { target: 'b' });
  assert.equal(s.phase, 'turn');
  assert.deepEqual(vs(s.hands.b), ['pet1']);
  s = play(T({ hands: { a: ['attack'], b: ['shield'], c: ['pet2'] } }), 'a', 'attack');
  assert.equal(s.turn, 'b');
  assert.equal(s.left, 2);
  assert.deepEqual(vs(s.hands.b), ['shield']);
});

test('Đổi tay: đổi toàn bộ bài trên tay', () => {
  const s = play(T({ hands: { a: ['swaphand', 'pet1', 'pet2'], b: ['lull'], c: ['pet3'] } }), 'a', 'swaphand', { target: 'b' });
  assert.deepEqual(vs(s.hands.a), ['lull']);
  assert.deepEqual(vs(s.hands.b), ['pet1', 'pet2']);
});

test('Công thức: mỗi công thức dựng được ván 4 người', () => {
  assert.deepEqual(Object.keys(RECIPES).length, 6);
  for (const r of Object.values(RECIPES)) assert.equal(createGame({ seats: ['a', 'b', 'c', 'd'], ...r.sets, rng: seeded(3) }).phase, 'turn');
});

test('Độ bền mốc 6: 300 ván có mọi bộ lá luôn kết thúc, giữ tổng số lá', () => {
  for (let g = 0; g < 300; g++) {
    const rng = seeded(g + 131);
    const party = g % 3 === 0;
    const n = party ? 2 + (Math.floor(g / 3) % 9) : 2 + (g % 5);
    const seats = Array.from({ length: n }, (_, i) => 'p' + i);
    let s = createGame({ seats, mode: party ? 'party' : 'basic', ...ALL, rng });
    const start = total(s);
    let k = 0;
    while (s.phase !== 'over' && k++ < 8000) {
      if (s.phase === 'stack') {
        const u = s.active[Math.floor(rng() * s.active.length)];
        const nope = s.hands[u].find((c) => c.v === 'nope');
        s = nope && rng() < 0.3 ? submit(s, u, { kind: 'nope', id: nope.id }, rng) : resolve(s, rng);
      } else if (rng() < 0.1) s = timeout(s, rng);
      else {
        const u = s.phase === 'favor' ? s.favor.from : s.phase === 'junk' ? s.junk.queue[0] : s.phase === 'bury' ? s.burier : s.turn;
        const me = privateFor(s, u);
        const hand = s.hands[u];
        const others = s.active.filter((v) => v !== u);
        const opts = [];
        if (me.can.draw) opts.push({ kind: 'draw' });
        for (const c of hand) if (me.can.play.includes(c.v)) opts.push({ kind: 'play', ids: [c.id], target: others[Math.floor(rng() * others.length)], as: 'skip' });
        if (me.can.bury) opts.push({ kind: 'bury', pos: Math.floor(rng() * (s.draw.length + 1)), revive: me.revive[0] });
        if (me.can.give || me.can.junk) opts.push({ kind: me.can.give ? 'give' : 'junk', id: hand[Math.floor(rng() * hand.length)].id });
        if (me.can.order) opts.push({ kind: 'order', ids: me.peek.map((c) => c.id).reverse() });
        if (!opts.length) { s = timeout(s, rng); continue; }
        try { s = submit(s, u, opts[Math.floor(rng() * opts.length)], rng); } catch { s = timeout(s, rng); }
      }
      assert.equal(total(s), start);
    }
    assert.equal(s.phase, 'over', `game ${g} did not end`);
  }
});
