// Ma sói bots: one simple choice for whatever the engine asks a player (privateFor(...).action).
// They use their power on a fitting target, wolves follow the first pack vote, and by day they vote by
// what they know and what was said (mind.js).
import { voteTarget, facts } from './mind.js';
const pick = (xs, rng) => (xs.length ? xs[Math.floor(rng() * xs.length)] : null);
const two = (xs, rng) => {
  const a = pick(xs, rng), b = pick(xs.filter((x) => x !== a), rng);
  return b == null ? (a == null ? null : [a]) : [a, b];
};

// day: { talk, level }, see mind.js
export function botAct(v, me, rng = Math.random, day = {}) {
  const a = v?.action;
  if (!a) return null;
  const pack = v.pack ?? [];
  const others = (a.options ?? []).filter((x) => x !== me);
  const foes = others.filter((x) => !pack.includes(x));
  // Players who said they found a wolf: wolves go for them, the guard covers them.
  const heard = day.level === 'easy' ? [] : (day.talk ?? []).filter((c) => c.sure && !c.lie && c.u !== me).map((c) => c.u);
  const loud = (list) => { const l = list.filter((x) => heard.includes(x)); return l.length && rng() < 0.6 ? l : list; };
  switch (a.kind) {
    case 'bite': {
      const followed = Object.values(v.packVotes ?? {}).find((t) => t && a.options.includes(t));
      const target = followed ?? pick(loud(a.options.filter((x) => !pack.includes(x))), rng);
      return a.two ? { targets: two(a.options.filter((x) => !pack.includes(x)), rng) } : { target };
    }
    case 'house': { // Ngôi làng: visit a house, bite with the pack, or use the home-only choices
      if (a.bite) {
        const followed = Object.values(v.packVotes ?? {}).find((x) => x.use === 'bite');
        if (a.trade && rng() < (followed ? 0.6 : 0.2)) return { target: pick(others, rng), use: 'trade' };
        return { target: followed?.target ?? pick(a.bite, rng), use: 'bite' };
      }
      if (a.protect && rng() < 0.6) return { protect: true };
      if (a.bombs?.length && (rng() < 0.35 || !others.length)) return { detonate: true };
      if ((a.can === false || a.protect === false) && rng() < 0.7) return {};
      return others.length ? { target: pick(others, rng) } : {};
    }
    case 'vote': {
      if (!a.options.length) return {}; // Người hòa bình never votes
      if (!a.two && rng() < 0.06) return { target: pick(foes.length ? foes : others, rng) }; // a change of mind, so two stubborn sides cannot block a game for ever
      const first = voteTarget(v, me, a.options, day, rng);
      return a.two ? { targets: [first, voteTarget(v, me, a.options.filter((x) => x !== first), day, rng)].filter(Boolean) } : { target: first };
    }
    case 'witch': return a.heal && a.bitten && rng() < 0.5 ? { heal: true } : {};
    case 'chooseSide': return { side: rng() < 0.5 ? 'wolf' : 'village' };
    case 'thief': return a.must ? { take: 0 } : {};
    case 'ghostAnswer': return { answer: rng() < 0.5 };
    case 'pair': case 'detect': case 'bully': case 'targets': {
      const t = two(a.options, rng);
      return t?.length === 2 ? { targets: t } : {};
    }
    case 'charm': return { targets: two(others, rng) };
    case 'see': { // somebody new each night
      const f = facts(v, me), fresh = others.filter((x) => Math.abs(f[x] ?? 0) < 10), from = fresh.length > (a.two ? 1 : 0) ? fresh : others;
      return a.two ? { targets: two(from, rng) } : { target: pick(from, rng) };
    }
    case 'guard': return { target: pick(loud(a.options), rng) };
    case 'douse': return a.canIgnite && rng() < 0.3 ? { ignite: true } : { target: pick(a.options, rng) };
    // choices that need a guess, words or timing: bots pass
    case 'assassin': case 'well': case 'ask': case 'lastWords': case 'peek': case 'actor': case 'scapegoat':
    case 'execute': case 'alert': case 'servant': case 'martyr': case 'trouble': case 'shoot': case 'index':
      return {};
    case 'pass': return { target: pick(a.options, rng) }; // the bomb must move on
    default:
      return a.options ? { target: pick(foes.length ? foes : a.options, rng) } : {};
  }
}
