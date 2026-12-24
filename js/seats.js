// Seats for a new game. Players sit in the order they joined, and a random one goes first.
export const seatOrder = (players) => Object.entries(players).filter(([, p]) => p.online).sort((a, b) => a[1].joinedAt - b[1].joinedAt).map(([u]) => u);

// prev: the last game's seats, kept so that a rotating dealer or button goes on around the same table.
export function spinSeats(seats, prev = null, rng = Math.random) {
  if (prev) return [...prev.filter((u) => seats.includes(u)), ...seats.filter((u) => !prev.includes(u))];
  const k = Math.floor(rng() * seats.length);
  return [...seats.slice(k), ...seats.slice(0, k)];
}

// The first game picks a random opener. After that the opener moves on by one seat, so everybody gets a turn at going first.
export function nextSeats(seats, prev, rng = Math.random) {
  if (!prev?.some((u) => seats.includes(u))) return spinSeats(seats, null, rng);
  return spinSeats(seats, [...prev.slice(1), prev[0]]);
}

// Remembered per room and game on the host's device, because going back to the lobby wipes the finished game.
// saved: the seats of a game restored after a reload. next: nextSeats, or spinSeats to keep the table as it is.
const last = {};
export const lastSeats = (key) => last[key] ?? null;
export function seatsFor(key, seats, saved = null, next = nextSeats) { return (last[key] = next(seats, last[key] ?? saved)); }
