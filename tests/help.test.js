// Every game has a how-to-play guide (backlog: "Cách chơi").
import test from 'node:test';
import assert from 'node:assert/strict';
import { guide, familyOf, KINDS } from '../js/help.js';
import { VARIANTS } from '../js/games/board/engine.js';
import { GAMES as FUN } from '../js/games/fun/engine.js';
import { GAMES as DECK } from '../js/games/deck/engine.js';
import { TILE_KINDS } from '../js/games/fun/tiles.js';

const ALL = ['wolf', 'liar', 'card', 'egg', ...Object.keys(VARIANTS), ...Object.keys(FUN), ...Object.keys(DECK)];

test('Mọi trò có hướng dẫn với Mục tiêu, Một lượt, Thắng thua và ít nhất một phần nữa', () => {
  for (const k of ALL) {
    assert.ok(KINDS.includes(k), `thiếu hướng dẫn cho ${k}`);
    const g = guide(k), heads = g.sections.map(([x]) => x);
    assert.deepEqual(heads.slice(0, 3), ['Mục tiêu', 'Một lượt', 'Thắng thua'], k);
    assert.ok(g.sections.length >= 4, `${k} chỉ có ${g.sections.length} phần`);
    for (const [head, lines] of g.sections) {
      assert.ok(lines.length > 0, `${k}: phần ${head} trống`);
      for (const l of lines) assert.ok(typeof l === 'string' && l.length && !/[;—–]/.test(l), `${k}: "${l}"`);
    }
  }
});

test('Mỗi ô trên trang chủ liệt kê đủ các trò của nó', () => {
  const board = familyOf('board').map(([k]) => k);
  // every tile list in TILE_KINDS, plus the hidden list: each party game sits in exactly one of them
  const places = Object.keys(TILE_KINDS).map((t) => (t === 'hidden' ? TILE_KINDS.hidden : familyOf(t).map(([k]) => k)));
  for (const k of Object.keys(VARIANTS)) assert.ok(board.includes(k), k);
  for (const k of Object.keys(FUN)) assert.equal(places.filter((l) => l.includes(k)).length, 1, `${k} phải nằm ở đúng một ô`);
  assert.deepEqual(familyOf('deck').map(([k]) => k), Object.keys(DECK).filter((k) => !TILE_KINDS.hidden.includes(k)), 'Bài lá shows every deck game that is not hidden');
  assert.deepEqual(familyOf('wolf'), [['wolf', 'Ma sói']]);
  for (const [, label] of [...familyOf('board'), ...familyOf('fun'), ...familyOf('deck')]) assert.ok(label && !/^[a-z]+$/.test(label), label);
});

test('Ma sói liệt kê vai của cả ba phe', () => {
  const g = guide('wolf');
  for (const head of ['Vai phe Dân', 'Vai phe Sói', 'Vai phe riêng']) assert.ok(g.sections.find(([x]) => x === head)[1].length > 0, head);
});
