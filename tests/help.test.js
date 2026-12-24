// Every game has a how-to-play guide (backlog: "Cách chơi").
import test from 'node:test';
import { groupOf } from '../js/games/catalog.js';
import assert from 'node:assert/strict';
import { guide, familyOf, KINDS } from '../js/help.js';
import { VARIANTS } from '../js/games/board/engine.js';
import { GAMES as FUN } from '../js/games/fun/engine.js';
import { GAMES as DECK } from '../js/games/deck/engine.js';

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

test('Hộp Cách chơi liệt kê các trò cùng nhóm', () => {
  assert.deepEqual(familyOf('ice').map(([k]) => k), groupOf('ice').games);
  assert.ok(familyOf('wolf').some(([k, label]) => k === 'liar' && label === 'Ai là gián điệp'));
  assert.deepEqual(familyOf('cheat'), [['cheat', 'Ăn gian nói dối']], 'trò đang ẩn chỉ có chính nó');
});

test('Ma sói liệt kê vai của cả ba phe', () => {
  const g = guide('wolf');
  for (const head of ['Vai phe Dân', 'Vai phe Sói', 'Vai phe riêng']) assert.ok(g.sections.find(([x]) => x === head)[1].length > 0, head);
});
