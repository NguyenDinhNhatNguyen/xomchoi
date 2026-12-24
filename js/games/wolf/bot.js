// Ma sói bots: one simple choice for whatever the engine asks a player (privateFor(...).action).
// They use their power on a random fitting target, wolves follow the first pack vote, and at day
// they vote for someone their notes call a wolf, else at random. Good enough to fill seats and test.
// shortcut: no talk and no memory of what others said; a real strategy would read the day log.
const pick = (xs, rng) => (xs.length ? xs[Math.floor(rng() * xs.length)] : null);
const two = (xs, rng) => {
  const a = pick(xs, rng), b = pick(xs.filter((x) => x !== a), rng);
  return b == null ? (a == null ? null : [a]) : [a, b];
};

// Wolves a seer bot has already found, from its private notes.
const knownWolves = (v) => (v.notes ?? []).filter((n) => (n?.t === 'seer' && n.wolf) || (n?.t === 'find' && n.roles.includes('wolf'))).map((n) => n.target);

export function botAct(v, me, rng = Math.random) {
  const a = v?.action;
  if (!a) return null;
  const pack = v.pack ?? [];
  const others = (a.options ?? []).filter((x) => x !== me);
  const foes = others.filter((x) => !pack.includes(x));
  switch (a.kind) {
    case 'bite': {
      const followed = Object.values(v.packVotes ?? {}).find((t) => t && a.options.includes(t));
      const target = followed ?? pick(a.options.filter((x) => !pack.includes(x)), rng);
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
      const sus = knownWolves(v).filter((x) => a.options.includes(x) && x !== me);
      if (a.two) return { targets: two(sus.length ? sus : foes.length ? foes : others, rng) };
      return { target: pick(sus.length ? sus : foes.length ? foes : others, rng) };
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
    case 'see': return a.two ? { targets: two(others, rng) } : { target: pick(others, rng) };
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
