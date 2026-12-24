// Shared rules for Cá sấu răng (CS1-CS4) and Hải tặc đâm thùng (HT1-HT4): take turns picking spots, one hidden spot springs.
import { fail } from './util.js';

export function makePick({ id, name, MIN, MAX, size, MODES, word }) {
  const alive = (g) => g.seats.filter((u) => !g.out.includes(u));
  const fresh = (g, rng) => { g.pressed = Array(size).fill(false); g.bad = Math.floor(rng() * size); };
  function create(seats, opts, rng) {
    const g = { seats: [...seats], mode: opts?.mode ?? MODES[0][0], out: [], turn: 0, sprung: null, done: false, last: null };
    fresh(g, rng);
    return g;
  }
  const waitingOn = (g) => (g.done ? [] : [g.seats[g.turn]]);
  const nextAlive = (g, from) => { for (let k = 1; k <= g.seats.length; k++) { const j = (from + k) % g.seats.length; if (!g.out.includes(g.seats[j])) return j; } return from; };
  function apply(g, u, a, rng) {
    if (waitingOn(g)[0] !== u) fail('Chưa tới lượt bạn');
    const i = a?.i;
    if (a?.kind !== 'pick' || !Number.isInteger(i) || i < 0 || i >= size || g.pressed[i]) fail(`Chọn một ${word.spot} còn trống`);
    g.pressed[i] = true;
    g.last = { u, i, hit: i === g.bad };
    if (i !== g.bad) { g.turn = nextAlive(g, g.turn); return { g, text: `${word.press} ${word.spot} số ${i + 1}, an toàn` }; }
    g.sprung = u;
    if (g.mode === 'last') { // CS3: knock the loser out, fresh mouth
      g.out.push(u);
      if (alive(g).length <= 1) g.done = true; else { g.turn = nextAlive(g, g.turn); fresh(g, rng); }
    } else g.done = true;
    return { g, text: `${word.press} ${word.spot} số ${i + 1}: ${word.boom}!` };
  }
  const timeout = (g, rng) => { const free = g.pressed.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0); return apply(g, waitingOn(g)[0], { kind: 'pick', i: free[Math.floor(rng() * free.length)] }, rng); };
  function end(g) {
    if (!g.done) return null;
    if (g.mode === 'last') { const w = alive(g); return { winners: w, losers: g.seats.filter((x) => !w.includes(x)), text: 'Người cuối cùng còn lại' }; }
    if (g.mode === 'win') return { winners: [g.sprung], losers: g.seats.filter((x) => x !== g.sprung), text: word.winText };
    return { winners: g.seats.filter((x) => x !== g.sprung), losers: [g.sprung], text: word.loseText };
  }
  const view = (g) => ({ pressed: g.pressed, turn: g.seats[g.turn], out: g.out, sprung: g.sprung, done: g.done, last: g.last, mode: g.mode, size, bad: g.done ? g.bad : null });
  return { id, name, MIN, MAX, MODES, create, waitingOn, apply, timeout, end, view };
}
