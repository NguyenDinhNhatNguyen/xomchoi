// index.html lists every module the first screen needs; a missing one would load late, a wrong one would be a 404.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { modules } from '../tools/gen-preload.mjs';

test('Danh sách tải trước trong index.html khớp với mã nguồn (chạy node tools/gen-preload.mjs nếu lệch)', () => {
  const listed = [...readFileSync('index.html', 'utf8').matchAll(/modulepreload" href="(js[^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(listed, modules());
  for (const f of listed) assert.ok(existsSync(f), f);
});
