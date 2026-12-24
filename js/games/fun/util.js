// Small helpers shared by the party games.
export function shuffle(a, rng) {
  const d = [...a];
  for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}
export const pick = (a, rng) => a[Math.floor(rng() * a.length)];
export const fail = (msg) => { throw new Error(msg); };
// Everyone tied on the top score.
export function topOf(scores) {
  const best = Math.max(...Object.values(scores));
  return Object.keys(scores).filter((u) => scores[u] === best);
}
// Compare typed words loosely: case, spaces and Vietnamese marks do not matter (phones often type without them).
export const fold = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
