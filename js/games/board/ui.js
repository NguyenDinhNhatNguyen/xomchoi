// Board game screens. The host device runs engine.js; the two players send moves, everyone else watches.
import { seatsFor, lastSeats } from '../../seats.js';
import { saveSetup, loadSetup } from '../../series.js';
import { paperPiece, paperLines, paperTop, paperShape, paperCell, trace, setSince, compass, windName, rowHeads, matchTable } from './paper-ui.js';
import { triPiece, triMap, triZone } from './triarmy-art.js';
import { eatHelp, hasEats } from './eats.js';
import { hidePiece } from './hideout-art.js';
import { vietPiece, vietBoard } from './viet-art.js';
import { now as roomNow } from '../../clock.js';
import * as net from '../../net.js';
import { h, show, toast, coach, confirmBox, logBox, callout, icon } from '../../ui.js';
import { picSvg } from '../../pics.js';
import { play } from '../../fx.js';
import { boardCues } from '../../cues.js';
import { feed, boardNews } from '../../news.js';
import { VARIANTS, createGame, submit, tick, privateFor, publicFor, EXTRA, realKind } from './engine.js';
import { think } from './bot.js';
import { coordsFor } from './coords.js';
import { MAX_PTS } from './paper/lasso.js';
import { isBot, botControls, botRunner } from '../../bots.js';


const CLOCKS = [[5, '5 phút'], [10, '10 phút'], [15, '15 phút'], [30, '30 phút'], [0, 'Không giới hạn']];
const REASON = {
  zero: 'bắt được quân 0', enough: 'ăn đủ điểm', count: 'hết số nước, tính điểm', repeatCount: 'lặp thế 3 lần, tính điểm', sun: 'ăn được Mặt Trời', palace: 'Tiến Cung thành công', bareGod: 'một bên chỉ còn Thần', fiftySoldier: 'mỗi bên 50 nước không ăn quân, không đi Bộ hay Đinh', keep: 'Vua giữ cao điểm qua 2 lượt',
  general: 'bắt được Tư lệnh', noair: 'diệt hết Không quân', nonavy: 'diệt hết Hải quân', noland: 'diệt hết quân bộ chủ lực', warpoints: '100 lượt không ăn quân, so điểm',
  five: 'đủ 5 quân liền', full: 'bàn đã đầy', mate: 'bên kia hết nước đi', perpetual: 'chiếu mãi',
  repeat: 'lặp thế cờ', quiet: 'quá lâu không có quân nào bị ăn', plies: 'đủ 400 nước chưa phân thắng bại', time: 'hết giờ', resign: 'đầu hàng', agreed: 'hai bên đồng ý hòa',
  score: 'tính điểm', flag: 'ăn được Cờ hiệu', stalemate: 'hết nước đi mà không bị chiếu', king: 'ăn được Vua', material: 'không bên nào đủ quân chiếu hết',
  fifty: '50 nước không ăn quân, không đi tốt', long: 'ván quá 400 lượt đi',
  den: 'vào được hang đối thủ', bothGone: 'hai bên cùng hết quân', nomoves: 'bên kia hết nước đi', allTaken: 'bên kia hết quân', connect: 'nối được hai cạnh', goal: 'tới được hàng đích',
  boom: 'làm nổ Vua bên kia', hill: 'Vua lên được đồi', checks: 'chiếu đủ 3 lần', race: 'Vua về đích trước', bothHome: 'hai Vua cùng về đích', lostAll: 'mất hết quân trước', stuck: 'hết nước đi trước', cluster: 'nối hết quân thành một cụm',
  lines: 'tạo đủ số hàng 5 dấu', three: 'đủ 3 ô thẳng hàng', four: 'đủ 4 dấu liền nhau', filled: 'lấp đầy bàn, không ai có 5 dấu liền', covered: 'phủ kín bàn', gaps: 'hết lượt gió mà vẫn còn ô trống', caught: 'bắt được quân mã', highest: 'có số lớn nhất', sum: 'tổng các số lớn hơn', laststick: 'que cuối cùng đã bị lấy', hole: 'hố đen hút ít điểm hơn', lastbridge: 'bắc cây cầu cuối cùng', lastlasso: 'vẽ thòng lọng cuối cùng',
  facing: 'hai Tướng nhìn thẳng mặt nhau', passes: 'hai bên cùng bỏ lượt', board: 'đẩy hết quân bên kia khỏi một bàn', nopush: '30 lượt mỗi bên không ai mất quân', nofight: '100 lượt mỗi bên không đánh nhau',
  home: 'Thỏ về tới đích', rabbits: 'bên kia mất hết Thỏ', toolong: '150 lượt mỗi bên chưa phân thắng bại', triangle: 'bên kia tạo tam giác trước', tie: 'bằng nhau',wiped: 'bên kia hết quân', flipquiet: '50 lượt không lật, không ăn quân',
};
const parse = (v) => { try { return typeof v === 'string' ? JSON.parse(v) : null; } catch { return null; } };
const NS = 'http://www.w3.org/2000/svg';
export function svg(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null) continue;
    if (k === 'onclick' || k === 'onpointerdown') el.addEventListener(k.slice(2), v); else el.setAttribute(k, v);
  }
  el.append(...kids.filter((k) => k != null));
  return el;
}
// Endless caro paper arrives as a box and the marks in it: cut out that part as an ordinary board, moves included.
function sheet(b, myTurn) {
  if (!b.box) return { b, moves: null };
  const [x0, y0, x1, y1] = b.box, w = x1 - x0 + 1, h = y1 - y0 + 1, N = 99, at = (i) => (i == null ? null : (Math.floor(i / N) - y0) * w + (i % N) - x0);
  const cells = Array(w * h).fill(null);
  for (const [i, s] of Object.entries(b.ink)) cells[at(+i)] = { t: 'XO'[s], s };
  return { b: { ...b, w, h, cells, last: b.last && { to: at(b.last.to) }, mark: b.mark?.map(at) },
    moves: myTurn ? cells.flatMap((c, i) => (c ? [] : [{ key: `${Math.floor(i / w) + y0},${(i % w) + x0}`, from: null, to: i }])) : [] };
}
const isButton = (m) => (m.to == null || m.button) && m.label;
const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// The Cờ tile shows the 2-player boards (this file) and three multi-player board games run by the
// Góc Tiệc screen. rooms/$code/family says which screen the room uses; the host switches it in the lobby.
// ---------- piece drawings and coordinates (pure, so they sit outside mount) ----------
// Army chess: the titles printed on real pieces; the engine's rank or symbol stays as a small corner mark.
const ARMY_TITLE = { 9: '司令', 8: '军长', 7: '师长', 6: '旅长', 5: '团长', 4: '营长', 3: '连长', 2: '排长', '⛏': '工兵', '💣': '炸弹', '💥': '地雷', '🚩': '军旗' };
// Real width of a name tag, so the plate fits the letters (.beast-t is 9.5px bold).
let pen;
const tagWidth = (t) => { if (!pen) { pen = document.createElement('canvas').getContext('2d'); pen.font = `700 9.5px ${getComputedStyle(document.body).fontFamily}`; } return pen.measureText(t).width; };
const BEAST = { '🐘': 'Voi 8', '🦁': 'Sư tử 7', '🐯': 'Hổ 6', '🐆': 'Báo 5', '🐺': 'Sói 4', '🐶': 'Chó 3', '🐱': 'Mèo 2', '🐭': 'Chuột 1' };
const SOLID = { '♔': '♚', '♕': '♛', '♖': '♜', '♗': '♝', '♘': '♞', '♙': '♟' };
const KOMA_SIZE = { '王': 1, '玉': 1, '飛': 0.97, '角': 0.97, '龍': 0.97, '馬': 0.97, '金': 0.94, '銀': 0.94, '全': 0.94, '桂': 0.91, '圭': 0.91, '香': 0.89, '杏': 0.89, '歩': 0.86, 'と': 0.86 };
export function pieceEl(kind, c, cx, cy, S, at) {
  const txt = (t, cls, extra = {}) => svg('text', { x: cx, y: cy, class: `ptext ${cls}`, ...extra }, t);
  if (c.k === 'knight') return [txt('♞\uFE0E', `chessman p${c.s}`)];
  if (c.k) return paperPiece(c, cx, cy, S, kind, at);
  if (kind === 'chess') return [txt((SOLID[c.t] ?? c.t) + '\uFE0E', `chessman p${c.s}`), c.shield && svg('circle', { cx, cy, r: S * 0.44, class: 'shielded' })].filter(Boolean);
  if (['maths', 'sun', 'dongson'].includes(kind)) return vietPiece(kind, c, cx, cy, S);
  if (kind === 'shogi') {
    const k = KOMA_SIZE[c.t] ?? 0.9, w = S * 0.8 * k, hh = S * 0.9 * k;
    const pts = [[0, -hh / 2], [w * 0.38, -hh * 0.32], [w / 2, hh / 2], [-w / 2, hh / 2], [-w * 0.38, -hh * 0.32]].map(([x, y]) => `${cx + x},${cy + y}`).join(' ');
    const turn = c.s === 1 ? `rotate(180 ${cx} ${cy})` : null; // Gote's pieces point the other way
    return [svg('g', { transform: turn }, svg('polygon', { points: pts, class: 'koma' }), txt(c.t, 'kanji' + (c.pro ? ' pro' : ''), { y: cy + hh * 0.06, 'font-size': S * 0.5 * k }))];
  }
  if (kind === 'xiangqi' || kind === 'banqi') {
    if (c.s === 'h' || c.hid) return [svg('circle', { cx, cy, r: S * 0.44, class: 'disc back' }), svg('circle', { cx, cy, r: S * 0.32, class: 'ring back' })];
    return [svg('circle', { cx, cy, r: S * 0.44, class: 'disc' }), svg('circle', { cx, cy, r: S * 0.36, class: `ring p${c.s}` }), txt(c.t, `xq p${c.s}`)];
  }
  if (kind === 'janggi') { // eight-sided pieces in three sizes
    const r = S * [0.35, 0.42, 0.48][c.big ?? 1], k = r * 0.42, pts = [[-k, -r], [k, -r], [r, -k], [r, k], [k, r], [-k, r], [-r, k], [-r, -k]].map(([x, y]) => `${cx + x},${cy + y}`).join(' ');
    return [svg('polygon', { points: pts, class: 'disc' }), txt(c.t, `xq p${c.s}`, { 'font-size': r * 1.35 })];
  }
  if (kind === 'hideout') return hidePiece(c, cx, cy, S);
  if (['go', 'ganh', 'morris', 'hex', 'shobu'].includes(kind)) {
    const r = kind === 'go' ? S * 0.47 : S * 0.4;
    return [svg('circle', { cx, cy: cy + 1.5, r, class: 'shadow' }), svg('circle', { cx, cy, r, class: `stone p${c.s}` }), c.t && txt(c.t, `p${c.s}`)].filter(Boolean);
  }
  if (kind === 'caro') {
    const d = S * 0.28;
    return c.s === 0 ? [svg('path', { d: `M${cx - d} ${cy - d}L${cx + d} ${cy + d}M${cx + d} ${cy - d}L${cx - d} ${cy + d}`, class: 'mark-x' })]
      : [svg('circle', { cx, cy, r: d * 1.05, class: 'mark-o' })];
  }
  if (['draughts', 'breakthrough', 'lines'].includes(kind)) {
    return [svg('circle', { cx, cy: cy + 2, r: S * 0.4, class: 'shadow' }), svg('circle', { cx, cy, r: S * 0.4, class: `stone p${c.s}` }),
      svg('circle', { cx, cy, r: S * 0.29, class: `man-ring p${c.s}` }), c.t && txt('♛\uFE0E', `crown p${c.s}`)].filter(Boolean);
  }
  if (kind === 'drop') { // red has a ring, yellow a cross, so the colours are not the only sign
    const q = S * 0.17;
    return [svg('circle', { cx, cy, r: S * 0.42, class: `chip p${c.s}` }), c.s === 0 ? svg('circle', { cx, cy, r: S * 0.24, class: 'chip-mark p0' })
      : svg('path', { d: `M${cx - q} ${cy}H${cx + q}M${cx} ${cy - q}V${cy + q}`, class: 'chip-mark p1' })];
  }
  if (kind === 'triarmy') return triPiece(c, cx, cy, S);
  if (kind === 'army') {
    const w = S * 0.9, hh = S * 0.62;
    return [svg('rect', { x: cx - w / 2, y: cy - hh / 2, width: w, height: hh, rx: 5, class: `rk-tile p${c.s}${c.hid ? ' back' : ''}` }),
      !c.hid && txt(ARMY_TITLE[c.t] ?? c.t, `rank p${c.s}`, { y: cy + 1 }), !c.hid && /^\d$/.test(c.t) && svg('text', { x: cx + w / 2 - 3, y: cy - hh / 2 + 7, class: `rank-n p${c.s}` }, c.t)].filter(Boolean);
  }
  if (c.s === 'h') return [svg('circle', { cx, cy, r: S * 0.42, class: 'disc back' })];
  if (c.tag || BEAST[c.t]) { // cờ thú: the faces look alike, so each piece carries its name and rank
    const tag = c.tag ?? BEAST[c.t], w = 7 + tagWidth(tag);
    return [svg('circle', { cx, cy, r: S * 0.44, class: `piece p${c.s}` }), picSvg(c.t, cx - S * 0.26, cy - S * 0.38, S * 0.52, `p${c.s}`), svg('rect', { x: cx - w / 2, y: cy + S * 0.14, width: w, height: 12, rx: 2, class: `beast p${c.s}` }), txt(tag, 'beast-t', { y: cy + S * 0.14 + 6 })];
  }
  return [svg('circle', { cx, cy, r: S * 0.42, class: `piece p${c.s}` }), picSvg(c.t, cx - S * 0.3, cy - S * 0.3, S * 0.6, `p${c.s}`) ?? txt(c.t, `p${c.s}`)];
}

export function mount(root, ctx) {
  const base = `rooms/${ctx.code}`;
  let pub = null, mine = null, game = null, sel = null, trail = [], choice = null, zones = false, zoom = false, scroll = [0, 0];
  let paper = null, fall = { id: null, at: 0 };
  let useCard = false; // Giữ cao điểm: showing the moves of the secret card
  let aim = null, picked = null, shown = { id: null, at: 0 }; // wind or line pointed at, matches picked up, when the last move arrived. Above: endless caro: box and last mark already shown; Thả quân: the chip still falling
  const kind0 = VARIANTS[ctx.initial] ? ctx.initial : 'xiangqi';
  const setup = { kind: kind0, mode: VARIANTS[kind0].MODES?.[0]?.[0] ?? 'standard', clock: 10, block: true, a: null, b: null };
  Object.assign(setup, loadSetup(ctx.code, kind0));
  const tell = feed(callout);
  const name = (u) => ctx.players()[u]?.name ?? '???';
  const clocks = [h('span'), h('span')];

  const left = (side) => {
    if (!pub?.clock) return null;
    const run = pub.phase === 'play' && pub.toMove.length === 1 && pub.toMove[0] === side;
    return pub.clock[side] - (run ? roomNow() - pub.since : 0);
  };
  const updateClocks = () => clocks.forEach((el, s) => { const l = left(s); el.textContent = l == null ? '' : mmss(l); });

  // ---------- host ----------
  async function publish() {
    await net.set(`${base}/hostState`, JSON.stringify(game));
    await net.set(`${base}/private`, Object.fromEntries(game.seats.map((u) => [u, JSON.stringify({ ...privateFor(game, u), round: game.round })])));
    await net.set(`${base}/public`, JSON.stringify({ ...publicFor(game), round: game.round }));
    bots.poke();
  }

  // Bots still in the room play their side; a bot removed mid-game just stops, like a player who left.
  const bots = botRunner(() => {
    if (!ctx.isHost || !game || game.phase !== 'play') return;
    for (const [side, u] of game.seats.entries()) {
      const me = ctx.players()[u];
      if (!isBot(u) || !me) continue;
      const a = think(game, side, me.level);
      if (!a) continue;
      try { game = keep(submit(game, u, a)); } catch { // should not happen: fall back to the first legal move
        const m = VARIANTS[game.kind].moves(game.g, side)[0];
        if (!m) continue;
        game = keep(submit(game, u, { kind: 'move', key: m.key }));
      }
      publish();
      return;
    }
  });
  const keep = (g) => ({ ...g, round: game.round, seen: game.seen });
  const timer = setInterval(() => {
    updateClocks();
    if (!ctx.isHost || !game || game.phase !== 'play') return;
    const t = tick(game);
    if (t !== game) { game = keep(t); publish(); }
  }, 250);

  async function start(swap = false) {
    // C5: a rematch swaps who moves first.
    const seats = swap && game ? [game.seats[1], game.seats[0]] : [setup.a, setup.b];
    const rules = Object.fromEntries((VARIANTS[setup.kind].RULES ?? []).map(([k, , on]) => [k, setup.rules?.[k] ?? on]));
    const opt = Object.fromEntries((VARIANTS[setup.kind].OPTIONS ?? []).map(([k, , vals]) => [k, setup.opt?.[k] ?? vals[0][0]]));
    try { game = createGame({ seats, kind: setup.kind, opts: { block: setup.block, mode: setup.mode, size: setup.size, rules, opt }, clock: setup.clock }); } catch (e) { return toast(e.message); }
    Object.assign(game, { round: (pub?.round || 0) + 1, seen: {} });
    saveSetup(ctx.code, setup.kind, { ...setup, a: null, b: null });
    seatsFor(`${ctx.code}:${setup.kind}`, seats, null, (s) => s); // so the lobby offers the other side next time
    sel = null;
    await net.remove(`${base}/inbox`);
    await publish();
  }

  async function onInbox(inbox) {
    if (!game || !inbox || game.phase !== 'play') return;
    let g = game, changed = false;
    for (const [u, raw] of Object.entries(inbox)) {
      const m = parse(raw);
      if (!m || m.round !== g.round || m.n <= (g.seen[u] ?? 0)) continue; // each message once, by its number
      g.seen[u] = m.n;
      changed = true;
      try { g = keep(submit(g, u, m.act)); } catch { /* not allowed now */ }
    }
    if (!changed) return;
    game = g;
    await publish();
  }

  const backToLobby = () => { setup.a = setup.b = null; return net.set(`${base}/public`, JSON.stringify({ phase: 'lobby', round: pub?.round || 0 })); };

  // ---------- player ----------
  const send = (act) => { sel = null; trail = []; choice = null; useCard = false; aim = picked = null; net.set(`${base}/inbox/${ctx.uid}`, JSON.stringify({ round: mine.round, n: Date.now(), act })); };

  function renderLobby() {
    const online = Object.entries(ctx.players()).filter(([, p]) => p.online).sort((a, b) => a[1].joinedAt - b[1].joinedAt).map(([u]) => u);
    if (!setup.a) { const l = lastSeats(`${ctx.code}:${setup.kind}`); if (l) [setup.a, setup.b] = [l[1], l[0]]; }
    if (!online.includes(setup.a)) setup.a = online[0] ?? null;
    if (!online.includes(setup.b) || setup.b === setup.a) setup.b = online.find((u) => u !== setup.a) ?? null;
    const intro = h('p', { class: 'muted' }, 'Hai người chơi, những người còn lại xem trực tiếp.');
    if (!ctx.isHost) return show(root, intro, h('p', { class: 'muted' }, 'Chờ chủ phòng chọn hai người chơi...'));
    const v = VARIANTS[setup.kind], modes = v.MODES && [...v.MODES, ...(EXTRA[setup.kind] ?? [])], real = realKind(setup.kind, setup.mode), sides = VARIANTS[real].SIDES;
    const pick = (key, label) => h('label', {}, label,
      h('select', { onchange: (e) => { setup[key] = e.target.value; renderLobby(); } },
        online.map((u) => h('option', { value: u, selected: setup[key] === u }, name(u)))));
    return show(root, intro,
      h('div', { class: 'box' },
        realKind(setup.kind, setup.mode) === 'caro' && h('label', { class: 'check' },
          h('input', { type: 'checkbox', checked: setup.block, onchange: (e) => { setup.block = e.target.checked; } }), 'Chặn hai đầu thì không tính thắng'),
        v.MODES && h('label', {}, 'Kiểu chơi', h('select', { onchange: (e) => { setup.mode = e.target.value; setup.size = undefined; renderLobby(); } },
          modes.map(([k, t]) => h('option', { value: k, selected: setup.mode === k }, t)))),
        real !== setup.kind && VARIANTS[real].MODES && h('label', {}, 'Cỡ bàn', h('select', { onchange: (e) => { setup.size = e.target.value; } },
          VARIANTS[real].MODES.map(([k, t]) => h('option', { value: k, selected: (setup.size ??= VARIANTS[real].MODES[0][0]) === k }, t)))),
        h('label', {}, 'Đồng hồ mỗi bên', h('select', { onchange: (e) => { setup.clock = +e.target.value; } },
          CLOCKS.map(([m, t]) => h('option', { value: m, selected: setup.clock === m }, t)))),
        ...(v.OPTIONS ?? []).map(([k, label, vals]) => h('label', {}, label, h('select', { onchange: (e) => { (setup.opt ??= {})[k] = e.target.value; } },
          vals.map(([val, t]) => h('option', { value: val, selected: (setup.opt?.[k] ?? vals[0][0]) === val }, t))))),
        v.RULES && h('fieldset', { class: 'rules' }, h('legend', {}, 'Luật thêm (tick để bật)'),
          v.RULES.map(([k, label, on]) => h('label', { class: 'check' },
            h('input', { type: 'checkbox', checked: setup.rules?.[k] ?? on, onchange: (e) => { (setup.rules ??= {})[k] = e.target.checked; } }), label))),
        pick('a', `Đi trước (${sides[0]})`), pick('b', `Đi sau (${sides[1]})`), botControls(ctx)),
      online.length < 2 && h('p', { class: 'warn' }, 'Cần ít nhất 2 người trong phòng.'),
      h('button', { class: 'primary', onclick: () => start(), disabled: online.length < 2 }, 'Bắt đầu'));
  }

  // Board drawing: squares (caro) or intersections (xiangqi). Black's player sees the board turned around.
  function boardEl(b, moves, flip) {
    const kind = pub?.kind ?? '';
    const inter = ['xiangqi', 'go', 'army', 'ganh', 'morris', 'triarmy', 'janggi'].includes(b.grid); // pieces sit on line crossings
    const S = 40, pad = inter ? S / 2 + 4 : 2;
    let W = inter ? (b.w - 1) * S + pad * 2 : b.w * S + pad * 2;
    const gap = b.gap ? S : 0; // army chess: the front line between the halves
    let Hh = inter ? (b.h - 1) * S + pad * 2 + gap : b.h * S + pad * 2;
    const xy = (i) => { const x = i % b.w, y = Math.floor(i / b.w); return flip ? [b.w - 1 - x, b.h - 1 - y] : [x, y]; };
    let pos = (i) => {
      const [x, y] = xy(i);
      return inter ? [pad + x * S, pad + y * S + (b.gap && y >= b.gap ? gap : 0)] : [pad + x * S + S / 2, pad + y * S + S / 2];
    };
    let size = () => [S, S];
    if (b.grid === 'hex') { // a rhombus: each row shifts half a cell to the right
      W = (b.w + (b.h - 1) / 2) * S + S * 1.4; Hh = (b.h - 1) * S * 0.87 + S * 2;
      pos = (i) => { const [x, y] = xy(i); return [S * 1.2 + (x + y / 2) * S, S + y * S * 0.87]; };
    }
    if (b.grid === 'wall') { // even rows and columns are cells, odd ones thin grooves
      const G = 12, unit = (k) => Math.floor(k / 2) * (S + G) + (k % 2 ? S + G / 2 : S / 2);
      W = Hh = 9 * S + 8 * G + 4;
      pos = (i) => { const [x, y] = xy(i); return [2 + unit(x), 2 + unit(y)]; };
      size = (i) => [(i % b.w) % 2 ? G : S, Math.floor(i / b.w) % 2 ? G : S];
    }
    if (b.grid === 'shobu') { // four small boards, a rope between the two sides
      const GX = 14, GY = 26, sx = (x) => pad + x * S + S / 2 + (x > 3 ? GX : 0), sy = (y) => pad + y * S + S / 2 + (y > 3 ? GY : 0);
      W += GX; Hh += GY; pos = (i) => { const [x, y] = xy(i); return [sx(x), sy(y)]; };
    }
    if (b.shape) ({ W, H: Hh, pos } = paperShape(b, S));
    const targets = sel == null || b.swap ? new Set() : new Set(moves.filter((m) => m.from === sel).map((m) => m.to));
    const risky = (i) => moves.every((m) => m.from !== sel || m.to !== i || m.ask); // only suicidal ways to go there
    const movable = new Set(moves.filter((m) => m.from != null).map((m) => m.from));
    // Bridges: regions are tapped one after another; a bridge may be read from either end.
    const roads = b.trail ? moves.flatMap((m) => { const t = m.key.split('-').map(Number); return [t, [...t].reverse()]; }) : [];
    const starting = (t) => roads.filter((r) => t.every((x, k) => r[k] === x));
    if (b.trail && !starting(trail).length) trail = [];
    if (trail.length) for (const r of starting(trail)) targets.add(r[trail.length]);
    const walk = (i) => {
      const next = trail.at(-1) === i ? trail.slice(0, -1) : [...trail, i], hits = starting(next);
      if (next.length === 3 && hits.length) return send({ kind: 'move', key: next.join('-') });
      trail = hits.length ? next : starting([i]).length ? [i] : [];
      render();
    };
    const tap = (i) => {
      if (b.trail) return walk(i);
      const hits = sel == null ? [] : moves.filter((m) => m.from === sel && m.to === i);
      if (hits.length === 1 && !hits[0].ask) return send({ kind: 'move', key: hits[0].key });
      if (hits.length) { choice = hits; return render(); } // promotion: let the player pick
      if (movable.has(i)) { sel = sel === i ? null : i; choice = null; return render(); }
      const puts = moves.filter((m) => m.from == null && (b.grid === 'drop' ? m.to % b.w === i % b.w : m.to === i));
      if (puts.length === 1 && !puts[0].ask) return send({ kind: 'move', key: puts[0].key });
      if (puts.length) { choice = puts; return render(); }
      if (sel != null) { sel = null; choice = null; render(); }
    };
    const g = svg('g');
    if (b.edges) {
      for (const [a, c, kind] of b.edges) { const [x1, y1] = pos(a), [x2, y2] = pos(c); g.append(svg('line', { x1, y1, x2, y2, class: kind })); }
      for (const i of b.camps ?? []) { const [cx, cy] = pos(i); g.append(svg('circle', { cx, cy, r: S * 0.46, class: 'camp' })); }
      for (const i of b.hq ?? []) { const [cx, cy] = pos(i); g.append(svg('rect', { x: cx - S * 0.46, y: cy - S * 0.46, width: S * 0.92, height: S * 0.92, rx: 6, class: 'hq' })); }
      for (const i of b.dots ?? []) { const [cx, cy] = pos(i); g.append(svg('circle', { cx, cy, r: 5, class: 'star' })); }
    } else if (b.grid === 'triarmy') {
      g.append(...triMap(pos, S), ...(zones ? triZone(b, pos, S) : []));
    } else if (b.grid === 'go') {
      for (let k = 0; k < b.w; k++) {
        g.append(svg('line', { x1: pad, y1: pad + k * S, x2: pad + (b.w - 1) * S, y2: pad + k * S, class: 'bline' }));
        g.append(svg('line', { x1: pad + k * S, y1: pad, x2: pad + k * S, y2: pad + (b.w - 1) * S, class: 'bline' }));
      }
      const star = { 9: [2, 4, 6], 13: [3, 6, 9], 15: [3, 7, 11], 19: [3, 9, 15] }[b.w] ?? [], mid = (b.w - 1) / 2;
      for (const x of star) for (const y of star) if ((b.w !== 9 && b.w !== 15) || (x === mid) === (y === mid)) g.append(svg('circle', { cx: pad + x * S, cy: pad + y * S, r: 4, class: 'star' }));
    } else if (b.grid === 'xiangqi') {
      const line = (x1, y1, x2, y2) => g.append(svg('line', { x1: pad + x1 * S, y1: pad + y1 * S, x2: pad + x2 * S, y2: pad + y2 * S, class: 'bline' }));
      for (let y = 0; y < b.h; y++) line(0, y, b.w - 1, y);
      for (let x = 0; x < b.w; x++) {
        if (x === 0 || x === b.w - 1) line(x, 0, x, b.h - 1);
        else if (b.w === 7) line(x, 0, x, 6); // the mini board has no river
        else { line(x, 0, x, 4); line(x, 5, x, 9); } // the river cuts the inner files
      }
      const px = (b.w - 3) / 2, py = b.h - 3;
      line(px, 0, px + 2, 2); line(px + 2, 0, px, 2); line(px, py, px + 2, py + 2); line(px + 2, py, px, py + 2);
      if (b.w === 9) g.append(svg('text', { x: W / 2, y: pad + 4.5 * S, class: 'river ptext' }, '楚 河　　　漢 界'));
      // the little corner marks where cannons and soldiers start
      const mark = (x, y) => {
        const cx = pad + x * S, cy = pad + y * S, a = 4, l = 8;
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
          if ((x === 0 && sx < 0) || (x === 8 && sx > 0)) continue;
          g.append(svg('path', { d: `M${cx + sx * a} ${cy + sy * (a + l)}V${cy + sy * a}H${cx + sx * (a + l)}`, class: 'bline xqmark' }));
        }
      };
      if (b.w === 9) for (const y of [2, 7]) for (const x of [1, 7]) mark(x, y);
      if (b.w === 9) for (const y of [3, 6]) for (const x of [0, 2, 4, 6, 8]) mark(x, y);
    } else if (b.grid === 'janggi') {
      const line = (x1, y1, x2, y2) => g.append(svg('line', { x1: pad + x1 * S, y1: pad + y1 * S, x2: pad + x2 * S, y2: pad + y2 * S, class: 'bline' }));
      for (let y = 0; y < b.h; y++) line(0, y, b.w - 1, y);
      for (let x = 0; x < b.w; x++) line(x, 0, x, b.h - 1);
      for (const y of [0, 7]) { line(3, y, 5, y + 2); line(5, y, 3, y + 2); }
      const cross = (x, y) => g.append(svg('path', { d: `M${pad + x * S - 5} ${pad + y * S - 5}l10 10m0 -10l-10 10`, class: 'bline' })); // where cannons and soldiers start
      for (const y of [2, 7]) for (const x of [1, 7]) cross(x, y);
      for (const y of [3, 6]) for (const x of [0, 2, 4, 6, 8]) cross(x, y);
    } else if (b.grid === 'shobu') {
      const y = Hh / 2; let d = `M-14 ${y}`; for (let x = -14; x < W + 14; x += 12) d += `q6 -5 12 0`;
      g.append(svg('path', { d, class: 'rope' }), svg('path', { d, class: 'rope strand' }));
    } else if (b.grid === 'hex') { // coloured bars on each side's two edges, pushed away from the centre
      const n = b.w, [cx0, cy0] = [W / 2, Hh / 2];
      for (const [a, c, s] of [[0, n - 1, 0], [(n - 1) * n, n * n - 1, 0], [0, (n - 1) * n, 1], [n - 1, n * n - 1, 1]]) {
        const [x1, y1] = pos(a), [x2, y2] = pos(c), mx = (x1 + x2) / 2 - cx0, my = (y1 + y2) / 2 - cy0, k = (S * 0.62) / Math.hypot(mx, my);
        g.append(svg('line', { x1: x1 + mx * k, y1: y1 + my * k, x2: x2 + mx * k, y2: y2 + my * k, class: `edge e${s}` }));
      }
    } else if (b.grid === 'paper') {
      g.append(...paperLines(b, S, W, Hh, pos, kind));
    } else if (b.grid === 'drop') { // chips behind, then the upright frame with its round holes
      const id = `${pub.round}:${b.cells.filter(Boolean).length}`;
      if (fall.id !== id) fall = { id, at: performance.now() };
      const R = S * 0.38, hole = (i) => { const [cx, cy] = pos(i); return `M${cx - R} ${cy}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0Z`; };
      g.append(svg('rect', { x: 0, y: 0, width: W, height: Hh, class: 'drop-back' }));
      b.cells.forEach((c, i) => { if (c) g.append(svg('g', i === b.last?.to ? { class: 'falling', style: `--drop:${-(Math.floor(i / b.w) + 1) * S}px;animation-delay:${Math.round(fall.at - performance.now())}ms` } : {}, ...pieceEl(kind, c, ...pos(i), S))); });
      g.append(svg('path', { d: `M0 0H${W}V${Hh}H0Z${b.cells.map((_, i) => hole(i)).join('')}`, 'fill-rule': 'evenodd', class: 'drop-frame' }));
      for (const i of [...(b.mark ?? []), ...(b.mark || !b.last ? [] : [b.last.to])]) { const [cx, cy] = pos(i); g.append(svg('circle', { cx, cy, r: R + 1.5, class: b.mark ? 'drop-won' : 'drop-last' })); }
      for (const m of moves) { const [cx, cy] = pos(m.to); g.append(svg('circle', { cx, cy, r: R * 0.5, class: 'drop-land' })); }
    } else if (b.grid === 'wall') {
      // nothing: the grooves are drawn as cells
    } else {
      g.append(...vietBoard(kind, b, pos, S));
      for (let i = 0; i <= b.w; i++) g.append(svg('line', { x1: pad + i * S, y1: pad, x2: pad + i * S, y2: pad + b.h * S, class: 'bline' }));
      for (let i = 0; i <= b.h; i++) g.append(svg('line', { x1: pad, y1: pad + i * S, x2: pad + b.w * S, y2: pad + i * S, class: 'bline' }));
    }
    const lastSet = new Set([b.last?.from, b.last?.to].filter((x) => x != null));
    const markSet = new Set(b.mark ?? []), lit = new Set(aim && moves.length ? b.land?.[aim] ?? b.heads?.find((x) => x.key === aim)?.cells : []);
    for (let i = 0; i < b.w * b.h; i++) {
      if (b.skip?.[i]) continue;
      const [cx, cy] = pos(i), c = b.cells[i];
      const dark = (b.grid === 'checker' || b.grid === 'draughts' || kind === 'knights' || kind === 'dandelion') && (i % b.w + Math.floor(i / b.w)) % 2 === 1;
      const cls = ['cell', dark && 'dark', b.terrain?.[i], lit.has(i) && 'lit', c?.fog && 'fog', c?.ice && 'ice', lastSet.has(i) && 'last', (sel === i || trail.includes(i)) && 'sel', b.polys && targets.has(i) && 'play', markSet.has(i) && 'mark', b.check === i && 'checked'].filter(Boolean).join(' ');
      const [sw, sh] = size(i), hexPts = () => [0, 1, 2, 3, 4, 5].map((k) => { const a = Math.PI / 3 * k + Math.PI / 6; return `${cx + S * 0.57 * Math.cos(a)},${cy + S * 0.57 * Math.sin(a)}`; }).join(' ');
      const kids = b.at ? paperCell(b, i, cls) : [b.shape ? svg('circle', { cx, cy, r: b.shape === 'ring' ? 13 : S * 0.47, class: `${cls} round` }) : b.grid === 'hex' ? svg('polygon', { points: hexPts(), class: `${cls} hexcell` }) : svg('rect', { x: cx - sw / 2, y: cy - sh / 2, width: sw, height: sh, class: cls })];
      if (c && !c.fog && b.grid !== 'drop') kids.push(...pieceEl(kind, c, cx, cy, S, { b, i, pos, from: b.last?.to === i ? b.last.from : null }));
      const full = c && !c.fog;
      if (targets.has(i) && !b.polys) kids.push(svg('circle', { cx, cy, r: b.shape === 'ring' ? 17 : b.at ? 12 : full ? S * 0.46 : 6, class: risky(i) ? 'target danger' : full || b.shape === 'ring' || b.shape === 'dots' ? 'target ring' : 'target' }));
      g.append(svg('g', { onclick: () => tap(i), onpointerdown: b.curves && moves.length ? (e) => pull(e, i) : null, role: 'button', 'aria-label': `Ô ${i % b.w + 1}-${Math.floor(i / b.w) + 1}` }, ...kids));
    }
    if (b.grid === 'paper') g.append(...paperTop(b, S, pad, kind));
    if (b.heads) g.append(...rowHeads(b, S, pos, moves, aim, pickLine));
    // Coordinates as players of each game write them; labels follow the model file/rank, sides follow the screen.
    const M = b.heads ? 38 : inter ? 30 : 22, P = (x, y) => pos(y * b.w + x), half = b.grid === 'hex' ? 0 : inter ? S * 0.5 + 2 : S / 2; // on crossings, clear the piece radius
    const xs = [0, b.w - 1].map((x) => P(x, 0)[0]), ys = [0, b.h - 1].map((y) => P(0, y)[1]);
    const edge = { top: Math.min(...ys) - half - 12, bottom: Math.max(...ys) + half + 13, left: Math.min(...xs) - half - 12, right: Math.max(...xs) + half + 12 };
    for (const [axis, side, label] of coordsFor(kind, b)) {
      if (b.shape) { // letters along the longest row, numbers at the start of each row
        const base = b.shape === 'pyramid' || b.shape === 'dots' ? b.h - 1 : 0;
        for (let k = 0; k < (axis === 'x' ? b.w : b.h); k++) {
          const [px, py] = axis === 'x' ? P(k, base) : P(0, k), up = b.shape === 'ring' || b.polys ? 0 : base ? S * 0.66 : -S * 0.68;
          g.append(svg('text', { x: axis === 'x' ? px : px - S * 0.68, y: axis === 'x' ? py + up : py, class: 'coord' + (b.polys ? (b.cells[k] ? ' gone-name' : ' area-name') : b.shape === 'ring' ? ' dot-name' : '') }, label(k)));
        }
        continue;
      }
      const n = axis === 'x' ? b.w : b.h;
      for (let k = 0; k < n; k++) {
        const t = label(b.box ? k + b.box[axis === 'x' ? 0 : 1] : k);
        if (t == null || t === '') continue;
        const [px, py] = axis === 'x' ? P(k, side === 'model-bottom' || side === 'model-top' ? (side === 'model-bottom' ? b.h - 1 : 0) : 0) : P(0, k);
        let x = px, y = py;
        if (axis === 'x') {
          const s = side === 'model-bottom' ? (P(0, b.h - 1)[1] > P(0, 0)[1] ? 'bottom' : 'top') : side === 'model-top' ? (P(0, 0)[1] < P(0, b.h - 1)[1] ? 'top' : 'bottom') : side;
          y = edge[s];
          if (b.grid === 'hex') y = s === 'top' ? py - S * 0.75 : py + S * 0.75;
        } else {
          x = edge[side];
          if (b.grid === 'hex') x = px - S * 0.8;
        }
        g.append(svg('text', { x, y, class: 'coord' }, t));
      }
    }
    const defs = svg('defs', {},
      svg('radialGradient', { id: 'stoneB', cx: '35%', cy: '30%', r: '70%' }, svg('stop', { offset: '0%', 'stop-color': '#666' }), svg('stop', { offset: '100%', 'stop-color': '#050505' })),
      svg('radialGradient', { id: 'stoneW', cx: '35%', cy: '30%', r: '75%' }, svg('stop', { offset: '0%', 'stop-color': '#ffffff' }), svg('stop', { offset: '100%', 'stop-color': '#cfcfc8' })),
      svg('radialGradient', { id: 'woodDisc', cx: '40%', cy: '35%', r: '75%' }, svg('stop', { offset: '0%', 'stop-color': '#fbe9c4' }), svg('stop', { offset: '100%', 'stop-color': '#d9b072' })),
      svg('linearGradient', { id: 'koma', x1: '0', y1: '0', x2: '0', y2: '1' }, svg('stop', { offset: '0%', 'stop-color': '#f6dca0' }), svg('stop', { offset: '100%', 'stop-color': '#d8b062' })));
    const back = svg('rect', { x: -M, y: -M, width: W + 2 * M, height: Hh + 2 * M, rx: 10, class: 'bboard' });
    return h('div', { class: 'board' + (kind === 'triarmy' && zoom ? ' zoom' : b.box && !zoom ? ' sheet' : ''), style: b.box ? `--cols:${b.w + 1}` : null, onscroll: (e) => { scroll = [e.target.scrollLeft, e.target.scrollTop]; } }, svg('svg', { viewBox: `${-M} ${-M} ${W + 2 * M} ${Hh + 2 * M}`, class: `bsvg g-${b.grid} v-${kind}` }, defs, back, g));
  }

  // Gọi hàng: the first tap lights the line up, the second one calls it.
  const pickLine = (key) => { if (aim === key) return send({ kind: 'move', key }); aim = key; render(); };
  const pickMatch = (r, j) => {
    const js = picked?.r === r ? new Set(picked.js) : new Set(); // one row at a time
    if (!js.delete(j)) js.add(j);
    picked = js.size ? { r, js } : null;
    render();
  };
  // Dandelion's compass and the button that settles what was pointed at or picked up.
  function controls(b, ms) {
    if (pub.phase !== 'play') return null;
    const on = ms.length > 0, blow = pub.kind === 'dandelion', go = (label, key) => h('div', { class: 'row center' }, h('button', { class: 'primary', disabled: !key, onclick: () => send({ kind: 'move', key }) }, label));
    if (blow) return h('div', { class: 'windbox' }, compass({ left: b.left, aim, mine: on && !!b.land, onPick: (k) => { aim = aim === k ? null : k; render(); } }),
      on && b.land && go(aim ? `Thổi ${windName(aim)}, hạt rơi vào ${b.land[aim].length} ô` : 'Chọn một hướng gió', aim));
    if (pub.kind === 'sticks' && on) return go(picked ? `Lấy ${picked.js.size} que ở hàng ${picked.r + 1}` : 'Chọn que muốn lấy', picked && `${picked.r}-${picked.js.size}`);
    if (b.heads && on && ms.some(isButton)) { const m = ms.find((x) => x.key === aim); return go(m ? `Gọi ${m.label.toLowerCase()}` : 'Chọn một hàng hoặc một cột', m?.key); }
    return null;
  }

  // Lasso: drag from a dot to draw the line by hand. Tapping two dots lets the program draw it.
  function pull(e, a) {
    const board = root.querySelector('.bsvg'), b = mine.board, toBoard = (ev) => { const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(board.getScreenCTM().inverse()); return [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10]; };
    let pts = [toBoard(e)];
    const line = svg('path', { class: `ink i${mine.side} draft` });
    board.append(line);
    const move = (ev) => { const p = toBoard(ev), q = pts.at(-1); const n = Math.floor(Math.hypot(p[0] - q[0], p[1] - q[1]) / 4); if (!n) return; for (let k = 1; k <= n; k++) pts.push([0, 1].map((x) => Math.round((q[x] + ((p[x] - q[x]) * k) / n) * 10) / 10)); /* a fast hand skips points */ if (!line.isConnected) root.querySelector('.bsvg')?.append(line); line.setAttribute('d', trace(pts)); };
    const stop = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', stop); line.remove(); };
    const up = () => {
      stop();
      const last = pts.at(-1), to = b.dots.findIndex((d, i) => i !== a && Math.hypot(d[0] - last[0], d[1] - last[1]) < 24);
      if (pts.length < 4) return; // a tap, handled by the click
      if (to < 0) return toast('Kéo tới một chấm chưa dùng');
      const near = pts.findIndex((p) => Math.hypot(p[0] - b.dots[to][0], p[1] - b.dots[to][1]) < 20); // stop where the loop begins
      if (near > 0) pts = pts.slice(0, near + 1);
      const every = Math.ceil(pts.length / (MAX_PTS - 1)), key = `${a}-${to}:${pts.filter((_, k) => k % every === 0 || k === pts.length - 1).map((p) => p.join(',')).join(';')}`;
      try { VARIANTS.lasso.apply({ ...b, turn: mine.side }, mine.side, key); } catch (err) { return toast(err.message); }
      send({ kind: 'move', key });
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', stop);
  }

  function players() {
    const v = VARIANTS[pub.kind];
    return h('div', { class: 'box' }, ...pub.seats.map((u, s) =>
      h('div', { class: 'row' + (pub.toMove.includes(s) ? ' turn' : '') },
        h('strong', {}, `${pub.toMove.includes(s) ? '▶ ' : ''}${name(u)}${u === ctx.uid ? ' (bạn)' : ''}`),
        h('span', { class: 'muted' }, pub.board.sideNames?.[s] ?? v.SIDES[s]), clocks[s])));
  }

  // Shogi: captured pieces wait in hand; the player taps one, then an empty square to drop it.
  function handRow(b, s, moves, mySide) {
    const list = b.hands?.[s];
    if (!list) return null;
    return h('div', { class: 'row hand' }, h('span', { class: 'muted' }, `Trên tay ${VARIANTS[pub.kind].SIDES[s]}:`),
      h('div', { class: 'komadai' + (s === mySide ? '' : ' them') }, list.length ? list.map((p) => (s === mySide && moves.some((m) => m.from === p.key)
        ? h('button', { class: 'koma' + (sel === p.key ? ' sel' : ''), 'aria-label': `Thả ${p.name}, có ${p.n}`, onclick: () => { sel = sel === p.key ? null : p.key; choice = null; render(); } }, h('b', {}, p.t), p.n > 1 && h('small', {}, `×${p.n}`))
        : h('span', { class: 'koma', title: p.name }, h('b', {}, p.t), p.n > 1 && h('small', {}, `×${p.n}`)))) : h('span', { class: 'muted' }, 'trống')));
  }

  // Hidden army: the pieces already lost lie beside the board for both to see.
  function lostRow(b, s) {
    const list = b.lost?.[s];
    if (!list?.length) return null;
    return h('div', { class: 'row lost-row' }, h('span', { class: 'muted' }, `${VARIANTS[pub.kind].SIDES[s]} đã mất:`),
      list.map((p) => h('span', { class: 'lost', title: p.name, 'aria-label': `${p.name}, ${p.n} quân` }, svg('svg', { viewBox: '0 0 40 40' }, ...hidePiece({ t: p.t, s }, 20, 20, 44)), p.n > 1 && h('small', {}, `×${p.n}`))));
  }

  // Nine men's morris: the stones still to place wait beside the board, as on a real table.
  function reserveRow(b, s) {
    const n = b.reserve?.[s];
    if (n == null) return null;
    return h('div', { class: 'row reserve' }, h('span', { class: 'muted' }, `${VARIANTS[pub.kind].SIDES[s]} chưa đặt (${n}):`),
      h('div', { class: 'reserve-stones', 'aria-hidden': 'true' }, Array.from({ length: n }, () => h('i', { class: 'rs p' + s }))));
  }

  // Say what a tap does: placing games only drop stones, others move pieces, some do both.
  function moveHint(ms) {
    if (useCard) return ms[0].from == null ? 'Bấm nút bên dưới bàn để bật lá.' : ms[0].card === 'B' ? 'Chạm Tượng, rồi chạm ô cuối của đường chéo.' : 'Chạm Mã, rồi chạm Tốt muốn đổi chỗ.';
    const said = (mine?.board ?? pub.board).hint;
    if (said) return said;
    const drops = ms.some((m) => m.from == null && m.to != null), walks = ms.some((m) => m.from != null);
    if (pub.kind === 'triarmy') return pub.board.part ? 'Nhóm vừa đi còn quân đi được, đi tiếp hoặc bấm Xong lượt.' : 'Chạm quân rồi chạm chỗ muốn đi. Vòng đỏ nét đứt là chỗ máy bay sẽ bị bắn rơi.';
    if (drops && !walks) return 'Chạm một chỗ trống để đặt quân.';
    if (pub.kind === 'walls') return 'Chạm quân rồi chạm ô sáng để đi, hoặc chạm rãnh giữa hai ô để đặt tường.';
    if (drops) return 'Chạm quân rồi chạm ô muốn đi, hoặc chạm thẳng chỗ trống để đặt.';
    return 'Chạm quân rồi chạm ô muốn đi.';
  }

  function render() {
    draw();
    const el = zoom && root.querySelector('.board.zoom');
    if (el) [el.scrollLeft, el.scrollTop] = [...scroll];
    followPaper();
  }

  // Endless caro: keep the same squares in view when paper is added on the left or top, and go to a mark that is out of sight.
  function followPaper() {
    const el = root.querySelector('.board.sheet'), raw = mine?.board ?? pub?.board;
    if (!el || !raw?.box) { paper = null; return; }
    const [x0, y0, x1] = raw.box, cell = el.querySelector('.bsvg').clientWidth / (x1 - x0 + 2.2), last = raw.last?.to;
    let [x, y] = paper ? [scroll[0] + (paper.x0 - x0) * cell, scroll[1] + (paper.y0 - y0) * cell] : [(el.scrollWidth - el.clientWidth) / 2, (el.scrollHeight - el.clientHeight) / 2];
    if (last != null && last !== paper?.last) {
      const cx = ((last % 99) - x0 + 1.1) * cell, cy = (Math.floor(last / 99) - y0 + 1.1) * cell, m = 2 * cell;
      if (cx < x + m || cx > x + el.clientWidth - m) x = cx - el.clientWidth / 2;
      if (cy < y + m || cy > y + el.clientHeight - m) y = cy - el.clientHeight / 2;
    }
    [el.scrollLeft, el.scrollTop] = [x, y];
    scroll = [el.scrollLeft, el.scrollTop];
    paper = { x0, y0, last };
  }

  const tools = () => (pub.board.box ? h('div', { class: 'row board-tools' }, h('button', { onclick: () => { zoom = !zoom; render(); } }, zoom ? 'Phóng to giấy' : 'Xem cả tờ giấy')) : pub.kind === 'triarmy' && h('div', { class: 'row board-tools' },
    h('button', { onclick: () => { zones = !zones; render(); } }, zones ? 'Ẩn vùng phòng không' : 'Hiện vùng phòng không'),
    h('button', { class: 'zoomer', onclick: () => { zoom = !zoom; render(); } }, zoom ? 'Thu nhỏ bàn' : 'Phóng to bàn')));

  function draw() {
    updateClocks();
    if (!pub || pub.phase === 'lobby') return renderLobby();
    const got = mine && pub.seats.includes(ctx.uid) ? mine : null, card = got?.board.card, cardMoves = card ? got.moves.filter((m) => m.card) : [];
    if (!cardMoves.length) useCard = false;
    const me = card ? { ...got, moves: useCard ? cardMoves : got.moves.filter((m) => !m.card) } : got;
    const cardBox = card && h('div', { class: `secret${card.used ? ' spent' : ''}` }, h('strong', {}, `Lá bí mật của bạn: ${card.name}`), h('span', {}, card.used ? 'Đã dùng.' : card.text),
      !card.used && pub.toMove.includes(me.side) && h('button', { disabled: !cardMoves.length, 'aria-pressed': String(useCard), onclick: () => { useCard = !useCard; sel = null; choice = null; render(); } }, useCard ? 'Thôi, đi quân thường' : cardMoves.length ? 'Dùng lá này (mất lượt)' : 'Chưa dùng được lúc này'));
    let { b, moves: free } = sheet(me?.board ?? pub.board, me && pub.phase === 'play' && pub.toMove.includes(me.side));
    if (b.swap) free = b.swap.flatMap((from) => (b.cells[from] ? b.swap.filter((to) => to !== from).map((to) => ({ key: `${from}-${to}`, from, to })) : []));
    const step = `${pub.round}:${pub.step}:${pub.phase}`;
    if (shown.id !== step) { shown = { id: step, at: performance.now() }; aim = picked = null; }
    setSince(performance.now() - shown.at);
    if (['grapes', 'knights'].includes(pub.kind) && me?.moves[0]?.from != null) sel = me.moves[0].from; // one piece only: no need to pick it up first
    const log = logBox(pub.lines.slice(-6).map((l) => h('li', {}, `${name(pub.seats[l.side])}: ${l.text}${l.check ? ' (chiếu)' : ''}`)), 'Nước đi gần nhất');
    const viewSide = me?.side ?? 0;
    const table = pub.kind === 'sticks' ? h('div', { class: 'board' }, matchTable(b, picked, pub.phase === 'play' && !!me?.moves.length, pickMatch)) : boardEl(b, free ?? me?.moves ?? [], me?.side === 1 && !b.noflip);
    const hand = controls(b, me?.moves ?? []);
    const board = [tools(), handRow(b, 1 - viewSide, me?.moves ?? [], me?.side), reserveRow(b, 1 - viewSide), lostRow(b, 1 - viewSide), ...(pub.kind === 'dandelion' && hand ? [h('div', { class: 'with-wind' }, table, hand)] : [table, hand]), lostRow(b, viewSide), reserveRow(b, viewSide), handRow(b, viewSide, me?.moves ?? [], me?.side)];
    const choiceBox = choice && h('div', { class: `box stack${pub.kind === 'triarmy' ? ' tri-pick' : ''}` }, h('p', {}, 'Chọn cách đi:'),
      h('div', { class: 'row' }, choice.map((m) => h('button', { class: 'primary', onclick: () => send({ kind: 'move', key: m.key }) }, m.label ?? m.key)),
        h('button', { onclick: () => { choice = null; render(); } }, 'Hủy')));
    if (pub.phase === 'over') {
      const r = pub.result;
      const title = r.winner == null ? 'Hòa' : `${name(r.winner)} thắng`;
      const why = r.winner == null && r.reason === 'hole' ? 'hố đen hút bằng nhau' : r.reason === 'five' && b.k ? `đủ ${b.k} quân liền` : REASON[r.reason] ?? r.reason;
      return show(root, h('div', { class: 'card ' + (r.winner === ctx.uid ? 'win' : r.winner == null ? '' : 'lose') }, h('h2', {}, `${title} (${why})`)),
        players(), ...board, h('p', { class: 'verdict' }, h('strong', {}, `${title}: ${why}.`), b.outcome && ` ${b.outcome}`), log,
        ctx.isHost && h('div', { class: 'row' }, h('button', { class: 'primary', onclick: () => start(true) }, 'Ván mới, đổi lượt đi trước'), h('button', { onclick: backToLobby }, icon('home'), 'Về sảnh')));
    }
    const offerBox = me && pub.offer === 1 - me.side && h('div', { class: 'box stack' }, h('p', {}, `${name(pub.seats[pub.offer])} xin hòa.`),
      h('div', { class: 'row' }, h('button', { class: 'primary', onclick: () => send({ kind: 'accept' }) }, 'Đồng ý hòa'), h('button', { onclick: () => send({ kind: 'decline' }) }, 'Từ chối')));
    const myTurn = me && pub.toMove.includes(me.side);
    return show(root, players(),
      !me && h('p', { class: 'muted' }, 'Bạn đang xem ván này.'),
      me && coach(myTurn ? `Tới lượt bạn. ${moveHint(me.moves ?? [])}${b.cells.some((c) => c?.s === 'h') ? ' Chạm quân úp để lật.' : ''}` : 'Chờ bên kia đi...', myTurn),
      offerBox, b.note && h('p', { class: 'box' }, b.note), cardBox, ...board, choiceBox,
      me && !b.heads && !b.wind && !b.land && me.moves.some(isButton) && h('div', { class: 'row' },
        me.moves.filter(isButton).map((m) => h('button', { class: m.key === 'agree' || m.key === 'end' || m.key === 'ready' ? 'primary' : '', onclick: () => send({ kind: 'move', key: m.key }) }, m.label))),
      me && h('div', { class: 'row' },
        myTurn && pub.offer == null && h('button', { onclick: () => send({ kind: 'offer' }) }, 'Xin hòa'),
        pub.offer === me.side && h('span', { class: 'muted' }, 'Đã xin hòa, chờ trả lời.'),
        h('button', { class: 'link', onclick: async () => { if (await confirmBox('Đầu hàng ván này?', 'Đầu hàng')) send({ kind: 'resign' }); } }, 'Đầu hàng')),
      hasEats(pub.kind) && eatHelp(pub.kind, b, (c) => svg('svg', { viewBox: '0 0 48 48', class: `bsvg v-${pub.kind} g-${b.grid} eat-pic`, 'aria-hidden': 'true' }, ...pieceEl(pub.kind, { ...c, s: me?.side ?? 0 }, 24, 24, 48)), sel != null && b.cells[sel]?.s === me?.side ? b.cells[sel].t : null, me?.side ?? 0, svg), log);
  }

  const unsubs = [
    net.watch(`${base}/public`, (v) => { const old = pub; pub = parse(v); play(boardCues(old, pub, ctx.uid).map((c) => (c === 'boom' ? 'capture' : c))); // taking a piece is no explosion: a soft knock, no shaking
      tell(old, pub, (a, b) => boardNews(a, b, ctx.uid, (u) => (u === ctx.uid ? 'Bạn' : name(u)))); render(); }),
    net.watch(`${base}/private/${ctx.uid}`, (v) => { mine = parse(v); render(); }),
  ];
  if (ctx.isHost) {
    net.get(`${base}/hostState`).then((v) => { game ??= parse(v); });
    unsubs.push(net.watch(`${base}/inbox`, onInbox));
  }
  render();
  return { rerender: render, again: () => start(true), kind: () => (pub?.kind && pub.phase !== 'lobby' ? pub.kind : setup.kind), unmount: () => { clearInterval(timer); bots.stop(); unsubs.forEach((f) => f()); } };
}
