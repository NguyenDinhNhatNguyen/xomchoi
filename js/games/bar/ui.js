// Quán Nói Dối tile: bluff games with the shared mousetrap, on the Góc Tiệc engine and screens.
import { TILE_KINDS } from '../fun/tiles.js';
import { makeMount } from '../fun/ui.js';

export const info = { id: 'bar', name: 'Quán Nói Dối', min: 2, max: 6, color: '#c98a3c' };
export const mount = makeMount(TILE_KINDS.bar);
