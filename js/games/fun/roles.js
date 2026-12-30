// Mạo danh, VA1-VA7 in docs/fun-rules.md. Effects wait in g.queue and run() drains it until a player must choose.
import { shuffle, fail } from './util.js';
import { newTraps, spring, trapView } from './trap.js';

export const id = 'roles', name = 'Mạo danh', MIN = 2, MAX = 6;
export const MODES = [['cards', 'Thua lần bắt thì mất lá'], ['trap', 'Thua lần bắt thì bóp cò khẩu súng']];
export const ROLE_NAME = { chief: 'Trưởng làng', thief: 'Kẻ trộm', merchant: 'Thương nhân', witch: 'Phù thủy', healer: 'Thầy thuốc' };
// VA7: the same five seats dressed as a royal court; tax, steal and healer work differently there.
export const RULES = [['court', 'Chơi bộ vai Triều đình: Quan thuế, Tướng quân, Sứ thần, Thích khách, Thái y', false]];
export const COURT_NAME = { chief: 'Quan thuế', thief: 'Tướng quân', merchant: 'Sứ thần', witch: 'Thích khách', healer: 'Thái y' };
export const nameOf = (court, role) => (court ? COURT_NAME : ROLE_NAME)[role];
export const blockers = (court, kind) => (court && kind === 'steal' ? [] : BLOCK[kind] ?? []);
const COURT_TEXT = { aid: 'xin trợ cấp 2 xu', tax: 'nói là Quan thuế, thu mỗi người 1 xu', steal: 'nói là Tướng quân, ra trận', swap: 'nói là Sứ thần, đổi bài', hex: 'nói là Thích khách, ám sát', peek: 'nói là Thái y, xem trộm một lá' };
export const CLAIM = { tax: 'chief', steal: 'thief', swap: 'merchant', hex: 'witch', peek: 'healer' };
export const BLOCK = { aid: ['chief'], steal: ['thief', 'merchant'], hex: ['healer'] };
const ACT_TEXT = { income: 'lấy 1 xu', aid: 'xin trợ cấp 2 xu', tax: 'nói là Trưởng làng, thu thuế 3 xu', steal: 'nói là Kẻ trộm, trộm 2 xu', swap: 'nói là Thương nhân, đổi bài', hex: 'nói là Phù thủy, yểm bùa', banish: 'trả 7 xu trục xuất' };

const hidden = (g, u) => g.cards[u].map((c, i) => (c.up ? -1 : i)).filter((i) => i >= 0);
export const isAlive = (g, u) => hidden(g, u).length > 0;
const alive = (g) => g.seats.filter((u) => isAlive(g, u));
const done = (g) => alive(g).length <= 1;
const holds = (g, u, role) => g.cards[u].findIndex((c) => !c.up && c.role === role);

export function create(seats, opts, rng) {
  const deck = shuffle(Object.keys(ROLE_NAME).flatMap((r) => [r, r, r]), rng); // VA1
  const g = { seats: [...seats], coins: {}, cards: {}, deck, turn: 0, phase: 'act', pending: null, block: null, passed: [], losing: null, swapOpts: null, queue: [] };
  for (const u of seats) { g.cards[u] = [{ role: g.deck.pop(), up: false }, { role: g.deck.pop(), up: false }]; g.coins[u] = 2; }
  if (opts?.mode === 'trap') g.traps = newTraps(seats, rng); // VA5
  if (opts?.rules?.court) { g.court = true; g.peek = {}; }
  return g;
}

export function waitingOn(g) {
  if (done(g)) return [];
  if (g.phase === 'act') return [g.seats[g.turn]];
  if (g.phase === 'lose') return [g.losing];
  if (g.phase === 'swap') return [g.pending.actor];
  const skip = g.phase === 'react' ? g.pending.actor : g.block.by;
  return alive(g).filter((u) => u !== skip && !g.passed.includes(u));
}

// VA3: a claim that holds up costs the challenger a card; the claimer swaps the shown card for a fresh one.
function reshuffle(g, u, role, rng) {
  const i = holds(g, u, role);
  g.deck.push(role);
  g.deck = shuffle(g.deck, rng);
  g.cards[u][i] = { role: g.deck.pop(), up: false };
}

function run(g, rng) {
  while (g.queue.length && !done(g)) {
    const [step, u, viaChallenge] = g.queue.shift();
    if (step === 'lose') {
      if (!isAlive(g, u)) continue;
      if (viaChallenge && g.traps) { // VA5
        if (spring(g.traps, u)) for (const c of g.cards[u]) c.up = true;
        continue;
      }
      const hs = hidden(g, u);
      if (hs.length === 1) { g.cards[u][hs[0]].up = true; continue; } // VA4
      g.phase = 'lose';
      g.losing = u;
      return;
    }
    if (step === 'resolve') {
      const { actor, kind, target } = g.pending;
      if (kind === 'aid') g.coins[actor] += 2;
      if (kind === 'tax' && g.court) { for (const x of alive(g)) if (x !== actor && g.coins[x]) { g.coins[x]--; g.coins[actor]++; } } else if (kind === 'tax') g.coins[actor] += 3;
      if (kind === 'peek' && isAlive(g, target)) { const h = hidden(g, target); g.peek[actor] = { u: target, role: g.cards[target][h[Math.floor(rng() * h.length)]].role }; }
      if (kind === 'steal' && g.court) { g.coins[actor] += 2; if (g.coins[target]) g.coins[target]--; } else if (kind === 'steal') { const n = Math.min(2, g.coins[target]); g.coins[target] -= n; g.coins[actor] += n; }
      if (kind === 'hex') g.queue.unshift(['lose', target, false]);
      if (kind === 'swap' && isAlive(g, actor)) {
        g.swapOpts = [...hidden(g, actor).map((i) => g.cards[actor][i].role), g.deck.pop(), g.deck.pop()];
        g.phase = 'swap';
        return;
      }
      continue;
    }
    // endTurn
    for (let k = 1; k <= g.seats.length; k++) { const j = (g.turn + k) % g.seats.length; if (isAlive(g, g.seats[j])) { g.turn = j; break; } }
    Object.assign(g, { phase: 'act', pending: null, block: null, passed: [], losing: null, swapOpts: null });
  }
}

export function apply(g, u, act, rng) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  const k = act?.kind;
  if (g.phase === 'act') {
    const t = act.target;
    if (g.coins[u] >= 10 && k !== 'banish') fail('Có từ 10 xu thì phải trục xuất');
    if (!ACT_TEXT[k] && !(g.court && k === 'peek')) fail('Chọn một việc');
    if (['steal', 'hex', 'banish', 'peek'].includes(k) && (t === u || !g.seats.includes(t) || !isAlive(g, t))) fail('Chọn một người còn trong ván');
    if (k === 'banish' && g.coins[u] < 7) fail('Cần 7 xu');
    if (k === 'hex' && g.coins[u] < 3) fail('Cần 3 xu');
    const text = (g.court && COURT_TEXT[k]) || ACT_TEXT[k]; // the screen names the target from g.pending
    if (k === 'income') { g.coins[u] += 1; g.queue = [['end']]; run(g, rng); return { g, text }; }
    if (k === 'banish') { g.coins[u] -= 7; g.queue = [['lose', t, false], ['end']]; run(g, rng); return { g, text }; }
    if (k === 'hex') g.coins[u] -= 3;
    Object.assign(g, { pending: { actor: u, kind: k, target: t ?? null }, phase: 'react', passed: [] });
    return { g, text };
  }
  if (g.phase === 'lose') {
    if (!hidden(g, u).includes(Number(act?.i))) fail('Chọn một lá úp để mất');
    g.cards[u][Number(act.i)].up = true;
    g.phase = 'busy';
    run(g, rng);
    return { g, text: `mất lá ${nameOf(g.court, g.cards[u][Number(act.i)].role)}` };
  }
  if (g.phase === 'swap') {
    const keep = act?.keep, n = hidden(g, u).length;
    if (!Array.isArray(keep) || keep.length !== n || new Set(keep).size !== n || !keep.every((i) => Number.isInteger(i) && i >= 0 && i < g.swapOpts.length)) fail(`Giữ đúng ${n} lá`);
    hidden(g, u).forEach((ci, j) => { g.cards[u][ci].role = g.swapOpts[keep[j]]; });
    g.deck = shuffle([...g.deck, ...g.swapOpts.filter((_, i) => !keep.includes(i))], rng);
    g.phase = 'busy';
    run(g, rng);
    return { g, text: 'đổi bài xong' };
  }
  const { actor, kind, target } = g.pending;
  if (k === 'pass') {
    g.passed.push(u);
    if (waitingOn(g).length) return { g, text: null };
    g.queue = g.phase === 'react' ? [['resolve'], ['end']] : [['end']]; // everyone let it go
    const blocked = g.phase === 'blockReact';
    run(g, rng);
    return { g, text: blocked ? 'cả bàn để yên, việc bị chặn' : 'cả bàn để yên' };
  }
  if (k === 'block') {
    if (g.phase !== 'react' || !blockers(g.court, kind).includes(act.role)) fail('Không chặn được việc này bằng vai đó');
    if (kind !== 'aid' && u !== target) fail('Chỉ người bị nhắm mới chặn được');
    Object.assign(g, { block: { by: u, role: act.role }, phase: 'blockReact', passed: [] });
    return { g, text: `nói là ${nameOf(g.court, act.role)}, chặn lại` };
  }
  if (k !== 'challenge') fail('Bỏ qua, bắt hoặc chặn');
  if (g.phase === 'react') {
    const role = CLAIM[kind];
    if (!role) fail('Việc này không ai bắt được');
    const ok = holds(g, actor, role) >= 0;
    if (ok) { reshuffle(g, actor, role, rng); g.queue = [['resolve'], ['lose', u, true], ['end']]; } // VA3: the action goes through at once
    else { if (kind === 'hex') g.coins[actor] += 3; g.queue = [['lose', actor, true], ['end']]; }
    g.phase = 'busy';
    run(g, rng);
    return { g, text: `bắt ${nameOf(g.court, role)}: ${ok ? 'bắt hụt' : 'bắt trúng, người đó nói dối'}` };
  }
  const { by, role } = g.block;
  if (holds(g, by, role) >= 0) { reshuffle(g, by, role, rng); g.queue = [['lose', u, true], ['end']]; }
  else g.queue = [['lose', by, true], ['resolve'], ['end']];
  const ok = g.queue[0][1] === u;
  g.phase = 'busy';
  run(g, rng);
  return { g, text: `bắt lần chặn ${nameOf(g.court, role)}: ${ok ? 'bắt hụt, vẫn bị chặn' : 'bắt trúng, việc vẫn làm'}` };
}

export function timeout(g, rng) { // VA6
  const w = waitingOn(g), u = w[0];
  if (g.phase === 'act') {
    if (g.coins[u] < 10) return apply(g, u, { kind: 'income' }, rng);
    const t = alive(g).find((x) => x !== u);
    return apply(g, u, { kind: 'banish', target: t }, rng);
  }
  if (g.phase === 'lose') return apply(g, u, { kind: 'lose', i: hidden(g, u)[0] }, rng);
  if (g.phase === 'swap') return apply(g, u, { kind: 'swap', keep: hidden(g, u).map((_, j) => j) }, rng);
  let r;
  for (const x of w) r = apply(g, x, { kind: 'pass' }, rng);
  return { ...r, by: u };
}

export function end(g) {
  if (!done(g)) return null;
  const [w] = alive(g);
  return { winners: [w], losers: g.seats.filter((x) => x !== w), text: 'Người cuối cùng còn lá úp' };
}

export function view(g, u) {
  return {
    turn: g.seats[g.turn], phase: g.phase, coins: g.coins, deck: g.deck.length,
    cards: Object.fromEntries(g.seats.map((x) => [x, g.cards[x].map((c) => ({ up: c.up, role: c.up || x === u ? c.role : null }))])),
    pending: g.pending, block: g.block, passed: g.passed, losing: g.losing, waiting: waitingOn(g),
    swapOpts: u && g.pending?.actor === u ? g.swapOpts : null, court: !!g.court, peek: (u && g.peek?.[u]) || null,
    traps: g.traps ? trapView(g.traps) : null, out: g.seats.filter((x) => !isAlive(g, x)),
  };
}
