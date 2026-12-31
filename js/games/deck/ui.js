// Bài lá screens. The host device runs engine.js; players send actions; everyone sees only their own cards.
import { now as roomNow } from '../../clock.js';
import * as net from '../../net.js';
import { h, show, toast, coach, confirmBox, logBox, callout, icon } from '../../ui.js';
import { seatOrder, seatsFor, spinSeats, nextSeats } from '../../seats.js';
import { saveSetup, loadSetup } from '../../series.js';
import { pic } from '../../pics.js';
import { play } from '../../fx.js';
import { deckCues } from '../../cues.js';
import { feed, tableNews } from '../../news.js';
import { GAMES, createGame, submit, timeout, privateFor, publicFor } from './engine.js';
import { label, red, RANKS, SUITS, rank, suit, JOKER } from './cards.js';
import { think } from './bot.js';
import { BETS, kind as xiKind } from './xidach.js';
import { ANIMALS } from './baucua.js';
import { claimLabel } from './cheat.js';
import { ROLES, ACTS } from './court.js';
import { CARDS } from './letter.js';
import { DISHES } from './feast.js';
import { arrange as mbArrange, split as mbSplit, score as mbScore, isFoul, instant as mbInstant } from './maubinh.js';
import { HAND_NAME } from './poker.js';
import { pokerHelp, handLadder } from './poker-help.js';
import { helpBox, ladder, chopHelp, xiRows, caoRows } from './ladders.js';
import { xiOdds, casinoOdds, bustChance } from './xi-odds.js';
import { score as caoScore } from './baicao.js';
import { isBot, botControls, botRunner } from '../../bots.js';

const START_POINTS = 1000;
const SPIN_MS = 3200, REEL_LEN = 25; // Bầu cua reels
const CHIP_COLORS = ['#ffd23f', '#4dabf7', '#ff6b6b', '#51cf66', '#cc8bff', '#ff922b', '#22d3d3', '#f783ac', '#f1f3f5', '#a9e34b'];
const TURN_SECONDS = [30, 45, 60, 90, 120, 180];
const INTRO = {
  tienlen: ['Đánh bộ lớn hơn bộ trên bàn, không đè được thì bỏ lượt.', 'Ai hết bài trước thì thắng.', 'Heo (lá 2) lớn nhất, chặt được bằng đôi thông và tứ quý.'],
  sam: ['Mỗi người 10 lá, không xét chất. Hết bài trước thì thắng.', 'Tự tin thì Báo sâm: đánh hết bài mà không ai đè được.', 'Lá 2 lớn nhất, chỉ tứ quý chặt được.'],
  phom: ['Ghép 3 lá cùng số, hoặc 3 lá liền nhau cùng chất, thành phỏm.', 'Mỗi lượt ăn hoặc bốc một lá, rồi đánh một lá. Mỗi người đánh 4 lá.', 'Còn ít điểm lẻ nhất thì thắng. Đủ 9 lá trong phỏm là ù.'],
  maubinh: ['Xếp 13 lá thành chi đầu 3 lá, chi giữa 5 lá, chi cuối 5 lá.', 'Chi sau phải mạnh hơn chi trước, sai là binh lủng.', 'So từng chi với từng người. Có nút Xếp giúp.'],
  baicao: ['Mỗi người 3 lá, chia xong là lật.', 'Điểm là hàng đơn vị của tổng 3 lá, J Q K tính 10.', 'Ba tây (3 lá J Q K) lớn nhất. Người thắng ăn 20 điểm của mỗi người thua.'],
  poker: ['Mỗi người 2 lá úp, 5 lá chung lật dần.', 'Ghép 5 lá tốt nhất trong 7 lá để so.', 'Mỗi vòng được xem, theo, tố hoặc bỏ bài.'],
  baucua: ['Mọi người đặt điểm vào 6 linh vật cùng lúc.', 'Máy lắc 3 xúc xắc. Linh vật ra mấy lần thì ăn mấy lần tiền đặt.', 'Linh vật không ra thì mất tiền đặt.'],
  cheat: ['Úp 1 đến 4 lá và khai theo thứ tự A, 2, 3... Được khai dối.', 'Người kế tiếp có thể bắt. Ai sai thì ôm cả chồng bài.', 'Hết bài trước thì thắng.'],
  hearts: ['4 người, mỗi người 13 lá. Phải theo chất được mở.', 'Mỗi lá cơ 1 điểm phạt, Q♠ 13 điểm phạt.', 'Ít điểm phạt nhất thì thắng. Ăn trọn 26 điểm thì đảo lại cho người khác.'],
  court: ['Mỗi người 2 vai úp và 2 lượng. Khai vai để thu thuế, ám sát, ra trận, đi sứ, bắt mạch.', 'Được khai gian. Ai nghi thì bắt, sai bên nào bên đó mất một vai.', 'Mất cả 2 vai thì bị loại. Người cuối cùng còn lại thắng.'],
  letter: ['Mỗi lượt rút 1 lá, đánh 1 lá và làm theo lá đó.', 'Lá số càng lớn càng mạnh. Bị loại thì ngồi xem.', 'Còn một người, hoặc hết chồng thì ai cầm lá lớn nhất thắng.'],
  feast: ['Mọi người cùng chọn giữ 1 món, rồi chuyền phần còn lại cho người kế tiếp.', 'Mỗi món có cách tính điểm riêng, xem mục Cách tính điểm khi chơi.', 'Chơi 3 vòng. Mứt Tết tính cuối ván. Nhiều điểm nhất thắng.'],
  xidach: ['Nhà cái đổi người mỗi ván.', 'Rút bài cho gần 21 điểm nhất, quá 21 là quắc.', 'Tay con dưới 16, nhà cái dưới 15 thì phải rút thêm.', 'Luật thêm, bật sẵn: Quắc trên 24 điểm thì phải đền, dù bên kia cũng quắc.'],
};
const FEAST_HELP = ['Bánh chưng: mỗi bộ 3 cái 10 điểm.', 'Giò lụa: 1 cái 2, 2 cái 4, 3 cái 7, từ 4 cái chỉ còn 3.', 'Nem rán: cái đầu 1, mỗi cái sau 3.',
  'Thịt kho 2 điểm. Mỗi Dưa hành đi cặp với một Thịt kho thêm 3.', 'Xôi gấc: chỉ mình bạn có thì mỗi đĩa 3, không thì 1.', 'Lì xì: đúng số ghi trên bao.', 'Mứt Tết tính cuối ván: 1, 3, 6, 10, 15 điểm.'];
const CASINO_INTRO = ['Mỗi người đấu riêng với máy, chơi một mình cũng được.', 'Gần 21 điểm hơn máy là thắng, quá 21 là quắc và thua ngay.', 'Có 21 điểm ngay hai lá đầu là xì dách, thắng 1,5 lần cược.', 'Hai lá đầu được gấp đôi cược. Hai lá bằng điểm nhau thì được tách thành hai tay.', 'Máy dưới 17 phải rút, từ 17 thì dừng.'];
const parse = (v) => { try { return typeof v === 'string' ? JSON.parse(v) : null; } catch { return null; } };

// The Joker is drawn: a two-colour jester cap with three bells, JOKER written down the corners.
const JOKER_ART = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M7 31 Q11 15 4 8 Q15 13 20 5 Q25 13 36 8 Q29 15 33 31 Z" fill="#c0182b"/><path d="M20 5 Q25 13 36 8 Q29 15 33 31 L20 31 Z" fill="#1b1b1f"/><rect x="6" y="31" width="28" height="5" rx="1" fill="#d9a400"/><circle cx="4" cy="8" r="2.6" fill="#d9a400"/><circle cx="20" cy="5" r="2.6" fill="#d9a400"/><circle cx="36" cy="8" r="2.6" fill="#d9a400"/></svg>';
export function cardEl(c, props = {}) {
  if (c === JOKER) {
    const mid = h('span', { class: 'mid joker-art' });
    mid.innerHTML = JOKER_ART; // fixed markup above, no user text
    return h('button', { class: `dcard joker${props.sel ? ' sel' : ''}`, 'aria-label': 'Joker', 'aria-pressed': props.sel ? 'true' : null, disabled: !props.onclick, ...props, sel: null },
      h('span', { class: 'idx jk', 'aria-hidden': 'true' }, 'JOKER'), mid, h('span', { class: 'idx br jk', 'aria-hidden': 'true' }, 'JOKER'));
  }
  const r = RANKS[rank(c)], s = SUITS[suit(c)], face = 'JQKA'.includes(r);
  return h('button', { class: `dcard ${red(c) ? 'red' : 'black'}${face ? ' face' : ''}${props.sel ? ' sel' : ''}`, 'aria-label': label(c), 'aria-pressed': props.sel ? 'true' : null, disabled: !props.onclick, ...props, sel: null },
    h('span', { class: 'idx', 'data-s': s, 'aria-hidden': 'true' }, r),
    h('span', { class: 'mid', 'aria-hidden': 'true' }, 'JQK'.includes(r) ? r : s),
    h('span', { class: 'idx br', 'data-s': s, 'aria-hidden': 'true' }, r));
}
const back = () => h('span', { class: 'dcard back', role: 'img', 'aria-label': 'Lá úp' });

// These move the dealer or button around a fixed table, or let the last winner lead, by their own rules.
const OWN_OPENER = ['xidach', 'poker', 'tienlen', 'sam', 'phom'];
export function mount(root, ctx) {
  const base = `rooms/${ctx.code}`;
  let pub = null, mine = null, game = null, sel = [];
  const setup = { kind: GAMES[ctx.initial] ? ctx.initial : 'tienlen', mode: null, turnSec: 60 };
  Object.assign(setup, loadSetup(ctx.code, setup.kind));
  const tell = feed(callout);
  const name = (u) => ctx.players()[u]?.name ?? '???';
  const timer = h('span', { class: 'muted' });
  const updateTimer = () => {
    const left = pub?.endsAt ? Math.max(0, Math.ceil((pub.endsAt - roomNow()) / 1000)) : null;
    timer.textContent = left == null ? '' : `Còn ${left} giây`;
  };

  // ---------- host ----------
  async function publish() {
    game.endsAt = game.phase === 'play' ? roomNow() + game.turnSec * 1000 : null; // every action restarts the clock
    await net.set(`${base}/hostState`, JSON.stringify(game));
    await net.set(`${base}/private`, Object.fromEntries(game.seats.map((u) => [u, JSON.stringify({ ...privateFor(game, u), round: game.round })])));
    await net.set(`${base}/public`, JSON.stringify({ ...publicFor(game), round: game.round, endsAt: game.endsAt }));
    bots.poke();
  }
  const keep = (g) => ({ ...g, round: game.round, turnSec: game.turnSec, seen: game.seen });
  const tick = setInterval(() => {
    updateTimer();
    if (!ctx.isHost || !game || game.phase !== 'play' || !game.endsAt || roomNow() <= game.endsAt) return;
    game = keep(timeout(game));
    publish();
  }, 500);

  // Bots in the game act when it waits on them; a bot removed mid-game just stops and its clock runs out.
  const bots = botRunner(() => {
    if (!ctx.isHost || !game || game.phase !== 'play') return;
    const p = publicFor(game);
    for (const u of p.waiting) {
      const me = ctx.players()[u];
      if (!isBot(u) || !me) continue;
      const a = think(game.kind, privateFor(game, u).view, p.view, u, me.level);
      if (!a) continue;
      try { game = keep(submit(game, u, a)); } catch { continue; }
      publish();
      return;
    }
  });

  async function start(again) {
    const points = again && game?.points ? { ...game.points } : {};
    const online = seatOrder(ctx.players());
    for (const u of online) points[u] ??= START_POINTS;
    const v = GAMES[setup.kind];
    const mode = setup.mode ?? v.MODES?.[0]?.[0];
    const able = online.filter((u) => points[u] > 0).slice(0, v.MAX); // D1
    const seats = seatsFor(`${ctx.code}:${setup.kind}`, able, game?.kind === setup.kind ? game.seats : null, OWN_OPENER.includes(setup.kind) ? spinSeats : nextSeats);
    const rules = Object.fromEntries((v.RULES ?? []).map(([k, , on]) => [k, setup.rules?.[k] ?? on]));
    const opts = { rules, mode, prev: again ? game?.g : null, first: again ? game?.result?.winner : null, round: pub?.round || 0 };
    try { game = createGame({ seats, kind: setup.kind, opts, points }); } catch (e) { return toast(e.message); }
    Object.assign(game, { round: (pub?.round || 0) + 1, turnSec: setup.turnSec, seen: {} });
    saveSetup(ctx.code, setup.kind, setup);
    sel = [];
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

  const backToLobby = () => net.set(`${base}/public`, JSON.stringify({ phase: 'lobby', round: pub?.round || 0 }));

  // ---------- player ----------
  const send = (act) => { sel = []; net.set(`${base}/inbox/${ctx.uid}`, JSON.stringify({ round: mine.round, n: Date.now(), act })); };

  function renderLobby() {
    const n = Object.values(ctx.players()).filter((p) => p.online).length;
    const v = GAMES[setup.kind], mode = setup.mode ?? v.MODES?.[0]?.[0], min = v.minFor?.(mode) ?? v.MIN, extra = v.rulesFor?.(mode) ?? v.RULES;
    const intro = h('ul', { class: 'muted intro' }, ((mode === 'may' ? CASINO_INTRO : INTRO[setup.kind]) ?? []).map((t) => h('li', {}, t)), h('li', {}, `Mỗi người có ${START_POINTS} điểm ảo, chỉ để tính thắng thua trong phòng.`));
    if (!ctx.isHost) return show(root, intro, h('p', {}, `Đang có ${n} người.`), h('p', { class: 'muted' }, 'Chờ chủ phòng bắt đầu...'));
    return show(root,
      h('div', { class: 'box' },
        v.MODES && h('label', {}, 'Luật', h('select', { onchange: (e) => { setup.mode = e.target.value; renderLobby(); } },
          v.MODES.map(([k, t]) => h('option', { value: k, selected: (setup.mode ?? v.MODES[0][0]) === k }, t)))),
        extra?.length > 0 && h('fieldset', { class: 'rules' }, h('legend', {}, 'Luật thêm (tick để bật)'),
          extra.map(([k, label, on]) => h('label', { class: 'check' },
            h('input', { type: 'checkbox', checked: setup.rules?.[k] ?? on, onchange: (e) => { (setup.rules ??= {})[k] = e.target.checked; } }), label))),
        h('label', {}, 'Mỗi lượt', h('select', { onchange: (e) => { setup.turnSec = Number(e.target.value); } },
          TURN_SECONDS.map((s) => h('option', { value: s, selected: s === setup.turnSec }, `${s} giây`)))),
        botControls(ctx)),
      intro,
      h('p', { class: n < min || n > v.MAX ? 'warn' : '' }, `Đang có ${n} người, ${v.name} cần ${min}-${v.MAX}.${n > v.MAX ? ' Người vào sau sẽ xem.' : ''}`),
      h('button', { class: 'primary', onclick: () => start(false), disabled: n < min }, 'Bắt đầu'));
  }

  function players() {
    const vw = pub.view;
    return h('div', { class: 'box' }, ...pub.seats.map((u) => {
      const turn = pub.waiting.includes(u);
      const extra = [vw.dealer === u && 'nhà cái', vw.button === u && 'nút', vw.bets?.[u] && `cược ${vw.bets[u]}`, vw.stacks && `còn ${vw.stacks[u]}`, vw.counts?.[u] && `${vw.counts[u]} lá`,
        vw.passed?.includes(u) && 'bỏ lượt', vw.taken && `${vw.taken[u]} điểm phạt`, vw.coins && `${vw.coins[u]} lượng, ${vw.alive[u]} vai`,
        vw.out?.includes(u) && 'bị loại', vw.safe?.includes(u) && 'được canh', vw.done && !vw.dice && (vw.done.includes(u) ? 'đã đặt' : 'đang đặt'), vw.folded?.includes(u) && 'bỏ bài'].filter(Boolean).join(', ');
      return h('div', { class: 'row' + (turn ? ' turn' : '') },
        h('strong', {}, `${turn ? '▶ ' : ''}${name(u)}${u === ctx.uid ? ' (bạn)' : ''}`),
        h('span', { class: 'muted' }, extra), h('span', {}, `${pub.points[u]} điểm`));
    }));
  }

  // Cards each other player holds face down, so the table looks like a real one. Null when the game has no hands.
  function heldBy(vw, u) {
    if (vw.counts?.[u] != null) return vw.counts[u];
    switch (pub.kind) {
      case 'poker': return vw.folded?.includes(u) ? 0 : 2;
      case 'baicao': return 3;
      case 'letter': return vw.out?.includes(u) ? 0 : 1;
      case 'court': return vw.alive?.[u] ?? null;
      default: return null;
    }
  }
  function opponents() {
    const vw = pub.view, others = pub.seats.filter((u) => u !== ctx.uid);
    if (others.every((u) => heldBy(vw, u) == null)) return null;
    return h('div', { class: 'opp-ring' }, others.map((u) => {
      const n = heldBy(vw, u) ?? 0;
      return h('div', { class: 'opp' + (pub.waiting.includes(u) ? ' turn' : '') + (n === 0 ? ' gone' : '') },
        h('div', { class: 'opp-fan', 'aria-hidden': 'true' }, Array.from({ length: Math.min(n, 7) }, (_, i) => h('span', { class: 'dcard back', style: `--i:${i - (Math.min(n, 7) - 1) / 2}` }))),
        h('strong', {}, name(u)), h('small', {}, n ? `${n} lá` : 'hết bài'));
    }));
  }

  // ---------- tiến lên ----------
  function tienlen(v, me) {
    const lead = v.lead;
    const myTurn = me?.waiting;
    const toggle = (c) => { sel = sel.includes(c) ? sel.filter((x) => x !== c) : [...sel, c]; render(); };
    const place = (i) => ['Nhất', 'Nhì', 'Ba', 'Tư'][i] ?? `Thứ ${i + 1}`, myPlace = v.out?.indexOf(ctx.uid) ?? -1;
    return [
      v.rank && v.out?.length > 0 && h('div', { class: 'row wrap tl-rank', role: 'status' },
        v.out.map((u, i) => h('span', { class: 'chip' }, `${place(i)}: ${name(u)}`))),
      myPlace >= 0 && !v.winner && h('p', { class: 'box center' }, `Bạn về ${place(myPlace).toLowerCase()}. Chờ mọi người đánh xong.`),
      h('div', { class: 'box' }, h('p', { class: 'muted' }, lead ? `Trên bàn (${name(lead.by)}):` : 'Bàn trống, người tới lượt mở vòng mới.'),
        lead && h('div', { class: 'hand' }, lead.cards.map((c) => cardEl(c)))),
      me && coach(myPlace >= 0 ? '' : myTurn ? (v.mustPlay != null ? `Nước đầu phải có lá ${label(v.mustPlay)}. Chạm các lá muốn đánh rồi bấm Đánh.`
        : !lead || lead.by === ctx.uid ? 'Bạn mở vòng mới: chạm các lá muốn đánh rồi bấm Đánh.' : `Chạm các lá đè được bộ của ${name(lead.by)} rồi bấm Đánh, hoặc Bỏ lượt.`)
        : `Chờ ${name(v.turn)} đánh...`, myTurn),
      me && h('div', { class: 'row act-row' },
        h('button', { class: 'primary', disabled: !myTurn || !sel.length, onclick: () => send({ kind: 'play', cards: sel }) }, 'Đánh'),
        h('button', { disabled: !myTurn || !lead || lead.by === ctx.uid, onclick: () => send({ kind: 'pass' }) }, 'Bỏ lượt'),
        sel.length > 0 && h('button', { class: 'link', onclick: () => { sel = []; render(); } }, 'Bỏ chọn')),
      me && h('div', { class: 'hand dhand' }, v.hand.map((c) => cardEl(c, { sel: sel.includes(c), onclick: () => toggle(c) }))),
      me && chopHelp(v.north ? 'north' : 'south', v.hand, cardEl),
    ];
  }
  // ---------- sâm lốc ----------
  function sam(v, me) {
    const myTurn = me?.waiting, lead = v.lead;
    if (v.phase === 'call') return [
      me && coach(myTurn ? 'Xem bài rồi chọn: Báo sâm nếu tin là không ai đè được bạn tới hết bài.' : 'Đã chọn. Chờ người khác chọn.', myTurn),
      myTurn && h('div', { class: 'row act-row' }, h('button', { class: 'primary', onclick: () => send({ kind: 'call', sam: false }) }, 'Không báo'), h('button', { onclick: () => send({ kind: 'call', sam: true }) }, 'Báo sâm')),
      me && h('div', { class: 'hand dhand' }, v.hand.map((c) => cardEl(c))),
      me && chopHelp('sam', v.hand, cardEl),
    ];
    const toggle = (c) => { sel = sel.includes(c) ? sel.filter((x) => x !== c) : [...sel, c]; render(); };
    const open = !lead || lead.by === ctx.uid;
    return [
      v.sam && h('p', { class: 'box center' }, `${v.sam === ctx.uid ? 'Bạn' : name(v.sam)} đang báo sâm. Đè được một lần là chặn được sâm.`),
      h('div', { class: 'box' }, h('p', { class: 'muted' }, lead ? `Trên bàn (${name(lead.by)}):` : 'Bàn trống, người tới lượt mở vòng mới.'), lead && h('div', { class: 'hand' }, lead.cards.map((c) => cardEl(c)))),
      me && coach(!myTurn ? `Chờ ${name(v.turn)} đánh...` : v.high ? 'Người kế còn 1 lá: đánh lẻ thì phải đánh lá lớn nhất.' : open ? 'Bạn mở vòng mới: chạm các lá muốn đánh rồi bấm Đánh.' : `Chạm các lá đè được bộ của ${name(lead.by)} rồi bấm Đánh, hoặc Bỏ lượt.`, myTurn),
      me && h('div', { class: 'row act-row' },
        h('button', { class: 'primary', disabled: !myTurn || !sel.length, onclick: () => send({ kind: 'play', cards: sel }) }, 'Đánh'),
        h('button', { disabled: !myTurn || open, onclick: () => send({ kind: 'pass' }) }, 'Bỏ lượt'),
        sel.length > 0 && h('button', { class: 'link', onclick: () => { sel = []; render(); } }, 'Bỏ chọn')),
      me && h('div', { class: 'hand dhand' }, v.hand.map((c) => cardEl(c, { sel: sel.includes(c), onclick: () => toggle(c) }))),
      me && chopHelp('sam', v.hand, cardEl),
    ];
  }
  // ---------- phỏm ----------
  function phom(v, me) {
    const myTurn = me?.waiting, drop = myTurn && v.phase === 'drop', pick = sel.find((c) => v.canDrop.includes(c));
    const seat = (u) => h('div', { class: 'ph-seat' + (v.turn === u ? ' turn' : '') }, h('strong', {}, u === ctx.uid ? 'Bạn' : name(u)), h('small', { class: 'muted' }, `đã đánh ${v.drops[u]}/4`),
      v.eaten[u].length > 0 && !v.laid[u] && h('div', {}, h('small', {}, 'Đã ăn'), h('div', { class: 'hand small static' }, v.eaten[u].map((c) => cardEl(c)))),
      v.laid[u] ? h('div', {}, h('small', {}, v.laid[u].mom ? 'Móm' : `Đã hạ, còn ${v.laid[u].pts} điểm lẻ`), v.laid[u].melds.map((m) => h('div', { class: 'hand small static ph-meld' }, m.map((c) => cardEl(c)))))
        : null,
      h('div', { class: 'hand small ph-trash' }, v.discards[u].map((c) => cardEl(c))));
    return [
      h('div', { class: 'ph-table' }, pub.seats.map(seat)),
      h('div', { class: 'ph-mid' }, h('div', { class: 'ph-stock' }, v.deck ? back() : null, h('small', {}, `Nọc còn ${v.deck} lá`)),
        v.last && v.phase === 'take' && h('div', { class: 'ph-last' }, cardEl(v.last.c), h('small', {}, `${v.last.by === ctx.uid ? 'Bạn' : name(v.last.by)} vừa đánh`))),
      me && coach(!myTurn ? `Chờ ${name(v.turn)}...` : drop ? 'Chạm một lá rồi bấm Đánh lá này.' : v.canEat ? 'Lá vừa đánh ghép được phỏm: Ăn, hoặc bốc một lá từ nọc.' : 'Bấm Bốc một lá từ nọc.', myTurn),
      myTurn && h('div', { class: 'row act-row' }, drop ? h('button', { class: 'primary', disabled: pick == null, onclick: () => send({ kind: 'drop', c: pick }) }, 'Đánh lá này')
        : [v.canEat && h('button', { class: 'primary', onclick: () => send({ kind: 'eat' }) }, 'Ăn'), h('button', { class: v.canEat ? '' : 'primary', onclick: () => send({ kind: 'draw' }) }, 'Bốc')]),
      me && !v.laid[ctx.uid] && h('div', { class: 'ph-mine' }, v.groups.map((g, i, a) => g.length > 0 && h('div', { class: 'ph-group' + (i < a.length - 1 ? ' done' : '') },
        h('small', {}, i < a.length - 1 ? 'Phỏm' : `Lẻ: ${v.left} điểm`), h('div', { class: 'hand static' }, g.map((c) => cardEl(c, { sel: sel.includes(c), onclick: drop && v.canDrop.includes(c) ? () => { sel = [c]; render(); } : null })))))),
    ];
  }
  // ---------- mậu binh ----------
  let mb = null, mbRound = null, mbSel = null; // my arrangement in progress
  const ROW_NAME = ['Chi đầu', 'Chi giữa', 'Chi cuối'];
  const rowTags = (cards) => mbSplit(cards).reduce((o, r, i) => { const k = mbScore(r)[0]; return { ...o, [k]: o[k] ? `${o[k]}, ${ROW_NAME[i].toLowerCase()}` : ROW_NAME[i] }; }, {});
  function maubinh(v, me) {
    if (!me) return [h('p', { class: 'muted center' }, `Đã xếp xong: ${v.ready.length}/${pub.seats.length}`)];
    if (mbRound !== mine.round) { mb = [...v.hand]; mbRound = mine.round; mbSel = null; }
    const cards = v.mine ?? mb, done = !!v.mine, foul = !mbInstant(cards) && isFoul(cards);
    const tap = (c) => { if (mbSel == null || mbSel === c) mbSel = mbSel === c ? null : c; else { const i = mb.indexOf(mbSel), j = mb.indexOf(c); [mb[i], mb[j]] = [mb[j], mb[i]]; mbSel = null; } render(); };
    return [
      coach(done ? `Đã xếp xong. Chờ ${pub.waiting.length} người nữa.` : mbSel != null ? 'Chạm lá thứ hai để đổi chỗ.' : 'Chạm hai lá để đổi chỗ. Chi cuối phải mạnh nhất, chi đầu yếu nhất.', !done),
      !done && h('p', { class: foul ? 'mb-foul' : 'mb-ok', role: 'status' }, mbInstant(cards) ? `Tới trắng: ${mbInstant(cards)[1]}!` : foul ? 'Đang binh lủng: chi trước mạnh hơn chi sau.' : 'Xếp đúng luật.'),
      !done && h('div', { class: 'row act-row' }, h('button', { class: 'primary', onclick: async () => { if (foul && !(await confirmBox('Bài đang binh lủng, chắc chắn bị phạt. Vẫn xếp xong?', 'Vẫn xong'))) return; send({ kind: 'set', cards: mb }); } }, 'Xếp xong'),
        h('button', { onclick: () => { mb = mbArrange(v.hand); mbSel = null; render(); } }, 'Xếp giúp')),
      h('div', { class: 'mb-rows' }, mbSplit(cards).map((r, i) => h('div', { class: 'mb-row' }, h('div', { class: 'mb-name' }, h('strong', {}, ROW_NAME[i]), h('small', {}, HAND_NAME[mbScore(r)[0]])),
        h('div', { class: 'hand static' }, r.map((c) => cardEl(c, { sel: mbSel === c, onclick: done ? null : () => tap(c) })))))),
      helpBox(['mb', 'Bảng xếp hạng bài', handLadder(rowTags(cards), cardEl)]),
    ];
  }
  // ---------- xì dách ----------
  // Chances are counted once per hand: the screen redraws every second.
  let xiMemo = { key: '' };
  const pct = (x) => `${Math.round(x * 100)}%`;
  function xiHelp(hand, key, count, note, rows) {
    if (xiMemo.key !== key) xiMemo = { key, o: count(), bust: bustChance(hand) };
    const { o, bust } = xiMemo, line = (t, x, more) => x && h('div', {}, h('small', {}, `${t}${more}`), h('div', { class: 'pk-odds' }, h('strong', {}, pct(x.win)), h('div', { class: 'pk-bar', 'aria-hidden': 'true' }, h('i', { style: `width:${pct(x.win)}` }))));
    return helpBox(['xiodds', 'Khả năng thắng', h('div', {}, line('Dằn bây giờ', o.stand, o.stand ? `, hòa ${pct(o.stand.draw)}` : ''), line('Rút thêm một lá rồi dằn', o.hit, o.hit ? `, quắc ngay ${pct(bust)}, hòa ${pct(o.hit.draw)}` : ''), h('small', {}, note)), true],
      rows && ['xirank', 'Bài nào ăn bài nào', ladder(rows, cardEl, 'Dòng trên ăn dòng dưới.')]);
  }
  const chips = (v, u) => h('div', { class: 'cz-hands' }, (v.hands[u] ?? []).map((x, i, all) => h('div', { class: 'cz-hand' + (u === ctx.uid && v.options?.hand === i ? ' on' : '') },
    h('div', { class: 'hand small static' }, x.cards.map((c) => cardEl(c))), h('small', {}, `${all.length > 1 ? `Tay ${i + 1}: ` : ''}${x.text} điểm, cược ${x.bet}`))));
  const machine = (v) => v.house.length > 0 && h('div', { class: 'cz-house' }, h('strong', {}, 'Máy'), h('div', { class: 'hand static' }, v.house.map((c) => cardEl(c)), !v.houseText && back()), h('small', {}, v.houseText ? `${v.houseText} điểm` : 'Còn một lá úp'));
  function casino(v, me) {
    const o = me?.waiting ? v.options : null, act = (kind, label, cls) => h('button', { class: cls, onclick: () => send({ kind }) }, label);
    if (v.phase === 'bet') return [me && coach(me.waiting ? 'Chọn mức cược để máy chia bài.' : 'Đã cược, chờ người khác.', me.waiting),
      me?.waiting && h('div', { class: 'row' }, BETS.map((b, i) => h('button', { class: 'primary', disabled: i > 0 && b > pub.points[ctx.uid], onclick: () => send({ kind: 'bet', amount: b }) }, `Cược ${b}`)))];
    return [machine(v),
      me && coach(o ? `Tay của bạn ${v.hands[ctx.uid][o.hand].text} điểm. Máy rút tới 17 thì dừng.` : 'Bạn xong rồi, chờ mọi người.', !!o),
      me && h('div', { class: 'box' }, h('p', {}, 'Bài của bạn'), chips(v, ctx.uid)),
      o && h('div', { class: 'row wrap' }, act('hit', 'Rút thêm', 'primary'), act('stand', 'Dằn'), o.double && act('double', 'Gấp đôi'), o.split && act('split', 'Tách đôi')),
      o && (() => { const hand = v.hands[ctx.uid][o.hand].cards; return xiHelp(hand, `m${hand}/${v.house[0]}`, () => casinoOdds({ hand, up: v.house[0] }), 'Tính gần đúng từ bài của bạn và lá ngửa của máy.'); })(),
      h('div', { class: 'cz-others' }, pub.seats.filter((u) => u !== ctx.uid).map((u) => h('div', {}, h('strong', {}, name(u)), chips(v, u))))];
  }
  function xidach(v, me) {
    if (v.casino) return casino(v, me);
    const myTurn = me?.waiting;
    if (v.phase === 'bet') {
      return [h('p', {}, `Nhà cái ván này: ${name(v.dealer)}${v.held ? `, ván ${v.held}/5` : ''}.`),
        me && myTurn && h('div', { class: 'row' }, h('span', {}, 'Chọn mức cược:'), BETS.map((b) => h('button', { class: 'primary', onclick: () => send({ kind: 'bet', amount: b }) }, String(b)))),
        me && !myTurn && h('p', { class: 'muted' }, ctx.uid === v.dealer ? 'Bạn làm nhà cái, chờ mọi người cược.' : 'Đã cược, chờ người khác.')];
    }
    return [
      me && coach(myTurn ? (v.total < v.min ? `Bạn có ${v.total} điểm, dưới ${v.min} nên phải rút thêm.` : v.total > 21 ? `Bạn ${v.total} điểm, ${v.over24 && v.total > 24 ? 'trên 24 nên phải đền' : 'quá 21 rồi'}. Dằn để chờ kết quả.` : `Bạn có ${v.total} điểm: rút thêm hay dằn?`) : `Chờ ${name(v.turn)}...`, myTurn),
      me && h('div', { class: 'box' }, h('p', {}, `Bài của bạn: ${v.total} điểm${ctx.uid === v.dealer ? ' (nhà cái)' : ''}`), h('div', { class: 'hand' }, v.hand.map((c) => cardEl(c)))),
      me && myTurn && h('div', { class: 'row' },
        h('button', { class: 'primary', disabled: v.hand.length >= 5, onclick: () => send({ kind: 'hit' }) }, 'Rút thêm'),
        h('button', { disabled: v.total < v.min, onclick: () => send({ kind: 'stand' }) }, ctx.uid === v.dealer ? 'Dằn và lật bài' : 'Dằn')),
      me && myTurn && v.check && ctx.uid === v.dealer && v.total >= v.min && h('div', { class: 'row' }, h('span', { class: 'muted' }, 'Xét bài:'),
        v.players.filter((u) => !v.checked.includes(u)).map((u) => h('button', { onclick: () => send({ kind: 'check', target: u }) }, `Xét ${name(u)}`))),
      me && (() => {
        const dealer = ctx.uid === v.dealer, counts = v.players.filter((u) => !v.checked.includes(u)).map((u) => v.counts[u]);
        if (dealer && !myTurn) return helpBox(['xirank', 'Bài nào ăn bài nào', ladder(xiRows(xiKind(v.hand)), cardEl, 'Dòng trên ăn dòng dưới.')]); // the others are still drawing
        return xiHelp(v.hand, `${v.hand}/${counts}/${dealer}`, () => xiOdds({ hand: v.hand, role: dealer ? 'dealer' : 'player', min: v.min, otherMin: dealer ? v.playerMin : v.dealerMin, counts, over24: v.over24 }),
          dealer ? 'Trung bình với mỗi tay con. Tính gần đúng, coi như họ rút đủ điểm là dừng.' : 'Tính gần đúng với nhà cái, coi như nhà cái rút đủ điểm là dừng.', xiRows(xiKind(v.hand)));
      })(),
      v.checked?.length > 0 && h('p', { class: 'muted' }, `Đã xét: ${v.checked.map(name).join(', ')}`),

    ];
  }
  // ---------- poker ----------
  function poker(v, me) {
    const o = me?.waiting ? v.options : null;
    const raise = o?.canRaise && h('input', { type: 'number', min: o.minTo, max: o.maxTo, step: 5, value: o.minTo, 'aria-label': 'Tố lên mức', class: 'num' });
    const folded = v.folded?.includes(ctx.uid);
    return [
      me && coach(folded ? 'Bạn đã bỏ bài, chờ ván kết thúc.' : o ? (o.canCheck ? 'Tới lượt bạn: Xem (không cược thêm), Tố hoặc Bỏ bài.' : `Tới lượt bạn: Theo ${o.toCall} để ở lại, Tố để nâng cược, hoặc Bỏ bài.`) : `Chờ ${name(v.turn)}...`, !!o),
      h('div', { class: 'box' }, h('p', { class: 'muted' }, `Lá chung (${v.street}). Tổng cược: ${v.pot}`),
        h('div', { class: 'hand' }, v.board.length ? v.board.map((c) => cardEl(c)) : [back(), back(), back()])),
      me && h('div', { class: 'box' }, h('p', {}, `Bài của bạn${v.best ? `: ${v.best}` : ''}`), h('div', { class: 'hand' }, v.hand.map((c) => cardEl(c)))),
      v.hand && !folded && !v.reveal && pokerHelp({ hand: v.hand, board: v.board, foes: pub.seats.filter((u) => u !== ctx.uid && !v.folded.includes(u)).length, cardEl }),
      o && h('div', { class: 'row' },
        h('button', { onclick: () => send({ kind: 'fold' }) }, 'Bỏ bài'),
        o.canCheck ? h('button', { class: 'primary', onclick: () => send({ kind: 'check' }) }, 'Xem') : h('button', { class: 'primary', onclick: () => send({ kind: 'call' }) }, `Theo ${o.toCall}`)),
      o?.canRaise && h('div', { class: 'row' }, raise,
        h('button', { onclick: () => send({ kind: 'raise', to: Number(raise.value) }) }, 'Tố'),
        h('button', { class: 'link', onclick: async () => { if (await confirmBox(`${o.allIn ? 'Tất tay' : 'Tố tối đa'} ${o.maxTo}?`, o.allIn ? 'Tất tay' : 'Tố')) send({ kind: 'allin' }); } }, o.allIn ? 'Tất tay' : `Tố tối đa (${o.maxTo})`)),
    ];
  }
  // ---------- bầu cua ----------
  let stakes = {}, chip = 10;
  // One colour per seat, so everyone sees whose chips lie where.
  const chipCol = (u) => CHIP_COLORS[pub.seats.indexOf(u) % CHIP_COLORS.length];
  let flown = new Set(), flownRound = null, spinAt = -Infinity; // chips already on the table; when the reels started
  const spinning = () => pub?.kind === 'baucua' && pub.phase === 'over' && performance.now() - spinAt < SPIN_MS;
  function bcBoard(v, { bets, onAdd }) {
    const hits = (k) => (v.dice && !spinning() ? v.dice.filter((d) => d === k).length : 0);
    return [
      h('div', { class: 'bc-who' }, pub.seats.map((u) => h('span', { class: v.done.includes(u) ? 'set' : '', style: `--cc:${chipCol(u)}`, 'data-u': u },
        h('i', { 'aria-hidden': 'true' }), u === ctx.uid ? 'Bạn' : name(u), v.done.includes(u) ? h('small', {}, v.placed[u] && Object.keys(v.placed[u]).length ? 'đã đặt' : 'không đặt') : ''))),
      h('div', { class: 'bc-board' }, ANIMALS.map(([k, n, ic]) => h(onAdd ? 'button' : 'div', {
        class: 'bc-cell' + (hits(k) ? ' hit' : v.dice && !spinning() ? ' miss' : ''), 'aria-label': `${n}, bạn đặt ${bets[ctx.uid]?.[k] ?? 0}`, onclick: onAdd ? () => onAdd(k) : null,
      }, h('span', { class: 'bc-ic', 'aria-hidden': 'true' }, pic(ic)), h('strong', {}, n, hits(k) > 1 ? ` x${hits(k)}` : ''),
        h('span', { class: 'bc-chips' }, pub.seats.filter((u) => bets[u]?.[k]).map((u) => h('span', { class: 'bc-chip', style: `--cc:${chipCol(u)}`, 'data-u': u, 'data-k': `${u}:${k}:${bets[u][k]}`, title: `${name(u)} đặt ${bets[u][k]}` }, String(bets[u][k])))))))];
  }
  // New chips fly from their owner's name to the cell. Chips already seen stay still when the screen redraws.
  function flyChips() {
    if (flownRound !== pub.round) { flown = new Set(); flownRound = pub.round; }
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let n = 0;
    for (const c of root.querySelectorAll('.bc-chip')) {
      if (flown.has(c.dataset.k)) continue;
      flown.add(c.dataset.k);
      const from = [...root.querySelectorAll('.bc-who > span')].find((x) => x.dataset.u === c.dataset.u)?.getBoundingClientRect(), to = c.getBoundingClientRect();
      if (calm || !from) continue;
      c.animate([{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) rotate(-200deg)`, opacity: 0.6 }, { transform: 'translateY(-8px) rotate(10deg)', offset: 0.8 }, { transform: 'none', opacity: 1 }],
        { duration: 480, delay: 70 * n++, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' });
    }
  }
  // Three reels run through the animals and stop one after another on the rolled ones.
  // The negative delay keeps them in step when the screen redraws while they turn.
  const icOf = (k) => pic(ANIMALS.find(([x]) => x === k)[2]);
  const reels = (dice) => h('div', { class: 'bc-reels', role: 'img', 'aria-label': 'Đang lắc' }, dice.map((d, i) => {
    const strip = [...Array.from({ length: REEL_LEN - 1 }, (_, n) => ANIMALS[(n + i * 2) % 6][0]), d];
    return h('div', { class: 'bc-reel' }, h('div', { class: 'bc-strip', style: `--n:${REEL_LEN - 1};animation-duration:${SPIN_MS - 500 - (2 - i) * 600}ms;animation-delay:${Math.round(spinAt - performance.now())}ms` }, strip.map((k) => h('span', {}, icOf(k)))));
  }));
  function baucua(v, me) {
    const mineDone = v.done.includes(ctx.uid), left = (v.points[ctx.uid] ?? 0) - Object.values(stakes).reduce((a, b) => a + b, 0);
    const add = (k) => { if (left >= chip) { stakes = { ...stakes, [k]: (stakes[k] ?? 0) + chip }; render(); } };
    return [
      ...bcBoard(v, { bets: mineDone || !me ? v.placed : { ...v.placed, [ctx.uid]: stakes }, onAdd: me?.waiting ? add : null }),
      me?.waiting && pickRow([10, 20, 50, 100], chip, (c) => { chip = c; render(); }),
      me && coach(me.waiting ? `Chọn mức đặt rồi chạm linh vật để đặt thêm ${chip}. Còn ${left} điểm. Xong bấm Đặt xong.` : mineDone ? `Đã chốt. Chờ ${pub.waiting.length} người nữa rồi lắc.` : 'Chờ lắc...', !!me.waiting),
      me?.waiting && h('div', { class: 'row' },
        h('button', { class: 'primary', onclick: () => { const b = stakes; stakes = {}; send({ kind: 'bet', bets: b }); } }, Object.keys(stakes).length ? 'Đặt xong' : 'Không đặt ván này'),
        Object.keys(stakes).length > 0 && h('button', { class: 'link', onclick: () => { stakes = {}; render(); } }, 'Xóa cược')),
    ];
  }
  const pickRow = (vals, cur, on) => h('div', { class: 'chips', role: 'group', 'aria-label': 'Mức đặt' },
    vals.map((x) => h('button', { class: 'chip-btn' + (x === cur ? ' on' : ''), 'aria-pressed': x === cur ? 'true' : 'false', onclick: () => on(x) }, String(x))));

  // ---------- ăn gian nói dối ----------
  function cheat(v, me) {
    const myTurn = me?.waiting, want = claimLabel(v.claim);
    const toggle = (c) => { sel = sel.includes(c) ? sel.filter((x) => x !== c) : sel.length < 4 ? [...sel, c] : sel; render(); };
    const rv = v.reveal;
    return [
      h('div', { class: 'box center' }, h('p', { class: 'muted' }, `Chồng bài giữa bàn: ${v.pile} lá`),
        v.last ? h('p', {}, `${name(v.last.u)} vừa úp ${v.last.n} lá, khai là ${v.last.n} lá ${claimLabel(v.last.claim)}.`) : h('p', {}, 'Chưa ai úp bài.'),
        h('h2', {}, `Tới lượt khai: ${want}`)),
      rv && h('p', { class: 'muted' }, `Lần bắt trước: ${name(rv.by)} bắt ${name(rv.liar)}, ${rv.honest ? 'khai thật' : 'nói dối'}. ${name(rv.taker)} ôm ${rv.n} lá.`),
      rv && h('div', { class: 'hand small' }, rv.cards.map((c) => cardEl(c))),
      me && coach(myTurn ? `Tới lượt bạn: chọn 1 đến 4 lá để úp, khai là lá ${want} (được khai dối).${v.last && v.last.u !== ctx.uid ? ` Nghi ${name(v.last.u)} nói dối thì bấm Bắt.` : ''}` : `Chờ ${name(v.turn)} úp bài...`, myTurn),
      me && h('div', { class: 'hand dhand' }, v.hand.map((c) => cardEl(c, { sel: sel.includes(c), onclick: myTurn ? () => toggle(c) : null }))),
      me && myTurn && h('div', { class: 'row act-row' },
        h('button', { class: 'primary', disabled: !sel.length, onclick: () => send({ kind: 'play', cards: sel }) }, sel.length ? `Úp ${sel.length} lá, khai ${sel.length} lá ${want}` : 'Chọn 1 đến 4 lá để úp'),
        v.last && v.last.u !== ctx.uid && h('button', { onclick: () => send({ kind: 'call' }) }, 'Bắt nói dối!')),
    ];
  }

  // ---------- tránh cơ ----------
  function hearts(v, me) {
    const myTurn = me?.waiting;
    const shownTrick = v.trick.length ? v.trick : v.lastTrick?.cards ?? [];
    return [
      h('div', { class: 'box' }, h('p', { class: 'muted' }, v.trick.length ? `Nước ${v.tricks + 1}` : v.lastTrick ? `${name(v.lastTrick.by)} ăn nước vừa rồi${v.lastTrick.pts ? `, dính ${v.lastTrick.pts} điểm phạt` : ''}.` : 'Người có 2♣ mở nước đầu.'),
        h('div', { class: 'trick' }, shownTrick.map((t) => h('div', { class: 'tcell' }, cardEl(t.c), h('span', { class: 'muted' }, name(t.u))))),
        h('p', { class: 'muted' }, v.broken ? 'Cơ đã vỡ.' : 'Cơ chưa vỡ, chưa được mở bằng cơ.')),
      me && h('div', { class: 'hand dhand' }, v.hand.map((c) => cardEl(c, { onclick: myTurn && v.legal.includes(c) ? () => send({ kind: 'play', card: c }) : null }))),
      me && coach(myTurn ? (v.trick.length ? 'Tới lượt bạn: chạm một lá sáng để đánh. Có chất đang mở thì phải theo chất đó.' : 'Bạn mở nước: chạm một lá sáng để đánh.') : `Chờ ${name(v.turn)} đánh...`, myTurn),
    ];
  }
  // ---------- triều đình ----------
  let tgt = null;
  const ROLE_IC = { thue: '💰', khach: '🗡️', tuong: '⚔️', su: '📜', y: '🌿' };
  const roleCard = (r, extra = {}) => h(extra.onclick ? 'button' : 'div', { class: 'rcard' + (extra.lost ? ' lost' : ''), ...extra, lost: null },
    h('span', { class: 'bc-ic', 'aria-hidden': 'true' }, pic(ROLE_IC[r])), h('strong', {}, ROLES[r]), extra.lost ? h('span', { class: 'muted' }, 'đã mất') : null);
  function court(v, me) {
    const myTurn = me?.waiting, others = pub.seats.filter((u) => u !== ctx.uid && v.alive[u]);
    if (!others.includes(tgt)) tgt = others[0] ?? null;
    const coins = v.coins[ctx.uid] ?? 0, forced = coins >= 9;
    const actBtn = (a, cost = 0, targeted = false) => h('button', { class: a === 'farm' ? '' : 'primary', disabled: (forced && a !== 'petition') || coins < cost || (targeted && !tgt),
      onclick: () => send({ kind: 'act', act: a, target: targeted ? tgt : undefined }) }, `${ACTS[a]}${a in ROLES ? ` (${ROLES[a]})` : ''}${cost ? `, ${cost} lượng` : ''}`);
    const p = v.p, claim = p && (v.phase === 'respondBlock' ? `${name(p.target)} khai Thái y để chặn ám sát` : `${name(p.actor)} khai ${ROLES[p.act] ?? ''} để ${ACTS[p.act]?.toLowerCase()}${p.target ? ` ${name(p.target)}` : ''}`);
    const live = (v.mine ?? []).filter((c) => !c.lost);
    const courtHint = !myTurn ? `Chờ ${v.phase === 'turn' ? name(v.turn) : 'mọi người'}...`
      : v.phase === 'turn' ? (forced ? 'Bạn có từ 9 lượng nên phải dâng sớ: chọn người rồi bấm Dâng sớ.' : 'Tới lượt bạn: chọn người (nếu cần) rồi chọn một việc bên dưới.')
      : v.phase === 'respond' || v.phase === 'respondBlock' ? 'Có người vừa khai vai. Nghi khai gian thì bấm Bắt, không thì Bỏ qua.'
      : v.phase === 'block' ? 'Bạn bị ám sát: chặn bằng Thái y (được khai gian) hoặc chịu mất một vai.'
      : v.phase === 'lose' ? 'Bạn mất một vai: chạm vai muốn lật ngửa.' : v.phase === 'exchange' ? 'Đi sứ: chọn một lá trả lại chồng.' : 'Tới lượt bạn.';
    return [
      me && coach(courtHint, myTurn),
      me && h('div', { class: 'box' }, h('p', { class: 'muted' }, `Vai của bạn. Bạn có ${coins} lượng.`), h('div', { class: 'roles' }, v.mine.map((c) => roleCard(c.r, { lost: c.lost })))),
      v.shown && h('p', { class: 'muted' }, `${name(v.shown.caller)} bắt ${name(v.shown.claimer)} khai ${ROLES[v.shown.role]}: ${v.shown.truth ? 'khai thật' : 'khai gian'}.`),
      v.peek && h('p', {}, `Bắt mạch: ${name(v.peek.u)} có một vai ${ROLES[v.peek.r]}.`),
      myTurn && v.phase === 'turn' && h('div', { class: 'box' },
        h('p', { class: 'muted' }, forced ? 'Bạn có từ 9 lượng nên phải dâng sớ.' : 'Chọn người (nếu cần) rồi chọn việc. Được khai vai mình không có.'),
        h('div', { class: 'chips', role: 'group', 'aria-label': 'Chọn người' }, others.map((u) => h('button', { class: 'chip-btn' + (u === tgt ? ' on' : ''), 'aria-pressed': u === tgt ? 'true' : 'false', onclick: () => { tgt = u; render(); } }, name(u)))),
        h('div', { class: 'acts' }, actBtn('farm'), actBtn('petition', 6, true), actBtn('thue'), actBtn('khach', 3, true), actBtn('tuong', 0, true), actBtn('su'), actBtn('y', 0, true))),
      (v.phase === 'respond' || v.phase === 'respondBlock') && h('div', { class: 'box center' }, h('h2', {}, claim),
        myTurn ? h('div', { class: 'row' }, h('button', { class: 'primary', onclick: () => send({ kind: 'challenge' }) }, 'Bắt! Khai gian'), h('button', { onclick: () => send({ kind: 'pass' }) }, 'Bỏ qua'))
          : h('p', { class: 'muted' }, 'Chờ mọi người quyết định có bắt hay không.')),
      v.phase === 'block' && h('div', { class: 'box center' }, h('h2', {}, `${name(p.actor)} ám sát ${name(p.target)}`),
        myTurn ? h('div', { class: 'row' }, h('button', { class: 'primary', onclick: () => send({ kind: 'block' }) }, 'Chặn bằng Thái y'), h('button', { onclick: () => send({ kind: 'allow' }) }, 'Chịu, mất một vai'))
          : h('p', { class: 'muted' }, `Chờ ${name(p.target)} chặn hay chịu.`)),
      v.phase === 'lose' && myTurn && h('div', { class: 'box' }, h('p', {}, 'Bạn mất một vai. Chọn vai để lật:'), h('div', { class: 'roles' }, live.map((c, i) => roleCard(c.r, { onclick: () => send({ kind: 'lose', i }) })))),
      v.phase === 'exchange' && myTurn && v.offer && h('div', { class: 'box' }, h('p', {}, 'Đi sứ: chọn một lá để trả lại chồng.'),
        h('div', { class: 'roles' }, [...live.map((c) => c.r), v.offer].map((r, i) => roleCard(r, { onclick: () => send({ kind: 'return', i }) })))),
      !myTurn && v.phase === 'turn' && h('p', { class: 'muted' }, `Đang chờ ${name(v.turn)}.`),
      h('p', { class: 'muted' }, `Vai đã lật: ${pub.seats.filter((u) => v.lost[u].length).map((u) => `${name(u)} ${v.lost[u].map((r) => ROLES[r]).join(', ')}`).join(' · ') || 'chưa có'}`),
    ];
  }

  // ---------- thư tay ----------
  let lpick = null, lt = [], lguess = null;
  const lcard = (val, extra = {}) => h(extra.onclick ? 'button' : 'div', { class: 'lcard' + (extra.on ? ' on' : ''), 'aria-pressed': extra.onclick ? String(!!extra.on) : null, onclick: extra.onclick },
    h('span', { class: 'lnum' }, String(val)), h('strong', {}, CARDS[val][0]), h('span', { class: 'ltext' }, CARDS[val][2]));
  function letter(v, me) {
    const myTurn = me?.waiting;
    const others = pub.seats.filter((u) => u !== ctx.uid && !v.out.includes(u) && !v.safe.includes(u));
    const val = lpick != null ? v.hand?.[lpick] : null, need = { 1: 1, 2: 2, 3: 1, 4: 1 }[val] ?? 0, can = others.length >= need;
    lt = lt.filter((u) => others.includes(u));
    const ready = val != null && (!need || !can || (lt.length === need && (val !== 1 || lguess)));
    const pickT = (u) => { lt = lt.includes(u) ? lt.filter((x) => x !== u) : [...lt, u].slice(-need); render(); };
    return [
      me && coach(!myTurn ? `Chờ ${name(v.turn)}...` : v.phase === 'tutor' ? 'Thầy đồ: đổi lá của bạn với lá trên chồng bài, hoặc giữ nguyên.'
        : val == null ? 'Tới lượt bạn: chạm một trong hai lá để đánh.' : need && can && lt.length < need ? (need === 2 ? 'Chọn hai người cho lá này.' : 'Chọn một người cho lá này.')
        : val === 1 && !lguess ? 'Đoán lá người đó đang cầm.' : 'Bấm nút Đánh bên dưới.', myTurn),
      h('p', { class: 'muted' }, `Chồng bài còn ${v.deck} lá.`),
      v.peek && h('p', {}, v.peek.duel != null ? `Võ sĩ: bạn ${v.peek.duel}, ${name(v.peek.u)} ${v.peek.v}.` : `Thầy đồ: ${name(v.peek.u)} đang cầm ${v.peek.v} ${CARDS[v.peek.v][0]}.`),
      me && v.hand?.length > 0 && h('div', { class: 'lhand' }, v.hand.map((x, i) => lcard(x, { on: lpick === i, onclick: myTurn && v.phase === 'play' ? () => { lpick = i; lt = []; lguess = null; render(); } : null }))),
      myTurn && v.phase === 'play' && val != null && need > 0 && (can
        ? h('div', { class: 'box' }, h('p', { class: 'muted' }, need === 2 ? 'Chọn hai người:' : 'Chọn một người:'),
          h('div', { class: 'chips' }, others.map((u) => h('button', { class: 'chip-btn' + (lt.includes(u) ? ' on' : ''), 'aria-pressed': String(lt.includes(u)), onclick: () => pickT(u) }, name(u)))),
          val === 1 && h('p', { class: 'muted' }, 'Đoán lá:'),
          val === 1 && h('div', { class: 'chips' }, [2, 3, 4, 5, 6, 7, 8].map((x) => h('button', { class: 'chip-btn' + (lguess === x ? ' on' : ''), title: CARDS[x][0], onclick: () => { lguess = x; render(); } }, `${x} ${CARDS[x][0]}`))))
        : h('p', { class: 'muted' }, 'Không còn ai để chọn, lá sẽ được đánh mà không có tác dụng.')),
      myTurn && v.phase === 'play' && h('button', { class: 'primary', disabled: !ready, onclick: () => { const a = { kind: 'play', i: lpick, target: lt[0], target2: lt[1], guess: lguess }; lpick = null; lt = []; lguess = null; send(a); } },
        val === 8 ? 'Đánh Mật thư (bạn sẽ bị loại)' : val != null ? `Đánh ${CARDS[val][0]}` : 'Chạm một lá để chọn'),
      myTurn && v.phase === 'tutor' && h('div', { class: 'row' }, h('button', { class: 'primary', onclick: () => send({ kind: 'swap' }) }, 'Đổi lá với chồng bài'), h('button', { onclick: () => send({ kind: 'keep' }) }, 'Giữ lá')),
      h('div', { class: 'box' }, h('p', { class: 'muted' }, 'Lá đã đánh'), pub.seats.map((u) => h('div', { class: 'row' }, h('strong', {}, name(u)), h('span', { class: 'muted' }, v.played[u].map((x) => CARDS[x][0]).join(', ') || 'chưa đánh')))),
    ];
  }

  // ---------- mâm cỗ tết ----------
  const dish = (k, extra = {}) => h(extra.onclick ? 'button' : 'span', { class: 'dish', title: DISHES[k][0], onclick: extra.onclick, 'aria-label': DISHES[k][0] },
    h('span', { 'aria-hidden': 'true' }, pic(DISHES[k][1])), h('small', {}, DISHES[k][0]));
  function feast(v, me) {
    const myTurn = me?.waiting;
    return [
      h('p', { class: 'muted' }, `Vòng ${v.round}/3.`),
      me && coach(myTurn ? 'Chạm một món để giữ. Phần còn lại sẽ chuyền cho người bên cạnh.' : 'Đã chọn, chờ mọi người.', myTurn),
      me && h('div', { class: 'box' }, h('p', {}, 'Món trên tay:'),
        h('div', { class: 'dishes' }, v.hand.map((k, i) => dish(k, { onclick: myTurn ? () => send({ kind: 'pick', i }) : null })))),
      h('div', { class: 'box' }, pub.seats.map((u) => h('div', { class: 'tab-row' }, h('strong', {}, `${name(u)} · ${v.scores[u]} điểm cỗ${v.mut[u] ? ` · ${v.mut[u]} mứt` : ''}`),
        h('div', { class: 'dishes small' }, v.table[u].map((k) => dish(k)))))),
      h('details', { class: 'box' }, h('summary', {}, 'Cách tính điểm'), h('ul', { class: 'muted intro' }, FEAST_HELP.map((t) => h('li', {}, t)))),
    ];
  }
  const RENDER = { tienlen, xidach, poker, baucua, cheat, hearts, court, letter, feast, sam, phom, maubinh };

  let was = false; // was it my turn at the last redraw?
  function render() {
    updateTimer();
    if (!pub || pub.phase === 'lobby') return renderLobby();
    const me = mine && pub.seats.includes(ctx.uid) ? mine : null;
    const v = me?.view ?? pub.view;
    const log = logBox(pub.lines.slice(-6).map((l) => h('li', {}, `${name(l.uid)}: ${l.text}`)));
    if (spinning()) return show(root, h('div', { class: 'deck-table' }, reels(v.dice), ...bcBoard(v, { bets: v.placed })));
    if (pub.phase === 'over') {
      was = false;
      const r = pub.result, mineChange = r.change[ctx.uid];
      return show(root,
        h('div', { class: 'card ' + (mineChange > 0 ? 'win' : mineChange < 0 ? 'lose' : '') }, h('h2', {}, r.winner ? `${name(r.winner)} thắng (${r.text})` : r.text),
          v.casino && mineChange != null && h('p', {}, mineChange > 0 ? `Bạn thắng ${mineChange} điểm` : mineChange < 0 ? `Bạn thua ${-mineChange} điểm` : 'Bạn hòa'),
          v.dice && h('div', { class: 'bc-dice', 'aria-hidden': 'true' }, v.dice.map((d) => h('span', {}, pic(ANIMALS.find(([k]) => k === d)[2]))))),
        v.dice && h('div', { class: 'deck-table' }, ...bcBoard(v, { bets: v.placed })),
        v.casino && machine(v),
        h('div', { class: 'box' }, pub.seats.map((u) => h('div', { class: 'row' }, h('strong', {}, name(u)),
          h('span', {}, `${r.change[u] > 0 ? '+' : ''}${r.change[u]}`), h('span', { class: 'muted' }, `${pub.points[u]} điểm`),
          v.totals?.[u] && h('span', { class: 'muted' }, v.totals[u]),
          v.casino && chips(v, u),
          v.reveal?.[u] && h('div', { class: 'hand small' }, v.reveal[u].map((c) => cardEl(c))),
          v.rows?.[u] && h('div', { class: 'end-rows' }, v.rows[u].filter((x) => x.length).map((x) => h('div', { class: 'hand small static' }, x.map((c) => cardEl(c)))))))),
        pub.kind === 'baicao' && helpBox(['cao', 'Bài nào ăn bài nào', ladder(caoRows(v.reveal[ctx.uid] ? caoScore(v.reveal[ctx.uid]) : -1), cardEl, 'Dòng trên ăn dòng dưới.')]),
        log,
        ctx.isHost && h('div', { class: 'row' }, h('button', { class: 'primary', onclick: () => start(true) }, 'Ván mới, giữ điểm'), h('button', { onclick: backToLobby }, icon('home'), 'Về sảnh')));
    }
    show(root, players(),
      !me && h('p', { class: 'muted' }, 'Bạn đang xem ván này.'),
      me && h('p', { class: me.waiting ? '' : 'muted' }, me.waiting ? 'Tới lượt bạn. ' : 'Chờ người khác... ', timer),
      h('div', { class: 'deck-table' }, opponents(), ...RENDER[pub.kind](v, me)),
      log);
    if (pub.kind === 'baucua') flyChips();
    // My turn begins: bring the whole hand on screen when its buttons sit right above it.
    if (me?.waiting && !was) setTimeout(() => root.querySelector('.act-row + :is(.dhand, .ph-mine, .mb-rows)')?.scrollIntoView({ block: 'nearest' }));
    was = !!me?.waiting;
  }

  let spinTimer;
  const unsubs = [
    net.watch(`${base}/public`, (v) => {
      const old = pub; pub = parse(v);
      const cues = deckCues(old, pub, ctx.uid), news = () => tell(old, pub, (a, b) => tableNews(a, b, ctx.uid, (u) => (u === ctx.uid ? 'Bạn' : name(u)), { title: GAMES[b.kind]?.name }));
      // the result, its sound and its announcement wait until the reels stop
      if (pub?.kind === 'baucua' && pub.phase === 'over' && old?.phase === 'play' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        spinAt = performance.now();
        play(['dice']);
        const round = pub.round;
        spinTimer = setTimeout(() => { if (pub?.round !== round || pub.phase !== 'over') return; play(cues); news(); render(); }, SPIN_MS + 20);
      } else { play(cues); news(); }
      render();
    }),
    net.watch(`${base}/private/${ctx.uid}`, (v) => { mine = parse(v); sel = sel.filter((c) => mine?.view?.hand?.includes(c)); render(); }),
  ];
  if (ctx.isHost) {
    net.get(`${base}/hostState`).then((v) => { game ??= parse(v); });
    unsubs.push(net.watch(`${base}/inbox`, onInbox));
  }
  render();
  return { rerender: render, again: () => start(true), busy: spinning, kind: () => (pub?.kind && pub.phase !== 'lobby' ? pub.kind : setup.kind), unmount: () => { clearInterval(tick); clearTimeout(spinTimer); bots.stop(); unsubs.forEach((f) => f()); } };
}
