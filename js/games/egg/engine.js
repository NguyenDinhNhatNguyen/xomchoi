// Ổ Trứng Rồng rules engine (docs/egg-rules.md). Pure functions run by the host device:
// each call takes a state and returns a new one, and throws on a move that is not allowed.
import { buildDeck, PETS } from './cards.js';

export const MIN = 2, MAX = 10;
const ACTIONS = ['attack', 'skip', 'favor', 'shuffle', 'future', 'rev', 'bottom', 'tattack', 'alter',
  'superskip', 'future5', 'alter5', 'swaptb', 'garbage', 'catomic', 'mark', 'curse',
  'bell', 'tower', 'pattack', 'share', 'hide', 'potluck', 'claim', 'clone', 'arma', 'god', 'swaphand'];
const TARGETED = ['favor', 'tattack', 'mark', 'curse', 'claim', 'pair', 'triple', 'arma', 'swaphand'];
const EGGS = ['egg', 'gray', 'devil', 'timer'];
const NOT_DEALT = ['egg', 'gray', 'lull', 'god', 'devil', 'timer'];
const isPet = (c) => PETS.includes(c.v) || c.v === 'wildpet';
const count = (cards, v) => cards.filter((c) => c.v === v).length;
const no = (msg) => { throw new Error(msg); };
let R = Math.random; // the random source of the call in progress, set by each exported entry point

export function shuffle(a, rng = Math.random) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export const maxPlayers = (mode, ext1) => (mode === 'party' ? 10 : ext1 ? 6 : 5);

export function createGame({ seats, mode = 'basic', ext1 = false, ext2 = false, ext3 = false, zombie = false, gve = false, own = false, rng = Math.random }) {
  const hi = maxPlayers(mode, ext1);
  if (seats.length < MIN || seats.length > hi) no(`Cần ${MIN}-${hi} người`);
  const deck = buildDeck({ ext1, ext2, ext3, zombie, gve, own, party: mode === 'party' });
  const pick = (v) => deck.filter((c) => c.v === v);
  const lulls = pick('lull');
  const rest = shuffle(deck.filter((c) => !NOT_DEALT.includes(c.v)), rng);
  const size = seats.length === 2 ? 5 : 7; // E4
  const hands = Object.fromEntries(seats.map((u) => [u, [lulls.pop(), ...rest.splice(0, size)]]));
  const need = seats.length - (ext1 ? 2 : 1) + (ext2 ? 1 : 0); // E4, E13, X1
  const eggs = pick('egg').slice(0, need);
  for (let k = deck.length; eggs.length < need; k++) eggs.push({ id: 'e' + k, v: 'egg' }); // E15
  const draw = shuffle([...rest, ...lulls, ...eggs, ...pick('gray'), ...pick('timer')], rng);
  return {
    mode, ext1, ext2, ext3, zombie, gve, own, seats, active: [...seats], hands, draw, discard: [], aside: [], turn: seats[0], left: 1, dir: 1,
    phase: 'turn', stack: null, held: null, burier: null, buryEnds: true, revive: false, favor: null, junk: null, peek: {}, alterN: 3, share: false,
    grayUp: null, chest: {}, claims: {}, marked: {}, cursed: {}, pool: [...pick('god'), ...pick('devil')], timer: null,
    winner: null, lines: [], step: 0,
  };
}

const nextOf = (s, u) => { const a = s.active; return a[(a.indexOf(u) + s.dir + a.length) % a.length]; };

function endTurn(s) {
  s.left -= 1;
  if (s.left <= 0) { s.turn = nextOf(s, s.turn); s.left = 1; }
  if (!s.timer || s.phase === 'over' || --s.timer.n > 0) return;
  const { holder, card } = s.timer; // Trứng hẹn giờ hatches with whoever holds it
  s.timer = null;
  s.lines.push({ t: 'timerboom', uid: holder });
  if (!save(s, holder, card, false)) explode(s, holder, card);
}

const insertRandom = (s, c) => s.draw.splice(Math.floor(R() * (s.draw.length + 1)), 0, c);

// The player is out. card is what knocked them out (null for the bell).
function explode(s, u, card) {
  const wasTurn = s.turn === u;
  const nx = nextOf(s, u);
  s.hands[u] = s.hands[u].filter((c) => c !== card);
  if (card) s.aside.push(card);
  for (const c of [...s.hands[u], ...(s.chest[u] ?? [])]) {
    if (c.v === 'egg') insertRandom(s, c); // X3
    else s.discard.push(c);
  }
  s.hands[u] = [];
  if (s.timer?.holder === u) { insertRandom(s, s.timer.card); s.timer = null; } // T2
  for (const k of ['chest', 'cursed', 'marked', 'claims']) delete s[k][u];
  for (const [k, v] of Object.entries(s.claims)) if (v === u) delete s.claims[k];
  s.active = s.active.filter((x) => x !== u);
  if (s.junk) s.junk.queue = s.junk.queue.filter((x) => x !== u);
  s.lines.push({ t: 'boom', uid: u, v: card?.v ?? null });
  if (s.active.length === 1) { s.phase = 'over'; s.winner = s.active[0]; s.lines.push({ t: 'win', uid: s.winner }); return; } // E3
  if (wasTurn) { s.turn = nx; s.left = 1; }
}

// X2: an egg on the hand needs its own Ôm trứng, or it hatches.
function check(s, u) {
  if (s.phase === 'over' || !s.active.includes(u)) return;
  const h = s.hands[u];
  if (count(h, 'egg') > count(h, 'hug')) explode(s, u, h.find((c) => c.v === 'egg'));
}

// ends: burying the card ends the current turn (false when the egg came outside a draw).
function toBury(s, who, card, ends = true) { s.held = card; s.burier = who; s.buryEnds = ends; s.phase = 'bury'; return 'bury'; }

// E2, H1: Hát ru first, then Rồng con, which also brings someone back. Returns 'bury', or null if nothing saves.
function save(s, who, card, ends = true) {
  const c = s.hands[who].find((x) => x.v === 'lull') ?? s.hands[who].find((x) => x.v === 'zombie');
  if (!c) return null;
  s.hands[who] = s.hands[who].filter((x) => x !== c);
  s.discard.push(c);
  s.revive = c.v === 'zombie';
  s.lines.push({ t: 'saved', uid: who, by: c.v });
  return toBury(s, who, card, ends);
}

const deadOf = (s) => s.seats.filter((u) => !s.active.includes(u));

// H2, H3: back in the old seat with 2 random cards from the discard pile, and one hatched egg goes back.
function revive(s, u) {
  s.active = s.seats.filter((x) => x === u || s.active.includes(x));
  for (let k = 0; k < 2 && s.discard.length; k++) s.hands[u].push(s.discard.splice(Math.floor(R() * s.discard.length), 1)[0]);
  const egg = s.aside.find((c) => c.v === 'egg') ?? s.aside.find((c) => EGGS.includes(c.v));
  if (egg) { s.aside = s.aside.filter((c) => c !== egg); insertRandom(s, egg); }
  s.lines.push({ t: 'revive', uid: u });
}

function bury(s, pos, who) {
  s.draw.splice(pos, 0, s.held);
  s.held = null;
  s.phase = 'turn';
  s.peek = {};
  const dead = deadOf(s);
  if (s.revive && dead.length) revive(s, dead.includes(who) ? who : dead[Math.floor(R() * dead.length)]);
  s.revive = false;
  if (s.buryEnds) endTurn(s);
}

// A drawn card arrives in who's hand (E2, Trứng xám, Ôm trứng, Quỷ Rồng, Trứng hẹn giờ). Returns 'kept', 'bury' or 'boom'.
function receive(s, who, card) {
  const h = s.hands[who];
  if (card.v === 'egg' || card.v === 'devil') {
    if (card.v === 'egg' && count(h, 'hug') > count(h, 'egg')) { h.push(card); return 'kept'; }
    if (save(s, who, card)) return 'bury';
    explode(s, who, card);
    return 'boom';
  }
  if (card.v === 'timer') {
    s.timer = { holder: who, n: 4, card }; // the drawer's own turn end counts down first, leaving 3 more
    s.lines.push({ t: 'timer', uid: who });
    return 'kept';
  }
  if (card.v === 'gray') {
    if (s.grayUp === card.id) { explode(s, who, card); return 'boom'; }
    s.grayUp = card.id;
    s.lines.push({ t: 'gray', uid: who });
    return toBury(s, who, card);
  }
  h.push(card);
  return 'kept';
}

// X4: an empty draw pile takes back every egg held on a hand or in a chest.
function refill(s) {
  for (const u of s.active) {
    for (const box of [s.hands, s.chest]) {
      if (!box[u]) continue;
      s.draw.push(...box[u].filter((c) => c.v === 'egg'));
      box[u] = box[u].filter((c) => c.v !== 'egg');
    }
  }
  shuffle(s.draw, R);
}

function drawCard(s, u, fromBottom) {
  s.peek = {};
  if (!s.draw.length) refill(s);
  if (!s.draw.length) return endTurn(s);
  const card = fromBottom ? s.draw.pop() : s.draw.shift();
  const who = s.active.includes(s.claims[u]) ? s.claims[u] : u; // Của tôi rồi
  delete s.claims[u];
  const r = receive(s, who, card);
  if (who !== u) s.lines.push({ t: 'claimed', uid: who, from: u });
  else if (r === 'kept' && card.v !== 'timer') s.lines.push({ t: 'draw', uid: u, bottom: !!fromBottom });
  if (s.active.includes(u)) delete s.cursed[u];
  if (s.phase === 'over' || r === 'bury' || (who === u && r === 'boom')) return;
  endTurn(s);
}

// What a set of cards is, or why it is not allowed (E6, E10-E12).
function kindOf(cards) {
  if (cards.length === 1) {
    if (!ACTIONS.includes(cards[0].v)) no('Lá này không đánh riêng được');
    return cards[0].v;
  }
  if (!cards.every(isPet)) no('Chỉ ghép được lá thú cưng');
  if (cards.length === 5) {
    if (new Set(cards.map((c) => c.v)).size !== 5) no('Bộ năm cần 5 loại khác nhau');
    return 'five';
  }
  if (cards.length > 3) no('Bộ này không hợp lệ');
  if (new Set(cards.filter((c) => c.v !== 'wildpet').map((c) => c.v)).size > 1) no('Bộ đôi và bộ ba cần cùng loại');
  return cards.length === 2 ? 'pair' : 'triple';
}

function playCards(s, u, a) {
  if (s.phase !== 'turn' || s.turn !== u) no('Chưa tới lượt bạn');
  const ids = a.ids ?? [];
  const cards = ids.map((id) => s.hands[u].find((c) => c.id === id));
  if (!ids.length || cards.some((c) => !c) || new Set(ids).size !== ids.length) no('Không có lá này');
  let kind = kindOf(cards);
  let as = null; // Sao chép and Thần Rồng act as another card
  if (kind === 'clone') { const top = s.discard.at(-1)?.v; as = ACTIONS.includes(top) && !['clone', 'god'].includes(top) ? top : 'none'; }
  if (kind === 'god') {
    if (!ACTIONS.includes(a.as) || ['clone', 'god'].includes(a.as)) no('Chọn lá Thần Rồng sẽ đóng vai');
    as = a.as;
  }
  const eff = as ?? kind;
  const rest = s.hands[u].filter((c) => !ids.includes(c.id));
  const needsTarget = TARGETED.includes(eff) || (eff === 'bell' && rest.some((c) => c.v === 'bell'));
  if (needsTarget && (a.target === u || !s.active.includes(a.target))) no('Chọn một người khác');
  if (kind === 'triple' && !a.name) no('Gọi tên một lá');
  if (kind === 'five' && !a.pick) no('Chọn một lá trong chồng bỏ');
  s.hands[u] = rest;
  s.discard.push(...cards);
  s.stack = { kind, as, by: u, target: needsTarget ? a.target : null, name: a.name ?? null, pick: a.pick ?? null, nopes: 0 };
  s.phase = 'stack';
  s.lines.push({ t: 'play', uid: u, kind, as, cards: cards.map((c) => c.v), target: s.stack.target, name: s.stack.name });
}

// Y1: taking a card from someone takes it from their Rương báu first.
function steal(s, from, to, which) {
  const src = s.chest[from]?.length ? s.chest[from] : s.hands[from];
  const c = which === 'random' ? src[Math.floor(R() * src.length)] : src.find((x) => x.v === which);
  if (!c) return null;
  src.splice(src.indexOf(c), 1);
  s.hands[to].push(c);
  check(s, from);
  check(s, to);
  return c;
}

function ring(s, u, target) {
  const holder = target ?? s.active.find((x) => x !== u && s.hands[x].some((c) => c.v === 'bell'));
  if (!holder) return;
  const lull = s.hands[holder].find((c) => c.v === 'lull');
  if (!lull) return explode(s, holder, null);
  s.hands[holder] = s.hands[holder].filter((c) => c !== lull);
  s.discard.push(lull);
  s.lines.push({ t: 'bell', uid: holder });
}

// Dọn rác and Góp nồi: everyone from the player on, one card each.
function nextJunk(s) {
  while (s.junk.queue.length && !s.hands[s.junk.queue[0]].length) s.junk.queue.shift();
  if (s.junk.queue.length) return;
  if (s.junk.mode === 'garbage') shuffle(s.draw, R);
  s.peek = {};
  s.junk = null;
  s.phase = 'turn';
}

function junkCard(s, u, c) {
  s.hands[u] = s.hands[u].filter((x) => x !== c);
  if (s.junk.mode === 'garbage') s.draw.push(c); else s.draw.unshift(c);
  s.lines.push({ t: 'junk', uid: u, mode: s.junk.mode });
  s.junk.queue.shift();
  check(s, u);
  if (s.phase !== 'over') nextJunk(s);
}

function tidy(s) {
  for (const [u, ids] of Object.entries(s.marked)) {
    s.marked[u] = ids.filter((id) => s.hands[u].some((c) => c.id === id));
    if (!s.marked[u].length) delete s.marked[u];
  }
  return s;
}

// E7, E8: the waiting card takes effect, unless an odd number of Không! were played on it.
export function resolve(s0, rng = Math.random) {
  if (s0.phase !== 'stack') return s0;
  R = rng;
  const s = structuredClone(s0);
  const { kind: played, as, by: u, target, nopes, name, pick } = s.stack;
  s.stack = null;
  s.phase = 'turn';
  s.step++;
  if (nopes % 2) { s.lines.push({ t: 'noped', uid: u, kind: played }); return s; }
  const kind = as ?? played;
  const shield = target && s.hands[target].find((c) => c.v === 'shield'); // T3
  if (shield) {
    s.hands[target] = s.hands[target].filter((c) => c !== shield);
    s.discard.push(shield);
    s.lines.push({ t: 'shielded', uid: target });
    return tidy(s);
  }
  switch (kind) {
    case 'attack': case 'tattack': {
      const extra = s.left > 1 ? s.left : 0;
      s.turn = kind === 'attack' ? nextOf(s, u) : target;
      s.left = extra + 2;
      if (s.timer?.holder === u) s.timer.holder = s.turn; // T1
      break;
    }
    case 'arma': {
      if (!s.pool.length) break;
      const c = s.pool.splice(Math.floor(R() * s.pool.length), 1)[0]; // G1
      s.lines.push({ t: 'arma', uid: target, got: c.v });
      if (c.v === 'god') s.hands[target].push(c);
      else if (!save(s, target, c, false)) explode(s, target, c); // G2
      break;
    }
    case 'swaphand':
      [s.hands[u], s.hands[target]] = [s.hands[target], s.hands[u]];
      check(s, u);
      check(s, target);
      break;
    case 'skip': endTurn(s); break;
    case 'superskip': s.left = 1; endTurn(s); break;
    case 'pattack': s.left += 2; break;
    case 'rev': s.dir *= -1; endTurn(s); break;
    case 'bottom': drawCard(s, u, true); break;
    case 'favor':
      if (s.chest[target]?.length) steal(s, target, u, 'random');
      else if (s.hands[target].length) { s.phase = 'favor'; s.favor = { from: target, to: u }; }
      break;
    case 'shuffle': shuffle(s.draw, R); s.peek = {}; break;
    case 'future': case 'future5': s.peek[u] = s.draw.slice(0, kind === 'future5' ? 5 : 3); break;
    case 'alter': case 'alter5': case 'share':
      s.alterN = kind === 'alter5' ? 5 : 3;
      s.share = kind === 'share';
      s.peek = { [u]: s.draw.slice(0, s.alterN) };
      s.phase = 'alter';
      break;
    case 'swaptb':
      if (s.draw.length > 1) [s.draw[0], s.draw[s.draw.length - 1]] = [s.draw[s.draw.length - 1], s.draw[0]];
      s.peek = {};
      break;
    case 'catomic':
      s.draw = [...s.draw.filter((c) => EGGS.includes(c.v)), ...shuffle(s.draw.filter((c) => !EGGS.includes(c.v)), R)];
      s.peek = {};
      endTurn(s);
      break;
    case 'garbage': case 'potluck': {
      const queue = [u];
      for (let x = nextOf(s, u); x !== u; x = nextOf(s, x)) queue.push(x);
      s.junk = { queue, mode: kind };
      s.phase = 'junk';
      nextJunk(s);
      break;
    }
    case 'mark': {
      const h = s.hands[target];
      if (h.length) (s.marked[target] ??= []).push(h[Math.floor(R() * h.length)].id);
      break;
    }
    case 'curse': shuffle(s.hands[target], R); s.cursed[target] = true; break;
    case 'bell': ring(s, u, target); break;
    case 'tower': s.chest[u] = [...(s.chest[u] ?? []), ...s.draw.splice(0, 3)]; break;
    case 'hide': if (s.draw.length) toBury(s, u, s.draw.shift()); break;
    case 'claim': s.claims[target] = u; break;
    case 'pair':
      if (steal(s, target, u, 'random')) s.lines.push({ t: 'stole', uid: u, target });
      break;
    case 'triple': {
      const got = !!steal(s, target, u, name);
      s.lines.push({ t: 'named', uid: u, target, name, got });
      break;
    }
    case 'five': {
      const c = s.discard.find((x) => x.id === pick);
      if (c) { s.discard = s.discard.filter((x) => x !== c); s.hands[u].push(c); s.lines.push({ t: 'dug', uid: u, v: c.v }); check(s, u); }
      break;
    }
    default: break;
  }
  return tidy(s);
}

export function submit(s0, u, a, rng = Math.random) {
  if (s0.phase === 'over') no('Ván đã xong');
  if (!s0.active.includes(u)) no('Bạn không còn trong ván');
  R = rng;
  const s = structuredClone(s0);
  switch (a.kind) {
    case 'play': playCards(s, u, a); break;
    case 'nope': {
      if (s.phase !== 'stack') no('Không có gì để chặn');
      const c = s.hands[u].find((x) => x.id === a.id && x.v === 'nope');
      if (!c) no('Bạn không có lá Không!');
      s.hands[u] = s.hands[u].filter((x) => x !== c);
      s.discard.push(c);
      s.stack.nopes++;
      s.lines.push({ t: 'nope', uid: u, n: s.stack.nopes });
      break;
    }
    case 'draw':
      if (s.phase !== 'turn' || s.turn !== u) no('Chưa tới lượt bạn');
      drawCard(s, u, false);
      break;
    case 'bury': {
      if (s.phase !== 'bury' || s.burier !== u) no('Không nhét trứng lúc này');
      bury(s, Math.max(0, Math.min(s.draw.length, Math.floor(Number(a.pos) || 0))), a.revive);
      break;
    }
    case 'give': {
      if (s.phase !== 'favor' || s.favor.from !== u) no('Không đưa bài lúc này');
      const c = s.hands[u].find((x) => x.id === a.id);
      if (!c) no('Không có lá này');
      const to = s.favor.to;
      s.hands[u] = s.hands[u].filter((x) => x !== c);
      s.hands[to].push(c);
      s.lines.push({ t: 'gave', uid: u, to });
      s.favor = null;
      s.phase = 'turn';
      check(s, u);
      check(s, to);
      break;
    }
    case 'junk': {
      if (s.phase !== 'junk' || s.junk.queue[0] !== u) no('Chưa tới lượt bạn bỏ bài');
      const c = s.hands[u].find((x) => x.id === a.id);
      if (!c) no('Không có lá này');
      junkCard(s, u, c);
      break;
    }
    case 'order': {
      if (s.phase !== 'alter' || s.turn !== u) no('Không sửa tương lai lúc này');
      const top = s.draw.slice(0, s.alterN);
      const ids = a.ids ?? [];
      if (ids.length !== top.length || !top.every((c) => ids.includes(c.id))) no('Thứ tự không hợp lệ');
      s.draw.splice(0, top.length, ...ids.map((id) => top.find((c) => c.id === id)));
      const seen = s.draw.slice(0, s.alterN);
      s.peek = { [u]: seen };
      if (s.share) s.peek[nextOf(s, u)] = seen; // Chia sẻ tương lai
      s.share = false;
      s.phase = 'turn';
      break;
    }
    default: no('Không hiểu hành động');
  }
  s.step++;
  return tidy(s);
}

// E5, E7, X5: what the clock does for whoever is being waited on.
export function timeout(s0, rng = Math.random) {
  if (s0.phase === 'over') return s0;
  if (s0.phase === 'stack') return resolve(s0, rng);
  R = rng;
  const s = structuredClone(s0);
  if (s.phase === 'turn') drawCard(s, s.turn, false);
  else if (s.phase === 'bury') bury(s, Math.floor(R() * (s.draw.length + 1)), null);
  else if (s.phase === 'favor') {
    const { from, to } = s.favor;
    const h = s.hands[from];
    const c = h[Math.floor(R() * h.length)];
    s.hands[from] = h.filter((x) => x !== c);
    s.hands[to].push(c);
    s.lines.push({ t: 'gave', uid: from, to });
    s.favor = null;
    s.phase = 'turn';
    check(s, from);
    check(s, to);
  } else if (s.phase === 'junk') {
    const u = s.junk.queue[0];
    junkCard(s, u, s.hands[u][Math.floor(R() * s.hands[u].length)]);
  } else if (s.phase === 'alter') { s.share = false; s.phase = 'turn'; }
  s.step++;
  return tidy(s);
}

export function privateFor(s, u) {
  const real = s.hands[u] ?? [];
  const blind = !!s.cursed[u]; // Bịt mắt: the cards stay, their faces are hidden
  const live = s.phase !== 'over' && s.active.includes(u);
  const mine = live && s.turn === u;
  const turn = mine && s.phase === 'turn';
  const bury = live && s.phase === 'bury' && s.burier === u;
  return {
    hand: blind ? real.map((c) => ({ id: c.id, v: null })) : real,
    peek: s.peek[u] ?? null, held: bury ? s.held : null, revive: bury && s.revive ? deadOf(s) : [],
    can: {
      play: turn && !blind ? [...new Set(real.filter((c) => ACTIONS.includes(c.v)).map((c) => c.v))] : [],
      blind: turn && blind,
      draw: turn,
      nope: live && !blind && s.phase === 'stack' && real.some((c) => c.v === 'nope'),
      bury,
      give: live && s.phase === 'favor' && s.favor.from === u,
      junk: live && s.phase === 'junk' && s.junk.queue[0] === u,
      order: mine && s.phase === 'alter',
    },
  };
}

export function publicFor(s) {
  const gray = s.grayUp ? s.draw.findIndex((c) => c.id === s.grayUp) : -1;
  return {
    phase: s.phase, mode: s.mode, ext1: s.ext1, ext2: s.ext2, ext3: s.ext3, seats: s.seats, active: s.active,
    counts: Object.fromEntries(s.seats.map((u) => [u, s.hands[u].length])),
    turn: s.turn, left: s.left, dir: s.dir, drawCount: s.draw.length, discard: s.discard.slice(-12).map((c) => ({ id: c.id, v: c.v })),
    stack: s.stack, favor: s.favor, burier: s.phase === 'bury' ? s.burier : null, junk: s.junk && { next: s.junk.queue[0], mode: s.junk.mode },
    grayPos: gray >= 0 ? gray : null,
    chest: Object.fromEntries(Object.entries(s.chest).filter(([, c]) => c.length).map(([u, c]) => [u, c.length])),
    marked: Object.fromEntries(Object.entries(s.marked).map(([u, ids]) => [u, s.hands[u].filter((c) => ids.includes(c.id)).map((c) => c.v)])),
    claims: { ...s.claims }, cursed: Object.keys(s.cursed),
    timer: s.timer && { holder: s.timer.holder, n: s.timer.n }, pool: s.pool.length,
    winner: s.winner, lines: s.lines.slice(-30), step: s.step,
  };
}
