// Ghép đất, GD1-GD8 in docs/fun-rules.md: lay tiles whose edges match, claim roads, towns and shrines.
import { fail, shuffle, topOf } from './util.js';

export const id = 'land', name = 'Ghép đất', MIN = 2, MAX = 5;
export const SECONDS = [90, 60, 120, 180], START_SEC = 90;
export const MODES = [['full', 'Ván đủ 60 ô'], ['short', 'Ván nhanh 36 ô']];
export const RULES = [['farm', 'Tính điểm nông dân trên đồng', false], ['endless', 'Không giới hạn: Hết ô đất thì xáo thêm, chủ phòng bấm kết thúc', false]]; // GD7, KG1
export const shared = true; // everything on the table is open; only the order of the stack is hidden
export const MEN = 6;

// Our own set. Sides are 0 north, 1 east, 2 south, 3 west. n: copies, c: town pieces, r: roads, m: shrine,
// x: sides whose roads meet (or run into a town) and so cut the field, f: hand-placed spots for people on a field.
const SPEC = [
  { n: 6, r: [[0, 2]] }, { n: 6, r: [[2, 3]] }, { n: 4, r: [[1], [2], [3]], x: [1, 2, 3] }, { n: 2, r: [[0], [1], [2], [3]], x: [0, 1, 2, 3] },
  { n: 3, m: 1 }, { n: 2, m: 1, r: [[2]] },
  { n: 3, c: [[0]] }, { n: 3, c: [[0]], r: [[1, 3]], f: { 3: [22, 36] } }, { n: 3, c: [[0]], r: [[1, 2]] }, { n: 3, c: [[0]], r: [[2, 3]] },
  { n: 3, c: [[0]], r: [[1], [2], [3]], x: [1, 2, 3], f: { 3: [22, 36] } },
  { n: 2, c: [[0], [2]] }, { n: 2, c: [[0], [1]] }, { n: 1, c: [[0], [1]], r: [[2, 3]], f: { 6: [52, 47] } },
  { n: 4, c: [[0, 1]] }, { n: 4, c: [[0, 1]], r: [[2, 3]], f: { 6: [50, 50] } },
  { n: 2, c: [[1, 3]] }, { n: 1, c: [[1, 3]], r: [[0], [2]], x: [0, 2] },
  { n: 3, c: [[0, 1, 3]] }, { n: 2, c: [[0, 1, 3]], r: [[2]], x: [0, 2] }, { n: 1, c: [[0, 1, 2, 3]] },
];
export const START = 7;

// Each side has three points, clockwise: 0-2 north, 3-5 east, 6-8 south, 9-11 west. Towns take all three, a road the middle one.
const at = (p) => { const d = [20, 50, 80][p % 3], s = Math.floor(p / 3); return s === 0 ? [d, 0] : s === 1 ? [100, d] : s === 2 ? [100 - d, 100] : [0, 100 - d]; };
const mid = (s) => at(3 * s + 1);
const mean = (ps) => [0, 1].map((k) => ps.reduce((a, p) => a + p[k], 0) / ps.length);
function townSpot(g) {
  if (g.length === 1) { const [x, y] = mid(g[0]); return [50 + (x - 50) * 0.76, 50 + (y - 50) * 0.76]; }
  if (g.length === 2 && g[1] - g[0] === 1) return [76, 24];
  return g.length === 3 ? [50, 34] : [50, 50];
}
function build({ c = [], r = [], m, x, f = {} }) {
  const segs = [], cuts = [...c, ...r, ...(x ? [x] : [])].filter((g) => g.length > 1).map((g) => [...g].sort());
  const town = new Set(c.flat()), road = new Set(r.flat());
  for (const g of c) segs.push({ t: 'town', p: g.flatMap((s) => [3 * s, 3 * s + 1, 3 * s + 2]), at: townSpot(g), sides: g });
  for (const g of r) segs.push({ t: 'road', p: g.map((s) => 3 * s + 1), at: g.length === 2 ? mean([mid(g[0]), [50, 50], [50, 50], mid(g[1])]) : mean([mid(g[0]), mid(g[0]), [50, 50]]), sides: g });
  if (m) segs.push({ t: 'shrine', p: [], at: [50, 50], sides: [] });
  const zone = (p) => cuts.map((g) => g.filter((s) => 3 * s + 1 < p).length % g.length).join(); // which slice of every cut the point lies in
  const fields = new Map();
  for (let p = 0; p < 12; p++) {
    const s = Math.floor(p / 3);
    if (town.has(s) || (road.has(s) && p % 3 === 1)) continue;
    fields.set(zone(p), [...(fields.get(zone(p)) ?? []), p]);
  }
  for (const p of fields.values()) {
    const key = Object.keys(f).find((k) => p.includes(Number(k)));
    segs.push({ t: 'field', p, at: key ? f[key] : mean(p.map(at)).map((v) => Math.max(11, Math.min(89, v))), sides: [], by: [] });
  }
  // GD7: a town touches the first field met on either side of it, looking past other towns
  segs.forEach((s, i) => {
    if (s.t !== 'town') return;
    for (const side of s.sides) for (const step of [1, -1]) {
      let p = (3 * side + (step > 0 ? 3 : 11)) % 12;
      while (town.has(Math.floor(p / 3)) && !s.sides.includes(Math.floor(p / 3))) p = (p + step + 12) % 12;
      const fd = segs.find((q) => q.t === 'field' && q.p.includes(p));
      if (fd && !fd.by.includes(i)) fd.by.push(i);
    }
  });
  const edge = [0, 1, 2, 3].map((s) => (town.has(s) ? 'town' : road.has(s) ? 'road' : 'field'));
  return { segs, edge };
}
export const TILES = SPEC.map(build);
const STACK = SPEC.flatMap((s, i) => Array(i === START ? s.n - 1 : s.n).fill(i));

const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
const key = (x, y) => `${x},${y}`;
export const mapOf = (cells) => new Map(cells.map((c) => [key(c[0], c[1]), c])); // cell = [x, y, tile, turns]
const edgeOf = (t, r, side) => TILES[t].edge[(side - r + 4) % 4];

export function legal(map, x, y, t, r) { // GD2
  if (map.has(key(x, y))) return false;
  let near = 0;
  for (let s = 0; s < 4; s++) {
    const c = map.get(key(x + DX[s], y + DY[s]));
    if (!c) continue;
    near++;
    if (edgeOf(t, r, s) !== edgeOf(c[2], c[3], (s + 2) % 4)) return false;
  }
  return near > 0;
}
export function spots(map, t) { // every place the tile fits, with the turns that work there
  const out = new Map();
  for (const [x, y] of map.values()) for (let s = 0; s < 4; s++) {
    const a = x + DX[s], b = y + DY[s];
    if (map.has(key(a, b)) || out.has(key(a, b))) continue;
    out.set(key(a, b), { x: a, y: b, rs: [0, 1, 2, 3].filter((r) => legal(map, a, b, t, r)) });
  }
  return [...out.values()].filter((p) => p.rs.length);
}

// Follow one road, town or field across tiles.
export function trace(map, x, y, i) {
  const seen = new Set([`${x},${y},${i}`]), segs = [[x, y, i]], tiles = new Set();
  let open = 0;
  for (let q = 0; q < segs.length; q++) {
    const [cx, cy, ci] = segs[q], c = map.get(key(cx, cy)), sg = TILES[c[2]].segs[ci];
    tiles.add(key(cx, cy));
    for (const p0 of sg.p) {
      const p = (p0 + 3 * c[3]) % 12, s = Math.floor(p / 3), n = map.get(key(cx + DX[s], cy + DY[s]));
      if (!n) { open++; continue; }
      const back = (((s + 2) % 4) * 3 + (2 - (p % 3)) - 3 * n[3] + 12) % 12;
      const j = TILES[n[2]].segs.findIndex((g) => g.p.includes(back)), k = `${n[0]},${n[1]},${j}`;
      if (j >= 0 && !seen.has(k)) { seen.add(k); segs.push([n[0], n[1], j]); }
    }
  }
  return { segs, seen, tiles: tiles.size, open };
}
export const around = (map, x, y) => { let n = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (map.has(key(x + a, y + b))) n++; return n; }; // counts the shrine's own tile
const menOn = (men, seen) => men.filter((m) => seen.has(`${m[1]},${m[2]},${m[3]}`)); // man = [player, x, y, segment]

export function choices(map, men, x, y, farm) { // GD3
  return TILES[map.get(key(x, y))[2]].segs.flatMap((s, i) => ((s.t !== 'field' || farm) && !menOn(men, trace(map, x, y, i).seen).length ? [i] : []));
}

export function create(seats, opts, rng) {
  const g = {
    seats: [...seats], farm: !!opts?.rules?.farm, endless: !!opts?.rules?.endless, deck: shuffle(STACK, rng).slice(0, opts?.mode === 'short' ? 35 : 59), cells: [[0, 0, START, 0]], men: [],
    turn: 0, phase: 'tile', tile: null, last: null, tossed: 0, done: false,
    by: Object.fromEntries(seats.map((u) => [u, { road: 0, town: 0, shrine: 0, field: 0 }])),
  };
  draw(g, rng);
  return g;
}
const sum = (o) => o.road + o.town + o.shrine + o.field;
const scores = (g) => Object.fromEntries(g.seats.map((u) => [u, sum(g.by[u])]));
export const free = (g, u) => MEN - g.men.filter((m) => m[0] === u).length;
export const waitingOn = (g) => (g.done ? [] : [g.seats[g.turn]]);

function pay(g, men, kind, pts) { // GD5
  if (!men.length || !pts) return [];
  const n = {};
  for (const [u] of men) n[u] = (n[u] ?? 0) + 1;
  const best = Math.max(...Object.values(n)), who = Object.keys(n).filter((u) => n[u] === best);
  for (const u of who) g.by[u][kind] += pts;
  return who;
}
const LABEL = { road: 'đường', town: 'thành', shrine: 'miếu' };
const tell = (who, pts) => (who.length ? `${who.map((u) => `{${u}}`).join(' và ')} được ${pts} điểm` : 'không có ai trên đó');

function settle(g) { // GD4: only what touches the new tile can have been finished
  const map = mapOf(g.cells), [x, y] = g.last, said = [], did = new Set();
  TILES[map.get(key(x, y))[2]].segs.forEach((s, i) => {
    if (!LABEL[s.t] || s.t === 'shrine' || did.has(i)) return;
    const f = trace(map, x, y, i);
    f.segs.forEach(([a, b, j]) => { if (a === x && b === y) did.add(j); });
    if (f.open) return;
    const men = menOn(g.men, f.seen), pts = f.tiles * (s.t === 'town' ? 2 : 1);
    said.push(`xong ${LABEL[s.t]} ${f.tiles} ô, ${tell(pay(g, men, s.t, pts), pts)}`);
    g.men = g.men.filter((m) => !men.includes(m));
  });
  for (const m of [...g.men]) {
    if (TILES[map.get(key(m[1], m[2]))[2]].segs[m[3]].t !== 'shrine' || around(map, m[1], m[2]) < 9) continue;
    said.push(`xong miếu, ${tell(pay(g, [m], 'shrine', 9), 9)}`);
    g.men = g.men.filter((o) => o !== m);
  }
  return said;
}

function draw(g, rng) {
  const map = mapOf(g.cells);
  g.tile = null;
  if (g.endless && !g.deck.length) g.deck = shuffle(STACK, rng); // KG1
  while (g.deck.length && g.tile == null) { const t = g.deck.pop(); if (spots(map, t).length) g.tile = t; else g.tossed++; }
  g.phase = 'tile';
  if (g.tile == null) finish(g, map);
}
function finish(g, map) { // GD6, GD7
  g.done = true;
  const seen = new Set();
  for (const m of g.men) {
    const k = `${m[1]},${m[2]},${m[3]}`, t = TILES[map.get(key(m[1], m[2]))[2]].segs[m[3]].t;
    if (seen.has(k)) continue;
    if (t === 'shrine') { pay(g, [m], t, around(map, m[1], m[2])); continue; }
    const f = trace(map, m[1], m[2], m[3]);
    f.seen.forEach((s) => seen.add(s));
    pay(g, menOn(g.men, f.seen), t, t === 'field' ? 3 * townsBy(map, f).filter((c) => !c.open).length : f.tiles);
  }
}
export function townsBy(map, field) {
  const seen = new Set(), out = [];
  for (const [x, y, i] of field.segs) for (const j of TILES[map.get(key(x, y))[2]].segs[i].by) {
    if (seen.has(`${x},${y},${j}`)) continue;
    const c = trace(map, x, y, j);
    c.seen.forEach((s) => seen.add(s));
    out.push(c);
  }
  return out;
}
function next(g, rng) {
  const said = settle(g);
  g.turn = (g.turn + 1) % g.seats.length;
  draw(g, rng);
  return { g, text: said.length ? said.join('. ') : null };
}

export function stop(g) { g.tile = null; finish(g, mapOf(g.cells)); }

export function apply(g, u, act, rng) {
  if (g.done || g.seats[g.turn] !== u) fail('Chưa tới lượt bạn');
  if (act?.kind === 'tile' && g.phase === 'tile') {
    const [x, y, r] = [act.x, act.y, act.r];
    if (![x, y, r].every(Number.isInteger) || r < 0 || r > 3 || !legal(mapOf(g.cells), x, y, g.tile, r)) fail('Ô này không khớp ở đó');
    g.cells.push([x, y, g.tile, r]);
    g.last = [x, y];
    g.phase = 'man';
    if (!free(g, u) || !choices(mapOf(g.cells), g.men, x, y, g.farm).length) return next(g, rng);
    return { g, text: null };
  }
  if (act?.kind === 'man' && g.phase === 'man') {
    if (act.s != null) {
      if (!choices(mapOf(g.cells), g.men, ...g.last, g.farm).includes(act.s)) fail('Không đặt người ở đó được');
      g.men.push([u, ...g.last, act.s]);
    }
    return next(g, rng);
  }
  fail('Không hiểu thao tác này');
}
export function timeout(g, rng) { // GD8
  const u = g.seats[g.turn];
  if (g.phase === 'man') return { ...apply(g, u, { kind: 'man', s: null }, rng), by: u };
  const p = spots(mapOf(g.cells), g.tile)[0];
  const r = apply(g, u, { kind: 'tile', x: p.x, y: p.y, r: p.rs[0] }, rng);
  if (!g.done && g.phase === 'man') return { ...next(g, rng), by: u };
  return { ...r, by: u };
}
export function end(g) {
  if (!g.done) return null;
  const s = scores(g), winners = topOf(s);
  return { winners, losers: g.seats.filter((u) => !winners.includes(u)), text: `${s[winners[0]]} điểm` };
}
export const view = (g, u) => (u ? {} : {
  farm: g.farm, cells: g.cells, men: g.men, turn: g.seats[g.turn], phase: g.phase, tile: g.tile, last: g.last, left: g.deck.length, tossed: g.tossed,
  scores: scores(g), by: g.by, free: Object.fromEntries(g.seats.map((p) => [p, free(g, p)])), done: g.done, endless: g.endless,
});
