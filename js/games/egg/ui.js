// Ổ Trứng Rồng screens. The host device runs engine.js and is the only one that holds the draw pile.
import { now as roomNow } from '../../clock.js';
import * as net from '../../net.js';
import { h, show, toast, felt, coach, seatsBar, logBox, callout, icon } from '../../ui.js';
import { seatOrder, seatsFor } from '../../seats.js';
import { saveSetup, loadSetup } from '../../series.js';
import { pic } from '../../pics.js';
import { play } from '../../fx.js';
import { eggCues } from '../../cues.js';
import { feed, eggNews } from '../../news.js';
import { MIN, MAX, maxPlayers, createGame, submit, resolve, timeout, privateFor, publicFor } from './engine.js';
import { think } from './bot.js';
import { isBot, botControls, botRunner } from '../../bots.js';
import { NAME, HELP, PETS, SETS, RECIPES } from './cards.js';


const NOPE_SECONDS = 3; // E7
const TURN_SECONDS = [30, 45, 60, 90, 120, 180];
const KIND = { pair: 'bộ đôi thú cưng', triple: 'bộ ba thú cưng', five: 'bộ năm thú cưng' };
const parse = (v) => { try { return typeof v === 'string' ? JSON.parse(v) : null; } catch { return null; } };
const isPet = (v) => PETS.includes(v) || v === 'wildpet';

// Card art: a picture for each card, and a big number on cards that come in sizes (see 3 or 5, push 2 or 3 turns).
const ART = { egg: '🐉', gray: '🥚', lull: '🎵', nope: '✋', attack: '👉', tattack: '🎯', pattack: '🔁', skip: '🏃', superskip: '💨', favor: '🙏',
  shuffle: '🔀', future: '🔮', future5: '🔮', alter: '🪄', alter5: '🪄', share: '👀', pet1: '🦎', pet2: '🐸', pet3: '🦖', pet4: '🐟', pet5: '🐢', wildpet: '🐾',
  rev: '↩️', bottom: '⬇️', hug: '🤗', swaptb: '🔃', garbage: '🧹', catomic: '💥', mark: '📍', curse: '🙈', bell: '🔔', tower: '🧰', hide: '⛏️',
  potluck: '🍲', claim: '✋', zombie: '🐣', clone: '🪞', arma: '☄️', god: '😇', devil: '😈', timer: '⏲️', shield: '🛡️', swaphand: '🤝' };
const COUNT = { future: 3, future5: 5, alter: 3, alter5: 5, share: 3, attack: 2, tattack: 2, pattack: 3 };
function cardEl(c, props = {}) {
  if (!c.v) return h(props.onclick ? 'button' : 'div', { class: `ecard e-back${props.on ? ' on' : ''}`, ...props, on: null }, h('strong', {}, '?')); // Bịt mắt
  return h(props.onclick ? 'button' : 'div', { class: `ecard e-${isPet(c.v) ? 'pet' : c.v}${props.on ? ' on' : ''}`, ...props, on: null },
    h('span', { class: 'e-art', 'aria-hidden': 'true' }, pic(ART[c.v] ?? '🃏'), COUNT[c.v] && h('b', { class: 'e-num' }, '×' + COUNT[c.v])),
    h('strong', {}, NAME[c.v]), props.small ? null : h('small', {}, HELP[c.v] ?? 'Thú cưng: ghép đôi, ba hoặc năm.'));
}

// Which combo a selection makes, mirroring the engine's rules (E10-E12), or null.
function kindOf(cards) {
  if (cards.length === 1) return isPet(cards[0].v) ? null : cards[0].v;
  if (!cards.every((c) => isPet(c.v))) return null;
  if (cards.length === 5) return new Set(cards.map((c) => c.v)).size === 5 ? 'five' : null;
  if (cards.length > 3 || new Set(cards.filter((c) => c.v !== 'wildpet').map((c) => c.v)).size > 1) return null;
  return cards.length === 2 ? 'pair' : 'triple';
}

export function mount(root, ctx) {
  const base = `rooms/${ctx.code}`;
  let pub = null, mine = null, game = null, sel = [], order = [];
  const pickState = { target: null, name: 'lull', pick: null, pos: 0 };
  const setup = { mode: 'basic', ext1: false, ext2: false, ext3: false, zombie: false, gve: false, own: false, turnSec: 60 };
  Object.assign(setup, loadSetup(ctx.code, 'egg'));
  const tell = feed(callout);
  const name = (u) => ctx.players()[u]?.name ?? '???';
  const timer = h('span', { class: 'muted' });
  const updateTimer = () => {
    const left = pub?.endsAt ? Math.max(0, Math.ceil((pub.endsAt - roomNow()) / 1000)) : null;
    timer.textContent = left == null ? '' : `Còn ${left} giây`;
  };

  // ---------- host ----------
  let waitKey = null;
  async function publish() {
    // A new wait (or a new Không!) restarts the clock: 3 seconds for the Không! window, a full turn otherwise.
    const key = `${game.phase}:${game.turn}:${game.left}:${game.stack?.nopes ?? ''}:${game.favor?.from ?? ''}:${game.junk?.queue[0] ?? ''}:${game.burier ?? ''}:${game.step * (game.phase === 'stack' ? 1 : 0)}`;
    if (key !== waitKey) {
      waitKey = key;
      game.endsAt = game.phase === 'over' ? null : roomNow() + (game.phase === 'stack' ? NOPE_SECONDS : game.turnSec) * 1000;
    }
    await net.set(`${base}/hostState`, JSON.stringify(game));
    await net.set(`${base}/private`, Object.fromEntries(game.seats.map((u) => [u, JSON.stringify({ ...privateFor(game, u), round: game.round })])));
    await net.set(`${base}/public`, JSON.stringify({ ...publicFor(game), round: game.round, endsAt: game.endsAt }));
    bots.poke();
  }

  // One bot action per poke. A bad action is skipped: the turn clock still moves the game on.
  const bots = botRunner(() => {
    if (!ctx.isHost || !game || game.phase === 'over') return;
    const pubNow = publicFor(game);
    for (const u of game.active) {
      const me = ctx.players()[u];
      if (!isBot(u) || !me) continue;
      const a = think(privateFor(game, u), pubNow, u, me.level);
      if (!a) continue;
      try { game = keep(submit(game, u, a)); } catch { continue; }
      publish();
      return;
    }
  });
  const keep = (g) => ({ ...g, round: game.round, turnSec: game.turnSec, seen: game.seen });
  const tick = setInterval(() => {
    updateTimer();
    if (!ctx.isHost || !game || game.phase === 'over' || !game.endsAt || roomNow() <= game.endsAt) return;
    game = keep(game.phase === 'stack' ? resolve(game) : timeout(game));
    publish();
  }, 250);

  async function start() {
    const seats = seatsFor(`${ctx.code}:egg`, seatOrder(ctx.players()), game?.seats);
    try { game = createGame({ seats, ...setup }); } catch (e) { return toast(e.message); }
    Object.assign(game, { round: (pub?.round || 0) + 1, turnSec: setup.turnSec, seen: {} });
    saveSetup(ctx.code, 'egg', setup);
    waitKey = null;
    await net.remove(`${base}/inbox`);
    await publish();
  }

  async function onInbox(inbox) {
    if (!game || !inbox || game.phase === 'over') return;
    let g = game, changed = false;
    for (const [u, raw] of Object.entries(inbox)) {
      const m = parse(raw);
      if (!m || m.round !== g.round || m.n <= (g.seen[u] ?? 0)) continue; // each message once, by its number
      g.seen[u] = m.n;
      changed = true;
      try { g = { ...submit(g, u, m.act), round: g.round, turnSec: g.turnSec, seen: g.seen }; } catch { /* not allowed now */ }
    }
    if (!changed) return;
    game = g;
    await publish();
  }

  const backToLobby = () => net.set(`${base}/public`, JSON.stringify({ phase: 'lobby', round: pub?.round || 0 }));

  // ---------- player ----------
  const send = (act) => { sel = []; order = []; net.set(`${base}/inbox/${ctx.uid}`, JSON.stringify({ round: mine.round, n: Date.now(), act })); };

  function renderLobby() {
    const n = Object.values(ctx.players()).filter((p) => p.online).length;
    const hi = maxPlayers(setup.mode, setup.ext1);
    const intro = h('ul', { class: 'muted intro' }, h('li', {}, 'Lần lượt đánh lá rồi rút 1 lá.'), h('li', {}, 'Rút trúng Trứng rồng mà không có Hát ru thì bị loại.'), h('li', {}, 'Người còn lại cuối cùng thắng.'));
    if (!ctx.isHost) return show(root, intro, h('p', {}, `Đang có ${n} người.`), h('p', { class: 'muted' }, 'Chờ chủ phòng bắt đầu...'));
    return show(root, intro,
      h('div', { class: 'box' }, h('h2', {}, 'Bộ bài'),
        h('select', { 'aria-label': 'Bộ bài', onchange: (e) => { setup.mode = e.target.value; render(); } },
          [['basic', 'Cơ bản (2-5 người)'], ['party', 'Tiệc (2-10 người, gấp đôi lá)']].map(([k, label]) => h('option', { value: k, selected: k === setup.mode }, label))),
        h('label', {}, 'Công thức',
          h('select', { onchange: (e) => { const r = RECIPES[e.target.value]; if (r) { for (const k of Object.keys(SETS)) setup[k] = !!r.sets[k]; render(); } } },
            h('option', { value: '' }, 'Tự chọn bên dưới'), Object.entries(RECIPES).map(([k, r]) => h('option', { value: k }, r.name)))),
        Object.entries(SETS).map(([k, label]) => h('label', { class: 'check' },
          h('input', { type: 'checkbox', checked: setup[k], onchange: (e) => { setup[k] = e.target.checked; if (k === 'ext1') render(); } }), `Thêm ${label}`))),
      h('div', { class: 'box' }, h('h2', {}, 'Thời gian'), h('label', {}, 'Mỗi lượt',
        h('select', { onchange: (e) => { setup.turnSec = Number(e.target.value); } },
          TURN_SECONDS.map((s) => h('option', { value: s, selected: s === setup.turnSec }, `${s} giây`))))),
      botControls(ctx),
      h('p', { class: n < MIN || n > hi ? 'warn' : '' }, `Đang có ${n} người, cần ${MIN}-${hi}.`),
      h('button', { class: 'primary', onclick: start, disabled: n < MIN || n > hi }, 'Bắt đầu'));
  }

  function lineText(l) {
    switch (l.t) {
      case 'play': return `${name(l.uid)} đánh ${KIND[l.kind] ?? NAME[l.kind]}${l.as ? ` (như ${NAME[l.as] ?? 'không có gì'})` : ''}${l.target ? ` vào ${name(l.target)}` : ''}${l.name ? `, gọi ${NAME[l.name]}` : ''}.`;
      case 'nope': return `${name(l.uid)}: "Không!" (${l.n})`;
      case 'noped': return `Lá ${KIND[l.kind] ?? NAME[l.kind]} của ${name(l.uid)} bị chặn.`;
      case 'draw': return `${name(l.uid)} rút 1 lá${l.bottom ? ' dưới đáy' : ''}.`;
      case 'saved': return l.by === 'zombie' ? `${name(l.uid)} được Rồng con cứu!` : `${name(l.uid)} gặp trứng nhưng đã hát ru cho trứng ngủ!`;
      case 'revive': return `${name(l.uid)} được hồi sinh!`;
      case 'timer': return `${name(l.uid)} rút trúng Trứng hẹn giờ. Nó sẽ nở sau 3 lượt nữa!`;
      case 'timerboom': return `Trứng hẹn giờ nở trong tay ${name(l.uid)}!`;
      case 'arma': return `Tận thế! ${name(l.uid)} nhận ${NAME[l.got]}.`;
      case 'shielded': return `Khiên của ${name(l.uid)} chặn lá vừa đánh.`;
      case 'gray': return `${name(l.uid)} lật ngửa Trứng xám và nhét lại.`;
      case 'boom': return `Trứng nở! ${name(l.uid)} bị loại.`;
      case 'stole': return `${name(l.uid)} rút trộm 1 lá của ${name(l.target)}.`;
      case 'named': return l.got ? `${name(l.target)} phải đưa ${NAME[l.name]} cho ${name(l.uid)}.` : `${name(l.target)} không có ${NAME[l.name]}.`;
      case 'dug': return `${name(l.uid)} nhặt ${NAME[l.v]} từ chồng bỏ.`;
      case 'gave': return `${name(l.uid)} đưa 1 lá cho ${name(l.to)}.`;
      case 'claimed': return `Lá ${name(l.from)} vừa rút đã về tay ${name(l.uid)}.`;
      case 'bell': return `Chuông reo! ${name(l.uid)} mất 1 Hát ru.`;
      case 'junk': return l.mode === 'garbage' ? `${name(l.uid)} nhét 1 lá vào chồng rút.` : `${name(l.uid)} đặt 1 lá lên trên cùng chồng rút.`;
      case 'win': return `${name(l.uid)} thắng!`;
      default: return '';
    }
  }

  function playBox(me) {
    const cards = sel.map((id) => me.hand.find((c) => c.id === id)).filter(Boolean);
    if (!cards.length) return null;
    const others = pub.active.filter((u) => u !== ctx.uid);
    if (!others.includes(pickState.target)) pickState.target = others[0];
    const targetBox = () => h('label', {}, 'Nhắm vào ai',
      h('select', { onchange: (e) => { pickState.target = e.target.value; } }, others.map((u) => h('option', { value: u, selected: u === pickState.target }, `${name(u)} (${pub.counts[u]} lá)`))));
    if (me.can.blind) { // Bịt mắt: play one face-down card; the host ignores it if it cannot be played alone
      if (cards.length !== 1) return h('p', { class: 'muted' }, 'Bạn đang bị bịt mắt. Chọn đúng 1 lá úp để đánh thử.');
      return h('div', { class: 'box' }, targetBox(), h('ul', { class: 'muted intro' }, h('li', {}, 'Lá không đánh riêng được thì không có gì xảy ra.'), h('li', {}, 'Lá cần người nhắm sẽ nhắm vào người bạn chọn.')),
        h('button', { class: 'primary', onclick: () => send({ kind: 'play', ids: sel, target: pickState.target }) }, 'Đánh lá úp này'));
    }
    const kind = kindOf(cards);
    if (!kind || (cards.length === 1 && !me.can.play.includes(kind))) return h('p', { class: 'muted' }, 'Chọn 1 lá chức năng, hoặc 2, 3, 5 lá thú cưng để ghép bộ.');
    // Sao chép copies the top of the discard pile; Thần Rồng plays as the card picked here (mirrors the engine).
    const roles = me.can.play.length ? Object.keys(HELP).filter((v) => !['egg', 'gray', 'lull', 'nope', 'hug', 'zombie', 'shield', 'wildpet', 'devil', 'timer', 'clone', 'god'].includes(v) && !isPet(v)) : [];
    if (kind === 'god' && !roles.includes(pickState.as)) pickState.as = 'skip';
    const top = pub.discard.at(-1)?.v;
    const eff = kind === 'clone' ? (roles.includes(top) ? top : 'none') : kind === 'god' ? pickState.as : kind;
    const needTarget = ['favor', 'tattack', 'pair', 'triple', 'mark', 'curse', 'claim', 'arma', 'swaphand'].includes(eff)
      || (eff === 'bell' && me.hand.filter((c) => c.v === 'bell').length > (kind === 'bell' ? 1 : 0));
    const picks = pub.discard.filter((c) => !sel.includes(c.id));
    if (kind === 'five' && !picks.some((c) => c.id === pickState.pick)) pickState.pick = picks[0]?.id ?? null;
    const act = { kind: 'play', ids: sel, ...(needTarget && { target: pickState.target }), ...(kind === 'triple' && { name: pickState.name }),
      ...(kind === 'five' && { pick: pickState.pick }), ...(kind === 'god' && { as: pickState.as }) };
    return h('div', { class: 'box' },
      kind === 'clone' && h('p', {}, eff === 'none' ? 'Lá trên cùng chồng bỏ không phải lá chức năng, Sao chép sẽ không có tác dụng.' : `Sao chép sẽ có tác dụng như ${NAME[eff]}.`),
      kind === 'god' && h('label', {}, 'Thần Rồng đóng vai lá',
        h('select', { onchange: (e) => { pickState.as = e.target.value; render(); } }, roles.map((v) => h('option', { value: v, selected: v === pickState.as }, NAME[v])))),
      needTarget && targetBox(),
      kind === 'triple' && h('label', {}, 'Gọi tên lá muốn lấy',
        h('select', { onchange: (e) => { pickState.name = e.target.value; } }, Object.keys(NAME).filter((v) => v !== 'egg' && v !== 'gray').map((v) => h('option', { value: v, selected: v === pickState.name }, NAME[v])))),
      kind === 'five' && h('label', {}, 'Lấy lá nào trong chồng bỏ',
        h('select', { onchange: (e) => { pickState.pick = e.target.value; } }, picks.map((c) => h('option', { value: c.id, selected: c.id === pickState.pick }, NAME[c.v])))),
      h('button', { class: 'primary', disabled: kind === 'five' && !pickState.pick, onclick: () => send(act) }, `Đánh ${KIND[kind] ?? NAME[kind]}`));
  }

  function actions(me) {
    const c = me.can;
    const out = [];
    if (pub.stack) {
      const st = pub.stack;
      out.push(h('div', { class: 'box stack' },
        h('h2', {}, `${name(st.by)} đánh ${KIND[st.kind] ?? NAME[st.kind]}${st.target ? ` vào ${name(st.target)}` : ''}`),
        h('p', {}, st.nopes ? `Đã có ${st.nopes} lá Không!. Lá gốc đang ${st.nopes % 2 ? 'bị chặn' : 'có hiệu lực'}.` : 'Ai có Không! thì chặn ngay!'),
        c.nope && h('button', { class: 'primary', onclick: () => send({ kind: 'nope', id: me.hand.find((x) => x.v === 'nope').id }) }, 'Không!')));
    }
    if (c.bury) {
      const n = pub.drawCount;
      const label = (i) => (i === 0 ? 'Trên cùng' : i === n ? 'Dưới cùng' : `Lá thứ ${i + 1} từ trên xuống`);
      out.push(h('div', { class: 'box' }, h('h2', {}, `Nhét ${NAME[me.held.v]} vào đâu?`),
        h('select', { 'aria-label': 'Vị trí', onchange: (e) => { pickState.pos = Number(e.target.value); } },
          Array.from({ length: n + 1 }, (_, i) => h('option', { value: i, selected: i === pickState.pos }, label(i)))),
        me.revive.length > 0 && h('label', {}, 'Rồng con: hồi sinh ai',
          h('select', { onchange: (e) => { pickState.revive = e.target.value; } }, me.revive.map((u) => h('option', { value: u, selected: u === pickState.revive }, name(u))))),
        h('button', { class: 'primary', onclick: () => send({ kind: 'bury', pos: pickState.pos, revive: me.revive.includes(pickState.revive) ? pickState.revive : me.revive[0] }) }, 'Nhét vào')));
    }
    if (c.junk) out.push(h('div', { class: 'box' },
      h('h2', {}, pub.junk?.mode !== 'potluck' ? 'Dọn rác: chọn 1 lá nhét vào chồng rút' : 'Góp nồi: chọn 1 lá đặt lên trên cùng chồng rút'),
      h('div', { class: 'hand' }, me.hand.map((x) => cardEl(x, { small: true, onclick: () => send({ kind: 'junk', id: x.id }) })))));
    if (c.give) out.push(h('div', { class: 'box' }, h('h2', {}, `Chọn 1 lá đưa cho ${name(pub.favor?.to)}`),
      h('div', { class: 'hand' }, me.hand.map((x) => cardEl(x, { small: true, onclick: () => send({ kind: 'give', id: x.id }) })))));
    if (c.order && me.peek) {
      out.push(h('div', { class: 'box' }, h('h2', {}, 'Sửa tương lai: chạm lần lượt theo thứ tự mới, lá chạm trước nằm trên'),
        h('div', { class: 'hand peek' }, me.peek.map((x, i) => cardEl(x, { 'data-pos': order.includes(x.id) ? `Mới: ${order.indexOf(x.id) + 1}` : `Đang: ${i + 1}`, on: order.includes(x.id), onclick: () => {
          if (!order.includes(x.id)) order.push(x.id);
          if (order.length === me.peek.length) send({ kind: 'order', ids: order }); else render();
        } })))));
    }
    if (me.peek && !c.order) out.push(h('div', { class: 'box' }, h('h2', {}, `Bạn đã ngó ${me.peek.length} lá trên cùng chồng rút`),
      h('div', { class: 'hand peek' }, me.peek.map((x, i) => cardEl(x, { 'data-pos': i === 0 ? '1 · rút trước' : `${i + 1}` }))),
      h('p', { class: 'muted' }, 'Lá số 1 nằm trên cùng, người tới lượt sẽ rút lá đó trước.')));
    if (c.draw) out.push(h('div', { class: 'act-row stack' }, playBox(me), h('button', { class: sel.length ? '' : 'primary', onclick: () => send({ kind: 'draw' }) }, 'Rút bài, hết lượt')));
    return out;
  }

  const lastBy = () => [...pub.lines].reverse().find((l) => l.t === 'play')?.uid;
  function hint(me) {
    const c = me.can;
    if (c.nope) return 'Có người vừa đánh lá. Bấm "Không!" nếu muốn chặn.';
    if (c.bury) return 'Chọn chỗ nhét lá vào chồng bài rồi bấm "Nhét vào".';
    if (c.give) return 'Chọn 1 lá để đưa đi.';
    if (c.junk) return 'Chọn 1 lá theo yêu cầu.';
    if (c.order) return 'Chạm các lá theo thứ tự mới.';
    if (c.draw) return sel.length ? 'Kiểm tra lá đã chọn rồi bấm nút Đánh bên dưới. Chạm lại lá để bỏ chọn.' : 'Chạm một lá để chọn đánh (thú cưng thì chọn 2, 3 hoặc 5 lá). Hoặc chạm chồng bài để rút và hết lượt.';
    if (pub.phase === 'over') return '';
    return `Chờ ${name(pub.turn)}...`;
  }

  function table() {
    const waiting = pub.phase === 'over' ? 'Ván đã xong' : pub.phase === 'stack' ? 'Chờ xem có ai chặn'
      : pub.phase === 'favor' ? `${name(pub.favor.from)} đang chọn lá để đưa` : pub.phase === 'bury' ? `${name(pub.burier)} đang nhét lá lại`
      : pub.phase === 'junk' ? `${name(pub.junk.next)} đang chọn lá`
      : pub.phase === 'alter' ? `${name(pub.turn)} đang sửa tương lai` : pub.turn === ctx.uid ? 'Tới lượt bạn' : `Lượt của ${name(pub.turn)}`;
    return [
      h('div', { class: 'row spread' }, h('h2', {}, waiting), timer),
      felt({ theme: 'egg', count: pub.drawCount, onDraw: mine?.can?.draw ? () => send({ kind: 'draw' }) : null, drawText: 'Rút bài, hết lượt',
        top: pub.discard?.length ? cardEl(pub.discard.at(-1), { small: true }) : null,
        topText: lastBy() ? `${name(lastBy())} vừa đánh` : 'Lá vừa đánh',
        info: pub.left > 1 && h('p', {}, `${name(pub.turn)} còn phải chơi ${pub.left} lượt.`) }),
      pub.grayPos != null && h('p', { class: 'warn' }, `Trứng xám đang nằm ở lá thứ ${pub.grayPos + 1} từ trên xuống.`),
      pub.timer && h('p', { class: 'warn' }, `${name(pub.timer.holder)} đang giữ Trứng hẹn giờ, nở sau ${pub.timer.n} lượt nữa.`),
      seatsBar(pub.seats.map((u) => ({ name: name(u), count: pub.active.includes(u) ? pub.counts[u] : 0, turn: u === pub.turn && pub.phase !== 'over', me: u === ctx.uid, out: !pub.active.includes(u),
        note: (pub.active.includes(u) ? `${pub.counts[u]} lá` : 'đã bị loại')
        + (pub.chest?.[u] ? `, rương ${pub.chest[u]} lá` : '')
        + (pub.marked?.[u]?.length ? `, lộ bài: ${pub.marked[u].map((v) => NAME[v]).join(', ')}` : '')
        + (pub.cursed?.includes(u) ? ', đang bị bịt mắt' : '')
        + (pub.claims?.[u] ? `, lần rút tới về tay ${name(pub.claims[u])}` : '') }))),
    ];
  }

  function render() {
    updateTimer();
    if (!pub || pub.phase === 'lobby') return renderLobby();
    const log = logBox(pub.lines.slice(-8).map((l) => h('li', {}, lineText(l))));
    if (pub.phase === 'over') {
      return show(root, h('div', { class: 'card ' + (pub.winner === ctx.uid ? 'win' : 'lose') }, h('h2', {}, `${name(pub.winner)} thắng!`)),
        ...table(), log,
        ctx.isHost && h('div', { class: 'row' }, h('button', { class: 'primary', onclick: start }, 'Chơi ván mới'), h('button', { onclick: backToLobby }, icon('home'), 'Về sảnh')));
    }
    if (!mine) return show(root, h('p', {}, 'Ván đang chạy, chờ ván sau nhé.'), ...table(), log);
    sel = sel.filter((id) => mine.hand.some((c) => c.id === id));
    const out = !pub.active.includes(ctx.uid);
    const tap = (c) => { if (!mine.can.draw) return; sel = sel.includes(c.id) ? sel.filter((x) => x !== c.id) : [...sel, c.id]; render(); };
    const acts = out ? [] : actions(mine), row = acts.find((e) => e?.classList?.contains('act-row'));
    const say = out ? 'Bạn đã bị loại. Xem tiếp nhé.' : hint(mine);
    return show(root, ...table(), coach(say, !out && Object.values(mine.can).some(Boolean)), ...acts.filter((e) => e !== row),
      !out && h('div', { class: 'box' }, h('h2', {}, `Bài của bạn (${mine.hand.length})`),
        h('div', { class: 'hand' + (mine.can.draw ? ' myturn' : '') }, mine.hand.map((c) => cardEl(c, { onclick: () => tap(c), on: sel.includes(c.id) })))),
      row,
      log);
  }

  const unsubs = [
    net.watch(`${base}/public`, (v) => { const old = pub; pub = parse(v); play(eggCues(old, pub, ctx.uid)); tell(old, pub, (a, b) => eggNews(a, b, ctx.uid, (u) => (u === ctx.uid ? 'Bạn' : name(u)), lineText)); render(); }),
    net.watch(`${base}/private/${ctx.uid}`, (v) => { mine = parse(v); render(); }),
  ];
  if (ctx.isHost) {
    net.get(`${base}/hostState`).then((v) => { game ??= parse(v); });
    unsubs.push(net.watch(`${base}/inbox`, onInbox));
  }
  render();
  return { rerender: render, again: start, unmount: () => { clearInterval(tick); bots.stop(); unsubs.forEach((f) => f()); } };
}
