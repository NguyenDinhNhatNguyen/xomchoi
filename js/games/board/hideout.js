// Trận giấu quân, rules GQ1-GQ9 in docs/board-rules.md. Pure functions.
// Cell index = y * n + x. Đỏ (side 0) sits at the bottom and moves first.
// Pieces: '2'-'9' and 'T' (10) ranks, 'S' gián điệp, 'B' bom, 'F' cờ. c.open: the other side has seen it. c.went: it has moved.
// Keys "from-to" (a swap while setting up), and 'attack' 'defend' 'random' 'ready' in the setup.
import { cellName } from './coords.js';
export const id = 'hideout';
export const name = 'Trận giấu quân';
export const SIDES = ['Đỏ', 'Xanh'];
export const MODES = [['full', 'Đủ 40 quân (bàn 10x10)'], ['quick', 'Ván nhanh 10 quân (bàn 8x8)']];
export const RULES = [['cover', 'Đánh xong thì úp lại, ai nhớ được thì có lợi', false]];
export const NAME = { T: 'Nguyên soái', 9: 'Đại tướng', 8: 'Đại tá', 7: 'Thiếu tá', 6: 'Đại úy', 5: 'Trung úy', 4: 'Trung sĩ', 3: 'Công binh', 2: 'Trinh sát', S: 'Gián điệp', B: 'Bom', F: 'Cờ' };
const ORDER = 'T98765432SBF', QUIET = 200, SETUP = [['attack', 'Thế công'], ['defend', 'Thế thủ'], ['random', 'Ngẫu nhiên'], ['ready', 'Xếp xong']];
const lake = (n, xs, ys) => new Set(ys.flatMap((y) => xs.map((x) => y * n + x)));
// GQ1. Ready-made set-ups, back row first; mirrored left to right half of the time.
const CONFIG = {
  full: { n: 10, rows: 4, lakes: lake(10, [2, 3, 6, 7], [4, 5]), defend: ['BFB233B4B3', '2B4S854B23', '572T367542', '6285629726'], attack: ['32BFB343B3', '4B5B4S52B4', '57232' + '8T256', '2697268762'] },
  quick: { n: 8, rows: 2, lakes: lake(8, [2, 5], [3, 4]), defend: ['.3FB2.3.', '2.6ST.9.'], attack: ['3..BF3.2', '.TS.6.92'] },
};
const conf = (g) => CONFIG[g.mode];
export const piecesOf = (n) => [...new Set(Object.values(CONFIG).find((c) => c.n === n).attack.join(''))].filter((p) => p !== '.');
const zone = (C, s) => Array.from({ length: C.rows * C.n }, (_, k) => (s === 0 ? C.n * C.n - 1 - k : k));

function deal(C, cells, s, how, rng) {
  const spots = zone(C, s), flip = rng() < 0.5;
  for (const i of spots) cells[i] = null;
  if (how === 'random') {
    const men = [...C.defend.join('')].filter((p) => p !== '.' && p !== 'F'), pick = () => { let i; do i = spots[Math.floor(rng() * spots.length)]; while (cells[i]); return i; };
    cells[spots[Math.floor(rng() * C.n)]] = { s, p: 'F' }; // even a random army keeps its flag at the back
    for (const p of men) cells[pick()] = { s, p };
    return;
  }
  C[how].forEach((row, r) => [...row].forEach((p, x) => { if (p !== '.') cells[spots[r * C.n + (flip ? C.n - 1 - x : x)]] = { s, p }; }));
}

export function create(opts = {}, rng = Math.random) {
  const mode = opts.mode === 'quick' ? 'quick' : 'full', C = CONFIG[mode], cells = Array(C.n * C.n).fill(null);
  for (const s of [0, 1]) deal(C, cells, s, rng() < 0.5 ? 'attack' : 'defend', rng);
  return { mode, cover: !!opts.rules?.cover, cells, phase: 'setup', ready: [false, false], turn: 0, quiet: 0, trail: [null, null], lost: [[], []], last: null, over: null };
}
export const toMove = (g) => (g.over ? [] : g.phase === 'setup' ? [0, 1].filter((s) => !g.ready[s]) : [g.turn]);

function walks(g, side) { // GQ3
  const { n, lakes } = conf(g), out = [];
  g.cells.forEach((c, i) => {
    if (c?.s !== side || c.p === 'B' || c.p === 'F') return;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = 1; k <= (c.p === '2' ? n : 1); k++) {
      const x = (i % n) + dx * k, y = Math.floor(i / n) + dy * k, to = y * n + x;
      if (x < 0 || y < 0 || x >= n || y >= n || lakes.has(to) || g.cells[to]?.s === side) break;
      out.push({ from: i, to, key: `${i}-${to}`, cap: !!g.cells[to] });
      if (g.cells[to]) break;
    }
  });
  const t = g.trail[side]; // GQ8
  const free = t?.n >= 3 ? out.filter((m) => m.from !== t.at || m.to !== t.other) : out;
  return free.length ? free : out;
}
export function moves(g, side) {
  if (!toMove(g).includes(side)) return [];
  if (g.phase === 'play') return walks(g, side);
  const spots = zone(conf(g), side);
  return [...spots.flatMap((a) => (g.cells[a] ? spots.filter((b) => b !== a).map((b) => ({ from: a, to: b, key: `${a}-${b}` })) : [])), ...SETUP.map(([key, label]) => ({ key, label }))];
}
// 1,560 swaps are too many to send at every step: the screen makes them from view().swap.
export const sent = (g, side) => (g.phase === 'setup' ? moves(g, side).filter((m) => m.label) : moves(g, side));

// GQ4, GQ5: 'a' the attacker wins, 'd' the defender stays, 'both' both are lost.
const rank = (p) => (p === 'T' ? 10 : p === 'S' ? 1 : +p);
export function fight(a, d) {
  if (d === 'F') return 'a';
  if (d === 'B') return a === '3' ? 'a' : 'd';
  if (a === 'S' && d === 'T') return 'a';
  return a === d ? 'both' : rank(a) > rank(d) ? 'a' : 'd';
}

export function apply(g, side, key, rng = Math.random) {
  const m = moves(g, side).find((x) => x.key === key), { n } = conf(g), at = (i) => cellName(i, n, n);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const cells = [...g.cells];
  if (g.phase === 'setup') {
    if (key === 'ready') { const ready = g.ready.map((r, s) => r || s === side), go = ready[0] && ready[1]; return { g: { ...g, ready, phase: go ? 'play' : 'setup' }, cap: false, check: false, text: `xếp quân xong${go ? ', bắt đầu đánh' : ''}` }; }
    if (m.label) deal(conf(g), cells, side, key, rng); else [cells[m.from], cells[m.to]] = [cells[m.to], cells[m.from]];
    return { g: { ...g, cells }, cap: false, check: false, hush: 'xếp lại quân', text: m.label ?? `đổi chỗ ${at(m.from)} và ${at(m.to)}` }; // hush: what the others read
  }
  if (g.cover) cells.forEach((c, i) => { if (c?.open) cells[i] = { ...c, open: false }; }); // GQ7
  const c = { ...cells[m.from], went: true }, t = cells[m.to], lost = g.lost.map((l) => [...l]);
  let text = `${at(m.from)} → ${at(m.to)}`, over = null;
  cells[m.from] = null;
  if (!t) cells[m.to] = c;
  else {
    const r = fight(c.p, t.p);
    if (r !== 'a') lost[side].push(c.p);
    if (r !== 'd') lost[1 - side].push(t.p);
    cells[m.to] = r === 'both' ? null : { ...(r === 'a' ? c : t), open: true };
    text += t.p === 'F' ? `: ${NAME[c.p]} cướp được Cờ` : `: ${NAME[c.p]} đánh ${NAME[t.p]}, ${r === 'both' ? 'cả hai cùng mất' : r === 'a' ? `${NAME[t.p]} bị loại` : `${NAME[c.p]} bị loại`}`;
    if (t.p === 'F') over = { winner: side, reason: 'flag' };
  }
  const trail = [...g.trail], p = trail[side];
  trail[side] = !t && p && p.at === m.from && p.other === m.to ? { at: m.to, other: m.from, n: p.n + 1 } : { at: m.to, other: m.from, n: 1 };
  return { g: { ...g, cells, lost, trail, over, turn: 1 - side, quiet: t ? 0 : g.quiet + 1, last: { from: m.from, to: m.to } }, cap: !!t, check: false, text };
}

export function end(g) {
  if (g.over || g.phase === 'setup') return g.over;
  if (!walks(g, g.turn).length) return { winner: 1 - g.turn, reason: 'nomoves' }; // GQ6
  return g.quiet >= QUIET ? { winner: null, reason: 'nofight' } : null; // GQ9
}

const tally = (l) => [...ORDER].flatMap((p) => { const k = l.filter((x) => x === p).length; return k ? [{ t: p, name: NAME[p], n: k }] : []; });
export function view(g, side) {
  const { n, lakes } = conf(g), over = !!end(g), show = (c) => over || c.s === side || c.open;
  const b = {
    w: n, h: n, grid: 'hideout', terrain: g.cells.map((_, i) => (lakes.has(i) ? 'lake' : null)), last: g.last, lost: g.lost.map(tally),
    cells: g.cells.map((c) => (c ? (show(c) ? { t: c.p, s: c.s, ...(c.s === side && c.open && !over && { seen: true }) } : { t: '?', s: c.s, hid: true }) : null)),
  };
  if (g.phase === 'setup') {
    b.hint = 'Chạm một quân rồi chạm ô khác trong vùng của bạn để đổi chỗ. Vừa ý thì bấm Xếp xong.';
    if (side != null && !g.ready[side]) b.swap = zone(conf(g), side);
  }
  return b;
}

// ---------- bot: works from what this side may see ----------
const WORTH = { T: 40, 9: 30, 8: 20, 7: 14, 6: 10, 5: 7, 4: 5, 3: 9, 2: 3, S: 12, B: 8, F: 400 };
export function pick(g, side, level, rng) {
  if (g.phase === 'setup') return 'ready';
  const C = conf(g), n = C.n, foe = 1 - side, all = [...C.defend.join('')].filter((p) => p !== '.');
  const men = g.cells.flatMap((c, i) => (c?.s === foe ? [{ i, p: c.open ? c.p : null, went: !!c.went }] : [])); // p null: unknown
  const pool = [...all]; for (const p of [...g.lost[foe], ...men.map((m) => m.p).filter(Boolean)]) pool.splice(pool.indexOf(p), 1);
  const guess = (m) => (m.p ? [m.p] : m.went ? pool.filter((p) => p !== 'B' && p !== 'F') : pool);
  const gain = new Map(); // expected value of attacking m with piece a
  const ev = (a, m) => {
    const k = `${a}${m.i}`; if (gain.has(k)) return gain.get(k);
    const list = guess(m), v = list.reduce((sum, d) => { const r = fight(a, d); return sum + (r !== 'd' ? WORTH[d] : 0) - (r !== 'a' ? WORTH[a] : 0); }, 0) / Math.max(1, list.length) + (m.p ? 0 : 1.5); // looking is worth something
    gain.set(k, v); return v;
  };
  const dist = (a, b) => Math.abs((a % n) - (b % n)) + Math.abs(Math.floor(a / n) - Math.floor(b / n));
  const pull = (p, i) => Math.max(0, ...men.map((m) => Math.max(0, ev(p, m)) / (dist(i, m.i) + 1))); // how good this square is for hunting
  const fear = (p, i) => (level === 'easy' ? 0 : men.reduce((worst, m) => (m.p && m.p !== 'B' && m.p !== 'F' && dist(i, m.i) === 1 && fight(m.p, p) === 'a' ? Math.max(worst, WORTH[p]) : worst), 0));
  const noise = { easy: 8, medium: 2, hard: 0.6 }[level];
  let best = null, top = -Infinity;
  for (const m of walks(g, side)) {
    const { p, open } = g.cells[m.from], target = m.cap && men.find((x) => x.i === m.to);
    const forward = (side === 0 ? m.from - m.to : m.to - m.from) / n;
    let v = target ? ev(p, target) * 1.5 : 2 * (pull(p, m.to) - pull(p, m.from)) + 0.15 * forward - (g.trail[side]?.at === m.from && g.trail[side].other === m.to ? 3 : 0);
    v += fear(p, m.from) - (target && ev(p, target) > 0 ? 0 : fear(p, m.to));
    if (level === 'hard' && !open && WORTH[p] >= 20 && !target) v -= 1; // keep the strong ones secret a little longer
    v += rng() * noise + (g.quiet > 60 && m.cap ? 6 : 0);
    if (v > top) { top = v; best = m.key; }
  }
  return best;
}
