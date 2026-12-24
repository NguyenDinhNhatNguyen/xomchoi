// The island's geometry for Khai hoang đảo: 19 hexes, 54 corners, 72 edges. Shared by the engine, the bot and the screen.
const R3 = Math.sqrt(3);
export const HEX = [], CORNER = [], EDGE = [];
const cid = new Map(), eid = new Map();
for (let r = -2; r <= 2; r++) for (let q = Math.max(-2, -2 - r); q <= Math.min(2, 2 - r); q++) {
  const x = R3 * (q + r / 2), y = 1.5 * r, h = HEX.length;
  const c = [0, 1, 2, 3, 4, 5].map((k) => {
    const a = (Math.PI / 180) * (60 * k - 90), cx = x + Math.cos(a), cy = y + Math.sin(a), key = `${Math.round(cx * 100)},${Math.round(cy * 100)}`;
    if (!cid.has(key)) { cid.set(key, CORNER.length); CORNER.push({ x: cx, y: cy, h: [], e: [], n: [] }); }
    CORNER[cid.get(key)].h.push(h);
    return cid.get(key);
  });
  const e = c.map((a, k) => {
    const b = c[(k + 1) % 6], key = [a, b].sort((m, n) => m - n).join();
    if (!eid.has(key)) { eid.set(key, EDGE.length); EDGE.push({ a, b, h: [] }); for (const [m, n] of [[a, b], [b, a]]) { CORNER[m].e.push(eid.get(key)); CORNER[m].n.push(n); } }
    EDGE[eid.get(key)].h.push(h);
    return eid.get(key);
  });
  HEX.push({ x, y, c, e });
}
export const NEXT = HEX.map((h, i) => HEX.flatMap((o, j) => (j !== i && o.e.some((e) => h.e.includes(e)) ? [j] : [])));
const mid = (e) => [(CORNER[e.a].x + CORNER[e.b].x) / 2, (CORNER[e.a].y + CORNER[e.b].y) / 2];
const coast = EDGE.map((e, i) => i).filter((i) => EDGE[i].h.length === 1).sort((i, j) => Math.atan2(...mid(EDGE[i])) - Math.atan2(...mid(EDGE[j])));
export const PORT_EDGES = [0, 3, 7, 10, 13, 17, 20, 23, 27].map((k) => coast[k]);
