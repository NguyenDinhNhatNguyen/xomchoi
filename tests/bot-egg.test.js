// Ổ Trứng Rồng bots: only legal actions, always answer what the game waits on, games end.
import test from 'node:test';
import assert from 'node:assert/strict';
import { think } from '../js/games/egg/bot.js';
import { createGame, submit, resolve, privateFor, publicFor } from '../js/games/egg/engine.js';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const SETS = [{}, { ext1: true }, { ext1: true, ext2: true, ext3: true }, { ext1: true, zombie: true, gve: true, own: true }, { mode: 'party', ext1: true, ext2: true, ext3: true, zombie: true, gve: true, own: true }];

test('bot Ổ Trứng Rồng: mọi bộ lá, mọi mức, ván nào cũng kết thúc và bot không làm gì trái luật', () => {
  const rng = seeded(5);
  for (const set of SETS) for (const level of ['easy', 'medium', 'hard']) for (let k = 0; k < 6; k++) {
    const seats = Array.from({ length: set.mode === 'party' ? 7 : 4 }, (_, i) => `bot_${i}`);
    let s = createGame({ seats, rng, ...set });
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
      if (acted) continue;
      assert.equal(s.phase, 'stack', `waiting in phase ${s.phase} on ${s.turn} but no bot acts`);
      s = resolve(s, rng); // the 3-second Không! window ran out
    }
    assert.equal(s.phase, 'over', `${JSON.stringify(set)} ${level} did not end`);
  }
});

test('bot Ổ Trứng Rồng: thấy trứng ở đầu chồng rút thì né thay vì rút', () => {
  const priv = { hand: [{ id: 'a', v: 'skip' }, { id: 'b', v: 'pet1' }], peek: [{ id: 'e', v: 'egg' }], revive: [], can: { play: ['skip'], draw: true } };
  const pub = { phase: 'turn', active: ['bot_0', 'x'], counts: { bot_0: 2, x: 5 }, drawCount: 10, left: 1, dir: 1, step: 3 };
  assert.deepEqual(think(priv, pub, 'bot_0', 'easy'), { kind: 'play', ids: ['a'] });
});

test('bot Ổ Trứng Rồng: hô Không! khi bị nhắm tới, không chặn lá của chính mình đang có hiệu lực', () => {
  const priv = { hand: [{ id: 'n', v: 'nope' }], peek: null, revive: [], can: { play: [], nope: true } };
  const pub = { phase: 'stack', active: ['bot_0', 'x'], counts: { bot_0: 1, x: 5 }, drawCount: 10, dir: 1, step: 4, stack: { kind: 'favor', by: 'x', target: 'bot_0', nopes: 0 } };
  assert.deepEqual(think(priv, pub, 'bot_0', 'medium'), { kind: 'nope', id: 'n' });
  assert.equal(think(priv, { ...pub, stack: { ...pub.stack, by: 'bot_0', target: 'x' } }, 'bot_0', 'medium'), null);
});
