// Which sounds each game plays when its public state changes (plan: âm thanh và hiệu ứng).
import test from 'node:test';
import assert from 'node:assert/strict';
import { newLines, cardCues, eggCues, wolfCues, liarCues } from '../js/cues.js';

test('Dòng nhật ký mới: tìm đúng phần mới kể cả khi nhật ký bị cắt bớt đầu', () => {
  const a = { t: 'draw', uid: 'x' }, b = { t: 'play', uid: 'y' }, c = { t: 'draw', uid: 'x' };
  assert.deepEqual(newLines([a], [a, b]), [b]);
  assert.deepEqual(newLines([a, b], [b, c]), [c]);
  assert.deepEqual(newLines([a, b], [a, b]), []);
});

test('Lần đầu nhận dữ liệu hoặc sang ván mới thì không phát tiếng', () => {
  const p = { phase: 'turn', turn: 'me', lines: [{ t: 'play' }], round: 1 };
  assert.deepEqual(cardCues(null, p, 'me'), []);
  assert.deepEqual(eggCues({ ...p, round: 0, phase: 'lobby' }, p, 'me'), []);
});

test('Một Lá: đánh hoặc rút là card, bị bắt là alert, tới lượt mình là turn', () => {
  const prev = { phase: 'turn', turn: 'b', lines: [], round: 1 };
  assert.deepEqual(cardCues(prev, { ...prev, lines: [{ t: 'play', uid: 'b' }] }, 'me'), ['card']);
  assert.deepEqual(cardCues(prev, { ...prev, lines: [{ t: 'caught', uid: 'b' }] }, 'me'), ['alert']);
  assert.deepEqual(cardCues(prev, { ...prev, turn: 'me', lines: [{ t: 'draw', uid: 'b' }] }, 'me').sort(), ['card', 'turn']);
});

test('Một Lá: hết ván thì win hoặc lose, kể cả chế độ đồng đội', () => {
  const prev = { phase: 'turn', turn: 'b', lines: [], round: 1 };
  assert.deepEqual(cardCues(prev, { ...prev, phase: 'over', winner: 'me' }, 'me'), ['win']);
  assert.deepEqual(cardCues(prev, { ...prev, phase: 'over', winner: 'b' }, 'me'), ['lose']);
  assert.deepEqual(cardCues(prev, { ...prev, phase: 'over', winner: 'b', team: ['b', 'me'] }, 'me'), ['win']);
});

test('Ổ Trứng Rồng: Không! là alert, trứng nở là boom, được cứu là save, tới lượt khi pha là turn', () => {
  const prev = { phase: 'turn', turn: 'b', lines: [], round: 1 };
  assert.deepEqual(eggCues(prev, { ...prev, phase: 'stack', lines: [{ t: 'nope' }] }, 'me'), ['alert']);
  assert.deepEqual(eggCues(prev, { ...prev, lines: [{ t: 'boom' }] }, 'me'), ['boom']);
  assert.deepEqual(eggCues(prev, { ...prev, phase: 'bury', lines: [{ t: 'saved' }] }, 'me'), ['save']);
  assert.deepEqual(eggCues(prev, { ...prev, phase: 'bury', turn: 'me' }, 'me'), []);
  assert.deepEqual(eggCues(prev, { ...prev, turn: 'me' }, 'me'), ['turn']);
  assert.deepEqual(eggCues(prev, { ...prev, phase: 'over', winner: 'me' }, 'me'), ['win']);
});

test('Ma sói: sang đêm, sang ngày, có người chết, hết ván theo danh sách người thắng', () => {
  const day = { phase: 'discuss', n: 1, lines: [] }, night = { phase: 'night', n: 2, lines: [] };
  assert.deepEqual(wolfCues(day, night, 'me'), ['night']);
  assert.deepEqual(wolfCues(night, { ...day, n: 2, lines: [{ t: 'died', uid: 'b' }] }, 'me').sort(), ['boom', 'day']);
  assert.deepEqual(wolfCues(night, { ...night, phase: 'witch' }, 'me'), []);
  assert.deepEqual(wolfCues(day, { ...day, phase: 'over', won: ['me'] }, 'me'), ['win']);
  assert.deepEqual(wolfCues(day, { ...day, phase: 'over', won: ['b'] }, 'me'), ['lose']);
});

test('Kẻ nói dối: sang bỏ phiếu là turn, kết quả theo phe của mình', () => {
  const desc = { phase: 'describe', round: 1 };
  assert.deepEqual(liarCues(desc, { ...desc, phase: 'vote' }, 'me'), ['turn']);
  const vote = { phase: 'vote', round: 1 };
  assert.deepEqual(liarCues(vote, { ...vote, phase: 'result', result: { winner: 'liar', liar: 'me' } }, 'me'), ['win']);
  assert.deepEqual(liarCues(vote, { ...vote, phase: 'result', result: { winner: 'liar', liar: 'b' } }, 'me'), ['lose']);
  assert.deepEqual(liarCues(vote, { ...vote, phase: 'result', result: { winner: 'village', liar: 'b' } }, 'me'), ['win']);
});

import { boardCues, funCues } from '../js/cues.js';

test('Cờ: đi quân là card, ăn quân là boom, chiếu là alert, tới lượt mình là turn', () => {
  const prev = { phase: 'play', toMove: [1], seats: ['a', 'me'], lines: [], round: 1 };
  assert.deepEqual(boardCues(prev, { ...prev, lines: [{ t: 'move', side: 1 }] }, 'x'), ['card']);
  assert.deepEqual(boardCues(prev, { ...prev, lines: [{ t: 'move', cap: true }] }, 'x'), ['boom']);
  assert.deepEqual(boardCues(prev, { ...prev, lines: [{ t: 'move', check: true }] }, 'x'), ['alert']);
  const mine = { ...prev, toMove: [0] };
  assert.deepEqual(boardCues(mine, { ...prev, lines: [{ t: 'move' }] }, 'me').sort(), ['card', 'turn']);
});

test('Cờ: hết ván người chơi nghe thắng hoặc thua, người xem chỉ nghe tiếng đi quân', () => {
  const prev = { phase: 'play', toMove: [0], seats: ['a', 'me'], lines: [], round: 1 };
  const over = { ...prev, phase: 'over', toMove: [], lines: [{ t: 'move' }], result: { winner: 'me' } };
  assert.deepEqual(boardCues(prev, over, 'me'), ['win']);
  assert.deepEqual(boardCues(prev, over, 'a'), ['lose']);
  assert.deepEqual(boardCues(prev, over, 'x'), ['card']);
  assert.deepEqual(boardCues(prev, { ...over, result: { winner: null } }, 'me'), []);
});

test('Về sảnh thì không phát tiếng và không lỗi, với mọi game', () => {
  const lobby = { phase: 'lobby', round: 1 };
  const over = { phase: 'over', round: 1, lines: [], toMove: [], seats: ['a', 'b'], result: { winner: 'a' }, won: ['a'] };
  for (const f of [boardCues, cardCues, eggCues, wolfCues]) assert.deepEqual(f(over, lobby, 'a'), []);
});

test('Trò nhiều người: mỗi trò có tiếng riêng cho nước đi mới', () => {
  const base = { kind: 'ludo', phase: 'play', seats: ['me', 'b'], lines: [{ t: 'a' }], waiting: [] };
  const step = (kind) => funCues({ ...base, kind }, { ...base, kind, lines: [{ t: 'a' }, { t: 'b' }] }, 'me');
  assert.deepEqual(step('ludo'), ['dice']);
  assert.deepEqual(step('slap'), ['slap']);
  assert.deepEqual(step('bomb'), ['tick']);
  assert.deepEqual(step('loto'), ['bell']);
  assert.deepEqual(step('quiz'), ['card']);
});
