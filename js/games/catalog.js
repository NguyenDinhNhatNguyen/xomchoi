// The menu: every game once, under one theme. Home, the "Đổi trò" dialog and the how-to-play guide all read this.
import { GAMES as FUN } from './fun/engine.js';
import { GAMES as DECK } from './deck/engine.js';
import { VARIANTS } from './board/engine.js';
import { MIN as WMIN, MAX as WMAX } from './wolf/engine.js';
import { MIN_PLAYERS, MAX_PLAYERS } from './liar/liar.js';
import { MIN as CMIN, MOST as CMAX } from './card/engine.js';
import { MIN as EMIN, MAX as EMAX } from './egg/engine.js';
import { SOLO } from './solo/engine.js';

export const GROUPS = [
  { id: 'hidden-side', name: 'Phe ẩn, lừa nhau', color: '#8b6cff', games: ['wolf', 'liar', 'west', 'case', 'gold', 'forge', 'fakeart', 'bluffdeck', 'gunpoker', 'roles', 'skull', 'wine'] },
  { id: 'cards', name: 'Đánh bài', color: '#e5484d', games: ['card', 'egg', 'tienlen', 'sam', 'phom', 'maubinh', 'tusac', 'tamcuc', 'xidach', 'poker', 'baicao', 'hearts', 'letter', 'feast', 'oldmaid', 'gofish', 'greed', 'trio', 'spy', 'rats', 'cuttle', 'regicide', 'fox', 'parade', 'safari', 'second', 'ninety', 'flags', 'haggis', 'tichu'] },
  { id: 'duel', name: 'Cờ hai người', color: '#e0b040', games: ['xiangqi', 'janggi', 'chess', 'caro', 'drop', 'go', 'draughts', 'breakthrough', 'lines', 'shobu', 'ganh', 'jungle', 'beasts', 'banqi', 'maths', 'dongson', 'sun', 'triarmy', 'army', 'hideout', 'shogi', 'morris', 'hex', 'walls', 'oanquan', 'ships', 'dandelion', 'chain', 'grapes', 'sticks', 'blackhole', 'triangle', 'bridges', 'lasso'] },
  { id: 'table', name: 'Cả nhà quanh bàn', color: '#2fb37a', games: ['conquest', 'island', 'land', 'rummi', 'ludo', 'estate', 'halma', 'mahjong', 'xqmahjong', 'dots', 'loto', 'baucua'] },
  { id: 'dice', name: 'Xúc xắc và domino', color: '#f08a3c', games: ['yacht', 'farkle', 'knuckle', 'qwixx', 'qwinto', 'rails', 'deca', 'tenzi', 'liardice', 'domino', 'train', 'forty'] },
  { id: 'luck', name: 'Nhanh tay, hên xui', color: '#22b8cf', games: ['stack', 'dash', 'hop', 'wall', 'ice', 'tower', 'croc', 'pirate', 'slap', 'spot', 'memory', 'bomb'] },
  { id: 'talk', name: 'Đoán và tám chuyện', color: '#e86fa3', games: ['witness', 'quiz', 'faces', 'jumble', 'rebus', 'songs', 'wave', 'codes', 'draw', 'relay', 'champ', 'twotruths', 'truthdare'] },
  { id: 'solo', name: 'Chơi một mình', color: '#7fb4ff', games: ['klondike', 'freecell', 'sudoku', 'mines', 'merge', 'dominocell', 'dungeon', 'pairs'] },
];
// Hidden by the user's choice on 2026-12-24: code kept, move an id into a group to show it again.
// court is now the role set "Triều đình" of roles (Mạo danh). superxo, order, callrow, knights are ways to play Cờ caro and Cờ vua now (EXTRA in board/engine.js); old rooms still open under these names.
export const HIDDEN = ['guess', 'whomost', 'bluffpoker', 'cheat', 'superxo', 'order', 'callrow', 'knights', 'court'];

const SINGLE = { wolf: ['Ma sói', WMIN, WMAX], liar: ['Ai là gián điệp', MIN_PLAYERS, MAX_PLAYERS], card: ['Một Lá', CMIN, CMAX], egg: ['Ổ Trứng Rồng', EMIN, EMAX] };
// screen: which ui module draws the game. null for an unknown id.
export function entry(id) {
  if (Object.hasOwn(SINGLE, id)) { const [name, min, max] = SINGLE[id]; return { id, screen: id, name, min, max }; }
  if (Object.hasOwn(SOLO, id)) return { id, screen: 'solo', name: SOLO[id].name, min: 1, max: 1 }; // opens at once, without a room
  if (Object.hasOwn(VARIANTS, id)) return { id, screen: 'board', name: VARIANTS[id].name, min: 2, max: 2 };
  for (const [screen, list] of [['deck', DECK], ['fun', FUN]]) if (Object.hasOwn(list, id)) return { id, screen, name: list[id].name, min: list[id].MIN, max: list[id].MAX };
  return null;
}
// Rooms made before the themes stored a tile name instead of a game.
const OLD = { fun: 'ice', words: 'quiz', bar: 'bluffdeck', board: 'xiangqi', deck: 'tienlen' };
export const roomGame = (meta, family) => entry(family?.kind) ?? entry(meta?.game) ?? entry(OLD[meta?.game]);

export const groupOf = (id) => GROUPS.find((g) => g.games.includes(id)) ?? null;
export const seatsText = (e) => (e.min === e.max ? `${e.min} người` : `${e.min}-${e.max} người`);
