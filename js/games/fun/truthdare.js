// Thật hay thách, TT1-TT4 in docs/fun-rules.md. No bots: they cannot answer or do a dare.
import { TRUTH, DARE } from './content.js';
import { shuffle, fail, pick } from './util.js';

export const id = 'truthdare', name = 'Thật hay thách', MIN = 2, MAX = 16;
export const noBots = true;
export const TURNS = [6, 10, 16];
const extra = (a) => (Array.isArray(a) ? a : []).map((s) => String(s).trim()).filter((s) => s && s.length <= 120).slice(0, 30);

export function create(seats, opts, rng) {
  const truths = [...TRUTH, ...extra(opts.truths)], dares = [...DARE, ...extra(opts.dares)];
  return {
    seats: [...seats], turns: TURNS.includes(Number(opts.turns)) ? Number(opts.turns) : 10, count: 0, phase: 'spin', spinner: seats[0], target: null,
    pools: { truth: truths, dare: dares }, bags: { truth: shuffle([...truths.keys()], rng), dare: shuffle([...dares.keys()], rng) }, kind: null, prompt: null,
  };
}
const done = (g) => g.count >= g.turns;
export const waitingOn = (g) => (done(g) ? [] : [g.phase === 'spin' ? g.spinner : g.target]);

// TT2: draw without repeats; refill the bag only when it is empty.
function draw(g, kind, rng) {
  if (!g.bags[kind].length) g.bags[kind] = shuffle([...g.pools[kind].keys()], rng);
  return g.pools[kind][g.bags[kind].pop()];
}

export function apply(g, u, act, rng) {
  if (done(g) || u !== waitingOn(g)[0]) fail('Chưa tới lượt bạn');
  if (g.phase === 'spin') {
    if (act?.kind !== 'spin') fail('Bấm quay');
    g.target = pick(g.seats.filter((x) => x !== u), rng);
    g.phase = 'choose';
    return { g, text: 'quay trúng một người' };
  }
  if (g.phase === 'choose') {
    if (act?.kind !== 'choose' || !['truth', 'dare'].includes(act.pick)) fail('Chọn Thật hoặc Thách');
    g.kind = act.pick;
    g.prompt = draw(g, act.pick, rng);
    g.phase = 'do';
    return { g, text: act.pick === 'truth' ? 'chọn Thật' : 'chọn Thách' };
  }
  if (act?.kind !== 'done') fail('Bấm xong khi đã làm');
  g.count++;
  g.spinner = g.target;
  Object.assign(g, { phase: 'spin', target: null, kind: null, prompt: null });
  return { g, text: 'đã xong' };
}

export function timeout(g, rng) { // TT4
  const u = waitingOn(g)[0];
  const act = g.phase === 'spin' ? { kind: 'spin' } : g.phase === 'choose' ? { kind: 'choose', pick: 'truth' } : { kind: 'done' };
  return apply(g, u, act, rng);
}

export const end = (g) => (done(g) ? { winners: [], losers: [], text: `Xong ${g.turns} lượt` } : null);

export const view = (g) => ({ phase: g.phase, spinner: g.spinner, target: g.target, kind: g.kind, prompt: g.prompt, count: g.count, turns: g.turns });
