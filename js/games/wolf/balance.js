// Role set suggestion (C1-C5) and the sets of the three modes (H1-H2, K1, F1-F2).
// Points are first guesses, see docs/wolf-rules.md.
import { ROLES } from './roles.js';

export const total = (roles) => roles.reduce((t, r) => t + ROLES[r].pts, 0);
const wolfCount = (n) => Math.max(1, Math.floor(n / 4)); // C2

const ORDER = ['seer', 'guard', 'witch', 'hunter', 'idiot', 'elder'];

export function suggest(n, { noPlain = false } = {}) {
  if (noPlain) return everyonePowered(n);
  const wolves = wolfCount(n);
  const roles = Array(wolves).fill('wolf');
  let t = total(roles) + (n - wolves); // every other seat starts as a villager
  for (const r of ORDER) {
    if (roles.length === n) break;
    const d = ROLES[r].pts - ROLES.villager.pts;
    if (t + d <= 2) { roles.push(r); t += d; }
  }
  while (roles.length < n) roles.push('villager');
  return roles;
}

// C4: the strong info roles.
const INFO = ['seer', 'aura', 'detective', 'observer', 'watcher', 'tracker', 'fox', 'insomniac', 'medium', 'apprentice'];
const NEED = { goblin: 8, vampire: 12 };
const classic = (f) => Object.keys(ROLES).filter((r) => !ROLES[r].mode && f(ROLES[r], r));
const pick = (a, rng) => a[Math.floor(rng() * a.length)];

// H1-H2: random roles from every classic role, keeping C2-C4 and a total in -4..+4.
export function chaosSet(n, rng = Math.random) {
  const wolfPool = classic((r) => r.side === 'wolf');
  const soloPool = [...classic((r) => r.side === 'solo'), 'cupid'].filter((r) => (NEED[r] ?? 0) <= n); // C5: Cupid counts here
  const villagePool = classic((r, k) => r.side === 'village' && !['villager', 'cupid', 'ghost', 'apprentice'].includes(k));
  for (let tries = 0; tries < 2000; tries++) {
    const roles = [];
    const add = (r) => { if (roles.length < n && (r === 'wolf' || !roles.includes(r))) roles.push(r); };
    for (let i = 0; i < wolfCount(n); i++) add(i === 0 ? 'wolf' : pick(wolfPool, rng));
    if (roles.length < wolfCount(n)) continue; // a wolf role came up twice
    const solos = Math.floor(rng() * ((n < 10 ? 1 : 2) + 1));
    for (let i = 0; i < solos; i++) add(pick(soloPool, rng));
    const power = Math.floor(rng() * (n - roles.length + 1));
    for (let i = 0; i < power; i++) {
      const r = pick(villagePool, rng);
      if (r === 'medium') { if (roles.length <= n - 2 && !roles.includes('medium')) roles.push('medium', 'ghost'); }
      else if (r === 'brother') { if (roles.length <= n - 2 && !roles.includes('brother')) roles.push('brother', 'brother'); }
      else if (r === 'seer' && !roles.includes('seer') && roles.length <= n - 2 && rng() < 0.3) roles.push('seer', 'apprentice');
      else add(r);
    }
    while (roles.length < n) roles.push('villager');
    if (valid(roles, n, 4)) return roles;
  }
  return suggest(n);
}

function valid(roles, n, span) {
  const t = total(roles);
  if (t < -span || t > span) return false;
  const solo = roles.filter((r) => ROLES[r].side === 'solo' || r === 'cupid');
  if (solo.length > (n < 10 ? 1 : 2)) return false; // C3
  if (solo.filter((r) => ROLES[r].killer).length > 1) return false;
  if (roles.filter((r) => INFO.includes(r)).length > 3) return false; // C4
  if (['watcher', 'tracker', 'medium'].every((r) => roles.includes(r))) return false;
  if (roles.includes('silencer') && roles.includes('gatekeeper')) return false; // V7
  return true;
}

// K1: wolves by C2, Seer, Guard, one random village role, the rest villagers.
const BLITZ_EXTRA = ['hunter', 'witch', 'idiot', 'elder', 'aura', 'fox', 'priest', 'smith', 'insomniac'];
export function blitzSet(n, rng = Math.random) {
  const roles = [...Array(wolfCount(n)).fill('wolf'), 'seer', 'guard', pick(BLITZ_EXTRA, rng)];
  while (roles.length < n) roles.push('villager');
  return roles;
}

// F1-F2: one Godfather plus Mafia by C2, Doctor, Cop, the rest townies.
export function mafiaSet(n) {
  const roles = ['godfather', ...Array(wolfCount(n) - 1).fill('mafia'), 'doctor', 'cop'];
  while (roles.length < n) roles.push('townie');
  return roles;
}

// C6: no plain villagers. Fill village seats one by one with the power role that keeps the total closest to 0,
// then swap plain wolves for stronger wolf roles while the village is still too strong.
const NO_PLAIN_SKIP = ['villager', 'cupid', 'ghost', 'medium', 'apprentice', 'brother'];
function everyonePowered(n) {
  const roles = Array(wolfCount(n)).fill('wolf');
  const pool = [...ORDER, ...classic((r, k) => r.side === 'village' && !NO_PLAIN_SKIP.includes(k) && !ORDER.includes(k))];
  while (roles.length < n) {
    const t = total(roles);
    const info = roles.filter((r) => INFO.includes(r)).length;
    const free = pool.filter((r) => !roles.includes(r) && !(INFO.includes(r) && info >= 3));
    const core = free.find((r) => ORDER.includes(r) && t + ROLES[r].pts <= 2); // classic core roles first, while the village is not too strong
    roles.push(core ?? free.reduce((b, r) => (Math.abs(t + ROLES[r].pts) < Math.abs(t + ROLES[b].pts) ? r : b)));
  }
  const strong = classic((r, k) => r.side === 'wolf' && k !== 'wolf' && r.bite).sort((a, b) => ROLES[a].pts - ROLES[b].pts);
  for (const w of strong) {
    if (total(roles) <= 4) break;
    const i = roles.indexOf('wolf');
    if (i < 0) break;
    roles[i] = w;
  }
  return roles;
}
