// Một Lá rules engine (docs/card-rules.md). Pure functions: the host device runs them,
// every call takes a state and returns a new one, and throws on a move that is not allowed.
import { classicDeck, blitzDeck, allWildDeck, mercyDeck, flipDeck, points, COLORS, DARK } from './deck.js';

export const MIN = 2, MAX = 10;
export const RULES = { L1: true, L2: false, L3: false, L4: false, L5: false, L6: true, L7: true, L8: false, L9: false, L10: true, L11: false, L12: false, L13: false };
const DRAWS = { d1: 1, d2: 2, wd2: 2, wd4: 4, cd4: 4, rd4: 4, d5: 5, d6: 6, d10: 10 };
const colorsOf = (s) => (s.side === 'dark' ? DARK : COLORS); // F3
const isWild = (c) => c.color === null;
const isNum = (c) => /^\d$/.test(c.v);
const plain = (s, c) => isNum(c) || (s.mode === 'allwild' && c.v === 'wild'); // W4
const LIMIT = { blitz: [2, 6], teams: [4, 4] }; // B1, D1
const partner = (s, p) => s.seats[(s.seats.indexOf(p) + 2) % 4];
const no = (msg) => { throw new Error(msg); };

export function shuffle(a, rng = Math.random) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function createGame({ seats, rules = {}, rng = Math.random, scores = null, deck = null, mode = 'classic', ext = false }) {
  const [lo, hi] = LIMIT[mode] ?? [MIN, MAX];
  if (seats.length < lo || seats.length > hi) no(lo === hi ? `Cần đúng ${lo} người` : `Cần ${lo}-${hi} người`);
  const r = { ...RULES, ...rules };
  if (mode === 'teams') r.L11 = r.L12 = false; // D4
  if (mode === 'mercy') { r.L1 = r.L3 = r.L5 = r.L12 = true; r.L6 = false; } // S3, S4
  const fresh = mode === 'blitz' ? blitzDeck({ ext }) : mode === 'allwild' ? allWildDeck() : mode === 'mercy' ? mercyDeck() : mode === 'flip' ? flipDeck(rng)
    : classicDeck({ blanks: r.L13 ? 4 : 0, ext });
  const draw = shuffle(deck ? structuredClone(deck) : fresh, rng);
  const hands = Object.fromEntries(seats.map((u) => [u, draw.splice(0, mode === 'blitz' ? 5 : 7)]));
  const back = [];
  const opener = mode === 'allwild' ? (c) => c.v === 'wild' : isNum; // K2, W4
  while (draw.length > 1 && !opener(draw[0])) back.push(draw.shift());
  const top = draw.shift();
  draw.push(...back);
  shuffle(draw, rng);
  return {
    mode, side: 'light', seats, active: [...seats], done: [], team: null, rules: r, hands, draw, discard: [top], color: top.color, dir: 1, turn: seats[0],
    phase: 'turn', pending: null, drawn: null, after: null, unsafe: null, called: [], rule: null, extraRules: [],
    winner: null, scores: scores ?? Object.fromEntries(seats.map((u) => [u, 0])), lines: [], step: 0,
  };
}

const top = (s) => s.discard[s.discard.length - 1];
const nextOf = (s, u, k = 1) => {
  const a = s.active;
  let i = a.indexOf(u);
  for (let n = 0; n < k; n++) i = (i + s.dir + a.length) % a.length;
  return a[i];
};
const canStack = (s, c) => (s.mode === 'mercy' ? DRAWS[c.v] >= DRAWS[s.pending.v] // S3
  : s.rules.L1 && (c.v === s.pending.v || (s.rules.L2 && c.v in DRAWS)));
const matches = (s, c) => (s.pending ? c.v === 'shield' || canStack(s, c) : s.mode === 'allwild' || isWild(c) || c.color === s.color || c.v === top(s).v);

function drawCards(s, u, n, rng) {
  const got = [];
  for (let i = 0; i < n; i++) {
    if (!s.draw.length) { // K3
      const rest = s.discard.slice(0, -1);
      s.discard = [top(s)];
      s.draw = shuffle(rest, rng);
      if (!s.draw.length) break;
    }
    got.push(s.draw.shift());
  }
  s.hands[u].push(...got);
  if (s.hands[u].length > 2) s.called = s.called.filter((x) => x !== u);
  return got;
}

// L12, K17: true when u is out. Their cards go to the bottom of the draw pile.
function checkOut(s, u) {
  if (!s.rules.L12 || s.hands[u].length < 25) return false;
  if (s.turn === u) s.turn = nextOf(s, u);
  s.draw.push(...s.hands[u]);
  s.hands[u] = [];
  s.active = s.active.filter((x) => x !== u);
  s.lines.push({ t: 'out', uid: u });
  if (s.active.length === 1) finish(s, s.active[0]);
  return true;
}

function finish(s, w) {
  s.phase = 'over';
  s.winner = w;
  s.pending = null;
  if (s.rules.L11) s.scores[w] += s.seats.reduce((n, u) => n + s.hands[u].reduce((m, c) => m + points(c), 0), 0);
  if (s.mode === 'teams') s.team = s.seats.filter((p) => p === w || p === partner(s, w));
  s.lines.push({ t: 'win', uid: w });
}

// Move the turn on. Anyone left with no cards wins, or in Đồng đội leaves the round (D3).
function advance(s, u, step = 1) {
  s.phase = 'turn';
  s.turn = nextOf(s, u, step);
  const empty = s.active.filter((p) => !s.hands[p].length);
  if (!empty.length) return;
  if (s.mode !== 'teams') return finish(s, empty.includes(u) ? u : empty[0]);
  for (const p of empty) {
    if (s.turn === p) s.turn = nextOf(s, p);
    s.active = s.active.filter((x) => x !== p);
    s.done.push(p);
    s.lines.push({ t: 'done', uid: p });
    if (s.done.includes(partner(s, p))) return finish(s, p);
  }
}

// M3: gather every hand, shuffle, deal again starting from the next player.
function storm(s, u, rng) {
  const all = shuffle(s.active.flatMap((p) => s.hands[p]), rng);
  const order = s.active.map((_, i) => nextOf(s, u, i + 1));
  for (const p of order) s.hands[p] = [];
  all.forEach((c, i) => s.hands[order[i % order.length]].push(c));
  s.unsafe = null;
  s.called = [];
  s.lines.push({ t: 'storm', uid: u });
}

// After a card's colour is settled: move the turn on, or stop for a swap, a target or a blank card's rule.
function proceed(s, u, v, k, rng) {
  if (v === 'blank' && s.rules.L13) { s.phase = 'rule'; s.rule = { uid: u, text: null, votes: {} }; return; }
  if ((v === '7' && s.rules.L5) || v === 'trade') { s.phase = 'swap'; return; }
  if (v === 'tgt4' || v === 'tgt2') { s.phase = 'target'; s.after = { u, v }; return; }
  if (v === '0' && s.rules.L5) {
    const old = { ...s.hands };
    for (const p of s.active) s.hands[nextOf(s, p)] = old[p];
    s.unsafe = null;
    s.called = [];
    s.lines.push({ t: 'rotate' });
  }
  if (v === 'storm') storm(s, u, rng);
  if (v === 'purge') { // M4
    const gone = s.hands[u].filter((c) => c.color === s.color);
    s.hands[u] = s.hands[u].filter((c) => c.color !== s.color);
    s.discard.splice(s.discard.length - 1, 0, ...gone);
    s.lines.push({ t: 'purge', uid: u, n: gone.length });
  }
  if (v === 'flip') { // F5
    for (const c of [...s.draw, ...s.discard, ...s.active.flatMap((p) => s.hands[p])]) {
      const front = { color: c.color, v: c.v };
      c.color = c.alt.color;
      c.v = c.alt.v;
      c.alt = front;
    }
    s.draw.reverse();
    s.side = s.side === 'dark' ? 'light' : 'dark';
    s.color = top(s).color;
    s.lines.push({ t: 'flip', uid: u, side: s.side });
    if (!s.color) { s.phase = 'color'; s.after = { u, v: 'flipped', k: 1 }; return; }
  }
  let step = 1;
  if (v === 'roulette') { // S7
    const victim = nextOf(s, u);
    let n = 0;
    for (;;) {
      const got = drawCards(s, victim, 1, rng);
      if (!got.length) break;
      n++;
      if (got[0].color === s.color) break;
    }
    s.lines.push({ t: 'roulette', uid: victim, n });
    if (checkOut(s, victim)) { if (s.phase === 'over') return; } else step = 2;
  }
  if (v === 'skipall') step = 0; // S5
  if (v === 'rd4' && k % 2) s.dir *= -1; // S6
  if (v === 'skip') step = 1 + k;
  if (v === 'skip2') step = 1 + 2 * k;
  if (v === 'rev' && k % 2) { s.dir *= -1; if (s.active.length === 2) step = 2; } // K6
  advance(s, u, step);
}

function play(s, u, ids, jump, rng, t = null) {
  const hand = s.hands[u];
  const cards = ids.map((id) => hand.find((c) => c.id === id));
  if (!ids.length || cards.some((c) => !c) || new Set(ids).size !== ids.length) no('Không có lá này');
  if (cards.length > 1 && (!s.rules.L9 || cards.some(isWild) || cards.some((c) => c.v !== cards[0].v))) no('Không đánh nhiều lá như vậy được');
  if (s.pending ? !cards.every((c) => matches(s, c)) : !matches(s, cards[0])) no('Lá này không hợp');
  if (s.rules.L8 && hand.length === cards.length && cards.some((c) => !plain(s, c))) no('Không được về bằng lá chức năng');
  const before = s.color;
  const guilty = hand.some((c) => !ids.includes(c.id) && c.color === before);
  const prior = s.pending;
  s.hands[u] = hand.filter((c) => !ids.includes(c.id));
  s.discard.push(...cards);
  const last = cards[cards.length - 1];
  if (!isWild(last)) s.color = last.color;
  // Copy the faces: a later Lật (F5) turns the card objects over.
  s.lines.push({ t: jump ? 'jump' : 'play', uid: u, cards: cards.map((c) => ({ color: c.color, v: c.v })) });
  if (s.hands[u].length === 1 && s.rules.L7 && !s.called.includes(u)) { s.unsafe = u; s.unsafeAt = t; } // K5, K16: a.t is the host's clock
  if (last.v in DRAWS) {
    s.pending = { n: (prior?.n ?? 0) + DRAWS[last.v] * cards.length, v: last.v, by: u,
      challenge: !prior && last.v === 'wd4' && cards.length === 1 && s.mode !== 'allwild' ? { guilty } : null };
  }
  if (last.v === 'shield' && prior) { s.pending = null; s.lines.push({ t: 'shield', uid: u }); } // M1
  if (!s.hands[u].length && s.mode !== 'teams') {
    if (s.pending) drawCards(s, nextOf(s, u), s.pending.n, rng); // K8
    return finish(s, u);
  }
  if (isWild(last) && s.mode !== 'allwild') { s.phase = 'color'; s.after = { u, v: last.v, k: cards.length }; return; }
  proceed(s, u, last.v, cards.length, rng);
}

function doDraw(s, u, rng, auto) {
  if (s.pending) {
    const { n } = s.pending;
    s.pending = null;
    const nx = nextOf(s, u);
    drawCards(s, u, n, rng);
    s.lines.push({ t: 'draw', uid: u, n });
    s.turn = nx;
    checkOut(s, u);
    return;
  }
  let got = drawCards(s, u, 1, rng);
  while (s.rules.L3 && !auto && got.length && !matches(s, got[0])) got = drawCards(s, u, 1, rng); // L3
  s.lines.push({ t: 'draw', uid: u, n: 1 });
  if (checkOut(s, u)) return;
  if (!auto && got.length && s.rules.L10 && matches(s, got[0])) { s.phase = 'drawn'; s.drawn = got[0].id; return; }
  s.turn = nextOf(s, u);
}

function endRuleVote(s) {
  const { uid, text, votes } = s.rule;
  const others = s.active.length - 1;
  const ok = Object.values(votes).filter(Boolean).length * 2 > others;
  if (ok) s.extraRules.push(text);
  s.lines.push({ t: 'rule', uid, text, ok });
  s.rule = null;
  s.phase = 'turn';
  s.turn = nextOf(s, uid);
}

export function submit(s0, u, a, rng = Math.random) {
  if (s0.phase === 'over') no('Ván đã xong');
  if (!s0.active.includes(u)) no('Bạn không còn trong ván');
  const s = structuredClone(s0);
  const mine = s.turn === u;
  // K16: the catch window is timed (3-5 seconds after the play), see 'catch' and 'forgot'.
  const since = s.unsafeAt != null && a.t != null ? a.t - s.unsafeAt : null;
  switch (a.kind) {
    case 'play': {
      const ids = a.ids ?? [];
      if (s.phase === 'drawn' && mine) {
        if (ids.length !== 1 || ids[0] !== s.drawn) no('Chỉ đánh được lá vừa rút');
        s.drawn = null;
        play(s, u, ids, false, rng, a.t);
      } else if (s.phase === 'turn' && mine) play(s, u, ids, false, rng, a.t);
      else if (s.phase === 'turn' && s.rules.L4 && !s.pending) { // L4, K15
        const t = top(s);
        const cards = ids.map((id) => s.hands[u].find((c) => c.id === id));
        if (isWild(t) || cards.some((c) => !c || c.color !== t.color || c.v !== t.v)) no('Chỉ chen bằng lá giống hệt');
        s.turn = u;
        play(s, u, ids, true, rng, a.t);
      } else no('Chưa tới lượt bạn');
      break;
    }
    case 'draw':
      if (s.phase !== 'turn' || !mine) no('Chưa tới lượt bạn');
      doDraw(s, u, rng, false);
      break;
    case 'pass':
      if (s.phase !== 'drawn' || !mine) no('Không bỏ qua được');
      s.phase = 'turn';
      s.drawn = null;
      s.turn = nextOf(s, u);
      break;
    case 'color': {
      if (s.phase !== 'color' || s.after?.u !== u) no('Không chọn màu lúc này');
      if (!colorsOf(s).includes(a.color)) no('Màu không hợp lệ');
      s.color = a.color;
      s.lines.push({ t: 'color', uid: u, color: a.color });
      const { v, k } = s.after;
      s.after = null;
      proceed(s, u, v, k, rng);
      break;
    }
    case 'target': { // M2, W3
      if (s.phase !== 'target' || s.after?.u !== u) no('Không chọn người lúc này');
      if (a.target === u || !s.active.includes(a.target)) no('Chọn người khác');
      hit(s, u, a.target, rng);
      break;
    }
    case 'swap': {
      if (s.phase !== 'swap' || !mine) no('Không đổi bài lúc này');
      if (a.target === u || !s.active.includes(a.target)) no('Chọn người khác');
      [s.hands[u], s.hands[a.target]] = [s.hands[a.target], s.hands[u]];
      s.unsafe = null;
      s.called = [];
      s.lines.push({ t: 'swap', uid: u, target: a.target });
      advance(s, u);
      break;
    }
    case 'challenge': {
      const p = s.pending;
      if (s.phase !== 'turn' || !mine || !s.rules.L6 || !p?.challenge || p.n !== 4) no('Không thách được'); // K7, K13
      s.pending = null;
      s.lines.push({ t: 'challenge', uid: u, target: p.by, guilty: p.challenge.guilty });
      if (p.challenge.guilty) { drawCards(s, p.by, 4, rng); checkOut(s, p.by); } else {
        const nx = nextOf(s, u);
        drawCards(s, u, 6, rng);
        s.turn = nx;
        checkOut(s, u);
      }
      break;
    }
    case 'one':
      if (!s.rules.L7 || !((s.turn === u && s.hands[u].length === 2) || s.unsafe === u)) no('Chưa tới lúc hô'); // K16
      if (s.unsafe === u && since != null && since > 5000) no('Đã quá 5 giây');
      if (!s.called.includes(u)) s.called.push(u);
      if (s.unsafe === u) s.unsafe = null;
      s.lines.push({ t: 'one', uid: u });
      break;
    case 'catch':
      if (a.target === u || s.unsafe !== a.target) no('Không bắt được ai'); // K5: a wrong catch costs nothing
      if (since != null && since < 3000) no('Chờ tới giây thứ 3 mới bắt được'); // K16
      if (since != null && since > 5000) no('Đã quá 5 giây');
      s.unsafe = null;
      drawCards(s, a.target, 2, rng);
      s.lines.push({ t: 'caught', uid: a.target, by: u });
      checkOut(s, a.target);
      break;
    case 'forgot': // K16: the host's clock passed 5 seconds and nobody called or caught
      if (s.unsafe !== u || since == null || since < 5000) no('Chưa quá 5 giây');
      s.unsafe = null;
      drawCards(s, u, 2, rng);
      s.lines.push({ t: 'forgot', uid: u });
      checkOut(s, u);
      break;
    case 'rule':
      if (s.phase !== 'rule' || s.rule.uid !== u) no('Không viết luật lúc này');
      s.rule.text = String(a.text ?? '').trim().slice(0, 80);
      if (!s.rule.text) no('Luật đang trống');
      s.phase = 'ruleVote';
      break;
    case 'ruleVote':
      if (s.phase !== 'ruleVote' || s.rule.uid === u || u in s.rule.votes) no('Không bỏ phiếu lúc này');
      s.rule.votes[u] = !!a.yes;
      if (Object.keys(s.rule.votes).length === s.active.length - 1) endRuleVote(s);
      break;
    default: no('Không hiểu hành động');
  }
  s.step++;
  return s;
}

// K4, K9, K12, K19: what the clock does for whoever is being waited on.
export function timeout(s0, rng = Math.random) {
  if (s0.phase === 'over') return s0;
  const s = structuredClone(s0);
  const u = s.turn;
  if (s.phase === 'turn') doDraw(s, u, rng, true);
  else if (s.phase === 'drawn') { s.phase = 'turn'; s.drawn = null; s.turn = nextOf(s, u); }
  else if (s.phase === 'color') {
    const count = (c) => s.hands[s.after.u].filter((x) => x.color === c).length;
    const c = colorsOf(s).reduce((b, x) => (count(x) > count(b) ? x : b), colorsOf(s)[0]);
    s.color = c;
    s.lines.push({ t: 'color', uid: s.after.u, color: c });
    const { u: w, v, k } = s.after;
    s.after = null;
    proceed(s, w, v, k, rng);
  } else if (s.phase === 'target') {
    hit(s, s.after.u, nextOf(s, s.after.u), rng);
  } else if (s.phase === 'swap') {
    const t = nextOf(s, u);
    [s.hands[u], s.hands[t]] = [s.hands[t], s.hands[u]];
    s.unsafe = null;
    s.called = [];
    s.lines.push({ t: 'swap', uid: u, target: t });
    advance(s, u);
  } else if (s.phase === 'rule') {
    s.lines.push({ t: 'ruleSkip', uid: s.rule.uid });
    const w = s.rule.uid;
    s.rule = null;
    s.phase = 'turn';
    s.turn = nextOf(s, w);
  } else if (s.phase === 'ruleVote') endRuleVote(s);
  s.step++;
  return s;
}

// What one player may do now. playable lists single cards; the UI may add same-value cards under L9.
export function privateFor(s, u) {
  const hand = s.hands[u] ?? [];
  const can = {};
  let playable = [];
  if (s.phase !== 'over' && s.active.includes(u)) {
    const mine = s.turn === u;
    const finalOk = (c) => !(s.rules.L8 && hand.length === 1 && !isNum(c));
    if (s.phase === 'turn' && mine) {
      playable = hand.filter((c) => matches(s, c) && finalOk(c)).map((c) => c.id);
      can.draw = true;
      can.challenge = !!(s.rules.L6 && s.pending?.challenge && s.pending.n === 4);
    } else if (s.phase === 'turn' && s.rules.L4 && !s.pending && !isWild(top(s))) {
      playable = hand.filter((c) => c.color === top(s).color && c.v === top(s).v && finalOk(c)).map((c) => c.id);
    }
    if (s.phase === 'drawn' && mine) { playable = [s.drawn]; can.pass = true; }
    can.color = s.phase === 'color' && s.after?.u === u;
    can.swap = s.phase === 'swap' && mine;
    can.target = s.phase === 'target' && s.after?.u === u;
    can.rule = s.phase === 'rule' && s.rule.uid === u;
    can.ruleVote = s.phase === 'ruleVote' && s.rule.uid !== u && !(u in s.rule.votes);
    can.one = s.rules.L7 && !s.called.includes(u) && ((s.turn === u && hand.length === 2) || s.unsafe === u); // K16
  }
  const mate = s.mode === 'teams' ? partner(s, u) : null; // D2
  return { hand, playable, can, colors: colorsOf(s), mine: s.turn === u, partner: mate && { uid: mate, hand: s.hands[mate] } };
}

export function publicFor(s) {
  return {
    phase: s.phase, mode: s.mode, side: s.side,
    backs: s.mode === 'flip' ? Object.fromEntries(s.seats.map((u) => [u, s.hands[u].map((c) => c.alt)])) : null, // F6
    drawBack: s.mode === 'flip' ? s.draw[0]?.alt ?? null : null, done: s.done, team: s.team, seats: s.seats, active: s.active, counts: Object.fromEntries(s.seats.map((u) => [u, s.hands[u].length])),
    top: top(s), color: s.color, dir: s.dir, turn: s.turn, pending: s.pending && { n: s.pending.n, v: s.pending.v, by: s.pending.by },
    unsafe: s.unsafe, unsafeAt: s.unsafeAt ?? null, picking: s.after?.u ?? null, target: s.phase === 'target' ? s.after.v : null, rule: s.rule && { uid: s.rule.uid, text: s.rule.text, voted: Object.keys(s.rule.votes).length },
    extraRules: s.extraRules, winner: s.winner, scores: s.scores, rules: s.rules, lines: s.lines.slice(-30), left: s.draw.length, step: s.step,
  };
}

// M2, W3: the chosen player draws, then the turn passes to the player after the one who played.
function hit(s, u, target, rng) {
  const n = s.after.v === 'tgt4' ? 4 : 2;
  s.after = null;
  drawCards(s, target, n, rng);
  s.lines.push({ t: 'hit', uid: u, target, n });
  checkOut(s, target);
  if (s.phase !== 'over') advance(s, u);
}