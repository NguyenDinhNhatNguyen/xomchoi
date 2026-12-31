// Nhân chứng kiệm lời, NC1-NC16 in docs/fun-rules.md, after Here Lies. One player knows the whole story and may only answer the way each card says.
import { fail, shuffle, fold } from './util.js';
import { CASES } from './witness-cases.js';

export const id = 'witness', name = 'Nhân chứng kiệm lời', MIN = 2, MAX = 5, noBots = true, coop = true;
export const shared = true; // the table is public; view(g, u) holds only what the witness alone may see
export const MODES = [['normal', 'Vừa: 5 giờ mỗi vòng'], ['easy', 'Dễ: 6 giờ mỗi vòng'], ['hard', 'Khó: 4 giờ mỗi vòng']];
export const RULES = [['live', 'Ngồi chung hoặc gọi video: thêm lá diễn bằng hành động', false]];
export const SECONDS = [180, 300, 480, 120], ROUNDS = 3, HAND = 8;
export const MAX_STROKES = 40, MAX_POINTS = 120, COLORS = ['#1b1b1f', '#c8322b', '#2558b8', '#2b8a4b', '#d08a1a'];
// A drawing travels as one short text, because database.rules.json takes at most 8000 characters per message: colour, then 4 characters a point.
const INK = 7000, two = (v) => v.toString(36).padStart(2, '0');
export function pack(strokes) {
  for (let keep = MAX_POINTS; ; keep = Math.floor(keep * 0.8)) { // too long: thin out every stroke evenly, both ends stay
    const ink = strokes.map(({ c, pts }) => c + (pts.length <= keep ? pts : Array.from({ length: keep }, (_, i) => pts[Math.round((i * (pts.length - 1)) / (keep - 1))])).map(([x, y]) => two(x) + two(y)).join('')).join(',');
    if (ink.length <= INK) return ink;
  }
}
export const unpack = (ink) => String(ink).split(',').map((s) => ({ c: Number(s[0]), pts: /^\d(?:[0-9a-z]{4})+$/.test(s) ? s.slice(1).match(/.{4}/g).map((p) => [parseInt(p.slice(0, 2), 36), parseInt(p.slice(2), 36)]) : [] }));
const HOURS = { easy: 6, normal: 5, hard: 4 }, WITNESS_SECONDS = 150;

// NC5: type says how the witness answers. need: what the detectives fill in when they ask.
const C = (key, cost, type, title, say, more = {}) => ({ key, cost, type, title, say, ...more });
export const CARDS = [
  C('scene', 2, 'draw', 'Phác họa hiện trường', 'Vẽ khung cảnh nơi xảy ra. Không vẽ người, không vẽ con vật.'),
  C('line', 1, 'draw', 'Một nét bút', 'Vẽ đúng một nét, không nhấc tay.', { max: 1 }),
  C('three', 2, 'draw', 'Ba nét vội', 'Vẽ một thứ có liên quan bằng tối đa ba nét.', { max: 3 }),
  C('free', 3, 'draw', 'Tranh tự do', 'Vẽ bất cứ điều gì giúp được cả nhóm.'),
  C('mood', 1, 'draw', 'Nét mặt', 'Vẽ khuôn mặt của một người trong chuyện, đúng lúc đó.'),
  C('blurt', 1, 'word', 'Buột miệng', 'Nói một từ gợi nhớ tới câu chuyện.'),
  C('noise', 1, 'word', 'Tiếng động', 'Ghi một tiếng động có thể nghe thấy lúc đó.'),
  C('smell', 1, 'word', 'Mùi trong gió', 'Ghi một mùi, một vị hoặc một cảm giác trên da.'),
  C('reverse', 1, 'word', 'Nói ngược', 'Ghi một từ trái ngược với một đáp án.'),
  C('object', 2, 'word', 'Vật có mặt', 'Ghi tên một vật có ở đó nhưng không phải là đáp án.'),
  C('about', 2, 'word', 'Hỏi đúng chỗ', 'Nói một từ về đúng mục mà nhóm đã chọn.', { need: 'cat' }),
  C('torn', 2, 'letters', 'Mẩu giấy rách', 'Chọn một mục. Máy cho cả nhóm thấy chữ đầu của mỗi tiếng.', { show: 'first' }),
  C('echo', 2, 'letters', 'Tiếng vọng', 'Chọn một mục. Máy cho cả nhóm thấy các nguyên âm.', { show: 'vowels' }),
  C('count', 1, 'auto', 'Đếm tiếng', 'Máy cho biết mỗi đáp án có mấy tiếng. Nhân chứng không cần làm gì.'),
  C('pocket', 1, 'pics', 'Đồ trong túi', 'Chọn 1 tới 3 hình có liên quan. Không chọn hình vẽ đúng đáp án.'),
  C('junk', 1, 'pics', 'Đồ bỏ đi', 'Chọn 1 tới 3 hình chắc chắn KHÔNG liên quan.'),
  C('ruler', 2, 'scale', 'Ba thước đo', 'Đặt ba con trỏ cho đúng với câu chuyện.', { ends: [['Tai nạn', 'Cố ý'], ['Buồn cười', 'Đáng sợ'], ['Xảy ra trong chớp mắt', 'Kéo dài nhiều ngày']] }),
  C('hour', 1, 'scale', 'Mấy giờ rồi', 'Đặt con trỏ vào lúc chuyện xảy ra.', { ends: [['Sáng sớm', 'Nửa đêm']] }),
  C('worth', 1, 'scale', 'To nhỏ, sang hèn', 'Đặt con trỏ cho vật quan trọng nhất trong chuyện.', { ends: [['Bé như hạt đậu', 'To như cái nhà'], ['Rẻ tiền', 'Quý giá']] }),
  C('yes', 1, 'yes', 'Có hay không', 'Trả lời câu hỏi của nhóm.', { need: 'text' }),
  C('yes2', 1, 'yes', 'Hỏi thẳng', 'Trả lời câu hỏi của nhóm.', { need: 'text' }),
  C('sieve', 2, 'sort', 'Sàng lọc', 'Đánh dấu những từ có liên quan trong danh sách của nhóm.', { need: 'list', max: 6 }),
  C('notebook', 3, 'sort', 'Lật sổ tay', 'Đánh dấu những từ có liên quan trong danh sách của nhóm.', { need: 'list', max: 10 }),
  C('thread', 1, 'link', 'Sợi chỉ đỏ', 'Chọn hai manh mối trên bảng cùng nói về một mục, rồi chỉ ra mục đó.'),
  C('body', 1, 'body', 'Chỉ lên người', 'Chạm vào chỗ trên cơ thể có liên quan nhất.'),
  C('sense', 1, 'pick', 'Giác quan', 'Chọn giác quan quan trọng nhất trong chuyện.', { options: ['Nhìn', 'Nghe', 'Ngửi', 'Nếm', 'Chạm'] }),
  C('bond', 1, 'pick', 'Quen hay lạ', 'Nhân vật chính và kẻ gây chuyện là gì của nhau?', { options: ['Người nhà', 'Hàng xóm', 'Làm chung', 'Đối thủ', 'Người lạ', 'Thủ phạm không phải người', 'Tự mình gây ra'] }),
  C('more', 3, 'more', 'Lục lại hiện trường', 'Mở thêm một vật chứng.'),
  C('mime', 2, 'act', 'Diễn câm', 'Diễn lại một đoạn trong 30 giây, không nói, không chỉ vào đồ vật đúng đáp án.', { live: true }),
  C('pose', 1, 'act', 'Đứng hình', 'Tạo một dáng rồi giữ yên 10 giây.', { live: true }),
];
export const card = (key) => CARDS.find((x) => x.key === key);
const PICS = '🐶🐱🐭🐻🐵🐔🐦🐴🐝🐍🐟🐘🥚🐾🍎🍄🌸🌿🍖🍚🍬🍲🌙⭐⚡❄🔥💧🎈🎁⚽🎵👀🧹🔔💰🗡📜🏠🔧🔦🚪🪨🔒🕯💤🛏🎩🩺👮'; // names in js/pics.js
export const PIC_KEYS = [...PICS];

const tiengs = (s) => String(s).toLowerCase().normalize('NFC').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const PLAIN = new Set(['con', 'cái', 'người', 'chú', 'đứa', 'một', 'pho', 'chiếc', 'sợi', 'cục', 'quá', 'xuống', 'không', 'muốn', 'nhau', 'thêm', 'khỏi', 'nhà', 'ngôi', 'khu']);
// NC6: typed clues may not contain any telling word of an answer. Drawings are left to the witness's honesty.
export const leaks = (g, text) => { const t = tiengs(text); return CASES[g.case].items.some((it) => tiengs(it.a).some((w) => !PLAIN.has(w) && t.includes(w))); };
const flat = (s) => ` ${fold(s).replace(/[^a-z0-9]+/g, ' ').trim()} `;
export const matches = (item, text) => !!text && item.ok.some((o) => flat(text).includes(flat(o))); // NC9
const clean = (s, n) => String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, n);

const items = (g) => CASES[g.case].items;
const team = (g) => g.seats.slice(1);
export const need = (n) => Math.floor(n / 2) + 1; // NC4: more than half of the detectives
export const goal = (n) => Math.ceil((n * 2 * 10) / 12); // NC12: 10 of 12 in the original, the same share for short cases

export function create(seats, opts, rng) {
  const skip = Array.isArray(opts?.skip) ? opts.skip : [], n = Number(opts?.caseNo), fresh = CASES.findIndex((_, i) => !skip.includes(i));
  const at = opts?.caseNo != null && opts.caseNo !== 'auto' && CASES[n] ? n : fresh < 0 ? Math.floor(rng() * CASES.length) : fresh;
  const deck = shuffle(CARDS.filter((x) => !x.live || opts?.rules?.live).map((x) => x.key), rng);
  const g = {
    seats: [...seats], case: at, hours: (HOURS[opts?.mode] ?? HOURS.normal) + (seats.length === 2 ? 1 : 0), phase: 'evidence', round: 0, time: 0, deck, hand: [], swap: [],
    votes: {}, asks: {}, now: null, clues: [], evidence: [], board: CASES[at].items.map(() => null), said: CASES[at].items.map(() => false), marks: null, score: null, n: 0,
  };
  g.hand = g.deck.splice(0, HAND);
  return g;
}

export const waitingOn = (g) => (g.phase === 'done' ? [] : ['evidence', 'answer', 'check', 'grade'].includes(g.phase) ? [g.seats[0]] : team(g));
export const roundClock = true;
export const clockKey = (g) => g.n;
export const clockSec = (g) => (['ask', 'final'].includes(g.phase) ? null : WITNESS_SECONDS); // null: the time chosen in the lobby
const go = (g, phase) => { Object.assign(g, { phase, votes: {}, asks: {}, n: g.n + 1 }); };

function openEvidence(g, i) {
  const list = CASES[g.case].ev;
  if (!list[i] || g.evidence.includes(i)) fail('Chọn một vật chứng chưa mở');
  g.evidence.push(i);
  return list[i];
}
function startRound(g, i) {
  const ev = openEvidence(g, i);
  g.hand = g.hand.filter((k) => !g.swap.includes(k)); // NC3
  const back = g.swap;
  g.hand.push(...g.deck.splice(0, HAND - g.hand.length));
  g.deck.push(...back);
  Object.assign(g, { swap: [], time: g.hours });
  go(g, 'ask');
  return `mở vật chứng: ${ev}`;
}
const endRound = (g) => go(g, g.round === ROUNDS - 1 ? 'final' : 'check');
const pinned = (g, more) => { g.clues.push({ card: g.now.key, q: g.now.q, round: g.round, ...more }); g.now = null; go(g, 'ask'); };

function playCard(g, key, q, rng) {
  const x = card(key);
  g.time -= x.cost;
  g.hand.splice(g.hand.indexOf(key), 1);
  g.deck.push(key);
  g.now = { key, q: q ?? null };
  if (x.type === 'pics') g.now.pics = shuffle(PIC_KEYS, rng).slice(0, 12);
  if (x.type === 'auto') pinned(g, { counts: items(g).map((it) => tiengs(it.a).length) });
  else go(g, 'answer');
}

// what the detectives must type before asking
function question(g, x, act) {
  if (!x.need) return null;
  if (x.need === 'cat') { const i = Number(act.q); if (!items(g)[i]) fail('Chọn một mục để hỏi'); return i; }
  if (x.need === 'text') { const t = clean(act.q, 120); if (t.length < 4) fail('Gõ câu hỏi trước'); return t; }
  const list = [...new Set(String(act.q ?? '').split(/[,\n;]/).map((s) => clean(s, 24)).filter(Boolean))].slice(0, x.max);
  if (list.length < 2) fail('Gõ ít nhất 2 từ, cách nhau bằng dấu phẩy');
  return list;
}

const ints = (a, n, lim) => (Array.isArray(a) ? [...new Set(a.map(Number))] : []).filter((i) => Number.isInteger(i) && i >= 0 && i < lim).slice(0, n);
const VOWEL = /[aeiouy]/;
const letters = (a, show) => a.toLowerCase().split(' ').map((w) => (show === 'first' ? w[0].toUpperCase() + ' _'.repeat(w.length - 1) : [...w.normalize('NFC')].map((ch) => (VOWEL.test(fold(ch)) ? ch : '_')).join(' '))).join('   ');

function answer(g, act) {
  const x = card(g.now.key), t = x.type;
  if (act.kind === 'pass') return pinned(g, { none: true });
  if (act.kind !== 'answer') fail('Trả lời lá đang hỏi');
  if (t === 'draw') {
    const s = act.ink != null ? unpack(act.ink) : Array.isArray(act.strokes) ? act.strokes : [];
    if (!s.length || s.length > (x.max ?? MAX_STROKES)) fail(x.max ? `Vẽ từ 1 tới ${x.max} nét` : 'Vẽ một hình trước');
    const strokes = s.map((k) => ({ c: COLORS[Number(k?.c)] ? Number(k.c) : 0, pts: Array.isArray(k?.pts) ? k.pts.slice(0, MAX_POINTS) : [] }));
    if (strokes.some((k) => !k.pts.length || k.pts.some((p) => !Array.isArray(p) || p.length !== 2 || p.some((v) => !Number.isInteger(v) || v < 0 || v > 1000)))) fail('Nét vẽ không hợp lệ');
    return pinned(g, { strokes });
  }
  if (t === 'word') {
    const w = clean(act.text, 24);
    if (!w) fail('Gõ một từ');
    if (w.split(' ').length > 2) fail('Chỉ một từ, tối đa hai tiếng');
    if (leaks(g, w)) fail('Từ này nằm trong đáp án, chọn từ khác');
    return pinned(g, { text: w });
  }
  if (t === 'letters') { const i = Number(act.cat); if (!items(g)[i]) fail('Chọn một mục'); return pinned(g, { cat: i, text: letters(items(g)[i].a, x.show) }); }
  if (t === 'pics') { const p = ints(act.list, 3, 12).map((i) => g.now.pics[i]); if (!p.length) fail('Chọn từ 1 tới 3 hình'); return pinned(g, { pics: p }); }
  if (t === 'scale') { const at = Array.isArray(act.at) ? act.at.map(Number) : []; if (at.length !== x.ends.length || at.some((v) => !(v >= 0 && v <= 10))) fail('Đặt đủ các con trỏ'); return pinned(g, { at: at.map(Math.round) }); }
  if (t === 'yes') { if (!['yes', 'no', 'na'].includes(act.say)) fail('Chọn một câu trả lời'); return pinned(g, { say: act.say }); }
  if (t === 'sort') return pinned(g, { hits: ints(act.list, 10, g.now.q.length) });
  if (t === 'link') { const p = ints(act.list, 2, g.clues.length), i = Number(act.cat); if (p.length !== 2 || !items(g)[i]) fail('Chọn hai manh mối và một mục'); return pinned(g, { link: p, cat: i }); }
  if (t === 'body') { const p = ints([act.x], 1, 101).concat(ints([act.y], 1, 201)); if (p.length !== 2) fail('Chạm vào hình người'); return pinned(g, { x: p[0], y: p[1] }); }
  if (t === 'pick') { if (!x.options[act.i]) fail('Chọn một ý'); return pinned(g, { i: Number(act.i) }); }
  if (t === 'more') return pinned(g, { ev: openEvidence(g, Number(act.i)) });
  return pinned(g, { acted: true });
}

function finish(g, marks) { g.marks = marks; g.score = marks.reduce((a, b) => a + b, 0); go(g, 'done'); }
const auto = (g, final) => items(g).map((it, i) => ((final ? matches(it, g.board[i]?.text) : g.said[i]) ? 2 : 0));
const readMarks = (g, act) => { const m = Array.isArray(act.marks) ? act.marks.map(Number) : []; if (m.length !== items(g).length || m.some((v) => ![0, 1, 2].includes(v))) fail('Chấm đủ các mục'); return m; };
const nextRound = (g, marks) => { g.marks = marks; g.round++; go(g, 'evidence'); };

export function apply(g, u, act, rng = Math.random) {
  if (g.phase === 'done') fail('Ván đã xong');
  const k = act?.kind, ok = (text = null) => ({ g, text });
  if (u === g.seats[0]) {
    if (g.phase === 'evidence' && k === 'evidence') return ok(startRound(g, Number(act.i)));
    if (g.phase === 'answer') { const t = card(g.now.key).title; answer(g, act); return ok(k === 'pass' ? `chịu, không trả lời được lá ${t}` : `đã trả lời lá ${t}`); }
    if (g.phase === 'check' && k === 'grade') {
      const m = readMarks(g, act), r = g.round + 1;
      nextRound(g, m);
      return ok(`chấm vòng ${r}: ${m.filter((x) => x === 2).length} đúng, ${m.filter((x) => x === 1).length} gần đúng`);
    }
    if (g.phase === 'grade' && k === 'grade') { finish(g, readMarks(g, act)); return ok('chấm xong lời giải cuối'); }
    fail('Nhân chứng chưa tới lúc trả lời');
  }
  if (k === 'guess') { // NC8: open at any moment except while the last answer is being graded
    const i = Number(act.cat), text = clean(act.text, 40);
    if (g.phase === 'grade' || !items(g)[i]) fail('Lời giải đã nộp');
    g.board[i] = text ? { u, text } : null;
    if (matches(items(g)[i], text)) g.said[i] = true;
    if (items(g).every((it, j) => matches(it, g.board[j]?.text))) { finish(g, items(g).map(() => 2)); return ok('ghi đúng mọi mục!'); } // NC11
    return ok(text ? `ghi ${items(g)[i].cat}: ${text}` : null);
  }
  if (g.phase === 'evidence' && k === 'swap' && g.round) {
    if (!g.hand.includes(act.card)) fail('Lá này không còn trên bàn');
    g.swap = g.swap.includes(act.card) ? g.swap.filter((c) => c !== act.card) : [...g.swap, act.card];
    return ok();
  }
  if (k !== 'vote' || !['ask', 'final'].includes(g.phase)) fail('Chưa tới lượt nhóm điều tra');
  const key = act.card;
  if (key !== 'stop') {
    const x = card(key);
    if (g.phase !== 'ask' || !x || !g.hand.includes(key)) fail('Lá này không có trên bàn');
    if (x.cost > g.time) fail('Không đủ giờ cho lá này');
    if (x.type === 'link' && g.clues.length < 2) fail('Cần có ít nhất hai manh mối trên bảng');
    if (!Object.values(g.votes).includes(key) || g.votes[u] === key) g.asks[key] = question(g, x, act);
  }
  g.votes[u] = key;
  if (Object.values(g.votes).filter((v) => v === key).length < need(team(g).length)) return ok(key === 'stop' ? null : `muốn dùng lá ${card(key).title}`);
  if (key === 'stop') { if (g.phase === 'final') { go(g, 'grade'); return ok('nộp lời giải cuối'); } endRound(g); return ok('khép lại vòng này'); }
  playCard(g, key, g.asks[key], rng);
  return ok(`chốt dùng lá ${card(key).title}`);
}

export function timeout(g, rng = Math.random) { // NC14
  if (g.phase === 'evidence') { const left = CASES[g.case].ev.map((_, i) => i).filter((i) => !g.evidence.includes(i)); return { g, text: startRound(g, left[Math.floor(rng() * left.length)]) }; }
  if (g.phase === 'answer') pinned(g, { none: true });
  else if (g.phase === 'ask') endRound(g);
  else if (g.phase === 'check') nextRound(g, auto(g, false));
  else if (g.phase === 'final') go(g, 'grade');
  else finish(g, auto(g, true));
  return { g, text: 'hết giờ' };
}

export function end(g) {
  if (g.phase !== 'done') return null;
  const max = items(g).length * 2, win = g.score >= goal(items(g).length);
  return { winners: win ? [...g.seats] : [], losers: win ? [] : [...g.seats], text: win ? `Phá án thành công: ${g.score}/${max} điểm` : `Chưa phá được án: ${g.score}/${max} điểm, cần ${goal(items(g).length)}` };
}

export function view(g, u) {
  const k = CASES[g.case], over = g.phase === 'done';
  if (u) return u !== g.seats[0] || over ? { role: u === g.seats[0] ? 'witness' : 'team' } : { role: 'witness', story: k.story, answers: k.items.map((it) => it.a), ev: k.ev, auto: auto(g, g.phase === 'grade') };
  return {
    case: g.case, name: k.name, level: k.level, intro: k.intro, items: k.items.map((it) => ({ cat: it.cat, hint: it.hint })), witness: g.seats[0], phase: g.phase, round: g.round, rounds: ROUNDS, time: g.time, hours: g.hours,
    hand: g.hand, swap: g.swap, votes: g.votes, asks: g.asks, need: need(team(g).length), now: g.now, clues: g.clues, evidence: g.evidence.map((i) => ({ i, text: k.ev[i] })), board: g.board, marks: g.marks, goal: goal(k.items.length), score: g.score, n: g.n,
    story: over ? k.story : null, answers: over ? k.items.map((it) => it.a) : null,
  };
}
