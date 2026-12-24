// Cờ vây, rules G1-G7 in docs/board-rules.md. Pure functions.
// Cell index = y * n + x, y = 0 is the top row. Black (side 0) moves first.
// Keys: "x,y" place, "pass"; while counting: "dx,y" toggles a dead group, "agree", "resume".
export const id = 'go';
export const name = 'Cờ vây';
export const SIDES = ['Đen', 'Trắng'];
export const MODES = [['9', '9x9'], ['13', '13x13'], ['19', '19x19']];
const KOMI = 7.5; // G7
// G8, G9: optional handicap stones and komi. Each option: [key, label, [[value, text], ...]], first value is the default.
export const OPTIONS = [
  ['handicap', 'Chấp quân cho Đen', [['0', 'Không chấp'], ...[2, 3, 4, 5, 6, 7, 8, 9].map((k) => [String(k), `Chấp ${k} quân`])]],
  ['komi', 'Điểm bù cho Trắng', [['7.5', '7,5'], ['6.5', '6,5'], ['5.5', '5,5'], ['0.5', '0,5'], ['0', 'Không bù']]],
];
const STARS = { 9: [2, 4, 6], 13: [3, 6, 9], 19: [3, 9, 15] };
// G8: the usual order of handicap points, corners first, then the sides, the centre on odd counts.
export function handicapPoints(n, k) {
  const [a, m, b] = STARS[n];
  const c4 = [[b, a], [a, b], [b, b], [a, a]], sides6 = [[a, m], [b, m]], sides8 = [[m, a], [m, b]], mid = [[m, m]];
  const list = { 2: c4.slice(0, 2), 3: c4.slice(0, 3), 4: c4, 5: [...c4, ...mid], 6: [...c4, ...sides6], 7: [...c4, ...sides6, ...mid], 8: [...c4, ...sides6, ...sides8], 9: [...c4, ...sides6, ...sides8, ...mid] }[k] ?? [];
  return list.map(([x, y]) => y * n + x);
}
const COLS = 'ABCDEFGHJKLMNOPQRST';

// G4 keeps every past board; a short hash keeps the saved game small.
// shortcut: two 32-bit FNV hashes, a collision could forbid one legal move; store whole boards if that ever matters.
function hash(cells) {
  let a = 0x811c9dc5, b = 0x9747b28c;
  for (const c of cells) {
    const v = c ? c.s + 1 : 0;
    a = Math.imul(a ^ v, 16777619) >>> 0;
    b = Math.imul(b ^ (v + 7), 2246822507) >>> 0;
  }
  return a.toString(16) + b.toString(16);
}

export function parse(rows, turn = 0) {
  const n = rows.length;
  const cells = rows.join('').split('').map((ch) => (ch === 'X' ? { s: 0 } : ch === 'O' ? { s: 1 } : null));
  return { n, cells, turn, phase: 'play', passes: 0, dead: [], agree: [false, false], done: false, hist: [hash(cells)], last: null };
}

export function create(opts = {}) {
  const n = [9, 13, 19].includes(+opts.mode) ? +opts.mode : 9;
  const k = Math.min(+(opts.opt?.handicap ?? 0), n === 9 ? 5 : 9); // 9x9 has only 5 star points
  const g = parse(Array(n).fill('.'.repeat(n)), 0);
  if (k >= 2) { for (const i of handicapPoints(n, k)) g.cells[i] = { s: 0 }; g.turn = 1; g.hist = [hash(g.cells)]; } // G8: White moves first
  g.komi = opts.opt?.komi != null ? +opts.opt.komi : KOMI;
  return g;
}

const near = (n, i) => {
  const x = i % n, y = Math.floor(i / n), out = [];
  if (x > 0) out.push(i - 1);
  if (x < n - 1) out.push(i + 1);
  if (y > 0) out.push(i - n);
  if (y < n - 1) out.push(i + n);
  return out;
};

function group(n, cells, i) {
  const s = cells[i].s, stones = [i], libs = new Set(), seen = new Set([i]);
  for (let k = 0; k < stones.length; k++) {
    for (const j of near(n, stones[k])) {
      if (!cells[j]) libs.add(j);
      else if (cells[j].s === s && !seen.has(j)) { seen.add(j); stones.push(j); }
    }
  }
  return { stones, libs };
}

// G2/G3: place a stone, remove enemy groups left with no liberty; null if the move is suicide.
function place(n, cells, i, s) {
  const out = [...cells];
  out[i] = { s };
  let taken = 0;
  for (const j of near(n, i)) {
    if (out[j]?.s !== 1 - s) continue;
    const gr = group(n, out, j);
    if (!gr.libs.size) for (const k of gr.stones) { out[k] = null; taken++; }
  }
  if (!group(n, out, i).libs.size) return null;
  return { cells: out, taken };
}

const keyOf = (n, i) => `${i % n},${Math.floor(i / n)}`;
const label = (n, i) => `${COLS[i % n]}${n - Math.floor(i / n)}`;

export const toMove = (g) => (g.done ? [] : g.phase === 'score' ? [0, 1] : [g.turn]);

function legal(g, i, s) {
  if (g.cells[i]) return null;
  const r = place(g.n, g.cells, i, s);
  if (!r || g.hist.includes(hash(r.cells))) return null; // G3, G4
  return r;
}

export function moves(g, side) {
  if (!toMove(g).includes(side)) return [];
  const { n } = g;
  if (g.phase === 'score') {
    const out = g.cells.map((c, i) => (c ? { from: null, to: i, key: `d${keyOf(n, i)}` } : null)).filter(Boolean);
    if (!g.agree[side]) out.push({ key: 'agree', label: 'Đồng ý kết quả' });
    out.push({ key: 'resume', label: 'Đánh tiếp' });
    return out;
  }
  const out = [];
  for (let i = 0; i < n * n; i++) if (legal(g, i, side)) out.push({ from: null, to: i, key: keyOf(n, i) });
  out.push({ key: 'pass', label: 'Bỏ lượt' });
  return out;
}

// G7: area score with the dead stones taken off, komi to White.
export function score(g) {
  const { n } = g, dead = new Set(g.dead);
  const cells = g.cells.map((c, i) => (dead.has(i) ? null : c));
  const pts = [0, 0];
  cells.forEach((c) => { if (c) pts[c.s]++; });
  const seen = new Set();
  for (let i = 0; i < n * n; i++) {
    if (cells[i] || seen.has(i)) continue;
    const area = [i], touch = new Set();
    seen.add(i);
    for (let k = 0; k < area.length; k++) {
      for (const j of near(n, area[k])) {
        if (cells[j]) touch.add(cells[j].s);
        else if (!seen.has(j)) { seen.add(j); area.push(j); }
      }
    }
    if (touch.size === 1) pts[[...touch][0]] += area.length;
  }
  pts[1] += g.komi ?? KOMI;
  return pts;
}

const fmt = (x) => String(x).replace('.', ',');

export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const { n } = g;
  if (key === 'pass') {
    const passes = g.passes + 1;
    const s = { ...g, turn: 1 - side, passes, last: null };
    if (passes >= 2) Object.assign(s, { phase: 'score', dead: [], agree: [false, false] }); // G5
    return { g: s, cap: false, check: false, text: passes >= 2 ? 'bỏ lượt, hai bên chuyển sang đếm điểm' : 'bỏ lượt' };
  }
  if (key === 'resume') return { g: { ...g, phase: 'play', passes: 0, dead: [], agree: [false, false] }, cap: false, check: false, text: 'xin đánh tiếp' };
  if (key === 'agree') {
    const agree = [...g.agree]; agree[side] = true;
    const s = { ...g, agree, done: agree[0] && agree[1] };
    const [b, w] = score(s);
    return { g: s, cap: false, check: false, text: `đồng ý kết quả: Đen ${fmt(b)}, Trắng ${fmt(w)} (đã cộng ${fmt(g.komi ?? KOMI)})` };
  }
  if (key.startsWith('d')) { // G6: toggle a whole group
    const gr = group(n, g.cells, m.to).stones;
    const on = !g.dead.includes(m.to);
    const dead = on ? [...new Set([...g.dead, ...gr])] : g.dead.filter((i) => !gr.includes(i));
    return { g: { ...g, dead, agree: [false, false] }, cap: false, check: false, text: `${on ? 'đánh dấu chết' : 'bỏ dấu chết'} nhóm ở ${label(n, m.to)}` };
  }
  const r = legal(g, m.to, side);
  const s = { ...g, cells: r.cells, turn: 1 - side, passes: 0, hist: [...g.hist, hash(r.cells)], last: { from: null, to: m.to } };
  return { g: s, cap: r.taken > 0, check: false, text: `đặt quân ${label(n, m.to)}${r.taken ? `, ăn ${r.taken} quân` : ''}` };
}

export function end(g) {
  if (!g.done) return null;
  const [b, w] = score(g);
  return { winner: b > w ? 0 : w > b ? 1 : null, reason: 'score' };
}

export function view(g) {
  const dead = new Set(g.dead);
  const out = {
    w: g.n, h: g.n, grid: 'go',
    cells: g.cells.map((c, i) => (c ? { t: dead.has(i) ? '×' : '', s: c.s } : null)),
    last: g.last, check: null,
  };
  if (g.phase === 'score') {
    const [b, w] = score(g);
    out.note = `Đang đếm điểm: Đen ${fmt(b)}, Trắng ${fmt(w)}. Chạm một quân để đánh dấu cả nhóm là quân chết.`;
  }
  return out;
}
