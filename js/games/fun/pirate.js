// Hải tặc đâm thùng, HT1-HT4 in docs/fun-rules.md.
import { makePick } from './hidden-pick.js';
const G = makePick({ id: 'pirate', name: 'Hải tặc đâm thùng', MIN: 2, MAX: 8, size: 24,
  MODES: [['lose', 'Hải tặc bật trúng ai thì người đó thua'], ['win', 'Hải tặc bật trúng ai thì người đó thắng']],
  word: { spot: 'lỗ', press: 'cắm kiếm vào', boom: 'hải tặc bật ra', loseText: 'Làm hải tặc bật ra', winText: 'Làm hải tặc bật ra' } });
export const { id, name, MIN, MAX, MODES, create, waitingOn, apply, timeout, end, view } = G;
