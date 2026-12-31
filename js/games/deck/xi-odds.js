// Xì dách chances from what one player can see. Pure functions, random deals like odds.js. Approximate: the other side is assumed to stop as soon as its rule lets it.
import { total, kind, compare } from './xidach.js';

const special = (h) => ['xiban', 'xidach'].includes(kind(h));
const unseen = (hand) => Array.from({ length: 52 }, (_, i) => i).filter((c) => !hand.includes(c));
function shuffler(left, rng) { // hands out random cards without repeats until reset
  let k = 0;
  return { reset: () => { k = 0; }, next: () => { const j = k + Math.floor(rng() * (left.length - k)), x = left[j]; left[j] = left[k]; left[k] = x; k++; return x; }, back: (n) => { k -= n; } };
}
// Exact: how many of the cards not seen yet would take this hand over 21.
export const bustChance = (hand) => { const left = unseen(hand); return left.filter((c) => total([...hand, c]) > 21).length / left.length; };

// What a finished hand of n cards can look like: it had to draw up to n, and could stop there.
function finished(d, n, min) {
  for (let t = 0; ; t++) {
    const h = Array.from({ length: n }, d.next);
    if (t > 60 || (total(h.slice(0, -1)) <= 21 && (n === 5 || total(h) >= min || special(h)))) return h;
    d.back(n);
  }
}
const fill = (d, h, min) => { while (h.length < 5 && total(h) < min) h.push(d.next()); return h; };

// role 'player': against a dealer who has not drawn yet. role 'dealer': average over the players in counts (their numbers of cards).
// Returns { stand, hit }, each { win, draw }; stand is null while the hand must still draw, hit is null with five cards.
export function xiOdds({ hand, role, min, otherMin, counts = [], over24 = false, tries = 1500, rng = Math.random }) {
  const d = shuffler(unseen(hand), rng);
  const run = (draws) => {
    let win = 0, draw = 0, n = 0;
    for (let t = 0; t < tries; t++) {
      d.reset();
      const mine = [...hand]; if (draws) { mine.push(d.next()); fill(d, mine, min); }
      if (role === 'dealer') for (const k of counts) { const r = compare(finished(d, k, otherMin), mine, over24); n++; if (r < 0) win++; else if (!r) draw++; }
      else {
        let o = [d.next(), d.next()];
        while (special(o)) { d.back(2); o = [d.next(), d.next()]; } // the round would be over already
        const r = compare(mine, fill(d, o, otherMin), over24); n++; if (r > 0) win++; else if (!r) draw++;
      }
    }
    return { win: win / n, draw: draw / n };
  };
  return { stand: total(hand) >= min || hand.length === 5 ? run(false) : null, hit: hand.length < 5 && total(hand) <= 21 ? run(true) : null };
}
// Against the machine: six decks, so every draw is taken as a fresh card. It shows one card and draws to 17.
export function casinoOdds({ hand, up, tries = 3000, rng = Math.random }) {
  const next = () => Math.floor(rng() * 52);
  const run = (draws) => {
    let win = 0, draw = 0;
    for (let t = 0; t < tries; t++) {
      const me = total(draws ? [...hand, next()] : hand);
      const o = [up, next()]; while (total(o) === 21) o[1] = next();
      while (total(o) < 17) o.push(next());
      const x = total(o);
      if (me <= 21) { if (x > 21 || me > x) win++; else if (me === x) draw++; }
    }
    return { win: win / tries, draw: draw / tries };
  };
  return { stand: run(false), hit: run(true) };
}
