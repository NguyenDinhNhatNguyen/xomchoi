// Seats for a new game. Players sit in the order they joined, and a random one goes first.
export const seatOrder = (players) => Object.entries(players).filter(([, p]) => p.online).sort((a, b) => a[1].joinedAt - b[1].joinedAt).map(([u]) => u);

// prev: the last game's seats, kept so that a rotating dealer or button goes on around the same table.
export function spinSeats(seats, prev = null, rng = Math.random) {
  if (prev) return [...prev.filter((u) => seats.includes(u)), ...seats.filter((u) => !prev.includes(u))];
  const k = Math.floor(rng() * seats.length);
  return [...seats.slice(k), ...seats.slice(0, k)];
}
