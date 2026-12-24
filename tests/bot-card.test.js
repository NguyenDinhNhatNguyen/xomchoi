// Một Lá bots: only legal actions, always answer what the game waits on, games end.
import test from 'node:test';
import assert from 'node:assert/strict';
import { think } from '../js/games/card/bot.js';
import { createGame, submit, privateFor, publicFor } from '../js/games/card/engine.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);

// Who the game is waiting on right now (the player whose answer moves it on).
const waitingOn = (s) => (['color', 'target'].includes(s.phase) ? s.after.u : s.phase === 'rule' ? s.rule.uid : s.phase === 'ruleVote' ? null : s.turn);

function playOut(mode, seats, level, rng, rules = {}) {
  let s = createGame({ seats, mode, rng, rules, ext: ['classic', 'blitz', 'teams'].includes(mode) });
  let n = 0;
  while (s.phase !== 'over' && n++ < 4000) {
    const pub = publicFor(s);
    let acted = false;
    for (const u of s.active) {
      const a = think(privateFor(s, u), pub, u, level, rng);
      if (!a) continue;
      s = submit(s, u, a, rng); // throws on anything not allowed
      acted = true;
      break;
    }
    assert.ok(acted, `${mode}: game waits on ${waitingOn(s)} in phase ${s.phase} but no bot acts`);
  }
  return s;
}

test('bot Một Lá: mọi chế độ, mọi mức, ván nào cũng kết thúc và bot không làm gì trái luật', () => {
  const rng = seeded(7);
  const modes = [['classic', 4], ['blitz', 3], ['allwild', 4], ['teams', 4], ['mercy', 5], ['flip', 4]];
  for (const [mode, n] of modes) for (const level of ['easy', 'medium', 'hard']) for (let k = 0; k < 4; k++) {
    const seats = Array.from({ length: n }, (_, i) => `bot_${i}`);
    const s = playOut(mode, seats, level, rng, { L6: true, L7: true, L10: true });
    assert.equal(s.phase, 'over', `${mode} ${level} did not end`);
  }
});

test('bot Một Lá: chọn màu mình có nhiều nhất khi đánh lá đổi màu', () => {
  const priv = { hand: [{ id: 'a', color: 'r', v: '1' }, { id: 'b', color: 'g', v: '2' }, { id: 'c', color: 'g', v: '5' }], playable: [], can: { color: true }, colors: ['r', 'y', 'g', 'b'], mine: true };
  const pub = { phase: 'color', active: ['bot_0', 'x'], counts: { bot_0: 3, x: 5 }, step: 1 };
  assert.deepEqual(think(priv, pub, 'bot_0', 'medium'), { kind: 'color', color: 'g' });
});

test('bot Một Lá: mức khó bắt người quên hô, không tới lượt thì không đánh', () => {
  const priv = { hand: [{ id: 'a', color: 'r', v: '1' }], playable: [], can: {}, colors: ['r'], mine: false };
  const pub = { phase: 'turn', active: ['bot_0', 'x'], counts: { bot_0: 1, x: 1 }, unsafe: 'x', step: 2 };
  assert.deepEqual(think(priv, pub, 'bot_0', 'hard'), { kind: 'catch', target: 'x' });
  assert.equal(think(priv, pub, 'bot_0', 'medium'), null);
});
