// Writes docs/cach-choi.md from js/help.js. Run: node tools/gen-guide.mjs
import { writeFileSync } from 'node:fs';
import { guide, familyOf } from '../js/help.js';
const TILES = [['wolf', 'Ma sói'], ['liar', 'Kẻ nói dối'], ['card', 'Một Lá'], ['egg', 'Ổ Trứng Rồng'], ['board', 'Cờ'], ['fun', 'Góc Tiệc'], ['words', 'Đoán chữ'], ['bar', 'Quán Nói Dối'], ['deck', 'Bài lá']];
let md = '# Cách chơi các trò\n\nBản đọc của nút Cách chơi trong game, sinh từ js/help.js.\n';
for (const [tile, label] of TILES) {
  md += `\n# Ô ${label}\n`;
  for (const [k] of familyOf(tile)) {
    const g = guide(k);
    md += `\n## ${g.title}\n`;
    for (const [head, lines] of g.sections) md += `\n**${head}**\n` + lines.map((l) => '- ' + l).join('\n') + '\n';
  }
}
writeFileSync(new URL('../docs/cach-choi.md', import.meta.url), md);
console.log(md.split('\n').length, 'lines');
