// Lật hình, LH1-LH4 in docs/fun-rules.md.
import { shuffle, fail, topOf } from './util.js';
import { TILES } from './domino.js';

export const id = 'memory', name = 'Lật hình', MIN = 1, MAX = 6;
export const MODES = [['16', 'Bàn 4x4'], ['20', 'Bàn 4x5'], ['36', 'Bàn 6x6'], ['dom', 'Domino: hai quân cộng 12 chấm']];
export const RULES = [['endless', 'Không giới hạn: Hết bàn thì ra bàn mới, chủ phòng bấm kết thúc', false]]; // KG3
export const FACES = ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🐙'];
const COLS = { 16: 4, 20: 4, 36: 6 };

const face = (g, f) => (g.dom ? TILES[f].join('-') : FACES[f]);
const match = (g, a, b) => (g.dom ? [...TILES[a], ...TILES[b]].reduce((x, y) => x + y) === 12 : a === b); // LH5
const deal = (n, rng, dom) => ({ gid: Math.floor(rng() * 1e9), cells: shuffle(dom ? [...TILES.keys()] : [...Array(n / 2).keys(), ...Array(n / 2).keys()], rng), taken: Array(n).fill(null), open: [], shown: [] });

export function create(seats, opts, rng) {
  const dom = opts.mode === 'dom', n = dom ? TILES.length : COLS[opts.mode] ? Number(opts.mode) : 16;
  return {
    seats: [...seats], cols: dom ? 7 : COLS[n], dom, ...deal(n, rng, dom), endless: !!opts.rules?.endless, turn: 0, scores: Object.fromEntries(seats.map((u) => [u, 0])),
  };
}
export const waitingOn = (g) => (g.stopped || g.taken.every(Boolean) ? [] : [g.seats[g.turn]]);
const closed = (g) => g.cells.map((_, i) => i).filter((i) => !g.taken[i] && !g.open.includes(i));

export function stop(g) { g.stopped = true; }

export function apply(g, u, act, rng) {
  if (u !== g.seats[g.turn]) fail('Chưa tới lượt bạn');
  const i = Number(act?.i);
  if (act?.kind !== 'flip' || !closed(g).includes(i)) fail('Chọn một ô còn úp');
  if (!g.open.length) { g.shown = []; g.open = [i]; return { g, text: null }; }
  const [a] = g.open;
  g.open = [];
  if (match(g, g.cells[a], g.cells[i])) { // LH2: a pair scores and keeps the turn
    g.taken[a] = g.taken[i] = u;
    g.scores[u]++;
    const text = `lật trúng cặp ${g.dom ? `${face(g, g.cells[a])} và ` : ''}${face(g, g.cells[i])}`;
    if (g.endless && g.taken.every(Boolean)) { Object.assign(g, deal(g.cells.length, rng, g.dom)); return { g, text: `${text}. Hết bàn, ra bàn mới` }; } // KG3
    return { g, text };
  }
  g.shown = [a, i];
  g.turn = (g.turn + 1) % g.seats.length;
  return { g, text: 'lật trượt' };
}

export function timeout(g, rng) { // LH4
  const c = closed(g);
  return apply(g, g.seats[g.turn], { kind: 'flip', i: c[Math.floor(rng() * c.length)] }, rng);
}

export function end(g) {
  if (!g.stopped && !g.taken.every(Boolean)) return null;
  const winners = topOf(g.scores);
  return { winners, losers: g.seats.filter((u) => !winners.includes(u)), text: `${g.scores[winners[0]]} cặp` };
}

export function view(g) {
  const up = (i) => g.taken[i] || g.open.includes(i) || g.shown.includes(i);
  return { gid: g.gid, dom: !!g.dom, cols: g.cols, faces: g.cells.map((f, i) => (up(i) ? face(g, f) : null)), taken: g.taken, open: g.open, shown: g.shown, turn: g.seats[g.turn], scores: g.scores };
}
