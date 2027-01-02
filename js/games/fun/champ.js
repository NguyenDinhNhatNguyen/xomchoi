// Nhân vật đấu giải, NV1-NV11 in docs/fun-rules.md. Draw and name a fighter, then the room votes on every bout.
import { fail, shuffle, topOf } from './util.js';
import { INK, OK } from './relay.js';

export const id = 'champ', name = 'Nhân vật đấu giải', MIN = 3, MAX = 10, noBots = true;
export const shared = true; // the table is public; view(g, u) holds only this player's own task
export const MODES = [['duel', 'Thách đấu giấu danh hiệu'], ['cup', 'Đấu loại tới chung kết']];
export const RULES = [['two', 'Chơi 2 vòng, cộng điểm cả hai vòng', false]];
export const SECONDS = [90, 60, 120, 180], START_SEC = 90; // START_SEC: what the lobby shows first
export const NAME = 28, VOTE = 30, SHOW = 9, POINT = 10, WIN = 20, CUP = 50;
export const roundClock = true;
export const clockKey = (g) => `${g.phase}.${g.n}`;
export const clockSec = (g) => ({ vote: VOTE, show: SHOW })[g.phase] ?? null; // null: the drawing time chosen in the lobby

export const TITLES = ['Vua ngủ nướng', 'Trùm trả giá ngoài chợ', 'Nữ hoàng karaoke lạc giọng', 'Thánh ăn vụng', 'Cao thủ trốn rửa chén', 'Người lái xe máy liều nhất xóm', 'Bậc thầy nói dối mẹ', 'Siêu anh hùng lười nhất', 'Kẻ thù của muỗi', 'Vô địch ăn cay',
  'Hàng xóm ồn ào nhất', 'Ông hoàng nhảy đầm', 'Thần giữ của', 'Đầu bếp nấu dở nhất', 'Người yêu mèo số một', 'Trùm quên đồ', 'Vệ sĩ nhát gan nhất', 'Phù thủy học kém nhất lớp', 'Vua selfie', 'Kẻ trộm vụng về nhất',
  'Thầy bói nói trật nhất', 'Chúa tể phòng tắm', 'Quán quân trốn tìm', 'Người dễ khóc nhất', 'Cướp biển say sóng', 'Ma hiền nhất nghĩa địa', 'Vua đi trễ', 'Tay câu cá nói dóc nhất', 'Người mặc đồ kỳ quặc nhất', 'Bảo mẫu đáng sợ nhất',
  'Vô địch ngáy to', 'Cầu thủ hay té nhất', 'Trùm ăn buffet', 'Người ngoài hành tinh lạc đường', 'Robot hay dỗi', 'Ông chủ keo kiệt nhất', 'Nhà khoa học điên nhất', 'Ninja ồn ào nhất', 'Kẻ nghiện trà sữa', 'Thánh lầy của lớp',
  'Người sợ ma nhất', 'Vua cắt tóc hỏng', 'Khách du lịch phiền nhất', 'Trùm mượn tiền không trả', 'Shipper nhanh nhất vũ trụ', 'Bác sĩ đáng ngờ nhất', 'Hiệp sĩ đi ngựa gỗ', 'Nhà thơ sến nhất', 'Vận động viên thở dốc nhất', 'Chuyên gia phá đồ',
  'Người tuyết thích tắm nắng', 'Khủng long đáng yêu nhất', 'Vua kể chuyện cười nhạt', 'Người trông trẻ con khó tính nhất', 'Thần may mắn hậu đậu', 'Ca sĩ tự tin nhất', 'Kẻ nghiện ngủ trưa', 'Trọng tài thiên vị nhất', 'Quái vật sợ tắm', 'Người giữ bí mật dở nhất'];

const clean = (t) => String(t ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, NAME);
const go = (g, phase) => { g.phase = phase; g.n++; };
const nextTitle = (g, rng) => { if (!g.titles.length) g.titles = shuffle(TITLES, rng); return g.titles.pop(); };

function newRound(g, rng) { // NV2
  g.round++; g.step = 0; g.order = shuffle(g.seats, rng); g.made = [{}, {}]; g.bout = null;
  g.task = g.cup ? null : Object.fromEntries(g.seats.map((u) => [u, nextTitle(g, rng)]));
  go(g, 'make');
}

export function create(seats, opts, rng = Math.random) {
  const own = [...new Set((opts?.questions ?? []).map((t) => String(t).trim().slice(0, 60)).filter(Boolean))], zero = () => Object.fromEntries(seats.map((u) => [u, 0]));
  const g = { seats: [...seats], cup: opts?.mode === 'cup', rounds: opts?.rules?.two ? 2 : 1, round: 0, n: 0, titles: [...shuffle(TITLES.filter((t) => !own.includes(t)), rng), ...shuffle(own, rng)], scores: zero(), cups: zero(), past: [], winners: null }; // own titles come off the end first
  newRound(g, rng);
  return g;
}

const before = (g, u) => g.order[(g.order.indexOf(u) + g.order.length - 1) % g.order.length]; // NV3: whose champion u has to beat
const fighters = (g) => [g.bout.a.u, g.bout.b.u];
const voters = (g) => g.seats.filter((u) => !fighters(g).includes(u));
export const waitingOn = (g) => (g.phase === 'make' ? g.seats.filter((u) => !g.made[g.step][u]) : g.phase === 'vote' ? voters(g).filter((u) => !g.votes[u]) : []);

function startBout(g, rng) {
  const f = (u, step) => ({ u, ...g.made[step][u] });
  if (g.cup) {
    if (g.alive.length > 1 && g.pair + 1 >= g.alive.length) { // NV6: the next stage; whoever had the bye fights first
      const bye = g.alive.length % 2 ? [g.alive.at(-1)] : [];
      g.alive = [...bye, ...g.through]; g.through = []; g.pair = 0;
    }
    if (g.alive.length === 1) { g.cups[g.alive[0]]++; g.scores[g.alive[0]] += CUP; return endRound(g, rng); }
    g.bout = { title: nextTitle(g, rng), left: g.alive.length, a: f(g.alive[g.pair], 0), b: f(g.alive[g.pair + 1], 0) };
  } else {
    if (g.pair >= g.order.length) return endRound(g, rng);
    const u = g.order[g.pair], v = g.order[(g.pair + 1) % g.order.length];
    g.bout = { title: g.task[u], left: null, a: f(u, 0), b: f(v, 1) };
  }
  g.votes = {}; g.verdict = null;
  go(g, 'vote');
  if (!g.bout.a.ink || !g.bout.b.ink) settle(g, rng); // NV8: nothing to choose between
}

function settle(g, rng) { // NV5
  const { a, b } = g.bout, n = (k) => Object.values(g.votes).filter((x) => x === k).length, blank = !a.ink || !b.ink;
  const pts = { a: n('a') * POINT, b: n('b') * POINT };
  let win = blank ? (a.ink ? 'a' : b.ink ? 'b' : null) : pts.a > pts.b ? 'a' : pts.b > pts.a ? 'b' : null, coin = false;
  if (!win && g.cup) { win = rng() < 0.5 ? 'a' : 'b'; coin = true; } else if (!win && !blank) { pts.a += WIN / 2; pts.b += WIN / 2; }
  if (win && !coin) pts[win] += WIN;
  g.scores[a.u] += pts.a; g.scores[b.u] += pts.b;
  if (g.cup) g.through.push(g.bout[win].u);
  g.verdict = { win, coin, blank, pts, votes: g.votes };
  g.past.push({ round: g.round, title: g.bout.title, left: g.bout.left, a, b, win, pts });
  go(g, 'show');
}

function endRound(g, rng) {
  if (g.round < g.rounds) return newRound(g, rng);
  g.winners = topOf(Object.fromEntries(g.seats.map((u) => [u, g.cups[u] * 1e5 + g.scores[u]]))); // NV7
  g.bout = null;
  go(g, 'done');
}

function madeAll(g, rng) {
  if (!g.cup && !g.step) { g.step = 1; return go(g, 'make'); }
  g.pair = 0; g.alive = [...g.order]; g.through = [];
  startBout(g, rng);
}

export function apply(g, u, act, rng = Math.random) {
  if (act?.n !== g.n) fail('Lượt này đã qua');
  if (g.phase === 'make') {
    if (act.kind !== 'put' || typeof act.ink !== 'string' || act.ink.length > INK || !OK.test(act.ink)) fail('Hãy vẽ ít nhất một nét');
    g.made[g.step][u] = { ink: act.ink, name: clean(act.name) || 'Nhân vật không tên' };
    if (!waitingOn(g).length) madeAll(g, rng);
    return { g, text: null };
  }
  if (g.phase !== 'vote' || act.kind !== 'vote' || !['a', 'b'].includes(act.to)) fail('Chưa tới lúc bầu');
  if (!voters(g).includes(u)) fail('Bạn đang đấu nên không được bầu'); // NV4
  g.votes[u] = act.to;
  if (!waitingOn(g).length) settle(g, rng);
  return { g, text: null };
}

export function timeout(g, rng = Math.random) { // NV8
  if (g.phase === 'make') { for (const u of waitingOn(g)) g.made[g.step][u] = { ink: '', name: 'Bỏ trống' }; madeAll(g, rng); } else if (g.phase === 'vote') settle(g, rng); else { g.pair += g.cup ? 2 : 1; startBout(g, rng); }
  return { g, text: null };
}

export const end = (g) => (g.phase === 'done' ? { winners: g.winners, losers: g.seats.filter((u) => !g.winners.includes(u)), text: g.cup ? `${g.rounds > 1 ? 'Nhiều cúp nhất' : 'Vô địch giải đấu'}, ${g.scores[g.winners[0]]} điểm` : `${g.scores[g.winners[0]]} điểm` } : null);

export function view(g, u) {
  if (u != null) return g.phase !== 'make' ? {} : g.step ? { see: g.made[0][before(g, u)] } : { title: g.task?.[u] ?? null };
  const base = { cup: g.cup, phase: g.phase, n: g.n, step: g.step, round: g.round, rounds: g.rounds, seats: g.seats, scores: g.scores, cups: g.cups };
  if (g.phase === 'make') return { ...base, done: Object.keys(g.made[g.step]) };
  if (g.phase === 'done') return { ...base, past: g.past };
  const side = (s) => (g.phase === 'show' ? s : { ink: s.ink, name: s.name }); // NV4: whose drawing it is stays hidden until the votes are in
  return { ...base, done: Object.keys(g.votes), voters: voters(g), bout: { title: g.bout.title, left: g.bout.left, a: side(g.bout.a), b: side(g.bout.b) }, verdict: g.phase === 'show' ? g.verdict : null };
}
