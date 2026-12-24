// Một Lá bot. think(priv, pub, me, level, rng) sees only what this player sees and returns an action for submit, or null.
// Decisions that run on every poke are deterministic per game step, so a bot does not change its mind between pokes.
const PENALTY = ['d2', 'wd4', 'tgt4', 'tgt2', 'd1', 'wd2', 'd5', 'cd4', 'rd4', 'd6', 'd10', 'skip', 'skip2', 'skipall'];
const RULES = ['Ai đánh lá số 0 thì vỗ tay một cái.', 'Đánh lá số 7 thì phải nói "bảy".', 'Ai đánh lá đổi màu thì nói tên màu mới thật to.'];

export function think(priv, pub, me, level = 'medium', rng = Math.random) {
  if (!priv || !pub || pub.phase === 'over' || !pub.active?.includes(me)) return null;
  const { hand, playable, can } = priv;
  const others = pub.active.filter((u) => u !== me && u !== priv.partner?.uid);
  const fewest = () => others.reduce((a, b) => (pub.counts[b] < pub.counts[a] ? b : a), others[0]);
  const bestColor = () => priv.colors.reduce((a, b) => (hand.filter((c) => c.color === b).length > hand.filter((c) => c.color === a).length ? b : a), priv.colors[0]);

  if (can.color) return { kind: 'color', color: bestColor() };
  if (can.target) return { kind: 'target', target: fewest() };
  if (can.swap) return { kind: 'swap', target: fewest() };
  if (can.rule) return { kind: 'rule', text: RULES[pub.step % RULES.length] };
  if (can.ruleVote) return { kind: 'ruleVote', yes: pub.step % 3 !== 0 };
  // K16: easy bots sometimes forget to call, so people can catch them.
  if (can.one && (level !== 'easy' || pub.step % 4 !== 0)) return { kind: 'one' };
  if (level === 'hard' && pub.unsafe && pub.unsafe !== me) return { kind: 'catch', target: pub.unsafe };
  if (!priv.mine) return null;
  if (can.pass) return playable.length ? { kind: 'play', ids: [playable[0]] } : { kind: 'pass' };
  if (pub.phase !== 'turn') return null;
  if (!playable.length) return { kind: 'draw' };
  const cards = playable.map((id) => hand.find((c) => c.id === id));
  if (level === 'easy') return { kind: 'play', ids: [cards[Math.floor(rng() * cards.length)].id] };
  const next = pub.counts[pub.active[(pub.active.indexOf(me) + (pub.dir ?? 1) + pub.active.length) % pub.active.length]];
  const worth = (c) => {
    let w = hand.filter((x) => x.color && x.color === c.color).length; // keep the colour we hold most of
    if (c.color === null) w -= 20; // wild cards last
    if (PENALTY.includes(c.v)) w += next <= 2 ? 15 : -2; // hit the next player when they are close to winning
    if (/^\d$/.test(c.v)) w += Number(c.v) / 10; // shed high numbers first
    return w;
  };
  cards.sort((a, b) => worth(b) - worth(a));
  return { kind: 'play', ids: [cards[0].id] };
}
