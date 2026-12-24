// The host's screen loads a saved game when it opens. On a slow network that answer can come after the host
// already pressed Bắt đầu, so it may only fill an empty slot, never replace the game that just started.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

test('Ván cũ tải về trễ không được đè lên ván vừa bắt đầu', () => {
  let n = 0;
  for (const d of readdirSync('js/games')) {
    const p = `js/games/${d}/ui.js`;
    if (!existsSync(p)) continue;
    const load = readFileSync(p, 'utf8').match(/hostState`\)\.then\(\((\w+)\) => \{(.*?)\}\)/);
    assert.ok(load, p);
    let game = 'new game'; // run the screen's own handler with a late, empty answer
    game = new Function('game', 'parse', load[1], `${load[2]}; return game;`)(game, () => null, null);
    assert.equal(game, 'new game', p);
    n++;
  }
  assert.equal(n, 7);
});
