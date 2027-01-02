// Ai là gián điệp (was Kẻ nói dối), GD1-GD4 in docs/spy-rules.md: pure game rules, no network. The host device runs these.
// Inside the code the spy is still called `liar`.
import { PAIRS } from './words.js';

export const MIN_PLAYERS = 4;
export const MAX_PLAYERS = 12;
export const MODES = [['odd', 'Gián điệp nhận từ hơi khác'], ['blank', 'Gián điệp không có từ'], ['white', 'Có Mũ trắng, loại dần nhiều vòng']];
export const WHITE_MIN = 5;

// GD15: seconds for a phase. Describing is counted per player still in the game; 0 means no limit.
export const phaseSeconds = (times, phase, n) => (phase === 'describe' ? (times?.say ?? 0) * n : phase === 'vote' || phase === 'guess' ? times?.vote ?? 0 : 0);

// GD3: compare guesses without case, Vietnamese marks or extra spaces.
export const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/\s+/g, ' ').trim();

// GD4: one pair per line, "common / odd" or "common | odd"; a single word is used for both.
export function parsePairs(text) {
  return String(text ?? '').split('\n').map((l) => l.split(/[/|]/).map((w) => w.trim()).filter(Boolean))
    .filter((ws) => ws.length >= 1 && ws.length <= 2 && ws.every((w) => w.length <= 40)).map((ws) => [ws[0], ws[1] ?? ws[0]]);
}

const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];

function shuffle(arr, rng) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function createGame({ players, rng = Math.random, pairs = PAIRS, mode = 'odd' }) {
  const white = mode === 'white';
  const min = white ? WHITE_MIN : MIN_PLAYERS;
  if (players.length < min || players.length > MAX_PLAYERS) {
    throw new Error(`Cần ${min}-${MAX_PLAYERS} người chơi`);
  }
  const blank = mode === 'blank';
  const usable = blank ? pairs : pairs.filter(([a, b]) => a !== b); // GD1 needs two different words
  const pair = pick(usable.length ? usable : pairs, rng);
  const flip = !blank && rng() < 0.5;
  const liar = pick(players, rng);
  return {
    players: [...players],
    liar,
    ...(white && { white: pick(players.filter((p) => p !== liar), rng), alive: [...players], lastOut: null, pendingGuess: null }), // GD5
    blank,
    common: flip ? pair[1] : pair[0],
    odd: blank ? null : flip ? pair[0] : pair[1],
    order: shuffle(players, rng),
    votes: {},
  };
}

export const privateFor = (g, uid) => (uid === g.white ? { word: null, white: true } : uid === g.liar && g.blank ? { word: null, spy: true } : { word: uid === g.liar ? g.odd : g.common }); // GD2, GD5
const voters = (g) => g.alive ?? g.players;

export function castVote(g, voter, target) {
  if (!voters(g).includes(voter) || !voters(g).includes(target)) throw new Error('Người chơi không hợp lệ');
  if (voter === target) throw new Error('Không được tự bầu mình');
  return { ...g, votes: { ...g.votes, [voter]: target } };
}

export const allVoted = (g) => voters(g).every((p) => p in g.votes);

export function tally(g) {
  const count = {};
  for (const t of Object.values(g.votes)) count[t] = (count[t] || 0) + 1;
  const max = Math.max(0, ...Object.values(count));
  const top = Object.keys(count).filter((t) => count[t] === max);
  const accused = top.length === 1 ? top[0] : null;
  return { count, accused, winner: accused === g.liar ? (g.blank ? 'guess' : 'villagers') : 'liar' }; // GD3: a caught blank spy still gets a guess
}

export function guessWord(g, text) {
  const right = norm(text) === norm(g.common);
  if (g.white) return right ? { ...g, spyGuess: String(text ?? '').slice(0, 40), pendingGuess: null, winner: 'white' } : settle({ ...g, pendingGuess: null }); // GD7
  return { ...g, spyGuess: String(text ?? '').slice(0, 40), winner: right ? 'liar' : 'villagers' };
}

// GD8-GD9: decide the winner after someone leaves, or start the next round.
function settle(g) {
  const hidden = g.alive.filter((p) => p === g.liar || p === g.white);
  if (!hidden.length) return { ...g, winner: 'villagers' };
  if (hidden.length >= g.alive.length - hidden.length) return { ...g, winner: hidden.length === 2 ? 'both' : hidden[0] === g.white ? 'white' : 'liar' };
  return g;
}

// GD6: end a voting round in the Mũ trắng mode.
export function eliminate(g, rng = Math.random) {
  const { accused } = tally(g);
  const next = { ...g, votes: {}, order: shuffle(g.alive.filter((p) => p !== accused), rng) };
  if (!accused) return { ...next, order: shuffle(g.alive, rng), lastOut: null };
  const role = accused === g.liar ? 'liar' : accused === g.white ? 'white' : 'villager';
  const out = { ...next, alive: g.alive.filter((p) => p !== accused), lastOut: { uid: accused, role } };
  return role === 'white' ? { ...out, pendingGuess: accused } : settle(out);
}
