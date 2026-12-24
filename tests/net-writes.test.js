// Firebase drops empty arrays/objects, refuses undefined, and our rules only take text in inbox.
// So every game must send its state and moves as JSON text (local test mode hides mistakes here).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

test('Mọi game gửi trạng thái và nước đi lên Firebase dưới dạng chữ JSON', () => {
  const bad = [];
  for (const f of readdirSync('js/games', { recursive: true }).filter((x) => String(x).endsWith('.js'))) {
    const src = readFileSync(`js/games/${f}`, 'utf8');
    for (const m of src.matchAll(/net\.set\(`\$\{base\}\/(inbox|public|private|hostState)[^`]*`,\s*([^\n]*(?:\n[^\n]*)?)/g)) {
      if (!m[2].includes('JSON.stringify')) bad.push(`${f}: ${m[0].split('\n')[0].slice(0, 90)}`);
    }
  }
  assert.deepEqual(bad, []);
});
