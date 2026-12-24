// QT5: the host's lobby choices are kept on the host's device, so a reload or "Về sảnh" does not lose them.
// Saved data may be stale (a role or event removed later), so only known keys and sane values come back.
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const counts = (v, known, max) => Object.fromEntries(Object.entries(isObj(v) ? v : {})
  .filter(([k, c]) => k in known && Number.isInteger(c) && c >= 0 && c <= max(k)));

export function restoreSetup(saved, base, { roles, oneRoles, events, house, modes, times, villageRoles = [] }) {
  if (!isObj(saved)) return base;
  const out = { ...base };
  if (modes.includes(saved.mode)) out.mode = saved.mode;
  out.counts = counts(saved.counts, roles, (k) => roles[k].max ?? 20);
  out.oneDeck = counts(saved.oneDeck, oneRoles, () => 3);
  if (isObj(saved.opts)) for (const k of house) if (typeof saved.opts[k] === 'boolean') out.opts = { ...out.opts, [k]: saved.opts[k] };
  if (isObj(saved.villageOn)) for (const k of villageRoles) if (typeof saved.villageOn[k] === 'boolean') out.villageOn = { ...out.villageOn, [k]: saved.villageOn[k] };
  if (Array.isArray(saved.events)) out.events = saved.events.filter((k) => k in events);
  if ([0.25, 0.5, 1].includes(saved.chance)) out.chance = saved.chance;
  for (const k of ['eventsOn', 'noPlain', 'gm']) if (typeof saved[k] === 'boolean') out[k] = saved[k];
  if (isObj(saved.times)) out.times = Object.fromEntries(Object.entries(saved.times)
    .filter(([m, t]) => modes.includes(m) && isObj(t))
    .map(([m, t]) => [m, Object.fromEntries(Object.entries(t).filter(([s, v]) => times[s]?.includes(v)))]));
  return out;
}
