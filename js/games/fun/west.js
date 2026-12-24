// Miền Tây, rules MT1-MT11 in docs/fun-rules.md. A card is its kind id. Effects wait in g.queue and run() drains it until a player must answer.
// Log text names players as {uid}; the screen swaps in the nickname.
import { shuffle, fail } from './util.js';

export const id = 'west', name = 'Miền Tây', MIN = 4, MAX = 7;
export const RULES = [['heroes', 'Mỗi người có một nhân vật với năng lực riêng', false]];
export const ROLE_NAME = { sheriff: 'Cảnh sát trưởng', deputy: 'Phó cảnh sát', outlaw: 'Băng cướp', traitor: 'Kẻ phản bội' };
export const ROLE_GOAL = {
  sheriff: 'Hạ hết Băng cướp và Kẻ phản bội.', deputy: 'Bảo vệ Cảnh sát trưởng, hạ hết Băng cướp và Kẻ phản bội.',
  outlaw: 'Hạ Cảnh sát trưởng.', traitor: 'Là người sống cuối cùng. Phải hạ Cảnh sát trưởng sau cùng.',
};
// [name, copies, what it does, where it goes: '' = play and discard, 'me' = in front of you, 'other' = in front of someone]
export const CARDS = {
  shot: ['Bắn', 23, 'Bắn một người trong tầm súng. Họ phải Né, không thì mất 1 máu.', ''],
  dodge: ['Né', 13, 'Tránh một phát bắn. Chỉ dùng khi bị bắn.', ''],
  heal: ['Hồi máu', 6, 'Thêm 1 máu. Tự cứu khi sắp chết.', ''],
  steal: ['Cướp bài', 5, 'Lấy 1 lá của người ở khoảng cách 1.', ''],
  trash: ['Phá bài', 5, 'Bắt một người bất kỳ bỏ 1 lá.', ''],
  duel: ['Đấu súng', 3, 'Thách một người. Luân phiên ra lá Bắn, ai không ra thì mất 1 máu.', ''],
  gatling: ['Bắn cả bàn', 2, 'Mọi người khác phải Né, không thì mất 1 máu.', ''],
  wolves: ['Bầy sói', 2, 'Mọi người khác phải bỏ 1 lá Bắn, không thì mất 1 máu.', ''],
  supply: ['Tiếp tế', 3, 'Rút 2 lá.', ''],
  jail: ['Nhà giam', 3, 'Nhốt một người. Đầu lượt họ gieo 5-6 mới ra được.', 'other'],
  dynamite: ['Thuốc nổ', 1, 'Đầu lượt gieo, ra 1 thì nổ mất 3 máu, không thì chuyền tiếp.', 'me'],
  barrel: ['Thùng gỗ', 2, 'Bị bắn thì gieo, ra 5-6 là né được.', 'me'],
  horseFar: ['Ngựa phòng thủ', 2, 'Người khác thấy bạn xa hơn 1.', 'me'],
  horseNear: ['Ngựa tấn công', 2, 'Bạn thấy người khác gần hơn 1.', 'me'],
  rapid: ['Súng liên thanh', 2, 'Tầm 1, bắn bao nhiêu phát cũng được.', 'me'],
  gun2: ['Súng lục nòng dài', 3, 'Bắn xa 2.', 'me'],
  gun3: ['Súng săn', 2, 'Bắn xa 3.', 'me'],
  gun4: ['Súng trường', 1, 'Bắn xa 4.', 'me'],
  gun5: ['Súng ngắm', 1, 'Bắn xa 5.', 'me'],
};
export const DECK_SIZE = Object.values(CARDS).reduce((n, c) => n + c[1], 0);
const GUNS = { rapid: 1, gun2: 2, gun3: 3, gun4: 4, gun5: 5 };
export const needsTarget = (c) => ['shot', 'steal', 'trash', 'duel', 'jail'].includes(c);
export const HEROES = {
  scope: ['Tám Ống Nhòm', 'Thấy người khác gần hơn 1.'], tough: ['Ba Lì', 'Thêm 1 máu.'], quick: ['Hai Nhanh Tay', 'Được 2 lá Bắn mỗi lượt.'],
  lucky: ['Út Hên', 'Gieo xúc xắc được cộng 1.'], medic: ['Năm Thuốc', 'Mỗi lá Hồi máu được 2 máu.'], hoarder: ['Tư Kho', 'Cuối lượt giữ thêm 2 lá.'],
  grudge: ['Bảy Ghi Thù', 'Mất máu mà còn sống thì rút 1 lá cho mỗi máu.'], trader: ['Chín Buôn', 'Đầu lượt rút 3 lá, nhưng ít hơn 1 máu.'],
};
const SETUP = { 4: [0, 2], 5: [1, 2], 6: [1, 3], 7: [2, 3] }; // deputies, outlaws; always one sheriff and one traitor

export function create(seats, opts = {}, rng) {
  const [dep, out] = SETUP[seats.length];
  const roles = shuffle(['sheriff', 'traitor', ...Array(dep).fill('deputy'), ...Array(out).fill('outlaw')], rng);
  const heroes = opts.rules?.heroes ? shuffle(Object.keys(HEROES), rng) : [];
  const g = {
    seats: [...seats], role: {}, hero: {}, life: {}, max: {}, hand: {}, equip: {}, pile: [], queue: [], ask: null, shots: 0, heat: {}, notes: [], phase: 'play',
    deck: shuffle(Object.entries(CARDS).flatMap(([k, c]) => Array(c[1]).fill(k)), rng), turn: roles.indexOf('sheriff'),
  };
  seats.forEach((u, i) => {
    g.role[u] = roles[i];
    if (heroes[i]) g.hero[u] = heroes[i];
    g.max[u] = g.life[u] = 4 + (roles[i] === 'sheriff' ? 1 : 0) + ({ tough: 1, trader: -1 }[heroes[i]] ?? 0);
    g.hand[u] = g.deck.splice(0, g.life[u]);
    g.equip[u] = [];
    g.heat[u] = 0;
  });
  g.queue = [['begin', cur(g)]];
  run(g, rng);
  g.notes = [];
  return g;
}

const cur = (g) => g.seats[g.turn];
const isAlive = (g, u) => g.life[u] > 0;
const alive = (g) => g.seats.filter((u) => isAlive(g, u));
const has = (g, u, c) => g.equip[u].includes(c);
const nextOf = (g, u) => { const i = g.seats.indexOf(u); for (let k = 1; k <= g.seats.length; k++) { const v = g.seats[(i + k) % g.seats.length]; if (isAlive(g, v)) return v; } };
const drop = (a, c) => { const i = a.indexOf(c); if (i < 0) return false; a.splice(i, 1); return true; };

// MT5
export function distance(g, a, b) {
  const ring = g.seats.filter((u) => isAlive(g, u) || u === a || u === b), d = Math.abs(ring.indexOf(a) - ring.indexOf(b));
  return Math.max(1, Math.min(d, ring.length - d) + (has(g, b, 'horseFar') ? 1 : 0) - (has(g, a, 'horseNear') ? 1 : 0) - (g.hero[a] === 'scope' ? 1 : 0));
}
export const range = (g, u) => Math.max(1, ...g.equip[u].map((c) => GUNS[c] ?? 1));
const maxShots = (g, u) => (has(g, u, 'rapid') ? Infinity : g.hero[u] === 'quick' ? 2 : 1);
const handLimit = (g, u) => g.life[u] + (g.hero[u] === 'hoarder' ? 2 : 0);

function draw(g, u, n, rng) {
  for (let i = 0; i < n; i++) {
    if (!g.deck.length) { g.deck = shuffle(g.pile, rng); g.pile = []; }
    if (!g.deck.length) return;
    g.hand[u].push(g.deck.pop());
  }
}
const roll = (g, u, rng) => Math.min(6, Math.floor(rng() * 6) + 1 + (g.hero[u] === 'lucky' ? 1 : 0));

// ---------- winning (MT2) ----------
function outcome(g) {
  const live = alive(g), team = (rs) => g.seats.filter((u) => rs.includes(g.role[u]));
  const sheriff = g.seats.find((u) => g.role[u] === 'sheriff');
  if (!isAlive(g, sheriff)) {
    if (live.length === 1 && g.role[live[0]] === 'traitor') return { winners: live, text: 'Kẻ phản bội là người sống cuối cùng' };
    return { winners: team(['outlaw']), text: 'Cảnh sát trưởng gục, Băng cướp thắng' };
  }
  if (!live.some((u) => ['outlaw', 'traitor'].includes(g.role[u]))) return { winners: team(['sheriff', 'deputy']), text: 'Thị trấn bình yên, phe cảnh sát thắng' };
  return null;
}
export function end(g) {
  const o = outcome(g);
  return o && { ...o, losers: g.seats.filter((u) => !o.winners.includes(u)) };
}

// MT9
function hurt(g, u, n, src, rng) {
  if (!isAlive(g, u)) return;
  g.life[u] -= n;
  g.notes.push(`{${u}} mất ${n} máu`);
  while (g.life[u] <= 0 && alive2(g, u) > 2 && drop(g.hand[u], 'heal')) { g.pile.push('heal'); g.life[u] += g.hero[u] === 'medic' ? 2 : 1; g.notes.push(`{${u}} dùng Hồi máu tự cứu`); }
  if (g.life[u] > 0) { if (g.hero[u] === 'grudge') draw(g, u, n, rng); return; }
  g.life[u] = 0;
  g.pile.push(...g.hand[u].splice(0), ...g.equip[u].splice(0));
  g.notes.push(`{${u}} gục, là ${ROLE_NAME[g.role[u]]}`);
  if (!src || src === u || !isAlive(g, src) || outcome(g)) return;
  if (g.role[u] === 'outlaw') { draw(g, src, 3, rng); g.notes.push(`{${src}} được thưởng 3 lá`); }
  if (g.role[u] === 'deputy' && g.role[src] === 'sheriff') { g.pile.push(...g.hand[src].splice(0), ...g.equip[src].splice(0)); g.notes.push(`{${src}} hạ nhầm Phó cảnh sát, phải bỏ hết bài`); }
}
const alive2 = (g, u) => alive(g).filter((x) => x !== u).length + 1; // people still in, counting the one being saved

// Everyone can see who attacks whom: attacking the sheriff heats you up, attacking someone hot cools you down. Bots read this.
function attack(g, src, t) {
  if (g.role[t] === 'sheriff') g.heat[src] += 2;
  else if (g.heat[t] > 0) g.heat[src] -= 1;
  else if (g.heat[t] < 0) g.heat[src] += 1;
}

function run(g, rng) {
  g.ask = null;
  while (g.queue.length) {
    if (outcome(g)) { g.queue = []; return; }
    const [step, u, src] = g.queue.shift();
    if (!isAlive(g, u)) { if (step === 'begin') g.queue.unshift(['begin', nextOf(g, u)]); continue; }
    if (step === 'begin') { // MT8: dynamite first, then jail
      Object.assign(g, { turn: g.seats.indexOf(u), phase: 'play', shots: 0 });
      if (has(g, u, 'dynamite')) {
        const d = roll(g, u, rng);
        drop(g.equip[u], 'dynamite');
        if (d === 1) { g.pile.push('dynamite'); g.notes.push(`{${u}} gieo ra 1, Thuốc nổ nổ tung`); hurt(g, u, 3, null, rng); }
        else { const to = nextOf(g, u); g.equip[to].push('dynamite'); g.notes.push(`{${u}} gieo ra ${d}, Thuốc nổ chuyền sang {${to}}`); }
        if (!isAlive(g, u)) { g.queue.unshift(['begin', nextOf(g, u)]); continue; }
      }
      if (drop(g.equip[u], 'jail')) {
        const d = roll(g, u, rng);
        g.pile.push('jail');
        if (d < 5) { g.notes.push(`{${u}} gieo ra ${d}, ngồi tù mất lượt`); g.queue.unshift(['begin', nextOf(g, u)]); continue; }
        g.notes.push(`{${u}} gieo ra ${d}, thoát Nhà giam`);
      }
      draw(g, u, g.hero[u] === 'trader' ? 3 : 2, rng);
      continue;
    }
    if (step === 'shoot' && has(g, u, 'barrel')) {
      const d = roll(g, u, rng);
      g.notes.push(`{${u}} gieo Thùng gỗ ra ${d}${d >= 5 ? ', né được' : ''}`);
      if (d >= 5) continue;
    }
    if (!g.hand[u].length) { hurt(g, u, 1, src, rng); continue; } // nothing to answer with
    g.ask = { kind: step, who: u, src, need: step === 'shoot' ? 'dodge' : 'shot' };
    g.phase = 'react';
    return;
  }
  if (outcome(g)) return;
  g.phase = 'play';
  if (!isAlive(g, cur(g))) { g.queue = [['begin', nextOf(g, cur(g))]]; run(g, rng); }
}

export const waitingOn = (g) => (outcome(g) ? [] : [g.phase === 'react' ? g.ask.who : cur(g)]);

export function apply(g, u, act, rng) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  g.notes = [];
  const text = step(g, u, act ?? {}, rng);
  return { g, text: [text, ...g.notes].filter(Boolean).join('. ') };
}

function step(g, u, act, rng) {
  const hand = g.hand[u];
  if (g.phase === 'react') {
    const { kind, src, need } = g.ask;
    if (act.kind === 'use') {
      if (!drop(hand, need)) fail(`Bạn không có lá ${CARDS[need][0]}`);
      g.pile.push(need);
      if (kind === 'duel') g.queue.unshift(['duel', src, u]); // the other one must answer now
      run(g, rng);
      return `ra lá ${CARDS[need][0]}`;
    }
    if (act.kind !== 'pass') fail('Ra lá hoặc chịu mất máu');
    hurt(g, u, 1, src, rng);
    run(g, rng);
    return 'không đỡ';
  }
  if (g.phase === 'discard') {
    const n = hand.length - handLimit(g, u), cards = Array.isArray(act.cards) ? act.cards : [], left = [...hand];
    if (act.kind !== 'discard' || cards.length !== n || !cards.every((c) => drop(left, c))) fail(`Chọn đúng ${n} lá để bỏ`);
    g.hand[u] = left;
    g.pile.push(...cards);
    g.queue = [['begin', nextOf(g, u)]];
    run(g, rng);
    return `bỏ ${n} lá, hết lượt`;
  }
  if (act.kind === 'end') {
    if (hand.length > handLimit(g, u)) { g.phase = 'discard'; return ''; }
    g.queue = [['begin', nextOf(g, u)]];
    run(g, rng);
    return 'hết lượt';
  }
  if (act.kind !== 'play') fail('Đánh một lá hoặc kết thúc lượt');
  return playCard(g, u, act, rng);
}

function playCard(g, u, { card: c, target: t, from }, rng) {
  const hand = g.hand[u], label = CARDS[c]?.[0];
  if (!hand.includes(c)) fail('Bạn không có lá này');
  if (needsTarget(c) && (t === u || !g.seats.includes(t) || !isAlive(g, t))) fail('Chọn một người còn sống');
  const spend = () => { drop(hand, c); g.pile.push(c); };
  if (c === 'dodge') fail('Lá Né chỉ dùng khi bị bắn');
  if (c === 'shot') {
    if (g.shots >= maxShots(g, u)) fail(maxShots(g, u) === 1 ? 'Mỗi lượt chỉ được một lá Bắn' : 'Hết lượt bắn rồi');
    if (distance(g, u, t) > range(g, u)) fail('Người này ở quá xa tầm súng');
    spend(); g.shots++; attack(g, u, t);
    g.queue = [['shoot', t, u]];
    run(g, rng);
    return `bắn {${t}}`;
  }
  if (c === 'heal') {
    if (alive(g).length <= 2) fail('Còn 2 người thì Hồi máu vô dụng');
    if (g.life[u] >= g.max[u]) fail('Máu đang đầy');
    spend();
    g.life[u] = Math.min(g.max[u], g.life[u] + (g.hero[u] === 'medic' ? 2 : 1));
    return `hồi máu, còn ${g.life[u]} máu`;
  }
  if (c === 'supply') { spend(); draw(g, u, 2, rng); return 'được Tiếp tế 2 lá'; }
  if (c === 'steal' || c === 'trash') {
    if (c === 'steal' && distance(g, u, t) > 1) fail('Người này ở quá xa, chỉ cướp được khoảng cách 1');
    const pool = from === 'hand' ? g.hand[t] : g.equip[t], got = from === 'hand' ? pool[Math.floor(rng() * pool.length)] : from;
    if (got == null || !pool.includes(got)) fail('Người này không còn lá đó');
    spend();
    drop(pool, got);
    (c === 'steal' ? hand : g.pile).push(got);
    if (got !== 'jail') attack(g, u, t);
    const what = from === 'hand' && c === 'steal' ? '1 lá trên tay' : `lá ${CARDS[got][0]}`;
    return c === 'steal' ? `cướp ${what} của {${t}}` : `phá ${what} của {${t}}`;
  }
  if (c === 'duel') { spend(); attack(g, u, t); g.queue = [['duel', t, u]]; run(g, rng); return `thách {${t}} đấu súng`; }
  if (c === 'gatling' || c === 'wolves') {
    spend();
    const order = [];
    for (let v = nextOf(g, u); v !== u; v = nextOf(g, v)) order.push([c === 'gatling' ? 'shoot' : 'wolves', v, u]);
    g.queue = order;
    run(g, rng);
    return c === 'gatling' ? 'bắn cả bàn' : 'thả Bầy sói';
  }
  // things that stay on the table (MT7)
  const owner = CARDS[c][3] === 'other' ? t : u;
  if (c === 'jail' && g.role[t] === 'sheriff') fail('Không được giam Cảnh sát trưởng');
  if (has(g, owner, c)) fail(owner === u ? 'Bạn đã có lá này trước mặt' : 'Người này đang bị giam rồi');
  drop(hand, c);
  if (GUNS[c]) { const old = g.equip[u].find((x) => GUNS[x]); if (old) { drop(g.equip[u], old); g.pile.push(old); } }
  g.equip[owner].push(c);
  if (c === 'jail') { attack(g, u, t); return `giam {${t}}`; }
  return `đặt ${label} trước mặt`;
}

// MT11
export function timeout(g, rng) {
  const [u] = waitingOn(g);
  if (g.phase === 'react') return apply(g, u, { kind: 'pass' }, rng);
  if (g.phase === 'discard') return apply(g, u, { kind: 'discard', cards: g.hand[u].slice(handLimit(g, u)) }, rng);
  return apply(g, u, { kind: 'end' }, rng);
}

export function view(g, u) {
  const mine = g.seats.includes(u), over = !!outcome(g), others = mine && isAlive(g, u) ? alive(g).filter((x) => x !== u) : [];
  const dist = Object.fromEntries(others.map((x) => [x, distance(g, u, x)]));
  return {
    seats: g.seats, turn: cur(g), phase: g.phase, ask: g.ask, life: g.life, max: g.max, hero: g.hero, equip: g.equip, heat: g.heat,
    role: Object.fromEntries(g.seats.map((x) => [x, over || x === u || !isAlive(g, x) || g.role[x] === 'sheriff' ? g.role[x] : null])),
    hand: mine ? g.hand[u] : null, handSize: Object.fromEntries(g.seats.map((x) => [x, g.hand[x].length])),
    dist: mine ? dist : null, range: mine ? range(g, u) : null, canShoot: mine && g.shots < maxShots(g, u), mustDrop: mine && g.phase === 'discard' && cur(g) === u ? g.hand[u].length - handLimit(g, u) : 0,
    deck: g.deck.length, top: g.pile.at(-1) ?? null, dead: g.seats.filter((x) => !isAlive(g, x)),
  };
}
