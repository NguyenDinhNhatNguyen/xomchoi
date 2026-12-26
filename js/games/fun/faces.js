// Đoán người, DG1-DG8 in docs/fun-rules.md. Names and drawings are our own.
import { fail, pick } from './util.js';

export const id = 'faces', name = 'Đoán người', MIN = 2, MAX = 2, SECONDS = [60, 30, 90, 120], MAX_TEXT = 80;
export const MODES = [['trait', 'Chọn đặc điểm, máy trả lời'], ['free', 'Tự hỏi bằng lời, bên kia trả lời']];
export const RULES = [['strict', 'Đoán sai là thua ngay', false]];

const NO_YES = ['Không', 'Có'];
export const TRAITS = [
  { id: 'hair', name: 'Màu tóc', values: ['Đen', 'Nâu', 'Vàng', 'Đỏ hung'] }, { id: 'style', name: 'Kiểu tóc', values: ['Ngắn', 'Dài', 'Xoăn', 'Búi hai bên'] },
  { id: 'eyes', name: 'Màu mắt', values: ['Nâu', 'Xanh dương'] }, { id: 'glasses', name: 'Đeo kính', values: NO_YES }, { id: 'hat', name: 'Đội mũ', values: NO_YES },
  { id: 'beard', name: 'Có râu', values: NO_YES }, { id: 'ring', name: 'Khuyên tai', values: NO_YES }, { id: 'shirt', name: 'Màu áo', values: ['Đỏ', 'Xanh dương', 'Vàng', 'Trắng'] },
];
// One digit per trait, in the order above.
export const FACES = `An 00000000|Bình 00010101|Chi 11100012|Dũng 02001103|Giang 31010000|Hà 23100011|Hùng 10000102|Khoa 20111003|Liên 01001010|Linh 33000012|Long 30101101|Mai 03010013
Minh 12110100|My 22001012|Nam 20000101|Nga 13011001|Oanh 32100013|Phúc 02110002|Quân 30011103|Sơn 11000100|Thảo 21110013|Tú 00101002|Vy 13101010|Yến 21000001`
  .split(/[|\n]/).map((s) => { const [who, code] = s.split(' '); return { name: who, ...Object.fromEntries(TRAITS.map((t, k) => [t.id, +code[k]])) }; });
const trait = (x) => TRAITS.find((t) => t.id === x);
const isFace = (i) => Number.isInteger(i) && i >= 0 && i < FACES.length;
const words = (x) => (typeof x === 'string' ? x : '').replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT) || fail('Gõ vài chữ rồi gửi');

export function create(seats, opts) {
  const mode = opts?.mode === 'free' ? 'free' : 'trait', each = (f) => Object.fromEntries(seats.map((u) => [u, f()]));
  if (mode === 'free' && seats.some((u) => String(u).startsWith('bot_'))) fail('Kiểu tự hỏi bằng lời cần hai người thật, bot không trả lời được');
  return { seats: [...seats], mode, strict: !!opts?.rules?.strict, phase: 'hide', secret: each(() => null), down: each(() => []), asked: each(() => []), turn: 0, qa: null, win: null, why: '' };
}
const foe = (g, u) => g.seats.find((x) => x !== u);
export function waitingOn(g) {
  if (g.win) return [];
  if (g.phase === 'hide') return g.seats.filter((u) => g.secret[u] == null);
  return [g.phase === 'answer' ? foe(g, g.seats[g.turn]) : g.seats[g.turn]];
}
const pass = (g) => { g.turn = 1 - g.turn; g.phase = 'ask'; };
const finish = (g, win, why) => Object.assign(g, { win, why });

export function apply(g, u, act) {
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  const them = foe(g, u);
  if (g.phase === 'hide') { // DG2
    if (act?.kind !== 'hide' || !isFace(act.i)) fail('Chọn một người bí mật');
    g.secret[u] = act.i;
    if (!waitingOn(g).length) g.phase = 'ask';
    return { g, text: 'đã chọn xong người bí mật' };
  }
  if (act?.kind === 'guess' && (g.phase === 'ask' || g.phase === 'last')) { // DG4, DG5
    if (!isFace(act.i)) fail('Chọn một người để đoán');
    const hit = act.i === g.secret[them], text = `đoán là ${FACES[act.i].name}: ${hit ? 'đúng' : 'sai'}`;
    if (g.phase === 'last') finish(g, hit ? [...g.seats] : [them], hit ? 'Hai bên cùng đoán đúng' : 'Đoán đúng người bí mật');
    else if (hit && g.turn === 0) { g.turn = 1; g.phase = 'last'; return { g, text: `${text}. Bên kia còn một lượt đoán cuối` }; }
    else if (hit) finish(g, [u], 'Đoán đúng người bí mật');
    else if (g.strict) finish(g, [them], 'Đoán sai là thua ngay');
    else { if (!g.down[u].includes(act.i)) g.down[u].push(act.i); pass(g); }
    return { g, text };
  }
  if (g.phase === 'last') fail('Đây là lượt đoán cuối, hãy đoán một người');
  if (g.phase === 'ask' && act?.kind === 'ask') {
    if (g.mode === 'free') { g.qa = { by: u, q: words(act.text), a: null }; g.phase = 'answer'; return { g, text: `hỏi: ${g.qa.q}` }; } // DG6
    const t = trait(act.trait) ?? fail('Chọn một đặc điểm');
    if (g.asked[u].some(([x]) => x === t.id)) fail('Bạn đã hỏi đặc điểm này'); // DG3
    const val = FACES[g.secret[them]][t.id];
    g.asked[u].push([t.id, val]);
    g.down[u] = FACES.flatMap((f, i) => (f[t.id] !== val || g.down[u].includes(i) ? [i] : []));
    pass(g);
    return { g, text: `hỏi ${t.name}: ${t.values[val]}. Còn ${FACES.length - g.down[u].length} người` };
  }
  if (g.phase === 'answer' && act?.kind === 'answer') { g.qa.a = words(act.text); g.phase = 'fold'; return { g, text: `trả lời: ${g.qa.a}` }; }
  if (g.phase === 'fold' && act?.kind === 'fold') {
    if (!Array.isArray(act.down) || !act.down.every(isFace)) fail('Danh sách úp không hợp lệ');
    g.down[u] = [...new Set(act.down)].sort((a, b) => a - b);
    pass(g);
    return { g, text: `còn ${FACES.length - g.down[u].length} người` };
  }
  fail('Chưa làm được lúc này');
}

export function timeout(g, rng = Math.random) { // DG7
  if (g.phase === 'hide') { for (const u of waitingOn(g)) g.secret[u] = pick([...FACES.keys()], rng); g.phase = 'ask'; return { g, text: 'Hết giờ chọn, máy chọn giúp', by: null }; }
  if (g.phase === 'last') { finish(g, [g.seats[0]], 'Đoán đúng người bí mật'); return { g, text: 'hết giờ đoán' }; }
  if (g.phase === 'answer') { g.qa.a = '(không trả lời)'; g.phase = 'fold'; return { g, text: 'hết giờ, không trả lời' }; }
  pass(g);
  return { g, text: 'hết giờ, mất lượt' };
}
export const end = (g) => (g.win ? { winners: g.win, losers: g.seats.filter((u) => !g.win.includes(u)), text: g.why } : null);

export function view(g, u) {
  const v = { mode: g.mode, strict: g.strict, phase: g.phase, turn: g.seats[g.turn], question: g.qa?.q ?? null, answer: g.qa?.a ?? null, asker: g.qa?.by ?? null, left: Object.fromEntries(g.seats.map((x) => [x, FACES.length - g.down[x].length])) };
  if (u) Object.assign(v, { mine: g.secret[u], down: g.down[u], asked: g.asked[u] });
  if (g.win) v.reveal = g.secret;
  return v;
}

// DG8: works only from the bot's own view: what it asked and whom it folded.
export function facesBot(v, level, rng) {
  if (v.phase === 'hide') return { kind: 'hide', i: pick([...FACES.keys()], rng) };
  const up = [...FACES.keys()].filter((i) => !v.down.includes(i));
  if (v.phase === 'last' || up.length <= (level === 'hard' && !v.strict ? 2 : 1)) return { kind: 'guess', i: pick(up, rng) };
  const free = TRAITS.filter((t) => !v.asked.some(([x]) => x === t.id)), rest = (t) => t.values.reduce((n, _, k) => n + up.filter((i) => FACES[i][t.id] === k).length ** 2, 0); // expected faces left
  const useful = free.filter((t) => rest(t) < up.length ** 2);
  if (!useful.length) return { kind: 'guess', i: pick(up, rng) };
  return { kind: 'ask', trait: (level === 'easy' ? pick(useful, rng) : useful.reduce((a, b) => (rest(b) < rest(a) ? b : a))).id };
}
