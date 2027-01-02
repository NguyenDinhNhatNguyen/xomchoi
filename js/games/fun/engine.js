// Shared rules for the party games, F1-F3 in docs/fun-rules.md: turns, the log, the result. No points.
// Each game module exports create, waitingOn, apply, timeout, end, view, and optionally deadline (a clock of its own).
import * as guess from './guess.js';
import * as memory from './memory.js';
import * as oldmaid from './oldmaid.js';
import * as gofish from './gofish.js';
import * as bomb from './bomb.js';
import * as whomost from './whomost.js';
import * as twotruths from './twotruths.js';
import * as truthdare from './truthdare.js';
import * as ships from './ships.js';
import * as faces from './faces.js';
import * as ludo from './ludo.js';
import * as oanquan from './oanquan.js';
import * as dots from './dots.js';
import * as liardice from './liardice.js';
import * as quiz from './quiz.js';
import * as jumble from './jumble.js';
import * as rebus from './rebus.js';
import * as songs from './songs.js';
import * as witness from './witness.js';
import * as relay from './relay.js';
import * as forge from './forge.js';
import * as fakeart from './fakeart.js';
import * as champ from './champ.js';
import * as wall from './wall.js';
import { game as stack } from './stack.js';
import { game as dash } from './dash.js';
import { game as hop } from './hop.js';
import * as land from './land.js';
import * as island from './island.js';
import * as conquest from './conquest.js';
import * as wave from './wave.js';
import * as codes from './codes.js';
import * as draw from './draw.js';
import * as estate from './estate.js';
import * as halma from './halma.js';
import * as domino from './domino.js';
import * as mahjong from './mahjong.js';
import * as tusac from './tusac.js';
import * as tamcuc from './tamcuc.js';
import * as xqmahjong from './xqmahjong.js';
import * as loto from './loto.js';
import * as slap from './slap.js';
import * as spot from './spot.js';
import * as gold from './gold.js';
import * as bluffdeck from './bluffdeck.js';
import * as bluffpoker from './bluffpoker.js';
import * as roles from './roles.js';
import * as west from './west.js';
import * as casefile from './case.js';
import * as gunpoker from './gunpoker.js';
import * as greed from './greed.js';
import * as ice from './ice.js';
import * as tower from './tower.js';
import * as croc from './croc.js';
import * as pirate from './pirate.js';
import * as knuckle from '../dice/knuckle.js';
import * as yacht from '../dice/yacht.js';
import * as farkle from '../dice/farkle.js';
import * as deca from '../dice/deca.js';
import * as qwixx from '../dice/qwixx.js';
import * as qwinto from '../dice/qwinto.js';
import * as rails from '../dice/rails.js';
import { game as tenzi } from '../dice/tenzi.js';
import * as train from '../domino/train.js';
import * as forty from '../domino/forty.js';
import * as trio from '../tay/trio.js';
import * as skull from '../tay/skull.js';
import * as wine from '../tay/wine.js';
import * as spy from '../tay/spy.js';
import * as rats from '../tay/rats.js';
import * as cuttle from '../tay/cuttle.js';
import * as regicide from '../tay/regicide.js';
import * as fox from '../tay/fox.js';
import * as parade from '../tay/parade.js';
import * as safari from '../tay/safari.js';
import * as second from '../tay/second.js';
import * as ninety from '../tay/ninety.js';
import * as flags from '../tay/flags.js';
import * as haggis from '../tay/haggis.js';
import * as tichu from '../tay/tichu.js';
import * as rummi from '../tay/rummi.js';

export const GAMES = { trio, skull, wine, spy, rats, cuttle, regicide, fox, parade, safari, second, ninety, flags, haggis, tichu, rummi, train, forty, knuckle, yacht, farkle, deca, qwixx, qwinto, rails, tenzi, guess, memory, oldmaid, gofish, bomb, whomost, twotruths, truthdare, ships, faces, ludo, oanquan, dots, liardice, quiz, jumble, rebus, songs, witness, relay, forge, fakeart, champ, wall, stack, dash, hop, land, island, conquest, wave, codes, draw, estate, halma, domino, mahjong, tusac, tamcuc, xqmahjong, loto, slap, spot, gold, bluffdeck, bluffpoker, roles, west, case: casefile, gunpoker, greed, ice, tower, croc, pirate };

export function createGame({ seats, kind, opts = {}, rng = Math.random }) {
  const v = GAMES[kind];
  if (!v) throw new Error('Không có trò này');
  if (seats.length < v.MIN || seats.length > v.MAX) throw new Error(`${v.name} cần ${v.MIN}-${v.MAX} người`);
  const s = { kind, opts, seats: [...seats], g: v.create(seats, opts, rng), phase: 'play', result: null, lines: [], step: 0 };
  const e = v.end(s.g);
  if (e) finish(s, e);
  return s;
}

function finish(s, e) {
  s.phase = 'over';
  s.result = { winners: e.winners ?? [], losers: e.losers ?? [], text: e.text };
}

function after(s, r) {
  s.g = r.g;
  s.step++;
  if (r.text) s.lines.push({ uid: r.by, text: r.text });
  if (s.lines.length > 60) s.lines.splice(0, s.lines.length - 60); // only the tail is shown; long games (Tỷ phú) would grow the room state forever
  const e = GAMES[s.kind].end(s.g);
  if (e) finish(s, e);
  return s;
}

export function submit(state, u, act, rng = Math.random) {
  if (state.phase !== 'play') throw new Error('Ván đã xong');
  if (!state.seats.includes(u)) throw new Error('Bạn không chơi ván này');
  const s = structuredClone(state);
  const r = GAMES[s.kind].apply(s.g, u, act, rng);
  return after(s, { ...r, by: r.by ?? u });
}

// KG4: the host ends a game that was started without a limit.
export function stop(state) {
  if (state.phase !== 'play' || !state.opts?.rules?.endless || !GAMES[state.kind].stop) throw new Error('Chỉ dừng được ván không giới hạn');
  const s = structuredClone(state);
  GAMES[s.kind].stop(s.g);
  return after(s, { g: s.g, by: null, text: 'Chủ phòng kết thúc ván' });
}

// F2: the clock ran out on whoever the game waits for.
export function timeout(state, rng = Math.random) {
  if (state.phase !== 'play') return state;
  const s = structuredClone(state);
  const v = GAMES[s.kind];
  const by = v.waitingOn(s.g)[0];
  const r = v.timeout(s.g, rng);
  return after(s, { ...r, by: r.by ?? by });
}

export function privateFor(s, u) {
  if (!s.seats.includes(u)) return null;
  const v = GAMES[s.kind];
  return { view: v.view(s.g, u), waiting: s.phase === 'play' && v.waitingOn(s.g).includes(u) };
}

export function publicFor(s) {
  const v = GAMES[s.kind];
  return {
    kind: s.kind, opts: s.opts, seats: s.seats, phase: s.phase, result: s.result,
    lines: s.lines.slice(-30), step: s.step, waiting: s.phase === 'play' ? v.waitingOn(s.g) : [], view: v.view(s.g, null),
  };
}
