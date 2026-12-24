// Cờ đam, rules D1-D8 in docs/board-rules.md. Cell i = row * N + col, pieces stand on dark squares only.
// N is 8, or 10 in the international mode (D8). g.style 'english' (D7): men capture forward only, kings move one square.
// A move key is the path "r,c-r,c-..." so a multi-capture is one move.
import { cellName } from './coords.js';
export const id = 'draughts';
export const name = 'Cờ đam';
export const SIDES = ['Trắng', 'Đen'];
const DRAW_PLIES = 60; // D6 (mình tự quyết)
// shortcut: module-wide board size set by use() at each exported entry; fine while calls are synchronous.
let N = 8;
const use = (g) => { N = Math.round(Math.sqrt(g.cells.length)); };
const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const at = (r, c) => (r < 0 || c < 0 || r >= N || c >= N ? -1 : r * N + c);
const rc = (i) => [Math.floor(i / N), i % N];
const tag = (i) => rc(i).join(',');
const fwd = (side) => (side === 0 ? -1 : 1); // white starts at the bottom and moves up

export const MODES = [['standard', 'Vua đi xa, ăn lùi được (8x8)'], ['english', 'Kiểu Anh-Mỹ: vua đi 1 ô (8x8)'], ['intl', 'Quốc tế 10x10']];
export function create(opts) {
  const mode = opts?.mode;
  N = mode === 'intl' ? 10 : 8;
  const rows = mode === 'intl' ? 4 : 3;
  const cells = Array(N * N).fill(null);
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if ((r + c) % 2 === 0) continue;
    if (r < rows) cells[at(r, c)] = { p: 'M', s: 1 };
    if (r >= N - rows) cells[at(r, c)] = { p: 'M', s: 0 };
  }
  const g = { cells, turn: 0, quiet: 0, last: null };
  if (mode === 'english') g.style = 'english'; // D7
  if (mode === 'intl') g.maxTake = true; // D8
  return g;
}

// D3: every capture path from one piece; captured pieces stay on the board until the move ends, so none is jumped twice.
function captures(g, from, side) {
  const king = g.cells[from].p === 'K', out = [];
  const fly = king && g.style !== 'english'; // D7: English kings move one square
  const dirs = king || g.style !== 'english' ? DIAG : DIAG.filter(([dr]) => dr === fwd(side)); // D7: men capture forward only
  const walk = (pos, path, taken) => {
    let more = false;
    for (const [dr, dc] of dirs) {
      let [r, c] = rc(pos);
      r += dr; c += dc;
      if (fly) while (at(r, c) >= 0 && (g.cells[at(r, c)] == null || at(r, c) === from)) { r += dr; c += dc; }
      const hit = at(r, c);
      if (hit < 0 || !g.cells[hit] || g.cells[hit].s === side || taken.includes(hit)) continue;
      r += dr; c += dc;
      while (at(r, c) >= 0 && (g.cells[at(r, c)] == null || at(r, c) === from)) {
        more = true;
        walk(at(r, c), [...path, at(r, c)], [...taken, hit]);
        if (!fly) break;
        r += dr; c += dc;
      }
    }
    if (!more && taken.length) out.push({ path, taken });
  };
  walk(from, [from], []);
  return out;
}

export const toMove = (g) => (end(g) ? [] : [g.turn]);

export function moves(g, side) {
  use(g);
  if (g.turn !== side || g.quiet >= DRAW_PLIES) return [];
  const mine = g.cells.map((c, i) => (c?.s === side ? i : -1)).filter((i) => i >= 0);
  const caps = mine.flatMap((i) => captures(g, i, side));
  const mk = (path, taken) => ({ key: path.map(tag).join('-'), from: path[0], to: path.at(-1), cap: taken.length > 0, label: path.map((i) => cellName(i, N, N)).join(' → '), taken });
  if (caps.length) { // D3: a capture is compulsory
    const most = Math.max(...caps.map((x) => x.taken.length));
    return caps.filter((x) => !g.maxTake || x.taken.length === most).map((x) => mk(x.path, x.taken)); // D8: take the most
  }
  const out = [];
  for (const i of mine) {
    const king = g.cells[i].p === 'K';
    for (const [dr, dc] of DIAG) {
      if (!king && dr !== fwd(side)) continue; // D2: men step forward only
      let [r, c] = rc(i);
      for (;;) {
        r += dr; c += dc;
        if (at(r, c) < 0 || g.cells[at(r, c)]) break;
        out.push(mk([i, at(r, c)], []));
        if (!king || g.style === 'english') break;
      }
    }
  }
  return out;
}

export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key); // also sets N
  if (!m) throw new Error('Nước đi không hợp lệ');
  const s = { ...g, cells: [...g.cells] };
  const piece = { ...s.cells[m.from] };
  s.cells[m.from] = null;
  for (const t of m.taken) s.cells[t] = null;
  if (rc(m.to)[0] === (side === 0 ? 0 : N - 1)) piece.p = 'K'; // D4
  s.cells[m.to] = piece;
  s.turn = 1 - side;
  s.quiet = m.taken.length ? 0 : g.quiet + 1;
  s.last = { from: m.from, to: m.to };
  return { g: s, cap: m.taken.length > 0, check: false, text: `${SIDES[side]} ${m.label}${m.taken.length ? ` ăn ${m.taken.length}` : ''}` };
}

export function end(g) {
  use(g);
  if (g.quiet >= DRAW_PLIES) return { winner: null, reason: 'quiet' };
  if (!moves(g, g.turn).length) return { winner: 1 - g.turn, reason: 'nomoves' }; // D5
  return null;
}

export function view(g) {
  use(g);
  const note = g.style === 'english' ? 'Bắt buộc ăn khi ăn được, quân thường chỉ ăn chéo lên. Quân về cuối bàn thì thành vua (♛), vua đi và ăn từng ô một.'
    : `Bắt buộc ăn khi ăn được${g.maxTake ? ', và phải chọn cách ăn được nhiều quân nhất' : ''}. Quân về cuối bàn thì thành vua (♛), đi chéo xa bao nhiêu cũng được.`;
  return { w: N, h: N, grid: 'draughts', cells: g.cells.map((c) => (c ? { t: c.p === 'K' ? '♛' : '', s: c.s } : null)), last: g.last, note };
}
