// Một Lá decks. A card is { id, color: 'r'|'y'|'g'|'b'|null, v }. A card with no colour is played on anything.
export const COLORS = ['r', 'y', 'g', 'b'];
export const DARK = ['p', 't', 'o', 'v']; // Hai mặt, dark side (F3)
export const COLOR_NAME = { r: 'Đỏ', y: 'Vàng', g: 'Xanh lá', b: 'Xanh dương', p: 'Hồng', t: 'Xanh ngọc', o: 'Cam', v: 'Tím' };
export const SHAPE = { r: '▲', y: '●', g: '■', b: '◆', p: '♥', t: '✚', o: '⬢', v: '✦' }; // second cue for colour-blind players
export const LABEL = {
  skip: 'Cấm', rev: 'Đảo', d2: '+2', wild: 'Đổi màu', wd4: '+4', blank: 'Lá trắng',
  shield: 'Khiên', tgt4: 'Chỉ định +4', storm: 'Lốc xoáy', purge: 'Xả màu', trade: 'Đổi bài', skip2: 'Cấm 2', tgt2: 'Chỉ định +2',
  d1: '+1', flip: 'Lật', wd2: 'Đổi màu +2', spin: 'Vòng quay', d5: '+5', skipall: 'Cấm hết', roulette: 'Quay màu', cd4: '+4', rd4: 'Đảo +4', d6: '+6', d10: '+10',
};

function builder() {
  const d = [];
  const add = (color, v, n = 1) => { for (let k = 0; k < n; k++) d.push({ id: 'k' + d.length, color, v }); };
  return [d, add];
}

// Expansion cards M1-M5 (docs/card-rules.md nhóm 2).
const addExt = (add) => { add(null, 'shield', 2); add(null, 'tgt4', 2); add(null, 'storm', 2); for (const c of COLORS) { add(c, 'purge'); add(c, 'trade'); } };

export function classicDeck({ blanks = 0, ext = false } = {}) {
  const [d, add] = builder();
  for (const c of COLORS) {
    add(c, '0');
    for (let n = 1; n <= 9; n++) add(c, String(n), 2);
    for (const v of ['skip', 'rev', 'd2']) add(c, v, 2);
  }
  add(null, 'wild', 4);
  add(null, 'wd4', 4);
  add(null, 'blank', blanks);
  if (ext) addExt(add);
  return d;
}

// E4: the classic deck and two spin cards of each colour.
export const spinDeck = () => [...classicDeck(), ...COLORS.flatMap((color) => [1, 2].map((k) => ({ id: `s${color}${k}`, color, v: 'spin' })))];
// E5: two classic decks.
export const crowdDeck = () => [...classicDeck(), ...classicDeck().map((c) => ({ ...c, id: 'x' + c.id }))];

// B2: 56 cards.
export function blitzDeck({ ext = false } = {}) {
  const [d, add] = builder();
  for (const c of COLORS) {
    for (let n = 1; n <= 9; n++) add(c, String(n));
    for (const v of ['skip', 'rev', 'd2']) add(c, v);
  }
  add(null, 'wild', 4);
  add(null, 'wd4', 4);
  if (ext) addExt(add);
  return d;
}

// W2: 112 colourless cards.
export function allWildDeck() {
  const [d, add] = builder();
  for (const [v, n] of [['wild', 28], ['skip', 20], ['skip2', 12], ['rev', 16], ['d2', 16], ['wd4', 12], ['tgt2', 8]]) add(null, v, n);
  return d;
}

export const points = (c) => (/^\d$/.test(c.v) ? Number(c.v) : c.color ? 20 : 50);

// S2: 144 cards.
export function mercyDeck() {
  const [d, add] = builder();
  for (const c of COLORS) {
    for (let n = 0; n <= 9; n++) add(c, String(n), 2);
    for (const v of ['skip', 'rev', 'd2', 'cd4', 'skipall', 'purge']) add(c, v, 2);
  }
  for (const v of ['rd4', 'd6', 'd10', 'roulette']) add(null, v, 4);
  return d;
}

// F2-F4: 112 cards, each with a light face and a dark face (alt) paired at random.
export function flipDeck(rng = Math.random) {
  const side = (colors, extra) => {
    const [d, add] = builder();
    for (const c of colors) {
      for (let n = 1; n <= 9; n++) add(c, String(n), 2);
      for (const v of extra) add(c, v, 2);
    }
    return d;
  };
  const light = side(COLORS, ['d1', 'rev', 'skip', 'flip']);
  for (let k = 0; k < 4; k++) light.push({ color: null, v: 'wild' }, { color: null, v: 'wd2' });
  const dark = side(DARK, ['d5', 'rev', 'skipall', 'flip']);
  for (let k = 0; k < 4; k++) dark.push({ color: null, v: 'wild' }, { color: null, v: 'roulette' });
  for (let i = dark.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [dark[i], dark[j]] = [dark[j], dark[i]]; }
  return light.map((c, i) => ({ id: 'k' + i, color: c.color, v: c.v, alt: { color: dark[i].color, v: dark[i].v } }));
}