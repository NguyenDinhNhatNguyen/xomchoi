// Rules from the approved plan: one liar gets a slightly different word,
// everyone describes, everyone votes; tie or wrong pick means the liar wins.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, privateFor, castVote, allVoted, tally, MIN_PLAYERS, MAX_PLAYERS } from '../js/games/liar/liar.js';
import { PAIRS } from '../js/games/liar/words.js';

function seeded(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const ids = (n) => Array.from({ length: n }, (_, i) => 'p' + i);

test('player count limits', () => {
  assert.throws(() => createGame({ players: ids(MIN_PLAYERS - 1), rng: seeded(1) }));
  assert.throws(() => createGame({ players: ids(MAX_PLAYERS + 1), rng: seeded(1) }));
  assert.doesNotThrow(() => createGame({ players: ids(MIN_PLAYERS), rng: seeded(1) }));
  assert.doesNotThrow(() => createGame({ players: ids(MAX_PLAYERS), rng: seeded(1) }));
});

test('exactly one liar with a different word, everyone else shares one word', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const players = ids(6);
    const g = createGame({ players, rng: seeded(seed) });
    const words = players.map((p) => privateFor(g, p).word);
    const liarWord = privateFor(g, g.liar).word;
    assert.ok(players.includes(g.liar));
    assert.equal(words.filter((w) => w === liarWord).length, 1);
    const others = players.filter((p) => p !== g.liar).map((p) => privateFor(g, p).word);
    assert.equal(new Set(others).size, 1);
    assert.notEqual(others[0], liarWord);
  }
});

test('speaking order is a permutation of the players', () => {
  const players = ids(8);
  const g = createGame({ players, rng: seeded(7) });
  assert.deepEqual([...g.order].sort(), [...players].sort());
});

test('vote validation and changing a vote', () => {
  const g0 = createGame({ players: ids(4), rng: seeded(3) });
  assert.throws(() => castVote(g0, 'zz', 'p1'));
  assert.throws(() => castVote(g0, 'p0', 'zz'));
  assert.throws(() => castVote(g0, 'p0', 'p0'));
  let g = castVote(g0, 'p0', 'p1');
  g = castVote(g, 'p0', 'p2');
  assert.equal(g.votes.p0, 'p2');
  assert.equal(Object.keys(g0.votes).length, 0, 'castVote must not mutate');
  assert.equal(allVoted(g), false);
  for (const v of ['p1', 'p2', 'p3']) g = castVote(g, v, 'p0');
  assert.equal(allVoted(g), true);
});

function gameWithLiar(liar) {
  const g = createGame({ players: ids(5), rng: seeded(11) });
  return { ...g, liar };
}

test('majority on the liar: villagers win', () => {
  let g = gameWithLiar('p4');
  for (const v of ['p0', 'p1', 'p2']) g = castVote(g, v, 'p4');
  g = castVote(g, 'p4', 'p0');
  const r = tally(g);
  assert.equal(r.accused, 'p4');
  assert.equal(r.winner, 'villagers');
});

test('majority on an innocent: liar wins', () => {
  let g = gameWithLiar('p4');
  for (const v of ['p1', 'p2', 'p4']) g = castVote(g, v, 'p0');
  const r = tally(g);
  assert.equal(r.accused, 'p0');
  assert.equal(r.winner, 'liar');
});

test('tie or no votes: liar wins, nobody accused', () => {
  let g = gameWithLiar('p4');
  g = castVote(g, 'p0', 'p4');
  g = castVote(g, 'p1', 'p2');
  assert.deepEqual([tally(g).accused, tally(g).winner], [null, 'liar']);
  assert.deepEqual([tally(gameWithLiar('p4')).accused, tally(gameWithLiar('p4')).winner], [null, 'liar']);
});

test('word list: at least 200 clean, distinct pairs', () => {
  assert.ok(PAIRS.length >= 200, `only ${PAIRS.length} pairs`);
  const keys = new Set();
  for (const [a, b] of PAIRS) {
    assert.ok(a.trim() && b.trim() && a === a.trim() && b === b.trim());
    assert.notEqual(a.toLowerCase(), b.toLowerCase());
    const k = [a, b].map((w) => w.toLowerCase()).sort().join('|');
    assert.ok(!keys.has(k), 'duplicate pair ' + k);
    keys.add(k);
  }
});

// GD1-GD4 in docs/spy-rules.md
import { MODES, guessWord, parsePairs } from '../js/games/liar/liar.js';

test('GD1: kiểu mặc định vẫn là gián điệp nhận từ hơi khác', () => {
  assert.equal(MODES[0][0], 'odd');
  const g = createGame({ players: ids(5), rng: seeded(3) });
  assert.ok(privateFor(g, g.liar).word && privateFor(g, g.liar).word !== privateFor(g, g.players.find((p) => p !== g.liar)).word);
});

test('GD2: kiểu không có từ thì gián điệp biết mình là gián điệp', () => {
  const g = createGame({ players: ids(5), rng: seeded(3), mode: 'blank' });
  assert.deepEqual(privateFor(g, g.liar), { word: null, spy: true });
  for (const p of g.players.filter((x) => x !== g.liar)) assert.equal(privateFor(g, p).word, g.common);
});

test('GD3: gián điệp bị bầu trúng được đoán từ chung, đúng thì vẫn thắng', () => {
  let g = createGame({ players: ids(4), rng: seeded(5), mode: 'blank', pairs: [['Phở bò', 'x']] });
  for (const p of g.players.filter((x) => x !== g.liar)) g = castVote(g, p, g.liar);
  g = castVote(g, g.liar, g.players.find((x) => x !== g.liar));
  const t = tally(g);
  assert.equal(t.accused, g.liar);
  assert.equal(t.winner, 'guess', 'chờ gián điệp đoán');
  assert.equal(guessWord(g, '  pho BO ').winner, 'liar', 'không phân biệt dấu, hoa thường, khoảng trắng');
  assert.equal(guessWord(g, 'bún bò').winner, 'villagers');
});

test('GD4: bộ từ tự gõ, mỗi dòng một cặp', () => {
  assert.deepEqual(parsePairs('Hà Nội phố / Sài Gòn mưa\n\n  Bài A|Bài B  \nchỉ một từ'), [['Hà Nội phố', 'Sài Gòn mưa'], ['Bài A', 'Bài B'], ['chỉ một từ', 'chỉ một từ']]);
  assert.deepEqual(parsePairs('x'.repeat(41) + ' / y'), [], 'từ dài quá 40 ký tự bị bỏ');
  const g = createGame({ players: ids(4), rng: seeded(1), pairs: parsePairs('Mèo / Hổ') });
  assert.deepEqual([g.common, g.odd].sort(), ['Hổ', 'Mèo']);
});

// GD5-GD9 in docs/spy-rules.md
import { eliminate } from '../js/games/liar/liar.js';
const voteAll = (g, target) => { for (const p of g.alive.filter((x) => x !== target)) g = castVote(g, p, target); return castVote(g, target, g.alive.find((x) => x !== target)); };

test('GD5: kiểu Mũ trắng có 1 gián điệp có từ khác và 1 Mũ trắng không có từ, cần từ 5 người', () => {
  assert.throws(() => createGame({ players: ids(4), rng: seeded(2), mode: 'white' }), /5/);
  const g = createGame({ players: ids(6), rng: seeded(2), mode: 'white' });
  assert.notEqual(g.white, g.liar);
  assert.deepEqual(privateFor(g, g.white), { word: null, white: true });
  assert.ok(privateFor(g, g.liar).word && privateFor(g, g.liar).word !== g.common);
  assert.equal(privateFor(g, g.players.find((p) => p !== g.liar && p !== g.white)).word, g.common);
});

test('GD6: người bị loại lật vai, không bầu nữa; hòa phiếu thì không ai bị loại', () => {
  let g = createGame({ players: ids(6), rng: seeded(4), mode: 'white' });
  const vil = g.players.find((p) => p !== g.liar && p !== g.white);
  g = eliminate(voteAll(g, vil));
  assert.equal(g.winner, undefined);
  assert.ok(!g.alive.includes(vil));
  assert.equal(g.lastOut.uid, vil);
  assert.equal(g.lastOut.role, 'villager');
  assert.deepEqual(g.votes, {}, 'vòng mới');
  assert.throws(() => castVote(g, vil, g.alive[0]));
  const [a, b, c, d, e] = g.alive;
  let t = castVote(castVote(castVote(castVote(g, a, b), b, a), c, a), d, b);
  t = castVote(t, e, c);
  t = eliminate(t);
  assert.equal(t.alive.length, 5, 'hòa thì không ai bị loại');
  assert.equal(t.lastOut, null);
});

test('GD7: Mũ trắng bị loại được đoán, đúng thì thắng một mình, sai thì chơi tiếp', () => {
  let g = createGame({ players: ids(6), rng: seeded(4), mode: 'white', pairs: [['Phở bò', 'Bún bò']] });
  g = eliminate(voteAll(g, g.white));
  assert.equal(g.pendingGuess, g.white);
  assert.equal(guessWord(g, 'pho  bo').winner, 'white');
  const wrong = guessWord(g, 'bún');
  assert.equal(wrong.winner, undefined);
  assert.equal(wrong.pendingGuess, null);
  assert.ok(!wrong.alive.includes(g.white));
});

test('GD8-GD9: loại hết hai vai ẩn thì dân thắng, vai ẩn bằng số dân thì vai ẩn thắng', () => {
  let g = createGame({ players: ids(5), rng: seeded(6), mode: 'white', pairs: [['Mèo', 'Hổ']] });
  g = guessWord(eliminate(voteAll(g, g.white)), 'sai');
  g = eliminate(voteAll(g, g.liar));
  assert.equal(g.winner, 'villagers');
  let h = createGame({ players: ids(5), rng: seeded(6), mode: 'white' });
  const vils = h.players.filter((p) => p !== h.liar && p !== h.white);
  assert.equal(h.winner, undefined, '2 vai ẩn, 3 dân: chưa hết');
  h = eliminate(voteAll(h, vils[0]));
  assert.equal(h.winner, 'both', '2 vai ẩn, 2 dân: vai ẩn thắng');
});

// GD10, VD7, ML9
import { ADULT_PAIRS, ADULT_DRAW, ADULT_CODEWORDS } from '../js/games/adultwords.js';
import * as drawGame from '../js/games/fun/draw.js';
import * as codesGame from '../js/games/fun/codes.js';
import { DRAW, CODEWORDS } from '../js/games/fun/wordbank.js';

test('GD10, VD7, ML9: bộ từ người lớn chỉ dùng khi chủ phòng bật', () => {
  const keys = new Set();
  for (const [a, b] of ADULT_PAIRS) { assert.notEqual(a.toLowerCase(), b.toLowerCase()); const k = [a, b].sort().join('|'); assert.ok(!keys.has(k), k); keys.add(k); }
  assert.ok(ADULT_PAIRS.length >= 50 && ADULT_DRAW.length >= 40 && ADULT_CODEWORDS.length >= 25);
  assert.equal(new Set(ADULT_CODEWORDS).size, ADULT_CODEWORDS.length, 'Mật lệnh không trùng chữ');
  const seats = ['a', 'b', 'c', 'd'];
  assert.ok(drawGame.create(seats, {}, seeded(1)).words.every((w) => DRAW.includes(w)));
  assert.ok(drawGame.create(seats, { rules: { adult: true } }, seeded(1)).words.every((w) => ADULT_DRAW.includes(w)));
  assert.ok(codesGame.create(seats, {}, seeded(1)).words.every((w) => CODEWORDS.includes(w)));
  assert.ok(codesGame.create(seats, { rules: { adult: true } }, seeded(1)).words.every((w) => ADULT_CODEWORDS.includes(w)));
});

// ---- GD15: clocks ----
import { phaseSeconds } from '../js/games/liar/liar.js';
test('GD15: giờ tả tính theo số người còn chơi, giờ bầu cố định, 0 là không giới hạn', () => {
  const t = { say: 30, vote: 60 };
  assert.equal(phaseSeconds(t, 'describe', 5), 150);
  assert.equal(phaseSeconds(t, 'vote', 5), 60);
  assert.equal(phaseSeconds(t, 'guess', 5), 60);
  assert.equal(phaseSeconds({ say: 0, vote: 0 }, 'describe', 5), 0);
  assert.equal(phaseSeconds(t, 'result', 5), 0);
  assert.equal(phaseSeconds(undefined, 'vote', 5), 0, 'ván cũ chưa có giờ thì không giới hạn');
});
test('GD15: hết giờ đoán thì coi như đoán sai', () => {
  const g = createGame({ players: ['a', 'b', 'c', 'd'], mode: 'blank', rng: () => 0.3 });
  assert.equal(guessWord(g, '').winner, 'villagers');
});
