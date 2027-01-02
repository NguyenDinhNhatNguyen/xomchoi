import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../js/games/board/dongson.js';
const row = (at) => Array.from({ length: 9 }, (_, y) => Array.from({ length: 9 }, (_, x) => at[`${x},${y}`] ?? '1').join(''));
test('DS15: Sính lễ bên Thủy là cá, bên Sơn là thú, cách đi như nhau', () => {
  for (const [s, n, text] of [[0, 'N', /^Cá Ngựa c5 →/], [1, 'n', /^Ngựa chín hồng mao c5 →/]]) {
    const g = D.parse(row({ '4,8': 'T', '3,0': 't', '2,4': n }), s), m = D.moves(g, s).filter((x) => x.from === 38);
    assert.equal(m.length, 8); assert.match(D.apply(g, s, m[0].key).text, text);
  }
  for (const [s, v, name, other] of [[0, 'V', 'Cá Voi', 'Gà chín cựa'], [1, 'v', 'Voi chín ngà', 'Cá Gà']]) { // what is taken keeps its own side's name
    const p = D.parse(row({ '4,8': 'T', '3,0': 't', '1,4': v, '2,5': s ? 'G' : 'g' }), s);
    assert.equal(D.apply(p, s, '37-47').text, `${name} b5 → c4, ăn ${other}`);
  }
  const up = D.parse(row({ '4,8': 'T', '3,0': 't', '8,1': 'B' }));
  assert.deepEqual(D.moves(up, 0).filter((m) => m.promo).map((m) => m.label), ['Đổi thành Cá Voi', 'Đổi thành Cá Ngựa', 'Đổi thành Cá Gà']);
});
