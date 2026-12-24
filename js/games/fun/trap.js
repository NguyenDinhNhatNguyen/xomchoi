// Súng quay, BC1-BC3 in docs/fun-rules.md: shared penalty for the Quán Nói Dối games.
// The host keeps `at` (where the trap is among the slots still closed); views only show `left`.
export const SLOTS = 6;

export const newTraps = (seats, rng) => Object.fromEntries(seats.map((u) => [u, { left: SLOTS, at: Math.floor(rng() * SLOTS) }]));

// Open the first closed slot. The trap's place is uniform among the closed slots, so this is a fair 1/left draw.
export function spring(traps, u) {
  const t = traps[u];
  const caught = t.at === 0;
  t.left--;
  t.at--;
  return caught;
}

export const trapView = (traps) => Object.fromEntries(Object.entries(traps).map(([u, t]) => [u, t.left]));
