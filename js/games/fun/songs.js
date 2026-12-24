// Đoán bài hát, BH1-BH7 in docs/fun-rules.md. A DJ plays or hums a song outside the site and types the answer; the others type guesses.
// The site never holds music or lyrics: a clue is one short line the DJ types, dropped with the room.
import { fail, topOf } from './util.js';
import { norm } from './rebus.js';

export const id = 'songs', name = 'Đoán bài hát', MIN = 2, MAX = 16, noBots = true;
export const MODES = [['turns', 'Xoay vòng làm DJ (từ 3 người)'], ['host', 'Chủ phòng làm DJ cả ván']];
export const QUESTIONS = [5, 10, 15, 20], SECONDS = [60, 90, 120], MAX_TEXT = 60;
export const TYPES = { title: 'Tên bài hát', singer: 'Tên ca sĩ', blank: 'Từ còn thiếu trong câu hát' };
const EXTRA = [5, 3, 1], ASK_SECONDS = 90;
export const roundClock = true, hint = true;
export const clockKey = (g) => `${g.at}${g.q ? 'g' : 'w'}`;
export const clockSec = (g) => (g.q ? null : ASK_SECONDS); // BH6: null means the time chosen in the lobby

const done = (g) => g.at >= g.total;
const dj = (g) => (g.mode === 'host' ? g.host : g.seats[g.at % g.seats.length]);
const clean = (s) => String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
const guessers = (g) => g.seats.filter((u) => u !== dj(g));

export function create(seats, opts) {
  const mode = opts?.mode === 'host' ? 'host' : 'turns';
  if (mode === 'turns' && seats.length < 3) fail('Xoay vòng làm DJ cần từ 3 người');
  const host = seats.includes(opts?.host) ? opts.host : seats[0];
  return {
    seats: [...seats], mode, host, at: 0, total: QUESTIONS.includes(Number(opts?.rounds)) ? Number(opts.rounds) : 10, q: null, got: [], quit: [], misses: [], tries: {}, hinted: false, last: null,
    scores: Object.fromEntries(seats.filter((u) => mode === 'turns' || u !== host).map((u) => [u, 0])),
  };
}
export const waitingOn = (g) => (done(g) ? [] : g.q ? guessers(g).filter((u) => !g.got.includes(u) && !g.quit.includes(u)) : [dj(g)]);

function close(g) {
  if (g.mode === 'turns' && g.got.length && g.got.length < guessers(g).length) g.scores[dj(g)] += 5; // BH5
  g.last = g.q && { ...g.q, dj: dj(g), got: g.got };
  Object.assign(g, { at: g.at + 1, q: null, got: [], quit: [], misses: [], tries: {}, hinted: false });
}
function hit(g, u) { g.scores[u] += 10 + (EXTRA[g.got.length] ?? 0); g.got.push(u); }

function ask(g, act) {
  const answer = clean(act.answer), clue = clean(act.clue), a = norm(answer);
  if (!Object.hasOwn(TYPES, act.type)) fail('Chọn loại câu hỏi');
  if (!a || answer.length > MAX_TEXT) fail(`Gõ đáp án, tối đa ${MAX_TEXT} chữ cái`);
  if (clue.length > MAX_TEXT) fail(`Gợi ý tối đa ${MAX_TEXT} chữ cái`);
  if (act.type === 'blank' && !clue) fail('Gõ câu có chỗ trống vào ô gợi ý');
  if (` ${norm(clue)} `.includes(` ${a} `)) fail('Gợi ý đang chứa đáp án');
  Object.assign(g, { q: { type: act.type, answer, clue }, hinted: false });
}

export function apply(g, u, act) {
  if (done(g)) fail('Ván đã xong');
  const k = act?.kind;
  let text = null;
  if (u === dj(g)) {
    if (k === 'skip') { const a = g.q?.answer; close(g); return { g, text: a ? `dừng câu này, đáp án: ${a}` : 'bỏ lượt làm DJ' }; }
    if (k === 'ask' && !g.q) { ask(g, act); return { g, text: 'đã ra đề, nghe nhạc và đoán!' }; }
    if (k !== 'accept' || !g.q) fail('DJ không đoán');
    if (g.got.includes(act.u) || !g.misses.some((m) => m.u === act.u)) fail('Người này chưa có câu đoán để tính');
    hit(g, act.u);
    text = `tính đúng cho {${act.u}}.`;
  } else {
    if (!g.q || g.got.includes(u) || g.quit.includes(u)) fail('Chưa tới lúc đoán');
    if (k === 'quit') g.quit.push(u);
    else if (k !== 'try') fail('Không hiểu thao tác này');
    else {
      const t = clean(act.text).slice(0, MAX_TEXT);
      if (!norm(t)) fail('Gõ câu bạn đoán');
      if (norm(t) === norm(g.q.answer)) { hit(g, u); text = 'đoán đúng!'; } else { g.tries[u] = (g.tries[u] ?? 0) + 1; g.misses = [...g.misses, { u, text: t }].slice(-20); }
    }
  }
  if (!waitingOn(g).length) { const a = g.q.answer; close(g); text = `${text ?? 'chịu.'} Đáp án: ${a}`; }
  return { g, text };
}

export function timeout(g) {
  const by = dj(g), a = g.q?.answer;
  close(g);
  return { g, by, text: a ? `hết giờ, đáp án: ${a}` : 'hết giờ ra đề' };
}

export function end(g) {
  if (!done(g)) return null;
  const winners = topOf(g.scores), none = !g.scores[winners[0]];
  return { winners: none ? [] : winners, losers: none ? [] : Object.keys(g.scores).filter((u) => !winners.includes(u)), text: none ? 'Không ai đoán được bài nào' : `${g.scores[winners[0]]} điểm` };
}

export function view(g, u) {
  const live = !done(g), isDj = live && u === dj(g), words = g.q?.answer.split(' ') ?? [];
  return {
    at: g.at, total: g.total, mode: g.mode, dj: live ? dj(g) : null, scores: g.scores, got: g.got, quit: g.quit, tries: g.tries[u] ?? 0, last: g.last,
    q: g.q && { type: g.q.type, clue: g.q.clue, sizes: words.map((w) => [...w].length), first: g.hinted ? words.map((w) => [...w][0]) : null },
    answer: isDj ? g.q?.answer ?? null : null, misses: isDj ? g.misses.filter((m) => !g.got.includes(m.u)) : null,
  };
}
