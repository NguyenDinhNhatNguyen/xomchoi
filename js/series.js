// Several games in a row, NV1-NV6 in docs/fun-rules.md. The host keeps the score in rooms/$code/meta/series; app.js draws it.
export const COUNTS = [1, 3, 5, 7, 0]; // 0: no limit
export const WAIT = 8000;
export const fresh = (n = 1) => ({ n, played: 0, wins: {}, last: null, round: null, done: false, nextAt: null });

// Every screen publishes its result in its own shape.
export function winnersOf(p) {
  const r = p.result, seats = p.seats ?? [];
  let w = r ? r.winners ?? (r.winner ? [r.winner] : best(r.change)) : p.team ?? [p.winner];
  w = w.filter(Boolean);
  return w.length === seats.length && seats.length > 1 ? [] : w;
}
const best = (change = {}) => { const m = Math.max(0, ...Object.values(change)); return m > 0 ? Object.keys(change).filter((u) => change[u] === m) : []; };

export function record(s, p, now) {
  if (s.n === 1 || s.done || p.round === s.round) return s;
  const last = winnersOf(p), wins = Object.fromEntries([...Object.keys(s.wins), ...p.seats].map((u) => [u, (s.wins[u] ?? 0)]));
  for (const u of last) wins[u] = (wins[u] ?? 0) + 1;
  const played = s.played + 1, done = s.n > 0 && (played >= s.n || (p.seats.length === 2 && Math.max(...Object.values(wins)) * 2 > s.n));
  return { ...s, played, wins, last, round: p.round, done, nextAt: done ? null : now + WAIT };
}
export const leaders = (s) => { const m = Math.max(0, ...Object.values(s.wins)); return m ? Object.keys(s.wins).filter((u) => s.wins[u] === m) : []; };

// The host's lobby choices survive a reload, so the next game of a series keeps the same mode and rules.
const key = (code, kind) => `choichung-setup-${code}-${kind}`;
export const saveSetup = (code, kind, setup) => { try { sessionStorage.setItem(key(code, kind), JSON.stringify(setup)); } catch { /* storage off */ } };
export const loadSetup = (code, kind) => { try { return JSON.parse(sessionStorage.getItem(key(code, kind))) ?? {}; } catch { return {}; } };
