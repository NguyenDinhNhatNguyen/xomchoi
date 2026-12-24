// Ổ Trứng Rồng, mốc 5: tests written from docs/egg-rules.md (mở rộng 2: X1-X5, mở rộng 3: Y1-Y2).
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDeck } from '../js/games/egg/cards.js';
import { createGame, submit, resolve, timeout, privateFor, publicFor } from '../js/games/egg/engine.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
let uid = 0;
const C = (v) => ({ id: 'x' + uid++, v });
function T({ hands, draw = [], turn, left = 1 }) {
  const seats = Object.keys(hands);
  const s = createGame({ seats, ext1: true, ext2: true, ext3: true, rng: seeded(1) });
  s.hands = Object.fromEntries(seats.map((u) => [u, hands[u].map(C)]));
  s.draw = draw.map(C);
  s.discard = [];
  s.aside = [];
  s.turn = turn ?? seats[0];
  s.left = left;
  return s;
}
const pick = (s, u, v) => s.hands[u].find((c) => c.v === v).id;
const play = (s, u, v, extra = {}) => resolve(submit(s, u, { kind: 'play', ids: [pick(s, u, v)], ...extra }, seeded(2)), seeded(5));
const act = (s, u, a) => submit(s, u, a, seeded(3));
const vs = (cards) => cards.map((c) => c.v);
const count = (d, v) => d.filter((c) => c.v === v).length;
const total = (s) => Object.values(s.hands).reduce((n, h) => n + h.length, 0) + s.draw.length + s.discard.length + s.aside.length
  + (s.held ? 1 : 0) + Object.values(s.chest).reduce((n, c) => n + c.length, 0);

test('Mở rộng 2 có 15 lá, mở rộng 3 có 20 lá', () => {
  const d2 = buildDeck({ ext2: true });
  assert.equal(d2.length, 56 + 15);
  assert.deepEqual(['hug', 'superskip', 'future5', 'alter5', 'swaptb', 'garbage', 'catomic', 'mark', 'curse'].map((v) => count(d2, v)), [1, 2, 1, 1, 2, 1, 1, 3, 2]);
  assert.equal(count(d2, 'egg'), 5);
  const d3 = buildDeck({ ext3: true });
  assert.equal(d3.length, 56 + 20);
  assert.deepEqual(['bell', 'tower', 'pattack', 'share', 'hide', 'potluck', 'claim'].map((v) => count(d3, v)), [2, 1, 4, 4, 3, 3, 3]);
});

test('X1: có mở rộng 2 thì thêm 1 Trứng rồng', () => {
  const s = createGame({ seats: ['a', 'b', 'c', 'd'], ext2: true, rng: seeded(4) });
  assert.equal(count(s.draw, 'egg'), 4);
});

test('Ôm trứng: rút trúng trứng thì giữ trứng trên tay, không tốn Hát ru', () => {
  let s = T({ hands: { a: ['hug', 'lull'], b: ['pet1'] }, draw: ['egg', 'egg', 'skip'] });
  s = act(s, 'a', { kind: 'draw' });
  assert.deepEqual(vs(s.hands.a).sort(), ['egg', 'hug', 'lull']);
  assert.equal(s.turn, 'b');
});

test('E15: thiếu trứng thì máy thêm trứng cho đủ', () => {
  const seats = Array.from({ length: 10 }, (_, i) => 'p' + i);
  assert.equal(count(createGame({ seats, mode: 'party', rng: seeded(4) }).draw, 'egg'), 9);
  assert.equal(count(createGame({ seats, mode: 'party', ext2: true, rng: seeded(4) }).draw, 'egg'), 10);
});

test('Ôm trứng chỉ ôm 1 quả, quả thứ hai thì dùng Hát ru như thường', () => {
  let s = T({ hands: { a: ['hug', 'egg', 'lull'], b: ['pet1'] }, draw: ['egg', 'skip'] });
  s = act(s, 'a', { kind: 'draw' });
  assert.equal(s.phase, 'bury');
  assert.equal(count(s.hands.a, 'lull'), 0);
});

test('X2: mất lá Ôm trứng khi đang ôm thì trứng nở ngay', () => {
  let s = T({ hands: { a: ['hug', 'egg', 'pet1'], b: ['favor', 'pet2'], c: ['pet3'] }, turn: 'b' });
  s = play(s, 'b', 'favor', { target: 'a' });
  s = act(s, 'a', { kind: 'give', id: pick(s, 'a', 'hug') });
  assert.ok(!s.active.includes('a'));
  assert.equal(count(s.aside, 'egg'), 1);
  assert.equal(s.turn, 'b');
});

test('X2: nhận trứng ngoài lúc rút bài mà không có Ôm trứng thì nở ngay, Hát ru không cứu', () => {
  let s = T({ hands: { a: ['hug', 'egg', 'pet1'], b: ['favor', 'lull'], c: ['pet3'] }, turn: 'b' });
  s = play(s, 'b', 'favor', { target: 'a' });
  s = act(s, 'a', { kind: 'give', id: pick(s, 'a', 'egg') });
  assert.ok(!s.active.includes('b'));
  assert.ok(s.active.includes('a'));
  assert.equal(s.turn, 'c');
});

test('X3: người bị loại còn trứng đang ôm thì trứng đó về chồng rút', () => {
  let s = T({ hands: { a: ['hug', 'egg'], b: ['pet1'], c: ['pet2'] }, draw: ['egg', 'skip'] });
  s = act(s, 'a', { kind: 'draw' });
  assert.ok(!s.active.includes('a'));
  assert.equal(count(s.aside, 'egg'), 1);
  assert.equal(count(s.draw, 'egg'), 1);
});

test('X4: chồng rút hết thì trứng đang ôm về lại chồng rút', () => {
  let s = T({ hands: { a: ['hug', 'egg'], b: ['lull'] }, draw: [], turn: 'b' });
  s = act(s, 'b', { kind: 'draw' });
  assert.equal(s.phase, 'bury');
  assert.equal(count(s.hands.a, 'egg'), 0);
});

test('Né sạch: hết mọi lượt còn lại', () => {
  let s = T({ hands: { a: ['superskip'], b: ['pet1'] }, left: 3 });
  s = play(s, 'a', 'superskip');
  assert.equal(s.turn, 'b');
  assert.equal(s.left, 1);
});

test('Ngó 5 và Sửa 5', () => {
  const draw = ['pet1', 'pet2', 'pet3', 'pet4', 'pet5', 'skip'];
  let s = play(T({ hands: { a: ['future5'], b: ['pet1'] }, draw }), 'a', 'future5');
  assert.equal(privateFor(s, 'a').peek.length, 5);
  s = play(T({ hands: { a: ['alter5'], b: ['pet1'] }, draw }), 'a', 'alter5');
  const ids = s.draw.slice(0, 5).map((c) => c.id).reverse();
  s = act(s, 'a', { kind: 'order', ids });
  assert.deepEqual(vs(s.draw), ['pet5', 'pet4', 'pet3', 'pet2', 'pet1', 'skip']);
});

test('Đổi đầu đuôi', () => {
  const s = play(T({ hands: { a: ['swaptb'], b: ['pet1'] }, draw: ['egg', 'pet2', 'pet3'] }), 'a', 'swaptb');
  assert.deepEqual(vs(s.draw), ['pet3', 'pet2', 'egg']);
});

test('Dọn rác: lần lượt từ người đánh, mỗi người nhét 1 lá vào chồng rút rồi xào', () => {
  let s = play(T({ hands: { a: ['garbage', 'pet1'], b: ['pet2'], c: ['pet3', 'pet4'] }, draw: ['skip'] }), 'a', 'garbage');
  assert.equal(s.phase, 'junk');
  assert.throws(() => act(s, 'b', { kind: 'junk', id: pick(s, 'b', 'pet2') }));
  s = act(s, 'a', { kind: 'junk', id: pick(s, 'a', 'pet1') });
  s = act(s, 'b', { kind: 'junk', id: pick(s, 'b', 'pet2') });
  s = timeout(s, seeded(1));
  assert.equal(s.phase, 'turn');
  assert.equal(s.turn, 'a');
  assert.equal(s.draw.length, 4);
  assert.deepEqual(vs(s.hands.a), []);
});

test('Gom trứng: mọi quả trứng lên trên cùng, hết lượt không rút', () => {
  const s = play(T({ hands: { a: ['catomic'], b: ['pet1'] }, draw: ['pet1', 'egg', 'pet2', 'egg', 'pet3'] }), 'a', 'catomic');
  assert.deepEqual(vs(s.draw.slice(0, 2)), ['egg', 'egg']);
  assert.equal(s.draw.length, 5);
  assert.equal(s.turn, 'b');
  assert.equal(s.hands.a.length, 0);
});

test('Đánh dấu: cả bàn thấy 1 lá của người bị chọn, đến khi lá đó rời tay', () => {
  let s = play(T({ hands: { a: ['mark', 'favor'], b: ['lull'] } }), 'a', 'mark', { target: 'b' });
  assert.deepEqual(publicFor(s).marked.b, ['lull']);
  s = play(s, 'a', 'favor', { target: 'b' });
  s = act(s, 'b', { kind: 'give', id: pick(s, 'b', 'lull') });
  assert.deepEqual(publicFor(s).marked.b ?? [], []);
  assert.deepEqual(publicFor(s).marked.a ?? [], []);
});

test('Bịt mắt: người bị chọn không thấy bài mình đến khi rút được mà không bị loại', () => {
  let s = play(T({ hands: { a: ['curse'], b: ['pet1', 'skip'] }, draw: ['pet2', 'pet3'] }), 'a', 'curse', { target: 'b' });
  assert.deepEqual(privateFor(s, 'b').hand.map((c) => c.v), [null, null]);
  assert.equal(privateFor(s, 'a').hand.length, 0);
  s = act(s, 'a', { kind: 'draw' });
  s = act(s, 'b', { kind: 'draw' });
  assert.ok(privateFor(s, 'b').hand.every((c) => c.v));
});

test('Chuông: người giữ chuông còn lại bỏ 1 Hát ru, không có thì bị loại', () => {
  let s = play(T({ hands: { a: ['bell'], b: ['bell', 'lull'], c: ['pet1'] } }), 'a', 'bell');
  assert.deepEqual(vs(s.hands.b), ['bell']);
  s = play(T({ hands: { a: ['bell'], b: ['bell'], c: ['pet1'] } }), 'a', 'bell');
  assert.ok(!s.active.includes('b'));
  assert.equal(s.turn, 'a');
  s = play(T({ hands: { a: ['bell', 'pet1'], b: ['pet1'] } }), 'a', 'bell');
  assert.ok(s.active.includes('b'));
});

test('Chuông: chính bạn giữ chuông còn lại thì bạn chọn người chịu', () => {
  const s0 = T({ hands: { a: ['bell', 'bell'], b: ['pet1'], c: ['lull'] } });
  assert.throws(() => submit(s0, 'a', { kind: 'play', ids: [pick(s0, 'a', 'bell')] }));
  const s = play(s0, 'a', 'bell', { target: 'c' });
  assert.deepEqual(vs(s.hands.c), []);
});

test('Rương báu, Y1: 3 lá trên cùng vào rương, bị trộm thì lấy từ rương trước', () => {
  let s = play(T({ hands: { a: ['tower', 'nope'], b: ['pet1', 'pet1'] }, draw: ['skip', 'favor', 'shuffle', 'pet5'] }), 'a', 'tower');
  assert.equal(s.chest.a.length, 3);
  assert.equal(publicFor(s).chest.a, 3);
  assert.deepEqual(vs(s.draw), ['pet5']);
  s.turn = 'b';
  s = resolve(submit(s, 'b', { kind: 'play', ids: s.hands.b.map((c) => c.id), target: 'a' }, seeded(2)), seeded(5));
  assert.equal(s.chest.a.length, 2);
  assert.deepEqual(vs(s.hands.a), ['nope']);
  assert.equal(s.hands.b.length, 1);
});

test('Tự đẩy: chơi thêm 2 lượt', () => {
  const s = play(T({ hands: { a: ['pattack'], b: ['pet1'] } }), 'a', 'pattack');
  assert.equal(s.turn, 'a');
  assert.equal(s.left, 3);
});

test('Chia sẻ tương lai: xếp lại 3 lá rồi người kế cũng thấy', () => {
  let s = play(T({ hands: { a: ['share'], b: ['pet1'], c: ['pet2'] }, draw: ['pet1', 'pet2', 'pet3', 'skip'] }), 'a', 'share');
  const top = s.draw.slice(0, 3).map((c) => c.id);
  s = act(s, 'a', { kind: 'order', ids: [top[1], top[0], top[2]] });
  assert.deepEqual(vs(privateFor(s, 'b').peek), ['pet2', 'pet1', 'pet3']);
  assert.equal(privateFor(s, 'c').peek, null);
});

test('Chôn bài: rút lá trên cùng, nhét lại chỗ chọn, trứng cũng không nở, hết lượt', () => {
  let s = play(T({ hands: { a: ['hide'], b: ['pet1'] }, draw: ['egg', 'pet2', 'pet3'] }), 'a', 'hide');
  assert.equal(s.phase, 'bury');
  assert.equal(privateFor(s, 'a').held.v, 'egg');
  s = act(s, 'a', { kind: 'bury', pos: 2 });
  assert.deepEqual(vs(s.draw), ['pet2', 'pet3', 'egg']);
  assert.equal(s.turn, 'b');
  assert.ok(s.active.includes('a'));
});

test('Góp nồi: lần lượt từ người đánh, mỗi người đặt 1 lá lên trên cùng', () => {
  let s = play(T({ hands: { a: ['potluck', 'pet1'], b: ['pet2'], c: ['pet3'] }, draw: ['skip'] }), 'a', 'potluck');
  s = act(s, 'a', { kind: 'junk', id: pick(s, 'a', 'pet1') });
  s = act(s, 'b', { kind: 'junk', id: pick(s, 'b', 'pet2') });
  s = act(s, 'c', { kind: 'junk', id: pick(s, 'c', 'pet3') });
  assert.deepEqual(vs(s.draw), ['pet3', 'pet2', 'pet1', 'skip']);
  assert.equal(s.turn, 'a');
});

test('Của tôi rồi: lần rút tới của người bị chọn về tay bạn, trứng thì bạn tự xử lý', () => {
  let s = play(T({ hands: { a: ['claim'], b: ['pet1'], c: ['pet2'] }, draw: ['pet5', 'pet4', 'skip'] }), 'a', 'claim', { target: 'b' });
  assert.equal(publicFor(s).claims.b, 'a');
  s = act(s, 'a', { kind: 'draw' });
  s = act(s, 'b', { kind: 'draw' });
  assert.deepEqual(vs(s.hands.b), ['pet1']);
  assert.deepEqual(vs(s.hands.a).sort(), ['pet4', 'pet5']);
  assert.equal(publicFor(s).claims.b, undefined);
  assert.equal(s.turn, 'c');
  s = T({ hands: { a: ['claim', 'lull'], b: ['pet1'], c: ['pet2'] }, draw: ['egg', 'skip'] });
  s = play(s, 'a', 'claim', { target: 'b' });
  s.turn = 'b';
  s = act(s, 'b', { kind: 'draw' });
  assert.equal(s.phase, 'bury');
  assert.equal(count(s.hands.a, 'lull'), 0);
  assert.throws(() => act(s, 'b', { kind: 'bury', pos: 0 }));
  s = act(s, 'a', { kind: 'bury', pos: 0 });
  assert.equal(s.turn, 'c');
});

test('Độ bền mốc 5: 300 ván có cả ba mở rộng luôn kết thúc, giữ tổng số lá', () => {
  for (let g = 0; g < 300; g++) {
    const rng = seeded(g + 71);
    const party = g % 3 === 0;
    const n = party ? 2 + (Math.floor(g / 3) % 9) : 2 + (g % 5);
    const seats = Array.from({ length: n }, (_, i) => 'p' + i);
    let s = createGame({ seats, mode: party ? 'party' : 'basic', ext1: true, ext2: true, ext3: true, rng });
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
        for (const c of hand) if (me.can.play.includes(c.v)) opts.push({ kind: 'play', ids: [c.id], target: others[Math.floor(rng() * others.length)] });
        if (me.can.bury) opts.push({ kind: 'bury', pos: Math.floor(rng() * (s.draw.length + 1)) });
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
