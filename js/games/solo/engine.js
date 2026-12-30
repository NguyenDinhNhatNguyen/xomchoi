// Games for one player on one device: no room, nothing sent to the server.
// A module has create(mode, rng), act(state, action, rng) -> new state or throws, status(state) -> null | 'won' | 'lost' | 'over'.
import * as klondike from './klondike.js';
import * as freecell from './freecell.js';
import * as sudoku from './sudoku.js';
import * as mines from './mines.js';
import * as merge from './merge.js';
import * as dominocell from './dominocell.js';
import * as dungeon from './dungeon.js';
import * as pairs from './pairs.js';

export const SOLO = { klondike, freecell, sudoku, mines, merge, dominocell, dungeon, pairs };
