// Đoán số, DS1-DS4 in docs/fun-rules.md.
import { fail } from './util.js';

export const id = 'guess', name = 'Đoán số', MIN = 2, MAX = 16;
export const MODES = [['win', 'Trúng là thắng'], ['bomb', 'Bom số: trúng là thua']];
export const RANGES = [50, 100, 1000];

export function create(seats, opts, rng) {
  const max = RANGES.includes(Number(opts.max)) ? Number(opts.max) : 100;
  return { seats: [...seats], mode: opts.mode === 'bomb' ? 'bomb' : 'win', max, secret: 1 + Math.floor(rng() * max), lo: 1, hi: max, turn: 0, history: [], hit: null };
}
export const waitingOn = (g) => (g.hit ? [] : [g.seats[g.turn]]);

export function apply(g, u, act) {
  if (g.hit || u !== g.seats[g.turn]) fail('Chưa tới lượt bạn');
  const n = Number(act?.n);
  if (act?.kind !== 'guess' || !Number.isInteger(n) || n < g.lo || n > g.hi) fail(`Chọn một số từ ${g.lo} tới ${g.hi}`);
  if (n === g.secret) {
    g.hit = u;
    g.history.push({ u, n, dir: 'hit' });
    return { g, text: `đoán ${n}: trúng!` };
  }
  const up = n < g.secret; // DS2
  if (up) g.lo = n + 1; else g.hi = n - 1;
  g.history.push({ u, n, dir: up ? 'up' : 'down' });
  g.turn = (g.turn + 1) % g.seats.length;
  return { g, text: `đoán ${n}: số bí mật ${up ? 'lớn hơn' : 'nhỏ hơn'}` };
}

export function timeout(g, rng) { // DS4
  const u = g.seats[g.turn];
  return apply(g, u, { kind: 'guess', n: g.lo + Math.floor(rng() * (g.hi - g.lo + 1)) });
}

export function end(g) {
  if (!g.hit) return null;
  const others = g.seats.filter((u) => u !== g.hit);
  return g.mode === 'win' ? { winners: [g.hit], losers: others, text: `Số bí mật là ${g.secret}` } : { winners: others, losers: [g.hit], text: `Đạp trúng bom số ${g.secret}` };
}

export const view = (g) => ({ mode: g.mode, max: g.max, lo: g.lo, hi: g.hi, turn: g.seats[g.turn], history: g.history.slice(-12), secret: g.hit ? g.secret : null });
