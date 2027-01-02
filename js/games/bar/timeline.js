// Pure: what a catch looks like step by step in the Quán Nói Dối games (QD1 in docs/fun-rules.md).
// prev, next: two views of the same game. The host waits exactly this long before the next move; every screen plays the same steps.
const outOf = (v) => v.out ?? Object.keys(v.counts ?? {}).filter((u) => !v.counts[u]);
const key = (v) => JSON.stringify(v?.reveal ?? null);
// Players whose gun fired between the two views. A new game refills the guns, so a count that goes up is not a shot.
export const shots = (prev, next) => (!prev?.traps || !next?.traps ? [] : Object.keys(next.traps).filter((u) => next.traps[u] < prev.traps[u])
  .map((u) => ({ u, was: prev.traps[u], left: next.traps[u], caught: outOf(next).includes(u) && !outOf(prev).includes(u) })));

const over = (v) => !!v.counts && Object.keys(v.counts).length - outOf(v).length <= 1;

export function timeline(kind, prev, next) {
  if (!prev || !next) return [];
  const r = next.reveal, fresh = !!r && key(prev) !== key(next), hit = shots(prev, next), out = [];
  if (!fresh && !hit.length) return [];
  if (fresh) {
    if (kind === 'bluffdeck') {
      out.push({ k: 'catch', ms: 1500 });
      r.cards.forEach((_, i) => out.push({ k: 'card', n: i + 1, ms: 800 }));
      out.push({ k: 'verdict', ms: 1900 });
    } else if (kind === 'gunpoker') {
      // a fold ends the round before any hand is shown: its shot comes first
      if (Object.keys(r.hands).length) out.push({ k: 'hands', ms: 4200 });
    } else if (kind === 'bluffpoker' || kind === 'liardice') out.push({ k: 'catch', ms: 1500 }, { k: 'hands', ms: 3000 }, { k: 'verdict', ms: 2000 });
  }
  for (const s of hit) out.push({ k: 'pull', ...s, ms: 2000 }, { k: 'bang', ...s, ms: s.caught ? 2600 : 1700 });
  if (!out.length) return [];
  if (fresh && !over(next)) out.push({ k: 'round', ms: 1800 });
  return out;
}
export const lasts = (steps) => steps.reduce((n, s) => n + s.ms, 0);
