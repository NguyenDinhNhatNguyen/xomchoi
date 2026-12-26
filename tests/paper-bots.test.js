// Bots on the pen-and-paper games: every game ends, every move is legal.
import test from 'node:test';
import assert from 'node:assert/strict';
import { VARIANTS, createGame, submit } from '../js/games/board/engine.js';
import { think } from '../js/games/board/bot.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
for (const kind of ['superxo', 'order', 'callrow', 'dandelion', 'knights', 'chain', 'grapes', 'sticks', 'blackhole', 'triangle', 'bridges', 'lasso']) test(`bot đấu bot: ${VARIANTS[kind].name}`, () => {
  for (const mode of (VARIANTS[kind].MODES ?? [['standard']]).map((m) => m[0])) for (const level of ['easy', 'medium', 'hard']) {
    const rng = seeded(level.length + 3); let s = createGame({ seats: ['a', 'b'], kind, opts: { mode }, rng }), k = 0;
    for (; k < 300 && s.phase === 'play'; k++) { const side = VARIANTS[kind].toMove(s.g)[0]; s = submit(s, s.seats[side], think(s, side, level, rng, 15), 0, rng); }
    assert.equal(s.phase, 'over', `${kind} ${mode} ${level}`);
  }
});
