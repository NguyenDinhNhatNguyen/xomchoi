// Ma sói "Một đêm" mode (docs/wolf-rules.md, M1-M9). Pure functions like engine.js.
// Phases: night (one turn per role, always every turn, M3) -> day -> vote -> over.
// Actions are applied when their turn ends, in turn order, so swaps happen in the right sequence.

export const ONE_ROLES = {
  doppel: { name: 'Kẻ song trùng', desc: 'Xem bài một người, trở thành vai đó và làm luôn hành động của vai đó.' },
  wolf: { name: 'Ma Sói', desc: 'Thức dậy nhìn mặt bầy. Chỉ có một Sói thì được xem một lá giữa bàn.' },
  minion: { name: 'Tay sai', desc: 'Biết ai là Sói, Sói không biết bạn. Thắng cùng Sói.' },
  mason: { name: 'Anh em kết nghĩa', desc: 'Thức dậy nhìn mặt các anh em.' },
  seer: { name: 'Tiên Tri', desc: 'Xem bài một người, hoặc hai lá giữa bàn.' },
  robber: { name: 'Kẻ cướp', desc: 'Đổi bài với một người rồi xem lá mới của mình.' },
  troublemaker: { name: 'Kẻ phá rối', desc: 'Đổi bài của hai người khác, không xem.' },
  drunk: { name: 'Kẻ say', desc: 'Đổi bài của mình với một lá giữa bàn, không xem.' },
  insomniac: { name: 'Người mất ngủ', desc: 'Cuối đêm xem lại bài của mình.' },
  revealer: { name: 'Kẻ tiết lộ', desc: 'Lật bài một người. Là Sói hoặc Chán đời thì úp lại.' },
  hunter: { name: 'Thợ Săn', desc: 'Bạn chết thì người bạn bầu cũng chết.' },
  tanner: { name: 'Chán đời', desc: 'Bạn thắng nếu bạn chết.' },
  villager: { name: 'Dân thường', desc: 'Không có năng lực.' },
};
// M2, with the doppel's copied action right after its own turn.
export const TURNS = ['doppel', 'doppel2', 'wolf', 'minion', 'mason', 'seer', 'robber', 'troublemaker', 'drunk', 'insomniac', 'revealer'];
export const MIN = 3, MAX = 10;
const ACTIVE = ['seer', 'robber', 'troublemaker', 'drunk', 'revealer']; // roles the doppel plays at once

export function createOneNight({ seats, roles, shuffle = true, rng = Math.random }) {
  if (seats.length < MIN || seats.length > MAX) throw new Error(`Chế độ Một đêm cần ${MIN}-${MAX} người`);
  if (roles.length !== seats.length + 3) throw new Error('Số lá bài phải bằng số người cộng 3');
  if (!roles.every((r) => ONE_ROLES[r])) throw new Error('Có lá bài không thuộc chế độ Một đêm');
  const deck = [...roles];
  if (shuffle) for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const cards = Object.fromEntries(seats.map((u, i) => [u, deck[i]]));
  return {
    seats: [...seats], cards, start: { ...cards }, center: deck.slice(seats.length), dopAs: null,
    phase: 'night', turn: TURNS[0], step: 1, acts: {}, notes: Object.fromEntries(seats.map((u) => [u, []])),
    lines: [], revealed: null, votes: null, dead: null, winner: null, won: null,
  };
}

// The role a player woke up as: the doppel counts as what it copied.
const woke = (s, u) => (s.start[u] === 'doppel' && s.dopAs ? s.dopAs : s.start[u]);
const eff = (s, card) => (card === 'doppel' ? s.dopAs ?? 'villager' : card);
const with_ = (s, r) => s.seats.filter((u) => woke(s, u) === r);

export function actionFor(s, u) {
  if (!s.cards[u] || s.phase === 'over' || s.phase === 'day') return null;
  if (s.phase === 'vote') return { kind: 'vote', options: s.seats.filter((v) => v !== u) };
  const others = s.seats.filter((v) => v !== u);
  const start = s.start[u];
  switch (s.turn) {
    case 'doppel': return start === 'doppel' ? { kind: 'copy', options: others } : null;
    case 'doppel2': return start === 'doppel' && ACTIVE.includes(s.dopAs) ? roleAction(s.dopAs, others) : null;
    case 'wolf': return woke(s, u) === 'wolf' && with_(s, 'wolf').length === 1 ? { kind: 'index' } : null;
    default: return start === s.turn && ACTIVE.includes(start) ? roleAction(start, others) : null;
  }
}

function roleAction(r, others) {
  if (r === 'seer') return { kind: 'seer', options: others };
  if (r === 'robber') return { kind: 'robber', options: others };
  if (r === 'troublemaker') return { kind: 'targets', options: others };
  if (r === 'drunk') return { kind: 'index' };
  return { kind: 'revealer', options: others };
}

export function submit(s, u, act = {}) {
  const a = actionFor(s, u);
  if (!a) throw new Error('Bạn không có lượt lúc này');
  const bad = (m) => { throw new Error(m); };
  const isIdx = (i) => [0, 1, 2].includes(i);
  if (a.kind === 'index' && act.index != null && !isIdx(act.index)) bad('Chọn một lá giữa bàn');
  if (a.kind === 'targets' && act.targets != null && !(Array.isArray(act.targets) && act.targets.length === 2 &&
    act.targets[0] !== act.targets[1] && act.targets.every((t) => a.options.includes(t)))) bad('Chọn hai người khác');
  if (a.kind === 'seer' && act.center != null && !(Array.isArray(act.center) && act.center.length === 2 &&
    act.center[0] !== act.center[1] && act.center.every(isIdx))) bad('Chọn hai lá giữa bàn');
  if (['copy', 'seer', 'robber', 'revealer', 'vote'].includes(a.kind) && act.target != null && !a.options.includes(act.target)) bad('Không chọn người này được');
  const n = structuredClone(s);
  n.acts[u] = act;
  return n;
}

export function advance(s0) {
  const s = structuredClone(s0);
  const acts = s.acts;
  s.acts = {};
  s.step++;
  if (s.phase === 'day') { s.phase = 'vote'; return s; }
  if (s.phase === 'vote') { resolve(s, acts); return s; }
  turnEnds(s, acts);
  const i = TURNS.indexOf(s.turn) + 1;
  if (i < TURNS.length) s.turn = TURNS[i];
  else { s.phase = 'day'; s.turn = null; }
  return s;
}

function turnEnds(s, acts) {
  const note = (u, x) => s.notes[u].push(x);
  const swap = (a, b) => { [s.cards[a], s.cards[b]] = [s.cards[b], s.cards[a]]; };
  const act = (u, r) => { // the active roles, for their owner or the doppel
    const a = acts[u];
    if (!a) return;
    if (r === 'seer') {
      if (a.target) note(u, { t: 'card', target: a.target, role: s.cards[a.target] });
      else if (a.center) note(u, { t: 'center', cards: a.center.map((i) => [i, s.center[i]]) });
    } else if (r === 'robber' && a.target) {
      swap(u, a.target);
      note(u, { t: 'card', target: u, role: s.cards[u] });
    } else if (r === 'troublemaker' && a.targets) swap(...a.targets);
    else if (r === 'drunk' && a.index != null) [s.cards[u], s.center[a.index]] = [s.center[a.index], s.cards[u]];
    else if (r === 'revealer' && a.target) {
      const c = eff(s, s.cards[a.target]);
      if (c === 'wolf' || c === 'tanner') note(u, { t: 'card', target: a.target, role: s.cards[a.target] });
      else { s.revealed = { uid: a.target, role: s.cards[a.target] }; s.lines.push({ t: 'revealed', ...s.revealed }); }
    }
  };
  const t = s.turn;
  if (t === 'doppel') {
    const u = s.seats.find((v) => s.start[v] === 'doppel');
    const target = u && acts[u]?.target;
    if (target) { s.dopAs = s.cards[target]; note(u, { t: 'card', target, role: s.cards[target] }); }
  } else if (t === 'doppel2') {
    const u = s.seats.find((v) => s.start[v] === 'doppel');
    if (u && ACTIVE.includes(s.dopAs)) act(u, s.dopAs);
  } else if (t === 'wolf') {
    const wolves = with_(s, 'wolf');
    for (const u of wolves) note(u, { t: 'wolves', all: wolves });
    const a = wolves.length === 1 && acts[wolves[0]];
    if (a && a.index != null) note(wolves[0], { t: 'center', cards: [[a.index, s.center[a.index]]] });
  } else if (t === 'minion') {
    for (const u of with_(s, 'minion')) note(u, { t: 'wolves', all: with_(s, 'wolf') });
  } else if (t === 'mason') {
    const m = with_(s, 'mason');
    for (const u of m) note(u, { t: 'masons', all: m });
  } else if (t === 'insomniac') {
    for (const u of with_(s, 'insomniac')) note(u, { t: 'card', target: u, role: s.cards[u] });
  } else {
    for (const u of s.seats) if (s.start[u] === t) act(u, t);
  }
}

// M6, M7: count votes, kill, then work out who won from the cards held at dawn (M4).
function resolve(s, acts) {
  const votes = Object.fromEntries(Object.entries(acts).filter(([, a]) => a.target).map(([u, a]) => [u, a.target]));
  const count = {};
  for (const t of Object.values(votes)) count[t] = (count[t] || 0) + 1;
  const max = Math.max(0, ...Object.values(count));
  const dead = max > 1 ? Object.keys(count).filter((k) => count[k] === max) : [];
  for (const u of [...dead]) { // Thợ Săn takes the one he voted for
    if (eff(s, s.cards[u]) === 'hunter' && votes[u] && !dead.includes(votes[u])) dead.push(votes[u]);
  }
  s.votes = votes;
  s.dead = dead;
  for (const u of dead) s.lines.push({ t: 'died', uid: u, by: 'lynch' });
  if (!dead.length) s.lines.push({ t: 'noLynch' });
  const role = (u) => eff(s, s.cards[u]);
  const team = (u) => (['wolf', 'minion'].includes(role(u)) ? 'wolf' : role(u) === 'tanner' ? 'tanner' : 'village');
  const village = s.seats.filter((u) => team(u) === 'village');
  const deadWolf = dead.some((u) => role(u) === 'wolf');
  const tanners = dead.filter((u) => role(u) === 'tanner');
  const wolvesHeld = s.seats.some((u) => role(u) === 'wolf');
  let winner, won;
  if (tanners.length) { winner = 'tanner'; won = [...tanners, ...(deadWolf ? village : [])]; }
  else if (deadWolf) { winner = 'village'; won = village; }
  else if (wolvesHeld) { winner = 'wolf'; won = s.seats.filter((u) => team(u) === 'wolf'); }
  else if (!dead.length) { winner = 'village'; won = village; }
  else {
    const minions = s.seats.filter((u) => role(u) === 'minion');
    const other = dead.some((u) => !minions.includes(u));
    winner = minions.length && other ? 'minion' : 'none';
    won = winner === 'minion' ? minions : [];
  }
  Object.assign(s, { phase: 'over', winner, won });
}

export function privateFor(s, u) {
  if (!s.cards[u]) return null;
  return { role: s.start[u], notes: s.notes[u], action: actionFor(s, u), mine: s.acts[u] ?? null };
}

export function publicFor(s) {
  const over = s.phase === 'over';
  return {
    mode: 'onenight', phase: s.phase, turn: s.turn, step: s.step, seats: s.seats, lines: s.lines, revealed: s.revealed,
    acted: s.phase === 'vote' ? Object.keys(s.acts).length : 0, needed: s.phase === 'vote' ? s.seats.length : 0,
    cards: over ? s.cards : null, center: over ? s.center : null, start: over ? s.start : null,
    votes: over ? s.votes : null, dead: over ? s.dead : null, winner: s.winner, won: s.won,
  };
}

// M9: always 2 wolves, a minion from 6 players, then Seer, Robber, Troublemaker first.
const PRIORITY = ['seer', 'robber', 'troublemaker', 'drunk', 'insomniac', 'mason', 'hunter', 'tanner', 'revealer', 'doppel'];
export function suggestSet(n) {
  const d = ['wolf', 'wolf'];
  if (n >= 6) d.push('minion');
  for (const r of PRIORITY) {
    const need = r === 'mason' ? 2 : 1; // masons come in pairs
    if (d.length + need <= n + 3) d.push(...Array(need).fill(r));
  }
  while (d.length < n + 3) d.push('villager');
  return d;
}

// CH5: nobody talks at night; day, vote and the end are open to everyone.
export const chatEpoch = (s) => (s.phase === 'over' ? null : s.phase === 'night' ? 'n' : 'd'); // CH15
export const chatAccess = (s) => ({ all: s.phase === 'night' ? [] : [...s.seats], wolf: [], dead: [] });
