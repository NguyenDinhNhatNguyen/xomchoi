// Miền Tây, MT1-MT11 in docs/fun-rules.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../js/games/fun/west.js';
import { createGame, submit, timeout, privateFor, publicFor } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const die = (...faces) => () => (faces.shift() - 0.5) / 6; // the next dice faces
const S = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
const total = (g) => g.deck.length + g.pile.length + g.seats.reduce((n, u) => n + g.hand[u].length + g.equip[u].length, 0);
// a table with chosen roles and hands; a is the sheriff and is playing
function table(hands, { roles, equip = {}, heroes = {}, life = {} } = {}) {
  const seats = Object.keys(hands), g = W.create(seats, { rules: {} }, seeded(3));
  g.seats = seats; g.turn = 0; g.phase = 'play'; g.shots = 0; g.queue = [];
  g.role = roles ?? Object.fromEntries(seats.map((u, i) => [u, ['sheriff', 'outlaw', 'outlaw', 'traitor', 'deputy', 'outlaw', 'deputy'][i]]));
  g.hero = heroes;
  g.hand = structuredClone(hands);
  g.equip = Object.fromEntries(seats.map((u) => [u, [...(equip[u] ?? [])]]));
  g.max = Object.fromEntries(seats.map((u) => [u, u === 'a' ? 5 : 4]));
  g.life = { ...g.max, ...life };
  return g;
}
const play = (g, u, card, extra = {}, rng = seeded(5)) => W.apply(g, u, { kind: 'play', card, ...extra }, rng);

test('MT1, MT3: vai theo số người, máu, số lá, Cảnh sát trưởng đi trước', () => {
  const want = { 4: 'outlaw,outlaw,sheriff,traitor', 5: 'deputy,outlaw,outlaw,sheriff,traitor', 6: 'deputy,outlaw,outlaw,outlaw,sheriff,traitor', 7: 'deputy,deputy,outlaw,outlaw,outlaw,sheriff,traitor' };
  for (const n of [4, 5, 6, 7]) {
    const g = W.create(S.slice(0, n), {}, seeded(n));
    assert.equal(Object.values(g.role).sort().join(), want[n]);
    const sh = g.seats[g.turn];
    assert.equal(g.role[sh], 'sheriff');
    assert.equal(g.life[sh], 5);
    assert.equal(g.hand[sh].length, 7, 'Cảnh sát trưởng 5 lá và đã rút 2');
    for (const u of g.seats) if (u !== sh) { assert.equal(g.life[u], 4); assert.equal(g.hand[u].length, 4); }
    assert.equal(total(g), W.DECK_SIZE);
  }
});

test('MT5: khoảng cách theo ghế, người chết không tính, ngựa và súng', () => {
  const g = table({ a: [], b: [], c: [], d: [], e: [] });
  assert.equal(W.distance(g, 'a', 'b'), 1);
  assert.equal(W.distance(g, 'a', 'c'), 2);
  assert.equal(W.distance(g, 'a', 'e'), 1);
  g.life.b = 0;
  assert.equal(W.distance(g, 'a', 'c'), 1);
  g.equip.c = ['horseFar'];
  assert.equal(W.distance(g, 'a', 'c'), 2);
  g.equip.a = ['horseNear'];
  assert.equal(W.distance(g, 'a', 'c'), 1);
  assert.equal(W.distance(g, 'a', 'e'), 1, 'ít nhất là 1');
  assert.equal(W.range(g, 'a'), 1);
  g.equip.a.push('gun4');
  assert.equal(W.range(g, 'a'), 4);
});

test('MT4, MT6: Bắn cần Né, mỗi lượt một phát, không bắn xa hơn tầm', () => {
  const g = table({ a: ['shot', 'shot', 'shot'], b: ['dodge'], c: ['heal'], d: [] });
  assert.throws(() => play(g, 'a', 'shot', { target: 'c' }), /xa/i);
  play(g, 'a', 'shot', { target: 'b' });
  assert.deepEqual(W.waitingOn(g), ['b']);
  W.apply(g, 'b', { kind: 'use' }, seeded(1));
  assert.equal(g.life.b, 4);
  assert.deepEqual(g.hand.b, []);
  assert.throws(() => play(g, 'a', 'shot', { target: 'b' }), /một lá Bắn/i);
  g.equip.a = ['rapid'];
  play(g, 'a', 'shot', { target: 'b' });
  assert.equal(g.life.b, 3, 'hết bài trên tay thì trúng luôn');
  play(g, 'a', 'shot', { target: 'd' });
  assert.equal(g.life.d, 3, 'súng liên thanh bắn tiếp được');
});

test('MT6: Hồi máu, Tiếp tế, Cướp bài, Phá bài', () => {
  const g = table({ a: ['heal', 'heal', 'supply', 'steal', 'trash', 'steal'], b: ['dodge'], c: ['shot'], d: [] }, { equip: { c: ['barrel'] }, life: { a: 4 } });
  play(g, 'a', 'heal');
  assert.equal(g.life.a, 5);
  assert.throws(() => play(g, 'a', 'heal'), /đầy/i);
  const n = g.hand.a.length;
  play(g, 'a', 'supply');
  assert.equal(g.hand.a.length, n + 1);
  assert.throws(() => play(g, 'a', 'steal', { target: 'c', from: 'hand' }), /xa/i);
  play(g, 'a', 'steal', { target: 'b', from: 'hand' });
  assert.deepEqual(g.hand.b, []);
  assert.ok(g.hand.a.includes('dodge'));
  play(g, 'a', 'trash', { target: 'c', from: 'barrel' });
  assert.deepEqual(g.equip.c, []);
  assert.throws(() => play(g, 'a', 'steal', { target: 'b', from: 'hand' }), /không còn/i);
});

test('MT6: Đấu súng luân phiên, ai không ra Bắn thì mất máu', () => {
  const g = table({ a: ['duel', 'shot'], b: [], c: ['shot', 'shot', 'heal'], d: [] });
  play(g, 'a', 'duel', { target: 'c' });
  assert.deepEqual(W.waitingOn(g), ['c']);
  W.apply(g, 'c', { kind: 'use' }, seeded(1));
  assert.deepEqual(W.waitingOn(g), ['a']);
  W.apply(g, 'a', { kind: 'use' }, seeded(1));
  assert.deepEqual(W.waitingOn(g), ['c']);
  W.apply(g, 'c', { kind: 'use' }, seeded(1));
  assert.equal(g.life.a, 4, 'a hết bài nên thua');
  assert.equal(g.phase, 'play');
});

test('MT6: Bắn cả bàn cần Né, Bầy sói cần Bắn, đi lần lượt từng người', () => {
  const g = table({ a: ['gatling', 'wolves'], b: ['dodge', 'shot'], c: ['shot'], d: [] });
  play(g, 'a', 'gatling');
  assert.deepEqual(W.waitingOn(g), ['b']);
  W.apply(g, 'b', { kind: 'use' }, seeded(1));
  assert.throws(() => W.apply(g, 'c', { kind: 'use' }, seeded(1)), /không có/i);
  W.apply(g, 'c', { kind: 'pass' }, seeded(1));
  assert.deepEqual(g.life, { a: 5, b: 4, c: 3, d: 3 });
  play(g, 'a', 'wolves');
  W.apply(g, 'b', { kind: 'use' }, seeded(1));
  W.apply(g, 'c', { kind: 'use' }, seeded(1));
  assert.deepEqual(g.life, { a: 5, b: 4, c: 3, d: 2 });
});

test('MT7: đồ để trước mặt, súng thay khẩu cũ, không giam Cảnh sát trưởng', () => {
  const g = table({ a: ['gun2', 'gun3', 'barrel', 'barrel', 'jail'], b: ['jail'], c: [], d: [] });
  play(g, 'a', 'gun2');
  play(g, 'a', 'gun3');
  assert.deepEqual(g.equip.a, ['gun3']);
  assert.ok(g.pile.includes('gun2'));
  play(g, 'a', 'barrel');
  assert.throws(() => play(g, 'a', 'barrel'), /đã có/i);
  play(g, 'a', 'jail', { target: 'd' });
  assert.deepEqual(g.equip.d, ['jail'], 'giam xa mấy cũng được');
  g.turn = 1;
  assert.throws(() => play(g, 'b', 'jail', { target: 'a' }), /Cảnh sát trưởng/);
});

test('MT8: Thùng gỗ, Nhà giam và Thuốc nổ theo xúc xắc', () => {
  let g = table({ a: ['shot'], b: ['heal'], c: [], d: [] }, { equip: { b: ['barrel'] } });
  play(g, 'a', 'shot', { target: 'b' }, die(5));
  assert.equal(g.life.b, 4);
  assert.equal(g.phase, 'play');
  g = table({ a: ['shot'], b: ['heal'], c: [], d: [] }, { equip: { b: ['barrel'] } });
  play(g, 'a', 'shot', { target: 'b' }, die(4));
  assert.deepEqual(W.waitingOn(g), ['b'], 'thùng hụt thì còn được Né');
  g = table({ a: [], b: [], c: [], d: [] }, { equip: { b: ['jail'] } });
  W.apply(g, 'a', { kind: 'end' }, die(4, 1, 1, 1, 1, 1, 1));
  assert.deepEqual(W.waitingOn(g), ['c'], 'b mất lượt');
  assert.deepEqual(g.equip.b, []);
  g = table({ a: [], b: [], c: [], d: [] }, { equip: { b: ['jail'] } });
  W.apply(g, 'a', { kind: 'end' }, die(5, 1, 1, 1));
  assert.deepEqual(W.waitingOn(g), ['b']);
  g = table({ a: [], b: [], c: [], d: [] }, { equip: { b: ['dynamite'] } });
  W.apply(g, 'a', { kind: 'end' }, die(2, 1, 1, 1));
  assert.deepEqual(g.equip.c, ['dynamite'], 'chuyền cho người kế');
  g = table({ a: [], b: [], c: [], d: [] }, { equip: { b: ['dynamite'] } });
  W.apply(g, 'a', { kind: 'end' }, die(1, 1, 1, 1));
  assert.equal(g.life.b, 1);
  assert.ok(g.pile.includes('dynamite'));
});

test('MT4: cuối lượt phải bỏ bớt lá', () => {
  const g = table({ a: ['shot', 'dodge', 'heal'], b: [], c: [], d: [] }, { life: { a: 2 } });
  W.apply(g, 'a', { kind: 'end' }, seeded(1));
  assert.equal(g.phase, 'discard');
  assert.throws(() => W.apply(g, 'a', { kind: 'discard', cards: [] }, seeded(1)), /1 lá/);
  W.apply(g, 'a', { kind: 'discard', cards: ['dodge'] }, seeded(1));
  assert.deepEqual(g.hand.a, ['shot', 'heal']);
  assert.deepEqual(W.waitingOn(g), ['b']);
});

test('MT9: Hồi máu tự cứu, hạ Băng cướp rút 3 lá, hạ nhầm Phó thì bỏ hết bài', () => {
  let g = table({ a: ['shot'], b: ['heal'], c: [], d: [] }, { life: { b: 1 } });
  play(g, 'a', 'shot', { target: 'b' });
  W.apply(g, 'b', { kind: 'pass' }, seeded(1));
  assert.equal(g.life.b, 1);
  assert.deepEqual(g.hand.b, []);
  g = table({ a: ['shot'], b: [], c: [], d: [] }, { life: { b: 1 }, equip: { b: ['barrel'] } });
  play(g, 'a', 'shot', { target: 'b' }, die(1, 1, 1, 1));
  assert.equal(g.life.b, 0);
  assert.equal(g.hand.a.length, 3);
  assert.deepEqual(g.equip.b, []);
  g = table({ a: ['shot', 'dodge'], b: [], c: [], d: [], e: [] }, { life: { e: 1 }, equip: { a: ['barrel'] } });
  play(g, 'a', 'shot', { target: 'e' });
  assert.deepEqual([g.hand.a, g.equip.a], [[], []]);
});

test('MT2: các cách thắng', () => {
  const kill = (life, shooter, target, roles) => {
    const g = table({ a: [], b: [], c: [], d: [] }, { life, roles });
    g.turn = g.seats.indexOf(shooter); g.hand[shooter] = ['shot']; g.equip[shooter] = ['gun5'];
    play(g, shooter, 'shot', { target });
    return W.end(g)?.winners.sort().join('') ?? null;
  };
  assert.equal(kill({ a: 1 }, 'b', 'a'), 'bc', 'trưởng chết: cướp thắng');
  assert.equal(kill({ a: 1, b: 0, c: 0 }, 'd', 'a'), 'd', 'chỉ còn phản bội');
  assert.equal(kill({ a: 1, b: 0 }, 'd', 'a'), 'bc', 'còn cướp sống thì cướp thắng');
  assert.equal(kill({ b: 0, c: 0, d: 1 }, 'a', 'd'), 'a');
  assert.equal(kill({ b: 1, c: 0 }, 'a', 'b'), null, 'còn phản bội thì chưa xong');
  const g = table({ a: ['shot'], b: [], c: [], d: [], e: [] }, { life: { b: 1, c: 0, d: 0, e: 0 } });
  play(g, 'a', 'shot', { target: 'b' });
  assert.deepEqual(W.end(g).winners.sort(), ['a', 'e'], 'Phó đã chết vẫn thắng');
});

test('MT6: còn 2 người thì Hồi máu vô dụng', () => {
  const g = table({ a: ['heal', 'shot'], b: [], c: [], d: ['heal'] }, { life: { a: 2, b: 0, c: 0, d: 1 } });
  assert.throws(() => play(g, 'a', 'heal'), /2 người/);
  play(g, 'a', 'shot', { target: 'd' });
  W.apply(g, 'd', { kind: 'pass' }, seeded(1));
  assert.equal(g.life.d, 0);
});

test('MT10: năng lực nhân vật', () => {
  const hands = { a: ['shot', 'shot', 'heal'], b: [], c: [], d: [] };
  const far = table(hands, { heroes: { a: 'scope' } });
  assert.equal(W.distance(far, 'a', 'c'), 1);
  assert.equal(W.distance(far, 'c', 'a'), 2);
  const quick = table(hands, { heroes: { a: 'quick' } });
  play(quick, 'a', 'shot', { target: 'b' }); play(quick, 'a', 'shot', { target: 'b' });
  assert.equal(quick.life.b, 2);
  const medic = table(hands, { heroes: { a: 'medic' }, life: { a: 2 } });
  play(medic, 'a', 'heal');
  assert.equal(medic.life.a, 4);
  const lucky = table(hands, { heroes: { b: 'lucky' }, equip: { b: ['barrel'] } });
  play(lucky, 'a', 'shot', { target: 'b' }, die(4));
  assert.equal(lucky.life.b, 4);
  const grudge = table(hands, { heroes: { b: 'grudge' } });
  play(grudge, 'a', 'shot', { target: 'b' });
  assert.equal(grudge.hand.b.length, 1);
  const store = table({ ...hands, a: ['shot', 'shot', 'heal', 'heal'] }, { heroes: { a: 'hoarder' }, life: { a: 2 } });
  W.apply(store, 'a', { kind: 'end' }, seeded(1));
  assert.deepEqual(W.waitingOn(store), ['b'], 'giữ được 4 lá với 2 máu');
  for (let s = 1; s < 30; s++) {
    const g = W.create(S.slice(0, 7), { rules: { heroes: true } }, seeded(s));
    assert.equal(new Set(Object.values(g.hero)).size, 7);
    for (const u of g.seats) assert.equal(g.max[u], 4 + (g.role[u] === 'sheriff' ? 1 : 0) + ({ tough: 1, trader: -1 }[g.hero[u]] ?? 0));
    const sh = g.seats[g.turn];
    if (g.hero[sh] === 'trader') assert.equal(g.hand[sh].length, 4 + 3);
  }
});

test('Không ai thấy vai và bài người khác', () => {
  const s = createGame({ seats: S.slice(0, 5), kind: 'west', rng: seeded(8) });
  const v = privateFor(s, 'b').view, pub = publicFor(s).view;
  for (const u of s.seats) {
    const open = s.g.role[u] === 'sheriff';
    assert.equal(pub.role[u], open ? 'sheriff' : null);
    assert.equal(v.role[u], open || u === 'b' ? s.g.role[u] : null);
  }
  assert.equal(pub.hand, null);
  assert.ok(!('deck' in pub) || typeof pub.deck === 'number');
});

test('Bot đấu bot: ván nào cũng xong, số lá không đổi, phe nào cũng có lúc thắng', () => {
  const won = { law: 0, outlaw: 0, traitor: 0 };
  for (const n of [4, 5, 6, 7]) for (const level of ['easy', 'medium', 'hard']) for (const heroes of [false, true]) for (let seed = 1; seed <= 5; seed++) {
    const rng = seeded(seed * 131 + n);
    let s = createGame({ seats: S.slice(0, n), kind: 'west', opts: { rules: { heroes } }, rng }), k = 0;
    for (; k < 4000 && s.phase === 'play'; k++) {
      const u = publicFor(s).waiting[0];
      s = submit(s, u, think('west', privateFor(s, u).view, publicFor(s), u, level, rng), rng);
      assert.equal(total(s.g), W.DECK_SIZE);
    }
    assert.equal(s.phase, 'over', `${n} ${level} ${seed}`);
    const r = s.g.role[s.result.winners[0]];
    won[r === 'sheriff' || r === 'deputy' ? 'law' : r]++;
  }
  assert.ok(won.law > 15 && won.outlaw > 15 && won.traitor > 0, JSON.stringify(won));
});

test('MT11: không ai làm gì thì ván vẫn chạy, không lỗi', () => {
  let s = createGame({ seats: S.slice(0, 4), kind: 'west', rng: seeded(2) });
  for (let k = 0; k < 300 && s.phase === 'play'; k++) { s = timeout(s, seeded(k)); assert.equal(total(s.g), W.DECK_SIZE); }
});
