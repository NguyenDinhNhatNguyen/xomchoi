// Cờ tướng Hàn Quốc, rules JG1-JG9 in docs/board-rules.md. Pure functions.
// Cell index = y * 9 + x. Xanh (side 0) sits at the bottom and moves first. Move keys "from-to", "pass", and "ready" while setting up.
import { cellName } from './coords.js';
export const id = 'janggi';
export const name = 'Cờ tướng Hàn Quốc';
export const SIDES = ['Xanh', 'Đỏ'];
export const RULES = [['points', 'Không hòa: khi đáng lẽ hòa thì tính điểm quân, Đỏ được cộng 1,5', false]];
const W = 9, H = 10, QUIET = 100;
const CHAR = [{ K: '楚', A: '士', E: '象', H: '馬', R: '車', C: '包', P: '卒' }, { K: '漢', A: '士', E: '象', H: '馬', R: '車', C: '包', P: '兵' }];
export const NAME = { K: 'Tướng', A: 'Sĩ', E: 'Tượng', H: 'Mã', R: 'Xe', C: 'Pháo', P: 'Tốt' };
const POINTS = { R: 13, C: 7, H: 5, E: 3, A: 3, P: 2, K: 0 }; // JG8
const START = ['rhea1aehr', '4k4', '1c5c1', 'p1p1p1p1p', '9', '9', 'P1P1P1P1P', '1C5C1', '4K4', 'RHEA1AEHR'];
const ORTHO = [[1, 0], [-1, 0], [0, 1], [0, -1]], DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

// Rows from Red's side down, digits are empty points, upper case is Xanh.
export function parse(rows, turn = 0) {
  const cells = [];
  for (const row of rows) for (const ch of row) {
    if (/\d/.test(ch)) cells.push(...Array(+ch).fill(null)); else cells.push({ s: ch === ch.toUpperCase() ? 0 : 1, p: ch.toUpperCase() });
  }
  if (cells.length !== W * H) throw new Error('bad position');
  const g = { cells, turn, setup: null, points: false, quiet: 0, passed: false, over: null, last: null, hist: [] };
  g.hist.push({ key: posKey(g) });
  return g;
}
const posKey = (g) => g.turn + g.cells.map((c) => (c ? (c.s ? c.p.toLowerCase() : c.p) : '.')).join('');
export const create = (opts = {}) => ({ ...parse(START), points: !!opts.rules?.points, setup: 1 }); // JG2: Red arranges first
export const toMove = (g) => (g.over ? [] : [g.setup ?? g.turn]);

const inBoard = (x, y) => x >= 0 && x < W && y >= 0 && y < H;
const palaceRow = (y) => (y <= 2 ? 1 : y >= 7 ? 8 : null); // the middle row of the palace this row belongs to
const inPalace = (x, y) => x >= 3 && x <= 5 && palaceRow(y) != null;
const onX = (x, y) => inPalace(x, y) && (x === 4) === (y === palaceRow(y)); // the centre and the four corners carry diagonal lines

function pseudo(cells, side) {
  const out = [], at = (x, y) => cells[y * W + x];
  cells.forEach((c, i) => {
    if (!c || c.s !== side) return;
    const x = i % W, y = Math.floor(i / W);
    const add = (nx, ny) => { const t = at(nx, ny); if (t?.s !== side) out.push({ from: i, to: ny * W + nx, cap: !!t }); };
    const lines = onX(x, y) ? DIAG.filter(([dx, dy]) => inPalace(x + dx, y + dy) && palaceRow(y + dy) === palaceRow(y)) : []; // JG4
    switch (c.p) {
      case 'K': case 'A': for (const [dx, dy] of [...ORTHO, ...lines]) if (inPalace(x + dx, y + dy) && palaceRow(y + dy) === palaceRow(y)) add(x + dx, y + dy); break;
      case 'H': case 'E': for (const [dx, dy] of ORTHO) { // JG5: one straight step, then one or two outward
        if (!inBoard(x + dx, y + dy) || at(x + dx, y + dy)) continue;
        for (const k of [-1, 1]) {
          const sx = dx || k, sy = dy || k, n = c.p === 'H' ? 1 : 2;
          if (n === 2 && (!inBoard(x + dx + sx, y + dy + sy) || at(x + dx + sx, y + dy + sy))) continue;
          if (inBoard(x + dx + n * sx, y + dy + n * sy)) add(x + dx + n * sx, y + dy + n * sy);
        }
      } break;
      case 'R': for (const [dx, dy] of [...ORTHO, ...lines]) {
        const ok = (nx, ny) => inBoard(nx, ny) && (!dx || !dy || (inPalace(nx, ny) && palaceRow(ny) === palaceRow(y)));
        for (let nx = x + dx, ny = y + dy; ok(nx, ny); nx += dx, ny += dy) { add(nx, ny); if (at(nx, ny)) break; }
      } break;
      case 'C': for (const [dx, dy] of [...ORTHO, ...lines]) { // JG3
        const ok = (nx, ny) => inBoard(nx, ny) && (!dx || !dy || (inPalace(nx, ny) && palaceRow(ny) === palaceRow(y)));
        let nx = x + dx, ny = y + dy;
        while (ok(nx, ny) && !at(nx, ny)) { nx += dx; ny += dy; }
        if (!ok(nx, ny) || at(nx, ny).p === 'C') continue;
        for (nx += dx, ny += dy; ok(nx, ny); nx += dx, ny += dy) { const t = at(nx, ny); if (t?.p !== 'C') add(nx, ny); if (t) break; }
      } break;
      case 'P': {
        const f = side === 0 ? -1 : 1;
        for (const [dx, dy] of [[0, f], [1, 0], [-1, 0], ...lines.filter((d) => d[1] === f)]) if (inBoard(x + dx, y + dy)) add(x + dx, y + dy);
      } break;
    }
  });
  return out;
}
const kingAt = (cells, s) => cells.findIndex((c) => c?.p === 'K' && c.s === s);
export const inCheck = (cells, side) => { const k = kingAt(cells, side); return k < 0 || pseudo(cells, 1 - side).some((m) => m.to === k); };
function facing(cells) {
  const a = kingAt(cells, 1), b = kingAt(cells, 0);
  if (a < 0 || b < 0 || a % W !== b % W) return false;
  for (let i = Math.min(a, b) + W; i < Math.max(a, b); i += W) if (cells[i]) return false;
  return true;
}
const moved = (cells, m) => { const n = [...cells]; n[m.to] = n[m.from]; n[m.from] = null; return n; };

export function moves(g, side) {
  if (!toMove(g).includes(side)) return [];
  if (g.setup != null) { // JG2: swap the horse and the elephant of a wing
    const y = side === 0 ? H - 1 : 0;
    return [...[[1, 2], [2, 1], [6, 7], [7, 6]].map(([a, b]) => ({ from: y * W + a, to: y * W + b, key: `${y * W + a}-${y * W + b}` })), { key: 'ready', label: 'Xếp xong' }];
  }
  const list = pseudo(g.cells, side).filter((m) => !inCheck(moved(g.cells, m), side)).map((m) => ({ ...m, key: `${m.from}-${m.to}` }));
  return inCheck(g.cells, side) ? list : [...list, { key: 'pass', label: 'Bỏ lượt' }]; // JG6
}
// Bots do not reshuffle their wings for ever and pass only when nothing else is legal.
export function quick(g, side) {
  const all = moves(g, side), real = all.filter((m) => !m.label);
  return g.setup != null ? all.filter((m) => m.label) : real.length ? real : all;
}

const total = (g, s) => g.cells.reduce((n, c) => n + (c?.s === s ? POINTS[c.p] : 0), 0) + (s === 1 ? 1.5 : 0);
const drawn = (g, reason) => (g.points ? { winner: total(g, 0) > total(g, 1) ? 0 : 1, reason: 'score' } : { winner: null, reason });
export const material = (g, side) => total(g, side) - total(g, 1 - side);

export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key), at = (i) => cellName(i, W, H);
  if (!m) throw new Error('Nước đi không hợp lệ');
  if (g.setup != null) {
    if (key === 'ready') return { g: { ...g, setup: side === 1 ? 0 : null }, cap: false, check: false, text: 'xếp quân xong' };
    const cells = [...g.cells]; [cells[m.from], cells[m.to]] = [cells[m.to], cells[m.from]];
    const s = { ...g, cells }; s.hist = [{ key: posKey(s) }];
    return { g: s, cap: false, check: false, text: `đổi chỗ Mã và Tượng ở ${at(m.from)} và ${at(m.to)}` };
  }
  const pass = key === 'pass', cells = pass ? g.cells : moved(g.cells, m), taken = pass ? null : g.cells[m.to];
  const s = { ...g, cells, turn: 1 - side, passed: pass, quiet: m.cap ? 0 : g.quiet + 1, last: pass ? g.last : { from: m.from, to: m.to } };
  const check = inCheck(cells, 1 - side);
  s.hist = [...(m.cap ? [] : g.hist), { key: posKey(s), side, check }]; // a capture can never be undone, so older positions cannot return
  if (facing(g.cells) && facing(cells)) s.over = drawn(s, 'facing'); // JG8
  else if (pass && g.passed) s.over = drawn(s, 'passes'); // JG9
  return { g: s, cap: !!m.cap, check, text: pass ? 'bỏ lượt' : `${NAME[g.cells[m.from].p]} ${at(m.from)} → ${at(m.to)}${taken ? `, ăn ${NAME[taken.p]}` : ''}` };
}

export function end(g) {
  if (g.over) return g.over;
  if (g.setup != null) return null;
  if (!moves(g, g.turn).length) return { winner: 1 - g.turn, reason: 'mate' }; // JG7: no moves only while in check
  const now = g.hist.at(-1).key;
  if (g.hist.filter((e) => e.key === now).length >= 3) { // JG9
    const plies = g.hist.slice(g.hist.findIndex((e) => e.key === now) + 1), always = [0, 1].map((s) => plies.filter((e) => e.side === s).every((e) => e.check));
    return always[0] !== always[1] ? { winner: always[0] ? 1 : 0, reason: 'perpetual' } : drawn(g, 'repeat');
  }
  return g.quiet >= QUIET ? drawn(g, 'quiet') : null;
}

export function view(g) {
  const b = {
    w: W, h: H, grid: 'janggi', cells: g.cells.map((c) => (c ? { t: CHAR[c.s][c.p], s: c.s, big: c.p === 'K' ? 2 : 'AP'.includes(c.p) ? 0 : 1 } : null)),
    last: g.last, check: g.setup == null && inCheck(g.cells, g.turn) ? kingAt(g.cells, g.turn) : null,
  };
  if (g.setup != null) b.hint = 'Muốn đổi chỗ Mã và Tượng của một cánh thì chạm con này rồi chạm con kia. Vừa ý thì bấm Xếp xong.';
  else if (facing(g.cells)) b.note = `Hai Tướng đang nhìn thẳng mặt nhau. ${SIDES[g.turn]} không tránh thì ${g.points ? 'ván kết thúc, tính điểm quân' : 'ván hòa'}.`;
  if (g.points) b.sideNames = SIDES.map((n, s) => `${n}, ${String(total(g, s)).replace('.', ',')} điểm`);
  return b;
}
