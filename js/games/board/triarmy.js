// Cờ Tư Lệnh, rules BQ1-BQ21 in docs/board-rules.md. Pure functions.
// cells[i] = { s, p, hero?, on: [passengers] }, i = row * 11 + col, row 0 is rank 12. A turn may take several steps (g.part).
import { cellName } from './coords.js';

export const id = 'triarmy';
export const name = 'Cờ Tư Lệnh';
export const SIDES = ['Đỏ', 'Xanh'];
export const MODES = [['full', 'Đủ luật'], ['easy', 'Ván dễ: không chở quân, không anh hùng']];
export const RULES = [['check', 'Không được để Tư lệnh mình bị chiếu', true], ['guard', 'Quân cuối cùng bên Tư lệnh thành anh hùng', false]];
export const NAME = { C: 'Tư lệnh', H: 'Sở chỉ huy', I: 'Bộ binh', M: 'Dân quân', E: 'Công binh', T: 'Xe tăng', A: 'Pháo binh', F: 'Cao xạ', L: 'Tên lửa', P: 'Không quân', N: 'Hải quân' };
export const POINTS = { C: 100, H: 10, I: 10, M: 10, E: 10, T: 20, A: 30, F: 10, L: 20, P: 40, N: 80 };
export const W = 11, H = 12;
const HOME = [['g1', 'C'], ['f2', 'H'], ['h2', 'H'], ['c5', 'I'], ['k5', 'I'], ['g5', 'M'], ['d5', 'E'], ['j5', 'E'], ['f4', 'T'], ['h4', 'T'], ['d3', 'A'], ['j3', 'A'], ['e4', 'F'], ['i4', 'F'], ['g3', 'L'], ['e2', 'P'], ['i2', 'P'], ['b2', 'N'], ['c4', 'N']]; // BQ2
const RANGE = { C: [99, 0], H: [0, 0], I: [1, 0], M: [1, 1], E: [1, 0], T: [2, 0], A: [3, 3], F: [1, 0], L: [2, 1], P: [4, 4], N: [4, 4] };
const CARRY = { T: ['CIM', 1], P: ['CIMT', 1], N: ['CIMTP', 2], E: ['AFL', 1], H: ['C', 1] }; // BQ11
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const HEAVY = 'AFL', FORDS = [5, 7];

export const sq = (n) => (H - Number(n.slice(1))) * W + 'abcdefghijk'.indexOf(n[0]);
const at = (i) => cellName(i, W, H);
const X = (i) => i % W, Y = (i) => Math.floor(i / W);
export const isLand = (i) => X(i) >= 2; // the shore file c counts as both
export const isWater = (i) => X(i) <= 2 || ((Y(i) === 5 || Y(i) === 6) && X(i) <= 4); // BQ3: up the river as far as the first ford
const both = (i) => isLand(i) && isWater(i);

export function create(opts = {}) {
  const cells = Array(W * H).fill(null);
  for (const [n, p] of HOME) { cells[sq(n)] = { s: 0, p }; cells[sq(n[0] + (13 - Number(n.slice(1))))] = { s: 1, p }; }
  return start(cells, 0, opts);
}
export function start(cells, turn = 0, opts = {}) {
  return { mode: opts.mode === 'easy' ? 'easy' : 'full', rules: Object.fromEntries(RULES.map(([k, , on]) => [k, opts.rules?.[k] ?? on])), cells, turn, part: null, took: false, quiet: 0, pts: [0, 0], by: null, check: false, last: null };
}

// Rows of letters, upper case is Đỏ: for the guide pictures.
export const parse = (rows) => start(rows.join('').split('').map((c) => (/[a-z]/i.test(c) ? { s: c === c.toUpperCase() ? 0 : 1, p: c.toUpperCase() } : null)));

function reach(pc) {
  const [o, d] = RANGE[pc.p];
  return pc.hero ? [o + 1, (d || o) + 1] : [o, d]; // BQ14
}
export function airZone(cells, side) { // BQ9
  const z = new Uint8Array(W * H), put = (x, y) => { if (x >= 0 && x < W && y >= 0 && y < H) z[y * W + x] = 1; };
  cells.forEach((c, i) => {
    if (!c || c.s !== side || !'NFL'.includes(c.p)) return;
    put(X(i), Y(i));
    DIRS.forEach(([dx, dy], k) => { for (let n = 1; n <= (c.p === 'L' ? (k < 4 ? 2 : 1) : k < 4 ? 1 : 0); n++) put(X(i) + dx * n, Y(i) + dy * n); });
  });
  return z;
}
const canLoad = (g, car, pc) => {
  const c = CARRY[car.p];
  if (!c || pc.on?.length || !c[0].includes(pc.p) || (car.on?.length ?? 0) >= c[1] || (g.mode === 'easy' && car.p !== 'H')) return false;
  return !(pc.p === 'T' && car.on?.some((q) => q.p === 'T'));
};
// The commander stands in the open, or in a headquarters (BQ19).
const general = (cells, s) => cells.findIndex((c) => c?.s === s && (c.p === 'C' || (c.p === 'H' && c.on?.length)));
const whereC = (cells, s) => cells.findIndex((c) => c?.s === s && (c.p === 'C' || c.on?.some((q) => q.p === 'C')));
function openLine(cells, a, b) { // nothing between two points on one row or column
  if (a < 0 || b < 0 || a === b || (X(a) !== X(b) && Y(a) !== Y(b))) return false;
  const d = X(a) === X(b) ? (b > a ? W : -W) : (b > a ? 1 : -1);
  for (let i = a + d; i !== b; i += d) if (cells[i]) return false;
  return true;
}

// Everything piece pc can do from i: { to, mode, cap, w }. mode: '' go, 'l' board, 's' shoot and stay, 'r' take and fly back,
// 'D' drop the passenger and fly back, 'k' dive (both lost), 'd' shot down, 'q' destroy the headquarters only. w: the ship's weapon.
function* targets(g, cells, i, pc, zones, only = null) {
  const [ro, rd] = reach(pc), foe = 1 - pc.s, bonus = pc.hero ? 1 : 0;
  const load = pc.p === 'E' && pc.on?.length; // BQ21
  for (let k = 0; k < 8; k++) {
    const [dx, dy] = DIRS[k], far = k < 4 ? ro : rd, capFar = pc.p === 'C' ? (far ? 1 + bonus : 0) : far;
    if (!far) continue;
    let blocked = false, wall = false, wet = true, zoned = false, left = false;
    for (let n = 1; n <= far; n++) {
      const x = X(i) + dx * n, y = Y(i) + dy * n;
      if (x < 0 || x >= W || y < 0 || y >= H) break;
      const to = y * W + x, c = cells[to], enemy = c && c.s === foe, hit = only == null || only === to;
      const river = dy !== 0 && (y - dy === 5 || y - dy === 6) && (y === 5 || y === 6);
      if (pc.p === 'P') {
        const z = zones[foe][to] && !pc.hero;
        if (zoned && !z) left = true;
        if (z) zoned = true;
        if (!hit) continue;
        if (enemy) {
          if (!zoned) {
            if (isLand(to)) yield { to, mode: '', cap: true };
            if (c.p !== 'P') { yield { to, mode: 'r', cap: true }; if (pc.on?.length && isLand(to)) yield { to, mode: 'D', cap: true }; } // BQ7
          } else if (!left && 'NFL'.includes(c.p)) yield { to, mode: 'k', cap: true }; // BQ10
        } else if (c) { if (!zoned && canLoad(g, c, pc)) yield { to, mode: 'l' }; }
        else if (isLand(to)) {
          if (zoned) yield { to, mode: 'd' };
          else { yield { to, mode: '' }; if (pc.on?.length) yield { to, mode: 'D' }; }
        }
      } else if (pc.p === 'N') {
        const square = k < 4 || Math.min(x, x - dx) <= 1 || Math.min(y, y - dy) === 5; // a diagonal must not cut across land
        if (!isWater(to) || !square) wet = false;
        if (enemy && hit) {
          if (c.p === 'N') { if (wet && !blocked) yield { to, mode: '', cap: true, w: 'torp' }; }
          else if (n <= 3 + bonus) yield { to, mode: wet && !blocked ? '' : 's', cap: true, w: 'gun' };
        } else if (!c && wet && !blocked && hit) yield { to, mode: '' };
        if (c?.p === 'N') blocked = true;
      } else {
        if (river && HEAVY.includes(pc.p) && !(dx === 0 && FORDS.includes(x))) wall = true; // BQ5
        if (load && !(river && dx === 0 && n === 1)) break;
        if (enemy) {
          if (hit && !load && n <= capFar && (!blocked || pc.p === 'A')) {
            if (c.p === 'H' && c.on?.length && 'IMFL'.includes(pc.p)) yield { to, mode: 'q', cap: true }; // BQ13
            else yield { to, mode: isLand(to) ? '' : 's', cap: true }; // BQ6
          }
        } else if (c) { if (hit && !blocked && !wall && canLoad(g, c, pc)) yield { to, mode: 'l' }; }
        else if (!blocked && !wall && isLand(to)) {
          if (pc.p === 'C') { const e = general(cells, foe), t = cells[i]; let seen; cells[i] = null; seen = openLine(cells, to, e); cells[i] = t; if (seen) break; } // BQ13
          if (hit) yield { to, mode: '' };
        }
        if (c && !(c.p === 'N' && both(to))) blocked = true;
        if (blocked && pc.p !== 'A') break;
      }
    }
  }
}

// Does side `by` threaten the enemy commander? With list, returns every [cell, passenger index or -1] that does.
function threats(g, cells, by, list = false) {
  const k = whereC(cells, 1 - by), out = [];
  if (k < 0) return list ? out : false;
  let zones = null;
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];
    if (!c || c.s !== by) continue;
    const dx = Math.abs(X(i) - X(k)), dy = Math.abs(Y(i) - Y(k));
    if (Math.max(dx, dy) > 5 || (dx && dy && dx !== dy)) continue;
    zones ??= [airZone(cells, 0), airZone(cells, 1)];
    for (const [n, pc] of [[-1, c], ...(c.on ?? []).map((q, j) => [j, q])]) for (const m of targets(g, cells, i, pc, zones, k)) if (m.cap && m.mode !== 'q') { if (!list) return true; out.push([i, n]); break; }
  }
  return list ? out : false;
}
const inCheck = (g, cells, s) => threats(g, cells, 1 - s);
const facing = (cells) => openLine(cells, general(cells, 0), general(cells, 1));

function raw(g, side, quick) {
  const out = [], cells = g.cells, zones = [airZone(cells, 0), airZone(cells, 1)];
  const add = (i, who, pc) => { for (const m of targets(g, cells, i, pc, zones)) if (!(quick && m.mode === 'd')) out.push({ from: i, who, key: `${who}${at(i)}${at(m.to)}${m.mode}`, ...m }); };
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];
    if (!c || c.s !== side || (g.part && g.part.at !== i)) continue;
    if (c.w) { for (const m of targets(g, cells, i, c, zones)) if (m.w === c.w) out.push({ from: i, who: 'S', key: `S${at(i)}${at(m.to)}${m.mode}`, ...m }); } // BQ8
    else if (!c.used) {
      add(i, 'S', c);
      if (c.on?.length === 1 && c.p !== 'H' && isLand(i)) add(i, 'C', { ...c, on: undefined }); // BQ17
    }
    (c.on ?? []).forEach((q, j) => { if (!q.used) add(i, String(j), q); });
  }
  return out;
}

// Plays one step without passing the turn. Returns { cells, dead: [pieces], at } where at is the point the same group may go on from.
function step(g, m) {
  const cells = [...g.cells], st = cells[m.from], victim = m.cap ? cells[m.to] : null, dead = [];
  const alone = m.who === 'C', j = m.who === 'S' || alone ? -1 : Number(m.who);
  let mover = j >= 0 ? { ...st.on[j] } : alone ? { ...st, on: undefined } : { ...st, on: st.on?.map((q) => ({ ...q })) };
  const away = m.mode === '' || m.mode === 'l' || m.mode === 'k' || m.mode === 'd';
  if (m.w) { if (mover.w) delete mover.w; else mover.w = m.w === 'gun' ? 'torp' : 'gun'; }
  mover.used = true;
  if (away && m.who === 'S') mover.on?.forEach((q) => { q.used = true; });
  if (victim) {
    if (m.mode === 'q') { dead.push({ ...victim, on: undefined }); cells[m.to] = victim.on[0]; } else { dead.push(victim); cells[m.to] = null; }
  }
  if (away) {
    if (j >= 0) cells[m.from] = { ...st, on: st.on.filter((_, k) => k !== j) }; else cells[m.from] = alone ? st.on[0] : null;
    if (m.mode === 'k' || m.mode === 'd') dead.push(mover);
    else if (m.mode === 'l') cells[m.to] = { ...cells[m.to], on: [...(cells[m.to].on ?? []), mover] };
    else cells[m.to] = mover;
  } else {
    if (m.mode === 'D') { cells[m.to] = { ...mover.on[0], used: true }; mover = { ...mover, on: undefined }; }
    cells[m.from] = j >= 0 ? { ...st, on: st.on.map((q, k) => (k === j ? mover : q)) } : alone ? { ...mover, on: st.on } : mover;
  }
  return { cells, dead, at: away && m.who === 'S' && m.mode !== 'l' ? m.to : m.from };
}

const safe = (g, cells, side) => {
  if (facing(cells)) return false;
  return !g.rules.check || !inCheck(g, cells, side);
};
function list(g, side, quick) {
  if (g.turn !== side) return [];
  const out = raw(g, side, quick).filter((m) => safe(g, step(g, m).cells, side));
  if (g.part) out.push({ key: 'end', from: null, to: null, label: 'Xong lượt' });
  return out;
}
export const quick = (g, side) => list(g, side, true); // for the bot: without flying into certain death

const HOW = { '': '', l: 'lên', s: 'bắn rồi đứng yên', r: 'ăn rồi bay về', D: 'thả quân rồi bay về', k: 'lao vào, cả hai cùng mất', d: 'bay vào vùng phòng không, sẽ bị bắn rơi', q: 'phá Sở chỉ huy' };
export function moves(g, side) {
  return list(g, side, false).map((m) => {
    if (m.key === 'end') return m;
    const st = g.cells[m.from], who = m.who === 'S' ? (st.on?.length && st.p !== 'E' ? 'Cả nhóm' : NAME[st.p]) : m.who === 'C' ? `${NAME[st.p]} đi một mình` : NAME[st.on[+m.who].p];
    const how = m.mode === 'l' ? `lên ${NAME[g.cells[m.to].p]}` : m.mode === '' ? (m.cap ? 'ăn và ở lại' : 'đi tới') : HOW[m.mode];
    return { key: m.key, from: m.from, to: m.to, cap: !!m.cap, label: `${who}: ${how}`, ask: m.mode === 'd' || m.mode === 'k' };
  });
}
export const toMove = (g) => [g.turn];

const crew = (c) => [c, ...(c.on ?? [])];
const all = (cells, s) => cells.flatMap((c) => (c?.s === s ? crew(c) : []));
const clean = (q) => { const c = { ...q }; delete c.used; delete c.w; if (c.on?.length) c.on = c.on.map(clean); else delete c.on; return c; };

export function apply(g, side, key) {
  const m = key === 'end' ? (g.part && g.turn === side ? { key } : null) : raw(g, side, false).find((x) => x.key === key && g.turn === side && safe(g, step(g, x).cells, side));
  if (!m) throw new Error('Nước đi không hợp lệ');
  const s = { ...g, pts: [...g.pts], by: side };
  let text = 'xong lượt', cap = false;
  if (m.key !== 'end') {
    const st = g.cells[m.from], pc = m.who === 'S' || m.who === 'C' ? st : st.on[+m.who], r = step(g, m), prey = m.cap ? g.cells[m.to] : null;
    s.cells = r.cells; cap = !!m.cap;
    for (const d of r.dead) if (d.s !== side) for (const q of m.mode === 'q' ? [d] : crew(d)) s.pts[side] += POINTS[q.p] + (q.hero ? 10 : 0); else for (const q of crew(d)) s.pts[1 - side] += POINTS[q.p] + (q.hero ? 10 : 0);
    const extra = m.mode === 'q' ? 'phá Sở chỉ huy' : prey ? `ăn ${crew(prey).map((q) => NAME[q.p]).join(', ')}` : '';
    const tail = { s: 'đứng yên', r: 'rồi bay về', D: 'thả quân rồi bay về', k: 'cả hai cùng mất', d: 'bị bắn rơi', l: m.mode === 'l' ? `lên ${NAME[g.cells[m.to].p]}` : '' }[m.mode];
    text = `${NAME[pc.p]}${m.who === 'S' && st.on?.length ? ` (chở ${st.on.map((q) => NAME[q.p]).join(', ')})` : ''} ${at(m.from)} → ${at(m.to)}${extra ? `, ${extra}` : ''}${tail ? `, ${tail}` : ''}`;
    s.last = { from: m.from, to: m.to };
    s.took = g.took || cap;
    if (g.mode === 'full') { // BQ14
      for (const [i, n] of threats(s, s.cells, side, true)) {
        const c = s.cells[i], q = n < 0 ? c : c.on[n];
        if (q.hero) continue;
        text += `. ${NAME[q.p]} thành anh hùng`;
        s.cells = [...s.cells];
        s.cells[i] = n < 0 ? { ...c, hero: true } : { ...c, on: c.on.map((x, k) => (k === n ? { ...x, hero: true } : x)) };
      }
      if (g.rules.guard) for (const t of [0, 1]) {
        const rest = s.cells.flatMap((c, i) => (c?.s === t && c.p !== 'C' ? [i] : []));
        if (all(s.cells, t).length === 2 && rest.length === 1 && !s.cells[rest[0]].hero) { s.cells = [...s.cells]; s.cells[rest[0]] = { ...s.cells[rest[0]], hero: true }; }
      }
    }
    s.part = s.cells[r.at]?.s === side ? { at: r.at } : null;
    if (s.part && !verdict(s) && raw(s, side, true).some((x) => safe(s, step(s, x).cells, side))) return { g: s, cap, check: false, text }; // the same side goes on
  }
  s.cells = s.cells.map((c) => (c?.s === side ? clean(c) : c));
  Object.assign(s, { part: null, turn: 1 - side, quiet: s.took ? 0 : g.quiet + 1, took: false });
  s.check = !!inCheck(s, s.cells, 1 - side);
  return { g: s, cap, check: s.check, text };
}

function verdict(g) { // BQ15; the side that just moved is looked at last, so a last plane on a last ship still wins
  for (const s of g.by == null ? [0, 1] : [1 - g.by, g.by]) {
    const n = (kinds) => all(g.cells, s).filter((q) => kinds.includes(q.p)).length;
    const reason = !n('C') ? 'general' : !n('P') ? 'noair' : !n('N') ? 'nonavy' : !n('ITA') ? 'noland' : null;
    if (reason) return { winner: 1 - s, reason };
  }
  return null;
}
export function end(g) {
  const v = verdict(g);
  if (v) return v;
  if ((g.check || all(g.cells, g.turn).length <= 5) && !list(g, g.turn, false).length) return { winner: 1 - g.turn, reason: 'mate' };
  if (g.quiet >= 100) return { winner: g.pts[0] === g.pts[1] ? null : g.pts[0] > g.pts[1] ? 0 : 1, reason: 'warpoints' }; // BQ16
  return null;
}
export function material(g, side) { // for the bot
  let sum = 0;
  for (const s of [0, 1]) {
    const own = all(g.cells, s), count = (k) => own.filter((q) => k.includes(q.p)).length;
    const v = own.reduce((n, q) => n + (q.p === 'C' ? 0 : POINTS[q.p]) + (q.hero ? 8 : 0), 0) - (count('P') === 1 ? 40 : 0) - (count('N') === 1 ? 40 : 0) - (count('ITA') <= 2 ? 30 : 0);
    sum += s === side ? v : -v;
  }
  return sum;
}
export function view(g) {
  const k = g.check ? whereC(g.cells, g.turn) : null;
  const left = g.part && g.cells[g.part.at];
  return {
    w: W, h: H, grid: 'triarmy',
    cells: g.cells.map((c) => (c ? { t: c.p, s: c.s, hero: c.hero || undefined, on: c.on?.length ? c.on.map((q) => ({ t: q.p, hero: q.hero || undefined })) : undefined } : null)),
    last: g.last, check: k, part: left ? true : undefined, zones: [0, 1].map((s) => [...airZone(g.cells, s)].flatMap((z, i) => (z ? [i] : []))),
    note: `${left ? `${SIDES[g.turn]} còn được đi tiếp với nhóm ở ${at(g.part.at)}, hoặc bấm "Xong lượt". ` : ''}Điểm quân đã ăn: Đỏ ${g.pts[0]}, Xanh ${g.pts[1]}.`,
  };
}
