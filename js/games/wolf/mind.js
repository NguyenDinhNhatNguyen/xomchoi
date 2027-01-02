// What Ma sói bots think of the others (BT1-BT5 in docs/wolf-rules.md), from their own notes and what was said by day.
import { ROLES } from './roles.js';

const wolfish = (r) => r === 'wolf' || ROLES[r]?.side === 'wolf' || !!ROLES[r]?.bite;

// { player: how sure I am that they are a wolf }, 10 = certain, -10 = certainly not
export function facts(v, me) {
  const f = {}, set = (u, x) => { if (u !== me) f[u] = x; }, add = (u, x) => { if (u !== me && Math.abs(f[u] ?? 0) < 10) f[u] = (f[u] ?? 0) + x; };
  for (const n of v.notes ?? []) {
    if (n?.t === 'seer') set(n.target, n.role ? (wolfish(n.role) ? 10 : -10) : n.wolf ? 10 : -10);
    else if (n?.t === 'card' || n?.t === 'mystic') set(n.target, wolfish(n.role) ? 10 : -10);
    else if (n?.t === 'find') add(n.target, n.roles.includes('wolf') ? 4 : -6);
    else if (n?.t === 'siblings' || n?.t === 'masons') n.all.forEach((u) => set(u, -10));
    else if (n?.t === 'lover') set(n.with, -10); // never vote against a lover
    else if (n?.t === 'fox') add(n.target, n.wolf ? 3 : -8);
    else if (n?.t === 'rumor') add(n.target, n.wolf ? 1 : -1);
  }
  for (const n of v.notes ?? []) if (n?.t === 'detective') {
    const [a, b] = n.targets;
    for (const [x, y] of [[a, b], [b, a]]) if (Math.abs(f[x] ?? 0) === 10) add(y, n.same ? f[x] * 0.9 : f[x] === 10 ? -4 : 6);
  }
  return f;
}
export const friends = (v, me) => [...new Set([...(v.pack ?? []), ...(v.coven ?? []), ...(v.role === 'wolf' || v.role === 'minion' ? (v.notes ?? []).filter((n) => n?.t === 'wolves').flatMap((n) => n.all) : [])])].filter((u) => u !== me);
export const evil = (v) => !!v.pack || wolfish(v.role) || v.role === 'minion';

// talk: [{ u, target, sure, lie }], sure = "tôi đã soi", lie = the target turned out not to be a wolf
export function suspicion(v, me, talk, names, rng = Math.random) {
  const f = facts(v, me), s = Object.fromEntries(names.map((u) => [u, (f[u] ?? 0) + rng() * 0.8]));
  const put = (u, x) => { if (u in s) s[u] += x; };
  for (const c of talk ?? []) {
    if (c.u === me) continue;
    const trust = f[c.u] ?? 0;
    if (c.lie) { if (c.sure) put(c.u, 4); continue; }
    put(c.target, (c.sure ? 4 : 0.4) * (trust >= 4 ? -0.5 : trust <= -4 ? 1.5 : 1));
    if (c.target === me && !evil(v)) put(c.u, c.sure ? 6 : 1.5);
    if ((f[c.target] ?? 0) === -10) put(c.u, c.sure ? 5 : 1);
  }
  return s;
}
const top = (s, list) => list.reduce((a, b) => (a == null || s[b] > s[a] ? b : a), null);

export function voteTarget(v, me, options, { talk, level } = {}, rng = Math.random) {
  const mates = friends(v, me), list = options.filter((u) => u !== me), safe = list.filter((u) => !mates.includes(u));
  const from = safe.length ? safe : list;
  if (!from.length) return null;
  if (level === 'easy' && rng() < 0.5) return from[Math.floor(rng() * from.length)];
  return top(suspicion(v, me, talk, from, rng), from);
}

// What a bot says to the village today: { target, sure } or null to stay quiet.
export function speak(v, me, alive, { talk, level } = {}, rng = Math.random) {
  const mates = friends(v, me), others = alive.filter((u) => u !== me && !mates.includes(u)), f = facts(v, me);
  if (!others.length) return null;
  if (evil(v)) {
    const danger = (talk ?? []).find((c) => c.sure && others.includes(c.u) && (c.target === me || mates.includes(c.target)));
    if (danger) return { target: danger.u, sure: level !== 'easy' && rng() < 0.5 };
    return rng() < 0.3 ? { target: others[Math.floor(rng() * others.length)], sure: false } : null;
  }
  const found = others.find((u) => f[u] === 10);
  if (found) return { target: found, sure: true };
  const s = suspicion(v, me, talk, others, rng), t = top(s, others);
  return s[t] >= 3 ? { target: t, sure: false } : null; // a guess out of thin air only helps the wolves
}

// Once a death shows the role, an accusation against an innocent counts against the accuser.
export const expose = (talk, lines) => talk.map((c) => (!c.lie && lines.some((l) => l.t === 'died' && l.uid === c.target && l.role && !wolfish(l.role)) ? { ...c, lie: true } : c));
