// Cá sấu răng, CS1-CS4 in docs/fun-rules.md.
import { makePick } from './hidden-pick.js';
const G = makePick({ id: 'croc', name: 'Cá sấu răng', MIN: 2, MAX: 10, size: 13,
  MODES: [['one', 'Một người thua là hết ván'], ['last', 'Loại dần tới khi còn một người']],
  word: { spot: 'răng', press: 'ấn', boom: 'hàm sập', loseText: 'Bị cá sấu cắn', winText: '' } });
export const { id, name, MIN, MAX, MODES, create, waitingOn, apply, timeout, end, view } = G;
