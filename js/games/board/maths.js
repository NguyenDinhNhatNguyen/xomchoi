// Cờ Toán Việt Nam (Vũ Văn Bảy), rules CT1-CT10 in docs/board-rules.md. i = y * 9 + x, y = 0 is side 1's back row. Side 0 (bottom) moves first.
import { cellName } from './coords.js';
export const id = 'maths', name = 'Cờ Toán Việt Nam', SIDES = ['Đỏ', 'Xanh'];
export const MODES = [['full', 'Bắt quân 0 của đối thủ'], ['p10', 'Thêm cách thắng: ăn đủ 10 điểm trước'], ['p15', 'Thêm cách thắng: ăn đủ 15 điểm trước'], ['p20', 'Thêm cách thắng: ăn đủ 20 điểm trước']];
export const RULES = [['units', 'Kết quả từ 10 trở lên thì lấy hàng đơn vị (bỏ tick thì không dùng được)', true], ['rem', 'Phép chia lấy được cả số dư', true], ['small', 'Số nhỏ chia số lớn cũng được, lấy số dư', false]];
export const W = 9, H = 11, LIMIT = 300;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H, at = (i) => cellName(i, W, H);
const posKey = (g) => g.turn + g.cells.map((c) => (c ? (c.s ? 'abcdefghij' : 'ABCDEFGHIJ')[c.n] : '.')).join('');

// Rows from the top: A-J are 0-9 of side 0, a-j of side 1, digits are empty squares.
export function parse(rows, turn = 0, rules = {}) {
  const cells = rows.flatMap((row) => [...row].flatMap((ch) => (/\d/.test(ch) ? Array(+ch).fill(null) : [{ s: ch < 'a' ? 0 : 1, n: ch.toLowerCase().charCodeAt(0) - 97 }])));
  if (cells.length !== W * H) throw new Error('bad position');
  const g = { cells, turn, got: [0, 0], goal: 0, ply: 0, last: null, hist: [], ...Object.fromEntries(RULES.map(([k, , d]) => [k, !!(rules[k] ?? d)])) };
  g.hist.push(posKey(g));
  return g;
}
// CT2: 1 to 9 from left to right as each player sees them, 0 in front of the 5.
export const create = (opts = {}) => ({ ...parse(['jihgfedcb', '4a4', '9', '9', '9', '9', '9', '9', '9', '4A4', 'BCDEFGHIJ'], 0, opts.rules), goal: Number(/^p(\d+)$/.exec(opts.mode ?? '')?.[1] ?? 0) });

// CT4-CT6: every distance the two neighbours can make, with the sum written out.
export function sums(a, b, g) {
  const out = new Map(), put = (v, t) => { const n = v > 9 ? (g.units ? v % 10 : 0) : v; if (n > 0 && !out.has(n)) out.set(n, t + (v > 9 ? `, lấy ${n}` : '')); };
  put(a + b, `${a} + ${b} = ${a + b}`);
  if (a > b) put(a - b, `${a} - ${b} = ${a - b}`);
  put(a * b, `${a} x ${b} = ${a * b}`);
  if (a && b && (a > b || g.small)) {
    const q = Math.floor(a / b), r = a % b;
    put(q, `${a} : ${b} = ${q}${r ? ` dư ${r}` : ''}`);
    if (g.rem || a < b) put(r, `${a} : ${b} = ${q} dư ${r}`);
  }
  return out;
}

export const toMove = (g) => (end(g) ? [] : [g.turn]);
export function list(g, side) {
  const out = [];
  g.cells.forEach((c, i) => {
    if (!c || c.s !== side || !c.n) return; // CT3: the 0 never moves
    const x = i % W, y = Math.floor(i / W);
    for (const [dx, dy] of DIRS) {
      let nx = x + dx, ny = y + dy;
      for (let k = 1; k <= c.n && on(nx, ny) && !g.cells[ny * W + nx]; k++, nx += dx, ny += dy) out.push({ key: `${i}-${ny * W + nx}`, from: i, to: ny * W + nx });
      const near = on(x + dx, y + dy) && g.cells[(y + dy) * W + x + dx];
      if (!near || near.s !== side) continue;
      let k = 1; nx = x + 2 * dx; ny = y + 2 * dy;
      while (on(nx, ny) && !g.cells[ny * W + nx]) { k++; nx += dx; ny += dy; }
      const to = ny * W + nx, why = on(nx, ny) && g.cells[to].s !== side && sums(c.n, near.n, g).get(k);
      if (why) out.push({ key: `${i}-${to}`, from: i, to, cap: true, why, by: (y + dy) * W + x + dx });
    }
  });
  return out;
}
export const moves = (g, side) => (side !== g.turn || end(g, true) ? [] : list(g, side));

export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const cells = [...g.cells], c = cells[m.from], t = cells[m.to];
  cells[m.to] = c; cells[m.from] = null;
  const s = { ...g, cells, turn: 1 - side, ply: g.ply + 1, got: g.got.map((n, k) => n + (t && k === side ? t.n : 0)), last: { from: m.from, to: m.to } };
  s.hist = t ? [posKey(s)] : [...g.hist, posKey(s)];
  return { g: s, cap: !!t, check: false, text: `quân ${c.n} ${at(m.from)} → ${at(m.to)}${t ? `. ${m.why}, ăn quân ${t.n}` : ''}` };
}

const byPoints = (g, reason) => ({ winner: g.got[0] === g.got[1] ? null : g.got[0] > g.got[1] ? 0 : 1, reason });
export function end(g, quick = false) {
  for (const s of [0, 1]) if (!g.cells.some((c) => c && c.s === s && !c.n)) return { winner: 1 - s, reason: 'zero' }; // CT7
  if (g.goal) for (const s of [0, 1]) if (g.got[s] >= g.goal) return { winner: s, reason: 'enough' }; // CT8
  if (g.ply >= LIMIT) return byPoints(g, 'count'); // CT9
  if (g.hist.filter((k) => k === g.hist.at(-1)).length >= 3) return byPoints(g, 'repeatCount');
  return !quick && !list(g, g.turn).length ? { winner: 1 - g.turn, reason: 'nomoves' } : null; // CT10
}
export const material = (g, side) => g.cells.reduce((n, c) => n + (c ? (c.n + 2) * (c.s === side ? 1 : -1) : 0), 0) + (g.goal ? 0.5 * (g.got[side] - g.got[1 - side]) : 0);
export const view = (g) => ({
  w: W, h: H, grid: 'maths', cells: g.cells.map((c) => (c ? { t: String(c.n), s: c.s } : null)), last: g.last,
  terrain: g.cells.map((_, i) => (i === 13 || i === 85 ? 'home' : null)), sideNames: SIDES.map((n, s) => `${n}, ăn được ${g.got[s]} điểm${g.goal ? ` / ${g.goal}` : ''}`),
  outcome: `Điểm quân đã ăn: ${SIDES[0]} ${g.got[0]}, ${SIDES[1]} ${g.got[1]}.`,
  note: g.ply >= LIMIT - 40 ? `Còn ${LIMIT - g.ply} nước nữa là tính điểm.` : 'Muốn ăn: hai quân mình đứng sát nhau, cộng trừ nhân chia ra số ô từ quân trước tới quân địch. Quân sau bay tới ăn.',
});
