// Họa sĩ giả danh, HS1-HS12 in docs/fun-rules.md. One picture, one stroke each; one painter does not know the word.
import { fail, shuffle, fold } from './util.js';
import { DRAW_THEMES, DRAW_PAIRS } from './wordbank.js';
import { parsePairs } from '../liar/liar.js';
import { INK, OK, unpack } from './relay.js';

export const id = 'fakeart', name = 'Họa sĩ giả danh', MIN = 3, MAX = 10, noBots = true;
export const MODES = [['2', 'Tranh chung, mỗi người 2 nét'], ['3', 'Tranh chung, mỗi người 3 nét'], ['1', 'Tranh chung, mỗi người 1 nét'], ['pair', 'Mỗi người một tranh, gián điệp nhận từ khác']];
export const SECONDS = [30, 20, 45, 60, 90, 120], VOTE = 90, GUESS = 40;
export const roundClock = true;
export const clockKey = (g) => `${g.phase}.${g.strokes.length + g.skipped}`;
export const clockSec = (g) => ({ vote: VOTE, guess: GUESS })[g.phase] ?? null;
const THEME = { animal: 'Con vật', food: 'Đồ ăn', thing: 'Đồ vật', nature: 'Thiên nhiên, nơi chốn', move: 'Xe cộ', who: 'Người, nhân vật' };

function createPair(seats, opts, rng) { // HS10: nobody is told which of the two words is the odd one
  const own = parsePairs((opts?.questions ?? []).join('\n')).filter(([a, b]) => fold(a) !== fold(b)), bank = own.length ? own : DRAW_PAIRS;
  const [word, other] = shuffle(bank[Math.floor(rng() * bank.length)], rng);
  return { pair: true, seats: [...seats], order: shuffle(seats, rng), theme: null, word, other, fake: seats[Math.floor(rng() * seats.length)], loops: 0, strokes: [], skipped: 0, sheets: {}, phase: 'sheet', votes: {}, accused: null, guess: null, winners: null };
}

export function create(seats, opts, rng = Math.random) {
  if (opts?.mode === 'pair') return createPair(seats, opts, rng);
  const own = [...new Set((opts?.questions ?? []).flatMap((l) => l.split(',')).map((w) => w.normalize('NFC').replace(/\s+/g, ' ').trim()).filter((w) => fold(w) && w.length <= 40))];
  const keys = Object.keys(DRAW_THEMES), key = keys[Math.floor(rng() * keys.length)], bank = own.length ? own : DRAW_THEMES[key];
  return { seats: [...seats], order: shuffle(seats, rng), theme: own.length ? 'Từ của nhóm' : THEME[key], word: bank[Math.floor(rng() * bank.length)], fake: seats[Math.floor(rng() * seats.length)], loops: Number(opts?.mode) || 2, strokes: [], skipped: 0, phase: 'draw', votes: {}, accused: null, guess: null, winners: null };
}

const turns = (g) => g.strokes.length + g.skipped;
const drawer = (g) => g.order[turns(g) % g.order.length];
export const waitingOn = (g) => (g.phase === 'sheet' ? g.seats.filter((u) => g.sheets[u] == null) : g.phase === 'draw' ? [drawer(g)] : g.phase === 'vote' ? g.seats.filter((u) => !g.votes[u]) : g.phase === 'guess' ? [g.fake] : []);

function moveOn(g) { if (turns(g) >= g.order.length * g.loops) g.phase = 'vote'; }
function finish(g, fakeWins) { g.winners = fakeWins ? [g.fake] : g.seats.filter((u) => u !== g.fake); g.phase = 'done'; }
function count(g) { // HS6: only a clear majority of votes points at someone
  const n = Object.fromEntries(g.seats.map((u) => [u, 0]));
  for (const t of Object.values(g.votes)) if (t in n) n[t]++;
  const best = Math.max(...Object.values(n)), top = g.seats.filter((u) => n[u] === best);
  g.accused = best > 0 && top.length === 1 ? top[0] : null;
  if (g.accused !== g.fake) finish(g, true); else if (g.pair) finish(g, false); else g.phase = 'guess';
}

export function apply(g, u, act) {
  if (g.phase === 'done') fail('Ván đã xong');
  if (g.phase === 'sheet') { // HS11: everyone at once, and again while others still draw
    if (act?.kind !== 'sheet' || typeof act.ink !== 'string' || act.ink.length > INK || !OK.test(act.ink)) fail('Hãy vẽ ít nhất một nét');
    g.sheets[u] = act.ink;
    if (!waitingOn(g).length) g.phase = 'vote';
    return { g, text: null };
  }
  if (!waitingOn(g).includes(u)) fail('Chưa tới lượt bạn');
  if (g.phase === 'draw') {
    if (act?.kind !== 'stroke' || act.n !== turns(g)) fail('Lượt này đã qua');
    if (typeof act.ink !== 'string' || act.ink.length > INK || !OK.test(act.ink) || unpack(act.ink).length !== 1) fail('Mỗi lượt vẽ đúng một nét');
    g.strokes.push({ u, ink: act.ink });
    moveOn(g);
    return { g, text: null };
  }
  if (g.phase === 'vote') {
    if (act?.kind !== 'vote' || !g.seats.includes(act.to) || act.to === u) fail('Chọn một người khác');
    g.votes[u] = act.to;
    if (!waitingOn(g).length) count(g);
    return { g, text: null };
  }
  const text = String(act?.text ?? '').trim().slice(0, 40);
  if (act?.kind !== 'guess' || !text) fail('Gõ từ bạn đoán');
  g.guess = text;
  finish(g, fold(text) === fold(g.word)); // HS7
  return { g, text: null };
}

export function timeout(g) { // HS8
  if (g.phase === 'sheet') { for (const u of waitingOn(g)) g.sheets[u] = ''; g.phase = 'vote'; } else if (g.phase === 'draw') { g.skipped++; moveOn(g); } else if (g.phase === 'vote') count(g); else finish(g, false);
  return { g, text: null };
}

export function end(g) {
  if (g.phase !== 'done') return null;
  const losers = g.seats.filter((u) => !g.winners.includes(u));
  if (g.pair) return { winners: g.winners, losers, text: `Gián điệp ${g.accused === g.fake ? 'bị bắt' : 'lọt qua cuộc bầu'}. Từ chung: ${g.word}. Từ của gián điệp: ${g.other}` };
  const how = g.accused === g.fake ? (g.winners[0] === g.fake ? 'bị bắt nhưng đoán trúng từ' : 'bị bắt và không đoán ra từ') : 'lọt qua cuộc bầu';
  return { winners: g.winners, losers, text: `Họa sĩ giả danh ${how}. Từ là: ${g.word}` };
}

export function view(g, u) {
  const over = g.phase === 'done';
  if (g.pair) return {
    pair: true, phase: g.phase, order: g.order, strokes: [], n: 0, done: g.phase === 'sheet' ? Object.keys(g.sheets) : Object.keys(g.votes), sheets: g.phase === 'sheet' ? null : g.sheets,
    votes: over ? g.votes : null, accused: g.accused, word: u == null ? null : u === g.fake ? g.other : g.word, fake: over ? g.fake : null, vote: (u && g.votes[u]) || null,
  };
  const isFake = u != null && u === g.fake;
  return {
    phase: g.phase, theme: g.theme, order: g.order, strokes: g.strokes, n: turns(g), total: g.order.length * g.loops, drawer: g.phase === 'draw' ? drawer(g) : null,
    done: Object.keys(g.votes), votes: g.phase === 'vote' || g.phase === 'draw' ? null : g.votes, accused: g.accused, guess: g.guess,
    isFake, word: over || (u != null && !isFake) ? g.word : null, fake: over || g.phase === 'guess' ? g.fake : null, vote: (u && g.votes[u]) || null,
  };
}
