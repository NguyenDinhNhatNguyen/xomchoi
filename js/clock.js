// Room clock: game timers read now() instead of Date.now(), so a room pause freezes every clock.
// Pause state lives at rooms/$code/pause = { at: when it paused or null, total: ms paused so far, asks }.
let at = null, total = 0;

export function setPause(p) { at = p?.at ?? null; total = Number(p?.total) || 0; }
export const paused = () => at != null;
export const now = () => (at != null ? at : Date.now()) - total;

// More than half of the people in the room (bots do not count) asked for a pause.
export const decide = (asks, humans) => humans.length > 0 && humans.filter((u) => asks?.[u]).length * 2 > humans.length;
