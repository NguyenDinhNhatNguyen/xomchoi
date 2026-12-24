// Đoán chữ tile: the word games share the Góc Tiệc engine and screens.
import { TILE_KINDS } from '../fun/tiles.js';
import { makeMount } from '../fun/ui.js';

export const info = { id: 'words', name: 'Đoán chữ', min: 1, max: 16, color: '#e86fa3' };
export const mount = makeMount(TILE_KINDS.words);
