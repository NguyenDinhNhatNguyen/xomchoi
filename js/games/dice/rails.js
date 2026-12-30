// Ba mươi đoạn ray, XX36-XX43 in docs/dice-rules.md. Cells are 0-35 by row; sides are 0 north, 1 east, 2 south, 3 west.
import { fail, shuffle, pick } from '../fun/util.js';
import { roll, each, byScore } from './lib.js';

export const id = 'rails', name = 'Ba mươi đoạn ray', MIN = 1, MAX = 6, TURNS = 30;
export const SECONDS = [120, 180, 90, 300];
export const MODES = [['basic', 'Cơ bản'], ['shares', 'Có mua cổ phần, không đổi xúc xắc']];
export const PAIRS = { 34: 5, 24: 4, 23: 3, 14: 3, 13: 2, 12: 1 };
export const MINE = [0, 2, 6, 12, 20];
const turnSegs = (segs, r) => segs.map((s) => s.map((x) => (x + r) % 4));
const spin = (segs, n) => Array.from({ length: n }, (_, r) => turnSegs(segs, r));
// TRACK[type][variant] = the lengths of track in the square, each joining two sides
export const TRACK = {
  1: spin([[0, 1]], 4), 2: spin([[0, 2]], 2), 3: spin([[0, 1], [2, 3]], 2), 4: [[[0, 2], [1, 3]]],
  5: spin([[0, 1], [0, 3]], 4), 6: [...spin([[0, 2], [0, 1]], 4), ...spin([[0, 2], [0, 3]], 4)],
};
export const TRACK_NAME = { 1: 'Cong', 2: 'Thẳng', 3: 'Hai đường cong', 4: 'Giao nhau', 5: 'Chữ Y', 6: 'Thẳng có nhánh' };
export function step(cell, side) { // the next square, or null at the edge
  const r = Math.floor(cell / 6) + [-1, 0, 1, 0][side], c = (cell % 6) + [0, 1, 0, -1][side];
  return r < 0 || r > 5 || c < 0 || c > 5 ? null : r * 6 + c;
}
export const door = ([side, p]) => [[p, 0], [p * 6 + 5, 1], [30 + p, 2], [p * 6, 3]][side]; // station -> [square, side it opens on]
const stationAt = (m, cell, side) => m.st.findIndex((s) => { const [c, d] = door(s); return c === cell && d === side; });

// XX39, XX40: shortest legal line for each pair, and the stations joined to the mine
export function lines(m) {
  const best = {}, mines = new Set();
  let budget = 60000;
  m.st.forEach((s, a) => {
    const used = new Set(), [c0, d0] = door(s);
    const go = (cell, from, len, bonus) => {
      if (budget-- < 0) return;
      if (cell === m.mine) { mines.add(a); return; }
      const t = m.tile[cell];
      if (!Array.isArray(t)) return;
      const n = len + 1, b = bonus || cell === m.bonus;
      for (const seg of TRACK[t[0]][t[1]]) {
        if (!seg.includes(from)) continue;
        const out = seg[0] === from ? seg[1] : seg[0], to = step(cell, out);
        if (to == null) {
          const e = stationAt(m, cell, out);
          if (e > a) { const k = `${a + 1}${e + 1}`, x = best[k]; if (!x || n < x.len || (n === x.len && b && !x.bonus)) best[k] = { len: n, bonus: b }; }
          continue;
        }
        const key = out === 1 || out === 2 ? `${cell}:${out}` : `${to}:${(out + 2) % 4}`; // a border between squares is crossed once
        if (used.has(key)) continue;
        used.add(key); go(to, (out + 2) % 4, n, b); used.delete(key);
      }
    };
    go(c0, d0, 0, false);
  });
  return { best, mines: mines.size };
}
export function score(m, shares) {
  const { best, mines } = lines(m), rows = {};
  let sum = MINE[mines];
  for (const [k, p] of Object.entries(PAIRS)) {
    const b = best[k], s = b ? p + b.len + (b.bonus ? 2 : 0) : 0, own = m.shares[k] ?? 0;
    rows[k] = { base: b ? p : 0, len: b?.len ?? 0, bonus: b?.bonus ? 2 : 0, share: own, pts: shares ? Math.min(s, own) : s };
    sum += rows[k].pts;
  }
  return { rows, mines, minePts: MINE[mines], total: sum };
}

export function create(seats, opts, rng) {
  const g = { seats: [...seats], shares: opts?.mode === 'shares', phase: 'setup', hills: roll(6, rng), maps: each(seats, () => null), turn: 0, w: null, c: null, done: [], n: 0 };
  return g;
}
const hillCells = (g, skip) => g.hills.map((c, r) => r * 6 + c - 1).filter((_, r) => r !== skip);
export const mineSpots = (g, skip) => { const h = hillCells(g, skip); return [...Array(36).keys()].filter((c) => !h.includes(c) && [0, 1, 2, 3].some((d) => h.includes(step(c, d)))); };
export function randomSetup(g, rng) {
  const skip = Math.floor(rng() * 6), mine = pick(mineSpots(g, skip), rng), sides = shuffle([0, 1, 2, 3], rng);
  const free = [...Array(36).keys()].filter((c) => c !== mine && !hillCells(g, skip).includes(c));
  return { kind: 'setup', skip, mine, st: sides.map((s) => [s, 1 + Math.floor(rng() * 4)]), bonus: pick(free.filter((c) => c % 6 > 0 && c % 6 < 5 && c > 5 && c < 30), rng) };
}
function next(g, rng) { g.turn++; g.done = []; if (g.turn > TURNS) { g.phase = 'over'; return; } [g.w, g.c] = roll(2, rng); g.n++; }
const isFree = (m, c) => m.tile[c] === 0;
export const free = (m) => m.tile.map((_, i) => i).filter((i) => isFree(m, i));
export function inLine(m, w) { // XX37
  const f = free(m), on = f.filter((c) => Math.floor(c / 6) === w - 1 || c % 6 === w - 1);
  return on.length ? on : f;
}
export const waitingOn = (g) => (g.phase === 'over' ? [] : g.seats.filter((u) => (g.phase === 'setup' ? !g.maps[u] : !g.done.includes(u))));

export function apply(g, u, act, rng) {
  if (!waitingOn(g).includes(u)) fail('Chờ người khác');
  const cellOk = (c) => Number.isInteger(c) && c >= 0 && c < 36;
  if (g.phase === 'setup') { // XX36, XX43
    const { skip, mine, st, bonus } = act ?? {};
    if (act?.kind !== 'setup' || ![0, 1, 2, 3, 4, 5].includes(skip)) fail('Chọn một hàng để bỏ núi');
    const hill = hillCells(g, skip);
    if (!mineSpots(g, skip).includes(mine)) fail('Mỏ phải nằm cạnh một ngọn núi');
    if (!Array.isArray(st) || st.length !== 4 || !st.every((s) => Array.isArray(s) && [0, 1, 2, 3].includes(s[0]) && [0, 1, 2, 3, 4, 5].includes(s[1])) || new Set(st.map((s) => s[0])).size !== 4) fail('Mỗi cạnh đặt một ga');
    if (!cellOk(bonus) || bonus === mine || hill.includes(bonus)) fail('Chọn một ô thưởng còn trống');
    const tile = Array(36).fill(0);
    for (const c of hill) tile[c] = 'H';
    tile[mine] = 'M';
    g.maps[u] = { mine, st: st.map((s) => [s[0], s[1]]), bonus, tile, ovW: false, ovC: false, shares: {}, last: null };
    if (!waitingOn(g).length) { g.phase = 'build'; next(g, rng); }
    return { g, text: 'dựng xong bản đồ' };
  }
  const m = g.maps[u];
  if (!cellOk(act?.cell) || !isFree(m, act.cell)) fail('Chọn một ô trống');
  if (act.kind === 'share') { // XX42
    if (!g.shares || !Object.hasOwn(PAIRS, act.pair)) fail('Kiểu này không có cổ phần');
    m.tile[act.cell] = 'X'; m.shares[act.pair] = (m.shares[act.pair] ?? 0) + Math.max(g.w, g.c);
  } else {
    if (act.kind !== 'lay' || !TRACK[act.type]?.[act.v]) fail('Chọn loại ray');
    const needW = !inLine(m, g.w).includes(act.cell), needC = act.type !== g.c;
    if ((needW || needC) && g.shares) fail('Kiểu này không được đổi xúc xắc');
    if (needW && m.ovW) fail('Đã đổi viên trắng rồi');
    if (needC && m.ovC) fail('Đã đổi viên màu rồi');
    m.ovW ||= needW; m.ovC ||= needC; // XX38
    m.tile[act.cell] = [act.type, act.v];
  }
  m.last = act.cell;
  g.done.push(u);
  if (!waitingOn(g).length) next(g, rng);
  return { g, text: null };
}
export function timeout(g, rng) {
  let r;
  const { phase, turn } = g;
  for (const u of waitingOn(g)) {
    if (g.phase !== phase || g.turn !== turn) break;
    r = apply(g, u, phase === 'setup' ? randomSetup(g, rng) : { kind: 'lay', cell: pick(inLine(g.maps[u], g.w), rng), type: g.c, v: 0 }, rng);
    r.by = u;
  }
  return r;
}
const totals = (g) => each(g.seats, (u) => (g.maps[u] ? score(g.maps[u], g.shares).total : 0));
export const end = (g) => (g.phase === 'over' ? byScore(g, totals(g)) : null);
export const view = (g) => ({ phase: g.phase, shares: g.shares, hills: g.hills, maps: g.maps, turn: g.turn, w: g.w, c: g.c, done: g.done, seats: g.seats, n: g.n, scores: totals(g) });
