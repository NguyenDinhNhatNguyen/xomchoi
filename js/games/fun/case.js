// Vụ án ở làng, rules AN1-AN8 in docs/fun-rules.md. Cards 0-5 suspects, 6-11 weapons, 12-20 places.
import { shuffle, fail } from './util.js';

export const id = 'case', name = 'Vụ án ở làng', MIN = 3, MAX = 6;
export const RULES = [['walk', 'Phải đi tới nơi muốn hỏi (gieo xúc xắc, chơi lâu hơn)', false]];
export const TYPE_NAME = ['Nghi phạm', 'Hung khí', 'Nơi gây án'];
export const CARDS = [
  'Ông Bá Hộ', 'Bà Đồng', 'Cậu Cả', 'Cô Lái Đò', 'Thầy Lang', 'Anh Mõ',
  'Cây rựa', 'Chày giã gạo', 'Dây thừng', 'Lọ thuốc độc', 'Cái cuốc', 'Đèn dầu',
  'Bến đò', 'Chợ làng', 'Nhà cổ', 'Cối xay', 'Đình làng', 'Giếng làng', 'Ruộng lúa', 'Rừng tre', 'Miếu hoang', // a 3x3 map, row by row
].map((name) => ({ name }));
export const typeOf = (c) => (c < 6 ? 0 : c < 12 ? 1 : 2);
export const ofType = (t) => CARDS.map((_, i) => i).filter((i) => typeOf(i) === t);
export const steps = (a, b) => Math.abs(Math.floor(a / 3) - Math.floor(b / 3)) + Math.abs((a % 3) - (b % 3));

export function create(seats, opts = {}, rng) {
  const answer = [0, 1, 2].map((t) => shuffle(ofType(t), rng)[0]);
  const rest = shuffle(CARDS.map((_, i) => i).filter((i) => !answer.includes(i)), rng);
  const g = { seats: [...seats], walk: !!opts.rules?.walk, answer, hand: Object.fromEntries(seats.map((u) => [u, []])), seen: Object.fromEntries(seats.map((u) => [u, {}])), out: [], cases: [], ask: null, lastAsk: {}, turn: 0, solved: null, pos: Object.fromEntries(seats.map((u) => [u, 4])) };
  rest.forEach((c, i) => g.hand[seats[i % seats.length]].push(c));
  begin(g, rng);
  return g;
}
const cur = (g) => g.seats[g.turn];
function begin(g, rng) {
  g.phase = g.walk ? 'move' : 'ask';
  g.roll = g.walk ? Math.ceil((Math.floor(rng() * 6) + 1) / 2) : null;
}
function next(g, rng) {
  if (g.out.length === g.seats.length) return;
  do g.turn = (g.turn + 1) % g.seats.length; while (g.out.includes(cur(g)));
  begin(g, rng);
}
const over = (g) => !!g.solved || g.out.length === g.seats.length;
export const waitingOn = (g) => (over(g) ? [] : [g.phase === 'show' ? g.ask.by : cur(g)]);
const trio = (act) => {
  const t = [act.who, act.how, act.where].map(Number);
  if (!t.every((c, i) => Number.isInteger(c) && CARDS[c] && typeOf(c) === i)) fail('Chọn đủ nghi phạm, hung khí và nơi');
  return t;
};
const say = (t) => t.map((c) => CARDS[c].name).join(', ');

export function apply(g, u, act, rng) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  const k = act?.kind;
  if (g.phase === 'show') { // AN4
    const c = Number(act.card), last = g.cases.at(-1);
    if (k !== 'show' || !g.ask.trio.includes(c) || !g.hand[u].includes(c)) fail('Chọn một lá của bạn nằm trong ba lá đang bị hỏi');
    g.seen[g.ask.asker][c] = u;
    Object.assign(last, { shownBy: u, card: c });
    Object.assign(g, { ask: null, phase: 'after' });
    return { g, text: `cho {${last.asker}} xem riêng một lá` };
  }
  if (k === 'accuse') { // AN5
    const t = trio(act);
    if (t.every((c, i) => c === g.answer[i])) { g.solved = u; return { g, text: `kết án ${say(t)}. Đúng cả ba!` }; }
    g.out.push(u);
    next(g, rng);
    return { g, text: `kết án ${say(t)}. Sai rồi, từ giờ chỉ còn đưa lá bác bỏ` };
  }
  if (k === 'end') {
    next(g, rng);
    return { g, text: 'hết lượt' };
  }
  if (g.phase === 'move') { // AN2
    const to = Number(act.to);
    if (k !== 'move' || !Number.isInteger(to) || to < 0 || to > 8) fail('Chọn nơi muốn tới');
    if (steps(g.pos[u], to) > g.roll) fail(`Nơi này xa quá, lượt này chỉ đi được ${g.roll} bước`);
    const stay = g.pos[u] === to;
    g.pos[u] = to;
    g.phase = 'ask';
    return { g, text: stay ? `ở lại ${CARDS[12 + to].name}` : `đi tới ${CARDS[12 + to].name}` };
  }
  if (g.phase !== 'ask' || k !== 'ask') fail('Bạn đã hỏi rồi, kết án hoặc hết lượt');
  if (g.walk) { // AN3
    if (act.where != null && Number(act.where) !== 12 + g.pos[u]) fail('Chỉ hỏi được nơi bạn đang đứng');
    if (g.lastAsk[u] === g.pos[u]) fail('Không được hỏi cùng một nơi hai lượt liền');
  }
  const t = trio(g.walk ? { ...act, where: 12 + g.pos[u] } : act);
  g.lastAsk[u] = g.pos[u];
  const passed = [], n = g.seats.length;
  let by = null;
  for (let d = 1; d < n && !by; d++) { const v = g.seats[(g.turn + d) % n]; if (t.some((c) => g.hand[v].includes(c))) by = v; else passed.push(v); }
  g.cases.push({ asker: u, trio: t, passed, shownBy: null });
  if (by) { g.ask = { asker: u, trio: t, by }; g.phase = 'show'; } else g.phase = 'after';
  return { g, text: `nghi ${say(t)}${passed.length ? `. Không có lá nào: ${passed.map((v) => `{${v}}`).join(', ')}` : ''}${by ? '' : '. Không ai bác bỏ được'}` };
}

// AN8
export function timeout(g, rng) {
  const [u] = waitingOn(g);
  return apply(g, u, g.phase === 'show' ? { kind: 'show', card: g.ask.trio.find((c) => g.hand[u].includes(c)) } : { kind: 'end' }, rng);
}

export function end(g) {
  if (!over(g)) return null;
  const w = g.solved ? [g.solved] : [];
  return { winners: w, losers: g.seats.filter((u) => !w.includes(u)), text: g.solved ? `Phá án: ${say(g.answer)}` : `Không ai phá được án. Đáp án là ${say(g.answer)}` };
}

export function view(g, u) {
  const mine = g.seats.includes(u);
  const hide = (c) => (c.asker === u || c.shownBy === u ? c : { asker: c.asker, trio: c.trio, passed: c.passed, shownBy: c.shownBy }); // only two people know which card was shown
  return {
    seats: g.seats, turn: cur(g), phase: g.phase, walk: g.walk, roll: g.roll, pos: g.walk ? g.pos : null, out: g.out,
    ask: g.ask, sizes: Object.fromEntries(g.seats.map((v) => [v, g.hand[v].length])),
    cases: g.cases.map(hide), lastCase: g.cases.length ? hide(g.cases.at(-1)) : null, noAsk: mine && g.walk ? g.lastAsk[u] ?? null : null,
    hand: mine ? [...g.hand[u]].sort((a, b) => a - b) : null,
    known: mine ? { ...Object.fromEntries(g.hand[u].map((c) => [c, u])), ...g.seen[u] } : null,
    answer: over(g) || (mine && g.out.includes(u)) ? g.answer : null,
  };
}
