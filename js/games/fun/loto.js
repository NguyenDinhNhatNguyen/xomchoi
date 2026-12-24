// Lô tô, rules LT1-LT6 in docs/fun-rules.md. A card is 9 rows x 9 columns, 0 for a blank.
// The clock calls a number each time it runs out (roundClock keyed on the call count).
import { shuffle, fail } from './util.js';

export const id = 'loto', name = 'Lô tô', MIN = 1, MAX = 16;
export const MODES = [['manual1', 'Tự dò, mỗi người 1 tờ'], ['manual2', 'Tự dò, mỗi người 2 tờ'], ['auto1', 'Máy tự đánh dấu, 1 tờ'], ['auto2', 'Máy tự đánh dấu, 2 tờ']];
export const SECONDS = [5, 3, 8]; // LT3: seconds between calls
export const roundClock = true;
export const clockKey = (g) => `${g.calls.length}${g.winners.length ? 'w' : ''}`;
const colRange = (c) => (c === 0 ? [1, 9] : c === 8 ? [80, 90] : [c * 10, c * 10 + 9]); // LT1

export function makeCard(rng) {
  const card = Array.from({ length: 9 }, () => Array(9).fill(0));
  for (let r = 0; r < 9; r++) for (const c of shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8], rng).slice(0, 5)) card[r][c] = -1;
  for (let c = 0; c < 9; c++) {
    const rows = card.map((row, r) => (row[c] === -1 ? r : -1)).filter((r) => r >= 0);
    const [lo, hi] = colRange(c);
    const nums = shuffle(Array.from({ length: hi - lo + 1 }, (_, k) => lo + k), rng).slice(0, rows.length).sort((a, b) => a - b);
    rows.forEach((r, k) => { card[r][c] = nums[k]; });
  }
  return card;
}

export function create(seats, opts = {}, rng) {
  const mode = MODES.some(([k]) => k === opts.mode) ? opts.mode : 'manual1';
  const sheets = mode.endsWith('2') ? 2 : 1;
  return {
    seats: [...seats], auto: mode.startsWith('auto'), cards: Object.fromEntries(seats.map((u) => [u, Array.from({ length: sheets }, () => makeCard(rng))])),
    marks: Object.fromEntries(seats.map((u) => [u, []])), calls: [], deck: shuffle(Array.from({ length: 90 }, (_, k) => k + 1), rng),
    lock: {}, winners: [], done: false,
  };
}

const onCard = (g, u, n) => g.cards[u].some((card) => card.some((row) => row.includes(n)));
// LT4: a row whose five numbers are all called (and, when dò by hand, all marked)
export function fullRow(g, u, byHand = !g.auto) {
  const ok = (n) => g.calls.includes(n) && (!byHand || g.marks[u].includes(n));
  return g.cards[u].some((card) => card.some((row) => row.filter((n) => n > 0).every(ok)));
}

export const waitingOn = (g) => (g.done || g.auto ? [] : g.seats);

export function apply(g, u, act) {
  if (g.done || g.auto) fail('Chưa thể làm gì lúc này');
  if (act?.kind === 'mark') {
    const n = Number(act.n);
    if (!g.calls.includes(n) || !onCard(g, u, n)) fail('Số này chưa được xướng');
    const m = g.marks[u];
    if (m.includes(n)) m.splice(m.indexOf(n), 1); else m.push(n);
    return { g, text: '' };
  }
  if (act?.kind !== 'kinh') fail('Không hiểu thao tác này');
  if (g.winners.includes(u)) fail('Bạn đã kinh rồi');
  if (g.lock[u] === g.calls.length) fail('Kinh sai, chờ lượt xướng sau');
  if (!fullRow(g, u)) { g.lock[u] = g.calls.length; return { g, text: 'kinh sai, bị phạt chờ một lượt xướng' }; }
  g.winners.push(u); // LT6: others may still kinh before the next call
  return { g, text: 'KINH! Đủ một hàng' };
}

// The clock ran out: close the game if someone already won, otherwise call the next number.
export function timeout(g) {
  if (g.winners.length || !g.deck.length) { g.done = true; return { g, text: '' }; }
  const n = g.deck.pop();
  g.calls.push(n);
  if (g.auto) { // LT5
    for (const u of g.seats) if (onCard(g, u, n)) g.marks[u].push(n);
    const w = g.seats.filter((u) => fullRow(g, u, false));
    if (w.length) { g.winners = w; g.done = true; return { g, text: `Xướng số ${n}. Kinh!`, by: '' }; }
  }
  return { g, text: `Xướng số ${n}`, by: '' };
}

export function end(g) {
  if (!g.done) return null;
  return { winners: g.winners, losers: g.seats.filter((u) => !g.winners.includes(u)), text: g.winners.length ? 'Kinh đủ một hàng' : 'Hết số mà chưa ai kinh' };
}

export const view = (g, u) => ({
  cards: g.cards[u] ?? null, marks: g.marks[u] ?? [], calls: g.calls, auto: g.auto, locked: g.lock[u] === g.calls.length, winners: g.winners,
});
