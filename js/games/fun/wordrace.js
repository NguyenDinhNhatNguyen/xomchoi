// Shared by Xếp chữ and Nhìn hình đoán chữ, CH1-CH6 in docs/fun-rules.md: everyone solves the same puzzle at once.
import { fail, topOf } from './util.js';

export const QUESTIONS = [5, 10, 15, 20], SECONDS = [45, 60, 90, 120];
const EXTRA = [5, 3, 1]; // CH2
const RULES = [['endless', 'Không giới hạn câu, chủ phòng bấm kết thúc', false]]; // KG2
const isBot = (u) => String(u).startsWith('bot_');

// build(opts, rng) -> puzzles with .answer; right(q, act) checks one try; shown(q, g) is what players may see; key(q) helps bots.
export function makeRace({ build, right, shown, key }) {
  const done = (g) => g.stopped || g.at >= g.qs.length;
  const waitingOn = (g) => {
    if (done(g)) return [];
    const left = g.seats.filter((u) => !g.got.includes(u) && !g.quit.includes(u));
    return g.seats.some((u) => !isBot(u)) && left.every(isBot) ? [] : left; // CH3
  };
  function close(g, rng) {
    g.last = { ...shown(g.qs[g.at], g), answer: g.qs[g.at].answer, got: g.got };
    Object.assign(g, { at: g.at + 1, got: [], quit: [], tries: {}, hinted: false });
    if (g.more && g.at >= g.qs.length) Object.assign(g, { qs: build(g.more, rng), before: g.before + g.at, at: 0 }); // KG2
  }
  const answer = (g) => `Đáp án: ${g.last.answer}`;
  return {
    roundClock: true, realtime: true, clockKey: (g) => g.before + g.at, RULES, QUESTIONS, SECONDS, waitingOn,
    create(seats, opts, rng) {
      const more = opts?.rules?.endless ? { mode: opts.mode ?? null, questions: opts.questions ?? [] } : null;
      const n = more ? Infinity : QUESTIONS.includes(Number(opts?.rounds)) ? Number(opts.rounds) : 10;
      return { seats: [...seats], qs: build(opts ?? {}, rng).slice(0, n), more, before: 0, at: 0, got: [], quit: [], tries: {}, hinted: false, last: null, scores: Object.fromEntries(seats.map((u) => [u, 0])) };
    },
    stop(g) { g.stopped = true; },
    apply(g, u, act, rng) {
      if (done(g) || g.got.includes(u) || g.quit.includes(u)) fail('Bạn đã xong câu này');
      let text = null;
      if (act?.kind === 'quit') g.quit.push(u);
      else if (act?.kind !== 'try') fail('Không hiểu thao tác này');
      else if (right(g.qs[g.at], act)) { g.scores[u] += 10 + (EXTRA[g.got.length] ?? 0); g.got.push(u); text = 'giải đúng!'; } else g.tries[u] = (g.tries[u] ?? 0) + 1;
      if (!waitingOn(g).length) { close(g, rng); text = `${text ?? 'chịu.'} ${answer(g)}`; }
      return { g, text };
    },
    timeout(g, rng) { close(g, rng); return { g, text: `hết giờ. ${answer(g)}` }; },
    end(g) {
      if (!done(g)) return null;
      const winners = topOf(g.scores), none = !g.scores[winners[0]];
      return { winners: none ? [] : winners, losers: none ? [] : g.seats.filter((u) => !winners.includes(u)), text: none ? 'Không ai giải được câu nào' : `${g.scores[winners[0]]} điểm` };
    },
    view(g, u) {
      const q = g.qs[g.at];
      return { at: g.before + g.at, total: g.more ? null : g.qs.length, q: q ? shown(q, g) : null, got: g.got, quit: g.quit, tries: g.tries[u] ?? 0, scores: g.scores, last: g.last, key: q && isBot(u) ? key(q) : null };
    },
  };
}
