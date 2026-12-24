// Ma sói rules (docs/wolf-rules.md: rules 1-19, groups 1-4, Ti Hí, Con Ma, Thầy đồng).
// Pure functions: no network, no clock. Every call returns a new state.
//
// Phases: night -> (witch) -> [prompt] -> mayor (day 1 only) -> discuss -> vote -> [prompt] -> night ...
// "prompt" stops the game until one player answers (Hunter, Mayor, Con Ma).
import { ROLES } from './roles.js';
import { EVENTS } from './events.js';

export const MIN = 5, MAX = 20;
export const WILL_MAX = 300; // TT1
const DEFAULTS = { will: false, reveal: false, seerRole: false, elderPenalty: true, mode: 'classic', events: [], eventChance: 0.5 };
// F3, F4: Mafia shows roles on death, has no Elder penalty; K3, F4: no event cards.
const MODE_OPTS = { town: { will: true, reveal: false }, mafia: { reveal: true, elderPenalty: false, events: [] }, blitz: { events: [] } };
const PEEK_RATE = 0.08, PEEK_MAX = 0.8; // M2-5

const alive = (s) => s.seats.filter((u) => s.players[u].alive);
const role = (s, u) => s.players[u].role;
const side = (s, u) => s.players[u].side;
const R = (s, u) => ROLES[role(s, u)];
const wolfSide = (s, u) => side(s, u) === 'wolf';
const counts = (s, u) => wolfSide(s, u) && !R(s, u).support; // S1
const looksWolf = (s, u) => (R(s, u).seen ?? (wolfSide(s, u) ? 'wolf' : 'village')) === 'wolf'; // S2, R3
// Who wakes with the pack and knows it (Sói mơ only from night 2, Phù thủy Sói and Tay sai never).
const inPack = (s, u) => (wolfSide(s, u) || R(s, u).bite) && !R(s, u).support && !(role(s, u) === 'dream' && s.n === 1);
const biter = (s, u) => R(s, u).bite && inPack(s, u);
const note = (s, u, n) => s.notes[u].push(n);
const holder = (s, r) => s.seats.find((u) => role(s, u) === r);
const NEED = { goblin: 8, vampire: 12 }; // R4, Yêu tinh
const ACTOR_POOL = ['seer', 'aura', 'detective', 'watcher', 'tracker', 'fox']; // M4-3
const DRUNK_POOL = ['seer', 'guard', 'hunter', 'aura', 'detective', 'watcher', 'tracker', 'fox', 'insomniac', 'priest', 'huntress']; // M4-4
const NO_COPY = ['cupid', 'ghost', 'medium']; // P7
// G8: the bear smells the true side.
const trueWolf = (s, u) => wolfSide(s, u) || role(s, u) === 'whitewolf';
const shuffled = (a, rng) => a.map((x) => [rng(), x]).sort((p, q) => p[0] - q[0]).map(([, x]) => x);
// Take over another player's role and its state (P5, P6), not life or vote.
const takeOver = (s, u, from) => {
  const { alive: _a, canVote: _c, ...rest } = structuredClone(s.players[from]);
  Object.assign(s.players[u], rest);
};

export function createGame({ seats, roles, opts = {}, shuffle = true, rng = Math.random }) {
  if (seats.length !== roles.length) throw new Error('Số vai phải bằng số người chơi');
  if (!roles.some((r) => ROLES[r].side === 'wolf' || ROLES[r].bite)) throw new Error('Cần ít nhất một vai phe Sói');
  if (roles.includes('apprentice') && !roles.includes('seer')) throw new Error('Tiên Tri tập sự cần có Tiên Tri trong ván');
  if (roles.includes('ghost') !== roles.includes('medium')) throw new Error('Con Ma và Thầy đồng phải đi cùng nhau');
  if (roles.includes('silencer') && roles.includes('gatekeeper')) throw new Error('Pháp sư câm không chơi chung với Người gác cổng'); // V7
  for (const [r, n] of Object.entries(NEED)) if (roles.includes(r) && seats.length < n) throw new Error(`${ROLES[r].name} cần từ ${n} người`);
  const deck = [...roles];
  if (shuffle) for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const players = {};
  seats.forEach((u, i) => {
    const r = deck[i];
    players[u] = { role: r, side: ROLES[r].side, alive: r !== 'ghost', canVote: true, ...ROLES[r].start };
  });
  const s = {
    seats: [...seats], players, opts: { ...DEFAULTS, ...opts, ...MODE_OPTS[opts.mode] }, roleList: [...new Set(roles)],
    phase: 'night', n: 1, step: 1, acts: {}, lines: [],
    notes: Object.fromEntries(seats.map((u) => [u, []])),
    mayor: null, lastGuard: null, lovers: null, potions: { heal: true, poison: true },
    jailed: null, lastJailed: null, doused: [], charmed: [], used: {}, wolfDied: false, cubRage: 0,
    personal: [], won: null, bomb: null, banned: null, lastBan: null, raven: null, voteOnly: null,
    noBite: 0, rust: 0, fogDay: false, sleeping: {}, lastSleep: {}, double: 0, revote: false,
    powersLost: false, idiotUsed: false, prompts: [], after: null, pending: null, winner: null,
    ev: {}, evUsed: [], hidden: null, wills: {}, torn: null,
  };
  const brothers = seats.filter((u) => role(s, u) === 'brother');
  for (const u of seats) {
    const r = role(s, u);
    if (r === 'contract') {
      const others = seats.filter((v) => v !== u);
      players[u].contract = others[Math.floor(rng() * others.length)];
      note(s, u, { t: 'contract', target: players[u].contract });
    }
    if (r === 'brother' && brothers.length > 1) note(s, u, { t: 'siblings', all: brothers });
    if (r === 'actor') players[u].choices = shuffled(ACTOR_POOL, rng).slice(0, 3);
    if (r === 'drunk') {
      const free = DRUNK_POOL.filter((x) => !roles.includes(x));
      players[u].later = free[Math.floor(rng() * free.length)] ?? 'villager';
    }
  }
  if (roles.includes('thief')) s.thiefCards = [0, 1].map(() => (rng() < 0.25 ? 'wolf' : 'villager')); // M4-2
  return s;
}

// What player u may do now, or null.
export function actionFor(s, u) {
  const p = s.players[u];
  if (!p || s.phase === 'over') return null;
  if (s.phase === 'prompt') {
    const q = s.prompts[0];
    return q?.uid === u ? { ...q, options: q.options ?? alive(s).filter((v) => v !== u) } : null;
  }
  if (!p.alive) return null;
  const others = alive(s).filter((v) => v !== u);
  const lost = ROLES[p.role].power && s.powersLost;
  if (s.phase === 'night') return lost || s.jailed === u || s.ev.eclipse === s.n ? null : nightAction(s, u, p, others);
  if (s.phase === 'witch') {
    if (p.role !== 'witch') return null;
    const { bitten, poisoned } = s.pending;
    return { kind: 'witch', bitten, poisoned, heal: s.potions.heal && !!(bitten || poisoned), poison: s.potions.poison, options: others };
  }
  if (s.phase === 'mayor') return { kind: 'mayorVote', options: alive(s) };
  if (s.phase === 'discuss') {
    // The bomb must move first (Thợ pháo); a banned holder is passed for by the machine.
    if (s.bomb?.holder === u && s.banned !== u) return { kind: 'pass', options: others.filter((v) => v !== s.bomb.from && v !== s.banned) };
    if (lost) return null;
    if (p.role === 'jailor') return { kind: 'jail', options: others.filter((v) => v !== s.lastJailed) };
    if (p.role === 'trouble' && !s.used.trouble) return { kind: 'trouble' };
    if (p.role === 'gunner' && p.left) return { kind: 'shoot', options: others, left: p.left };
    return null;
  }
  if (s.phase === 'vote') {
    if (!p.canVote || s.banned === u || (s.voteOnly?.n === s.n && !s.voteOnly.list.includes(u))) return null;
    const a = { kind: 'vote', options: p.role === 'pacifist' ? [] : alive(s) }; // rule 20: self vote allowed
    if (p.role === 'judge' && !lost && !s.used.judge) a.judge = true;
    if (s.ev.assembly === s.n && a.options.length > 1) a.two = true; // Hội làng
    return a;
  }
  return null;
}

function nightAction(s, u, p, others) {
  const prey = alive(s).filter((v) => !inPack(s, v));
  const dead = s.seats.filter((v) => !s.players[v].alive && role(s, v) !== 'ghost'); // M4-5
  if (biter(s, u)) {
    if (s.noBite === s.n) return null; // G4
    const a = { kind: 'bite', options: prey };
    if (p.role === 'fog') a.fog = !s.used.fog;
    if (s.cubRage === s.n) a.two = true;
    const pack = alive(s).filter((v) => inPack(s, v) && v !== u);
    const extra = {
      bigbad: !s.wolfDied && 'bigbite', sedative: 'lock', mute: 'mute', meteor: !s.used.meteor && 'meteor',
      whitewolf: s.n % 2 === 0 && pack.length > 0 && 'betray',
    }[p.role];
    if (extra) a.extra = { kind: extra, options: extra === 'betray' ? pack : ['bigbite', 'meteor'].includes(extra) ? prey : others };
    if (s.opts.will) a.tear = !s.used.tear; // TT3
    if (p.role === 'cursed') a.curse = !s.used.curse;
    if (p.role === 'meteor') a.meteor = !s.used.meteor;
    if (p.role === 'mystic') a.see = others;
    return a;
  }
  switch (p.role) {
    case 'assassin': return { kind: 'assassin', options: prey, roles: s.roleList };
    case 'poisoner': return { kind: 'poison', options: prey };
    case 'wolfwitch': return { kind: 'seekSeer', options: others };
    case 'arsonist': {
      const d = s.doused.filter((v) => s.players[v].alive);
      return { kind: 'douse', options: others.filter((v) => !d.includes(v)), canIgnite: d.length > 0 };
    }
    case 'cupid': return s.n === 1 ? { kind: 'pair', options: alive(s) } : null;
    case 'bully': return s.n === 1 ? { kind: 'bully', options: others } : null;
    case 'piper': {
      const free = others.filter((v) => !s.charmed.includes(v));
      return free.length ? { kind: 'charm', options: free } : null;
    }
    case 'killer': return { kind: 'murder', options: others };
    case 'chupacabra': return { kind: 'eat', options: others };
    case 'vampire': return { kind: 'vamp', options: alive(s).filter((v) => role(s, v) !== 'vampire') };
    case 'seer': return s.ev.whiteNight === s.n && others.length > 1 ? { kind: 'see', options: others, two: true } : { kind: 'see', options: others };
    case 'cop': return { kind: 'see', options: others };
    case 'doctor': return { kind: 'doctor', options: p.selfUsed ? others : alive(s) };
    case 'guard': return { kind: 'guard', options: alive(s).filter((v) => v !== s.lastGuard) };
    case 'jailor': return s.jailed && s.players[s.jailed].alive && p.left ? { kind: 'execute', target: s.jailed } : null;
    case 'avenger': return s.n === 1 ? { kind: 'avenge', options: others } : null;
    case 'exorcist': return p.left ? { kind: 'exorcise', options: others } : null;
    case 'veteran': return p.left ? { kind: 'alert', left: p.left } : null;
    case 'smith': return p.left ? { kind: 'arm', options: others, left: p.left } : null;
    case 'aura': return { kind: 'aura', options: others };
    case 'detective': return { kind: 'detect', options: others };
    case 'watcher': return { kind: 'watch', options: others };
    case 'tracker': return { kind: 'track', options: others };
    case 'fox': return p.foxLost ? null : { kind: 'fox', options: alive(s) };
    case 'tihi': return { kind: 'peek' };
    case 'medium': return p.left ? { kind: 'ask', left: p.left } : null;
    case 'wolfdog': return s.n === 1 ? { kind: 'chooseSide' } : null;
    case 'wildchild': return s.n === 1 ? { kind: 'idol', options: others } : null;
    case 'thief': return s.n === 1 ? { kind: 'thief', cards: s.thiefCards, must: s.thiefCards.every((c) => c === 'wolf') } : null;
    case 'doppel': return s.n === 1 ? { kind: 'copy', options: others } : null;
    case 'actor': return p.choices?.length ? { kind: 'actor', choices: p.choices, options: others } : null;
    case 'graverobber': return !s.used.rob && dead.length ? { kind: 'rob', options: dead } : null;
    case 'reviver': return !s.used.revive && dead.length ? { kind: 'revive', options: dead } : null;
    case 'gatekeeper': return { kind: 'ban', options: others.filter((v) => v !== s.lastBan) };
    case 'raven': return { kind: 'raven', options: others };
    case 'silencer': return { kind: 'silence', options: others };
    case 'grenadier': return !s.bomb && !p.bombLost ? { kind: 'throw', options: others } : null;
    case 'priest': return !s.used.bless ? { kind: 'bless', options: alive(s) } : null;
    case 'sleeper': return { kind: 'sleep', options: others.filter((v) => v !== s.lastSleep[u]) };
    case 'huntress': return !s.used.hunt ? { kind: 'hunt', options: others } : null;
    default: return null;
  }
}

// Players who still have something to do in this phase.
export const needed = (s) => s.seats.filter((u) => actionFor(s, u));
// Everyone acted and nobody is still peeking: the host may move on by itself.
export const ready = (s) => needed(s).every((u) => u in s.acts && !s.acts[u].peeking);

// TT1: a living player may rewrite their will at any time; it never counts as a move.
export function setWill(s, u, text) {
  const t = typeof text === 'string' ? text.trim() : null;
  if (!s.opts?.will || !s.players?.[u]?.alive || s.phase === 'over' || t == null || t.length > WILL_MAX || t === (s.wills?.[u] ?? '')) return s;
  return { ...s, wills: { ...s.wills, [u]: t } };
}

export function submit(s, u, act = {}) {
  const a = actionFor(s, u);
  if (!a) throw new Error('Bạn không có lượt lúc này');
  const bad = (msg) => { throw new Error(msg); };
  const inOpts = (t) => t == null || a.options.includes(t);
  const list = (t, n) => t == null || (Array.isArray(t) && t.length >= 1 && t.length <= n && new Set(t).size === t.length &&
    t.every((x) => a.options.includes(x)) && (t.length === n || a.options.length < n));
  switch (a.kind) {
    case 'pair': case 'detect': case 'bully':
      if (!(act.targets == null || (list(act.targets, 2) && act.targets.length === 2))) bad('Chọn đúng hai người');
      break;
    case 'charm':
      if (!list(act.targets, 2)) bad('Chọn hai người');
      break;
    case 'bite':
      if (a.two ? !list(act.targets, 2) : !inOpts(act.target)) bad('Không chọn người này được');
      if (act.extra != null && !a.extra?.options.includes(act.extra)) bad('Không chọn người này được');
      if ((act.curse && !a.curse) || (act.meteor && !a.meteor)) bad('Đã dùng rồi');
      if (act.tear && !a.tear) bad('Đã dùng rồi');
      if (act.see != null && (!a.see?.includes(act.see) || act.target != null)) bad('Đêm soi thì không bầu cắn');
      break;
    case 'witch': {
      const h = act.heal;
      if (h && !a.heal) bad('Không còn bình cứu');
      if (h === true && !a.bitten) bad('Không có ai bị cắn');
      if (typeof h === 'string' && h !== a.bitten && h !== a.poisoned) bad('Chỉ cứu người bị cắn hoặc bị hạ độc');
      if (act.poison != null && (!a.poison || !a.options.includes(act.poison))) bad('Không dùng bình độc được');
      break;
    }
    case 'assassin':
      if (act.target != null && (!inOpts(act.target) || !ROLES[act.guess])) bad('Chọn người và đoán một vai');
      break;
    case 'douse':
      if (act.ignite ? !a.canIgnite : !inOpts(act.target)) bad('Không làm vậy được');
      break;
    case 'ask':
      if (act.question != null && !(typeof act.question === 'string' && act.question.trim() && act.question.length <= 120)) bad('Câu hỏi dài 1-120 ký tự');
      break;
    case 'ghostAnswer':
      if (act.answer != null && typeof act.answer !== 'boolean') bad('Chỉ trả lời Có hoặc Không');
      break;
    case 'peek':
      if (act.held != null && !(Number(act.held) >= 0)) bad('Thời gian không hợp lệ');
      break;
    case 'see':
      if (a.two ? !list(act.targets, 2) : !inOpts(act.target)) bad('Không chọn người này được');
      break;
    case 'lastWords':
      if (act.text != null && !(typeof act.text === 'string' && act.text.length <= 120)) bad('Lời trăng trối dài tối đa 120 ký tự');
      break;
    case 'well':
      if (act.target != null && (!inOpts(act.target) || !ROLES[act.guess])) bad('Chọn người và đoán một vai');
      break;
    case 'chooseSide':
      if (act.side != null && !['wolf', 'village'].includes(act.side)) bad('Chọn phe Dân hoặc phe Sói');
      break;
    case 'thief':
      if (act.take != null ? ![0, 1].includes(act.take) : a.must && 'take' in act) bad('Phải lấy một lá Ma Sói');
      break;
    case 'actor':
      if (act.use != null && !a.choices.includes(act.use)) bad('Không có vai này');
      if (act.use === 'detective' ? !(act.targets == null || (list(act.targets, 2) && act.targets.length === 2)) : !inOpts(act.target)) bad('Không chọn người này được');
      break;
    case 'scapegoat':
      if (act.targets != null && !(Array.isArray(act.targets) && act.targets.every((x) => a.options.includes(x)))) bad('Không chọn người này được');
      break;
    case 'vote':
      if (act.targets != null ? !(a.two && list(act.targets, 2)) : !inOpts(act.target)) bad('Không chọn người này được');
      if (!a.judge) delete act.again;
      break;
    case 'execute': case 'alert': case 'servant': case 'martyr': case 'trouble':
      break;
    default:
      if (!inOpts(act.target)) bad('Không chọn người này được');
  }
  const n = structuredClone(s);
  // M4-6: a gunner's shot and a bomb pass take effect at once, in public.
  if ((a.kind === 'shoot' || a.kind === 'pass') && act.target) {
    n.step++;
    if (a.kind === 'shoot') {
      n.players[u].left--;
      n.lines.push({ t: 'gunner', uid: u, target: act.target });
      kill(n, act.target, 'gunner');
    } else {
      const b = n.bomb;
      Object.assign(b, { from: u, holder: act.target, passes: b.passes + 1 });
      n.lines.push({ t: 'pass', uid: u, target: act.target });
      if (b.passes >= b.left) explode(n);
    }
    settle(n, 'discuss');
    return n;
  }
  n.acts[u] = act;
  return n;
}

// Thợ pháo's bomb goes off in the holder's hands; a wolf hit gives a new bomb, anything else costs the power.
function explode(s) {
  const { holder, thrower } = s.bomb;
  s.bomb = null;
  s.lines.push({ t: 'boom', uid: holder });
  if (!wolfSide(s, holder)) s.players[thrower].bombLost = true;
  kill(s, holder, 'bomb');
}

// 30 seconds ran out: the bomb blows up in the holder's hands.
export function bombTimeout(s0) {
  if (!s0.bomb || s0.phase !== 'discuss') return s0;
  const s = structuredClone(s0);
  s.step++;
  explode(s);
  settle(s, 'discuss');
  return s;
}

// The machine passes for a banned holder (Người gác cổng).
function autoPass(s, rng) {
  const b = s.bomb;
  if (!b || s.banned !== b.holder || !s.players[b.holder].alive) return;
  const opts = alive(s).filter((v) => v !== b.holder && v !== b.from && v !== s.banned);
  if (!opts.length) return explode(s);
  const to = opts[Math.floor(rng() * opts.length)];
  s.lines.push({ t: 'pass', uid: b.holder, target: to });
  Object.assign(b, { from: b.holder, holder: to, passes: b.passes + 1 });
  if (b.passes >= b.left) explode(s);
}

export function advance(s0, rng = Math.random) {
  const s = structuredClone(s0);
  const acts = s.acts;
  s.acts = {};
  s.step++;
  PHASES[s.phase](s, acts, rng);
  return s;
}

const PHASES = {
  night(s, acts0, rng) {
    const acts = { ...acts0 };
    const one = (r) => { const u = holder(s, r); return u && acts[u] ? [u, acts[u]] : [u, null]; };
    // N1/S4: the sedative's lock comes first, the locked player's action is dropped.
    const locked = one('sedative')[1]?.extra ?? null;
    if (locked) delete acts[locked];
    const ca = one('cupid')[1];
    if (ca?.targets) {
      const [a, b] = ca.targets;
      s.lovers = [a, b];
      const third = wolfSide(s, a) !== wolfSide(s, b);
      note(s, a, { t: 'lover', with: b, third });
      note(s, b, { t: 'lover', with: a, third });
    }
    const [bl, ba] = one('bully');
    if (ba?.targets) s.players[bl].bully = ba.targets;
    const [wc, wca] = one('wildchild');
    if (wca?.target) s.players[wc].idol = wca.target;
    // M4-3: for this night the actor plays the chosen info role.
    const [ac, aca] = one('actor');
    if (aca?.use) {
      s.players[ac].choices = s.players[ac].choices.filter((x) => x !== aca.use);
      s.players[ac].role = aca.use;
    }
    if (acts0[holder(s, 'fog')]?.fog) { s.used.fog = true; s.fogDay = true; }
    // Pack bite (rule 2, N2): votes, Sói đầu đàn breaks a tie, one random wolf goes.
    const biters = s.seats.filter((u) => biter(s, u) && s.players[u].alive && acts[u]);
    const votes0 = biters.flatMap((u) => acts[u].targets ?? (acts[u].target ? [acts[u].target] : []));
    const wisp = s.ev.wisp === s.n; // Ma trơi: every target has the same chance
    const votes = wisp ? [...new Set(votes0)] : votes0;
    const alphaVote = wisp ? undefined : acts[holder(s, 'alpha')]?.target;
    const bitten = pickTop(votes, rng, s.cubRage === s.n ? 2 : 1, alphaVote);
    const pack = alive(s).filter((u) => biter(s, u) && s.jailed !== u);
    const goers = bitten.map(() => pack[Math.floor(rng() * pack.length)]);
    const visits = bitten.map((t, i) => [goers[i], t]);
    for (const [u, a] of Object.entries(acts)) {
      if (biter(s, u)) {
        if (a.extra) visits.push([u, a.extra]);
        if (a.see) visits.push([u, a.see]);
        continue;
      }
      if (a.target) visits.push([u, a.target]);
      for (const t of a.targets || []) visits.push([u, t]);
    }
    // N6: visitors of an alerted veteran die (except the guard) and their action fails.
    const alerted = s.seats.filter((u) => role(s, u) === 'veteran' && acts[u]?.alert);
    for (const u of alerted) s.players[u].left--;
    const failed = [...new Set(visits.filter(([v, t]) => alerted.includes(t) && role(s, v) !== 'guard').map(([v]) => v))];
    const ok = (u) => u && !failed.includes(u);
    const attacks = failed.map((v) => [v, 'veteran']);
    const [cur, cua] = one('cursed');
    bitten.forEach((t, i) => {
      if (!ok(goers[i])) return;
      attacks.push([t, i === 0 && cua?.curse && s.players[cur].alive ? 'curse' : 'bite']);
    });
    const extra = (r, kind) => { const [u, a] = one(r); if (a?.extra && ok(u)) attacks.push([a.extra, kind]); };
    extra('bigbad', 'bite');
    const [met, mea] = one('meteor');
    if (mea?.meteor) {
      s.used.meteor = true;
      extra('meteor', 'bite');
    }
    extra('whitewolf', 'betray');
    const muted = [ok(holder(s, 'mute')) && one('mute')[1]?.extra, ok(holder(s, 'silencer')) && one('silencer')[1]?.target].filter(Boolean);
    const target = (r) => { const [u, a] = one(r); return a?.target && ok(u) ? a.target : null; };
    const ban = target('gatekeeper');
    if (one('gatekeeper')[1]) s.lastBan = one('gatekeeper')[1].target ?? null;
    const raven = target('raven');
    const thrown = target('grenadier');
    if (thrown) s.bomb = { holder: thrown, left: 1 + Math.floor(rng() * 13), passes: 0, from: null, thrower: holder(s, 'grenadier') };
    if (one('priest')[1]?.target) s.used.bless = true;
    const blessed = target('priest');
    if (blessed) s.players[blessed].blessed = true;
    if (one('huntress')[1]?.target) s.used.hunt = true;
    const hunted = target('huntress');
    if (hunted) attacks.push([hunted, 'hunt']);
    s.sleeping = {};
    for (const u of s.seats) {
      if (role(s, u) !== 'sleeper' || !acts[u]) continue;
      s.lastSleep[u] = acts[u].target ?? null;
      if (acts[u].target && ok(u)) s.sleeping[u] = acts[u].target;
    }
    if (one('graverobber')[1]?.target) s.used.rob = true;
    if (one('reviver')[1]?.target) s.used.revive = true;
    // G7: the nearest living wolf on the knight's left dies, unblockable.
    if (s.rust === s.n) {
      const i = s.seats.indexOf(s.rustFrom), n = s.seats.length;
      const w = [...Array(n - 1)].map((_, k) => s.seats[(((i - k - 1) % n) + n) % n]).find((v) => s.players[v].alive && counts(s, v));
      if (w) attacks.push([w, 'rust']);
    }

    const [asn, aa] = one('assassin');
    if (aa?.target && ok(asn) && role(s, aa.target) === aa.guess) attacks.push([aa.target, 'assassin']);
    const [exo, ea] = one('exorcist');
    if (ea?.target) {
      s.players[exo].left--;
      if (ok(exo) && side(s, ea.target) === 'solo') attacks.push([ea.target, 'exorcise']);
    }
    const [jl, ja] = one('jailor');
    if (ja?.execute && s.jailed) {
      s.players[jl].left--;
      attacks.push([s.jailed, 'execute']);
    }
    const [kl, ka] = one('killer');
    if (ka?.target && ok(kl)) attacks.push([ka.target, 'murder']);
    const [ch, cha] = one('chupacabra');
    if (cha?.target && ok(ch) && (wolfSide(s, cha.target) || !alive(s).some((v) => wolfSide(s, v)))) attacks.push([cha.target, 'eat']);
    const vamps = s.seats.filter((u) => role(s, u) === 'vampire' && acts[u]?.target && ok(u));
    const [vt] = pickTop(vamps.map((u) => acts[u].target), rng, 1);
    if (vt) attacks.push([vt, wolfSide(s, vt) ? 'vampkill' : 'convert']);
    let fire = [];
    const [ars, ra] = one('arsonist');
    if (ra?.ignite) fire = s.doused.filter((v) => s.players[v].alive);
    else if (ra?.target && ok(ars)) s.doused.push(ra.target);
    const [av, va] = one('avenger');
    if (va?.target && ok(av)) s.players[av].avenge = va.target;
    const [sm, sma] = one('smith');
    if (sma?.target) {
      s.players[sm].left--;
      if (ok(sm)) s.players[sma.target].armor = true;
    }
    const [pi, pa] = one('piper');
    if (pa?.targets && ok(pi)) s.charmed.push(...pa.targets);
    const [po, poa] = one('poisoner');
    const poisoned = poa?.target && ok(po) ? poa.target : null;
    const guard = s.seats.find((u) => role(s, u) === 'guard' && actionFor(s, u));
    if (guard) s.lastGuard = acts[guard]?.target ?? null;
    const prot = guard && ok(guard) ? acts[guard]?.target ?? null : null;
    const [dc, dca] = one('doctor');
    if (dca?.target && dca.target === dc) s.players[dc].selfUsed = true;
    const doc = dca?.target && ok(dc) ? dca.target : null;

    s.pending = {
      acts, bitten: bitten[0] ?? null, poisoned, attacks, fire, prot, visits, failed, alerted, locked, muted, meteor: mea?.meteor ? met : null,
      ban, raven, thrown, actor: aca?.use ? ac : null, doc,
    };
    const witch = holder(s, 'witch');
    if (witch && actionFor({ ...s, phase: 'witch' }, witch) && (s.potions.heal || s.potions.poison)) s.phase = 'witch';
    else dawn(s, {}, rng);
  },
  witch(s, acts, rng) {
    dawn(s, acts[holder(s, 'witch')] || {}, rng);
  },
  mayor(s, acts, rng) {
    s.mayor = pickTop(Object.values(acts).map((a) => a.target).filter(Boolean), rng, 1)[0] ?? (s.n > 1 ? s.mayor : null);
    if (s.mayor) s.lines.push({ t: 'mayor', uid: s.mayor });
    s.phase = 'discuss';
  },
  discuss(s, acts, rng) {
    const j = holder(s, 'jailor');
    s.jailed = j && acts[j]?.target ? acts[j].target : null;
    s.lastJailed = s.jailed;
    const tr = holder(s, 'trouble');
    if (tr && acts[tr]?.double) { s.used.trouble = true; s.double = s.n; }
    if (s.bomb) explode(s); // M4-8
    if (s.ev.rain === s.n) { endOfDay(s); return settle(s, 'night'); } // Mưa lớn
    settle(s, 'vote');
  },
  vote(s, acts, rng) {
    const count = {};
    for (const [u, a] of Object.entries(acts)) {
      for (const t of a.targets ?? (a.target ? [a.target] : [])) count[t] = (count[t] || 0) + (u === s.mayor ? 2 : 1); // Hội làng: 2 targets
    }
    if (s.raven && s.players[s.raven].alive) count[s.raven] = (count[s.raven] || 0) + 2; // V1: Con quạ
    if (s.ev.stranger === s.n) { // Kẻ lạ mặt
      const [lead] = pickTop(Object.entries(count).flatMap(([k, c]) => Array(c).fill(k)), rng, 1);
      if (lead) count[lead]++;
    }
    s.lines.push(s.ev.secret === s.n ? { t: 'votes', hidden: true } : { t: 'votes', count }); // Phiếu kín
    const judge = holder(s, 'judge');
    const again = judge && acts[judge]?.again && !s.used.judge;
    if (again) s.used.judge = true;
    const n = s.double === s.n ? 2 : 1;
    const max = Math.max(0, ...Object.values(count));
    const top = Object.keys(count).filter((k) => count[k] === max);
    if (!max) s.lines.push({ t: 'noLynch' });
    else if (n === 2) for (const u of pickTop(Object.entries(count).flatMap(([k, c]) => Array(c).fill(k)), rng, 2)) lynch(s, u);
    else if (top.length === 1) lynch(s, top[0]);
    else {
      // V1: a tie kills the scapegoat, else the mayor decides, else nobody dies.
      const sg = s.seats.find((u) => role(s, u) === 'scapegoat' && s.players[u].alive);
      if (sg) {
        kill(s, sg, 'scapegoat');
        s.prompts.push({ uid: sg, kind: 'scapegoat', options: alive(s) });
      } else if (s.mayor) s.prompts.push({ uid: s.mayor, kind: 'mayorTie', options: top });
      else s.lines.push({ t: 'noLynch' });
    }
    if (again) { // V6: a second vote the same day
      s.lines.push({ t: 'revote' });
      return settle(s, 'vote');
    }
    endOfDay(s);
    settle(s, 'night');
  },
  prompt(s, acts) {
    const q = s.prompts.shift();
    const a = acts[q.uid] || {};
    const t = a.target ?? null;
    if (q.kind === 'hunter' && t) {
      s.lines.push({ t: 'shot', uid: q.uid, role: 'hunter', target: t });
      kill(s, t, 'shot');
    } else if (q.kind === 'mayorPass') {
      s.mayor = t;
      if (t) s.lines.push({ t: 'mayor', uid: t });
    } else if (q.kind === 'mayorTie') {
      if (t) lynch(s, t);
      else s.lines.push({ t: 'noLynch' });
    } else if (q.kind === 'ghostAnswer' && typeof a.answer === 'boolean') {
      note(s, q.medium, { t: 'ghost', question: q.question, answer: a.answer });
    } else if (q.kind === 'martyr') {
      if (a.take) {
        s.used.martyr = true;
        s.lines.push({ t: 'martyr', uid: q.uid, target: q.target });
        kill(s, q.uid, 'martyr');
      } else hang(s, q.target);
    } else if (q.kind === 'servant' && a.take) {
      takeOver(s, q.uid, q.target);
      s.lines.push({ t: 'servant', uid: q.uid, target: q.target }); // P5: the role stays secret
    } else if (q.kind === 'scapegoat') {
      s.voteOnly = { n: s.n + 1, list: a.targets ?? [] };
    } else if (q.kind === 'lastWords' && a.text?.trim()) {
      s.lines.push({ t: 'lastWords', uid: q.uid, text: a.text.trim() });
    } else if (q.kind === 'well' && t && role(s, t) === a.guess) {
      kill(s, t, 'well'); // E10: nobody can save, no Elder penalty
    }
    settle(s, s.after);
  },
};

function dawn(s, w, rng) {
  const P = s.pending;
  s.pending = null;
  s.lines.push({ t: 'morning', n: s.n });
  if (s.hidden?.n === s.n) { s.lines.push(...s.hidden.lines); s.hidden = null; } // Sương dày
  if (s.n === 1) for (const g of s.seats) if (role(s, g) === 'ghost') s.lines.push(deathLine(s, g, 'night'));
  const failed = [...P.failed];
  const witch = holder(s, 'witch');
  const heal = w.heal === true ? P.bitten : w.heal || null;
  if (w.heal) s.potions.heal = false;
  if (w.poison) {
    s.potions.poison = false;
    P.visits.push([witch, w.poison]);
    if (P.alerted.includes(w.poison)) { failed.push(witch); P.attacks.push([witch, 'veteran']); }
    else P.attacks.push([w.poison, 'potion']);
  }
  const deaths = [], how = {};
  // N1/N3/N4/N5/G1: jail, then guard, armor, blessing, heal, then a spare life against bites.
  const hit = (t, kind) => {
    const p = s.players[t];
    if (!p.alive || deaths.includes(t)) return;
    if (s.jailed === t && kind !== 'execute') return;
    if (s.sleeping[t] && s.sleeping[t] !== t && kind !== 'execute') return; // M4-9: nobody home
    if (kind !== 'execute' && s.ev.prayer === s.n && !p.prayed) { p.prayed = true; return; } // Lễ cầu an
    if (kind !== 'execute' && kind !== 'rust') {
      if (kind !== 'fire') {
        if (P.prot === t || P.doc === t) return;
        if (p.armor) { p.armor = false; return; }
      }
      if (p.blessed) { p.blessed = false; return; } // G2: blessing also stops fire
      if (kind !== 'fire') {
        if (heal === t) return;
        if (kind === 'bite' && p.elderLife > 0) { p.elderLife--; return; }
        if (kind === 'bite' && p.role === 'accursed') kind = 'curse-free';
      }
    }
    if (kind === 'curse-free') { // P3: turns wolf, the cursed wolf keeps its curse
      Object.assign(p, { role: 'wolf', side: 'wolf' });
      note(s, t, { t: 'cursed' });
      return;
    }
    if (p.role === 'tough' && kind !== 'execute') { // G3: dies after the next day vote
      if (!p.wounded) { p.wounded = s.n; note(s, t, { t: 'wounded' }); }
      return;
    }
    if (kind === 'curse') { // S3: converts instead of killing, once per game
      s.used.curse = true;
      Object.assign(p, { role: 'wolf', side: 'wolf' });
      note(s, t, { t: 'cursed' });
      return;
    }
    if (kind === 'convert') {
      Object.assign(p, { role: 'vampire', side: 'solo' });
      note(s, t, { t: 'vampire' });
      return;
    }
    deaths.push(t);
    how[t] = kind;
  };
  for (const [t, k] of P.attacks) hit(t, k);
  for (const t of P.fire) hit(t, 'fire');
  if (P.fire.length) s.doused = s.doused.filter((v) => !deaths.includes(v));
  // G5: a sleeper dies with the host, or at a wolf's house.
  for (const [u, host] of Object.entries(s.sleeping)) {
    if (s.players[u].alive && !deaths.includes(u) && (deaths.includes(host) || wolfSide(s, host))) deaths.push(u);
  }
  for (const t of deaths) {
    if (how[t] !== 'bite') continue;
    if (role(s, t) === 'sick') s.noBite = s.n + 1; // G4
    if (role(s, t) === 'knight') { s.rust = s.n + 1; s.rustFrom = t; } // G7
  }
  const pz = P.poisoned;
  if (pz && pz !== P.prot && pz !== heal && s.jailed !== pz) {
    if (s.players[pz].armor) s.players[pz].armor = false;
    else s.players[pz].poisoned = true;
  }
  info(s, P.acts, P.visits, failed, rng);
  if (P.actor) s.players[P.actor].role = 'actor';
  if (s.jailed) note(s, s.jailed, { t: 'blocked' });
  if (P.locked && P.locked !== s.jailed) note(s, P.locked, { t: 'blocked' });
  s.jailed = null;
  const charmed = s.charmed.filter((v) => s.players[v].alive && !deaths.includes(v));
  if (P.acts[holder(s, 'piper')]?.targets) for (const v of charmed) note(s, v, { t: 'charmed', all: charmed });
  const mark = s.lines.length;
  if (deaths.includes(P.bitten) && how[P.bitten] === 'bite' && Object.values(P.acts).some((a) => a?.tear)) { s.torn = P.bitten; s.used.tear = true; } // TT3
  for (const u of deaths) kill(s, u, 'night');
  if (s.ev.thickFog === s.n) {
    const late = s.lines.splice(mark);
    const secret = (l) => l.t === 'died' || l.t === 'will', hid = late.filter(secret);
    s.lines.push(...late.filter((l) => !secret(l)));
    // shortcut: a Hunter or Mayor prompt of a hidden death still shows who is waiting, fine among friends.
    if (hid.length) s.hidden = { n: s.n + 1, lines: hid, uids: hid.filter((l) => l.t === 'died').map((l) => l.uid) };
  }
  if (s.ev.lastWords === s.n) for (const u of deaths) s.prompts.push({ uid: u, kind: 'lastWords', options: [] });
  // P1: role changes chosen tonight take effect from the next night.
  const act = (r) => { const u = holder(s, r); return u && s.players[u].alive && P.acts[u] && !failed.includes(u) ? [u, P.acts[u]] : [u, null]; };
  const [wd, wda] = act('wolfdog');
  if (wd && s.n === 1 && s.players[wd].alive) {
    const r = wda?.side === 'wolf' ? 'wolf' : 'villager'; // M4-1
    Object.assign(s.players[wd], { role: r, side: ROLES[r].side });
  }
  const [th, tha] = act('thief');
  const take = tha?.take ?? (s.thiefCards?.every((c) => c === 'wolf') ? 0 : null);
  if (th && s.n === 1 && take != null && s.players[th].alive) {
    const r = s.thiefCards[take];
    Object.assign(s.players[th], { role: r, side: ROLES[r].side });
  }
  const [dp, dpa] = act('doppel');
  if (dpa?.target) {
    const r = NO_COPY.includes(role(s, dpa.target)) ? 'villager' : role(s, dpa.target);
    Object.assign(s.players[dp], { role: r, side: side(s, dpa.target), ...ROLES[r].start });
  }
  const [gr, gra] = act('graverobber');
  if (gra?.target) takeOver(s, gr, gra.target);
  const rv = act('reviver')[1]?.target;
  if (rv && !s.players[rv].alive) {
    s.players[rv].alive = true;
    s.lines.push({ t: 'revived', uid: rv });
  }
  if (s.lines.at(-1).t === 'morning') s.lines.push({ t: 'peace' });
  if (P.meteor) s.lines.push({ t: 'meteor', uid: P.meteor });
  for (const m of P.muted) if (s.players[m].alive) s.lines.push({ t: 'muted', uid: m });
  if (s.fogDay) s.lines.push({ t: 'fog' });
  s.banned = P.ban && s.players[P.ban].alive ? P.ban : null;
  if (s.banned) s.lines.push({ t: 'banned', uid: s.banned });
  s.raven = P.raven;
  if (s.bomb && !s.players[s.bomb.holder].alive) s.bomb = null;
  if (s.bomb && P.thrown) {
    s.lines.push({ t: 'bomb', uid: s.bomb.holder });
    note(s, s.bomb.thrower, { t: 'bombCount', left: s.bomb.left });
  }
  autoPass(s, rng);
  const bear = holder(s, 'bear');
  if (bear && s.players[bear].alive && !s.powersLost && neighbours(s, bear).some((v) => trueWolf(s, v))) s.lines.push({ t: 'roar' });
  const md = holder(s, 'medium'), ma = P.acts[md];
  if (ma?.question && !failed.includes(md)) {
    s.players[md].left--;
    s.prompts.push({ uid: holder(s, 'ghost'), kind: 'ghostAnswer', question: ma.question.trim(), medium: md, options: [] });
  }
  if (s.cubRage === s.n) s.cubRage = 0;
  drawEvent(s, rng, P);
  const fog = s.fogDay;
  s.fogDay = false;
  const mayorDay = (s.n === 1 && s.opts.mode !== 'blitz') || s.ev.reelect === s.n; // K2, Bầu lại
  settle(s, fog ? 'night' : mayorDay ? 'mayor' : 'discuss');
}

// Results of information roles, computed after every attack of the night.
function info(s, acts, visits, failed, rng) {
  const each = (r, f) => { for (const u of s.seats) if (role(s, u) === r && acts[u] && !failed.includes(u)) f(u, acts[u]); };
  const see = (u, a) => {
    for (const x of a.targets ?? (a.target ? [a.target] : [])) {
      const r = { t: 'seer', target: x, wolf: looksWolf(s, x) };
      if (s.opts.seerRole) r.role = role(s, x);
      note(s, u, r);
    }
  };
  each('seer', see);
  each('cop', see);
  each('aura', (u, a) => a.target && note(s, u, { t: 'aura', target: a.target, special: !['villager', 'wolf'].includes(role(s, a.target)) }));
  each('detective', (u, a) => a.targets && note(s, u, { t: 'detective', targets: a.targets, same: team(s, a.targets[0]) === team(s, a.targets[1]) }));
  each('watcher', (u, a) => a.target && note(s, u, {
    t: 'watcher', target: a.target, visitors: [...new Set(visits.filter(([v, t]) => t === a.target && v !== u).map(([v]) => v))],
  }));
  each('tracker', (u, a) => a.target && note(s, u, {
    t: 'tracker', target: a.target, visited: [...new Set(visits.filter(([v]) => v === a.target).map(([, t]) => t))],
  }));
  each('fox', (u, a) => {
    if (!a.target) return;
    const wolf = [a.target, ...neighbours(s, a.target)].some((v) => looksWolf(s, v));
    note(s, u, { t: 'fox', target: a.target, wolf });
    if (!wolf) s.players[u].foxLost = true;
  });
  each('wolfwitch', (u, a) => a.target && note(s, u, { t: 'wolfwitch', target: a.target, seer: role(s, a.target) === 'seer' }));
  each('mystic', (u, a) => a.see && note(s, u, { t: 'mystic', target: a.see, role: role(s, a.see) }));
  for (const u of s.seats) {
    const r = role(s, u);
    if (r === 'observer' && s.n === 1) note(s, u, { t: 'observer', seer: holder(s, 'seer') ?? null });
    if (r === 'insomniac' && s.players[u].alive && s.jailed !== u && !s.powersLost) {
      note(s, u, { t: 'insomniac', visited: visits.some(([v, t]) => t === u && v !== u) });
    }
    if (r === 'ghost') note(s, u, { t: 'visits', n: s.n, list: visits });
  }
  each('tihi', (u, a) => {
    const chance = Math.min(PEEK_MAX, PEEK_RATE * (Number(a.held) || 0));
    if (rng() < chance) for (const w of alive(s).filter((v) => inPack(s, v))) note(s, w, { t: 'peeker', uid: u });
  });
}

// Nearest living player on each side of u in the seat ring (T6).
function neighbours(s, u) {
  const n = s.seats.length, i = s.seats.indexOf(u), out = [];
  for (const d of [-1, 1]) {
    for (let k = 1; k < n; k++) {
      const v = s.seats[(((i + d * k) % n) + n) % n];
      if (v !== u && s.players[v].alive) { if (!out.includes(v)) out.push(v); break; }
    }
  }
  return out;
}

const mixedLovers = (s) => s.lovers && s.lovers.every((u) => s.players[u].alive) && wolfSide(s, s.lovers[0]) !== wolfSide(s, s.lovers[1]);

// T3: the side a player plays for right now.
function team(s, u) {
  if (mixedLovers(s) && s.lovers.includes(u)) return 'lovers';
  if (role(s, u) === 'vampire') return 'vampire';
  return side(s, u) === 'solo' ? 'solo:' + u : side(s, u);
}

// V1: the martyr may die instead, then Prince and Idiot, then the servant.
function lynch(s, u) {
  const m = s.seats.find((v) => role(s, v) === 'martyr' && s.players[v].alive && v !== u);
  if (m && !s.used.martyr && !s.powersLost) return s.prompts.push({ uid: m, kind: 'martyr', target: u, options: [] });
  hang(s, u);
}

function hang(s, u) {
  const p = s.players[u];
  if (p.role === 'prince' && !p.princeUsed && !s.powersLost) {
    p.princeUsed = true;
    s.lines.push({ t: 'prince', uid: u, role: 'prince' });
    return;
  }
  if (p.role === 'idiot' && !s.idiotUsed && !s.powersLost) {
    s.idiotUsed = true;
    p.canVote = false;
    s.lines.push({ t: 'idiot', uid: u, role: 'idiot' });
    return;
  }
  kill(s, u, 'lynch');
  if (s.ev.well === s.n) s.prompts.push({ uid: u, kind: 'well', roles: s.roleList, options: alive(s) });
  const sv = s.seats.find((v) => role(s, v) === 'servant' && s.players[v].alive);
  if (sv && !s.powersLost) s.prompts.push({ uid: sv, kind: 'servant', target: u, options: [] });
}

function deathLine(s, u, by) {
  const line = { t: 'died', uid: u, by };
  if (s.opts.reveal) line.role = role(s, u);
  return line;
}

function kill(s, u, by) {
  const p = s.players[u];
  if (!p.alive) return;
  p.alive = false;
  s.lines.push(deathLine(s, u, by));
  if (s.opts.will) s.lines.push(s.torn === u ? { t: 'will', uid: u, torn: true } : { t: 'will', uid: u, text: s.wills?.[u] ?? '' }); // TT2
  if (s.jailed === u) s.jailed = null;
  if (counts(s, u)) s.wolfDied = true;
  if (p.role === 'cub') s.cubRage = s.n + 1;
  // R1: personal wins, the game goes on.
  if ((p.role === 'fool' && by === 'lynch') || (p.role === 'angel' && s.n === 1)) s.personal.push(u);
  for (const c of s.seats) {
    if (role(s, c) !== 'contract' || s.players[c].contract !== u) continue;
    if (by === 'lynch') s.personal.push(c);
    else if (s.players[c].alive) { s.players[c].role = 'fool'; note(s, c, { t: 'contractFool' }); }
  }
  if (by === 'lynch' && p.role === 'elder' && s.opts.elderPenalty && !s.powersLost) {
    s.powersLost = true;
    for (const v of alive(s)) if (ROLES[role(s, v)].power) note(s, v, { t: 'powersLost' });
  }
  if (p.role === 'hunter' && !s.powersLost) s.prompts.push({ uid: u, kind: 'hunter' });
  if (s.mayor === u) {
    s.mayor = null;
    s.prompts.push({ uid: u, kind: 'mayorPass' });
  }
  if (p.role === 'seer') {
    const a = s.seats.find((v) => role(s, v) === 'apprentice' && s.players[v].alive);
    if (a) { s.players[a].role = 'seer'; note(s, a, { t: 'promoted' }); }
  }
  if (s.bomb?.holder === u) s.bomb = null;
  for (const w of s.seats) { // P8
    const c = s.players[w];
    if (c.role === 'wildchild' && c.alive && c.idol === u) { Object.assign(c, { role: 'wolf', side: 'wolf' }); note(s, w, { t: 'wild' }); }
  }
  if (s.lovers?.includes(u)) kill(s, s.lovers.find((v) => v !== u), 'love');
  if (p.role === 'avenger' && p.avenge && !s.powersLost) kill(s, p.avenge, 'revenge');
  if (p.role === 'blaster') for (const v of neighbours(s, u)) kill(s, v, 'blast'); // V4
}

// Wait for open prompts, then check for a winner, then move on.
function settle(s, next) {
  if (s.prompts.length) {
    s.phase = 'prompt';
    s.after = next;
    return;
  }
  s.after = null;
  s.winner = winner(s);
  if (s.winner) {
    s.phase = 'over';
    s.won = wonBy(s);
    return;
  }
  s.phase = next;
  if (next !== 'night') return;
  s.n++;
  s.banned = null;
  s.raven = null;
  if (s.n === 3) for (const u of s.seats) { // M4-4
    const p = s.players[u];
    if (p.role === 'drunk' && p.later) { Object.assign(p, { role: p.later, ...ROLES[p.later].start }); note(s, u, { t: 'sober', role: p.later }); }
  }
}

export function winner(s) {
  const live = alive(s);
  // A wolf + non-wolf couple is a third side (rule 15): while both live, nobody else can win.
  if (mixedLovers(s)) return live.length === 2 ? 'lovers' : null;
  if (!live.length) return 'draw';
  const w = sideWinner(s, live);
  return w && live.some((u) => role(s, u) === 'goblin') ? 'goblin' : w; // Yêu tinh steals the win
}

function sideWinner(s, live) {
  if (live.some((u) => role(s, u) === 'piper') && live.every((u) => role(s, u) === 'piper' || s.charmed.includes(u))) return 'piper';
  const wolves = live.filter((u) => counts(s, u)).length;
  const vamps = live.filter((u) => role(s, u) === 'vampire').length;
  if (vamps) return !wolves && vamps >= live.length - vamps ? 'vampire' : null;
  const killers = live.filter((u) => R(s, u).killer); // N9, R2
  if (killers.length) return live.length === 1 ? role(s, killers[0]) : null;
  if (!wolves) return 'village';
  if (wolves >= live.length - wolves) return 'wolf';
  return null;
}

// Everyone who won when the game ended (R1: side winners plus personal wins).
function wonBy(s) {
  const w = s.winner, won = new Set(s.personal);
  const lastWolf = alive(s).filter((u) => counts(s, u)).length === 1;
  for (const u of s.seats) {
    const p = s.players[u];
    if (w === 'village' && p.side === 'village') won.add(u);
    if (w === 'wolf' && p.side === 'wolf' && (p.role !== 'lone' || (p.alive && lastWolf))) won.add(u);
    if (w === 'lovers' && s.lovers.includes(u)) won.add(u);
    if (w === p.role) won.add(u);
    if (p.role === 'bully' && p.bully?.every((t) => !s.players[t].alive)) won.add(u);
  }
  return [...won];
}

// N7 and G3: poison and wounds take effect after the vote of the day.
function endOfDay(s) {
  for (const u of alive(s)) {
    const p = s.players[u];
    if (p.poisoned) { p.poisoned = false; kill(s, u, 'poison'); }
    if (p.wounded && p.wounded < s.n + 1 && p.alive) kill(s, u, 'wounds');
  }
}

// E1-E9: each morning from day 2, maybe draw one ticked, unused, useful card.
function drawEvent(s, rng, P) {
  const o = s.opts;
  if (s.n < 2 || !o.events?.length || rng() >= o.eventChance) return;
  const live = alive(s);
  const wolves = live.filter((u) => counts(s, u));
  const swappable = live.filter((u) => !['ghost', 'medium'].includes(role(s, u)) && !s.lovers?.includes(u)); // E7
  const robbable = live.filter((u) => s.players[u].left > 0 || (role(s, u) === 'witch' && (s.potions.heal || s.potions.poison)));
  const useful = { // E3, E6
    whiteNight: () => live.some((u) => role(s, u) === 'seer'),
    reelect: () => !!s.mayor && s.players[s.mayor].alive,
    letter: () => wolves.length > 0 && live.length - wolves.length >= 3,
    swap: () => swappable.length >= 2,
    robbery: () => robbable.length > 0,
    fullMoon: () => live.some((u) => biter(s, u)),
  };
  const pool = o.events.filter((k) => EVENTS[k] && !s.evUsed.includes(k) && (useful[k]?.() ?? true));
  if (!pool.length) return;
  const any = (a) => a[Math.floor(rng() * a.length)];
  const k = any(pool);
  s.evUsed.push(k);
  s.ev[k] = EVENTS[k].night ? s.n + 1 : s.n; // E5
  s.lines.push({ t: 'event', key: k });
  switch (k) {
    case 'fullMoon': s.cubRage = s.n + 1; break;
    case 'flu': for (const u of shuffled(live, rng).slice(0, 2)) s.lines.push({ t: 'muted', uid: u }); break;
    case 'letter': {
      const w = any(wolves);
      s.lines.push({ t: 'letter', list: shuffled([w, ...shuffled(live.filter((u) => u !== w), rng).slice(0, 2)], rng) });
      break;
    }
    case 'shuffle': s.seats = shuffled(s.seats, rng); s.lines.push({ t: 'shuffle' }); break;
    case 'market': { const u = any(live); s.players[u].armor = true; note(s, u, { t: 'market' }); break; }
    case 'census': s.lines.push({ t: 'census', wolves: wolves.length }); break;
    case 'swap': {
      const [a, b] = shuffled(swappable, rng);
      const strip = ({ alive: _a, canVote: _c, ...r }) => r;
      const ra = strip(s.players[a]), rb = strip(s.players[b]);
      for (const x of Object.keys(ra)) delete s.players[a][x];
      for (const x of Object.keys(rb)) delete s.players[b][x];
      Object.assign(s.players[a], rb);
      Object.assign(s.players[b], ra);
      note(s, a, { t: 'swap', role: role(s, a) });
      note(s, b, { t: 'swap', role: role(s, b) });
      break;
    }
    case 'rumor': { // E9
      const u = any(live), v = any(live.filter((x) => x !== u));
      if (v) note(s, u, { t: 'rumor', target: v, wolf: rng() < 0.5 });
      break;
    }
    case 'robbery': {
      const u = any(robbable), p = s.players[u];
      if (p.left > 0) p.left--;
      else if (s.potions.heal) s.potions.heal = false;
      else s.potions.poison = false;
      note(s, u, { t: 'robbed' });
      break;
    }
    case 'torch': s.lines.push({ t: 'torch', count: P.visits.length }); break;
  }
}

// Up to n most frequent values; ties broken by `prefer` if it is among them, else at random (rule 2).
function pickTop(values, rng, n, prefer) {
  const c = {};
  for (const v of values) c[v] = (c[v] || 0) + 1;
  const out = [];
  while (out.length < n) {
    const left = Object.keys(c).filter((k) => !out.includes(k));
    if (!left.length) break;
    const max = Math.max(...left.map((k) => c[k]));
    const top = left.filter((k) => c[k] === max);
    out.push(top.includes(prefer) ? prefer : top[Math.floor(rng() * top.length)]);
  }
  return out;
}

export function privateFor(s, u) {
  const p = s.players[u];
  if (!p) return null;
  const v = { role: p.role, alive: p.alive, notes: s.notes[u], action: actionFor(s, u), mine: s.acts[u] ?? null, jailed: s.jailed === u, will: s.opts.will ? s.wills?.[u] ?? '' : null };
  if (inPack(s, u) || p.role === 'minion') {
    v.pack = s.seats.filter((w) => inPack(s, w));
    if (s.phase === 'night' && inPack(s, u) && s.ev.wisp !== s.n) v.packVotes = Object.fromEntries(s.seats.filter((w) => biter(s, w) && s.acts[w]).map((w) => [w, s.acts[w].target ?? null]));
  }
  if (p.role === 'vampire') v.coven = s.seats.filter((w) => role(s, w) === 'vampire');
  if (p.role === 'arsonist') v.doused = s.doused.filter((d) => s.players[d].alive);
  if (p.role === 'piper') v.charmed = s.charmed.filter((d) => s.players[d].alive);
  if (p.role === 'tihi' && s.phase === 'night' && s.acts[u]?.peeking) {
    v.peek = {
      votes: s.seats.filter((w) => biter(s, w) && s.acts[w]?.target).map((w) => [w, s.acts[w].target]),
      letters: Math.floor(Number(s.acts[u].held) || 0),
    };
  }
  return v;
}

export function publicFor(s) {
  const over = s.phase === 'over';
  const q = s.phase === 'prompt' ? s.prompts[0] : null;
  return {
    phase: s.phase, n: s.n, step: s.step, seats: s.seats, alive: s.seats.filter((u) => s.players[u].alive || s.hidden?.uids.includes(u)), mayor: s.mayor, lines: s.lines,
    acted: Object.keys(s.acts).length, needed: needed(s).length,
    waitingFor: q && q.kind !== 'ghostAnswer' ? q.uid : null, // do not show who the ghost is
    will: !!s.opts.will,
    winner: s.winner, roles: over ? Object.fromEntries(s.seats.map((u) => [u, role(s, u)])) : null,
    lovers: over ? s.lovers : null, won: over ? s.won : null,
  };
}

// CH2-CH4, CH6 (docs/wolf-rules.md): who may read and write each chat channel right now.
// CH9-CH12: private channels for roles that know each other; roles.spirit marks Con Ma as yes/no only.
// CH15: a key that changes at every night/day switch; null when the game is over (keep the last day's chat).
export const chatEpoch = (s) => (s.phase === 'over' ? null : `${s.round}${s.phase === 'night' || s.phase === 'witch' ? 'n' : 'd'}`);

export function chatAccess(s) {
  const live = alive(s), dead = s.seats.filter((u) => !s.players[u].alive);
  const night = s.phase === 'night' || s.phase === 'witch';
  const twoUp = (l) => (l.length >= 2 ? l : []);
  const ghost = s.seats.find((u) => role(s, u) === 'ghost');
  const medium = live.find((u) => role(s, u) === 'medium');
  const extra = s.phase === 'over' ? { lovers: [], bros: [], vamp: [], spirit: [] } : {
    lovers: s.lovers?.every((u) => s.players[u].alive) ? [...s.lovers] : [],
    bros: twoUp(live.filter((u) => role(s, u) === 'brother')),
    vamp: night ? live.filter((u) => role(s, u) === 'vampire') : [],
    spirit: night && ghost && medium ? [ghost, medium] : [],
  };
  const roles = extra.spirit.length ? { spirit: { [ghost]: 'yesno' } } : {};
  if (s.phase === 'over') return { all: [...s.seats], wolf: [], dead, ...extra, roles };
  if (night) return { all: [], wolf: live.filter((u) => inPack(s, u)), dead, ...extra, roles };
  return { all: live, wolf: [], dead, ...extra, roles };
}
