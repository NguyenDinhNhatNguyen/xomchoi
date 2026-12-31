// Cờ úp lật bài, rules L1-L8 in docs/board-rules.md.
import { makeFlip } from './flip.js';

export const id = 'banqi';
export const name = 'Cờ úp lật bài';
export const SIDES = ['Đi trước', 'Đi sau'];
export const CHAR = [{ K: '帥', A: '仕', E: '相', H: '傌', R: '俥', C: '炮', P: '兵' }, { K: '將', A: '士', E: '象', H: '馬', R: '車', C: '砲', P: '卒' }];
export const NAME = { K: 'Tướng', A: 'Sĩ', E: 'Tượng', H: 'Mã', R: 'Xe', C: 'Pháo', P: 'Tốt' };
const RANK = { K: 7, A: 6, E: 5, R: 4, H: 3, C: 2, P: 1 }; // L4
export const canCap = (a, b) => (a === 'K' && b === 'P' ? false : a === 'P' && b === 'K' ? true : RANK[a] >= RANK[b]);

export const { create, moves, apply, end, view, toMove } = makeFlip({
  w: 8, h: 4,
  set: { K: 1, A: 2, E: 2, R: 2, H: 2, C: 2, P: 5 },
  char: CHAR, name: NAME,
  colors: ['Đỏ', 'Đen'],
  cannon: true,
  canCap,
});
