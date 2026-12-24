// Triều đình, TD1-TD9 in docs/deck-rules.md. Our own role set: claim a role to use it, anyone may call the bluff.
// Work left in a turn is a queue of tasks (agenda) so the state stays plain JSON between messages.
export const id = 'court';
export const name = 'Triều đình';
export const MIN = 2, MAX = 6;
const STAKE = 20, PETITION = 6, MUST = 9;
export const ROLES = { thue: 'Quan thuế', khach: 'Thích khách', tuong: 'Tướng quân', su: 'Sứ thần', y: 'Thái y' };
export const ACTS = { farm: 'Làm ruộng', petition: 'Dâng sớ', thue: 'Thu thuế', khach: 'Ám sát', tuong: 'Ra trận', su: 'Đi sứ', y: 'Bắt mạch' };
const TARGETED = ['petition', 'khach', 'tuong', 'y'];
const COST = { petition: PETITION, khach: 3 };

function shuffle(a, rng) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export const live = (g, u) => g.hands[u].filter((c) => !c.lost);
export const alive = (g) => g.seats.filter((u) => live(g, u).length);

export function create(seats, opts = {}, rng = Math.random) {
  const deck = shuffle(Object.keys(ROLES).flatMap((r) => [r, r, r]), rng); // TD1: three of each role
  const hands = Object.fromEntries(seats.map((u) => [u, [{ r: deck.pop() }, { r: deck.pop() }]]));
  return { seats: [...seats], hands, coins: Object.fromEntries(seats.map((u) => [u, 2])), deck, turn: 0, phase: 'turn', p: null, agenda: [], passed: [], loser: null, peek: {}, offer: null, shown: null, winner: null };
}

export function waitingOn(g) {
  if (g.winner) return [];
  if (g.phase === 'turn' || g.phase === 'exchange') return [g.seats[g.turn]];
  if (g.phase === 'block') return [g.p.target];
  if (g.phase === 'lose') return [g.loser];
  const claimer = g.phase === 'respond' ? g.p.actor : g.p.target; // respond, respondBlock
  return alive(g).filter((u) => u !== claimer && !g.passed.includes(u));
}

function run(g, rng) {
  while (g.agenda.length) {
    const t = g.agenda[0];
    if (t.t === 'lose') {
      const l = live(g, t.u);
      if (l.length > 1) { g.phase = 'lose'; g.loser = t.u; return; }
      if (l.length === 1) l[0].lost = true;
    } else if (t.t === 'block') {
      if (live(g, g.p.target).length) { g.agenda.shift(); g.phase = 'block'; return; }
    } else if (t.t === 'effect') {
      g.agenda.shift();
      if (effect(g, rng)) return;
      continue;
    } else if (t.t === 'end') {
      g.agenda = [];
      return nextTurn(g);
    }
    g.agenda.shift();
  }
}

function nextTurn(g) {
  const a = alive(g);
  if (a.length <= 1) { g.winner = a[0] ?? null; return; } // TD9
  do g.turn = (g.turn + 1) % g.seats.length; while (!live(g, g.seats[g.turn]).length);
  Object.assign(g, { phase: 'turn', p: null, passed: [], loser: null, offer: null });
}

// TD4: returns true when the effect waits on a choice.
function effect(g, rng) {
  const { actor, act, target } = g.p;
  if (act === 'thue') for (const u of alive(g)) if (u !== actor && g.coins[u]) { g.coins[u]--; g.coins[actor]++; }
  if (act === 'khach' && live(g, target).length) { g.agenda.unshift({ t: 'lose', u: target }); }
  if (act === 'tuong') { g.coins[actor] += 2; if (g.coins[target]) g.coins[target]--; }
  if (act === 'y' && live(g, target).length) { const l = live(g, target); g.peek[actor] = { u: target, r: l[Math.floor(rng() * l.length)].r }; }
  if (act === 'su' && g.deck.length && live(g, actor).length) {
    g.offer = g.deck.pop();
    g.phase = 'exchange';
    return true;
  }
  return false;
}

// TD6: a caught bluffer loses a role; a true claim costs the caller a role and the shown card is reshuffled.
function challenge(g, claimer, caller, role, rng) {
  const card = live(g, claimer).find((c) => c.r === role);
  g.shown = { claimer, caller, role, truth: !!card };
  if (card) {
    g.deck.push(card.r);
    shuffle(g.deck, rng);
    card.r = g.deck.pop();
  }
  return card ? caller : claimer;
}

export function apply(g, u, act, rng = Math.random) {
  if (!waitingOn(g).includes(u)) throw new Error('Chưa tới lượt bạn');
  const k = act?.kind;
  if (g.phase === 'turn') {
    const a = act?.act, target = act?.target;
    if (k !== 'act' || !ACTS[a]) throw new Error('Chọn một việc');
    if (g.coins[u] >= MUST && a !== 'petition') throw new Error(`Có từ ${MUST} lượng thì phải dâng sớ`); // TD3
    if ((COST[a] ?? 0) > g.coins[u]) throw new Error('Không đủ lượng');
    if (TARGETED.includes(a) && (target === u || !live(g, target ?? '').length)) throw new Error('Chọn một người còn trong triều');
    g.coins[u] -= COST[a] ?? 0; // TD5: the cost is paid when the order is given
    g.p = { actor: u, act: a, target: TARGETED.includes(a) ? target : null };
    g.shown = null;
    if (a === 'farm') { g.coins[u]++; g.agenda = [{ t: 'end' }]; run(g, rng); return { g, text: 'làm ruộng, được 1 lượng' }; }
    if (a === 'petition') { g.agenda = [{ t: 'lose', u: target }, { t: 'end' }]; run(g, rng); return { g, text: 'dâng sớ hạ một người' }; }
    g.phase = 'respond';
    g.passed = [];
    return { g, text: `khai ${ROLES[a]} để ${ACTS[a].toLowerCase()}` };
  }
  if (g.phase === 'respond' || g.phase === 'respondBlock') {
    const blockPhase = g.phase === 'respondBlock';
    if (k === 'pass') {
      g.passed.push(u);
      if (waitingOn(g).length) return { g, text: null };
      g.agenda = blockPhase ? [{ t: 'end' }] : [...(g.p.act === 'khach' ? [{ t: 'block' }] : []), { t: 'effect' }, { t: 'end' }];
      const blocker = g.p.target; // read before run() ends the turn and clears g.p
      run(g, rng);
      return blockPhase ? { g, text: 'chặn được ám sát', by: blocker } : { g, text: null };
    }
    if (k !== 'challenge') throw new Error('Bắt hoặc bỏ qua');
    const claimer = blockPhase ? g.p.target : g.p.actor, role = blockPhase ? 'y' : g.p.act;
    const loser = challenge(g, claimer, u, role, rng);
    const truth = loser === u;
    if (!blockPhase) g.agenda = truth ? [{ t: 'lose', u }, ...(g.p.act === 'khach' ? [{ t: 'block' }] : []), { t: 'effect' }, { t: 'end' }] : [{ t: 'lose', u: claimer }, { t: 'end' }];
    else g.agenda = truth ? [{ t: 'lose', u }, { t: 'end' }] : [{ t: 'lose', u: claimer }, { t: 'effect' }, { t: 'end' }];
    run(g, rng);
    return { g, text: `bắt ${ROLES[role]}: ${truth ? 'khai thật, người bắt mất một vai' : 'khai gian, người khai mất một vai'}` };
  }
  if (g.phase === 'block') {
    if (k === 'allow') { run(g, rng); return { g, text: null }; }
    if (k !== 'block') throw new Error('Chặn hoặc chịu');
    g.phase = 'respondBlock';
    g.passed = [];
    return { g, text: 'khai Thái y để chặn ám sát' };
  }
  if (g.phase === 'lose') {
    const c = live(g, u)[Number(act?.i)];
    if (k !== 'lose' || !c) throw new Error('Chọn một vai để mất');
    c.lost = true;
    g.agenda.shift();
    g.loser = null;
    run(g, rng);
    return { g, text: `mất vai ${ROLES[c.r]}` };
  }
  if (g.phase === 'exchange') {
    const l = live(g, u), i = Number(act?.i);
    if (k !== 'return' || !(i >= 0 && i <= l.length)) throw new Error('Chọn lá trả lại');
    if (i < l.length) { const back = l[i].r; l[i].r = g.offer; g.deck.unshift(back); } else g.deck.unshift(g.offer); // TD7
    g.offer = null;
    run(g, rng);
    return { g, text: 'đi sứ xong' };
  }
  throw new Error('Không làm được lúc này');
}

// TD8: on timeout the machine farms, lets orders pass, allows the strike, drops the first role, returns the new card.
export function timeout(g, rng = Math.random) {
  const u = waitingOn(g)[0];
  if (g.phase === 'turn') {
    if (g.coins[u] >= MUST) return apply(g, u, { kind: 'act', act: 'petition', target: alive(g).find((x) => x !== u) }, rng);
    return apply(g, u, { kind: 'act', act: 'farm' }, rng);
  }
  if (g.phase === 'respond' || g.phase === 'respondBlock') { let r; for (const x of waitingOn(g)) r = apply(g, x, { kind: 'pass' }, rng); return r; }
  if (g.phase === 'block') return apply(g, u, { kind: 'allow' }, rng);
  if (g.phase === 'lose') return apply(g, u, { kind: 'lose', i: 0 }, rng);
  return apply(g, u, { kind: 'return', i: live(g, u).length }, rng);
}

export function end(g) {
  if (!g.winner) return null;
  return { winner: g.winner, transfers: g.seats.filter((u) => u !== g.winner).map((u) => [u, g.winner, STAKE]), text: 'người cuối cùng còn trong triều' };
}

export function view(g, u) {
  return {
    mine: u && g.hands[u] ? g.hands[u].map((c) => ({ ...c })) : null,
    lost: Object.fromEntries(g.seats.map((x) => [x, g.hands[x].filter((c) => c.lost).map((c) => c.r)])),
    alive: Object.fromEntries(g.seats.map((x) => [x, live(g, x).length])),
    coins: g.coins, phase: g.phase, p: g.p, turn: g.seats[g.turn], shown: g.shown, deck: g.deck.length,
    peek: u ? g.peek[u] ?? null : null, offer: u && g.phase === 'exchange' && g.seats[g.turn] === u ? g.offer : null,
    totals: g.winner ? Object.fromEntries(g.seats.map((x) => [x, g.hands[x].map((c) => ROLES[c.r]).join(', ')])) : null,
  };
}
