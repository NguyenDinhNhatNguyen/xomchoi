// Ma sói "Ngôi làng" mode (docs/wolf-rules.md, NL1-NL10). Pure functions, same shape as onenight.js.
// Phases: night -> discuss -> (vote, from day 2) -> night ... -> over. Using a power means visiting a house.
// Người hoang tưởng is stored as role "dreamer" with a fake role: nothing sent to players may show it before the end.

export const VROLES = {
  doctor: { name: 'Thầy thuốc', side: 'village', desc: 'Ghé một nhà. Đêm đó chủ nhà bị tấn công thì được cứu. Không tự cứu mình.', ask: 'Đêm nay cứu ai?' },
  locker: { name: 'Người khóa cửa', side: 'village', desc: 'Khóa cửa một nhà. Đêm đó chủ nhà không ra ngoài được.', ask: 'Khóa cửa nhà ai?' },
  sentry: { name: 'Người canh đêm', side: 'village', desc: 'Canh một nhà. Sáng ra biết những ai đã ghé nhà đó.', ask: 'Canh nhà ai?' },
  finder: { name: 'Người dò la', side: 'village', desc: 'Dò một người. Sáng ra nhận hai vai, trong đó có một vai là thật.', ask: 'Dò la ai?' },
  trapper: { name: 'Người đặt bẫy', side: 'village', desc: 'Đặt bẫy ở một nhà. Một người khách ghé nhà đó mất năng lực đêm nay.', ask: 'Đặt bẫy ở nhà ai?' },
  inciter: { name: 'Người xúi giục', side: 'village', desc: 'Hai lần mỗi ván, từ đêm 2: một người bắt đầu ngày mai với sẵn 2 phiếu.', ask: 'Xúi cả làng nghi ai?' },
  dreamer: { name: 'Người hoang tưởng', side: 'village', desc: 'Tưởng mình có một vai khác. Năng lực không có tác dụng, kết quả nhận được là ngẫu nhiên. Hết ván mới biết.' },
  wolf: { name: 'Ma Sói', side: 'wolf', desc: 'Biết mặt đồng bọn. Mỗi đêm chọn đi cắn hoặc dùng nghề riêng. Cả bầy cắn tối đa một người mỗi đêm.' },
  survivor: { name: 'Kẻ sống sót', side: 'solo', desc: 'Tự bảo vệ mình được 3 đêm. Còn sống tới cuối ván là thắng, phe nào thắng cũng được.' },
  killer: { name: 'Kẻ sát nhân', side: 'solo', desc: 'Mỗi đêm giết một người. Khóa cửa và bẫy không cản được. Thắng khi chỉ còn một mình.', ask: 'Đêm nay giết ai?' },
  bomber: { name: 'Kẻ đặt pháo', side: 'solo', desc: 'Mỗi đêm giấu một quả pháo ở một nhà, hoặc ở nhà châm cho nổ hết. Thắng khi chỉ còn một mình.', ask: 'Giấu pháo ở nhà ai?' },
};
// NL4: what a wolf does instead of biting.
export const TRADES = {
  locker: { name: 'khóa cửa', desc: 'Chủ nhà không ra ngoài được đêm nay.' }, sentry: { name: 'canh đêm', desc: 'Biết ai ghé nhà đó.' },
  finder: { name: 'dò la', desc: 'Nhận hai vai, một vai là thật.' }, trapper: { name: 'đặt bẫy', desc: 'Một người khách mất năng lực đêm nay.' },
  inciter: { name: 'xúi giục', desc: 'Hai lần, từ đêm 2: người đó bắt đầu ngày mai với 2 phiếu.' },
  eraser: { name: 'xóa dấu', desc: 'Người đó chết đêm nay hoặc ngày mai thì cả làng không biết vai.' },
  framer: { name: 'đổ tội', desc: 'Người đó chết đêm nay hoặc ngày mai thì hiện thành Ma Sói.' },
};
export const MIN = 5, MAX = 12;
export const SOLO = ['survivor', 'killer', 'bomber'];
export const DEFAULT_ON = Object.fromEntries(Object.keys(VROLES).filter((r) => r !== 'wolf').map((r) => [r, !SOLO.includes(r)]));
const FILL = ['doctor', 'locker', 'sentry', 'finder', 'trapper', 'inciter'], AGAIN = ['finder', 'locker', 'sentry', 'trapper', 'doctor'];
const FAKES = ['doctor', 'locker', 'sentry', 'finder', 'trapper']; // NL3: never inciter, the whole village would see it fail
const FIRST = ['locker', 'trapper', 'killer']; // act before traps snap shut

const pick = (xs, rng) => xs[Math.floor(rng() * xs.length)];
const shuffled = (a, rng) => a.map((x) => [rng(), x]).sort((p, q) => p[0] - q[0]).map(([, x]) => x);
const alive = (s) => s.seats.filter((u) => s.players[u].alive);
const isWolf = (s, u) => s.players[u].role === 'wolf';
const known = (p) => (p.role === 'dreamer' ? p.fake : p.role); // the role everyone, its owner included, believes
const job = (p) => p.trade ?? known(p);

// NL9
export const wolvesFor = (n) => (n <= 6 ? 1 : n <= 9 ? 2 : 3);
export function suggestSet(n, on = DEFAULT_ON) {
  const out = Array(wolvesFor(n)).fill('wolf');
  out.push(...SOLO.filter((r) => on[r]));
  if (on.dreamer && n >= 6) out.push('dreamer');
  const fill = [...FILL, ...AGAIN, ...AGAIN].filter((r) => on[r]);
  while (out.length < n && fill.length) out.push(fill.shift());
  return out;
}

// roles: 'wolf:locker' and 'dreamer:sentry' fix the trade or the fake role (used by tests).
export function createVillage({ seats, on = DEFAULT_ON, roles, shuffle = true, rng = Math.random }) {
  const n = seats.length;
  if (n < MIN || n > MAX) throw new Error(`Chế độ Ngôi làng cần ${MIN}-${MAX} người`);
  roles ??= suggestSet(n, on);
  const plain = roles.map((r) => r.split(':')[0]);
  if (roles.length !== n || !plain.every((r) => VROLES[r])) throw new Error('Chưa đủ vai phe Dân cho số người này, hãy bật thêm vai');
  if (plain.filter((r) => VROLES[r].side === 'village').length < 3) throw new Error('Cần ít nhất 3 người phe Dân, hãy bớt vai phe riêng');
  const fakes = FAKES.filter((r) => plain.includes(r)); // a role nobody else could have would give it away
  if (plain.includes('dreamer') && !fakes.length) throw new Error('Có Người hoang tưởng thì cần thêm một vai Dân khác');
  const deck = shuffle ? shuffled(roles, rng) : roles, trades = shuffled(Object.keys(TRADES), rng);
  const players = Object.fromEntries(seats.map((u, i) => {
    const [role, extra] = deck[i].split(':'), p = { role, house: i + 1, alive: true };
    if (role === 'wolf') p.trade = extra ?? trades.pop();
    if (role === 'dreamer') p.fake = extra ?? pick(fakes, rng);
    if (job(p) === 'inciter') p.left = 2;
    if (role === 'survivor') p.left = 3;
    return [u, p];
  }));
  return {
    mode: 'village', seats: [...seats], players, roleList: plain, phase: 'night', n: 1, step: 1, acts: {},
    notes: Object.fromEntries(seats.map((u) => [u, []])), lines: [], bombs: [], marks: {}, incited: {}, winner: null, won: null,
  };
}

const canIncite = (s, p) => s.n > 1 && p.left > 0;
export function actionFor(s, u) {
  const p = s.players[u];
  if (!p?.alive) return null;
  if (s.phase === 'vote') return { kind: 'vote', options: alive(s) };
  if (s.phase !== 'night') return null;
  const options = alive(s).filter((v) => v !== u), j = job(p);
  const a = { kind: 'house', options };
  if (p.role === 'wolf') Object.assign(a, { bite: options.filter((v) => !isWolf(s, v)), trade: j !== 'inciter' || canIncite(s, p) });
  if (j === 'inciter') Object.assign(a, { left: p.left, can: canIncite(s, p) });
  if (p.role === 'survivor') Object.assign(a, { left: p.left, protect: p.left > 0 });
  if (p.role === 'bomber') Object.assign(a, { options: options.filter((v) => !s.bombs.includes(v)), bombs: s.bombs.filter((v) => s.players[v].alive) });
  return a;
}

export function submit(s, u, act = {}) {
  const a = actionFor(s, u);
  if (!a) throw new Error('Bạn không có lượt lúc này');
  const bad = (m) => { throw new Error(m); };
  const clean = {};
  if (act.target != null) {
    if (!a.options.includes(act.target)) bad('Không chọn nhà này được');
    clean.target = act.target;
    if (a.bite) {
      if (!['bite', 'trade'].includes(act.use)) bad('Chọn cắn hoặc dùng nghề');
      if (act.use === 'bite' && !a.bite.includes(act.target)) bad('Không cắn đồng bọn');
      if (act.use === 'trade' && !a.trade) bad('Đêm nay chưa dùng nghề được');
      clean.use = act.use;
    }
  } else if (act.protect) { if (!a.protect) bad('Đã hết lượt tự bảo vệ'); clean.protect = true; }
  else if (act.detonate) { if (!a.bombs?.length) bad('Chưa giấu quả pháo nào'); clean.detonate = true; }
  return { ...s, acts: { ...s.acts, [u]: clean } };
}

export const ready = (s) => ['night', 'vote'].includes(s.phase) && alive(s).every((u) => s.acts[u]);

export function advance(s0, rng = Math.random) {
  const s = structuredClone(s0), acts = s.acts;
  s.acts = {};
  s.step++;
  if (s.phase === 'night') return night(s, acts, rng);
  if (s.phase === 'discuss' && s.n > 1) { s.phase = 'vote'; return s; }
  if (s.phase === 'vote') count(s, acts);
  if (s.phase === 'over') return s;
  s.phase = 'night';
  s.n++;
  s.incited = {};
  return s;
}

// NL6
function night(s, acts, rng) {
  const live = alive(s), P = s.players, tell = (u, x) => s.notes[u].push({ n: s.n, ...x });
  const out = {}; // who is out tonight: uid -> [house owner, what for]
  for (const u of live) {
    const t = acts[u]?.target, p = P[u];
    if (!t) continue;
    const j = job(p);
    out[u] = [t, acts[u].use === 'bite' ? 'bite' : p.role === 'survivor' || (j === 'inciter' && !canIncite(s, p)) ? 'visit' : j];
  }
  const doing = (j) => live.filter((u) => out[u]?.[1] === j), real = (u) => P[u].role !== 'dreamer';
  // Lockers leave first, so they cannot be locked in. The same holds for a dreamer who believes to be one.
  for (const t of new Set(doing('locker').filter(real).map((u) => out[u][0]))) {
    if (!out[t] || ['locker', 'killer'].includes(out[t][1])) continue;
    delete out[t];
    tell(t, { t: 'locked' });
  }
  // The pack bites one house: the most wanted, by one wolf who asked for it. The other biters stay home.
  const biters = doing('bite'), tally = {};
  for (const u of biters) tally[out[u][0]] = (tally[out[u][0]] || 0) + 1;
  const top = Object.keys(tally).filter((t) => tally[t] === Math.max(...Object.values(tally)));
  const prey = top.length ? pick(top, rng) : null, fang = prey && pick(biters.filter((u) => out[u][0] === prey), rng);
  for (const u of biters) if (u !== fang) delete out[u];
  const trapped = new Set();
  for (const u of doing('trapper').filter(real)) {
    const guests = live.filter((v) => v !== u && out[v]?.[0] === out[u][0] && !FIRST.includes(out[v][1]) && !trapped.has(v));
    if (guests.length) trapped.add(pick(guests, rng));
  }
  for (const u of trapped) tell(u, { t: 'trapped' });
  const works = (j) => doing(j).filter((u) => real(u) && !trapped.has(u)).map((u) => [u, out[u][0]]);
  const hit = works('killer').map(([, t]) => t);
  for (const [, t] of works('bomber')) s.bombs.push(t);
  if (live.some((u) => acts[u]?.detonate)) { hit.push(...s.bombs.filter((t) => P[t].alive)); s.bombs = []; }
  hit.push(...works('bite').map(([, t]) => t));
  s.marks = {}; // lasts until the end of the next day
  for (const [, t] of works('framer')) s.marks[t] = 'framed';
  for (const [, t] of works('eraser')) s.marks[t] = 'erased';
  const safe = new Set(works('doctor').map(([, t]) => t));
  for (const u of live) if (acts[u]?.protect) { safe.add(u); P[u].left--; }
  for (const [u, t] of works('inciter')) { P[u].left--; s.incited[t] = (s.incited[t] || 0) + 2; }
  const labels = [...new Set(s.roleList.filter((r) => r !== 'dreamer'))];
  for (const u of doing('finder').filter((x) => !trapped.has(x))) {
    const t = out[u][0], truth = real(u) ? known(P[t]) : pick(labels, rng);
    tell(u, { t: 'find', target: t, roles: shuffled([truth, pick(labels.filter((r) => r !== truth), rng)], rng) });
  }
  for (const u of doing('sentry').filter((x) => !trapped.has(x))) {
    const t = out[u][0], others = live.filter((v) => v !== u && v !== t);
    tell(u, { t: 'watch', target: t, guests: real(u) ? others.filter((v) => out[v]?.[0] === t) : shuffled(others, rng).slice(0, Math.floor(rng() * 3)) });
  }
  s.lines.push({ t: 'morning', n: s.n });
  const dead = [...new Set(hit)].filter((t) => !safe.has(t));
  for (const t of dead) kill(s, t, 'night');
  if (!dead.length) s.lines.push({ t: 'peace' });
  for (const t of Object.keys(s.incited)) if (P[t].alive) s.lines.push({ t: 'incited', uid: t, votes: s.incited[t] }); else delete s.incited[t];
  s.phase = 'discuss';
  finish(s);
  return s;
}

// NL7: the dead show their role, unless it was wiped or framed. A dreamer shows the role they believed in.
function kill(s, u, by) {
  const p = s.players[u], mark = s.marks[u];
  p.alive = false;
  if (p.role === 'bomber') s.bombs = [];
  s.lines.push({ t: 'died', uid: u, by, role: mark === 'erased' ? null : mark === 'framed' ? 'wolf' : known(p) });
}

function count(s, acts) {
  const c = { ...s.incited }, live = alive(s);
  for (const u of live) if (acts[u]?.target) c[acts[u].target] = (c[acts[u].target] || 0) + 1;
  const all = live.length + Object.values(s.incited).reduce((a, b) => a + b, 0);
  s.lines.push({ t: 'votes', count: c, need: Math.floor(all / 2) + 1 });
  const u = Object.keys(c).find((t) => c[t] * 2 > all);
  if (u) kill(s, u, 'lynch'); else s.lines.push({ t: 'noLynch' });
  finish(s);
}

// NL8
export function winner(s) {
  const live = alive(s), of = (r) => live.filter((u) => s.players[u].role === r).length;
  if (!live.length) return 'draw';
  const w = of('wolf'), k = of('killer'), b = of('bomber');
  if (!w && !k && !b) return 'village';
  if (!k && !b) return w >= live.length - w ? 'wolf' : null;
  if (live.length - of('survivor') === 1) return k ? 'killer' : 'bomber';
  return null;
}
function finish(s) {
  s.winner = winner(s);
  if (!s.winner) return;
  s.phase = 'over';
  const side = (u) => { const r = s.players[u].role; return VROLES[r].side === 'solo' ? r : VROLES[r].side; };
  s.won = s.seats.filter((u) => side(u) === s.winner || (side(u) === 'survivor' && s.players[u].alive));
}

export function privateFor(s, u) {
  const p = s.players[u];
  if (!p) return null;
  const v = { role: known(p), alive: p.alive, notes: s.notes[u], action: actionFor(s, u), mine: s.acts[u] ?? null };
  if (p.role === 'wolf') {
    v.trade = p.trade;
    v.pack = s.seats.filter((w) => isWolf(s, w));
    v.trades = Object.fromEntries(v.pack.map((w) => [w, s.players[w].trade]));
    if (s.phase === 'night') v.packVotes = Object.fromEntries(v.pack.filter((w) => s.acts[w]).map((w) => [w, s.acts[w]]));
  }
  return v;
}

export function publicFor(s) {
  const over = s.phase === 'over';
  return {
    mode: 'village', phase: s.phase, n: s.n, step: s.step, seats: s.seats, alive: alive(s), lines: s.lines, incited: s.incited,
    acted: Object.keys(s.acts).length, needed: ['night', 'vote'].includes(s.phase) ? alive(s).length : 0, winner: s.winner, won: s.won,
    roles: over ? Object.fromEntries(s.seats.map((u) => { const { role, trade = null, fake = null } = s.players[u]; return [u, { role, trade, fake }]; })) : null,
  };
}

// NL10
export const chatEpoch = (s) => (s.phase === 'over' ? null : `${s.round}${s.phase === 'night' ? 'n' : 'd'}`);
export function chatAccess(s) {
  const live = alive(s), dead = s.seats.filter((u) => !s.players[u].alive);
  if (s.phase === 'over') return { all: [...s.seats], wolf: [], dead };
  return s.phase === 'night' ? { all: [], wolf: live.filter((u) => isWolf(s, u)), dead } : { all: live, wolf: [], dead };
}
