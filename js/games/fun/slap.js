// Đập nhanh, rules DN1-DN6 in docs/fun-rules.md. The clock flips; anyone may slap at any time.
import { shuffle, fail } from './util.js';

export const id = 'slap', name = 'Đập nhanh', MIN = 2, MAX = 8, FLIP_CAP = 120;
export const FRUITS = ['🍎', '🍌', '🍇', '🍉', '🍓', '🍒', '🥕', '🌽', '🍄', '🌶️', '🥑', '🍋'];
export const SLAP = '👋';
export const SECONDS = [3, 2, 4];
export const roundClock = true;
export const realtime = true; // bots keep trying between messages
export const clockKey = (g) => g.flips;
export const MODES = [['fruit', 'Hình trái cây'], ['ten', 'Tổng 10: hai lá cộng lại bằng 10 cũng được đập']]; // DN7

export function create(seats, opts, rng) {
  const ten = opts?.mode === 'ten';
  const faces = ten ? ['1', '2', '3', '4', '5', '6', '7', '8', '9'].flatMap((f) => [f, f, f, f, f]) : FRUITS.flatMap((f) => [f, f, f, f]);
  const deck = shuffle([...faces, ...Array(6).fill(SLAP)], rng);
  const per = Math.floor(deck.length / seats.length);
  return {
    seats: [...seats], piles: Object.fromEntries(seats.map((u, k) => [u, deck.slice(k * per, (k + 1) * per)])),
    ten, mid: [], flips: 0, next: 0, last: null,
  };
}

const sum10 = (g) => g.ten && g.mid.length > 1 && /^\d$/.test(g.mid.at(-1)) && /^\d$/.test(g.mid.at(-2)) && Number(g.mid.at(-1)) + Number(g.mid.at(-2)) === 10; // DN7
export const hot = (g) => g.mid.length > 0 && (g.mid.at(-1) === SLAP || (g.mid.length > 1 && g.mid.at(-1) === g.mid.at(-2)) || sum10(g));
const reason = (g) => (g.mid.at(-1) === SLAP ? 'lá mới là bàn tay' : !hot(g) ? (g.mid.length > 1 ? 'hai lá khác nhau' : 'chưa có hai lá để so') : sum10(g) ? 'hai lá cộng lại bằng 10' : 'hai lá giống nhau');
export const waitingOn = (g) => (end(g) ? [] : g.seats);

export function apply(g, u, act) {
  if (act?.kind !== 'slap') fail('Chỉ có thể đập');
  if (Number(act.at) !== g.flips || g.last?.ok) fail('Chậm rồi'); // DN4: a new card is up, or this pile was just taken: no penalty
  const why = reason(g);
  if (hot(g)) {
    const n = g.mid.length;
    g.piles[u].push(...g.mid);
    g.mid = [];
    g.last = { u, ok: true, why };
    return { g, text: `đập đúng, lấy ${n} lá` };
  }
  const lose = g.piles[u].splice(0, 2);
  g.mid.unshift(...lose);
  g.last = { u, ok: false, why };
  return { g, text: lose.length ? `đập sai, mất ${lose.length} lá` : 'đập sai' };
}

// DN2: flip the top card of the next seat that still has cards
export function timeout(g) {
  const n = g.seats.length;
  for (let k = 0; k < n; k++) {
    const u = g.seats[(g.next + k) % n];
    if (!g.piles[u].length) continue;
    g.mid.push(g.piles[u].shift());
    g.next = (g.seats.indexOf(u) + 1) % n;
    g.flips++;
    g.last = null;
    return { g, text: '', by: '' };
  }
  g.flips = FLIP_CAP; // nobody can flip: end it
  return { g, text: '', by: '' };
}

export function end(g) {
  const holders = g.seats.filter((u) => g.piles[u].length);
  if (g.flips < FLIP_CAP && (holders.length > 1 || g.mid.length)) return null;
  const top = Math.max(...g.seats.map((u) => g.piles[u].length));
  const w = g.seats.filter((u) => g.piles[u].length === top);
  return { winners: w, losers: g.seats.filter((u) => !w.includes(u)), text: holders.length <= 1 ? 'Gom hết bài' : `Sau ${FLIP_CAP} lần lật, nhiều lá nhất thắng` };
}

export const view = (g) => ({ ten: !!g.ten, counts: Object.fromEntries(g.seats.map((u) => [u, g.piles[u].length])), mid: g.mid.slice(-3), midCount: g.mid.length, flips: g.flips, last: g.last });
