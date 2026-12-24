// Chuyền bom, CB1-CB6 in docs/fun-rules.md. The fuse is hidden: the host times it with g.boomAt.
import { now as roomNow } from '../../clock.js';
import { TOPICS } from './content.js';
import { fail, pick } from './util.js';

export const id = 'bomb', name = 'Chuyền bom', MIN = 3, MAX = 16;
export const MODES = [['topic', 'Theo chủ đề'], ['chain', 'Nối từ']];
export const hidden = true; // the clock is the bomb, nobody sees it
export const FUSE = [20000, 60000]; // CB1 (mình tự quyết)

export const norm = (s) => String(s ?? '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
export const syllables = (s) => norm(s).split(' ').filter(Boolean);

export function create(seats, opts, rng) {
  const fuse = FUSE[0] + Math.floor(rng() * (FUSE[1] - FUSE[0]));
  return {
    seats: [...seats], mode: opts.mode === 'chain' ? 'chain' : 'topic', topic: pick(Object.keys(TOPICS), rng),
    holder: Math.floor(rng() * seats.length), words: [], votes: [], boomAt: (opts.now ?? roomNow()) + fuse, boom: false,
  };
}
export const waitingOn = (g) => (g.boom ? [] : [g.seats[g.holder]]);
const live = (g) => g.words.filter((w) => !w.struck);
// Chain mode: the syllable the next word has to start with.
export const need = (g) => (g.mode === 'chain' && live(g).length ? syllables(live(g).at(-1).w).at(-1) : null);

export function apply(g, u, act) {
  if (g.boom) fail('Bom đã nổ');
  if (act?.kind === 'veto') { // CB5
    const last = g.words.at(-1);
    if (!last || last.struck || last.u === u || g.votes.includes(u)) fail('Không bỏ phiếu được lúc này');
    g.votes.push(u);
    if (g.votes.length * 2 <= g.seats.length - 1) return { g, text: 'thấy từ vừa rồi không hợp lệ' };
    last.struck = true;
    g.votes = [];
    g.holder = g.seats.indexOf(last.u);
    return { g, text: `cả nhóm gạch từ "${last.w}", bom quay về người vừa nói` };
  }
  if (u !== g.seats[g.holder]) fail('Bạn không cầm bom');
  const w = norm(act?.text);
  if (act?.kind !== 'word' || !w || w.length > 30) fail('Gõ một từ ngắn');
  if (g.words.some((x) => x.w === w)) fail('Từ này đã có người nói'); // CB2
  if (g.mode === 'chain') { // CB4
    if (syllables(w).length < 2) fail('Từ phải có ít nhất 2 tiếng');
    if (need(g) && syllables(w)[0] !== need(g)) fail(`Từ phải bắt đầu bằng "${need(g)}"`);
  }
  g.words.push({ u, w });
  g.votes = [];
  g.holder = (g.holder + 1) % g.seats.length;
  return { g, text: `"${w}"` };
}

export function timeout(g) { // CB6
  g.boom = true;
  return { g, text: 'Bùm! Bom nổ' };
}

export function end(g) {
  if (!g.boom) return null;
  const loser = g.seats[g.holder];
  return { winners: g.seats.filter((u) => u !== loser), losers: [loser], text: 'Bom nổ' };
}

export const view = (g) => ({
  mode: g.mode, topic: g.topic, holder: g.seats[g.holder], words: g.words.slice(-12), used: g.words.map((w) => w.w), votes: g.votes.length,
  votesNeed: Math.floor((g.seats.length - 1) / 2) + 1, voted: g.votes, need: need(g), boom: g.boom,
});
