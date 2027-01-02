// Line drawings for the game tiles, one hand-drawn set instead of emoji.
// All on a 24x24 grid, 1.75 stroke, round ends. Main strokes follow the text colour,
// class "a" takes the tile colour (--tc), class "f" is a filled dot.
const dot = (x, y, a = true) => `<circle class="f${a ? ' a' : ''}" cx="${x}" cy="${y}" r="1.3"/>`;
const backCard = '<path d="M4.5 17V5.5A1.5 1.5 0 0 1 6 4h8"/>';
const front = '<rect x="7" y="6.5" width="11" height="14.5" rx="1.5"/>';

const ART = {
  // home tiles
  wolf: '<path d="M4 3l4.5 5h7L20 3l-.5 8 1.5 2-2 1-1 3L12 21.5 6 17l-1-3-2-1 1.5-2z"/><path d="M10 14.5l2 4 2-4"/><path class="a" d="M7.5 11.2l2.3 1M16.5 11.2l-2.3 1"/>',
  liar: '<path d="M5 4h14v7a7 7 0 0 1-14 0z"/><path class="a" d="M8 9h2.5M13.5 9H16M9.5 15c1.5-.8 3.5-.8 5 0"/>',
  card: `<path d="M4 8v11.5A1.5 1.5 0 0 0 5.5 21"/><rect x="7" y="3" width="12" height="17" rx="1.5"/><path class="a" d="M11.5 9 13.5 7.5v8"/>`,
  egg: '<path d="M12 3c-3.9 0-7 6-7 11a7 7 0 0 0 14 0c0-5-3.1-11-7-11z"/><path class="a" d="m6.5 12.5 3 1.5 2-2 2 2 3-1.5"/>',
  board: '<circle cx="12" cy="5.5" r="2.5"/><path d="M9.5 10h5M10.5 10c0 3-1.2 5-2.5 7h8c-1.3-2-2.5-4-2.5-7"/><path class="a" d="M6.5 17h11v3.5h-11z"/>',
  deck: '<path d="M12 3c-3 4-7 6.5-7 10a3.5 3.5 0 0 0 6 2.5c0 1.6-.6 3.2-2 4.5h6c-1.4-1.3-2-2.9-2-4.5a3.5 3.5 0 0 0 6-2.5c0-3.5-4-6-7-10z"/>',
  fun: '<path d="M12 3c3 0 5.5 2.9 5.5 6.5S14.5 16 12 16s-5.5-3-5.5-6.5S9 3 12 3z"/><path d="m11 16 1 1.5 1-1.5"/><path class="a" d="M12 17.5c-1.5 1.3 1.5 2.2 0 3.5"/>',
  words: '<path d="M4 4.5h16v11.5H10l-4 4v-4H4z"/><path class="a" d="M9.5 13.5 12 7.5l2.5 6M10.4 11.5h3.2"/>',
  bar: '<path d="M4 9h16v10H4z"/><path d="M4 13h16M8 9v10M12 9v10M16 9v10"/><path class="a" d="M5 9c1-3 3-5 7-5s6 2 7 5"/>', // the mousetrap box

  // Cờ
  caro: '<path d="M9 4v16M15 4v16M4 9h16M4 15h16"/><path class="a" d="m4.8 4.8 2.4 2.4m0-2.4L4.8 7.2"/><circle class="a" cx="12" cy="12" r="1.6"/>',
  xiangqi: '<circle cx="12" cy="12" r="8.5"/><circle class="a" cx="12" cy="12" r="5.5"/><path d="M10 10l4 4M14 10l-4 4"/>',
  chess: '<path d="M8.5 19.5c0-3.5 2.5-4.5 3-7.5l-3 1.5L7 11.5 11 7l.8-3 1.6 2.4C16 7.3 17.4 10.3 17 14l-.5 5.5"/><path class="a" d="M6.5 19.5h11"/><circle class="f a" cx="12.6" cy="9" r=".9"/>',
  shogi: '<path d="M12 3l5 2.5L19 21H5L7 5.5z"/><path class="a" d="M9.5 11h5M12 9v7M9.5 16h5"/>',
  banqi: '<circle cx="8.5" cy="12" r="5.5"/><circle class="a" cx="15.5" cy="12" r="5.5"/><path class="a" d="M13 9.5l5 5M13 14.5l5-5"/>',
  jungle: '<ellipse cx="12" cy="15.5" rx="4" ry="3.5"/><circle class="a" cx="6.5" cy="10" r="1.6"/><circle class="a" cx="9.5" cy="6.5" r="1.6"/><circle class="a" cx="14.5" cy="6.5" r="1.6"/><circle class="a" cx="17.5" cy="10" r="1.6"/>',
  go: '<path d="M3 9h18M3 15h18M9 3v18M15 3v18"/><circle class="f" cx="9" cy="9" r="3.4"/><circle class="f a" cx="15" cy="15" r="3.4"/><circle class="f a" cx="15" cy="9" r="3.4"/>',
  army: '<path d="M6 21V3.5"/><path class="a" d="M6 4h11l-2.5 3.5L17 11H6"/><path d="M3.5 21h5"/>',
  superxo: '<path d="M9 3v18M15 3v18M3 9h18M3 15h18"/><path class="a" d="M4.500 4.500l3 3M7.500 4.500l-3 3M16.500 16.500l3 3M19.500 16.500l-3 3"/><circle class="a" cx="12" cy="12" r="1.700"/>',
  order: '<path d="M4 5l3.500 3.500M7.500 5L4 8.500M10.200 10.200l3.500 3.500M13.700 10.200l-3.500 3.500M16.500 15.500L20 19M20 15.500L16.500 19"/><circle class="a" cx="18" cy="6.800" r="2"/><circle class="a" cx="6" cy="17.200" r="2"/>',
  callrow: '<path d="M4 4h16v16H4zM4 9.300h16M4 14.700h16"/><path class="a" d="M1.500 12h5M4.500 10l2 2-2 2M10 10.500l3 3M13 10.500l-3 3"/>',
  dandelion: '<path d="M12 10c.500 4 .200 7-1 11M12 10V3M12 10l5-5M12 10h7M12 10l5 5M12 10L7 5M12 10H5M12 10l-5 5"/><path class="a" d="M12 3h.010M17 5h.010M19 10h.010M17 15h.010M7 5h.010M5 10h.010M7 15h.010"/>',
  knights: '<path d="M8 15c0-3 2-3.500 2.500-5.500l-2 1L7.200 9l3-3 .600-2 1.200 1.700c1.800.700 2.700 2.700 2.500 5L14 15z"/><path class="a" d="M4 21v-3h16v3M4 4l3 3M7 4L4 7"/>',
  chain: '<rect x="3" y="3" width="6" height="6"/><rect x="9" y="9" width="6" height="6"/><rect x="15" y="15" width="6" height="6"/><path class="a" d="M6 4.700v2.600M11 11q1-1 2 0t-2 2h2M17 16.800h2l-1 1q1.500.500 0 1.500h-1"/>',
  grapes: '<circle cx="8" cy="9" r="2.200"/><circle cx="12.400" cy="9" r="2.200"/><circle cx="16.800" cy="9" r="2.200"/><circle cx="10.200" cy="13" r="2.200"/><circle cx="14.600" cy="13" r="2.200"/><circle cx="12.400" cy="17" r="2.200"/><path class="a" d="M12.400 6.500V3M12.400 4.500q3-3 6-1.500q-1.500 3-6 1.500"/>',
  sticks: '<path d="M12 3v4M8 9v4M12 9v4M16 9v4M4 15v5M8 15v5M12 15v5M16 15v5M20 15v5"/><path class="a" d="M14 19.500l8-3.500"/>',
  blackhole: '<circle cx="12" cy="5" r="2.500"/><circle cx="8.800" cy="10.700" r="2.500"/><circle cx="5.600" cy="16.400" r="2.500"/><circle cx="18.400" cy="16.400" r="2.500"/><circle cx="15.200" cy="10.700" r="2.500"/><circle class="f a" cx="12" cy="16.400" r="2.900"/>',
  triangle: '<path d="M6 5l12 0M6 5l6 15"/><path class="a" d="M18 5l-6 15" stroke-dasharray="2.500 2.500"/><circle class="f" cx="6" cy="5" r="1.700"/><circle class="f" cx="18" cy="5" r="1.700"/><circle class="f" cx="12" cy="20" r="1.700"/>',
  bridges: '<path d="M3 5l6-2 6 3 6-2v14l-6 3-6-3-6 2zM9 3v15M15 6v15M3 12l6-1 6 2 6-2"/><path class="a" d="M5.500 8.500q6.500-5 13 6M5.500 8.500h.010M18.500 14.500h.010"/>',
  lasso: '<circle class="f" cx="5" cy="19" r="1.500"/><circle class="f" cx="17" cy="7" r="1.500"/><path class="a" d="M5 19c1-8 5-1 7-6 .800-2 .600-3 1.500-4"/><circle class="a" cx="17" cy="7" r="4"/><circle class="f" cx="18" cy="19" r="1.500"/><circle class="f" cx="5" cy="6" r="1.500"/>',
  beasts: '<path d="M8 21v-4.500c-2.500-1-3.500-3-3.500-5.500a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5V21h-3v-4h-5.500v4z"/><path class="a" d="M4.500 11.500C3 12 2.500 13.500 2.500 15.500S3 18.500 4.500 18M9.500 6c1.500 1.500 1.500 4-.500 5.500M6 3.500V2M12 3.500V2M18 3.500V2"/><circle class="f a" cx="7" cy="10" r=".900"/>',
  drop: '<path d="M4 8h16v12H4z"/><circle cx="8" cy="16.5" r="1.7"/><circle cx="16" cy="16.5" r="1.7"/><circle class="a" cx="12" cy="16.5" r="1.7"/><circle class="a" cx="12" cy="11.8" r="1.7"/><path class="a" d="M12 2v4.5M10.4 5l1.6 1.6L13.6 5"/>',
  breakthrough: '<path d="M4 20v-4h16v4M7 16v-3M17 16v-3"/><path class="a" d="M12 17V4M7.5 8.5L12 4l4.5 4.5"/>',
  lines: '<circle cx="6" cy="7" r="2.6"/><circle cx="12" cy="12" r="2.6"/><circle cx="18" cy="17" r="2.6"/><path class="a" d="M8 8.7l2 1.6M14 13.7l2 1.6M5 18h4M15 6h4"/>',
  draughts: '<ellipse cx="12" cy="8" rx="7" ry="3"/><path d="M5 8v3c0 1.7 3.1 3 7 3s7-1.3 7-3V8"/><path class="a" d="M5 13.5v3c0 1.7 3.1 3 7 3s7-1.3 7-3v-3"/>',
  ganh: '<path d="M4 4h16v16H4zM4 12h16M12 4v16"/><path class="a" d="M4 4l16 16M20 4 4 20"/>',
  maths: '<circle cx="8" cy="8" r="5"/><circle class="a" cx="16.500" cy="16.500" r="5"/><path d="M6 8h4M8 6v4"/><path class="a" d="M15 15l3 3M18 15l-3 3"/>',
  sun: '<circle class="a" cx="12" cy="12" r="4.500"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M18.700 5.300l-2.100 2.100M7.400 16.600l-2.100 2.100"/>',
  dongson: '<circle cx="12" cy="12" r="9.500"/><circle cx="12" cy="12" r="6.500"/><path class="a" d="M12 6.500l1.300 3.800 4-.6-3 2.300 2.400 3.200-3.700-1.400L12 17.500l-1-3.700-3.700 1.400 2.400-3.200-3-2.300 4 .6z"/>',
  janggi: '<path d="M8.500 3.500h7l5 5v7l-5 5h-7l-5-5v-7z"/><path class="a" d="M8 8l8 8M16 8l-8 8M12 7v10"/>',
  shobu: '<path d="M3 3h8v7H3zM13 3h8v7h-8zM3 14h8v7H3zM13 14h8v7h-8z"/><circle class="a" cx="7" cy="17.500" r="1.800"/><path class="a" d="M16.500 19.500V16M15 17l1.500-1.500L18 17"/>',
  hideout: '<path d="M4 21V6h3.500v2.500h3V6h3v2.500h3V6H20v15z"/><path class="a" d="M9.500 13a2.500 2.500 0 1 1 3.500 2.300c-.8.400-1 .8-1 1.700M12 18.900v.2"/>',
  morris: '<path d="M3.5 3.5h17v17h-17zM8 8h8v8H8z"/><path class="a" d="M12 3.5V8M12 16v4.5M3.5 12H8M16 12h4.5"/>',
  hex: '<path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z"/><path class="a" d="M12 8.5l3 1.75v3.5L12 15.5l-3-1.75v-3.5z"/>',
  triarmy: '<path d="M2 15h20l-3 5H5z"/><path d="M8 15v-4h7v4"/><path class="a" d="M12 2l1.3 2.7 3 .3-2.2 2 .6 2.9L12 8.5 9.3 9.9l.6-2.9-2.2-2 3-.3z"/>',
  walls: '<path d="M4 4h16v16H4z"/><path class="a" d="M9.5 4v10M4 14h11"/><circle cx="15" cy="9" r="2"/>',

  // Bài lá
  tienlen: `${backCard}${front}<path class="a" d="M11 11.5a1.75 1.75 0 1 1 3 1.2L11 16.5h3.5"/>`,
  xidach: `${backCard}${front}<path class="a" d="m10.5 17 2-6 2 6M11.2 15h2.6"/>`,
  sam: `${backCard}${front}<path class="a" d="M14.6 11.200c-.4-.9-1.100-1.400-2-1.400-1.100 0-1.900.6-1.900 1.600 0 2.200 4 1.200 4 3.500 0 1-.9 1.700-2.100 1.700-1 0-1.800-.5-2.200-1.400"/>`,
  phom: '<path d="M3.5 8.500 8 7l3.500 11-4.500 1.500zM9.500 6h5v12h-5zM16 7l4.500 1.500L17 19.500 12.500 18z"/><path class="a" d="M12 9.500v3"/>',
  maubinh: '<path d="M8 3.500h8v4.500H8zM4.5 9.700h15v4.500h-15zM4.500 16h15v4.500h-15z"/><path class="a" d="M12 3.500v4.500M9.500 9.700v4.500M14.500 9.700v4.500M9.500 16v4.500M14.500 16v4.500"/>',
  poker: '<circle cx="12" cy="12" r="8.5"/><circle class="a" cx="12" cy="12" r="4.5"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3"/>',
  baicao: `${backCard}${front}<path class="a" d="M11 10.6c.4-.8 1-1.1 1.7-1.1 1 0 1.7.6 1.7 1.4s-.8 1.4-1.8 1.4c1.1 0 1.9.6 1.9 1.5s-.8 1.5-1.9 1.5c-.8 0-1.4-.4-1.8-1.1"/>`,
  baucua: `<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>${dot(12, 7.4)}${dot(7.5, 13)}${dot(16.5, 13)}`,
  cheat: `${backCard}${front}<path class="a" d="M11 11.5a1.6 1.6 0 1 1 2.4 1.4c-.5.3-.9.7-.9 1.3"/>${dot(12.5, 17.3)}`,
  hearts: '<path class="a" d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  court: '<path d="M5 17 4 7.5l4.5 3.5L12 4.5l3.5 6.5L20 7.5 19 17z"/><path class="a" d="M5 20.5h14"/>',
  letter: '<rect x="3" y="5.5" width="18" height="13" rx="1"/><path class="a" d="m3.5 6.5 8.5 6.5 8.5-6.5"/>',
  feast: '<path d="M4 12h16c0 4.4-3.6 8-8 8s-8-3.6-8-8z"/><path class="a" d="m13 3.5-2.5 8.5M18 4.5l-5 7.5"/>',

  // Góc Tiệc and Đoán chữ
  guess: '<path d="M9.5 4 7.5 20M16.5 4l-2 16M4.5 9h15M3.5 15h15"/>',
  memory: '<rect x="3" y="5" width="8" height="14" rx="1.2"/><rect x="13" y="5" width="8" height="14" rx="1.2"/><path d="M5.5 8.5l3 2.5-3 2.5 3 2.5"/><circle class="a" cx="17" cy="12" r="2"/>',
  oldmaid: `<path d="M6.5 13C3 12.5 2.5 8.5 4 6c2 0 3.5 1 4.5 3C9 6 10 4 12 2.5 14 4 15 6 15.5 9c1-2 2.5-3 4.5-3 1.5 2.5 1 6.5-2.5 7"/><path d="M6.5 13h11v2.5a5.5 5.5 0 0 1-11 0z"/><path d="M9.5 17.5q2.5 2 5 0"/>${dot(9.8, 15)}${dot(14.2, 15)}${dot(4, 6)}${dot(12, 2.5)}${dot(20, 6)}`, // a jester's cap and grin
  gofish: `<path d="M16 12c-2.5 3.8-8.5 4.3-12 0 3.5-4.3 9.5-3.8 12 0zM16 12l4.5-3.5v7z"/>${dot(8, 11.2)}`,
  bomb: '<circle cx="11" cy="14" r="6.5"/><path d="M15.5 9.5 17 8"/><path class="a" d="m18.8 6.2 1.2-1.2M19.3 9h1.7M16.2 4.7V3"/>',
  whomost: '<circle cx="11" cy="8" r="3.2"/><path d="M5 20.5c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path class="a" d="M19.5 3.5 16 7M19.5 3.5h-3M19.5 3.5v3"/>',
  twotruths: '<path d="m4 6.5 1.5 1.5 3-3M4 12.5 5.5 14l3-3"/><path class="a" d="m4.5 18 3 3m0-3-3 3"/><path d="M11.5 6.5H20M11.5 12.5H20M11.5 19.5H20"/>',
  truthdare: '<circle cx="12" cy="13" r="8"/><path d="M12 5v16M4 13h16M6.3 7.3l11.4 11.4M17.7 7.3 6.3 18.7"/><path class="a" d="M10.5 2h3L12 4.5z"/>',
  faces: '<path d="M4 4h16v16H4z"/><circle cx="12" cy="11.5" r="4"/><path d="M6.5 20c.6-3 2.8-4 5.5-4s4.9 1 5.5 4"/><path class="a" d="M7.5 9.5c0-5 9-5 9 0"/><path class="a" d="M10 11.5h.01M14 11.5h.01"/>',
  ships: '<path d="M3 15h18l-2.5 5h-13z"/><path d="M7 15v-4h8l2 4"/><path class="a" d="M11 11V4l4 2-4 1.5"/>',
  bluffdeck: '<rect x="3" y="6" width="9" height="13" rx="1.2"/><rect x="9" y="4" width="9" height="13" rx="1.2"/><path class="a" d="M15 19h6v2h-6zM16 19v-2.5M20 19v-2.5"/>', // cards and the trap
  bluffpoker: '<rect x="3" y="5" width="9" height="13" rx="1.2"/><rect x="8" y="7" width="9" height="13" rx="1.2"/><path class="a" d="M19 6v8M19 17v1.5"/>', // cards and a bold claim mark
  roles: '<rect x="4" y="4" width="9" height="14" rx="1.2"/><rect x="11" y="6" width="9" height="14" rx="1.2"/><path class="a" d="M13 12q2.5-2 5 0-1 3-2.5 2-1.5 1-2.5-2z"/>', // role cards with a mask
  fox: '<path d="M3 4l5 3h8l5-3-1 9-8 8-8-8z"/><path class="a" d="M8.500 12h.01M15.500 12h.01M10.500 17h3L12 18.500z"/>',
  parade: '<path d="M3 21V9h5v12M10 21V7h5v14M17 21V10h4v11"/><path class="a" d="M3 5l2.500-2L8 5M10 3.500 12.500 2 15 3.500M17 6l2-1.500L21 6"/>',
  safari: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle class="a" cx="12" cy="13" r="3.600"/>', // a camera
  second: '<path d="M2.500 21v-6h6v6M8.500 21V9h7v12M15.500 21v-4h6v4z"/><path class="a" d="M4.500 6.500 6 5v6M4.500 11h3"/>', // a podium
  ninety: '<circle cx="7.500" cy="8" r="4"/><path d="M11.500 8c0 6-2 10-6 11"/><circle class="a" cx="17" cy="8" r="4"/><path class="a" d="M21 8c0 6-2 10-6 11"/>',
  flags: '<path d="M4 21V4M12 21V4M20 21V4"/><path class="a" d="M4 4.500h5L7.500 7 9 9.500H4M12 4.500h5L15.500 7 17 9.500h-5"/>',
  haggis: '<circle cx="11" cy="14" r="7"/><path class="a" d="M15.500 8.500 18 6M18 6l1-3M18 6l3-1"/><path d="M8 16v-4l2 1.500 1-2.500 1 2.500 2-1.500v4z"/>', // a crowned bomb
  tichu: '<path d="M4 19c-1-5 2-8 6-8 3 0 4-1 4-3l-3-1 4-4 5 2-1 3 2 2-4 1c0 5-3 7-7 7-2 0-3 0-6 1z"/><path class="a" d="M16.500 6h.01M8 11 6 7.500"/>',
  rummi: '<rect x="2.500" y="6" width="6" height="12" rx="1"/><rect x="9" y="6" width="6" height="12" rx="1"/><rect class="a" x="15.500" y="6" width="6" height="12" rx="1"/><path d="M5.500 10v4M11 10.500h2v1.500h-2v1.500h2"/><path class="a" d="M17.500 10.500h2v3h-2M18 12h1.500"/>',
  trio: '<rect x="2.500" y="7" width="7" height="11" rx="1"/><rect x="8.500" y="5" width="7" height="11" rx="1"/><rect x="14.500" y="7" width="7" height="11" rx="1"/><path class="a" d="M10 8h4l-2.500 5.500"/>', // three of a kind, a 7 on top
  skull: '<path d="M5 11a7 7 0 0 1 14 0c0 2.500-1 3.500-2 4.500V19H7v-3.500C6 14.500 5 13.500 5 11z"/><path d="M10 19v-2M14 19v-2"/><circle class="a" cx="9.300" cy="11.500" r="1.600"/><circle class="a" cx="14.700" cy="11.500" r="1.600"/>',
  wine: '<path d="M7 3h10c0 6-1.500 9-5 9.500S7 9 7 3zM12 12.500V20M8 20.500h8"/><path class="a" d="M7.500 7h9"/>',
  spy: '<path d="M6 10h12l-1.500-5.500q-4.500-2-9 0z"/><path d="M3 10.500h18"/><circle class="a" cx="8.500" cy="15" r="2.700"/><circle class="a" cx="15.500" cy="15" r="2.700"/><path class="a" d="M11.200 15h1.600"/>', // a hat and glasses
  rats: '<path d="M4 4l11 11M20 4 9 15"/><path class="a" d="M12.500 17.500l5-5M11.500 17.500l-5-5M16.500 16.500 20 20M7.500 16.500 4 20"/>', // two swords
  cuttle: '<rect x="3" y="5" width="9" height="13" rx="1.200"/><path d="M14 6l5.500 1.200-2.300 11.600-4.700-1"/><path class="a" d="M5.500 9.500q2-2 4 0 0 1.500-4 4.500h4"/>',
  regicide: '<path d="M4 18 3 8l5 4 4-7 4 7 5-4-1 10z"/><path class="a" d="M5 21 19 3"/>', // a crown struck through
  train: '<path d="M3 7h7v9H3zM10 9.500h7a3 3 0 0 1 3 3V16H10zM14 9.500V6h3v3.500"/><path class="a" d="M20 16l2 3H3"/><circle cx="6.500" cy="18.500" r="2"/><circle cx="15" cy="18.500" r="2"/>', // a small engine
  forty: `<path d="M9 2.500h6v8H9zM9 13.500h6v8H9z"/><path class="a" d="M2.500 9h5v6h-5zM16.500 9h5v6h-5z"/>${dot(12, 5)}${dot(12, 17.500)}`, // four tiles around a table
  yacht: `<rect x="3" y="11" width="9" height="9" rx="1.500"/>${dot(7.500, 15.500)}<path d="M15 4h6v16h-6z"/><path class="a" d="M16.500 8l1 1.200L20 7M16.500 12.500l1 1.200 2.500-2.200M16.500 17h3"/><path d="M4 8.500l4-5 4 3.500"/>`, // a die and a score card
  farkle: `<path d="M4 14c0 4 3 7 8 7s8-3 8-7z"/><rect x="5" y="4" width="6" height="6" rx="1.200"/><rect class="a" x="13" y="6" width="6" height="6" rx="1.200"/>${dot(8, 7)}`, // dice falling into a bowl
  knuckle: '<path d="M4 3h16v8H4zM4 13h16v8H4zM9.300 3v8M14.700 3v8M9.300 13v8M14.700 13v8"/><path class="a" d="M10.500 5.500l3 3M13.500 5.500l-3 3"/>', // two boards of three columns
  qwixx: '<path d="M3 4h18M3 9.300h18M3 14.700h18M3 20h18"/><path class="a" d="M5 2.500l3 3M8 2.500l-3 3M10 7.800l3 3M13 7.800l-3 3M15 13.200l3 3M18 13.200l-3 3"/>', // four rows with crosses
  qwinto: '<circle cx="9" cy="5.500" r="2.300"/><circle cx="15" cy="5.500" r="2.300"/><circle cx="6" cy="12" r="2.300"/><path class="a" d="M12 9.500l2.500 1.800-1 3h-3l-1-3z"/><circle cx="18" cy="12" r="2.300"/><circle cx="3.800" cy="18.500" r="2.300"/><circle cx="9.500" cy="18.500" r="2.300"/><circle cx="15.200" cy="18.500" r="2.300"/>',
  rails: '<path d="M7 21C7 13 11 11 11 3M13 21c0-8 4-10 4-18"/><path class="a" d="M7 18h6M8 14h6.500M10 10h6M11 6h6"/>', // a curving track
  deca: '<circle cx="14" cy="4.500" r="2"/><path d="M5 9l4-2 4 2-2 5 3 3v4M11 14l-3 3H4M13 9l3 3h3"/><path class="a" d="M17 21h4M3 21h4"/>', // a runner
  tenzi: `<rect x="3" y="3" width="8" height="8" rx="1.500"/><rect x="13" y="3" width="8" height="8" rx="1.500"/><rect x="3" y="13" width="8" height="8" rx="1.500"/><rect class="a" x="13" y="13" width="8" height="8" rx="1.500"/>${dot(7, 7)}${dot(17, 7)}${dot(7, 17)}${dot(17, 17)}`,
  ice: '<rect x="3" y="12" width="18" height="8"/><path d="M9 12v8M15 12v8"/><path class="a" d="M12 4c-2 0-3 2-3 4v4h6V8c0-2-1-4-3-4z"/>', // ice blocks and a penguin
  tower: '<rect x="7" y="4" width="10" height="3"/><rect x="7" y="8" width="10" height="3"/><rect x="7" y="12" width="4" height="3"/><rect class="a" x="13" y="12" width="4" height="3"/><rect x="7" y="16" width="10" height="3"/>', // wooden tower with a block out
  croc: '<path d="M3 13q2-6 9-6h7q3 0 3 3H8"/><path d="M3 13q2 4 9 4h10"/><path class="a" d="M9 10l1 3 1-3M13 10l1 3 1-3"/>', // open jaws
  pirate: '<path d="M6 8h12v12H6z"/><path d="M6 12h12M6 16h12"/><path class="a" d="M8 8q4-5 8 0"/>', // barrel with a hat
  greed: '<rect x="3" y="6" width="8" height="12" rx="1"/><rect x="9" y="4" width="8" height="12" rx="1"/><path class="a" d="M18 13l3 3-3 3M15 16h6"/>', // stacked number cards, keep going
  gunpoker: '<rect x="3" y="5" width="9" height="13" rx="1.2"/><rect x="8" y="7" width="9" height="13" rx="1.2"/><path class="a" d="M18.5 14q1.5-4 3 0v6h-3z"/>', // cards and a round
  liardice: `<path d="M8 6V4.5A1.5 1.5 0 0 1 9.5 3h9A1.5 1.5 0 0 1 20 4.5v9a1.5 1.5 0 0 1-1.5 1.5H16"/><rect x="4" y="7" width="12" height="13" rx="2"/>${dot(7.5, 10.5)}${dot(10, 13.5)}${dot(12.5, 16.5)}`,
  loto: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 9.7h18M3 14.3h18M9 5v14M15 5v14"/><circle class="a" cx="6" cy="7.35" r="1.4"/><circle class="a" cx="12" cy="12" r="1.4"/><circle class="a" cx="18" cy="16.65" r="1.4"/>',
  slap: '<rect x="7" y="9" width="10" height="12" rx="1.5"/><path class="a" d="M12 2.5v3M6.5 4l1.8 2.5M17.5 4l-1.8 2.5M3.5 9H5.5M20.5 9h-2"/>',
  spot: `<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>${dot(12, 12)}`,
  gold: '<path d="M4.5 9.5C9 5.5 15 5.5 19.5 9.5M12 6.5V21"/><path class="a" d="m15 20.5 1.2-2.2h2.6l1.2 2.2z"/>',
  conquest: '<path d="M3 8l5-3 4 2.5 5-3 4 2.5v11l-4-2-5 3-4-2.5-5 3z"/><path d="M8 5v12M12 7.5v12M17 4.5v11.5"/><path class="a" d="M14.5 13V6.5h5l-1.5 2 1.5 2h-5"/>',
  island: '<path d="M12 3l4.500 2.600v5.200L12 13.400l-4.500-2.600V5.600zM7.500 10.800L3 13.400v5.200L7.500 21.200l4.500-2.600v-5.200M16.500 10.800l4.500 2.600v5.200l-4.500 2.600-4.500-2.600"/><path class="a" d="M10 10V7.500L12 6l2 1.500V10z"/>',
  land: '<path d="M3 3h9v9H3zM12 3h9v9h-9zM3 12h9v9H3z"/><path class="a" d="M3 7.500h4.500a4.500 4.500 0 0 1 0 0h9V12M7.500 21v-4.500H12M15 21v-3.500l3-2.500 3 2.500V21z"/>',
  stack: '<path d="M5 17h14v4H5zM6.500 13H17v4H6.500zM8 9h7.500v4H8z"/><path class="a" d="M12 3h7.500v3.500H12zM10 4.700H4M6 2.700l-2 2 2 2"/>',
  dash: '<path d="M4 21V3M4 4h12l-2.500 3.500L16 11H4"/><path class="a" d="M8 20.500l4-5M13 20.500l4-5M18 20.500l3-3.800"/>',
  hop: '<path d="M9.500 21v-7M15.500 21v-7M7 15.500h11M7 18.500h11"/><path class="a" d="M2.500 18C4 8 8 4.500 12.500 4.500S20 8 21.500 14M21.500 14l-3-1.500M21.500 14l.5-3.500"/>',
  wall: '<path d="M3 21V12h12v4.500h6V21zM3 16.500h12M9 12v4.500M6 16.500V21M12 16.500V21"/><path class="a" d="M12 2.500h9v4h-4.500V9H12z"/>',
  jumble: '<path d="M3 9h7v7H3zM14 5l6.500 2-2 6.500-6.500-2z"/><path class="a" d="M5 14.500l1.500-4 1.500 4M5.500 13.300h2M13 17.500h7v4h-7z"/>',
  witness: '<path d="M3 4.500h7l2 2.500h9v12.500H3z"/><circle class="a" cx="11" cy="13" r="3.500"/><path class="a" d="M13.600 15.600l3.400 3.400"/>',
  songs: '<circle cx="11" cy="13" r="8.500"/><circle cx="11" cy="13" r="5.500"/><circle class="a" cx="11" cy="13" r="2.500"/><path class="a" d="M20.500 3.500v8l-5 4.500"/>',
  rebus: `<rect x="3" y="4" width="18" height="11" rx="1"/><path d="M4 19.500h3.500M10 19.500h4M16.500 19.500H20"/><path class="a" d="m5.500 13 4-5 3 3.500 2-2 4 3.500"/>${dot(16.5, 7.4)}`,
  quiz: `<rect x="5" y="3" width="14" height="18" rx="1"/><path class="a" d="M10 9.5a2 2 0 1 1 3 1.7c-.6.4-1 .8-1 1.6"/>${dot(12, 16)}`,
  wave: '<path d="M3 18a9 9 0 0 1 18 0zM7.5 18a4.5 4.5 0 0 1 9 0"/><path class="a" d="m12 18 4-7"/>',
  codes: '<path d="M4 4h16v16H4zM4 9.3h16M4 14.7h16M9.3 4v16M14.7 4v16"/><path class="f a" d="M9.3 9.3h5.4v5.4H9.3z"/>',
  forge: '<rect x="3" y="4" width="12" height="16" rx="1.2"/><path d="M6.500 8.500c1-1.500 5-1.500 5 1 0 2-2.500 2-2.500 2s3 0 3 2.500-4.500 3-5.500 1"/><path class="a" d="M14.500 15.500l6-9 1.800 1.300-6 9-2.300 1z"/>',
  champ: '<path d="M7 4h10v5c0 3.500-2 5.500-5 5.500S7 12.500 7 9z"/><path d="M7 5.500H4c0 3 1 5 3.400 5.300M17 5.500h3c0 3-1 5-3.400 5.300M12 14.500V18M8 20.500h8M9.500 18h5"/><path class="a" d="M10 7.300v.1M14 7.300v.1M10 10c1.200 1.200 2.800 1.200 4 0"/>',
  fakeart: '<path d="M12 4c-5 0-9 3.300-9 7.800C3 16 6.500 19 10 19c2 0 1.500-2.500 3-3s8 1 8-4.500C21 7 17 4 12 4z"/><circle cx="8" cy="10" r="1.200"/><circle cx="12" cy="8" r="1.200"/><path class="a" d="M15.500 8.500c.3-1.300 2.500-1.300 2.500.2 0 1.200-1.400 1.100-1.400 2.300M16.600 12.800v.1"/>',
  relay: '<path d="M3 4h11v8H3zM10 13h11v8H10z"/><path d="M5.500 7h6M5.500 9.300h4"/><path class="a" d="M12.500 18.500c1.500-3.500 3 1.500 6-2"/><path class="a" d="M17 5c2.500 0 3.500 1.500 3.500 4.500M18.700 7.800l1.800 1.900 1.600-2"/>',
  draw: '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="m14 7 3 3"/><path class="a" d="M12.5 20.5c2-2 4 1 7.5-1"/>',
  ludo: '<path d="M4 4h16v16H4zM4 12h16M12 4v16"/><circle class="a" cx="8" cy="8" r="2"/><circle class="a" cx="16" cy="16" r="2"/>',
  oanquan: `<path d="M7 8h10M7 16h10M7 8a4 4 0 0 0 0 8M17 8a4 4 0 0 1 0 8M10.5 8v8M13.5 8v8"/>${dot(5.5, 12)}${dot(18.5, 12)}`,
  dots: `<path class="a" d="M5 5h7v7H5z"/>${[5, 12, 19].map((y) => [5, 12, 19].map((x) => dot(x, y, false)).join('')).join('')}`,
  estate: '<path d="m4 11 8-7 8 7M6 9.5V20h12V9.5"/><path class="a" d="M10 20v-5h4v5"/>',
  halma: `<path d="M12 2.5l2.74 4.75h5.49L17.48 12l2.75 4.75h-5.49L12 21.5l-2.74-4.75H3.77L6.52 12 3.77 7.25h5.49z"/>${dot(12, 12)}`,
  domino: `<rect x="7" y="2.5" width="10" height="19" rx="1.5"/><path d="M7 12h10"/>${dot(12, 7.25)}${dot(9.8, 14.8)}${dot(14.2, 18.8)}`,
  case: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/><path class="a" d="M8.5 9a2 2 0 1 1 2.7 1.9c-.5.2-.7.6-.7 1.1"/><circle class="f a" cx="10.5" cy="14" r=".9"/>',
  west: '<path class="a" d="M12 2.5l2.6 5.6 6.1.7-4.5 4.2 1.2 6.1-5.4-3-5.4 3 1.2-6.1-4.5-4.2 6.1-.7z"/><circle cx="12" cy="11.5" r="2"/>',
  tamcuc: '<path d="M4 4h6v16H4zM11 3h6v17h-6z"/><path class="a" d="M18.500 5.500l3 .8-3.300 14-1.200-.3M7 8v3M14 7v3M5.500 15h3M12.500 15h3"/>',
  xqmahjong: '<circle cx="7" cy="8" r="4"/><circle cx="17" cy="8" r="4"/><circle cx="12" cy="16.500" r="4"/><path class="a" d="M5.500 8h3M15.500 8h3M10.500 16.500h3M12 15v3"/>',
  tusac: '<rect x="3" y="5" width="4" height="14"/><rect x="7.7" y="3" width="4" height="14"/><rect x="12.4" y="5" width="4" height="14"/><rect class="a" x="17.1" y="7" width="4" height="14"/>',
  mahjong: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle class="a" cx="12" cy="12" r="3.5"/><circle class="f a" cx="12" cy="12" r="1.1"/>',
};

Object.assign(ART, {
  klondike: `${backCard}${front}<path class="a" d="M12.500 10c-2 2.500-3 3.500-3 5a1.600 1.600 0 0 0 3 .6 1.600 1.600 0 0 0 3-.6c0-1.500-1-2.500-3-5zM12.500 16v2"/>`,
  freecell: '<rect x="3" y="3" width="4" height="5.500"/><rect x="10" y="3" width="4" height="5.500"/><rect x="17" y="3" width="4" height="5.500"/><path class="a" d="M4 12h6v9H4zM4 15h6"/><path class="a" d="M14 12h6v9h-6zM14 15h6"/>',
  sudoku: '<rect x="3" y="3" width="18" height="18"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/><path class="a" d="M5.300 5l1-.8v3.600M11 11h2.200L11.500 13.800M17 17h2v2h-2z"/>',
  mines: '<circle cx="11" cy="13.500" r="5.500"/><path d="M11 5v3M11 19v2.500M2.500 13.500h3M5 7.500l2 2M17 19.500l-2-2"/><path class="a" d="M16 12V3l5 2.500L16 8"/>',
  merge: '<rect x="3" y="3" width="8" height="8"/><rect x="13" y="3" width="8" height="8"/><rect class="a" x="3" y="13" width="18" height="8"/><path class="a" d="m9.500 17 2.500-2 2.500 2"/>',
  dominocell: `<rect x="4" y="3" width="7" height="13"/><path d="M4 9.500h7"/><rect x="13" y="8" width="7" height="13"/><path d="M13 14.500h7"/>${dot(7.5, 6.2)}${dot(7.5, 12.8)}${dot(16.5, 11.2)}${dot(15.2, 18)}${dot(17.8, 18)}`,
  dungeon: '<path d="M4 21V11a8 8 0 0 1 16 0v10z"/><path d="M4 16h3M17 16h3M12 3v2.500"/><path class="a" d="M9 21v-8M12 21v-9M15 21v-8M9 16.500h6"/>',
  pairs: `<rect x="2.500" y="8" width="8.500" height="8.500" rx="1.500"/><rect x="13" y="8" width="8.500" height="8.500" rx="1.500"/>${dot(5, 10.5)}${dot(8.5, 14)}${dot(17.2, 12.2)}<path class="a" d="M6.700 5c2-2.500 8.600-2.500 10.600 0M6.700 19.500c2 2.500 8.600 2.500 10.600 0"/>`,
});

export function art(id) {
  if (!ART[id]) return null;
  const s = document.createElement('span');
  s.className = 'art';
  s.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${ART[id]}</svg>`;
  return s;
}
