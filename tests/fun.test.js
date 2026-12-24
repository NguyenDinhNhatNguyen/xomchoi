// Góc Tiệc: rules from docs/fun-rules.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, submit, timeout, privateFor, publicFor, GAMES } from '../js/games/fun/engine.js';
import { think } from '../js/games/fun/bot.js';
import { WHO, TRUTH, DARE, TOPICS, CHAIN } from '../js/games/fun/content.js';
import * as om from '../js/games/fun/oldmaid.js';
import * as gf from '../js/games/fun/gofish.js';
import * as sh from '../js/games/fun/ships.js';
import { rank } from '../js/games/deck/cards.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const seats = (n) => Array.from({ length: n }, (_, i) => `p${i}`);
const make = (kind, n, opts = {}, seed = 1) => createGame({ seats: seats(n), kind, opts, rng: seeded(seed) });

test('DS2-DS3: đoán số thu hẹp khoảng, trúng là thắng', () => {
  let s = make('guess', 2, { mode: 'win', max: 100 });
  const secret = s.g.secret;
  const low = secret > 1 ? secret - 1 : null;
  if (low) {
    s = submit(s, 'p0', { kind: 'guess', n: low });
    assert.equal(s.g.lo, secret, 'số bí mật lớn hơn thì khoảng bắt đầu từ số đoán + 1');
    assert.equal(publicFor(s).waiting[0], 'p1');
    assert.throws(() => submit(s, 'p1', { kind: 'guess', n: low }), /từ/);
  }
  const who = publicFor(s).waiting[0];
  s = submit(s, who, { kind: 'guess', n: secret });
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.result.winners, [who]);
  assert.equal(publicFor(s).view.secret, secret);
});

test('DS3: bom số, ai trúng thì thua', () => {
  let s = make('guess', 3, { mode: 'bomb', max: 50 }, 7);
  assert.equal(publicFor(s).view.secret, null, 'số bí mật ẩn khi chưa ai trúng');
  const who = publicFor(s).waiting[0];
  s = submit(s, who, { kind: 'guess', n: s.g.secret });
  assert.deepEqual(s.result.losers, [who]);
  assert.equal(s.result.winners.length, 2);
});

test('LH2: lật hình trùng thì đi tiếp, trượt thì qua lượt và ai cũng thấy 2 ô', () => {
  let s = make('memory', 2, { mode: '16' });
  const cells = s.g.cells;
  const a = 0, mate = cells.findIndex((f, i) => i !== a && f === cells[a]), miss = cells.findIndex((f) => f !== cells[a]);
  s = submit(s, 'p0', { kind: 'flip', i: a });
  s = submit(s, 'p0', { kind: 'flip', i: mate });
  assert.equal(s.g.scores.p0, 1);
  assert.equal(publicFor(s).waiting[0], 'p0');
  const b = cells.findIndex((f, i) => !s.g.taken[i] && i !== miss && f !== cells[miss]);
  s = submit(s, 'p0', { kind: 'flip', i: b });
  s = submit(s, 'p0', { kind: 'flip', i: miss });
  assert.equal(publicFor(s).waiting[0], 'p1');
  const faces = publicFor(s).view.faces;
  assert.ok(faces[b] && faces[miss], 'hai ô trượt vẫn ngửa tới lần lật sau');
  s = submit(s, 'p1', { kind: 'flip', i: s.g.cells.findIndex((_, i) => !s.g.taken[i] && i !== b && i !== miss) });
  assert.equal(publicFor(s).view.faces[b], null, 'lật ô mới thì hai ô cũ úp lại');
  assert.throws(() => submit(s, 'p1', { kind: 'flip', i: a }), /úp/);
});

test('RM1-RM4: rút con ma bỏ đôi, người cuối giữ lá Q lẻ thì thua', () => {
  const g = om.create(seats(4), {}, seeded(3));
  const all = Object.values(g.hands).flat();
  assert.equal(all.length % 2, 1, 'tổng số lá còn lại là số lẻ');
  for (const h of Object.values(g.hands)) {
    const ranks = h.map(rank);
    assert.equal(new Set(ranks).size, ranks.length, 'không còn đôi nào trên tay');
  }
  let s = make('oldmaid', 4, {}, 3);
  for (let k = 0; k < 400 && s.phase === 'play'; k++) s = timeout(s, seeded(k));
  assert.equal(s.phase, 'over');
  const [loser] = s.result.losers;
  const left = s.g.hands[loser];
  assert.equal(left.length, 1);
  assert.equal(rank(left[0]), 9, 'lá cuối là một lá Q');
});

test('CC2-CC4: câu cá chuyển bài, đi câu, hạ bộ 4', () => {
  const g = { seats: ['a', 'b'], hands: { a: [0, 1, 2, 20], b: [3, 40] }, books: { a: [], b: [] }, pond: [44, 48], turn: 0, asks: [] };
  gf.apply(g, 'a', { kind: 'ask', to: 'b', rank: 0 });
  assert.deepEqual(g.books.a, [0], 'đủ 4 lá số 3 thì hạ bộ');
  assert.equal(g.turn, 0, 'được bài thì hỏi tiếp');
  assert.throws(() => gf.apply(g, 'a', { kind: 'ask', to: 'b', rank: 10 }), /đang cầm/);
  gf.apply(g, 'a', { kind: 'ask', to: 'b', rank: rank(20) });
  assert.equal(g.hands.a.length, 2, 'không có thì câu 1 lá');
  assert.equal(g.turn, 1, 'câu trượt thì qua lượt');
  let s = make('gofish', 4, {}, 5);
  assert.equal(s.g.hands.p0.length + s.g.books.p0.length * 4, 5, '4 người thì mỗi người 5 lá');
  for (let k = 0; k < 2000 && s.phase === 'play'; k++) s = timeout(s, seeded(k));
  assert.equal(s.phase, 'over');
  assert.equal(Object.values(s.g.books).flat().length, 13);
});

test('CB2-CB6: chuyền bom cấm lặp, nối tiếng, gạch từ, nổ đúng người', () => {
  let s = make('bomb', 3, { mode: 'chain', now: 0 });
  assert.ok(s.g.boomAt >= 20000 && s.g.boomAt <= 60000);
  assert.equal(publicFor(s).view.boomAt, undefined, 'giờ nổ không lộ ra');
  const h0 = publicFor(s).waiting[0];
  s = submit(s, h0, { kind: 'word', text: 'Học  Sinh' });
  const h1 = publicFor(s).waiting[0];
  assert.notEqual(h1, h0);
  assert.throws(() => submit(s, h1, { kind: 'word', text: 'nhà cửa' }), /sinh/);
  assert.throws(() => submit(s, h1, { kind: 'word', text: 'sinh' }), /2 tiếng/);
  assert.throws(() => submit(s, h1, { kind: 'word', text: 'học sinh' }), /đã có/);
  s = submit(s, h1, { kind: 'word', text: 'sinh nhật' });
  const others = s.seats.filter((u) => u !== h1);
  s = submit(s, others[0], { kind: 'veto' });
  s = submit(s, others[1], { kind: 'veto' });
  assert.equal(publicFor(s).waiting[0], h1, 'bị gạch thì bom quay về người vừa nói');
  assert.equal(publicFor(s).view.need, 'sinh', 'từ bị gạch không tính để nối');
  s = timeout(s);
  assert.deepEqual(s.result.losers, [h1]);
});

test('AD1-AD2: ai dễ nhất đếm phiếu, được bầu chính mình', () => {
  let s = make('whomost', 3, { rounds: 5 });
  s = submit(s, 'p0', { kind: 'vote', to: 'p0' });
  assert.throws(() => submit(s, 'p0', { kind: 'vote', to: 'p1' }), /rồi/);
  s = submit(s, 'p1', { kind: 'vote', to: 'p0' });
  s = submit(s, 'p2', { kind: 'vote', to: 'p2' });
  assert.deepEqual(publicFor(s).view.last.counts, { p0: 2, p2: 1 });
  for (let k = 0; k < 4; k++) s = timeout(s, seeded(k));
  assert.equal(s.phase, 'over');
});

test('HT1-HT4: hai thật một giả tính điểm', () => {
  let s = make('twotruths', 3);
  assert.throws(() => submit(s, 'p0', { kind: 'write', lines: ['a', 'b'], fake: 0 }), /3 câu/);
  s = submit(s, 'p0', { kind: 'write', lines: ['a', 'b', 'c'], fake: 2 });
  s = submit(s, 'p1', { kind: 'write', lines: ['d', 'e', 'f'], fake: 0 });
  s = timeout(s, seeded(1));
  assert.deepEqual(s.g.order, ['p0', 'p1'], 'người chưa viết bị bỏ qua');
  assert.equal(privateFor(s, 'p1').view.lines.join(), 'a,b,c');
  assert.equal(publicFor(s).view.last, null, 'câu giả chưa lộ');
  s = submit(s, 'p1', { kind: 'guess', pick: 2 });
  s = submit(s, 'p2', { kind: 'guess', pick: 0 });
  assert.deepEqual(s.g.scores, { p0: 1, p1: 1, p2: 0 });
  s = submit(s, 'p0', { kind: 'guess', pick: 1 });
  s = submit(s, 'p2', { kind: 'guess', pick: 1 });
  assert.deepEqual(s.g.scores, { p0: 1, p1: 3, p2: 0 });
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.result.winners, ['p1']);
});

test('TT2: thật hay thách không bốc trùng câu cho tới khi hết kho', () => {
  let s = make('truthdare', 2, { turns: 16, truths: ['Câu riêng của nhóm?'] });
  const seen = new Set();
  for (let k = 0; k < TRUTH.length + 1; k++) {
    const u = s.g.phase === 'spin' ? s.g.spinner : s.g.target;
    if (s.g.phase === 'spin') s = submit(s, u, { kind: 'spin' }, seeded(k));
    const t = s.g.target;
    s = submit(s, t, { kind: 'choose', pick: 'truth' }, seeded(k));
    assert.ok(!seen.has(s.g.prompt), 'câu lặp lại trước khi hết kho');
    seen.add(s.g.prompt);
    s.g.count = 0;
    s = submit(s, t, { kind: 'done' });
  }
  assert.ok(seen.has('Câu riêng của nhóm?'), 'có câu riêng của chủ phòng');
});

test('BT1-BT4: bắn tàu xếp đúng, trúng thì bắn tiếp, không thấy tàu đối thủ', () => {
  for (let k = 0; k < 50; k++) {
    const f = sh.place(seeded(k)).flat();
    assert.equal(f.length, 17);
    assert.equal(new Set(f).size, 17, 'tàu không chồng nhau');
    assert.ok(f.every((i) => i >= 0 && i < 100));
  }
  let s = make('ships', 2);
  assert.equal(privateFor(s, 'p0').view.fleet.length, 5);
  assert.equal(privateFor(s, 'p0').view.boards.p1.fleet, undefined);
  assert.equal(JSON.stringify(privateFor(s, 'p0').view).includes(JSON.stringify(s.g.fleets.p1)), false, 'không lộ tàu đối thủ');
  s = submit(s, 'p0', { kind: 'ready' });
  s = submit(s, 'p1', { kind: 'ready' });
  const hit = s.g.fleets.p1[0][0], miss = [...Array(100).keys()].find((i) => !s.g.fleets.p1.flat().includes(i));
  s = submit(s, 'p0', { kind: 'fire', i: hit });
  assert.equal(publicFor(s).waiting[0], 'p0', 'trúng thì bắn tiếp');
  s = submit(s, 'p0', { kind: 'fire', i: miss });
  assert.equal(publicFor(s).waiting[0], 'p1');
  for (const i of s.g.fleets.p0.flat()) {
    if (publicFor(s).waiting[0] !== 'p1') s = submit(s, 'p0', { kind: 'fire', i: [...Array(100).keys()].find((x) => !s.g.shots.p1.includes(x)) });
    s = submit(s, 'p1', { kind: 'fire', i });
  }
  assert.deepEqual(s.result.winners, ['p1']);
});

test('Kho câu chữ không trùng, không rỗng', () => {
  for (const [nameOf, list] of [['WHO', WHO], ['TRUTH', TRUTH], ['DARE', DARE], ['CHAIN', CHAIN], ...Object.entries(TOPICS)]) {
    assert.ok(list.every((x) => typeof x === 'string' && x.trim()), `${nameOf} có câu rỗng`);
    assert.equal(new Set(list).size, list.length, `${nameOf} có câu trùng`);
  }
  assert.ok(WHO.length >= 50 && TRUTH.length >= 50 && DARE.length >= 50 && Object.keys(TOPICS).length >= 20);
});

test('Bot đánh với bot: ván nào cũng kết thúc, không làm sai luật', () => {
  const runs = [['guess', 4, {}], ['guess', 3, { mode: 'bomb' }], ['memory', 3, { mode: '20' }], ['memory', 1, { mode: '36' }], ['oldmaid', 5, {}], ['gofish', 3, {}],
    ['bomb', 4, { mode: 'topic' }], ['bomb', 3, { mode: 'chain' }], ['whomost', 5, { rounds: 5 }], ['ships', 2, {}]];
  for (const [kind, n, opts] of runs) {
    for (const level of ['easy', 'medium', 'hard']) {
      for (let seed = 1; seed <= 8; seed++) {
        const rng = seeded(seed * 31 + n);
        let s = createGame({ seats: seats(n), kind, opts, rng });
        for (let k = 0; k < 3000 && s.phase === 'play'; k++) {
          const u = publicFor(s).waiting[0];
          const a = think(kind, privateFor(s, u).view, publicFor(s), u, level, rng);
          s = a ? submit(s, u, a, rng) : timeout(s, rng);
        }
        assert.equal(s.phase, 'over', `${kind} ${level} ${seed} không kết thúc`);
      }
    }
  }
  assert.ok(GAMES.twotruths.noBots && GAMES.truthdare.noBots);
});
