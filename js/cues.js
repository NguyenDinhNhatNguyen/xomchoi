// Pure: which sounds to play when a game's public state changes from prev to next.

// Lines added since prev. The log keeps only its last 30 lines, so match prev's tail to next's head.
export function newLines(prev = [], next = []) {
  for (let k = Math.min(prev.length, next.length); k > 0; k--) {
    if (JSON.stringify(prev.slice(-k)) === JSON.stringify(next.slice(0, k))) return next.slice(k);
  }
  return next;
}

// First data after joining or a reload, or a new game: stay silent.
const fresh = (prev, next) => !prev || !next || prev.phase === 'lobby' || next.phase === 'lobby' || prev.round !== next.round;
const uniq = (a) => [...new Set(a)];

function fromLines(prev, next, map) {
  return newLines(prev.lines, next.lines).map((l) => map[l.t]).filter(Boolean);
}

function ending(prev, next, won) {
  return next.phase === 'over' && prev.phase !== 'over' ? [won ? 'win' : 'lose'] : null;
}

export function cardCues(prev, next, uid) {
  if (fresh(prev, next)) return [];
  const end = ending(prev, next, next.winner === uid || next.team?.includes(uid));
  if (end) return end;
  const out = fromLines(prev, next, { play: 'card', jump: 'card', draw: 'card', caught: 'alert' });
  if (next.turn === uid && prev.turn !== uid) out.push('turn');
  return uniq(out);
}

export function eggCues(prev, next, uid) {
  if (fresh(prev, next)) return [];
  const end = ending(prev, next, next.winner === uid);
  if (end) return end;
  const out = fromLines(prev, next, { play: 'card', draw: 'card', nope: 'alert', boom: 'boom', timerboom: 'boom', saved: 'save', revive: 'save' });
  const mine = (p) => p.phase === 'turn' && p.turn === uid;
  if (mine(next) && !mine(prev)) out.push('turn');
  return uniq(out);
}

const NIGHT = ['night', 'witch'];
export function wolfCues(prev, next, uid) {
  if (fresh(prev, next)) return [];
  const end = ending(prev, next, next.won?.includes(uid));
  if (end) return end;
  const out = fromLines(prev, next, { died: 'boom' });
  if (next.phase === 'night' && !NIGHT.includes(prev.phase)) out.push('night');
  if (NIGHT.includes(prev.phase) && !NIGHT.includes(next.phase)) out.push('day');
  return uniq(out);
}

export function boardCues(prev, next, uid) {
  if (fresh(prev, next)) return [];
  const side = next.seats.indexOf(uid);
  if (next.phase === 'over' && prev.phase !== 'over' && side >= 0) {
    return next.result?.winner == null ? [] : [next.result.winner === uid ? 'win' : 'lose'];
  }
  const out = newLines(prev.lines, next.lines).map((l) => (l.check ? 'alert' : l.cap ? 'boom' : 'card'));
  if (side >= 0 && next.toMove.includes(side) && !prev.toMove.includes(side)) out.push('turn');
  return uniq(out);
}

export function liarCues(prev, next, uid) {
  if (fresh(prev, next) || prev.phase === next.phase) return [];
  if (next.phase === 'vote') return ['turn'];
  if (next.phase === 'result') {
    const r = next.result;
    return [(r.winner === 'liar') === (r.liar === uid) ? 'win' : 'lose'];
  }
  return [];
}

export function deckCues(prev, next, uid) {
  if (fresh(prev, next)) return [];
  if (next.phase === 'over' && prev.phase !== 'over') {
    const d = next.result?.change?.[uid];
    return d > 0 ? ['win'] : d < 0 ? ['lose'] : [];
  }
  const out = newLines(prev.lines, next.lines).length ? [next.kind === 'baucua' ? 'dice' : 'card'] : [];
  if (next.waiting?.includes(uid) && !prev.waiting?.includes(uid)) out.push('turn');
  return out;
}

// The sound a new move makes in each party game; anything not listed clicks like a card.
const FUN_SOUND = { flags: 'flip', trio: 'flip', skull: 'flip', rats: 'flip', knuckle: 'dice', yacht: 'dice', farkle: 'dice', deca: 'dice', qwixx: 'dice', qwinto: 'dice', ludo: 'dice', estate: 'dice', liardice: 'dice', slap: 'slap', bomb: 'tick', memory: 'flip', spot: 'flip', loto: 'bell', ships: 'capture' };
export function funCues(prev, next, uid) {
  if (fresh(prev, next)) return [];
  if (next.phase === 'over' && prev.phase !== 'over') {
    if (next.view?.boom) return ['boom'];
    const r = next.result ?? {};
    return r.winners?.includes(uid) ? ['win'] : r.losers?.includes(uid) ? ['lose'] : [];
  }
  const out = newLines(prev.lines, next.lines).length ? [FUN_SOUND[next.kind] ?? 'card'] : [];
  if (next.waiting?.includes(uid) && !prev.waiting?.includes(uid)) out.push('turn');
  return out;
}
