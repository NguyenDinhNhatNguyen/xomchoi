// Every module js/app.js needs before the first screen, written into index.html so the browser fetches them all at once
// instead of finding them level by level. Run after adding or removing a file: node tools/gen-preload.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { posix } from 'node:path';
import { pathToFileURL } from 'node:url';

export function modules(from = 'js/app.js') {
  const seen = new Set();
  const walk = (f) => {
    if (seen.has(f)) return;
    seen.add(f);
    for (const [, p] of readFileSync(f, 'utf8').matchAll(/^(?:import|export)\s[^'"]*?from\s+'(\.[^']+)'|^import\s+'(\.[^']+)'/gm).map((m) => [m[0], m[1] ?? m[2]])) walk(posix.join(posix.dirname(f), p));
  };
  walk(from);
  return [...seen].slice(1).sort();
}
export const block = () => `<!-- preload -->\n${modules().map((f) => `  <link rel="modulepreload" href="${f}">`).join('\n')}\n  <!-- /preload -->`;
export const place = (html) => html.replace(/<!-- preload -->[\s\S]*<!-- \/preload -->/, block);
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) { const h = readFileSync('index.html', 'utf8').replaceAll('\r\n', '\n'); writeFileSync('index.html', place(h)); console.log(`${modules().length} modules`); }
