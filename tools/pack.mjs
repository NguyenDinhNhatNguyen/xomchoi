// Copy the files to publish into dang-web/lan-1, lan-2... GitHub's web upload takes at most 100 files at a time.
// Run after pasting the Firebase config: npm run pack
import { cpSync, readdirSync, rmSync } from 'node:fs';
import { firebaseConfig } from '../js/config.js';

if (!firebaseConfig?.databaseURL) { console.error('Chưa dán cấu hình Firebase vào js/config.js, hoặc thiếu databaseURL.'); process.exit(1); }
const files = ['index.html', 'icon.svg', '.nojekyll', ...['css', 'js'].flatMap((d) =>
  readdirSync(d, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => `${e.parentPath}/${e.name}`.replaceAll('\\', '/')))];
rmSync('dang-web', { recursive: true, force: true });
const MAX = 90;
files.forEach((f, i) => cpSync(f, `dang-web/lan-${Math.floor(i / MAX) + 1}/${f}`));
console.log(`${files.length} file, chia thành ${Math.ceil(files.length / MAX)} phần trong thư mục dang-web`);
