// Đại chiến muông thú, rules MT1-MT12 in docs/board-rules.md. i = row * 8 + col, side 0 starts at the bottom and moves up.
// V Voi, L Lạc đà, N Ngựa, C Chó, M Mèo, T Thỏ. A turn is up to four steps, sent one at a time.
import { cellName } from './coords.js';
export const id = 'beasts', name = 'Đại chiến muông thú', SIDES = ['Vàng', 'Bạc'];
export const NAME = { V: 'Voi', L: 'Lạc đà', N: 'Ngựa', C: 'Chó', M: 'Mèo', T: 'Thỏ' }, POWER = { V: 6, L: 5, N: 4, C: 3, M: 2, T: 1 };
export const shoves = (a, b) => POWER[a] > POWER[b];
export const FACE = { V: '🐘', L: '🐫', N: '🐴', C: '🐶', M: '🐱', T: '🐰' };
const TRAPS = [18, 21, 42, 45], TURNS = 300;
const NEAR = Array.from({ length: 64 }, (_, i) => { const c = i % 8, out = []; if (i > 7) out.push(i - 8); if (i < 56) out.push(i + 8); if (c) out.push(i - 1); if (c < 7) out.push(i + 1); return out; });
const nm = (i) => cellName(i, 8, 8);

const sign = (cells, turn) => { let a = 7, b = 11; for (let i = 0; i < 64; i++) { const c = cells[i], v = c ? POWER[c.p] + (c.s ? 6 : 0) : 0; a = (Math.imul(a, 31) + v) | 0; b = (Math.imul(b, 131) + v * 7 + i) | 0; } return `${turn}${(a >>> 0).toString(36)}.${(b >>> 0).toString(36)}`; };
const begin = (g, turn) => ({ ...g, turn, left: 4, start: g.cells, seen: { ...g.seen, [sign(g.cells, turn)]: (g.seen[sign(g.cells, turn)] ?? 0) + 1 } });
const blank = { phase: 'play', turn: 0, left: 4, turns: 0, start: null, seen: {}, result: null, last: null };

export function create() {
  const cells = Array(64).fill(null), front = 'MCNVLNCM';
  for (let c = 0; c < 8; c++) { cells[48 + c] = { s: 0, p: front[c] }; cells[56 + c] = { s: 0, p: 'T' }; cells[8 + c] = { s: 1, p: front[7 - c] }; cells[c] = { s: 1, p: 'T' }; }
  return { ...blank, phase: 'setup', cells };
}
export const parse = (rows, turn = 0) => begin({ ...blank, cells: rows.join('').split('').map((x) => (x === '.' ? null : { s: x === x.toUpperCase() ? 0 : 1, p: x.toUpperCase() })) }, turn);

const friend = (cells, i, s) => NEAR[i].some((j) => cells[j]?.s === s);
export const frozen = (cells, i) => { const c = cells[i]; return !friend(cells, i, c.s) && NEAR[i].some((j) => cells[j] && cells[j].s !== c.s && POWER[cells[j].p] > POWER[c.p]); }; // MT6
const weaker = (cells, a, e) => cells[e] && cells[e].s !== cells[a].s && POWER[cells[e].p] < POWER[cells[a].p];

function slide(cells, from, to, lost) { // one piece one square, then the traps (MT7)
  cells[to] = cells[from]; cells[from] = null;
  for (const t of TRAPS) if (cells[t] && !friend(cells, t, cells[t].s)) { lost.push(cells[t]); cells[t] = null; }
}
const steps = (g) => { // every step, before the rule on repeated positions
  const { cells, turn, left } = g, out = [];
  for (let a = 0; a < 64; a++) {
    const c = cells[a];
    if (c?.s !== turn || frozen(cells, a)) continue;
    const prey = left >= 2 ? NEAR[a].filter((e) => weaker(cells, a, e)) : [];
    for (const t of NEAR[a]) {
      if (cells[t]) continue;
      if (c.p !== 'T' || t - a !== (turn === 0 ? 8 : -8)) out.push({ key: `${a}-${t}`, from: a, to: t, label: 'Đi thường' });
      for (const e of prey) if (c.p !== 'T') out.push({ key: `l:${a}-${t}-${e}`, from: a, to: t, two: true, label: `Kéo ${NAME[cells[e].p]} ở ${nm(e)} theo` });
    }
    for (const e of prey) for (const t of NEAR[e]) if (!cells[t]) out.push({ key: `p:${a}-${e}-${t}`, from: e, to: t, two: true, label: `Dùng ${NAME[c.p]} ở ${nm(a)} để đẩy` });
  }
  return out;
};
function walk(g, key) {
  const cells = [...g.cells], lost = [], [x, y, z] = key.replace(/^.:/, '').split('-').map(Number);
  if (key[0] === 'p') { slide(cells, y, z, lost); slide(cells, x, y, lost); return { cells, lost, used: 2 }; }
  if (key[0] === 'l') { slide(cells, x, y, lost); if (cells[z]) slide(cells, z, x, lost); return { cells, lost, used: 2 }; }
  slide(cells, x, y, lost);
  return { cells, lost, used: 1 };
}
const same = (a, b) => a.every((c, i) => c === b[i] || (c && b[i] && c.p === b[i].p && c.s === b[i].s));
const mayEnd = (g, cells = g.cells) => !same(cells, g.start) && (g.seen[sign(cells, 1 - g.turn)] ?? 0) < 2; // MT8

const legal = (g) => steps(g).filter((m) => g.left > (m.two ? 2 : 1) || mayEnd(g, walk(g, m.key).cells));
export function moves(g, side) {
  if (side !== g.turn || g.result) return [];
  if (g.phase === 'setup') {
    const own = g.cells.flatMap((c, i) => (c?.s === side ? [i] : []));
    return [...own.flatMap((a) => own.filter((b) => g.cells[b].p !== g.cells[a].p).map((b) => ({ key: `${a}-${b}`, from: a, to: b }))), { key: 'ready', from: null, to: null, label: 'Xếp xong' }];
  }
  const out = legal(g);
  if (g.left < 4) { if (mayEnd(g)) out.push({ key: 'end', from: null, to: null, label: 'Xong lượt' }); out.push({ key: 'undo', from: null, to: null, label: 'Làm lại lượt' }); }
  return out;
}
export const end = (g) => g.result;
export const toMove = (g) => (g.result ? [] : [g.turn]);

function finish(g) { // MT9-MT12, checked in this order when a turn is over
  const me = g.turn, you = 1 - me, home = (s) => g.cells.slice(...(s === 0 ? [0, 8] : [56, 64])).some((c) => c?.p === 'T' && c.s === s), any = (s) => g.cells.some((c) => c?.p === 'T' && c.s === s);
  const done = (winner, reason) => ({ ...g, turn: you, left: 4, result: { winner, reason } });
  if (home(me)) return done(me, 'home');
  if (home(you)) return done(you, 'home');
  if (!any(you)) return done(me, 'rabbits');
  if (!any(me)) return done(you, 'rabbits');
  const n = begin({ ...g, turns: g.turns + 1 }, you);
  if (!legal(n).length) return { ...n, result: { winner: me, reason: 'nomoves' } };
  return n.turns >= TURNS ? { ...n, result: { winner: null, reason: 'toolong' } } : n;
}
const play = (g, key) => { const w = walk(g, key), n = { ...g, cells: w.cells, left: g.left - w.used, seen: w.lost.length ? {} : g.seen }; return { g: n.left ? n : finish(n), lost: w.lost }; }; // after a loss old positions cannot come back
export function apply(g, side, key) {
  const m = moves(g, side).find((x) => x.key === key);
  if (!m) throw new Error('Nước đi không hợp lệ');
  const say = (text, n, cap = false) => ({ g: n, cap, check: false, text: `${SIDES[side]} ${text}` });
  if (key === 'ready') return say('xếp quân xong', side === 0 ? { ...g, turn: 1, last: null } : begin({ ...g, phase: 'play', last: null }, 0));
  if (key === 'end') return say('kết thúc lượt', finish(g));
  if (key === 'undo') return say('làm lại lượt', { ...g, cells: g.start, left: 4, last: null, seen: g.keep ?? g.seen });
  if (g.phase === 'setup') { const cells = [...g.cells]; [cells[m.from], cells[m.to]] = [cells[m.to], cells[m.from]]; return say(`đổi chỗ ${nm(m.from)} với ${nm(m.to)}`, { ...g, cells, last: { from: m.from, to: m.to } }); }
  const who = g.cells[m.from], r = play(g.left === 4 ? { ...g, keep: g.seen } : g, key), [x, y, z] = key.replace(/^.:/, '').split('-').map(Number);
  const what = key[0] === 'p' ? `${NAME[g.cells[x].p]} ${nm(x)} đẩy ${NAME[who.p]} ${nm(y)}-${nm(z)}` : key[0] === 'l' ? `${NAME[who.p]} ${nm(x)}-${nm(y)} kéo theo ${NAME[g.cells[z].p]} ${nm(z)}` : `${NAME[who.p]} ${nm(x)}-${nm(y)}`;
  return say(what + r.lost.map((c) => `, ${NAME[c.p]} ${SIDES[c.s]} sập bẫy`).join(''), { ...r.g, last: { from: m.from, to: m.to } }, r.lost.length > 0);
}

// ---------- bot: looks for the best whole turn, a few good starts at a time ----------
const WORTH = { V: 20, L: 14, N: 9, C: 5, M: 4, T: 3 }, RUN = [0, 0.1, 0.3, 0.6, 1.2, 2.5, 6, 400];
function rate(cells, me) { // me has just finished a turn
  let n = 0;
  for (let i = 0; i < 64; i++) {
    const c = cells[i];
    if (!c) continue;
    let v = WORTH[c.p];
    const stuck = frozen(cells, i), row = c.s === 0 ? 7 - (i >> 3) : i >> 3;
    if (c.p === 'T') {
      v += stuck ? RUN[row] / 3 : RUN[row];
      if (c.s !== me && !stuck && row >= 3 && row < 7) { let k = i, open = true; for (let r = row; r < 7; r++) { k += c.s === 0 ? -8 : 8; if (cells[k]) open = false; } if (open) v += 150; } // it runs home next turn
    } else v += 0.12 * WORTH[c.p] * (stuck ? -1 : 0) - 0.15 * (Math.abs((i % 8) - 3.5) + Math.abs((i >> 3) - 3.5));
    if (TRAPS.some((t) => t === i || NEAR[t].includes(i)) && NEAR[i].some((j) => cells[j] && cells[j].s !== c.s && POWER[cells[j].p] > POWER[c.p])) v -= WORTH[c.p] * 0.25;
    n += c.s === me ? v : -v;
  }
  return n;
}
export function pick(g, side, level, rng, ms = 500) {
  if (g.phase === 'setup') return 'ready';
  const wide = { easy: 4, medium: 14, hard: 40 }[level], noise = level === 'easy' ? 6 : 0.05, stop = Date.now() + ms;
  const value = (n) => (n.result ? (n.result.winner === side ? 1e6 : n.result.winner == null ? 0 : -1e6) : rate(n.cells, side)) + rng() * noise;
  let best = g.left < 4 && mayEnd(g) ? { v: value(finish(g)), key: 'end' } : { v: -Infinity, key: null }, beam = [{ g, key: null }];
  while (beam.length) {
    const next = [], known = new Set();
    for (const b of beam) for (const m of legal(b.g)) {
      if (best.key && Date.now() > stop) break;
      const n = play(b.g, m.key).g, over = n.turn !== side || n.result, mark = over ? '' : sign(n.cells, n.left), key = b.key ?? m.key;
      if (!over && known.has(mark)) continue;
      known.add(mark);
      const v = value(n);
      if (over || mayEnd(n)) { const w = over ? v : value(finish(n)); if (w > best.v) best = { v: w, key }; }
      if (!over) next.push({ g: n, key, v });
    }
    beam = Date.now() > stop ? [] : next.sort((a, b) => b.v - a.v).slice(0, wide);
  }
  return best.key ?? moves(g, side)[0].key; // no way to finish from here: take the turn back
}
export const view = (g) => ({
  w: 8, h: 8, grid: 'plain', last: g.last, terrain: Array.from({ length: 64 }, (_, i) => (TRAPS.includes(i) ? 'trap' : null)),
  cells: g.cells.map((c, i) => (c ? { t: FACE[c.p], s: c.s, tag: `${NAME[c.p]} ${POWER[c.p]}`, ice: g.phase === 'play' && frozen(g.cells, i) } : null)),
  sideNames: SIDES.map((x, s) => (g.phase === 'setup' ? (s === g.turn ? `${x}, đang xếp quân` : x) : s === g.turn ? `${x}, còn ${g.left} bước` : x)),
  hint: g.phase === 'setup' ? 'Chạm hai quân của bạn để đổi chỗ, rồi bấm Xếp xong. Để nguyên cũng được.' : 'Chạm quân mình để đi, hoặc chạm quân địch yếu hơn đứng cạnh để đẩy.',
  note: 'Đưa một con Thỏ tới hàng cuối bên kia là thắng. Quân mờ đang bị đóng băng. Đứng trên ô bẫy mà không có bạn bên cạnh thì mất quân.',
});
