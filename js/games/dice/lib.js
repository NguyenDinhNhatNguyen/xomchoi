export const sum = (a) => a.reduce((x, y) => x + y, 0);
export const roll = (n, rng) => Array.from({ length: n }, () => 1 + Math.floor(rng() * 6));
export const each = (seats, f) => Object.fromEntries(seats.map((u) => [u, f(u)]));
// idx sent by a player: distinct positions inside a list of n
export const okIdx = (idx, n) => Array.isArray(idx) && new Set(idx).size === idx.length && idx.every((i) => Number.isInteger(i) && i >= 0 && i < n);
export function byScore(g, scores, text) {
  const best = Math.max(...Object.values(scores)), winners = g.seats.filter((u) => scores[u] === best);
  return { winners, losers: g.seats.filter((u) => !winners.includes(u)), text: text ?? `Cao nhất: ${best} điểm` };
}
