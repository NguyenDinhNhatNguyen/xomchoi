// Một Lá screens. The host device runs engine.js and is the only one that holds the draw pile.
// Payloads are JSON strings so Firebase keeps nulls and empty arrays as they are.
import { wheel, blasterArt, spinWheel } from '../../piles.js';
import { now as roomNow } from '../../clock.js';
import * as net from '../../net.js';
import { h, show, toast, felt, coach, seatsBar, callout, logBox, icon } from '../../ui.js';
import { seatOrder, seatsFor } from '../../seats.js';
import { saveSetup, loadSetup } from '../../series.js';
import { play } from '../../fx.js';
import { cardCues } from '../../cues.js';
import { feed, commonNews } from '../../news.js';
import { MIN, MAX, MOST, RULES, SPINS, LOW_END, champions, createGame, submit, timeout, privateFor, publicFor } from './engine.js';
import { think } from './bot.js';
import { isBot, botControls, botRunner } from '../../bots.js';
import { COLORS, COLOR_NAME, SHAPE, LABEL } from './deck.js';
import { pic } from '../../pics.js';


const RULE_TEXT = {
  L1: 'Cộng dồn +2 và +4', L2: 'Cộng dồn chéo +2 với +4', L3: 'Rút đến khi đánh được', L4: 'Đánh chen bằng lá giống hệt',
  L5: 'Số 7 đổi bài, số 0 chuyền bài', L6: 'Thách +4', L7: 'Bắt lỗi quên hô "Một lá!"', L8: 'Cấm về bằng lá chức năng',
  L9: 'Đánh nhiều lá cùng số một lần', L10: 'Đánh luôn lá vừa rút', L11: 'Tính điểm nhiều ván, tới 500 điểm thắng',
  L12: 'Cầm từ 25 lá thì bị loại', L13: 'Lá trắng tự viết luật',
};
const TURN_SECONDS = [30, 45, 60, 90, 120, 180];
const MODES = [['classic', 'Cổ điển'], ['blitz', 'Chớp nhoáng'], ['allwild', 'Toàn đổi màu'], ['teams', 'Đồng đội 2 đấu 2'], ['mercy', 'Sát phạt'], ['flip', 'Hai mặt'],
  ['pile', 'Chồng phạt'], ['two', 'Hai chồng bài'], ['blaster', 'Máy bắn bài'], ['spin', 'Vòng quay'], ['crowd', 'Tiệc đông người'], ['low', 'Điểm thấp thắng'], ['bend', 'Bẻ màu']];
const EXT_MODES = ['classic', 'blitz', 'teams'];
const RANGE = { blitz: [2, 6], teams: [4, 4], crowd: [6, MOST] };
const rangeOf = (m) => RANGE[m] ?? [MIN, MAX];
const MODE_TEXT = {
  classic: 'Bộ 108 lá, mỗi người 7 lá.', blitz: 'Bộ 56 lá, mỗi người 5 lá, ván nhanh.',
  allwild: 'Mọi lá đều không màu, lá nào cũng đánh được.',
  teams: 'Đúng 4 người. Người thứ 1 và 3 chung đội, thứ 2 và 4 chung đội. Bạn thấy bài của đồng đội.',
  mercy: 'Bộ 144 lá có +6, +10, Cấm hết, Quay màu. Luôn cộng dồn, cầm từ 25 lá thì bị loại.',
  flip: 'Mỗi lá có hai mặt. Lá Lật đổi cả bàn sang mặt tối, phạt nặng hơn. Bạn thấy mặt sau bài người khác.',
  pile: '+2, +4 không bắt ai rút ngay mà dồn lá vào chồng phạt. Ai không đánh được thì ôm cả chồng.',
  two: 'Có hai chồng bỏ, mỗi chồng một màu. Đánh lên chồng nào cũng được.',
  blaster: 'Không rút bài mà bấm máy. Mỗi lần bấm máy bắn ra 0-6 lá. Bị +2 thì bấm 2 lần, +4 thì bấm 4 lần.',
  spin: 'Thêm 8 lá Vòng quay. Người kế phải quay: rút thêm, bỏ bớt, đổi bài, lộ bài, mất lượt hoặc may mắn.',
  crowd: '6-16 người, hai bộ bài, mỗi người 5 lá. Luôn được đánh chen bằng lá giống hệt.',
  low: `Hết mỗi ván thì cộng điểm lá còn trên tay. Có người tới ${LOW_END} điểm thì dừng, ai ít điểm nhất thắng.`,
  bend: 'Đánh lá cùng số khác màu thì được chọn: giữ màu cũ hoặc theo màu lá mới.',
};
const parse = (v) => { try { return typeof v === 'string' ? JSON.parse(v) : null; } catch { return null; } };
const face = (c) => (/^\d$/.test(c.v) ? c.v : LABEL[c.v]);

// Card art: corner index, and a drawing in the oval for action cards (static SVG strings, no user text).
const CORNER = { skip: '⊘', rev: '⇄', wild: '★', blank: '✎', shield: '◈', storm: '∿', purge: '✕', trade: '⇆', skip2: '⊘²', skipall: '⊘⊘', flip: '↻', roulette: '◉', spin: '✺' };
const QUAD = '<clipPath id="ov"><ellipse cx="20" cy="20" rx="13" ry="17"/></clipPath><g clip-path="url(#ov)"><rect x="0" y="0" width="20" height="20" fill="#c62f3b"/><rect x="20" y="0" width="20" height="20" fill="#2563c9"/><rect x="0" y="20" width="20" height="20" fill="#f2c94c"/><rect x="20" y="20" width="20" height="20" fill="#1f8a4c"/></g><ellipse cx="20" cy="20" rx="13" ry="17" fill="none" stroke="#1b1b1f" stroke-width="1.5"/>';
const stack = (n, colors) => {
  const k = Math.min(n, 4), w = 13, hgt = 19;
  let s = '';
  for (let i = 0; i < k; i++) s += `<rect x="${7 + i * (20 - w) / Math.max(1, k - 1) * 1.6}" y="${16 - i * 3}" width="${w}" height="${hgt}" rx="2.5" fill="${colors ? colors[i % 4] : 'currentColor'}" stroke="#fff" stroke-width="1.5"/>`;
  return s;
};
const FOUR = ['#c62f3b', '#2563c9', '#f2c94c', '#1f8a4c'];
const ART = {
  skip: '<circle cx="20" cy="20" r="12" fill="none" stroke="currentColor" stroke-width="5"/><line x1="11.5" y1="28.5" x2="28.5" y2="11.5" stroke="currentColor" stroke-width="5"/>',
  rev: '<g fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M10 23v-7a5 5 0 0 1 5-5h10"/><path d="M30 17v7a5 5 0 0 1-5 5H15"/></g><path d="M24 5l8 6-8 6z M16 23l-8 6 8 6z" fill="currentColor"/>',
  wild: QUAD,
  wd4: stack(4, FOUR), cd4: stack(4, FOUR), tgt4: stack(4, FOUR) + '<circle cx="31" cy="9" r="5" fill="#fff" stroke="currentColor" stroke-width="2"/><circle cx="31" cy="9" r="1.8" fill="currentColor"/>',
  rd4: stack(4, FOUR),
  wd2: QUAD,
  skipall: '<circle cx="15" cy="20" r="9" fill="none" stroke="currentColor" stroke-width="3.5"/><line x1="9" y1="26" x2="21" y2="14" stroke="currentColor" stroke-width="3.5"/><circle cx="26" cy="20" r="9" fill="none" stroke="currentColor" stroke-width="3.5"/><line x1="20" y1="26" x2="32" y2="14" stroke="currentColor" stroke-width="3.5"/>',
  skip2: '<circle cx="20" cy="20" r="12" fill="none" stroke="currentColor" stroke-width="5"/><line x1="11.5" y1="28.5" x2="28.5" y2="11.5" stroke="currentColor" stroke-width="5"/>',
  flip: '<g fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M29 14a11 11 0 1 0 1 9"/></g><path d="M24 8l8 2-3 8z" fill="currentColor"/>',
};
ART.spin = '<circle cx="20" cy="20" r="14" fill="#fff" stroke="currentColor" stroke-width="3"/><path d="M20 20V6a14 14 0 0 1 14 14zM20 20v14A14 14 0 0 1 6 20z" fill="currentColor"/><circle cx="20" cy="20" r="3.500" fill="#fff" stroke="currentColor" stroke-width="2"/><path d="M16 1h8l-4 7z" fill="currentColor"/>';
for (const n of [1, 2, 5, 6, 10]) ART['d' + n] = stack(n);
ART.tgt2 = stack(2) + '<circle cx="31" cy="9" r="5" fill="#fff" stroke="currentColor" stroke-width="2"/><circle cx="31" cy="9" r="1.8" fill="currentColor"/>';
const EMOJI = { shield: '🛡️', storm: '🌀', purge: '🗑️', trade: '🔄', roulette: '🎡', blank: '✍️' };
const plus = (v) => (/^(w|c|r|tgt)?d?(\d+)$/.test(v) && /\d/.test(v) && !/^\d$/.test(v) ? '+' + v.match(/\d+/)[0] : null);
const corner = (c) => (/^\d$/.test(c.v) ? c.v : plus(c.v) ?? CORNER[c.v] ?? LABEL[c.v]);

export function cardEl(c, props = {}) {
  const color = c.color ?? 'w';
  const text = `${c.color ? COLOR_NAME[c.color] + ' ' : ''}${face(c)}`;
  let mid;
  if (/^\d$/.test(c.v)) mid = h('span', { class: 'face num' }, c.v);
  else if (ART[c.v]) {
    mid = h('span', { class: 'face art', 'aria-hidden': 'true' });
    mid.innerHTML = `<svg viewBox="0 0 40 40">${ART[c.v]}</svg>`;
    const p = plus(c.v);
    if (p) mid.append(h('b', { class: 'plus' }, p));
  } else mid = h('span', { class: 'face pic', 'aria-hidden': 'true' }, h('i', {}, EMOJI[c.v] ? pic(EMOJI[c.v]) : '★'), h('small', {}, LABEL[c.v]));
  const idx = corner(c);
  return h(props.onclick ? 'button' : 'div', { class: `pcard c-${color}${props.on ? ' on' : ''}${props.dim ? ' dim' : ''}`, 'aria-label': text, title: text, ...props, on: null, dim: null },
    h('span', { class: 'idx tl', 'aria-hidden': 'true' }, idx), h('span', { class: 'idx br', 'aria-hidden': 'true' }, idx),
    h('span', { class: 'shape', 'aria-hidden': 'true' }, c.color ? SHAPE[c.color] : '★'), mid);
}

export function mount(root, ctx) {
  const base = `rooms/${ctx.code}`;
  let pub = null, mine = null, game = null, sel = [], ruleText = '', aimFor = null, wheelAt = null; // aimFor: a card waiting for its pile (E2)
  const setup = { rules: { ...RULES }, turnSec: 60, mode: 'classic', ext: false };
  Object.assign(setup, loadSetup(ctx.code, 'card'));
  const tell = feed(callout);
  const name = (u) => ctx.players()[u]?.name ?? '???';
  const timer = h('span', { class: 'muted' });
  const updateTimer = () => {
    const left = pub?.endsAt ? Math.max(0, Math.round((pub.endsAt - roomNow()) / 1000)) : null;
    timer.textContent = left == null ? '' : `Còn ${left} giây`;
  };

  // ---------- host ----------
  let waitKey = null;
  async function publish() {
    // The clock restarts only when the game waits on someone new (K4).
    const key = `${game.phase}:${game.turn}:${game.after?.u ?? ''}:${game.rule?.text ?? ''}`;
    if (key !== waitKey) { waitKey = key; game.endsAt = game.phase === 'over' ? null : roomNow() + game.turnSec * 1000; }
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
      try { game = { ...submit(game, u, { ...a, t: roomNow() }), seen: game.seen }; } catch { continue; }
      publish();
      return;
    }
  });
  const tick = setInterval(() => {
    updateTimer();
    if (ctx.isHost && game && game.phase !== 'over' && game.endsAt && roomNow() > game.endsAt) { game = { ...timeout(game), seen: game.seen }; publish(); }
    // K16: 5 seconds after playing down to one card without calling, the player draws 2
    if (ctx.isHost && game && game.phase !== 'over' && game.unsafe && game.unsafeAt != null && roomNow() - game.unsafeAt >= 5000) {
      try { game = { ...submit(game, game.unsafe, { kind: 'forgot', t: roomNow() }), seen: game.seen }; publish(); } catch { /* already settled */ }
    }
    if (pub?.unsafe) render(); // the call and catch buttons count down
  }, 1000);

  async function start(keepScores) {
    const seats = seatsFor(`${ctx.code}:card`, seatOrder(ctx.players()), game?.seats);
    const old = keepScores && game?.scores && [...game.seats].sort().join() === [...seats].sort().join() ? game.scores : null;
    try {
      game = createGame({ seats, rules: setup.rules, scores: old, mode: setup.mode, ext: setup.ext && EXT_MODES.includes(setup.mode) });
    } catch (e) { return toast(e.message); }
    Object.assign(game, { round: (pub?.round || 0) + 1, turnSec: setup.turnSec, seen: {} });
    saveSetup(ctx.code, 'card', setup);
    waitKey = null;
    await net.remove(`${base}/inbox`);
    await publish();
  }

  async function onInbox(inbox) {
    if (!game || !inbox || game.phase === 'over') return;
    let g = game, changed = false;
    for (const [u, raw] of Object.entries(inbox)) {
      const m = parse(raw);
      // Moves out of turn (catch, jump-in, "Một lá!") carry no step: each message is handled once by its number.
      if (!m || m.round !== g.round || m.n <= (g.seen[u] ?? 0)) continue;
      g.seen[u] = m.n;
      changed = true;
      try { g = { ...submit(g, u, { ...m.act, t: roomNow() }), seen: g.seen }; } catch { /* not allowed now */ }
    }
    if (!changed) return;
    game = g;
    await publish();
  }

  const backToLobby = () => net.set(`${base}/public`, JSON.stringify({ phase: 'lobby', round: pub?.round || 0 }));

  // ---------- player ----------
  const send = (act) => net.set(`${base}/inbox/${ctx.uid}`, JSON.stringify({ round: mine.round, n: Date.now(), act }));

  function renderLobby() {
    const n = Object.values(ctx.players()).filter((p) => p.online).length;
    const intro = h('ul', { class: 'muted intro' }, h('li', {}, 'Đánh lá cùng màu hoặc cùng số với lá trên bàn.'), h('li', {}, 'Ai hết bài trước thì thắng.'), h('li', {}, 'Còn một lá thì nhớ bấm "Một lá!".'));
    if (!ctx.isHost) return show(root, intro, h('p', {}, `Đang có ${n} người.`), h('p', { class: 'muted' }, 'Chờ chủ phòng bắt đầu...'));
    const [lo, hi] = rangeOf(setup.mode);
    return show(root, intro,
      h('div', { class: 'box' }, h('h2', {}, 'Chế độ'),
        h('select', { 'aria-label': 'Chế độ', onchange: (e) => { setup.mode = e.target.value; render(); } },
          MODES.map(([k, label]) => h('option', { value: k, selected: k === setup.mode }, label))),
        h('p', { class: 'muted' }, MODE_TEXT[setup.mode]),
        EXT_MODES.includes(setup.mode) && h('label', { class: 'check' },
          h('input', { type: 'checkbox', checked: setup.ext, onchange: (e) => { setup.ext = e.target.checked; } }),
          'Thêm lá mở rộng: Khiên, Chỉ định +4, Lốc xoáy, Xả màu, Đổi bài')),
      botControls(ctx),
      h('p', { class: n < lo || n > hi ? 'warn' : '' }, lo === hi ? `Đang có ${n} người, cần đúng ${lo}.` : `Đang có ${n} người, cần ${lo}-${hi}.`),
      h('div', { class: 'box' }, h('h2', {}, 'Luật nhà'), Object.entries(RULE_TEXT).map(([k, label]) => h('label', { class: 'check' },
        h('input', { type: 'checkbox', checked: setup.rules[k], onchange: (e) => { setup.rules[k] = e.target.checked; } }), label))),
      h('div', { class: 'box' }, h('h2', {}, 'Thời gian'), h('label', {}, 'Mỗi lượt',
        h('select', { onchange: (e) => { setup.turnSec = Number(e.target.value); } },
          TURN_SECONDS.map((s) => h('option', { value: s, selected: s === setup.turnSec }, `${s} giây`))))),
      h('button', { class: 'primary', onclick: () => start(false), disabled: n < lo || n > hi }, 'Bắt đầu'));
  }

  function lineText(l) {
    const cards = (cs) => cs.map((c) => (c.color ? `${COLOR_NAME[c.color]} ${face(c)}` : face(c))).join(', ');
    switch (l.t) {
      case 'play': return `${name(l.uid)} đánh ${cards(l.cards)}.`;
      case 'jump': return `${name(l.uid)} đánh chen ${cards(l.cards)}!`;
      case 'draw': return `${name(l.uid)} rút ${l.n} lá.`;
      case 'color': return `${name(l.uid)} chọn màu ${COLOR_NAME[l.color]}.`;
      case 'swap': return `${name(l.uid)} đổi bài với ${name(l.target)}.`;
      case 'rotate': return 'Mọi người chuyền bài cho người kế bên.';
      case 'challenge': return l.guilty ? `${name(l.uid)} thách đúng: ${name(l.target)} phải rút 4 lá.` : `${name(l.uid)} thách sai nên rút 6 lá.`;
      case 'one': return `${name(l.uid)}: "Một lá!"`;
      case 'forgot': return `${name(l.uid)} quên hô "Một lá!" quá 5 giây, rút 2 lá.`;
      case 'caught': return `${name(l.by)} bắt được ${name(l.uid)} quên hô, ${name(l.uid)} rút 2 lá.`;
      case 'out': return `${name(l.uid)} cầm từ 25 lá nên bị loại.`;
      case 'rule': return l.ok ? `Luật mới của ${name(l.uid)}: "${l.text}"` : `Cả bàn không đồng ý luật của ${name(l.uid)}.`;
      case 'ruleSkip': return `${name(l.uid)} không kịp viết luật.`;
      case 'storm': return `${name(l.uid)} gọi Lốc xoáy, bài cả bàn được chia lại.`;
      case 'purge': return `${name(l.uid)} xả thêm ${l.n} lá cùng màu.`;
      case 'shield': return `${name(l.uid)} giơ Khiên chặn hết lá phạt.`;
      case 'hit': return `${name(l.uid)} bắt ${name(l.target)} rút ${l.n} lá.`;
      case 'flip': return `${name(l.uid)} lật cả bàn sang mặt ${l.side === 'dark' ? 'tối' : 'sáng'}!`;
      case 'roulette': return `${name(l.uid)} phải lật ${l.n} lá mới ra màu đã chọn.`;
      case 'pot': return `Chồng phạt có ${l.n} lá.`;
      case 'potTaken': return `${name(l.uid)} ôm cả chồng phạt ${l.n} lá.`;
      case 'blast': return `${name(l.uid)} bấm máy ${l.shots.length} lần, máy bắn ${l.shots.reduce((a, b) => a + b, 0)} lá.`;
      case 'spin': return `${name(l.uid)} quay trúng: ${spinText(l, name)}.`;
      case 'done': return `${name(l.uid)} đã hết bài, chờ đồng đội.`;
      case 'win': return `${name(l.uid)} hết bài!`;
      default: return '';
    }
  }

  const spinText = (l, who) => ({ draw1: 'rút 1 lá', draw3: 'rút 3 lá', drop: 'được bỏ 1 lá', dropcolor: `được bỏ hết một màu, ${l.n} lá`, swap: `đổi bài với ${who(l.by)}`, show: 'lộ bài cho cả bàn', skip: 'mất lượt', lucky: 'may mắn, không sao cả' })[l.r];
  // Lines added since the last public update (the log keeps only its last 30 entries).
  function freshLines(old, cur) {
    if (!old || old.round !== cur.round) return [];
    const a = old.lines ?? [], b = cur.lines ?? [];
    if (!a.length) return b;
    const last = JSON.stringify(a.at(-1));
    for (let i = b.length - 1; i >= 0; i--) if (JSON.stringify(b[i]) === last) return b.slice(i + 1);
    return b.slice(-3);
  }
  // Big callouts for what changes the game: skips, reverses, penalties, colour picks, wins.
  function announce(old, cur) {
    const you = (u) => (u === ctx.uid ? 'Bạn' : name(u));
    const nextOf = (u) => { const a = cur.active ?? cur.seats, i = a.indexOf(u); return i < 0 ? null : a[(i + cur.dir + a.length) % a.length]; };
    for (const l of freshLines(old, cur)) {
      const v = l.cards?.at(-1)?.v, n = (l.cards?.length ?? 1);
      if (l.t === 'play' || l.t === 'jump') {
        if (l.t === 'jump') callout('⚡', `${you(l.uid)} đánh chen!`, 'info');
        if (v === 'skip' || v === 'skip2') callout('🚫', `${you(nextOf(l.uid))} bị cấm lượt!`, 'bad');
        else if (v === 'skipall') callout('🚫', `Cấm hết! ${you(l.uid)} đi tiếp`, 'bad');
        else if (v === 'rev') callout('🔄', cur.active?.length === 2 ? `Đảo chiều! ${you(l.uid)} đi tiếp` : 'Đảo chiều!', 'info');
        else if (cur.mode !== 'pile' && /^(d|wd|cd|rd)\d+$/.test(v)) callout('➕', `+${Number(v.match(/\d+/)[0]) * n} cho ${you(nextOf(l.uid))}!`, 'bad');
        else if (v === 'wild') callout('🎨', `${you(l.uid)} đổi màu`, 'info');
      } else if (l.t === 'color') callout('🎨', `${you(l.uid)} chọn màu ${COLOR_NAME[l.color]}`, 'info');
      else if (l.t === 'draw' && l.n >= 2) callout('📥', `${you(l.uid)} rút ${l.n} lá`, 'bad');
      else if (l.t === 'one') callout('📣', `${you(l.uid)}: "Một lá!"`, 'info');
      else if (l.t === 'caught') callout('🚨', `${you(l.uid)} quên hô, rút 2 lá`, 'bad');
      else if (l.t === 'forgot') callout('⏰', `${you(l.uid)} quên hô quá 5 giây, rút 2 lá`, 'bad');
      else if (l.t === 'challenge') callout('⚖️', l.guilty ? `Thách đúng! ${you(l.target)} rút 4 lá` : `Thách sai! ${you(l.uid)} rút 6 lá`, 'bad');
      else if (l.t === 'shield') callout('🛡️', `${you(l.uid)} giơ Khiên chặn lá phạt`, 'good');
      else if (l.t === 'swap') callout('🔁', `${you(l.uid)} đổi bài với ${you(l.target)}`, 'info');
      else if (l.t === 'rotate') callout('🔁', 'Cả bàn chuyền bài', 'info');
      else if (l.t === 'storm') callout('🌀', 'Lốc xoáy! Chia lại bài', 'info');
      else if (l.t === 'flip') callout('↻', `Lật sang mặt ${l.side === 'dark' ? 'tối' : 'sáng'}!`, 'info');
      else if (l.t === 'hit') callout('🎯', `${you(l.target)} bị bắt rút ${l.n} lá`, 'bad');
      else if (l.t === 'out') callout('💥', `${you(l.uid)} bị loại`, 'bad');
      else if (l.t === 'pot') callout('', `Chồng phạt: ${l.n} lá`, 'bad');
      else if (l.t === 'potTaken') callout('', `${you(l.uid)} ôm chồng phạt ${l.n} lá!`, 'bad');
      else if (l.t === 'blast') { const n = l.shots.reduce((x, y) => x + y, 0); callout('', n ? `Máy bắn ${n} lá cho ${you(l.uid)}!` : `Máy không bắn lá nào, ${you(l.uid)} thoát`, n ? 'bad' : 'good'); }
      else if (l.t === 'spin') callout('', `${you(l.uid)} quay trúng: ${spinText(l, you)}`, ['drop', 'dropcolor', 'lucky'].includes(l.r) ? 'good' : 'bad');
      else if (l.t === 'win') callout('🏆', `${you(l.uid)} hết bài!`, 'good');
    }
  }

  function handBox(me) {
    const multi = pub.rules.L9;
    const tap = (c) => {
      if (!me.playable.includes(c.id) && !(multi && sel.length && c.v === me.hand.find((x) => x.id === sel[0])?.v)) return;
      if (!multi && me.piles?.[c.id]?.length > 1) { aimFor = aimFor === c.id ? null : c.id; return render(); }
      if (!multi) return send({ kind: 'play', ids: [c.id] });
      sel = sel.includes(c.id) ? sel.filter((x) => x !== c.id) : [...sel, c.id];
      render();
    };
    return h('div', { class: 'box' }, h('h2', {}, `Bài của bạn (${me.hand.length})`),
      h('div', { class: 'hand' + (me.playable.length && pub.turn === ctx.uid ? ' myturn' : '') }, me.hand.map((c) => cardEl(c, { onclick: () => tap(c), on: sel.includes(c.id) || aimFor === c.id, dim: !me.playable.includes(c.id) && !sel.includes(c.id) }))),
      multi && sel.length > 0 && h('button', { class: 'primary', onclick: () => { send({ kind: 'play', ids: sel }); sel = []; } }, `Đánh ${sel.length} lá`));
  }

  // D2: a teammate's hand, shown small and not playable.
  const partnerBox = (me) => me.partner && h('div', { class: 'box' }, h('h2', {}, `Bài của đồng đội ${name(me.partner.uid)} (${me.partner.hand.length})`),
    h('div', { class: 'hand small' }, me.partner.hand.map((c) => cardEl(c))));

  function pickPlayer(title, kind) {
    return h('div', { class: 'box' }, h('h2', {}, title), h('div', { class: 'choices' }, pub.active.filter((u) => u !== ctx.uid).map((u) =>
      h('button', { class: 'choice', onclick: () => send({ kind, target: u }) }, `${name(u)} (${pub.counts[u]} lá)`))));
  }

  function actions(me) {
    const c = me.can;
    const out = [];
    if (aimFor && me.piles?.[aimFor]) out.push(h('div', { class: 'box' }, h('h2', {}, 'Đánh lên chồng nào?'), h('div', { class: 'choices' }, pub.piles.map((p, k) =>
      h('button', { class: `choice c-${p.color}`, onclick: () => { send({ kind: 'play', ids: [aimFor], pile: k }); aimFor = null; } }, `Chồng ${k + 1}: ${SHAPE[p.color] ?? ''} ${COLOR_NAME[p.color] ?? ''}`)))));
    if (c.color) out.push(h('div', { class: 'box' }, h('h2', {}, pub.mode === 'bend' && me.colors.length === 2 ? 'Giữ màu cũ hay theo màu mới?' : 'Chọn màu'), h('div', { class: 'choices' }, (me.colors ?? COLORS).map((k) =>
      h('button', { class: `choice c-${k}`, onclick: () => send({ kind: 'color', color: k }) }, `${SHAPE[k]} ${COLOR_NAME[k]}`)))));
    if (c.swap) out.push(pickPlayer('Đổi bài với ai?', 'swap'));
    if (c.target) out.push(pickPlayer(`Ai phải rút ${pub.target === 'tgt4' ? 4 : 2} lá?`, 'target'));
    if (c.rule) {
      const input = h('input', { maxlength: 80, placeholder: 'Ví dụ: ai cười thì rút 1 lá', value: ruleText, oninput: (e) => { ruleText = e.target.value; },
        onkeydown: (e) => { if (e.key === 'Enter') send({ kind: 'rule', text: ruleText }); } });
      out.push(h('div', { class: 'box' }, h('h2', {}, 'Viết một luật mới'), input, h('button', { class: 'primary', onclick: () => send({ kind: 'rule', text: ruleText }) }, 'Gửi luật')));
    }
    if (c.ruleVote) out.push(h('div', { class: 'box' }, h('h2', {}, `Luật mới của ${name(pub.rule.uid)}`), h('p', {}, `"${pub.rule.text}"`),
      h('div', { class: 'choices' }, h('button', { class: 'choice', onclick: () => send({ kind: 'ruleVote', yes: true }) }, 'Đồng ý'),
        h('button', { class: 'choice', onclick: () => send({ kind: 'ruleVote', yes: false }) }, 'Không'))));
    const row = [];
    if (c.draw) row.push(h('button', { onclick: () => send({ kind: 'draw' }) }, drawWord()));
    if (c.pass) row.push(h('button', { onclick: () => send({ kind: 'pass' }) }, 'Giữ lá, qua lượt'));
    if (c.challenge) row.push(h('button', { onclick: () => send({ kind: 'challenge' }) }, 'Thách +4'));
    // K16: the call has 5 seconds after the play; others may catch from the 3rd second
    const since = pub.unsafe && pub.unsafeAt != null ? roomNow() - pub.unsafeAt : null;
    const left = since == null ? null : Math.max(0, Math.ceil((5000 - since) / 1000));
    if (c.one) row.push(h('button', { class: 'primary call-one', onclick: () => send({ kind: 'one' }) }, pub.unsafe === ctx.uid && left != null ? `Một lá! (${left})` : 'Một lá!'));
    if (pub.unsafe && pub.unsafe !== ctx.uid && pub.active.includes(ctx.uid)) {
      const ready = since == null || since >= 3000;
      row.push(h('button', { class: 'warn', disabled: !ready, onclick: () => send({ kind: 'catch', target: pub.unsafe }) }, ready ? `Bắt ${name(pub.unsafe)} quên hô! (${left ?? ''})` : `${name(pub.unsafe)} còn 1 lá… bắt được sau ${Math.ceil((3000 - since) / 1000)} giây`));
    }
    if (row.length) out.push(h('div', { class: 'row act-row' }, row));
    return out;
  }

  const drawWord = () => (pub.mode === 'blaster' ? (pub.pending ? `Bấm máy ${pub.pending.n} lần` : 'Bấm máy') : pub.pot ? `Ôm ${pub.pot} lá phạt` : pub.pending ? `Rút ${pub.pending.n} lá` : 'Rút bài');
  // Who put the top card down: the newest play line.
  const lastBy = () => [...pub.lines].reverse().find((l) => l.t === 'play' || l.t === 'jump')?.uid;
  // One plain sentence about what you can do now.
  function hint(me) {
    const c = me.can;
    if (c.color) return 'Chọn màu cho lá bạn vừa đánh.';
    if (c.swap) return 'Chọn người để đổi bài.';
    if (c.target) return 'Chọn người phải rút bài.';
    if (c.rule) return 'Viết một luật mới cho cả bàn.';
    if (c.ruleVote) return 'Bỏ phiếu cho luật mới.';
    if (pub.turn !== ctx.uid) return pub.phase === 'over' ? '' : `Chờ ${name(pub.turn)} đánh...`;
    if (aimFor) return 'Chọn chồng để đánh lá này.';
    if (pub.mode === 'blaster' && c.draw) return me.playable.length ? `Chạm một lá đang sáng để đánh${pub.pending ? ' đỡ' : ''}, hoặc bấm máy.` : pub.pending ? `Không đỡ được, bấm máy ${pub.pending.n} lần.` : 'Không có lá nào đánh được. Bấm máy.';
    if (pub.pot && c.draw) return me.playable.length ? `Đánh một lá đang sáng để thoát, không thì phải ôm ${pub.pot} lá phạt.` : `Không có lá nào đánh được. Bạn phải ôm ${pub.pot} lá phạt.`;
    if (pub.pending && c.draw) return me.playable.length ? `Đánh một lá cộng dồn tiếp, hoặc chạm chồng bài để rút ${pub.pending.n} lá.` : `Không đỡ được, chạm chồng bài để rút ${pub.pending.n} lá.`;
    if (c.pass && !me.playable.length) return 'Lá vừa rút không đánh được, bấm "Giữ lá, qua lượt".';
    return me.playable.length ? `Chạm một lá đang sáng để đánh (có ${me.playable.length} lá đánh được), hoặc chạm chồng bài để rút.` : 'Không có lá nào đánh được. Chạm chồng bài để rút.';
  }

  const colorName = (k) => h('b', { class: 'now-color', style: `background:${WHEEL[k] ?? '#555b66'};color:${k === 'y' ? '#1b1408' : '#fff'}` }, `${SHAPE[k] ?? ''} ${COLOR_NAME[k] ?? 'chưa chọn'}`);
  // E4: the wheel turns once for each spin; later redraws show it already stopped.
  function spinBox() {
    if (!pub.spin) return null;
    const key = `${pub.round}:${pub.spin.step}`, fresh = key !== wheelAt?.key;
    if (fresh) wheelAt = { key, at: Date.now() };
    const el = spinWheel(SPINS.indexOf(pub.spin.r));
    if (fresh || Date.now() - wheelAt.at < 2200) { el.classList.add('go'); el.style.setProperty('--ago', `${wheelAt.at - Date.now()}ms`); }
    return h('div', { class: 'box spin-box' }, el, h('p', {}, h('strong', {}, name(pub.spin.uid)), ' vừa quay.'));
  }
  const WHEEL = { r: '#e0434f', y: '#f2c94c', g: '#2fa863', b: '#3f7fe8', p: '#e667a5', t: '#25b3ad', o: '#ee8434', v: '#9166dd' };
  function table() {
    const waiting = pub.phase === 'over' ? 'Bàn bài cuối ván' : pub.phase === 'color' ? `${name(pub.picking)} đang chọn màu`
      : pub.phase === 'target' ? `${name(pub.picking)} đang chọn người phải rút` : pub.phase === 'rule' ? `${name(pub.rule.uid)} đang viết luật`
      : pub.phase === 'ruleVote' ? `Cả bàn bỏ phiếu luật (${pub.rule.voted}/${pub.active.length - 1})` : pub.phase === 'swap' ? `${name(pub.turn)} đang chọn người đổi bài`
      : pub.turn === ctx.uid ? 'Tới lượt bạn' : `Lượt của ${name(pub.turn)}`;
    const team = (u) => (pub.mode === 'teams' ? ` · Đội ${(pub.seats.indexOf(u) % 2) + 1}` : '');
    const state = (u) => ((pub.done ?? []).includes(u) ? 'đã hết bài' : pub.active.includes(u) ? `${pub.counts[u]} lá` : 'bị loại');
    return [
      h('div', { class: 'row spread' }, h('h2', {}, waiting), timer),
      felt({ theme: 'card', count: pub.left, art: pub.mode === 'blaster' ? blasterArt(pub.left) : null, ring: wheel(WHEEL[pub.color], pub.dir), onDraw: mine?.can?.draw ? () => send({ kind: 'draw' }) : null, drawText: drawWord(),
        top: pub.piles ? h('div', { class: 'two-piles' }, pub.piles.map((p, k) => h('span', { class: k === pub.cur ? 'now' : '' }, cardEl(p.top), colorName(p.color)))) : cardEl(pub.top), topText: lastBy() ? `${name(lastBy())} vừa đánh` : 'Lá mở đầu',
        info: h('div', {}, pub.pot > 0 && h('div', { class: 'pot-pile' }, h('span', { 'aria-hidden': 'true' }, Array.from({ length: Math.min(8, pub.pot) }, () => h('i'))), h('b', {}, `Chồng phạt ${pub.pot} lá`)),
          !pub.piles && pub.mode !== 'allwild' && h('p', {}, 'Màu đang chơi: ', colorName(pub.color)),
          pub.mode === 'flip' && h('p', {}, pub.side === 'dark' ? 'Đang chơi mặt tối' : 'Đang chơi mặt sáng'),
          pub.drawBack && h('p', { class: 'muted' }, `Mặt sau lá đầu chồng rút: ${pub.drawBack.color ? COLOR_NAME[pub.drawBack.color] + ' ' : ''}${face(pub.drawBack)}`),
          h('p', { class: 'muted' }, `Chiều chơi: ${pub.dir === 1 ? 'xuôi, theo mũi tên' : 'ngược, theo mũi tên'}.`),
          pub.pending && h('p', { class: 'warn' }, `Đang dồn +${pub.pending.n}`)) }),
      spinBox(),
      pub.shown && h('div', { class: 'box' }, h('h2', {}, `Bài bị lộ của ${name(pub.shown.uid)}`), h('div', { class: 'hand small' }, pub.shown.cards.map((c) => cardEl(c)))),
      pub.extraRules.length > 0 && h('div', { class: 'box' }, h('h2', {}, 'Luật thêm'), h('ul', {}, pub.extraRules.map((r) => h('li', {}, r)))),
      seatsBar(pub.seats.map((u) => ({ name: name(u) + team(u), count: pub.counts[u] ?? 0, turn: u === pub.turn && pub.phase !== 'over', me: u === ctx.uid, out: !pub.active.includes(u),
        note: state(u) + (pub.rules.L11 || pub.mode === 'low' ? ` · ${pub.scores[u]} điểm` : ''),
        // F6: the back of everyone else's hand
        extra: pub.backs && u !== ctx.uid && pub.backs[u].length > 0 && h('div', { class: 'hand small' }, pub.backs[u].map((c, i) => cardEl({ ...c, id: 'b' + i }))) }))),
    ];
  }

  function render() {
    updateTimer();
    if (!pub || pub.phase === 'lobby') return renderLobby();
    const log = logBox(pub.lines.slice(-8).map((l) => h('li', {}, lineText(l))));
    if (pub.phase === 'over') {
      const series = pub.rules.L11 || pub.mode === 'low', champ = champions(pub);
      const won = pub.mode === 'low' && champ.length ? champ.includes(ctx.uid) : pub.team ? pub.team.includes(ctx.uid) : pub.winner === ctx.uid;
      const title = pub.team ? `${name(pub.team[0])} và ${name(pub.team[1])} thắng!` : `${name(pub.winner)} thắng ván này!`;
      return show(root,
        h('div', { class: 'card ' + (won ? 'win' : 'lose') }, h('h2', {}, title)),
        champ.length > 0 && h('p', { class: 'warn' }, pub.mode === 'low' ? `Có người tới ${LOW_END} điểm. ${champ.map(name).join(', ')} ít điểm nhất và thắng chung cuộc!` : `${champ.map(name).join(', ')} đã đủ 500 điểm và thắng chung cuộc!`),
        pub.mode === 'low' && h('div', { class: 'box' }, h('h2', {}, 'Điểm phạt'), [...pub.seats].sort((a, b) => pub.scores[a] - pub.scores[b]).map((u) => h('div', { class: 'row spread' }, h('strong', {}, name(u)), h('span', {}, `${pub.scores[u]} điểm`)))),
        ...table(),
        log,
        ctx.isHost && h('div', { class: 'row' },
          series && !champ.length && h('button', { class: 'primary', onclick: () => start(true) }, 'Ván tiếp, giữ điểm'),
          h('button', { onclick: backToLobby }, icon('home'), 'Về sảnh')));
    }
    if (!mine) return show(root, h('p', {}, 'Ván đang chạy, chờ ván sau nhé.'), ...table(), log);
    if (!mine.can.color) sel = sel.filter((id) => mine.hand.some((c) => c.id === id));
    if (!mine.piles?.[aimFor]) aimFor = null;
    const acts = actions(mine), row = acts.find((e) => e?.classList?.contains('act-row'));
    return show(root, ...table(), coach(hint(mine), pub.turn === ctx.uid || Object.values(mine.can).some(Boolean)), ...acts.filter((e) => e !== row), handBox(mine), row, partnerBox(mine), log);
  }

  const unsubs = [
    net.watch(`${base}/public`, (v) => { const old = pub; pub = parse(v); play(cardCues(old, pub, ctx.uid)); if (pub) announce(old, pub); tell(old, pub, (a, b) => (b.phase === 'over' ? [] : commonNews(a, b, ctx.uid, (u) => (u === ctx.uid ? 'Bạn' : name(u)), { mine: (p) => p.turn === ctx.uid, winners: () => [] }))); render(); }),
    net.watch(`${base}/private/${ctx.uid}`, (v) => { mine = parse(v); render(); }),
  ];
  if (ctx.isHost) {
    net.get(`${base}/hostState`).then((v) => { game ??= parse(v); });
    unsubs.push(net.watch(`${base}/inbox`, onInbox));
  }
  render();
  return { rerender: render, again: () => start(true), unmount: () => { clearInterval(tick); bots.stop(); unsubs.forEach((f) => f()); } };
}
