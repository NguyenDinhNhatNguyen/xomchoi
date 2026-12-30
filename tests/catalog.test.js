import test from 'node:test';
import assert from 'node:assert/strict';
import { GROUPS, HIDDEN, entry, roomGame, groupOf, seatsText } from '../js/games/catalog.js';
import { GAMES as FUN } from '../js/games/fun/engine.js';
import { GAMES as DECK } from '../js/games/deck/engine.js';
import { VARIANTS } from '../js/games/board/engine.js';
import { KINDS } from '../js/help.js';
import { SOLO } from '../js/games/solo/engine.js';

const every = ['wolf', 'liar', 'card', 'egg', ...Object.keys(VARIANTS), ...Object.keys(DECK), ...Object.keys(FUN), ...Object.keys(SOLO)];
const shown = GROUPS.flatMap((g) => g.games);

test('Trò nào cũng nằm đúng một nhóm, hoặc trong danh sách ẩn', () => {
  for (const id of every) assert.equal([...shown, ...HIDDEN].filter((x) => x === id).length, 1, id);
  assert.equal(shown.length + HIDDEN.length, every.length, 'không có mã lạ');
  assert.equal(GROUPS.length, 7);
});

test('Trò nào cũng có tên, số người, màn hình và hướng dẫn', () => {
  for (const id of shown) {
    const e = entry(id);
    assert.ok(e.name && e.min >= 1 && e.max >= e.min, id);
    assert.ok(['wolf', 'liar', 'card', 'egg', 'board', 'deck', 'fun', 'solo'].includes(e.screen), id);
    assert.ok(KINDS.includes(id), `${id} thiếu Cách chơi`);
  }
  assert.equal(new Set(shown.map((id) => entry(id).name)).size, shown.length, 'không có hai trò trùng tên');
  assert.equal(seatsText(entry('chess')), '2 người');
  assert.equal(groupOf('chess').name, 'Cờ hai người');
  assert.equal(entry('constructor'), null);
});

test('Phòng: trò vừa đổi được ưu tiên, phòng cũ vẫn mở được', () => {
  assert.equal(roomGame({ game: 'chess' }, null).id, 'chess');
  assert.equal(roomGame({ game: 'chess' }, { f: 'fun', kind: 'ludo' }).id, 'ludo');
  assert.equal(roomGame({ game: 'board' }, { f: 'board', kind: 'go' }).id, 'go');
  for (const [old, screen] of [['fun', 'fun'], ['words', 'fun'], ['bar', 'fun'], ['board', 'board'], ['deck', 'deck'], ['wolf', 'wolf']]) assert.equal(roomGame({ game: old }, null).screen, screen);
  assert.equal(roomGame({ game: 'nope' }, null), null);
});
