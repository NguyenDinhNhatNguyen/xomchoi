// Writes docs/cach-choi.md from js/help.js. Run: node tools/gen-guide.mjs
import { writeFileSync } from 'node:fs';
import { guide } from '../js/help.js';
import { GROUPS } from '../js/games/catalog.js';
let md = '# Cách chơi các trò\n\nBản đọc của nút Cách chơi trong game, sinh từ js/help.js.\n';
for (const { name, games } of GROUPS) {
  md += `\n# ${name}\n`;
  for (const k of games) {
    const g = guide(k);
    md += `\n## ${g.title}\n`;
    for (const [head, lines] of g.sections) md += `\n**${head}**\n` + lines.map((l) => '- ' + l).join('\n') + '\n';
  }
}
writeFileSync(new URL('../docs/cach-choi.md', import.meta.url), md);
console.log(md.split('\n').length, 'lines');
