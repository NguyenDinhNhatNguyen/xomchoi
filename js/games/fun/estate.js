// Tỷ phú đất Việt, TP1-TP18 in docs/fun-rules.md. Our own board, prices and cards; only the buy-land-and-collect-rent idea is shared.
// Money moves only through pay()/fromBank(), so the sum of all cash plus g.bank plus g.pot never changes.
import { shuffle, fail } from './util.js';

export const id = 'estate', name = 'Tỷ phú đất Việt', MIN = 2, MAX = 6;
export const SECONDS = [60, 30, 90, 120]; // TP17: the host picks the time for each step
export const RULES = [['jailAgain', 'Ra khỏi Kẹt xe nhờ đổ đôi thì được đổ tiếp', true], ['pot', 'Quỹ chợ quê: thuế và tiền phạt dồn vào giữa bàn, ai dừng ở Ghé chợ quê thì nhận', false], ['goDouble', 'Dừng đúng Xuất phát nhận gấp đôi (400)', false]]; // TP22-TP24
export const MODES = [['long', 'Chơi tới khi còn một người'], ['r100', 'Ván ngắn 100 vòng'], ['r50', 'Ván ngắn 50 vòng'], ['r30', 'Ván ngắn 30 vòng']]; // TP25
export const START = 1500, GO_BONUS = 200, JAIL = 10, FAIR = 20, JAIL_FEE = 50, MAX_ROUNDS = 300;
export const HOT_COUNT = 3, HOT_MULT = 1.5; // TP19: 3 random lands cost and rent x1.5
export const FAIR_START = 2, FAIR_STEP = 0.5, FAIR_MAX = 4; // TP20: fair rent x2, +0.5 per activation, up to x4
const MULT = [1, 4, 12, 30, 45, 60]; // TP6: rent x base for 0-4 houses and a hotel (5)

export const GROUPS = [
  { name: 'Tây Bắc', color: '#8d6e63' }, { name: 'Đông Bắc', color: '#26a69a' }, { name: 'Bắc Trung Bộ', color: '#ec407a' },
  { name: 'Tây Nguyên', color: '#ff8f00' }, { name: 'Nam Trung Bộ', color: '#e53935' }, { name: 'Tây Nam Bộ', color: '#fdd835' },
  { name: 'Đồng bằng sông Hồng', color: '#43a047' }, { name: 'Đông Nam Bộ', color: '#1e88e5' },
];
const L = (name, group, price) => ({ type: 'land', name, group, price });
const S = (name) => ({ type: 'station', name, price: 200 });
const U = (name) => ({ type: 'util', name, price: 150 });
const V = { type: 'card', name: 'Vận may', deck: 'V' }, T = { type: 'card', name: 'Tin làng', deck: 'T' };
export const BOARD = [
  { type: 'go', name: 'Xuất phát' }, L('Lai Châu', 0, 60), V, L('Điện Biên', 0, 60), L('Sơn La', 0, 80),
  { type: 'tax', name: 'Thuế thu nhập', tax: 150 }, S('Bến xe Mỹ Đình'), L('Tuyên Quang', 1, 100), L('Cao Bằng', 1, 100), L('Lạng Sơn', 1, 120),
  { type: 'jail', name: 'Kẹt xe' }, L('Thanh Hóa', 2, 140), U('Công ty Điện'), L('Nghệ An', 2, 140), L('Huế', 2, 160),
  S('Ga Huế'), L('Gia Lai', 3, 180), T, L('Đắk Lắk', 3, 180), L('Lâm Đồng', 3, 200),
  { type: 'free', name: 'Ghé chợ quê' }, L('Quảng Ngãi', 4, 220), V, L('Khánh Hòa', 4, 220), L('Đà Nẵng', 4, 240),
  S('Bến xe Miền Đông'), L('An Giang', 5, 260), L('Cà Mau', 5, 260), U('Công ty Nước'), L('Cần Thơ', 5, 280),
  { type: 'airport', name: 'Sân bay nội địa' }, L('Bắc Ninh', 6, 300), L('Hải Phòng', 6, 300), T, L('Hà Nội', 6, 320),
  S('Cảng Cần Thơ'), { type: 'tax', name: 'Phí bảo trì đường', tax: 100 }, L('Tây Ninh', 7, 350), L('Đồng Nai', 7, 350), L('TP Hồ Chí Minh', 7, 400),
];
const LANDS = BOARD.flatMap((c, i) => (c.type === 'land' ? [i] : []));
// TP19: a hot land costs more, and its rent and mortgage follow the higher price
export const priceOf = (g, cell) => (g.hot?.includes(cell) ? Math.round((BOARD[cell].price * HOT_MULT) / 10) * 10 : BOARD[cell].price);
const STATIONS = BOARD.flatMap((c, i) => (c.type === 'station' ? [i] : []));
const UTILS = BOARD.flatMap((c, i) => (c.type === 'util' ? [i] : []));
const groupCells = (gr) => BOARD.flatMap((c, i) => (c.type === 'land' && c.group === gr ? [i] : []));
export const houseCost = (cell) => Math.round(BOARD[cell].price / 20) * 10; // TP10: half the land price, to the nearest 10

export const CARDS = {
  V: [
    { t: 'Trúng xổ số Tết, nhận 150', money: 150 }, { t: 'Được thưởng sáng kiến, nhận 100', money: 100 },
    { t: 'Đi thẳng tới Hà Nội', to: 34 }, { t: 'Về Xuất phát', to: 0 }, { t: 'Quên đường, lùi 3 ô', back: 3 },
    { t: 'Vượt đèn đỏ, nộp phạt 50', money: -50 }, { t: 'Bắt xe tới bến bãi gần nhất', station: true },
    { t: 'Sửa nhà sau bão: 25 mỗi nhà, 100 mỗi khách sạn', repair: [25, 100] }, { t: 'Đi du lịch Đà Lạt (Lâm Đồng)', to: 19 },
    { t: 'Kẹt xe giờ cao điểm, vào Kẹt xe', jail: true }, { t: 'Đóng học phí khóa nấu ăn, trả 100', money: -100 },
    { t: 'Đi tham quan Lai Châu', to: 1 }, { t: 'Vé ra khỏi Kẹt xe: giữ lại, dùng khi bị kẹt', ticket: true },
  ],
  T: [
    { t: 'Bán được mùa vải, nhận 100', money: 100 }, { t: 'Nhận lì xì, được 50', money: 50 }, { t: 'Đi khám răng, trả 50', money: -50 },
    { t: 'Góp tiền làm đường làng, trả 80', money: -80 }, { t: 'Thắng giải kéo co hội làng, nhận 30', money: 30 },
    { t: 'Được hoàn thuế, nhận 20', money: 20 }, { t: 'Đóng phí vệ sinh: 30 mỗi nhà, 120 mỗi khách sạn', repair: [30, 120] },
    { t: 'Về Xuất phát', to: 0 }, { t: 'Bị gọi đi làm chứng, vào Kẹt xe', jail: true }, { t: 'Bảo hiểm đáo hạn, nhận 100', money: 100 },
    { t: 'Mua quà cưới bạn thân, trả 40', money: -40 }, { t: 'Bán gà ngày chợ phiên, nhận 60', money: 60 },
    { t: 'Vé ra khỏi Kẹt xe: giữ lại, dùng khi bị kẹt', ticket: true },
  ],
};

export function create(seats, opts, rng) {
  const per = (v) => Object.fromEntries(seats.map((u) => [u, v]));
  return {
    rules: { jailAgain: !!opts?.rules?.jailAgain, pot: !!opts?.rules?.pot, goDouble: !!opts?.rules?.goDouble }, tickets: per(0), pot: 0,
    maxRounds: { r100: 100, r50: 50, r30: 30 }[opts?.mode] ?? MAX_ROUNDS,
    seats: [...seats], cash: per(START), pos: per(0), jailed: per(null), owner: {}, houses: {}, mort: {}, out: [],
    turn: 0, phase: 'roll', doubles: 0, again: false, dice: null, proposed: false, turns: 0, bank: 0,
    auction: null, debt: null, trade: null, back: null, last: null,
    hot: shuffle([...LANDS], rng).slice(0, HOT_COUNT), fair: null,
    decks: { V: shuffle([...CARDS.V.keys()], rng), T: shuffle([...CARDS.T.keys()], rng) }, deckAt: { V: 0, T: 0 },
  };
}

const cur = (g) => g.seats[g.turn];
const alive = (g) => g.seats.filter((u) => !g.out.includes(u));
export function waitingOn(g) {
  if (end(g)) return [];
  if (g.phase === 'auction') return [g.auction.active[g.auction.at]];
  if (g.phase === 'trade') return [g.trade.to];
  if (g.phase === 'debt') return [g.debt.u];
  return [cur(g)];
}

// ---------- money ----------
function pay(g, from, to, amount) {
  g.cash[from] -= amount;
  if (to === 'bank') g.bank += amount; else if (to === 'pot') g.pot += amount; else g.cash[to] += amount;
}
function fromBank(g, u, amount) { g.bank -= amount; g.cash[u] += amount; }
const sink = (g) => (g.rules?.pot ? 'pot' : 'bank'); // TP23: fines and taxes

const ownsGroup = (g, u, gr) => groupCells(gr).every((i) => g.owner[i] === u);
const groupHouses = (g, gr) => groupCells(gr).reduce((s, i) => s + (g.houses[i] || 0), 0);
export function rent(g, cell, sum) {
  const c = BOARD[cell], o = g.owner[cell];
  if (!o || g.mort[cell]) return 0;
  if (c.type === 'station') return 25 * 2 ** (STATIONS.filter((i) => g.owner[i] === o).length - 1);
  if (c.type === 'util') return sum * (UTILS.every((i) => g.owner[i] === o) ? 10 : 4);
  const base = priceOf(g, cell) / 10, h = g.houses[cell] || 0;
  const r = h ? base * MULT[h] : ownsGroup(g, o, c.group) ? base * 2 : base;
  return g.fair?.cell === cell ? Math.round(r * g.fair.mult) : r;
}
export function worth(g, u) {
  let w = g.cash[u];
  for (const [i, o] of Object.entries(g.owner)) {
    if (o !== u) continue;
    w += g.mort[i] ? priceOf(g, i) / 2 : priceOf(g, i);
    w += (g.houses[i] || 0) * houseCost(i);
  }
  return w;
}

// ---------- moving ----------
const roll1 = (rng) => 1 + Math.floor(rng() * 6);
function finishMove(g) { g.phase = g.again ? 'roll' : 'end'; }
function goJail(g, u) { g.pos[u] = JAIL; g.jailed[u] = 0; g.doubles = 0; g.again = false; g.phase = 'end'; }
function charge(g, u, to, amount, after) {
  if (amount <= 0) return resume(g, u, after);
  if (g.cash[u] >= amount) { pay(g, u, to, amount); return resume(g, u, after); }
  g.phase = 'debt';
  g.debt = { u, to, amount, after };
}
function resume(g, u, after) {
  if (after.kind === 'move') return move(g, u, after.steps);
  finishMove(g);
}
function move(g, u, steps) {
  const from = g.pos[u], to = (from + steps) % BOARD.length;
  if (from + steps >= BOARD.length) fromBank(g, u, GO_BONUS * (to === 0 && g.rules?.goDouble ? 2 : 1)); // TP2, TP24
  g.pos[u] = to;
  land(g, u);
}
function land(g, u) {
  const i = g.pos[u], c = BOARD[i], sum = g.dice ? g.dice[0] + g.dice[1] : 7;
  if (c.price) {
    if (g.owner[i] == null) { g.phase = 'buy'; return; }
    if (g.owner[i] !== u) return charge(g, u, g.owner[i], rent(g, i, sum), { kind: 'end' });
    return finishMove(g);
  }
  if (c.type === 'tax') return charge(g, u, sink(g), c.tax, { kind: 'end' });
  if (c.type === 'jail') return goJail(g, u); // TP4: stopping on Kẹt xe holds you there
  if (c.type === 'airport') { g.phase = 'fly'; return; } // TP21
  if (c.type === 'card') return drawCard(g, u, c.deck);
  if (c.type === 'free' && g.pot) { g.cash[u] += g.pot; g.last = { t: `Nhận quỹ chợ quê ${g.pot}`, u }; g.pot = 0; } // TP23
  if (c.type === 'free' && fairChoices(g, u).length) { g.phase = 'fair'; return; }
  finishMove(g);
}
function drawCard(g, u, deck) {
  const card = CARDS[deck][g.decks[deck][g.deckAt[deck]++ % g.decks[deck].length]];
  g.last = { deck, t: card.t, u };
  if (card.ticket) { g.tickets[u]++; return finishMove(g); } // TP4: kept until used. shortcut: the card stays in the deck, so two people can hold one
  if (card.money > 0) { fromBank(g, u, card.money); return finishMove(g); }
  if (card.money < 0) return charge(g, u, sink(g), -card.money, { kind: 'end' });
  if (card.to != null) return move(g, u, (card.to - g.pos[u] + BOARD.length) % BOARD.length || BOARD.length);
  if (card.back) { g.pos[u] = (g.pos[u] - card.back + BOARD.length) % BOARD.length; return land(g, u); }
  if (card.station) { const s = STATIONS.find((x) => x > g.pos[u]) ?? STATIONS[0]; return move(g, u, (s - g.pos[u] + BOARD.length) % BOARD.length); }
  if (card.jail) return goJail(g, u);
  const [ph, pk] = card.repair;
  let cost = 0;
  for (const [cell, o] of Object.entries(g.owner)) if (o === u) { const h = g.houses[cell] || 0; cost += h === 5 ? pk : h * ph; }
  charge(g, u, 'bank', cost, { kind: 'end' });
}

function nextTurn(g) {
  g.turns++;
  Object.assign(g, { doubles: 0, again: false, proposed: false, dice: null, phase: 'roll', last: null });
  if (alive(g).length < 2) return;
  do g.turn = (g.turn + 1) % g.seats.length; while (g.out.includes(cur(g)));
}

function bankrupt(g, u, to) {
  for (const [cell, o] of Object.entries(g.owner)) {
    if (o !== u) continue;
    const h = g.houses[cell] || 0;
    if (h) { fromBank(g, u, (h * houseCost(cell)) / 2); delete g.houses[cell]; }
    if (to === 'bank' || to === 'pot') { delete g.owner[cell]; delete g.mort[cell]; } else g.owner[cell] = to;
  }
  pay(g, u, to, g.cash[u]);
  g.out.push(u);
  g.jailed[u] = null;
  g.debt = null;
  if (cur(g) === u) nextTurn(g);
}

// ---------- land management (TP10-TP12) ----------
function mayManage(g, u) {
  return (g.phase === 'debt' && g.debt.u === u) || ((g.phase === 'roll' || g.phase === 'end') && cur(g) === u);
}
const mine = (g, u, cell) => (g.owner[cell] === u ? BOARD[cell] : fail('Ô này không phải của bạn'));
export function canBuild(g, u, cell) {
  const c = BOARD[cell];
  if (g.owner[cell] !== u || c.type !== 'land' || !ownsGroup(g, u, c.group)) return 'Cần có đủ cả nhóm mới được xây';
  const cells = groupCells(c.group), h = g.houses[cell] || 0;
  if (cells.some((i) => g.mort[i])) return 'Nhóm còn đất đang cầm cố';
  if (h >= 5) return 'Đã có khách sạn';
  if (h > Math.min(...cells.map((i) => g.houses[i] || 0))) return 'Phải xây đều các ô trong nhóm';
  if (g.cash[u] < houseCost(cell)) return 'Không đủ tiền';
  return null;
}
export function canSell(g, u, cell) {
  const c = BOARD[cell], h = g.houses[cell] || 0;
  if (g.owner[cell] !== u || !h) return 'Ô này không có nhà để bán';
  if (h < Math.max(...groupCells(c.group).map((i) => g.houses[i] || 0))) return 'Phải bán đều các ô trong nhóm';
  return null;
}
export function canMortgage(g, u, cell) {
  const c = BOARD[cell];
  if (g.owner[cell] !== u || g.mort[cell]) return 'Không cầm cố được ô này';
  if (c.type === 'land' && groupHouses(g, c.group)) return 'Phải bán hết nhà trong nhóm trước';
  return null;
}
export const unmortgageCost = (g, cell) => Math.ceil((priceOf(g, cell) / 2) * 1.1);
// TP20: lands u owns and has not mortgaged can host the fair
export const fairChoices = (g, u) => LANDS.filter((i) => g.owner[i] === u && !g.mort[i]);

function manage(g, u, act) {
  const cell = Number(act.cell);
  if (!mayManage(g, u)) fail('Chưa tới lượt bạn');
  const c = mine(g, u, cell);
  if (act.kind === 'build') {
    const why = canBuild(g, u, cell);
    if (why) fail(why.includes('đều') ? 'Phải xây đều các ô trong nhóm' : why.includes('cầm cố') ? 'Nhóm còn đất đang cầm cố' : why);
    pay(g, u, 'bank', houseCost(cell));
    g.houses[cell] = (g.houses[cell] || 0) + 1;
    return `xây ${g.houses[cell] === 5 ? 'khách sạn' : 'nhà'} ở ${c.name}`;
  }
  if (act.kind === 'sell') {
    const why = canSell(g, u, cell);
    if (why) fail(why);
    fromBank(g, u, houseCost(cell) / 2);
    g.houses[cell]--;
    return `bán một nhà ở ${c.name}`;
  }
  if (act.kind === 'mortgage') {
    const why = canMortgage(g, u, cell);
    if (why) fail(why.includes('nhà') ? 'Phải bán hết nhà trong nhóm trước' : why);
    fromBank(g, u, priceOf(g, cell) / 2);
    g.mort[cell] = true;
    return `cầm cố ${c.name}`;
  }
  if (!g.mort[cell]) fail('Ô này không bị cầm cố');
  if (g.cash[u] < unmortgageCost(g, cell)) fail('Không đủ tiền');
  pay(g, u, 'bank', unmortgageCost(g, cell));
  delete g.mort[cell];
  return `chuộc ${c.name}`;
}

// ---------- trading (TP13) ----------
function checkTrade(g, t) {
  const side = (o, who, s) => {
    const cells = (s?.cells ?? []).map(Number), cash = Number(s?.cash ?? 0);
    if (!Number.isInteger(cash) || cash < 0 || cash > g.cash[o]) fail('Số tiền không hợp lệ');
    for (const i of cells) {
      if (g.owner[i] !== o) fail(`${BOARD[i]?.name ?? 'Ô này'} không phải của ${who}`);
      if (BOARD[i].type === 'land' && groupHouses(g, BOARD[i].group)) fail('Không đổi đất thuộc nhóm đang có nhà');
    }
    return { cells: [...new Set(cells)], cash };
  };
  const give = side(t.from, 'bạn', t.give), get = side(t.to, 'người đó', t.get);
  if (!give.cells.length && !get.cells.length) fail('Phải có ít nhất một mảnh đất');
  return { from: t.from, to: t.to, give, get };
}

// ---------- actions ----------
export function apply(g, u, act, rng) {
  const k = act?.kind;
  if (['build', 'sell', 'mortgage', 'unmortgage'].includes(k)) return { g, text: manage(g, u, act) };
  if (k === 'propose') {
    if (!((g.phase === 'roll' || g.phase === 'end') && cur(g) === u)) fail('Chưa tới lượt bạn');
    if (g.proposed) fail('Mỗi lượt chỉ đề nghị đổi một lần');
    if (!alive(g).includes(act.to) || act.to === u) fail('Chọn một người còn trong ván');
    g.trade = checkTrade(g, { from: u, to: act.to, give: act.give, get: act.get });
    g.proposed = true;
    g.back = g.phase;
    g.phase = 'trade';
    return { g, text: 'đề nghị đổi đất' };
  }
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');

  if (g.phase === 'roll') {
    if (k === 'payJail') {
      if (g.jailed[u] == null) fail('Bạn không bị kẹt xe');
      if (g.cash[u] < JAIL_FEE) fail('Không đủ tiền');
      pay(g, u, sink(g), JAIL_FEE);
      g.jailed[u] = null;
      return { g, text: 'trả 50 để ra khỏi Kẹt xe' };
    }
    if (k === 'useTicket') {
      if (g.jailed[u] == null) fail('Bạn không bị kẹt xe');
      if (!g.tickets[u]) fail('Bạn không có vé');
      g.tickets[u]--; g.jailed[u] = null;
      return { g, text: 'dùng vé để ra khỏi Kẹt xe' };
    }
    if (k !== 'roll') fail('Đổ xúc xắc trước');
    const d = [roll1(rng), roll1(rng)], sum = d[0] + d[1], dbl = d[0] === d[1];
    g.dice = d;
    g.last = null;
    const said = `đổ ${d[0]} và ${d[1]}`;
    if (g.jailed[u] != null) { // TP4
      g.again = false;
      if (dbl) { g.jailed[u] = null; g.again = g.rules?.jailAgain; move(g, u, sum); return { g, text: `${said}, ra khỏi Kẹt xe` }; } // TP22: house rule, roll again
      if (++g.jailed[u] < 3) { g.phase = 'end'; return { g, text: `${said}, vẫn kẹt` }; }
      g.jailed[u] = null;
      charge(g, u, sink(g), JAIL_FEE, { kind: 'move', steps: sum });
      return { g, text: `${said}, trả 50 để ra khỏi Kẹt xe${g.phase === 'debt' ? '' : `, tới ${BOARD[g.pos[u]].name}`}` };
    }
    if (dbl && ++g.doubles === 3) { goJail(g, u); return { g, text: `${said}, đôi 3 lần nên vào Kẹt xe` }; }
    g.again = dbl;
    move(g, u, sum);
    return { g, text: `${said}, tới ${BOARD[g.pos[u]].name}${g.last?.u === u ? `. ${g.last.t}` : ''}` };
  }

  if (g.phase === 'buy') {
    const i = g.pos[u], c = BOARD[i];
    if (k === 'buy') {
      const price = priceOf(g, i);
      if (g.cash[u] < price) fail('Không đủ tiền');
      pay(g, u, 'bank', price);
      g.owner[i] = u;
      finishMove(g);
      return { g, text: `mua ${c.name} giá ${price}` };
    }
    if (k !== 'pass') fail('Mua hoặc bỏ qua');
    const n = g.seats.length, order = [];
    for (let s = 1; s <= n; s++) { const v = g.seats[(g.turn + s) % n]; if (!g.out.includes(v)) order.push(v); }
    g.auction = { cell: i, bid: 0, by: null, active: order, at: 0 };
    g.phase = 'auction';
    return { g, text: `không mua ${c.name}, đưa ra đấu giá` };
  }

  if (g.phase === 'auction') {
    const a = g.auction;
    let text;
    if (k === 'bid') {
      const amount = Number(act.amount);
      if (!Number.isInteger(amount) || amount < 10) fail('Trả ít nhất 10');
      if (amount <= a.bid) fail(`Phải trả cao hơn ${a.bid}`);
      if (amount > g.cash[u]) fail('Không đủ tiền');
      a.bid = amount; a.by = u; a.at = (a.at + 1) % a.active.length;
      text = `trả ${amount} cho ${BOARD[a.cell].name}`;
    } else if (k === 'pass') {
      a.active.splice(a.at, 1);
      if (a.at >= a.active.length) a.at = 0;
      text = 'bỏ đấu giá';
    } else fail('Trả giá hoặc bỏ');
    if (!a.active.length || (a.active.length === 1 && a.by === a.active[0])) {
      if (a.by) { pay(g, a.by, 'bank', a.bid); g.owner[a.cell] = a.by; text += `. ${BOARD[a.cell].name} về tay người trả ${a.bid}`; }
      g.auction = null;
      finishMove(g);
    }
    return { g, text };
  }

  if (g.phase === 'fly') { // TP21: fly forward to any cell, collecting the Start bonus on the way
    if (k === 'pass') { finishMove(g); return { g, text: 'ở lại sân bay' }; }
    const cell = Number(act.cell);
    if (k !== 'fly' || !Number.isInteger(cell) || cell < 0 || cell >= BOARD.length || cell === g.pos[u]) fail('Chọn một ô để bay tới');
    move(g, u, (cell - g.pos[u] + BOARD.length) % BOARD.length);
    return { g, text: `bay tới ${BOARD[cell].name}` };
  }

  if (g.phase === 'fair') {
    const cell = Number(act.cell);
    if (k !== 'fair' || !fairChoices(g, u).includes(cell)) fail('Chọn một mảnh đất của bạn chưa cầm cố');
    g.fair = { cell, mult: g.fair ? Math.min(FAIR_MAX, g.fair.mult + FAIR_STEP) : FAIR_START };
    finishMove(g);
    return { g, text: `mở hội chợ ở ${BOARD[cell].name}, tiền thuê nhân ${g.fair.mult}` };
  }

  if (g.phase === 'trade') {
    if (k !== 'answer') fail('Đồng ý hoặc từ chối');
    const t = g.trade;
    g.trade = null;
    g.phase = g.back;
    if (!act.ok) return { g, text: 'từ chối đổi đất' };
    const ok = checkTrade(g, t);
    for (const i of ok.give.cells) g.owner[i] = t.to;
    for (const i of ok.get.cells) g.owner[i] = t.from;
    if (ok.give.cash) pay(g, t.from, t.to, ok.give.cash);
    if (ok.get.cash) pay(g, t.to, t.from, ok.get.cash);
    return { g, text: 'đồng ý đổi đất' };
  }

  if (g.phase === 'debt') {
    const d = g.debt;
    if (k === 'bankrupt') { bankrupt(g, u, d.to); return { g, text: 'phá sản' }; }
    if (k !== 'pay') fail('Bán nhà, cầm cố rồi trả, hoặc tuyên bố phá sản');
    if (g.cash[u] < d.amount) fail('Tiền chưa đủ để trả');
    pay(g, u, d.to, d.amount);
    g.debt = null;
    resume(g, u, d.after);
    return { g, text: `trả nợ ${d.amount}` };
  }

  if (k !== 'endTurn') fail('Kết thúc lượt');
  nextTurn(g);
  return { g, text: 'kết thúc lượt' };
}

// TP17: the clock ran out on whoever the game waits for.
export function timeout(g, rng) {
  const u = waitingOn(g)[0];
  if (g.phase === 'roll') return apply(g, u, { kind: 'roll' }, rng);
  if (g.phase === 'buy' || g.phase === 'auction') return apply(g, u, { kind: 'pass' }, rng);
  if (g.phase === 'trade') return apply(g, u, { kind: 'answer', ok: false }, rng);
  if (g.phase === 'fair') return apply(g, u, { kind: 'fair', cell: bestFair(g, u) }, rng);
  if (g.phase === 'fly') return apply(g, u, { kind: 'pass' }, rng);
  if (g.phase === 'debt') {
    raise(g, u, g.debt.amount);
    return apply(g, u, { kind: g.cash[u] >= g.debt.amount ? 'pay' : 'bankrupt' }, rng);
  }
  return apply(g, u, { kind: 'endTurn' }, rng);
}

// Sell the cheapest houses, then mortgage the cheapest land, until u has `need` cash or nothing is left. Bots use it too.
export function raise(g, u, need) {
  const cells = () => Object.keys(g.owner).filter((i) => g.owner[i] === u).map(Number);
  while (g.cash[u] < need) {
    const sell = cells().filter((i) => !canSell(g, u, i)).sort((a, b) => houseCost(a) - houseCost(b))[0];
    if (sell != null) { fromBank(g, u, houseCost(sell) / 2); g.houses[sell]--; continue; }
    const mort = cells().filter((i) => !canMortgage(g, u, i)).sort((a, b) => priceOf(g, a) - priceOf(g, b))[0];
    if (mort == null) return;
    fromBank(g, u, priceOf(g, mort) / 2);
    g.mort[mort] = true;
  }
}

// the land where the fair earns most: highest rent now
export const bestFair = (g, u) => fairChoices(g, u).sort((a, b) => rent({ ...g, fair: null }, b, 7) - rent({ ...g, fair: null }, a, 7))[0];

export function end(g) {
  const live = alive(g);
  if (live.length === 1) return { winners: live, losers: g.out, text: 'Những người khác đã phá sản' };
  const limit = g.maxRounds ?? MAX_ROUNDS;
  if (g.turns >= limit * g.seats.length) {
    const best = Math.max(...live.map((u) => worth(g, u)));
    const w = live.filter((u) => worth(g, u) === best);
    return { winners: w, losers: g.seats.filter((u) => !w.includes(u)), text: `Hết ${limit} vòng, người giàu nhất thắng` };
  }
  return null;
}

export function view(g) {
  const { tickets, seats, cash, pos, jailed, owner, houses, mort, out, phase, dice, auction, debt, trade, last, proposed, again, hot, fair, pot } = g;
  return { pot, rounds: Math.floor(g.turns / seats.length) + 1, maxRounds: g.maxRounds ?? MAX_ROUNDS, tickets, seats, cash, pos, jailed, owner, houses, mort, out, phase, dice, auction, debt, trade, last, proposed, again, hot, fair, cur: cur(g), worth: Object.fromEntries(seats.map((u) => [u, worth(g, u)])) };
}
