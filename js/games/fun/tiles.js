// Which party games sit under which home tile. The screens and the how-to-play guide both read this.
export const TILE_KINDS = {
  fun: ['ice', 'tower', 'croc', 'pirate', 'greed', 'memory', 'oldmaid', 'gofish', 'bomb', 'twotruths', 'truthdare', 'ships', 'loto', 'slap', 'spot', 'gold'],
  words: ['quiz', 'wave', 'codes', 'draw'],
  bar: ['bluffdeck', 'liardice', 'gunpoker', 'roles', 'west', 'case'],
  // Hidden by the user's choice on 2026-12-24: code kept, move an id back to a tile to show it again.
  hidden: ['guess', 'whomost', 'bluffpoker', 'cheat'], // cheat is a Bài lá game: same idea as Bài nói dối
  board: ['ludo', 'oanquan', 'dots', 'estate', 'halma', 'domino', 'mahjong', 'tusac'],
};
