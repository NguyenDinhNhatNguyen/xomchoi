// The imaginary archipelago of Chinh phạt bản đồ: 6 islands, 30 regions. Borders are cut once at load from the points below (Voronoi), so the drawing and the neighbour lists always agree.
export const ISLES = [ // name, bonus troops, centre, radii, tint, regions [name, x, y] inside the unit circle
  { name: 'Đảo Sương', bonus: 3, at: [205, 168], r: [178, 132], tint: '#9fb8c9', regions: [['Mũi Gió', -0.62, -0.3], ['Đồi Sương', 0.02, -0.55], ['Vịnh Bạc', 0.66, -0.2], ['Rừng Thông', 0.3, 0.52], ['Hẻm Đá', -0.38, 0.5]] },
  { name: 'Đảo Lửa', bonus: 4, at: [664, 172], r: [208, 136], tint: '#d99a78', regions: [['Miệng Lửa', 0.02, -0.05], ['Núi Than', -0.62, -0.4], ['Suối Nóng', 0.15, -0.75], ['Thung Đỏ', 0.72, -0.2], ['Cảng Đồng', 0.4, 0.62], ['Bãi Tro', -0.5, 0.5]] },
  { name: 'Đảo Ngọc', bonus: 3, at: [432, 442], r: [148, 122], tint: '#8cc5a8', regions: [['Hồ Gương', -0.45, -0.42], ['Thành Ngọc', 0.45, -0.4], ['Chợ Nổi', 0.42, 0.48], ['Đồng Lúa', -0.42, 0.45]] },
  { name: 'Đảo Rừng', bonus: 4, at: [190, 658], r: [166, 192], tint: '#88b06e', regions: [['Rừng Già', -0.35, -0.68], ['Bến Gỗ', 0.48, -0.5], ['Thác Ba', -0.55, -0.02], ['Gò Voi', 0.4, 0.12], ['Làng Nấm', -0.35, 0.65], ['Đầm Sen', 0.42, 0.68]] },
  { name: 'Đảo Cát', bonus: 3, at: [706, 628], r: [168, 188], tint: '#e0c987', regions: [['Lũy Đá', -0.4, -0.62], ['Vịnh Muối', 0.5, -0.5], ['Ốc Đảo', 0, 0.02], ['Cồn Cát', -0.42, 0.62], ['Giếng Cổ', 0.52, 0.55]] },
  { name: 'Đảo Mây', bonus: 2, at: [452, 842], r: [128, 92], tint: '#b7a6cf', regions: [['Đỉnh Mây', -0.05, -0.55], ['Hang Dơi', -0.62, 0.25], ['Bãi Ốc', 0.1, 0.55], ['Dốc Trăng', 0.66, 0.05]] },
];
const ROUTES = [['Vịnh Bạc', 'Núi Than'], ['Rừng Thông', 'Hồ Gương'], ['Hẻm Đá', 'Rừng Già'], ['Bãi Tro', 'Thành Ngọc'], ['Cảng Đồng', 'Vịnh Muối'], ['Thành Ngọc', 'Lũy Đá'], ['Đồng Lúa', 'Bến Gỗ'], ['Chợ Nổi', 'Đỉnh Mây'], ['Đầm Sen', 'Hang Dơi'], ['Dốc Trăng', 'Cồn Cát']];

const noise = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
const pts = []; // shared corners, so both sides of a border use the same line
const corner = ([x, y]) => { let k = pts.findIndex((p) => Math.hypot(p[0] - x, p[1] - y) < 2); if (k < 0) k = pts.push([x, y]) - 1; return k; };
function cut(poly, a, b) { // the part of poly nearer to a than to b
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, side = (p) => (p[0] - mx) * (a[0] - b[0]) + (p[1] - my) * (a[1] - b[1]), out = [];
  poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], s = side(p), t = side(q); if (s >= 0) out.push(p); if (s * t < 0) out.push([p[0] + (q[0] - p[0]) * s / (s - t), p[1] + (q[1] - p[1]) * s / (s - t)]); });
  return out;
}
function rough(p, q, depth) { // points after p up to q, bent the same way whichever region asks
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
  if (!depth || len < 9) return [q];
  const [a, b] = p[0] + p[1] * 7 < q[0] + q[1] * 7 ? [p, q] : [q, p], k = (noise(a[0] + b[1], a[1] + b[0]) - 0.5) * len * 0.3;
  const m = [(p[0] + q[0]) / 2 - (b[1] - a[1]) / len * k, (p[1] + q[1]) / 2 + (b[0] - a[0]) / len * k];
  return [...rough(p, m, depth - 1), ...rough(m, q, depth - 1)];
}

export const REGIONS = [];
ISLES.forEach((isle, i) => {
  const [cx, cy] = isle.at, [rx, ry] = isle.r, N = 14;
  const shore = Array.from({ length: N }, (_, k) => { const t = k / N * 2 * Math.PI, w = 0.9 + noise(i + 3, k * 5 + 1) * 0.16; return [cx + Math.cos(t) * rx * w, cy + Math.sin(t) * ry * w]; });
  const seeds = isle.regions.map(([, x, y]) => [cx + x * rx, cy + y * ry]);
  isle.list = isle.regions.map(([name], j) => {
    let poly = shore;
    seeds.forEach((s, k) => { if (k !== j) poly = cut(poly, seeds[j], s); });
    const ring = poly.map(corner).filter((c, k, a) => c !== a[(k + 1) % a.length]);
    let area = 0, x = 0, y = 0;
    ring.forEach((c, k) => { const p = pts[c], q = pts[ring[(k + 1) % ring.length]], f = p[0] * q[1] - q[0] * p[1]; area += f; x += (p[0] + q[0]) * f; y += (p[1] + q[1]) * f; });
    return REGIONS.push({ name, isle: i, x: x / area / 3, y: y / area / 3, ring, near: [] }) - 1;
  });
});
for (const r of REGIONS) r.d = `M${pts[r.ring[0]].map((n) => n.toFixed(1)).join(' ')}` + r.ring.flatMap((c, k) => rough(pts[c], pts[r.ring[(k + 1) % r.ring.length]], 4)).map((p) => `L${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('') + 'Z';
const link = (a, b) => { REGIONS[a].near.push(b); REGIONS[b].near.push(a); };
const edges = (r) => r.ring.map((c, k) => [c, r.ring[(k + 1) % r.ring.length]]);
for (const isle of ISLES) for (const a of isle.list) for (const b of isle.list) if (a < b && edges(REGIONS[a]).some(([p, q]) => edges(REGIONS[b]).some(([s, t]) => p === t && q === s && Math.hypot(pts[p][0] - pts[q][0], pts[p][1] - pts[q][1]) > 15))) link(a, b);
export const SEA = ROUTES.map((r) => r.map((n) => REGIONS.findIndex((x) => x.name === n)));
for (const [a, b] of SEA) link(a, b);
for (const r of REGIONS) delete r.ring;
