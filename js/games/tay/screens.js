// Screens for the games played with a normal pack. All pictures are fixed SVG drawn here; room data only goes in as text.
import { h } from '../../ui.js';
import { cardEl } from '../deck/ui.js';
import { label, suit } from '../deck/cards.js';
import { val, S, C, D, H } from './lib.js';
import { linked } from './trio.js';
import { factText, CARDS } from './spy.js';
import { WHO, POWER } from './rats.js';
import { ONE } from './cuttle.js';
import { power, valid } from './regicide.js';

const pic = (cls, label2, markup, box = '0 0 60 60') => { const s = h('span', { class: cls, role: 'img', 'aria-label': label2 }); s.innerHTML = `<svg viewBox="${box}" aria-hidden="true">${markup}</svg>`; return s; }; // fixed markup, no room data
const petals = Array.from({ length: 6 }, (_, i) => `<ellipse cx="30" cy="18" rx="6.500" ry="10" transform="rotate(${i * 60} 30 30)"/>`).join('');
const COASTER = {
  F: `<circle cx="30" cy="30" r="28" class="co-rim"/><circle cx="30" cy="30" r="24" class="co-f"/><g class="co-pet">${petals}</g><circle cx="30" cy="30" r="6" class="co-eye"/>`,
  S: '<circle cx="30" cy="30" r="28" class="co-rim"/><circle cx="30" cy="30" r="24" class="co-s"/><path class="co-bone" d="M17 27a13 13 0 0 1 26 0c0 5-2 7-4 9v6H21v-6c-2-2-4-4-4-9z"/><circle cx="25" cy="28" r="3.500" class="co-hole"/><circle cx="35" cy="28" r="3.500" class="co-hole"/><path class="co-hole" d="M30 32l-2 4h4z"/><path d="M26 38v4M30 38v4M34 38v4" stroke="#2a2026" stroke-width="1.300"/>',
  back: '<circle cx="30" cy="30" r="28" class="co-rim"/><circle cx="30" cy="30" r="24" class="co-b"/><circle cx="30" cy="30" r="18" fill="none" stroke="#e7cf9a" stroke-width="1.200"/><path d="M30 14v32M14 30h32M19 19l22 22M41 19 19 41" stroke="#e7cf9a" stroke-width="1"/>',
};
const GLASS = (fill, extra = '') => `<path d="M14 6h32c0 18-4 27-13 29v14h9v5H18v-5h9V35C18 33 14 24 14 6z" class="gl-out"/>${fill ? `<path d="M16.500 14h27c-1 12-5 18-13.500 18.500S17.500 26 16.500 14z" class="${fill}"/>` : ''}${extra}`;
const GLASSES = {
  hid: GLASS('gl-dark', '<path d="M11 5q19-9 38 0v4H11z" class="gl-lid"/><circle cx="30" cy="1.800" r="2.300" class="gl-lid"/>'),
  W: GLASS('gl-wine'), P: GLASS('gl-poison', '<circle cx="25" cy="20" r="2" class="gl-bub"/><circle cx="34" cy="24" r="1.500" class="gl-bub"/><circle cx="31" cy="17" r="1.200" class="gl-bub"/>'),
};
const CHEESE = '<path d="M6 36 44 16q8 4 9 14v14H6z" class="ch-a"/><path d="M6 36h47" class="ch-l"/><circle cx="20" cy="41" r="2.500" class="ch-h"/><circle cx="35" cy="39.500" r="3" class="ch-h"/><circle cx="41" cy="26" r="3" class="ch-h"/>';
// The eight fighters, one line drawing each
const FIGHTER = [
  '<path d="M20 44V16l22-5v27"/><circle cx="15" cy="45" r="5"/><circle cx="37" cy="39" r="5"/>',
  '<path d="M14 26 18 12l7 8 5-11 5 11 7-8 4 14z"/><path d="M18 30q12 4 24 0-1 16-12 18-11-2-12-18z"/>',
  '<path d="M8 30q22-22 44 0-22 22-44 0z"/><circle cx="30" cy="30" r="7"/><path d="M14 14l5 6M46 14l-5 6"/>',
  '<path d="M42 8 24 30l6 6 18-22z"/><path d="M18 30l12 12M22 38 10 50"/>',
  '<path d="M12 12h30v28H12z"/><path d="M12 40q0 8 8 8h28q-6-2-6-8M19 20h16M19 27h16M19 34h9"/>',
  '<path d="M12 46h36M17 46 31 8l12 38"/><path d="M24 28l12 2M33 15l8-3M46 18l1 5 5 1-5 1-1 5-1-5-5-1 5-1z"/>',
  '<path d="M30 7 48 14v14q0 16-18 25Q12 44 12 28V14z"/><path d="M30 16v24M20 26h20"/>',
  '<path d="M10 42 8 18l12 9 10-17 10 17 12-9-2 24z"/><path d="M10 48h40"/><circle cx="30" cy="33" r="3"/>',
];
const NUMC = ['', '#b8342b', '#c2571d', '#a87409', '#6d7a12', '#2f7d3a', '#18806f', '#8a1f7a', '#1c6f9c', '#2456b0', '#4a45b5', '#7a3fa6', '#a32c62'];

export function tayScreens({ you, name, send, render, uid }) {
  const say = (t, sub) => [h('p', { class: 'xd-say', 'aria-live': 'polite' }, t), sub && h('p', { class: 'xd-note' }, sub)];
  const btn = (t, f, cls = '') => h('button', { class: cls, onclick: f }, t);
  const note = (...t) => h('p', { class: 'xd-note' }, ...t);
  const others = (v) => { const i = v.seats.indexOf(uid); return i < 0 ? v.seats : [...v.seats.slice(i + 1), ...v.seats.slice(0, i)]; };
  let sel = [], tag = '';
  const fresh = (k) => { if (tag !== k) { tag = k; sel = []; } }; // a choice belongs to one moment of one game
  const flip = (x) => { sel = sel.includes(x) ? sel.filter((y) => y !== x) : [...sel, x]; render(); };

  // ---------- Bộ ba ----------
  const num = (n, { onclick, cls = '', aria } = {}) => h(onclick ? 'button' : 'span', { class: `tri ${n ? 'up' : 'down'} ${cls}`, style: n ? `--n:${NUMC[Number(n)] ?? '#333'}` : null, onclick, 'aria-label': aria ?? (n ? `Số ${n}` : 'Lá úp') }, n ? h('b', {}, String(n)) : '');
  function trio(v, me, over) {
    const my = !!me?.waiting, act = my && !v.swap, at = (i) => v.open.find((o) => o.from === 'mid' && o.i === i);
    fresh(`trio${v.swap}`);
    const from = (o) => (o.from === 'mid' ? 'giữa bàn' : `${o.side === 'low' ? 'nhỏ nhất' : 'lớn nhất'} của ${you(o.from) === 'Bạn' ? 'bạn' : name(o.from)}`);
    const shown = v.open.length ? v.open : v.last?.open ?? [], who = v.open.length ? v.turn : v.last?.by;
    const setsOf = (u) => v.sets[u].map((n) => h('span', { class: 'tri-set', style: `--n:${NUMC[Number(n)] ?? '#333'}`, 'aria-label': `Bộ ba số ${n}` }, String(n)));
    const row = (u) => h('div', { class: `tri-row${v.turn === u && !v.swap && !over ? ' turn' : ''}` },
      h('div', { class: 'tri-who' }, h('strong', {}, you(u)), h('span', { class: 'xd-note' }, `${v.counts[u]} lá${v.teams ? `, đội ${(v.seats.indexOf(u) % v.teams) + 1}` : ''}`), setsOf(u)),
      act && v.counts[u] > 0 && h('div', { class: 'tri-ask' }, btn('Nhỏ nhất', () => send({ kind: 'low', u })), btn('Lớn nhất', () => send({ kind: 'high', u }))));
    const goal = v.mode === 'spicy' ? 'Cần bộ 7, hoặc hai bộ có tổng hay hiệu bằng 7.' : 'Cần bộ 7, hoặc 3 bộ bất kỳ.';
    const hint = over ? 'Hết ván.' : v.swap ? (my ? 'Chọn một lá đổi cho đồng đội, hoặc giữ nguyên. Đồng đội giữ nguyên thì không đổi.' : `Chờ ${v.swapping.filter((u) => !v.swapped.includes(u)).map(name).join(', ')} đổi bài...`)
      : !my ? `Chờ ${name(v.turn)} lật bài...` : v.open.length ? `Đang tìm số ${v.open[0].n}. Lật tiếp một lá.` : 'Tới lượt bạn: lật một lá giữa bàn, hoặc hỏi lá nhỏ nhất, lớn nhất của ai đó.';
    return [h('div', { class: 'xd-table' }, ...say(hint, goal),
      h('div', { class: 'tri-show' }, shown.length ? [h('span', { class: 'xd-note' }, v.open.length ? `${you(who)} đang lật:` : v.last.ok ? `${you(who)} vừa gom bộ ${v.last.open[0].n}:` : `${you(who)} vừa lật trật, úp lại:`), h('div', { class: 'tri-line' }, shown.map((o) => h('figure', {}, num(o.n), h('figcaption', {}, from(o)))))] : note('Chưa ai lật lá nào.')),
      v.mid.length > 0 && h('div', { class: 'tri-mid', 'aria-label': 'Bài giữa bàn' }, v.mid.map((x, i) => (at(i) ? num(at(i).n) : x ? num(0, { onclick: act ? () => send({ kind: 'mid', i }) : null, aria: `Lật lá ${i + 1} giữa bàn`, cls: act ? 'ok' : '' }) : h('span', { class: 'tri gone', 'aria-hidden': 'true' })))),
      others(v).map(row)),
    v.hand && h('div', { class: 'xd-table' }, row(uid),
      h('div', { class: 'tri-hand' }, v.hand.map((n, i) => num(n, v.swap && my ? { onclick: () => { sel = [i]; render(); }, cls: sel[0] === i ? 'sel' : '', aria: `Chọn số ${n}` } : { cls: (n === v.hand[0] || n === v.hand.at(-1) ? '' : 'far') }))),
      v.swap && my && h('div', { class: 'dl-acts' }, btn('Đổi lá này', () => { const i = sel[0]; sel = []; send({ kind: 'swap', i }); }, 'primary'), btn('Giữ nguyên', () => send({ kind: 'keep' }))),
      v.sets[uid].length > 0 && v.mode === 'spicy' && note(`Bộ còn thiếu để thắng: ${[...new Set(v.sets[uid].flatMap((a) => [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12].filter((b) => linked(a, b))))].join(', ')} hoặc 7.`))];
  }

  // ---------- Hoa và đầu lâu ----------
  const coaster = (c, { onclick, cls = '', aria } = {}) => { const p = pic(`coaster ${cls}`, aria ?? { F: 'Bông hoa', S: 'Đầu lâu' }[c] ?? 'Lá úp', COASTER[c] ?? COASTER.back); if (!onclick) return p; const b = h('button', { class: 'co-btn', onclick, 'aria-label': aria }); b.append(p); return b; };
  function skull(v, me, over) {
    const my = !!me?.waiting, T = v.turn, l = v.last;
    const seat = (u) => {
      const up = v.up[u] ?? [], n = v.down[u] - up.length, own = u === uid && v.mine, can = my && v.phase === 'flip' && u !== uid && n > 0;
      const left = own ? v.mine.slice(0, n) : Array(n).fill('back');
      return h('div', { class: `sk-seat${T === u && !over ? ' turn' : ''}${v.counts[u] ? '' : ' out'}` },
        h('div', { class: 'tri-who' }, h('strong', {}, you(u)), h('span', { class: 'xd-note' }, v.counts[u] ? `còn ${v.counts[u]} lá` : 'bị loại'), h('span', { class: 'sk-wins', 'aria-label': `Thắng ${v.wins[u]} trên 2 thử thách` }, [0, 1].map((i) => h('i', { class: i < v.wins[u] ? 'on' : '' }))),
          v.bid?.u === u ? h('span', { class: 'tr-coin' }, `hô ${v.bid.n}`) : v.passed.includes(u) ? h('span', { class: 'xd-note' }, 'đã bỏ') : null),
        h('div', { class: 'sk-stack' }, left.map((c) => coaster(own ? c : 'back', { cls: own ? 'mine' : '' })), up.map((c) => coaster(c, { cls: 'pop' })), !v.down[u] && v.counts[u] ? h('span', { class: 'sk-spot' }) : null),
        can && btn('Lật lá trên cùng', () => send({ kind: 'flip', u }), 'primary'));
    };
    const hint = over ? 'Hết ván.' : v.phase === 'first' ? (my ? 'Chọn một lá úp xuống trước mặt bạn.' : 'Chờ mọi người úp lá đầu tiên...')
      : !my ? `Chờ ${name(T)}...` : v.phase === 'put' ? (v.hand.length ? 'Úp thêm một lá, hoặc hô số lá bạn dám lật mà không gặp đầu lâu.' : 'Bạn hết bài trên tay nên phải hô.') : v.phase === 'bid' ? `Hô cao hơn ${v.bid.n}, hoặc bỏ.` : v.phase === 'lose' ? 'Bạn lật trúng đầu lâu của mình. Chọn một lá để bỏ hẳn, không ai biết lá gì.' : `Còn phải lật ${v.bid.n - Object.values(v.up).flat().length} bông hoa. Chọn chồng để lật.`;
    const kinds = (list, f) => ['F', 'S'].filter((c) => list.includes(c)).map((c) => h('div', { class: 'sk-pick' }, coaster(c, { onclick: () => f(c), aria: `Chọn ${c === 'F' ? 'bông hoa' : 'đầu lâu'}` }), h('span', { class: 'xd-note' }, `${c === 'F' ? 'Bông hoa' : 'Đầu lâu'} x${list.filter((x) => x === c).length}`)));
    const lo = (v.bid?.n ?? 0) + 1;
    return [h('div', { class: 'xd-table sk' }, ...say(hint, `Vòng ${v.no}. Trên bàn có ${v.total} lá úp.`),
      l && v.phase === 'first' && h('div', { class: 'sk-last' }, note(`Vòng trước: ${you(l.by)} hô ${l.n}, ${l.ok ? 'lật đủ hoa' : `gặp đầu lâu của ${l.skull === l.by ? 'chính mình' : you(l.skull) === 'Bạn' ? 'bạn' : name(l.skull)}${l.out ? ' và bị loại' : ''}`}.`), h('div', { class: 'sk-stack' }, Object.values(l.shown).flat().map((c) => coaster(c)))),
      h('div', { class: 'sk-seats' }, [...others(v), ...(v.own ? [uid] : [])].map(seat))),
    v.own && v.counts[uid] > 0 && !over && h('div', { class: 'xd-table' },
      my && (v.phase === 'put' || v.phase === 'bid') && h('div', { class: 'dl-acts' }, v.phase === 'bid' && btn('Bỏ', () => send({ kind: 'pass' }), 'primary'), Array.from({ length: Math.max(0, v.total - lo + 1) }, (_, i) => btn(`Hô ${lo + i}`, () => send({ kind: 'bid', n: lo + i }), 'f4-bid'))),
      my && v.phase === 'lose' ? h('div', { class: 'sk-hand' }, kinds(v.own, (c) => send({ kind: 'lose', c }))) : v.hand.length ? h('div', { class: 'sk-hand' }, my && ['first', 'put'].includes(v.phase) ? kinds(v.hand, (c) => send({ kind: 'put', c })) : v.hand.map((c) => coaster(c))) : note('Bạn đã úp hết bài.'))];
  }

  // ---------- Rượu hay độc ----------
  const glass = (k) => pic('glass', { W: 'Ly rượu', P: 'Ly thuốc độc' }[k] ?? 'Ly đậy nắp', GLASSES[k] ?? GLASSES.hid, '8 -2 44 58');
  const cheese = () => pic('cheese', 'Phô mai', CHEESE);
  let mode = null, chz = [];
  function wine(v, me, over) {
    const my = !!me?.waiting, pour = v.phase === 'pour', set = my && pour;
    if (tag !== `wine${v.no}${v.phase}`) { mode = null; chz = []; }
    fresh(`wine${v.no}${v.phase}`);
    const l = v.last, showLast = pour && l;
    const seat = (u) => {
      const alive = v.alive.includes(u), k = set ? (sel.includes(u) ? 'P' : 'W') : v.drunk[u] ?? v.glass?.[u], hasC = set ? chz.includes(u) : v.cheese.includes(u);
      const aim = my && !pour && mode && (mode === 'swap' ? v.targets : v.thieves).includes(u);
      const inner = [h('strong', {}, you(u)), alive && (!pour || set) ? h('span', { class: 'wn-g' }, glass(k), hasC && cheese()) : h('span', { class: 'wn-g' }, alive ? null : pic('wn-dead', 'Đã gục', '<path d="M14 40q16-26 32 0" class="gl-out"/><path d="M18 46h24" class="gl-out"/><path d="M23 30l5 5M28 30l-5 5M33 30l5 5M38 30l-5 5" class="gl-out"/>')),
        h('span', { class: 'xd-note' }, !alive ? 'đã gục' : u === v.dealer ? 'người rót' : v.drunk[u] ? ((v.drunk[u] === 'P') !== v.cheese.includes(u) ? 'trúng độc' : 'vẫn sống') : v.turn === u && !pour ? 'đang chọn' : '')];
      const cls = `wn-seat${v.turn === u && !over ? ' turn' : ''}${alive ? '' : ' out'}${aim ? ' aim' : ''}`;
      if (set && alive) return h('div', { class: cls }, h('button', { class: 'wn-set', onclick: () => flip(u), 'aria-pressed': String(sel.includes(u)) }, ...inner, h('b', {}, sel.includes(u) ? 'Độc' : 'Rượu')), v.cheeseMax > 0 && btn(chz.includes(u) ? 'Bỏ phô mai' : 'Thêm phô mai', () => { chz = chz.includes(u) ? chz.filter((x) => x !== u) : [...chz, u].slice(-v.cheeseMax); render(); }));
      return aim ? h('button', { class: cls, onclick: () => { const k2 = mode; mode = null; send({ kind: k2, u }); } }, ...inner) : h('div', { class: cls }, ...inner);
    };
    const hint = over ? 'Hết ván.' : pour ? (my ? 'Bạn là người rót. Chạm vào ly để đổi giữa rượu và độc, cần ít nhất một ly mỗi loại.' : `Chờ ${name(v.dealer)} rót ly...`) : !my ? `Chờ ${name(v.turn)} uống hay đổi ly...` : mode === 'swap' ? 'Đổi ly với ai? Chạm vào người đó.' : mode === 'steal' ? 'Lấy phô mai của ai?' : `Uống ly trước mặt, hay đổi với người khác?${v.cheese.includes(uid) ? ' Bạn có phô mai: rượu thì chết, độc thì sống.' : ''}`;
    const line = (m) => (m.kind === 'drink' ? `${you(m.u)} uống ${m.glass === 'P' ? 'độc' : 'rượu'}${m.dead ? ', gục' : ''}` : m.kind === 'swap' ? `${you(m.u)} đổi ly với ${name(m.to)}` : `${you(m.u)} lấy phô mai của ${name(m.to)}`);
    return [h('div', { class: 'xd-table wn' }, ...say(hint, `Vòng ${v.no}. Còn ${v.alive.length} người sống.`),
      showLast && h('div', { class: 'wn-last' }, note(l.all ? 'Vòng trước: Ai cũng trúng độc nên không ai bị loại.' : `Vòng trước: ${l.dead.map(you).join(', ')} trúng độc.`), h('div', { class: 'wn-row' }, l.seats.map((u) => h('span', { class: l.dead.includes(u) ? 'dead' : '' }, glass(l.glass[u]), l.cheese.includes(u) && cheese(), h('small', {}, you(u)))))),
      h('div', { class: 'wn-seats' }, v.seats.map(seat)),
      v.moves.length > 0 && note(v.moves.map(line).join('. '), '.'),
      my && h('div', { class: 'dl-acts' }, pour ? btn('Mời uống', () => send({ kind: 'pour', poison: sel, cheese: chz }), 'primary')
        : mode ? btn('Chọn lại', () => { mode = null; render(); }) : [btn('Uống', () => send({ kind: 'drink' }), 'primary'), v.targets.length > 0 && btn('Đổi ly', () => { mode = 'swap'; render(); }), v.thieves.length > 0 && btn('Lấy phô mai', () => { mode = 'steal'; render(); })]))];
  }

  // ---------- Phản Gián ----------
  const NOTES = new Map(); // my own pencil marks, per deal
  let guessing = false;
  function spy(v, me, over) {
    const my = !!me?.waiting, foe = v.seats.find((u) => u !== uid) ?? v.seats[1], self = v.hand ? uid : v.seats[0], opp = v.hand ? foe : v.seats[1];
    fresh(`spy${v.no}${v.log.length}`);
    if (!my) guessing = false;
    const seen = new Set([v.face, ...(v.hand ?? []), ...v.front[self], ...v.front[opp]]), marks = NOTES.get(v.no) ?? NOTES.set(v.no, new Set()).get(v.no);
    const cell = (c) => { const known = seen.has(c); return h('button', { class: `sp-c${known ? ' known' : marks.has(c) ? ' marked' : ''}${[D, H].includes(suit(c)) ? ' red' : ''}${guessing && !known ? ' aim' : ''}`, disabled: known || !v.hand, 'aria-label': `${label(c)}${known ? ', đã thấy' : marks.has(c) ? ', bạn đã gạch' : ''}`, onclick: () => { if (guessing) { guessing = false; send({ kind: 'guess', c }); } else { if (marks.has(c)) marks.delete(c); else marks.add(c); render(); } } }, label(c)); };
    const c = sel[0], fs = c === undefined ? [] : v.facts?.[c] ?? [], l = v.last;
    const says = (e) => h('li', {}, h('strong', {}, you(e.u)), ` đưa ${label(e.c)}: nằm trong ${factText(e.kind, Number(e.n))}`);
    const hint = over ? 'Hết ván.' : !my ? `Chờ ${name(v.turn)}...` : guessing ? 'Lá nào là gián điệp? Chạm một lá trong bảng.' : c === undefined ? 'Chọn một lá trên tay để đưa cho đối thủ, hoặc đoán gián điệp.' : fs.length ? `Đưa ${label(c)} kèm thông tin nào?` : `${label(c)} không thuộc nhóm nào nên không đưa được. Chọn lá khác.`;
    const front = (u) => h('div', { class: 'hand small static' }, v.front[u].length ? v.front[u].map((x) => cardEl(x)) : note('chưa có lá nào'));
    return [h('div', { class: 'xd-table' },
      h('div', { class: 'dl-top' }, v.seats.map((u) => h('span', { class: v.turn === u && !over ? 'sp-turn' : '' }, h('strong', {}, `${v.scores[u]}`), ` ${you(u)}, ${v.counts[u]} lá`)), note(`Ván ${v.no}, tới 3 điểm`)),
      ...say(hint), l && !v.log.length && note(`Ván trước: ${you(l.u)} đoán ${label(l.guess)}, ${l.ok ? 'đúng, được 2 điểm' : `sai. Gián điệp là ${label(l.spy)}, bên kia được 1 điểm`}.`),
      h('div', { class: 'sp-top' }, h('figure', {}, h('span', { class: 'dcard back', role: 'img', 'aria-label': 'Gián điệp' }), h('figcaption', {}, 'Gián điệp')), h('figure', {}, cardEl(v.face), h('figcaption', {}, 'Lá ngửa')),
        h('div', { class: 'sp-front' }, note(`Trước mặt ${you(opp) === 'Bạn' ? 'bạn' : name(opp)}`), front(opp), note(`Trước mặt ${v.hand ? 'bạn' : name(self)}`), front(self))),
      h('div', { class: 'sp-grid', role: 'group', 'aria-label': 'Bảng 15 lá' }, CARDS.map(cell)), v.hand && note('Lá mờ là lá bạn đã thấy. Chạm một lá để gạch hoặc bỏ gạch.'),
      v.log.length > 0 && h('ol', { class: 'sp-log' }, v.log.map(says))),
    v.hand && !over && h('div', { class: 'xd-table' }, h('div', { class: 'hand' }, v.hand.map((x) => cardEl(x, { sel: c === x, onclick: my && !guessing ? () => { sel = c === x ? [] : [x]; render(); } : null }))),
      my && h('div', { class: 'dl-acts' }, guessing ? btn('Thôi, chưa đoán', () => { guessing = false; render(); }) : [fs.map(([k, n]) => btn(factText(k, n), () => send({ kind: 'give', c, fact: k }), 'primary')), btn('Đoán gián điệp', () => { guessing = true; sel = []; render(); })]))];
  }

  // ---------- Tám chiến binh ----------
  const fighter = (n, { side = 0, onclick, cls = '', plus, small } = {}) => {
    const k = Number(n), el = h(onclick ? 'button' : 'span', { class: `rat s${side} ${cls}`, onclick, 'aria-label': `${k}, ${WHO[k]}: ${POWER[k]}` }, h('b', {}, String(k), plus ? h('sup', {}, `+${plus}`) : null), pic('rat-art', WHO[k], FIGHTER[k] ?? ''), h('strong', {}, WHO[k]), !small && h('small', {}, POWER[k]));
    return el;
  };
  function rats(v, me, over) {
    const my = !!me?.waiting, self = v.hand ? uid : v.seats[0], foe = v.seats.find((u) => u !== self), side = (u) => (u === self ? 0 : 1), l = v.last;
    fresh(`rats${v.no}.${v.log.length}`);
    const flags = (u) => h('span', { class: 'sk-wins', 'aria-label': `${v.wins[u]} trên ${v.need} trận` }, Array.from({ length: v.need }, (_, i) => h('i', { class: i < v.wins[u] ? 'on' : '' })));
    const head = (u) => h('div', { class: `rt-side s${side(u)}` }, h('strong', {}, you(u)), flags(u), h('span', { class: 'xd-note' }, [`${v.counts[u]} lá`, v.bonus[u] && 'lá này +2', v.first === u && 'phải ngửa trước', v.picked.includes(u) && !over && 'đã chọn'].filter(Boolean).join(', ')));
    const hint = over ? 'Hết ván.' : !v.hand ? 'Hai bên đang chọn lá.' : my ? (v.shown !== null ? `Đối thủ đã ngửa ${v.shown}, ${WHO[v.shown]}. Chọn lá đáp trả.` : v.first === uid ? 'Bạn phải ngửa lá trước vì trúng Gián điệp.' : 'Chọn một lá, hai bên cùng lật.') : 'Đã chọn xong. Chờ đối thủ...';
    const arena = v.shown !== null && !over ? h('div', { class: 'rt-arena' }, h('div', {}, note('Lá đã ngửa'), fighter(v.shown, { side: side(v.first), plus: v.bonus[v.first] })))
      : l ? h('div', { class: 'rt-arena' }, [self, foe].map((u) => fighter(l[u], { side: side(u), plus: l.bonus[u], cls: l.w === u ? 'win' : l.w ? 'lost' : '' })), h('p', { class: 'xd-say' }, l.w ? `${you(l.w)} thắng ${l.n > 1 ? `${l.n} trận` : 'trận này'}` : 'Hòa, để dành cho trận sau')) : null;
    const pick = sel[0];
    return [h('div', { class: 'xd-table rt' }, h('div', { class: 'rt-top' }, head(self), head(foe)), ...say(hint, v.held ? `Đang để dành ${v.held} trận cho người thắng sau.` : null), arena,
      v.log.length > 1 && h('div', { class: 'rt-log', 'aria-label': 'Các trận đã đánh' }, v.log.slice(0, -1).map((r) => h('span', { class: r.w ? `s${side(r.w)}` : '' }, `${r[self]}:${r[foe]}`)))),
    v.hand && !over && h('div', { class: 'xd-table' }, h('div', { class: 'rt-hand' }, v.hand.map((n, i) => fighter(n, { onclick: my ? () => { sel = pick === i ? [] : [i]; render(); } : null, cls: my && pick === i ? 'sel' : '', plus: v.bonus[uid] }))),
      my && h('button', { class: 'primary', disabled: pick === undefined, onclick: () => { const n = v.hand[pick]; sel = []; send({ kind: 'play', c: n }); } }, pick === undefined ? 'Chọn một lá' : `Ra trận: ${WHO[v.hand[pick]]}`))];
  }

  // ---------- Đấu bài 21 ----------
  const EFFECT = { 8: 'xem bài đối thủ', 11: 'cướp một lá điểm', 12: 'che chở bài của mình', 13: 'cần ít điểm hơn' };
  function cuttle(v, me, over) {
    const my = !!me?.waiting, self = v.hand ? uid : v.seats[0], foe = v.seats.find((u) => u !== self), s = v.stack;
    fresh(`cuttle${v.phase}${v.deck}${v.scrap.length}${v.turn}${v.hand?.length}`);
    const c = v.phase === 'seven' ? v.seven : sel[0], ms = my ? v.moves.filter((m) => m.c === c && c !== undefined && c !== null) : [], pick = my && ['play', 'seven'].includes(v.phase);
    const aimed = ms.filter((m) => m.t !== undefined && (m.kind !== 'one' || val(m.c) !== 3));
    const go = (m) => { sel = []; send(m); };
    const target = (t) => { const xs = aimed.filter((m) => m.t === t); return xs.length ? () => (xs.length === 1 ? go(xs[0]) : (sel = [c, t], render())) : null; };
    const mark = (t) => (aimed.some((m) => m.t === t) ? ' aim' : s?.t === t ? ' hot' : '');
    const point = (p) => h('div', { class: `cu-pt${mark(p.c)}` }, cardEl(p.c, { onclick: target(p.c) }), p.jacks.length > 0 && h('div', { class: `cu-jack${mark(p.jacks.at(-1))}` }, cardEl(p.jacks.at(-1), { onclick: target(p.jacks.at(-1)) }), p.jacks.length > 1 && h('small', {}, `x${p.jacks.length}`)));
    const sideOf = (u) => h('div', { class: `cu-side${v.turn === u && !over ? ' turn' : ''}` },
      h('div', { class: 'cu-head' }, h('strong', {}, you(u)), h('span', { class: 'cu-score' }, h('b', {}, String(v.scores[u])), ` / ${v.goals[u]} điểm`), h('span', { class: 'xd-note' }, `${v.counts[u]} lá trên tay`)),
      h('div', { class: 'cu-bar', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.min(100, (Number(v.scores[u]) / Number(v.goals[u])) * 100)}%` })),
      h('div', { class: 'cu-row hand small' }, v.points[u].map(point), v.perms[u].map((x) => h('div', { class: `cu-perm${mark(x)}` }, cardEl(x, { onclick: target(x) }))), !v.points[u].length && !v.perms[u].length && note('Chưa có lá nào trên bàn')));
    const words = { point: () => `Đặt lấy ${val(c)} điểm`, perm: () => `Đặt hiệu ứng: ${EFFECT[val(c)]}`, one: () => `Dùng rồi bỏ: ${ONE[val(c)]}` };
    const mine2 = sel.length === 2 ? aimed.filter((m) => m.t === sel[1]) : [];
    const TW = { scuttle: 'Phá lá điểm này', jack: 'Cướp lá này', one: `Dùng số ${c === undefined || c === null ? '' : val(c)}` };
    const acts = mine2.length ? mine2.map((m) => btn(TW[m.kind], () => go(m), 'primary')) : [...ms.filter((m) => m.t === undefined).map((m) => btn(words[m.kind](), () => go(m), 'primary'))];
    const twos = (v.hand ?? []).filter((x) => val(x) === 2), rummage = ms.filter((m) => m.kind === 'one' && val(m.c) === 3);
    const hint = over ? 'Hết ván.' : v.phase === 'counter' ? (my ? `${you(s.u)} đánh ${label(s.c)}${s.t !== undefined && s.t !== null ? ` nhắm ${label(s.t)}` : ''}: ${ONE[val(s.c)]}.${s.twos.length ? ` Đang có ${s.twos.length} lá 2 chặn nhau.` : ''} ${twos.length ? 'Bạn có lá 2 để chặn.' : 'Bạn không có lá 2 để chặn.'}` : `Chờ ${name(s.ask)} chặn hay để yên lá ${label(s.c)}...`)
      : v.phase === 'four' ? (my ? 'Bạn phải bỏ 2 lá.' : 'Chờ đối thủ bỏ 2 lá...') : !my ? `Chờ ${name(v.turn)}...` : v.phase === 'seven' ? `Bạn rút được ${label(v.seven)} nhờ lá 7 và phải đánh ngay.` : c === undefined ? 'Chọn một lá trên tay, hoặc rút bài.' : aimed.length ? 'Chọn cách dùng bên dưới, hoặc chạm lá sáng trên bàn để nhắm vào.' : 'Chọn cách dùng lá này.';
    const four = my && v.phase === 'four';
    return [h('div', { class: 'xd-table cu' }, ...say(hint), sideOf(foe), v.foeHand && h('div', {}, note(`Bài trên tay ${name(foe)}, bạn thấy nhờ lá 8:`), h('div', { class: 'hand small static' }, v.foeHand.map((x) => cardEl(x)))),
      h('div', { class: 'cu-mid' }, h('figure', {}, h('span', { class: 'dcard back', role: 'img', 'aria-label': 'Chồng rút' }), h('figcaption', {}, `Còn ${v.deck} lá`)), v.scrap.length ? h('figure', {}, cardEl(v.scrap.at(-1)), h('figcaption', {}, `Đã bỏ ${v.scrap.length}`)) : null, s && h('figure', { class: 'hot' }, cardEl(s.c), h('figcaption', {}, 'Đang đánh')), v.phase === 'seven' && h('figure', { class: 'hot' }, cardEl(v.seven), h('figcaption', {}, 'Phải đánh'))),
      sideOf(self)),
    v.hand && !over && h('div', { class: 'xd-table' },
      my && v.phase === 'counter' && h('div', { class: 'dl-acts' }, btn('Để yên', () => send({ kind: 'ok' }), 'primary'), twos.map((x) => btn(`Chặn bằng ${label(x)}`, () => send({ kind: 'two', c: x })))),
      pick && h('div', { class: 'dl-acts' }, acts, v.phase === 'play' && btn(v.deck ? 'Rút một lá' : 'Bỏ lượt', () => go({ kind: v.deck ? 'draw' : 'pass' }), c === undefined ? 'primary' : '')),
      rummage.length > 0 && h('div', {}, note('Số 3: chạm lá muốn nhặt lại.'), h('div', { class: 'hand small cu-scrap' }, rummage.map((m) => cardEl(m.t, { onclick: () => go(m) })))),
      four && h('button', { class: 'primary', disabled: sel.length !== 2, onclick: () => { const cards = sel; sel = []; send({ kind: 'drop', cards }); } }, `Bỏ ${sel.length}/2 lá`),
      h('div', { class: 'hand' }, [...v.hand].sort((a, b) => val(a) - val(b)).map((x) => cardEl(x, { sel: sel.includes(x), onclick: four ? () => { sel = sel.includes(x) ? sel.filter((y) => y !== x) : [...sel, x].slice(-2); render(); } : pick && v.phase === 'play' && !v.frozen[uid].includes(x) ? () => { sel = c === x ? [] : [x]; render(); } : null }))),
      v.frozen[uid].length > 0 && note(`${v.frozen[uid].map(label).join(', ')} vừa bị trả về nên phải chờ một lượt.`))];
  }

  // ---------- Hạ bệ hoàng gia ----------
  const SUITW = { [H]: 'hồi lá đã bỏ', [D]: 'cả đội rút lá', [C]: 'sát thương gấp đôi', [S]: 'giảm sức đánh của địch' };
  const face = (c, p) => cardEl(c > 51 ? 52 : c, p);
  function regicide(v, me, over) {
    const my = !!me?.waiting, cards = sel.filter((c) => v.hand?.includes(c)), sum = cards.reduce((n, c) => n + power(c), 0), left = v.hp - v.dmg, es = suit(v.enemy), play = v.phase === 'play', pay = v.phase === 'suffer';
    fresh(`reg${v.phase}${v.turn}${v.enemy}${v.dmg}${v.hand?.length}`);
    const dead = v.won?.ok, king = { 11: 'J', 12: 'Q', 13: 'K' }[val(v.enemy)];
    const ok = play ? valid(cards) : pay ? sum >= v.attack : false;
    const boost = cards.some((c) => c < 52 && suit(c) === C) && !(es === C && !v.open) ? 2 : 1;
    const why = play && cards.length ? (!ok ? 'Chỉ ghép được A với một lá, hoặc 2-4 lá cùng số có tổng không quá 10.' : cards[0] > 51 ? 'Joker: địch hết miễn nhiễm, không ai chịu đòn, bạn chọn người đi tiếp.' : `${sum * boost} sát thương${sum * boost === left ? ', vừa khít' : sum * boost > left ? ', đủ hạ' : ''}. ${[...new Set(cards.map(suit))].map((x) => (x === es && !v.open ? `Địch miễn nhiễm ${'♠♣♦♥'[x]}` : `${'♠♣♦♥'[x]} ${SUITW[x]}`)).join('. ')}.`) : null;
    const hint = over ? (v.won?.ok ? 'Cả đội đã hạ hết hoàng gia.' : 'Cả đội đã thua.') : v.phase === 'next' ? (my ? 'Bạn đánh Joker. Chọn người đi tiếp.' : `Chờ ${name(v.turn)} chọn người đi tiếp...`) : !my ? (pay ? `${name(v.turn)} đang chịu ${v.attack} sát thương...` : `Chờ ${name(v.turn)} đánh...`) : pay ? `Bạn phải bỏ bài có tổng ít nhất ${v.attack}. Đang chọn ${sum}.` : 'Tới lượt bạn: chọn lá để đánh địch.';
    return [h('div', { class: 'xd-table rg' }, ...say(hint, why),
      h('div', { class: 'rg-foe' }, h('div', { class: `rg-card${dead ? ' down' : ''}` }, face(v.enemy)),
        h('div', { class: 'rg-info' }, h('strong', {}, dead ? 'Đã hạ' : `${{ J: 'Cận vệ', Q: 'Hoàng hậu', K: 'Nhà vua' }[king]} ${label(v.enemy)}`),
          h('div', { class: 'rg-hp', role: 'img', 'aria-label': `Còn ${Math.max(0, left)} trên ${v.hp} máu` }, h('i', { style: `width:${Math.max(0, Math.min(100, (left / v.hp) * 100))}%` }), h('span', {}, `Máu ${Math.max(0, left)}/${v.hp}`)),
          h('span', {}, `Sức đánh ${v.attack}`, v.shield ? ` (đã giảm ${Math.min(v.shield, power(v.enemy))})` : ''), h('span', { class: 'xd-note' }, v.open ? 'Joker đã xóa miễn nhiễm' : `Miễn nhiễm ${'♠♣♦♥'[es]}: ${SUITW[es]}`))),
      h('div', { class: 'cu-mid' }, h('figure', {}, h('span', { class: 'dcard back', role: 'img', 'aria-label': 'Chồng rút' }), h('figcaption', {}, `Rút: ${v.tavern}`)), h('figure', {}, h('span', { class: 'rg-num' }, String(v.discard)), h('figcaption', {}, 'Đã bỏ')), h('figure', {}, h('span', { class: 'rg-num' }, String(v.castle + (dead ? 0 : 1))), h('figcaption', {}, 'Địch còn lại'))),
      v.plays.length > 0 && h('div', {}, note('Đã đánh vào địch này:'), h('div', { class: 'hand small static' }, v.plays.flatMap((p) => p.cards).map((c) => face(c)))),
      h('div', { class: 'rg-team' }, v.seats.map((u) => (my && v.phase === 'next' ? btn(`${you(u)} (${v.counts[u]} lá)`, () => send({ kind: 'next', u }), 'primary') : h('span', { class: v.turn === u && !over ? 'turn' : '' }, h('strong', {}, you(u)), ` ${v.counts[u]}/${v.max} lá`))))),
    v.hand && !over && h('div', { class: 'xd-table' },
      my && v.phase !== 'next' && h('div', { class: 'dl-acts' }, h('button', { class: 'primary', disabled: !ok, onclick: () => { sel = []; send({ kind: play ? 'play' : 'pay', cards }); } }, play ? 'Đánh' : `Chịu đòn: bỏ ${sum}/${v.attack}`), play && v.canYield && btn('Nhường lượt', () => { sel = []; send({ kind: 'yield' }); }), v.jokers > 0 && btn(`Bỏ hết, rút lại (còn ${v.jokers})`, () => { sel = []; send({ kind: 'refill' }); })),
      h('div', { class: 'hand' }, [...v.hand].sort((a, b) => power(a) - power(b) || suit(a) - suit(b)).map((c) => face(c, { sel: cards.includes(c), onclick: my && v.phase !== 'next' ? () => flip(c) : null }))),
      v.seats.length > 1 && note('Không được nói mình đang cầm lá gì.'))];
  }
  return { trio, skull, wine, spy, rats, cuttle, regicide };
}
