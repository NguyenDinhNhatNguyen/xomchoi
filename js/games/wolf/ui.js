// Ma sói screens. The host device runs the rules (engine.js) and is the only
// one that holds every role. Payloads are JSON strings so Firebase keeps
// nulls and empty arrays as they are.
import { now as roomNow } from '../../clock.js';
import * as net from '../../net.js';
import { h, show, toast, coach, logBox, callout } from '../../ui.js';
import { accessMap } from '../../chat.js';
import { play } from '../../fx.js';
import { wolfCues } from '../../cues.js';
import { feed, wolfNews } from '../../news.js';
import { ROLES } from './roles.js';
import { MIN, MAX, WILL_MAX, setWill, createGame, submit, advance, ready, privateFor, publicFor, bombTimeout, chatAccess, chatEpoch } from './engine.js';
import { suggest, total, chaosSet, blitzSet, mafiaSet } from './balance.js';
import { EVENTS, DEFAULT_EVENTS } from './events.js';
import * as ON from './onenight.js';
import * as VG from './village.js';
import { villageLobby, villageScreen, villageLine, villageLog, villageRole } from './village-ui.js';
import { restoreSetup } from './setup.js';
import { isBot, botControls, botRunner } from '../../bots.js';
import { botAct } from './bot.js';
import { speak, expose } from './mind.js';
import { pic } from '../../pics.js';
const CL = { submit, advance, ready, privateFor, publicFor, chatAccess, chatEpoch };
// Một đêm: vote auto-advances once everyone voted; the night only moves on the clock (M3).
const ONE = { ...ON, ready: (s) => s.phase === 'vote' && Object.keys(s.acts).length === s.seats.length };


const SECONDS = { night: 60, witch: 30, mayor: 60, discuss: 180, vote: 60, prompt: 30 };
const AUTO = ['night', 'witch', 'prompt']; // move on by itself once everyone has acted
const WIN = { village: 'Dân làng thắng!', wolf: 'Ma Sói thắng!', lovers: 'Cặp đôi thắng!', draw: 'Hòa, không ai thắng.', arsonist: 'Kẻ đốt người thắng!',
  piper: 'Người Thổi Sáo thắng!', killer: 'Sát nhân thắng!', vampire: 'Ma cà rồng thắng!', chupacabra: 'Chupacabra thắng!',
  whitewolf: 'Sói Trắng thắng!', bomber: 'Kẻ đặt pháo thắng!', goblin: 'Yêu tinh cướp chiến thắng!' };
const W1 = { village: 'Dân làng thắng!', wolf: 'Ma Sói thắng!', tanner: 'Chán đời thắng!', minion: 'Tay sai thắng!', none: 'Không ai thắng.' };
const MODES = [['classic', 'Cổ điển'], ['chaos', 'Hỗn loạn'], ['blitz', 'Chớp nhoáng'], ['mafia', 'Mafia'], ['town', 'Thị trấn bí ẩn'], ['village', 'Ngôi làng'], ['onenight', 'Một đêm']];
const MODE_INFO = {
  chaos: 'Máy chia vai ngẫu nhiên từ mọi vai. Không ai biết ván có những vai nào.',
  blitz: 'Ván nhanh cho 5-8 người: Ma Sói, Tiên Tri, Bảo Vệ, một vai Dân ngẫu nhiên, còn lại là Dân thường. Đêm 10 giây, thảo luận 2 phút, không bầu Thị trưởng.',
  town: 'Như Cổ điển, thêm di chúc. Mỗi người viết sẵn một tờ, chết thì cả làng đọc. Bầy Sói được xé di chúc của người bị cắn một lần.',
  mafia: 'Cho 6-15 người: Mafia, Trùm Mafia, Bác sĩ, Thám tử và Thị dân. Người chết được lật vai.',
};
const MODE_RANGE = { blitz: [5, 8], mafia: [6, 15], onenight: [ON.MIN, ON.MAX], village: [VG.MIN, VG.MAX] };
// Rule 21: the host picks these before the game. Mafia and Hỗn loạn use the classic ones.
const TIME_DEFAULT = { classic: { night: 60, discuss: 180, vote: 60, bomb: 30 }, blitz: { night: 10, discuss: 120, vote: 60, bomb: 30 }, onenight: { night: 15, day: 300, vote: 60 }, village: { night: 60, discuss: 180, vote: 60 } };
const TIME_CHOICES = { night: [10, 15, 20, 30, 45, 60, 90, 120], discuss: [60, 120, 180, 240, 300, 420, 600], day: [180, 300, 420, 600], vote: [30, 45, 60, 90, 120], bomb: [15, 20, 30, 45, 60] };
const TIME_LABEL = { night: 'Đêm', discuss: 'Thảo luận', day: 'Thảo luận', vote: 'Bỏ phiếu', bomb: 'Mỗi người giữ bom' };
const clock = (s) => (s < 60 ? `${s} giây` : s % 60 ? `${Math.floor(s / 60)} phút ${s % 60} giây` : `${s / 60} phút`);
const FAVOR = { wolf: 'Lợi cho Sói', village: 'Lợi cho Dân', none: 'Trung lập' };
const SIDES = [['village', 'Phe Dân'], ['wolf', 'Phe Sói'], ['solo', 'Phe riêng']];
// shortcut: Ti Hí masking happens on the client, a player reading devtools could see full names. Fine among friends.
const mask = (name, letters) => [...name].map((c, i) => (i < letters || c === ' ' ? c : '•')).join('');
const SAVE_KEY = 'choichung-wolf-setup'; // QT5
const HOUSE = [
  ['seerRole', 'Tiên Tri thấy đúng tên vai (mặc định chỉ thấy phe)', false],
  ['reveal', 'Lật vai khi chết', false],
  ['elderPenalty', 'Phạt khi làng treo cổ Già Làng', true],
  ['will', 'Di chúc: ai chết thì cả làng đọc di chúc của người đó, bầy Sói xé được một lần', false],
];
const parse = (v) => { try { return typeof v === 'string' ? JSON.parse(v) : null; } catch { return null; } };

// Pictures for the role cards and the village. Roles without one use their side's picture.
const SIDE_ART = { village: '🏡', wolf: '🐺', solo: '🎭' };
const SIDE_NAME = { village: 'Phe Dân', wolf: 'Phe Sói', solo: 'Phe riêng' };
const ROLE_ART = {
  villager: '👨‍🌾', wolf: '🐺', seer: '🔮', witch: '🧪', guard: '🛡️', hunter: '🏹', cupid: '💘', elder: '👴', idiot: '🤪', assassin: '🗡️',
  poisoner: '☠️', arsonist: '🔥', jailor: '🔒', avenger: '⚔️', exorcist: '📿', veteran: '🎖️', smith: '⚒️', apprentice: '🔭', aura: '✨',
  detective: '🕵️', observer: '👁️', watcher: '💂', tracker: '👣', fox: '🦊', insomniac: '🥱', tihi: '🙈', ghost: '👻', medium: '🕯️',
  cub: '🐶', cursed: '🧙', bigbad: '🐺', alpha: '🐺', sedative: '💤', minion: '🦹', wolfwitch: '🧙‍♀️', lone: '🌑', dream: '💭', mystic: '🔮',
  wise: '🦉', mute: '🤐', meteor: '☄️', whitewolf: '🤍', piper: '🪈', killer: '🔪', vampire: '🧛', chupacabra: '👹', fool: '🤡', bully: '👊',
  goblin: '👺', angel: '😇', contract: '📜', halfblood: '🌗', accursed: '🌘', wolfdog: '🐕', wildchild: '🧒', thief: '🦝', servant: '🙇',
  actor: '🎭', graverobber: '⚰️', doppel: '👥', scapegoat: '🐐', judge: '⚖️', prince: '🤴', pacifist: '🕊️', gatekeeper: '🚪', raven: '🐦‍⬛',
  trouble: '🌀', gunner: '🔫', martyr: '🕯️', blaster: '💣', silencer: '🤫', fog: '🌫️', grenadier: '🧨', priest: '⛪', tough: '💪', sick: '🤒',
  sleeper: '🛏️', reviver: '💫', knight: '🗡️', bear: '🐻', huntress: '🏹', drunk: '🍺', brother: '🤝', mafia: '🕴️', godfather: '🎩',
  doctor: '🩺', cop: '👮', townie: '🧑',
};

export function mount(root, ctx) {
  const base = `rooms/${ctx.code}`;
  let gmPeek = false; // QT3: the moderator's view of every role stays covered until tapped
  let pub = null, mine = null, game = null, peek = false, pairSel = [], witchAct = { heal: false, poison: null }, guess = null, peekTimer = null;
  let extraVotes = {}, myExtra = null, voice = null;
  // CH8: remind everyone on Discord to mute at night and unmute at dawn.
  const isNight = (p) => ['night', 'witch'].includes(p?.phase);
  function micHint(old, now) {
    if (!voice || !now || isNight(old) === isNight(now)) return; // no old state = the first night of a new game
    callout('', isNight(now) ? 'Đêm xuống: tắt mic Discord' : 'Trời sáng: mở mic Discord', isNight(now) ? 'bad' : 'good');
  }
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { /* bad save: start from defaults */ }
  const setup = restoreSetup(saved, { oneDeck: {}, villageOn: { ...VG.DEFAULT_ON }, times: {}, mode: 'classic', counts: {}, opts: Object.fromEntries(HOUSE.map(([k, , d]) => [k, d])), eventsOn: false, events: [...DEFAULT_EVENTS], chance: 0.5 },
    { roles: ROLES, oneRoles: ON.ONE_ROLES, villageRoles: Object.keys(VG.DEFAULT_ON), events: EVENTS, house: HOUSE.map(([k]) => k), modes: MODES.map(([k]) => k), times: TIME_CHOICES });
  const saveSetup = () => { if (ctx.isHost) try { localStorage.setItem(SAVE_KEY, JSON.stringify(setup)); } catch { /* storage full or blocked: choices just are not kept */ } };
  root.addEventListener('change', saveSetup); // checkboxes that change setup without a redraw
  // Phase length, shortened by the mode and by some event cards (K2, Xử nhanh, Gà gáy sớm).
  const E = () => ({ onenight: ONE, village: VG }[game?.mode] ?? CL);
  const secondsFor = (g) => {
    const t = g.times;
    if (g.mode) return t[g.phase];
    if (g.phase === 'night') return g.ev.rooster === g.n ? Math.min(10, t.night) : t.night;
    if (g.phase === 'discuss') return g.ev.quick === g.n ? Math.min(60, t.discuss) : t.discuss;
    if (g.phase === 'vote') return t.vote;
    return SECONDS[g.phase];
  };
  const timesFor = (m) => (setup.times[m] ??= { ...(TIME_DEFAULT[m] || TIME_DEFAULT.classic) });
  const tell = feed(callout);
  const name = (u) => ctx.players()[u]?.name ?? '???';
  const onlineSeats = () => Object.entries(ctx.players()).filter(([, p]) => p.online)
    .sort((a, b) => a[1].joinedAt - b[1].joinedAt).map(([u]) => u);
  const seatList = () => onlineSeats().filter((u) => !(setup.gm && u === ctx.uid)); // QT1
  const timer = h('span', { class: 'muted' });
  const updateTimer = () => {
    const left = pub?.endsAt ? Math.max(0, Math.round((pub.endsAt - roomNow()) / 1000)) : null;
    timer.textContent = left == null ? '' : `Còn ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  };
  // Watches start at the end of mount: in local test mode they call render() at once.
  const unsubs = [() => root.removeEventListener('change', saveSetup)];
  const tick = setInterval(() => {
    updateTimer();
    if (ctx.isHost && game?.mode === 'onenight' && game.phase === 'night' && roomNow() > game.endsAt) next();
    else if (ctx.isHost && game?.phase === 'discuss' && game.bombEndsAt && roomNow() > game.bombEndsAt) { game = bombTimeout(game); publish(); }
    else if (mine?.action?.kind === 'pass') render(); // keep the bomb countdown moving
  }, 1000);

  // ---------- host ----------
  // Thợ pháo: game.times.bomb seconds for each holder, the host's clock decides.
  // A prompt in the middle of the discussion pauses both clocks; they resume with the time that was left.
  let bombHolder = null, prevPhase = null, pausedAt = 0, discussEnds = null;
  async function publish() {
    const now = roomNow();
    // Rule 22: more than half of the living ask for more time, once a day.
    const talk = game.phase === (game.mode === 'onenight' ? 'day' : 'discuss');
    const key = `${game.round}:${game.n ?? 0}`;
    const living = game.seats.filter((u) => game.mode === 'onenight' || game.players[u].alive);
    const asked = talk ? living.filter((u) => extraVotes[u] === key).length : 0;
    if (talk && game.extraUsed !== key && asked * 2 > living.length) { game.extraUsed = key; game.endsAt += 60000; }
    if (game.phase === 'prompt' && prevPhase === 'discuss') { pausedAt = now; game.endsAt = now + SECONDS.prompt * 1000; }
    if (game.phase === 'discuss' && prevPhase === 'prompt' && pausedAt) {
      const d = now - pausedAt;
      pausedAt = 0;
      game.endsAt = discussEnds + d;
      if (game.bombEndsAt) game.bombEndsAt += d;
    }
    prevPhase = game.phase;
    const bh = ['discuss', 'prompt'].includes(game.phase) && game.bomb ? game.bomb.holder ?? null : null;
    if (bh !== bombHolder) { bombHolder = bh; game.bombEndsAt = bh ? now + game.times.bomb * 1000 : null; }
    if (game.phase === 'discuss') discussEnds = game.endsAt;
    const seats = game.seats;
    await net.set(`${base}/hostState`, JSON.stringify(game));
    const epoch = E().chatEpoch(game); // CH15: wipe every channel at each night/day switch
    if (epoch && epoch !== await net.get(`${base}/meta/chatEpoch`)) { await net.remove(`${base}/chat`); await net.set(`${base}/meta/chatEpoch`, epoch); }
    const ca = E().chatAccess(game);
    if (!seats.includes(ctx.uid) && ca.all.length) ca.all = [...ca.all, ctx.uid]; // QT4
    await net.set(`${base}/chatAccess`, accessMap(ca)); // CH2-CH6, CH9-CH12
    await net.set(`${base}/chatRole`, ca.roles ?? null);
    await net.set(`${base}/private`, Object.fromEntries(seats.map((u) =>
      [u, JSON.stringify({ ...E().privateFor(game, u), step: game.step, round: game.round })])));
    await net.set(`${base}/public`, JSON.stringify({ ...E().publicFor(game), round: game.round, roleSet: game.roleSet, mode: game.mode ?? game.opts.mode, endsAt: game.endsAt, bombEndsAt: game.bombEndsAt ?? null, bombSec: game.times.bomb ?? null, talk: game.talk ?? [],
      extra: talk ? { key, asked, need: Math.floor(living.length / 2) + 1, used: game.extraUsed === key } : null }));
    bots.poke();
  }

  async function start() {
    gmPeek = false; // QT3: every new game starts with the roles covered
    const seats = seatList();
    const m = setup.mode;
    const [lo, hi] = MODE_RANGE[m] || [MIN, MAX];
    if (seats.length < lo || seats.length > hi) return toast(`Cần ${lo}-${hi} người`);
    if (m === 'onenight') {
      const deck = Object.entries(setup.oneDeck).flatMap(([r, c]) => Array(c).fill(r));
      try { game = ON.createOneNight({ seats, roles: deck }); } catch (e) { return toast(e.message); }
      Object.assign(game, { mode: 'onenight', times: { ...timesFor('onenight') }, round: (pub?.round || 0) + 1, roleSet: setup.oneDeck });
      game.endsAt = roomNow() + secondsFor(game) * 1000;
      await net.remove(`${base}/inbox`);
      await net.remove(`${base}/extra`);
      return publish();
    }
    if (m === 'village') {
      try { game = VG.createVillage({ seats, on: setup.villageOn }); } catch (e) { return toast(e.message); }
      Object.assign(game, { times: { ...timesFor(m) }, round: (pub?.round || 0) + 1, roleSet: game.roleList.reduce((c, r) => ({ ...c, [r]: (c[r] || 0) + 1 }), {}) });
      game.endsAt = roomNow() + secondsFor(game) * 1000;
      await net.remove(`${base}/inbox`);
      await net.remove(`${base}/extra`);
      return publish();
    }
    const roles = m === 'chaos' ? chaosSet(seats.length) : m === 'blitz' ? blitzSet(seats.length) : m === 'mafia' ? mafiaSet(seats.length)
      : Object.entries(setup.counts).flatMap(([r, n]) => Array(n).fill(r));
    if (roles.length !== seats.length) return toast(`Đang có ${seats.length} người nhưng chọn ${roles.length} vai`);
    const opts = { ...setup.opts, mode: m, events: setup.eventsOn ? setup.events : [], eventChance: setup.chance };
    try {
      game = createGame({ seats, roles, opts });
    } catch (e) { return toast(e.message); }
    game.round = (pub?.round || 0) + 1;
    game.times = { ...timesFor(m) };
    game.roleSet = m === 'chaos' ? null : roles.reduce((c, r) => ({ ...c, [r]: (c[r] || 0) + 1 }), {}); // H1: chaos keeps the set secret
    game.endsAt = roomNow() + secondsFor(game) * 1000;
    await net.remove(`${base}/inbox`);
    await net.remove(`${base}/extra`);
    await publish();
  }

  async function next() {
    game = E().advance(game);
    game.talk = expose(game.talk ?? [], game.lines);
    game.endsAt = secondsFor(game) ? roomNow() + secondsFor(game) * 1000 : null;
    if (game.phase === 'over') {
      // C7: anonymous stats, no names or ids.
      net.set(`stats/${Date.now()}${Math.random().toString(36).slice(2, 6)}`,
        { mode: game.mode ?? game.opts.mode, roles: game.roleSet ?? game.roleList, winner: game.winner, players: game.seats.length }).catch(() => {});
    }
    await publish();
  }

  // Bots act one at a time, like people thinking; the host moves on as it does for people.
  const bots = botRunner(async () => {
    if (!ctx.isHost || !game || game.phase === 'over') return;
    const u = game.seats.find((x) => isBot(x) && !(x in game.acts) && E().privateFor(game, x)?.action);
    if (!u) return chatter();
    const act = botAct(E().privateFor(game, u), u, Math.random, { talk: game.talk, level: ctx.players()[u]?.level });
    try { game = E().submit(game, u, act); } catch { try { game = E().submit(game, u, {}); } catch { return; } }
    if ((AUTO.includes(game.phase) || game.mode) && E().ready(game)) return next(); // game.mode: Một đêm, Ngôi làng
    await publish();
  });

  // BT4-BT5: by day the bots speak up one at a time.
  const isTalk = () => game.phase === (game.mode === 'onenight' ? 'day' : 'discuss');
  const talkKey = () => `${game.round}:${game.n ?? 0}`;
  const canTalk = (u) => game.seats.includes(u) && (game.mode === 'onenight' || game.players[u].alive) && !game.lines.slice(Math.max(0, game.lines.findLastIndex((l) => l.t === 'morning'))).some((l) => l.t === 'muted' && l.uid === u);
  const claim = (u, c) => { game = { ...game, talk: [...(game.talk ?? []).filter((x) => x.u !== u || x.k !== talkKey()), { u, target: c.target, sure: !!c.sure, k: talkKey() }] }; };
  async function chatter() {
    if (!isTalk()) return;
    if (game.spoke?.key !== talkKey()) game.spoke = { key: talkKey(), list: [] };
    const b = game.seats.find((x) => isBot(x) && canTalk(x) && !game.spoke.list.includes(x));
    if (!b) return;
    game.spoke.list.push(b);
    const c = speak(E().privateFor(game, b), b, game.seats.filter((x) => game.mode === 'onenight' || game.players[x].alive), { talk: game.talk, level: ctx.players()[b]?.level });
    if (!c) return bots.poke();
    claim(b, c);
    await publish();
  }

  async function onInbox(inbox) {
    if (!game || !inbox || game.phase === 'over') return;
    const heard = Object.entries(inbox).map(([u, raw]) => [u, parse(raw)]).filter(([u, m]) => m?.round === game.round && m.say?.key === talkKey() && isTalk() && canTalk(u) && m.say.target !== u && game.seats.includes(m.say.target)
      && !(game.talk ?? []).some((c) => c.u === u && c.k === talkKey() && c.target === m.say.target && c.sure === !!m.say.sure));
    for (const [u, m] of heard) claim(u, m.say);
    if (heard.length) await publish();
    let g = game;
    for (const [u, raw] of Object.entries(inbox)) {
      const m = parse(raw);
      if (m?.round === g.round && m.will != null && g.opts) g = setWill(g, u, m.will); // TT1: not tied to a step
      if (!m?.act || m.round !== g.round || m.step !== g.step) continue;
      if (JSON.stringify(g.acts[u]) === JSON.stringify(m.act)) continue;
      try { g = E().submit(g, u, m.act); } catch { /* stale or not allowed */ }
    }
    if (g === game) return;
    game = g;
    if ((AUTO.includes(game.phase) || game.mode) && E().ready(game)) return next(); // game.mode: Một đêm, Ngôi làng
    await publish();
  }

  const backToLobby = () => net.set(`${base}/public`, JSON.stringify({ phase: 'lobby', round: pub?.round || 0 }));

  // ---------- player ----------
  const timeBox = (m) => h('div', { class: 'box times' }, h('h2', {}, 'Thời gian'),
    Object.entries(timesFor(m)).map(([k, v]) => h('label', {}, m === 'onenight' && k === 'night' ? 'Mỗi lượt đêm' : TIME_LABEL[k],
      h('select', { onchange: (e) => { timesFor(m)[k] = Number(e.target.value); } },
        TIME_CHOICES[k].map((s) => h('option', { value: s, selected: s === v }, clock(s)))))));
  // BT5: what people and bots said today, and a way to say it that bots understand.
  let sayTo = null;
  function talkBox() {
    const key = pub?.extra?.key ?? pub?.talk?.at(-1)?.k, list = (pub?.talk ?? []).filter((c) => c.k === key);
    const living = pub?.alive ?? pub?.seats ?? [], can = pub?.extra && mine && living.includes(ctx.uid), others = living.filter((u) => u !== ctx.uid);
    if (!can && (!list.length || !['discuss', 'day', 'vote', 'prompt'].includes(pub.phase))) return null;
    if (!others.includes(sayTo)) sayTo = others[0];
    const say = (sure) => net.set(`${base}/inbox/${ctx.uid}`, JSON.stringify({ round: mine.round, say: { key, target: sayTo, sure }, ...(pub.will && { will: willText.value }) }));
    return h('div', { class: 'box' }, h('h2', {}, 'Nói với cả làng'),
      list.length > 0 && h('ul', {}, list.map((c) => h('li', {}, h('b', {}, `${name(c.u)}: `), c.sure ? `Tôi biết chắc ${name(c.target)} là Sói.` : `Tôi nghi ${name(c.target)}.`))),
      can && h('label', {}, 'Nói về', h('select', { onchange: (e) => { sayTo = e.target.value; } }, others.map((u) => h('option', { value: u, selected: u === sayTo }, name(u))))),
      can && h('div', { class: 'row' }, h('button', { onclick: () => say(false) }, 'Tôi nghi người này'), h('button', { onclick: () => say(true) }, 'Tôi biết chắc là Sói')));
  }
  const extraBtn = () => h('div', {}, talkBox(), moreTime());
  const moreTime = () => {
    const x = pub?.extra;
    const living = pub?.alive ?? pub?.seats ?? [];
    if (!x || !living.includes(ctx.uid)) return null;
    if (x.used) return h('p', { class: 'muted' }, 'Cả làng đã xin thêm 1 phút hôm nay.');
    const done = myExtra === x.key;
    return h('button', { 'aria-pressed': String(done), disabled: done, onclick: () => { myExtra = x.key; net.set(`${base}/extra/${ctx.uid}`, x.key); render(); } },
      `${done ? 'Đã xin thêm giờ' : 'Xin thêm giờ'} (${x.asked}/${x.need})`);
  };

  // One inbox slot per player: the will goes along with every move, so neither overwrites the other.
  const send = (act) => net.set(`${base}/inbox/${ctx.uid}`, JSON.stringify({ round: mine.round, step: mine.step, act, ...(pub.will && { will: willText.value }) }));
  const willText = h('textarea', { rows: 4, maxlength: WILL_MAX, placeholder: 'Ví dụ: Tôi là Tiên Tri. Đêm 1 soi Lan, là Sói.', 'aria-label': 'Di chúc của bạn' });
  let willRound = null, willOpen = false;
  function willBox() {
    if (!pub.will || !mine.alive || mine.will == null) return null;
    if (willRound !== mine.round) { willRound = mine.round; willText.value = mine.will; }
    const saved = willText.value.trim() === mine.will;
    const note = h('small', { class: 'muted' }, !mine.will ? 'Chưa có di chúc.' : saved ? 'Đã lưu. Sửa lúc nào cũng được.' : 'Có chỗ sửa chưa lưu.');
    willText.oninput = () => { note.textContent = 'Có chỗ sửa chưa lưu.'; };
    const typing = document.activeElement === willText;
    queueMicrotask(() => { if (typing && willText.isConnected) willText.focus(); }); // redrawing must not close the phone's keyboard
    return h('details', { class: 'box will-box', open: willOpen, ontoggle: (e) => { willOpen = e.target.open; } }, h('summary', {}, 'Di chúc của bạn'),
      h('p', { class: 'muted' }, 'Chỉ bạn thấy. Khi bạn chết thì cả làng đọc được.'), willText,
      h('div', { class: 'row spread' }, note, h('button', { onclick: () => { send(mine.mine ?? null); toast('Đã lưu di chúc'); } }, 'Lưu di chúc')));
  }
  // The wills read out since this morning.
  function willsToday() {
    const from = pub.lines.findLastIndex((l) => l.t === 'morning'), list = pub.lines.slice(from + 1).filter((l) => l.t === 'will');
    return list.length > 0 && h('div', { class: 'wills' }, list.map((l) => h('div', { class: 'will-paper' + (l.torn ? ' torn' : '') }, h('strong', {}, `Di chúc của ${name(l.uid)}`), h('p', {}, l.torn ? 'Di chúc đã bị xé.' : l.text || 'Không để lại lời nào.'))));
  }

  function renderLobby() {
    const n = seatList().length;
    const intro = h('ul', { class: 'muted intro' }, h('li', {}, 'Mỗi người nhận một vai bí mật.'), h('li', {}, 'Đêm xuống, Ma Sói chọn người để cắn. Các vai đặc biệt dùng năng lực.'), h('li', {}, 'Ban ngày cả làng thảo luận rồi treo cổ người bị nghi là Sói.'));
    saveSetup();
    if (!ctx.isHost) return show(root, intro, h('p', {}, `Đang có ${n} người.`), h('p', { class: 'muted' }, 'Chờ chủ phòng chọn vai...'));
    const m = setup.mode;
    const gmBox = h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!setup.gm, onchange: (e) => { setup.gm = e.target.checked; render(); } }), 'Chủ phòng chỉ làm quản trò, không nhận vai');
    const modeBar = h('div', {}, h('div', { class: 'choices', role: 'group', 'aria-label': 'Chế độ chơi' }, MODES.map(([k, label]) =>
      h('button', { class: 'choice', 'aria-pressed': String(m === k), onclick: () => { setup.mode = k; render(); } }, label))), gmBox);
    const ticked = setup.events;
    const favorCount = (f) => ticked.filter((k) => EVENTS[k].favor === f).length;
    const toggleEv = (k, on) => { setup.events = on ? [...ticked, k] : ticked.filter((x) => x !== k); render(); };
    const eventBox = !['blitz', 'mafia'].includes(m) && h('div', { class: 'box' }, h('h2', {}, 'Lá sự kiện'),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: setup.eventsOn, onchange: (e) => { setup.eventsOn = e.target.checked; render(); } }),
        'Bật lá sự kiện: mỗi sáng từ ngày thứ hai có thể rút một lá'),
      setup.eventsOn && [
        h('div', { class: 'choices', role: 'group', 'aria-label': 'Khả năng rút lá' }, [[0.25, '25%'], [0.5, '50%'], [1, '100%']].map(([v, label]) =>
          h('button', { class: 'choice', 'aria-pressed': String(setup.chance === v), onclick: () => { setup.chance = v; render(); } }, `Rút ${label}`))),
        Object.entries(FAVOR).map(([f, label]) => [h('h3', {}, label),
          Object.entries(EVENTS).filter(([, e]) => e.favor === f).map(([k, e]) => h('label', { class: 'check' },
            h('input', { type: 'checkbox', checked: ticked.includes(k), onchange: (ev) => toggleEv(k, ev.target.checked) }),
            h('span', {}, h('strong', {}, e.name), ` - ${e.desc}`)))]),
        favorCount('wolf') !== favorCount('village') && h('p', { class: 'warn' },
          `E8: Đang có ${favorCount('wolf')} lá lợi cho Sói và ${favorCount('village')} lá lợi cho Dân.`),
      ]);
    const houseBox = h('div', { class: 'box' }, h('h2', {}, 'Luật nhà'), HOUSE.filter(([k]) => (m === 'mafia' ? ['seerRole', 'will'].includes(k) : m !== 'town' || !['will', 'reveal'].includes(k))).map(([k, label]) =>
      h('label', { class: 'check' },
        h('input', { type: 'checkbox', checked: setup.opts[k], onchange: (e) => { setup.opts[k] = e.target.checked; } }), label)));
    if (m === 'onenight') return renderOneLobby(n, intro, modeBar);
    if (m === 'village') return villageLobby(root, ctx, { n, intro: null, modeBar, timeBox: timeBox(m), setup, start, render });
    if (!['classic', 'town'].includes(m)) {
      const [lo, hi] = MODE_RANGE[m] || [MIN, MAX];
      return show(root, intro, modeBar, timeBox(m), botControls(ctx), h('p', {}, MODE_INFO[m]),
        h('p', { class: n < lo || n > hi ? 'warn' : '' }, `Đang có ${n} người. Chế độ này cần ${lo}-${hi} người. Máy tự chia vai khi bắt đầu.`),
        eventBox, houseBox,
        h('button', { class: 'primary', onclick: start, disabled: n < lo || n > hi }, 'Bắt đầu'));
    }
    const roles = Object.entries(setup.counts).flatMap(([r, c]) => Array(c).fill(r));
    const set = (r, c) => { setup.counts[r] = Math.max(0, Math.min(ROLES[r].max, c)); render(); };
    const pts = total(roles);
    return show(root, intro, modeBar, timeBox(m), botControls(ctx), m === 'town' && h('p', {}, MODE_INFO.town),
      h('p', {}, `Đang có ${n} người, đã chọn ${roles.length} vai.`),
      h('button', { onclick: () => { setup.counts = {}; for (const r of suggest(Math.max(n, MIN), { noPlain: setup.noPlain })) setup.counts[r] = (setup.counts[r] || 0) + 1; render(); } },
        'Gợi ý bộ vai theo số người'),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!setup.noPlain, onchange: (e) => { setup.noPlain = e.target.checked; } }), 'Ai cũng có chức năng (gợi ý không có Dân thường)'),
      h('div', {}, SIDES.map(([sd, label]) =>h('div', { class: 'box' }, h('h2', {}, label), Object.entries(ROLES).filter(([, x]) => x.side === sd && !x.mode).map(([r, x]) => {
        const c = setup.counts[r] || 0;
        return h('div', { class: 'role-row' },
          h('div', {}, h('strong', {}, x.name), h('small', { class: 'muted' }, ` ${x.pts > 0 ? '+' : ''}${x.pts}`)),
          h('div', { class: 'row' },
            h('button', { 'aria-label': `Bớt ${x.name}`, onclick: () => set(r, c - 1), disabled: !c }, '−'),
            h('span', { class: 'count' }, c),
            h('button', { 'aria-label': `Thêm ${x.name}`, onclick: () => set(r, c + 1), disabled: c >= x.max }, '+')));
      })))),
      ['watcher', 'tracker', 'medium'].every((r) => setup.counts[r]) && h('p', { class: 'warn' }, 'C4: Không nên bật chung Lính canh, Kẻ theo dõi và Thầy đồng.'),
      roles.filter((r) => ROLES[r].killer).length > 1 && h('p', { class: 'warn' }, 'C3: Không nên có hai vai giết người phe riêng.'),
      h('p', { class: pts < -2 || pts > 2 ? 'warn' : 'muted' }, `Tổng điểm cân bằng: ${pts > 0 ? '+' : ''}${pts}. Nên nằm trong khoảng -2 đến +2.`),
      eventBox, houseBox,
      h('button', { class: 'primary', onclick: start, disabled: roles.length !== n || n < MIN || !roles.some((r) => ROLES[r].side === 'wolf') }, 'Bắt đầu'));
  }

  // ---------- Một đêm ----------
  function renderOneLobby(n, intro, modeBar) {
    const deck = Object.entries(setup.oneDeck).flatMap(([r, c]) => Array(c).fill(r));
    const set = (r, c) => { setup.oneDeck[r] = Math.max(0, Math.min(['wolf', 'villager', 'mason'].includes(r) ? 3 : 1, c)); render(); };
    return show(root, intro, modeBar, timeBox('onenight'), botControls(ctx),
      h('ul', { class: 'intro' }, h('li', {}, 'Mỗi người một lá, 3 lá úp giữa bàn.'), h('li', {}, 'Chỉ có một đêm, các vai xem hoặc đổi bài.'), h('li', {}, 'Sáng ra thảo luận rồi bỏ phiếu một lần.'), h('li', {}, 'Phe của bạn là lá đang trước mặt lúc trời sáng.')),
      h('p', { class: n < ON.MIN || n > ON.MAX ? 'warn' : '' }, `Đang có ${n} người, cần ${ON.MIN}-${ON.MAX}. Bộ bài cần ${n + 3} lá, đã chọn ${deck.length}.`),
      h('button', { onclick: () => { setup.oneDeck = {}; for (const r of ON.suggestSet(Math.min(ON.MAX, Math.max(n, ON.MIN)))) setup.oneDeck[r] = (setup.oneDeck[r] || 0) + 1; render(); } }, 'Gợi ý bộ bài theo số người'),
      h('div', { class: 'box' }, Object.entries(ON.ONE_ROLES).map(([r, x]) => {
        const c = setup.oneDeck[r] || 0;
        return h('div', { class: 'role-row' }, h('div', {}, h('strong', {}, x.name), h('small', { class: 'muted' }, ' ' + x.desc)),
          h('div', { class: 'row' },
            h('button', { 'aria-label': `Bớt ${x.name}`, onclick: () => set(r, c - 1), disabled: !c }, '−'),
            h('span', { class: 'count' }, c),
            h('button', { 'aria-label': `Thêm ${x.name}`, onclick: () => set(r, c + 1) }, '+')));
      })),
      h('button', { class: 'primary', onclick: start, disabled: deck.length !== n + 3 || n < ON.MIN || n > ON.MAX }, 'Bắt đầu'));
  }

  function oneNote(x) {
    const card = (r) => ON.ONE_ROLES[r].name;
    if (x.t === 'wolves') return 'Ma Sói: ' + x.all.map(name).join(', ') + '.';
    if (x.t === 'masons') return 'Anh em kết nghĩa: ' + x.all.map(name).join(', ') + '.';
    if (x.t === 'card') return x.target === ctx.uid ? `Lá trước mặt bạn là ${card(x.role)}.` : `Lá của ${name(x.target)} là ${card(x.role)}.`;
    if (x.t === 'center') return 'Giữa bàn: ' + x.cards.map(([i, r]) => `lá ${i + 1} là ${card(r)}`).join(', ') + '.';
    return '';
  }

  function oneAction(a) {
    const cur = mine.mine || {};
    const pickBtns = (opts) => h('div', { class: 'choices' }, opts.map((u) =>
      h('button', { class: 'choice', 'aria-pressed': String(cur.target === u), onclick: () => send({ target: u }) }, name(u))));
    const centerBtns = (onPick, isOn) => h('div', { class: 'choices' }, [0, 1, 2].map((i) =>
      h('button', { class: 'choice', 'aria-pressed': String(isOn(i)), onclick: () => onPick(i) }, `Lá giữa ${i + 1}`)));
    const T = { copy: 'Sao chép bài của ai?', seer: 'Xem bài một người', robber: 'Đổi bài với ai?', revealer: 'Lật bài của ai?', vote: 'Bầu ai?',
      targets: 'Đổi bài của hai người', index: 'Chọn một lá giữa bàn' };
    if (a.kind === 'index') return h('div', { class: 'box' }, h('h2', {}, T.index), centerBtns((i) => send({ index: i }), (i) => cur.index === i));
    if (a.kind === 'targets') {
      const toggle = (u) => { pairSel = pairSel.includes(u) ? pairSel.filter((v) => v !== u) : [...pairSel, u].slice(-2); render(); };
      return h('div', { class: 'box' }, h('h2', {}, T.targets),
        h('div', { class: 'choices' }, a.options.map((u) => h('button', { class: 'choice', 'aria-pressed': String(pairSel.includes(u)), onclick: () => toggle(u) }, name(u)))),
        h('button', { class: 'primary', disabled: pairSel.length !== 2, onclick: () => send({ targets: pairSel }) }, 'Đổi'));
    }
    return h('div', { class: 'box' }, h('h2', {}, T[a.kind]), pickBtns(a.options),
      a.kind === 'seer' && [h('p', { class: 'muted' }, 'Hoặc xem hai lá giữa bàn:'),
        centerBtns((i) => { pairSel = pairSel.includes(i) ? pairSel.filter((v) => v !== i) : [...pairSel, i].slice(-2); if (pairSel.length === 2) send({ center: pairSel }); else render(); }, (i) => pairSel.includes(i))],
      a.kind === 'vote' && h('button', { class: 'choice', 'aria-pressed': String(mine.mine != null && !cur.target), onclick: () => send({}) }, 'Không bầu ai'));
  }

  // QT2-QT3: what the host sees when not playing.
  function gmBox(roleOf) {
    return h('div', { class: 'box' }, h('h2', {}, 'Bạn đang làm quản trò'),
      h('button', { onclick: () => { gmPeek = !gmPeek; render(); } }, gmPeek ? 'Che vai lại' : 'Xem vai mọi người'),
      gmPeek && game && h('ul', { class: 'people' }, game.seats.map((u) => h('li', {}, `${name(u)}: ${roleOf(u)}`))));
  }

  function renderOne() {
    const card = (r) => ON.ONE_ROLES[r].name;
    const turnName = pub.turn === 'doppel2' ? 'Kẻ song trùng làm theo vai mới' : pub.turn && card(pub.turn);
    const title = pub.phase === 'night' ? `Đêm - lượt ${turnName}` : pub.phase === 'day' ? 'Trời sáng: thảo luận' : pub.phase === 'vote' ? 'Bỏ phiếu' : 'Hết ván';
    const log = logBox(pub.lines.map((l) => h('li', {},
      l.t === 'revealed' ? `Kẻ tiết lộ lật bài: ${name(l.uid)} là ${card(l.role)}.` : l.t === 'died' ? `${name(l.uid)} bị treo cổ.` : l.t === 'noLynch' ? 'Không ai bị treo cổ.' : '')));
    if (pub.phase === 'over') {
      const iWon = pub.won?.includes(ctx.uid);
      return show(root,
        h('div', { class: 'card ' + (iWon ? 'win' : 'lose') }, h('h2', {}, W1[pub.winner])),
        pub.won?.length > 0 && h('p', {}, 'Người thắng: ' + pub.won.map(name).join(', ')),
        h('h3', {}, 'Bài cuối ván'),
        h('ul', { class: 'people' }, pub.seats.map((u) => h('li', { class: pub.dead.includes(u) ? 'dead' : '' },
          `${name(u)}: ${card(pub.cards[u])}`, pub.start[u] !== pub.cards[u] ? ` (lúc đầu là ${card(pub.start[u])})` : '',
          pub.votes[u] ? `, bầu ${name(pub.votes[u])}` : ''))),
        h('p', {}, 'Giữa bàn: ' + pub.center.map(card).join(', ')),
        log,
        ctx.isHost && h('button', { class: 'primary', onclick: backToLobby }, 'Ván mới'));
    }
    if (ctx.isHost && !pub.seats.includes(ctx.uid)) return show(root, h('div', { class: 'row spread' }, h('h2', {}, title), timer),
      gmBox((u) => `${card(game.cards[u])}${game.start[u] !== game.cards[u] ? ` (lúc đầu là ${card(game.start[u])})` : ''}`),
      pub.phase !== 'night' && h('button', { class: 'primary', onclick: next }, pub.phase === 'day' ? 'Mở bỏ phiếu' : 'Kết thúc bỏ phiếu'), log);
    if (!pub.seats.includes(ctx.uid) || !mine) return show(root, h('p', {}, 'Ván đang chạy, chờ ván sau nhé.'), h('h2', {}, title), log);
    return show(root,
      h('div', { class: 'row spread' }, h('h2', {}, title), timer),
      h('button', { class: 'card role', onclick: () => { peek = !peek; render(); } },
        peek ? [h('strong', {}, 'Lá bạn nhận lúc đầu: ' + card(mine.role)), h('small', {}, ON.ONE_ROLES[mine.role].desc), h('small', {}, 'Lá có thể đã bị đổi trong đêm.')] : 'Chạm để xem lá của bạn'),
      mine.notes.length > 0 && h('div', { class: 'box' }, h('h2', {}, 'Bạn biết'), h('ul', {}, mine.notes.map((x) => h('li', {}, oneNote(x))))),
      mine.action ? oneAction(mine.action) : pub.phase === 'night' && h('p', { class: 'muted' }, 'Nhắm mắt chờ đến lượt của bạn...'),
      pub.phase === 'day' && extraBtn(),
      pub.phase === 'vote' && h('p', { class: 'muted' }, `Đã bầu ${pub.acted}/${pub.needed}.`),
      ctx.isHost && pub.phase !== 'night' && h('button', { class: 'primary', onclick: next }, pub.phase === 'day' ? 'Mở bỏ phiếu' : 'Kết thúc bỏ phiếu'),
      log);
  }

  // The role card: face down until tapped, then a picture, the side colour, the name and what the role does.
  function roleCard() {
    const r = ROLES[mine.role];
    return h('button', { class: `role-card ${peek ? 'up side-' + r.side : 'down'}`, 'aria-pressed': String(peek), 'aria-label': peek ? `Vai của bạn: ${r.name}. Chạm để úp lại` : 'Chạm để xem vai của bạn', onclick: () => { peek = !peek; render(); } },
      peek
        ? [h('span', { class: 'role-art', 'aria-hidden': 'true' }, pic(ROLE_ART[mine.role] ?? SIDE_ART[r.side])),
          h('span', { class: 'role-side' }, SIDE_NAME[r.side]), h('strong', {}, r.name), h('small', {}, r.desc),
          mine.pack && h('small', { class: 'role-pack' }, 'Bầy Sói: ' + mine.pack.map(name).join(', '))]
        : [h('span', { class: 'role-art', 'aria-hidden': 'true' }, pic('🌕')), h('strong', {}, 'Vai của bạn'), h('small', {}, 'Chạm để lật xem. Che màn hình khỏi người bên cạnh.')]);
  }
  // What this player should do now, in one sentence.
  function wolfHint(a) {
    if (!mine.alive) return 'Bạn đã chết. Đừng nói gì nữa, chỉ xem tiếp nhé.';
    if (a) return 'Tới lượt bạn: làm theo khung bên dưới, rồi chờ người khác.';
    if (mine.jailed && pub.phase === 'night') return 'Bạn đang bị giam đêm nay: không bị giết, không dùng năng lực.';
    if (pub.phase === 'night' || pub.phase === 'witch') return 'Trời tối. Úp điện thoại xuống, chờ sáng...';
    if (pub.phase === 'discuss') return ctx.isHost ? 'Cả làng thảo luận xem ai là Sói. Xong thì bấm "Mở bỏ phiếu".' : 'Cả làng thảo luận xem ai là Sói.';
    if (pub.phase === 'vote' || pub.phase === 'mayor') return 'Bạn đã bầu xong. Chờ mọi người.';
    return '';
  }

  function noteText(n) {
    if (n.t === 'seer') return `${name(n.target)} ${n.wolf ? 'LÀ Sói' : 'không phải Sói'}${n.role ? ` (${ROLES[n.role].name})` : ''}.`;
    if (n.t === 'lover') return `Bạn được ghép đôi với ${name(n.with)}. ` +
      (n.third ? 'Hai bạn khác phe nên thành phe riêng: thắng khi chỉ còn hai bạn.' : 'Một người chết thì người kia chết theo.');
    if (n.t === 'powersLost') return 'Làng vừa treo cổ Già Làng. Bạn mất năng lực đến hết ván.';
    const yes = (b) => (b ? 'có' : 'không');
    const list = (a) => (a.length ? a.map(name).join(', ') : 'không ai');
    switch (n.t) {
      case 'blocked': return 'Đêm qua bạn bị giam nên không dùng được năng lực.';
      case 'aura': return `${name(n.target)} ${n.special ? 'CÓ' : 'không có'} vai đặc biệt.`;
      case 'detective': return `${name(n.targets[0])} và ${name(n.targets[1])} ${n.same ? 'CÙNG phe' : 'khác phe'}.`;
      case 'observer': return n.seer ? `Tiên Tri là ${name(n.seer)}.` : 'Ván này không có Tiên Tri.';
      case 'watcher': return `Đêm qua ghé nhà ${name(n.target)}: ${list(n.visitors)}.`;
      case 'tracker': return `Đêm qua ${name(n.target)} ghé nhà: ${list(n.visited)}.`;
      case 'insomniac': return `Đêm qua ${yes(n.visited)} người ghé nhà bạn.`;
      case 'fox': return `Quanh ${name(n.target)} ${n.wolf ? 'CÓ Sói' : 'không có Sói. Bạn mất năng lực'}.`;
      case 'visits': return `Đêm ${n.n}: ` + (n.list.length ? n.list.map(([a, b]) => `${name(a)} → ${name(b)}`).join(', ') : 'không ai ghé nhà ai.');
      case 'ghost': return `Con Ma trả lời "${n.question}": ${n.answer ? 'CÓ' : 'KHÔNG'}.`;
      case 'peeker': return `Bầy bắt quả tang ${name(n.uid)} đang nhìn trộm!`;
      case 'promoted': return 'Tiên Tri đã chết. Từ đêm nay bạn là Tiên Tri.';
      case 'wolfwitch': return `${name(n.target)} ${n.seer ? 'LÀ Tiên Tri' : 'không phải Tiên Tri'}.`;
      case 'mystic': return `${name(n.target)} là ${ROLES[n.role].name}.`;
      case 'charmed': return 'Bạn bị Người Thổi Sáo mê hoặc. Những người bị mê: ' + n.all.map(name).join(', ') + '.';
      case 'cursed': return 'Bạn bị nguyền. Từ đêm nay bạn là Ma Sói và thức cùng bầy.';
      case 'vampire': return 'Bạn bị Ma cà rồng cắn. Từ đêm nay bạn là Ma cà rồng.';
      case 'contract': return `Mục tiêu của bạn: ${name(n.target)}. Khiến làng treo cổ người này.`;
      case 'contractFool': return 'Mục tiêu đã chết mà không bị treo cổ. Giờ bạn là Chán đời: thắng khi bị treo cổ.';
      case 'wild': return 'Thần tượng của bạn đã chết. Từ đêm nay bạn là Ma Sói.';
      case 'bombCount': return `Quả bom sẽ nổ ở lượt truyền thứ ${n.left}. Chỉ bạn biết số này.`;
      case 'wounded': return 'Bạn bị tấn công đêm qua. Bạn sẽ chết sau phần bỏ phiếu hôm nay.';
      case 'sober': return `Bạn đã tỉnh rượu. Vai thật của bạn là ${ROLES[n.role].name}.`;
      case 'siblings': return 'Anh em kết nghĩa: ' + n.all.map(name).join(', ') + '.';
      case 'market': return 'Chợ phiên: bạn được một áo giáp, chặn một lần chết ban đêm.';
      case 'swap': return `Tráo vai: giờ bạn là ${ROLES[n.role].name}.`;
      case 'rumor': return `Tin đồn, có thể sai: ${name(n.target)} ${n.wolf ? 'là Sói' : 'không phải Sói'}.`;
      case 'robbed': return 'Trộm đêm: bạn bị mất một lượt năng lực.';
      default: return '';
    }
  }

  const BY = { night: 'đã chết trong đêm', lynch: 'bị treo cổ', shot: 'bị bắn chết', love: 'chết theo người yêu', poison: 'chết vì trúng độc', revenge: 'bị Kẻ báo thù kéo theo',
    gunner: 'bị Xạ thủ bắn chết', bomb: 'bị bom nổ chết', blast: 'chết vì Kẻ ôm bom', scapegoat: 'chết thay vì hòa phiếu',
    martyr: 'chết thay cho người bị treo', wounds: 'chết vì vết thương', well: 'chết vì Giếng ước' };
  function lineText(l) {
    if (pub.mode === 'village') return villageLine(l, name);
    const role = l.role ? ` (${ROLES[l.role].name})` : '';
    switch (l.t) {
      case 'morning': return h('strong', {}, `Sáng ngày ${l.n}`);
      case 'peace': return 'Đêm qua không ai chết.';
      case 'died': return `${name(l.uid)}${role} ${BY[l.by]}.`;
      case 'votes': {
        const e = Object.entries(l.count || {}).sort((a, b) => b[1] - a[1]);
        if (l.hidden) return 'Phiếu kín: không ai thấy ai bầu ai.';
        return e.length ? 'Phiếu: ' + e.map(([u, c]) => `${name(u)} ${c}`).join(', ') : 'Không ai bỏ phiếu.';
      }
      case 'noLynch': return 'Không ai bị treo cổ.';
      case 'mayor': return `${name(l.uid)} làm Thị trưởng.`;
      case 'idiot': return `${name(l.uid)} là Thằng Ngốc: không chết nhưng mất quyền bỏ phiếu.`;
      case 'shot': return `${name(l.uid)} là Thợ Săn, bắn ${name(l.target)}.`;
      case 'meteor': return `Thiên thạch rơi! ${name(l.uid)} là Sói thiên thạch.`;
      case 'muted': return `${name(l.uid)} bị câm hôm nay. Hãy giữ im lặng, vẫn được bỏ phiếu.`;
      case 'servant': return `Người hầu ${name(l.uid)} đã nhận vai của ${name(l.target)}.`;
      case 'revote': return 'Thẩm phán yêu cầu bỏ phiếu thêm một lần.';
      case 'prince': return `${name(l.uid)} là Hoàng tử: không bị treo cổ.`;
      case 'banned': return `${name(l.uid)} bị đuổi ra cổng làng hôm nay: không được nói, không được bỏ phiếu.`;
      case 'gunner': return `${name(l.uid)} là Xạ thủ, bắn ${name(l.target)}.`;
      case 'martyr': return `${name(l.uid)} chết thay cho ${name(l.target)}.`;
      case 'fog': return 'Sương mù dày đặc. Hôm nay làng không họp, trời tối luôn.';
      case 'bomb': return `Có một quả bom ở nhà ${name(l.uid)}! Người giữ bom phải truyền đi trong ${pub.bombSec ?? 30} giây.`;
      case 'pass': return `${name(l.uid)} truyền bom cho ${name(l.target)}.`;
      case 'boom': return `Bom nổ trong tay ${name(l.uid)}!`;
      case 'revived': return `${name(l.uid)} đã được hồi sinh.`;
      case 'roar': return 'Gấu gầm! Cạnh Thần Gấu có Sói.';
      case 'event': return h('strong', {}, `Lá sự kiện: ${EVENTS[l.key].name}. ${EVENTS[l.key].desc}`);
      case 'letter': return 'Thư nặc danh: trong ' + l.list.map(name).join(', ') + ' có ít nhất một Sói.';
      case 'shuffle': return 'Vòng ngồi vừa được xáo lại.';
      case 'census': return `Làng còn ${l.wolves} Sói.`;
      case 'torch': return `Đêm qua có ${l.count} lượt ghé nhà.`;
      case 'will': return l.torn ? `Di chúc của ${name(l.uid)} đã bị xé.` : l.text ? `Di chúc của ${name(l.uid)}: ${l.text}` : `${name(l.uid)} không để lại di chúc.`;
      case 'lastWords': return `Lời trăng trối của ${name(l.uid)}: ${l.text}`;
      default: return '';
    }
  }

  const TITLES = {
    bite: 'Chọn người để cắn', see: 'Soi một người', guard: 'Che cho một người đêm nay',
    pair: 'Ghép đôi hai người', mayorVote: 'Bầu Thị trưởng', vote: 'Treo cổ ai?',
    assassin: 'Đoán vai một người', poison: 'Hạ độc ai?', douse: 'Tẩm xăng ai?', jail: 'Giam ai đêm nay?',
    avenge: 'Chọn người chết theo bạn', exorcise: 'Trừ tà ai? (1 lần)', arm: 'Tặng áo giáp cho ai?', aura: 'Soi hào quang một người',
    detect: 'Chọn hai người để so phe', bully: 'Chọn hai người bạn muốn thấy chết', charm: 'Mê hoặc hai người',
    seekSeer: 'Soi xem ai là Tiên Tri', murder: 'Giết ai đêm nay?', eat: 'Ăn ai đêm nay?', vamp: 'Cắn ai để biến thành Ma cà rồng?', watch: 'Canh nhà ai?', track: 'Bám theo ai?', fox: 'Đánh hơi quanh ai?',
    idol: 'Chọn thần tượng của bạn', copy: 'Sao chép vai của ai?', rob: 'Lấy vai của người chết nào? (1 lần)',
    revive: 'Hồi sinh ai? (1 lần)', ban: 'Đuổi ai ra cổng làng ngày mai?', raven: 'Cộng 2 phiếu cho ai ngày mai?',
    silence: 'Bắt ai im lặng ngày mai?', throw: 'Ném bom vào nhà ai?', bless: 'Ban phước cho ai? (1 lần)',
    sleep: 'Ngủ nhờ nhà ai đêm nay?', hunt: 'Giết ai đêm nay? (1 lần)', shoot: 'Bắn ai?', pass: 'Bạn đang giữ bom! Truyền cho ai?',
    scapegoat: 'Chọn những người được bỏ phiếu ngày mai', doctor: 'Cứu ai đêm nay?', well: 'Giếng ước: đoán vai một người',
    see2: 'Đêm trắng: soi hai người', vote2: 'Hội làng: chọn hai người để treo',
    hunter: 'Bạn là Thợ Săn. Bắn ai?', mayorPass: 'Truyền chức Thị trưởng cho ai?', mayorTie: 'Hòa phiếu. Thị trưởng chọn người bị treo',
  };
  const SKIP = { vote: 'Bỏ phiếu trắng', hunter: 'Không bắn', mayorTie: 'Không treo ai', mayorPass: 'Không truyền', mayorVote: 'Không bầu' };

  // The same sentences as the log, shown big in the middle. With Discord on, micHint already announces night and dawn.
  function news(a, b) {
    const plain = (l) => {
      if (l.t === 'died' && !l.by) return `${name(l.uid)} bị treo cổ.`;
      if (l.t === 'revealed') return `Kẻ tiết lộ lật bài: ${name(l.uid)} là ${ON.ONE_ROLES[l.role].name}.`;
      const t = lineText(l);
      return typeof t === 'string' ? t : t.textContent;
    };
    const win = (b.mode === 'mafia' && { wolf: 'Mafia thắng!', village: 'Thị dân thắng!' }[b.winner]) || W1[b.winner] || WIN[b.winner];
    return wolfNews(a, b, ctx.uid, (u) => (u === ctx.uid ? 'Bạn' : name(u)), plain, win).filter((n) => !voice || !['Đêm xuống', 'Trời sáng'].includes(n.text));
  }

  function actionBox(a) {
    if (a.kind === 'witch') {
      const done = () => send({ heal: witchAct.heal, poison: witchAct.poison });
      return h('div', { class: 'box' },
        h('h2', {}, 'Phù Thủy'),
        h('p', {}, a.bitten ? `Đêm nay Sói cắn ${name(a.bitten)}.` : 'Đêm nay Sói không cắn ai.'),
        a.poisoned && h('p', {}, `${name(a.poisoned)} bị hạ độc, sẽ chết sau phần bỏ phiếu ngày mai.`),
        a.heal && [a.bitten, a.poisoned].filter(Boolean).map((u) => h('button', {
          class: 'choice', 'aria-pressed': String(witchAct.heal === u), onclick: () => { witchAct.heal = witchAct.heal === u ? false : u; render(); },
        }, `Dùng bình cứu cho ${name(u)}`)),
        a.poison && [h('p', { class: 'muted' }, 'Bình độc (chọn một người hoặc bỏ qua):'),
          h('div', { class: 'choices' }, a.options.map((u) => h('button', {
            class: 'choice', 'aria-pressed': String(witchAct.poison === u),
            onclick: () => { witchAct.poison = witchAct.poison === u ? null : u; render(); },
          }, name(u))))],
        h('button', { class: 'primary', onclick: done }, mine.mine ? 'Đã gửi. Gửi lại' : 'Xong'));
    }
    const yesNo = (title, yesLabel, key, val) => h('div', { class: 'box' }, h('h2', {}, title),
      h('div', { class: 'choices' },
        h('button', { class: 'choice', 'aria-pressed': String(mine.mine?.[key] === val), onclick: () => send({ [key]: val }) }, yesLabel),
        h('button', { class: 'choice', 'aria-pressed': String(mine.mine != null && mine.mine[key] !== val), onclick: () => send({ [key]: key === 'answer' ? !val : false }) }, key === 'answer' ? 'Không' : 'Bỏ qua')));
    if (a.kind === 'execute') return yesNo(`Xử tử ${name(a.target)} đang bị giam? (1 lần)`, 'Xử tử', 'execute', true);
    if (a.kind === 'alert') return yesNo(`Thức canh đêm nay? (còn ${a.left} lần)`, 'Thức canh', 'alert', true);
    if (a.kind === 'ghostAnswer') return yesNo(`Thầy đồng hỏi: "${a.question}"`,'Có', 'answer', true);
    if (a.kind === 'lastWords') {
      const input = h('input', { maxlength: 120, placeholder: 'Một câu cho cả làng', 'aria-label': 'Lời trăng trối' });
      const go = () => input.value.trim() && send({ text: input.value.trim() });
      input.onkeydown = (e) => e.key === 'Enter' && go();
      return h('div', { class: 'box' }, h('h2', {}, 'Bạn đã chết. Để lại lời trăng trối?'),
        mine.mine?.text && h('p', { class: 'muted' }, 'Đã gửi: ' + mine.mine.text), input,
        h('div', { class: 'row' }, h('button', { class: 'primary', onclick: go }, 'Gửi'), h('button', { onclick: () => send({}) }, 'Không nói gì')));
    }
    if (a.kind === 'ask') {
      const input = h('input', { maxlength: 120, placeholder: 'Câu hỏi có hoặc không', 'aria-label': 'Câu hỏi cho Con Ma' });
      const go = () => input.value.trim() && send({ question: input.value.trim() });
      input.onkeydown = (e) => e.key === 'Enter' && go();
      return h('div', { class: 'box' }, h('h2', {}, `Hỏi Con Ma (còn ${a.left} câu)`),
        mine.mine?.question && h('p', { class: 'muted' }, 'Đã gửi: ' + mine.mine.question), input,
        h('div', { class: 'row' }, h('button', { class: 'primary', onclick: go }, 'Gửi câu hỏi'), h('button', { onclick: () => send({}) }, 'Đêm nay không hỏi')));
    }
    if (a.kind === 'peek') {
      // Hold to peek: every second the host learns how long, letters show and the risk grows.
      let held = 0;
      const stop = () => { if (!peekTimer) return; clearInterval(peekTimer); peekTimer = null; send({ peeking: false, held }); };
      const startPeek = (e) => {
        e.preventDefault();
        if (peekTimer) return;
        held = mine.mine?.held || 0;
        send({ peeking: true, held });
        peekTimer = setInterval(() => send({ peeking: true, held: ++held }), 1000);
      };
      const pk = mine.peek;
      return h('div', { class: 'box' }, h('h2', {}, 'Nhìn trộm bầy Sói'),
        h('ul', { class: 'muted intro' }, h('li', {}, 'Giữ nút để nhìn.'), h('li', {}, 'Giữ càng lâu càng rõ tên.'), h('li', {}, 'Mỗi giây giữ thêm 8% bị bắt.')),
        pk && h('ul', {}, pk.votes.length ? pk.votes.map(([w, t]) => h('li', {}, `${mask(name(w), pk.letters)} → ${name(t)}`)) : h('li', {}, 'Bầy chưa chọn ai.')),
        h('button', { class: 'primary', onpointerdown: startPeek, onpointerup: stop, onpointerleave: stop, onpointercancel: stop }, 'Giữ để nhìn trộm'),
        h('button', { onclick: () => send({ peeking: false, held: mine.mine?.held || 0 }) }, mine.mine && !mine.mine.peeking ? 'Đã xong' : 'Thôi, không nhìn nữa'));
    }
    if (a.kind === 'assassin' || a.kind === 'well') {
      return h('div', { class: 'box' }, h('h2', {}, TITLES[a.kind]),
        h('div', { class: 'choices' }, a.roles.map((r) => h('button', { class: 'choice', 'aria-pressed': String(guess === r), onclick: () => { guess = r; render(); } }, ROLES[r].name))),
        h('p', { class: 'muted' }, guess ? `Người nào là ${ROLES[guess].name}?` : 'Chọn vai trước, rồi chọn người.'),
        h('div', { class: 'choices' }, a.options.map((u) => h('button', {
          class: 'choice', disabled: !guess, 'aria-pressed': String(mine.mine?.target === u), onclick: () => send({ target: u, guess }),
        }, name(u)))),
        h('button', { class: 'choice', onclick: () => send({ target: null }) }, 'Bỏ qua'));
    }
    if (a.kind === 'douse') {
      return h('div', { class: 'box' }, h('h2', {}, TITLES.douse),
        h('p', { class: 'muted' }, 'Đã tẩm: ' + (mine.doused?.length ? mine.doused.map(name).join(', ') : 'chưa ai')),
        h('div', { class: 'choices' }, a.options.map((u) => h('button', { class: 'choice', 'aria-pressed': String(mine.mine?.target === u), onclick: () => send({ target: u }) }, name(u)))),
        a.canIgnite && h('button', { class: 'primary', 'aria-pressed': String(!!mine.mine?.ignite), onclick: () => send({ ignite: true }) }, 'Châm lửa đốt hết'),
        h('button', { class: 'choice', onclick: () => send({ target: null }) }, 'Bỏ qua'));
    }
    if (a.kind === 'servant') return yesNo(`${name(a.target)} vừa bị treo cổ. Nhận vai của người này?`, 'Nhận vai', 'take', true);
    if (a.kind === 'martyr') return yesNo(`Làng sắp treo cổ ${name(a.target)}. Chết thay? (1 lần)`, 'Chết thay', 'take', true);
    if (a.kind === 'trouble') return yesNo('Hôm nay làng treo hai người? (1 lần)', 'Treo hai người', 'double', true);
    const pickOne = (title, items, key) => h('div', { class: 'box' }, h('h2', {}, title),
      h('div', { class: 'choices' }, items.map(([v, label]) => h('button', { class: 'choice', 'aria-pressed': String(mine.mine?.[key] === v), onclick: () => send({ [key]: v }) }, label))));
    if (a.kind === 'chooseSide') return pickOne('Bạn theo phe nào?', [['village', 'Phe Dân'], ['wolf', 'Phe Sói']], 'side');
    if (a.kind === 'thief') {
      return pickOne(a.must ? 'Hai lá đều là Ma Sói: bạn phải lấy một lá' : 'Đổi vai của bạn lấy một lá?',
        [...a.cards.map((c, i) => [i, `Lá ${i + 1}: ${ROLES[c].name}`]), ...(a.must ? [] : [[null, 'Giữ vai Kẻ trộm']])], 'take');
    }
    if (a.kind === 'actor') {
      const use = guess && a.choices.includes(guess) ? guess : null;
      const two = use === 'detective';
      const toggle = (u) => { pairSel = pairSel.includes(u) ? pairSel.filter((v) => v !== u) : [...pairSel, u].slice(-2); render(); };
      return h('div', { class: 'box' }, h('h2', {}, 'Đêm nay diễn vai nào?'),
        h('div', { class: 'choices' }, a.choices.map((r) => h('button', { class: 'choice', 'aria-pressed': String(use === r), onclick: () => { guess = r; pairSel = []; render(); } }, ROLES[r].name))),
        use && h('div', { class: 'choices' }, a.options.map((u) => h('button', {
          class: 'choice', 'aria-pressed': String(two ? pairSel.includes(u) : mine.mine?.target === u), onclick: () => (two ? toggle(u) : send({ use, target: u })),
        }, name(u)))),
        two && h('button', { class: 'primary', disabled: pairSel.length !== 2, onclick: () => send({ use, targets: pairSel }) }, 'Chọn'),
        h('button', { class: 'choice', onclick: () => send({}) }, 'Bỏ qua'));
    }
    if (a.kind === 'scapegoat') {
      const toggle = (u) => { pairSel = pairSel.includes(u) ? pairSel.filter((v) => v !== u) : [...pairSel, u]; render(); };
      return h('div', { class: 'box' }, h('h2', {}, TITLES.scapegoat),
        h('div', { class: 'choices' }, a.options.map((u) => h('button', { class: 'choice', 'aria-pressed': String(pairSel.includes(u)), onclick: () => toggle(u) }, name(u)))),
        h('button', { class: 'primary', onclick: () => send({ targets: pairSel }) }, pairSel.length ? 'Xong' : 'Không ai được bỏ phiếu'));
    }
    if (a.kind === 'vote' && a.judge) {
      const cur = mine.mine || {};
      return h('div', { class: 'box' }, h('h2', {}, TITLES.vote),
        h('div', { class: 'choices' }, a.options.map((u) => h('button', { class: 'choice', 'aria-pressed': String(cur.target === u), onclick: () => send({ ...cur, target: u }) }, name(u)))),
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!cur.again, onchange: (e) => send({ ...cur, again: e.target.checked }) }), 'Bí mật yêu cầu bỏ phiếu thêm một lần hôm nay (1 lần)'),
        h('button', { class: 'choice', 'aria-pressed': String(mine.mine != null && !cur.target), onclick: () => send({ again: cur.again }) }, SKIP.vote));
    }
    if (a.kind === 'bite') return biteBox(a);
    if (['pair', 'detect', 'bully', 'charm'].includes(a.kind) || (a.two && ['see', 'vote'].includes(a.kind))) {
      const need = Math.min(2, a.options.length);
      const toggle = (u) => { pairSel = pairSel.includes(u) ? pairSel.filter((v) => v !== u) : [...pairSel, u].slice(-need); render(); };
      return h('div', { class: 'box' }, h('h2', {}, TITLES[a.two ? a.kind + '2' : a.kind]),
        h('div', { class: 'choices' }, a.options.map((u) => h('button', { class: 'choice', 'aria-pressed': String(pairSel.includes(u)), onclick: () => toggle(u) }, name(u) + (u === ctx.uid ? ' (bạn)' : '')))),
        h('button', { class: 'primary', disabled: pairSel.length !== need, onclick: () => send({ targets: pairSel }) }, mine.mine ? 'Đã gửi. Gửi lại' : a.kind === 'pair' ? 'Ghép đôi' : 'Chọn'),
        a.kind !== 'pair' && h('button', { class: 'choice', onclick: () => send({}) }, 'Bỏ qua'));
    }
    const chosen = mine.mine ? mine.mine.target ?? null : undefined;
    return h('div', { class: 'box' },
      h('h2', {}, TITLES[a.kind]),
      a.kind === 'guard' && h('p', { class: 'muted' }, 'Được che chính mình, không che một người hai đêm liền.'),
      mine.packVotes && h('p', { class: 'muted' }, 'Bầy đã chọn: ' +
        (Object.entries(mine.packVotes).map(([w, t]) => `${name(w)} → ${t ? name(t) : 'bỏ qua'}`).join(', ') || 'chưa ai')),
      h('div', { class: 'choices' }, a.options.map((u) =>
        h('button', { class: 'choice', 'aria-pressed': String(chosen === u), onclick: () => send({ target: u }) }, name(u) + (u === ctx.uid ? ' (bạn)' : '')))),
      a.kind === 'pass' && pub.bombEndsAt && h('p', { class: 'warn' }, `Còn ${Math.max(0, Math.round((pub.bombEndsAt - roomNow()) / 1000))} giây, hết giờ bom nổ trong tay bạn.`),
      a.kind !== 'pass' && h('button', { class: 'choice', 'aria-pressed': String(chosen === null), onclick: () => send({ target: null }) }, SKIP[a.kind] || 'Bỏ qua'));
  }

  // Pack bite plus the wolf's own second power (M3-1, M3-2).
  function biteBox(a) {
    const cur = mine.mine || {};
    const pick = (patch) => send({ ...cur, see: undefined, ...patch });
    const EX = { bigbite: 'Sói Trùm: cắn thêm một người', lock: 'Khóa năng lực của', mute: 'Bắt im lặng ngày mai',
      meteor: 'Thiên thạch: cắn thêm một người (1 lần, bị lộ mặt)', betray: 'Giết một con Sói' };
    const btn = (u, on, f) => h('button', { class: 'choice', 'aria-pressed': String(on), onclick: f }, name(u) + (u === ctx.uid ? ' (bạn)' : ''));
    return h('div', { class: 'box' },
      h('h2', {}, a.two ? 'Sói con đã chết: cắn hai người' : TITLES.bite),
      mine.packVotes && h('p', { class: 'muted' }, 'Bầy đã chọn: ' +
        (Object.entries(mine.packVotes).map(([w, t]) => `${name(w)} → ${t ? name(t) : 'bỏ qua'}`).join(', ') || 'chưa ai')),
      a.two
        ? [h('div', { class: 'choices' }, a.options.map((u) => btn(u, pairSel.includes(u), () => { pairSel = pairSel.includes(u) ? pairSel.filter((v) => v !== u) : [...pairSel, u].slice(-2); render(); }))),
          h('button', { class: 'primary', disabled: pairSel.length !== Math.min(2, a.options.length), onclick: () => send({ targets: pairSel }) }, 'Cắn')]
        : h('div', { class: 'choices' }, a.options.map((u) => btn(u, cur.target === u, () => pick({ target: u })))),
      a.fog && h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!cur.fog, onchange: (e) => pick({ fog: e.target.checked }) }), 'Phủ sương: ngày mai làng không họp (1 lần)'),
      a.tear && h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!cur.tear, onchange: (e) => pick({ tear: e.target.checked }) }), 'Xé di chúc của người bị cắn (cả bầy 1 lần mỗi ván)'),
      a.curse && h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!cur.curse, onchange: (e) => pick({ curse: e.target.checked }) }), 'Nguyền người bị cắn thành Sói (1 lần)'),
      a.extra && [h('p', { class: 'muted' }, EX[a.extra.kind] + ':'),
        h('div', { class: 'choices' }, a.extra.options.map((u) => btn(u, cur.extra === u, () => pick({ extra: cur.extra === u ? undefined : u, meteor: a.extra.kind === 'meteor' ? cur.extra !== u : undefined }))))],
      a.see && [h('p', { class: 'muted' }, 'Hoặc soi đúng vai một người (đêm đó không bầu cắn):'),
        h('div', { class: 'choices' }, a.see.map((u) => btn(u, cur.see === u, () => send({ see: u }))))],
      h('button', { class: 'choice', 'aria-pressed': String(mine.mine != null && !cur.target && !cur.see && !cur.targets), onclick: () => send({}) }, 'Bỏ qua'));
  }

  function phaseTitle() {
    if (pub.phase === 'night' || pub.phase === 'witch') return `Đêm ${pub.n}`;
    if (pub.phase === 'mayor') return 'Sáng ngày 1: bầu Thị trưởng';
    if (pub.phase === 'discuss') return `Ngày ${pub.n}: thảo luận`;
    if (pub.phase === 'vote') return `Ngày ${pub.n}: bỏ phiếu`;
    if (pub.phase === 'prompt') return pub.waitingFor ? `Chờ ${name(pub.waitingFor)} quyết định` : 'Chờ một người trả lời';
    return 'Hết ván';
  }

  function render() {
    updateTimer();
    if (!pub || pub.phase === 'lobby') return renderLobby();
    if (pub.mode === 'onenight') return renderOne();
    if (pub.mode === 'village') return villageScreen(root, ctx, { pub, mine, name, send, timer, extraBtn, backToLobby, render, win: W1[pub.winner] || WIN[pub.winner],
      hostBtn: ctx.isHost && h('button', { class: 'primary', onclick: next }, pub.phase === 'discuss' && pub.n > 1 ? 'Mở bỏ phiếu' : pub.phase === 'vote' ? 'Kết thúc bỏ phiếu' : pub.phase === 'discuss' ? 'Trời tối' : 'Sang bước tiếp'),
      gmBox: () => gmBox((u) => villageRole(game.players[u])), log: villageLog(pub.lines, name) });
    const inGame = pub.seats.includes(ctx.uid);
    const hostBtn = ctx.isHost && pub.phase !== 'over' &&
      h('button', { class: 'primary', onclick: next }, pub.phase === 'discuss' ? 'Mở bỏ phiếu' : 'Sang bước tiếp');
    const log = logBox(pub.lines.map((l) => h('li', {}, lineText(l))));
    const people = h('div', { class: 'village' }, pub.seats.map((u) => {
      const alive = pub.alive.includes(u), role = pub.roles?.[u];
      return h('div', { class: 'villager' + (alive ? '' : ' dead') + (u === ctx.uid ? ' me' : '') },
        h('span', { class: 'face', 'aria-hidden': 'true' }, pic(alive ? (role ? ROLE_ART[role] ?? SIDE_ART[ROLES[role].side] : '🙂') : '💀')),
        h('strong', {}, name(u) + (u === ctx.uid ? ' (bạn)' : '')),
        h('small', {}, [u === pub.mayor && 'Thị trưởng', role && ROLES[role].name, !alive && 'đã chết'].filter(Boolean).join(' · ') || ' '));
    }));
    const roleSet = !pub.roleSet ? h('p', { class: 'muted' }, 'Bộ vai: bí mật (Hỗn loạn).') : h('p', { class: 'muted' }, 'Bộ vai: ' + Object.entries(pub.roleSet).filter(([, c]) => c)
      .map(([r, c]) => `${ROLES[r].name}${c > 1 ? ' x' + c : ''}`).join(', '));

    if (pub.phase === 'over') {
      const iWon = pub.won?.includes(ctx.uid);
      return show(root,
        h('div', { class: 'card ' + (iWon ? 'win' : 'lose') }, h('h2', {}, (pub.mode === 'mafia' && { wolf: 'Mafia thắng!', village: 'Thị dân thắng!' }[pub.winner]) || WIN[pub.winner])),
        pub.won?.length > 0 && h('p', {}, 'Người thắng: ' + pub.won.map(name).join(', ')),
        h('h3', {}, 'Vai của mọi người'), people,
        log,
        ctx.isHost && h('button', { class: 'primary', onclick: backToLobby }, 'Ván mới'));
    }
    if (ctx.isHost && !inGame) {
      return show(root, h('div', { class: 'row spread' }, h('h2', {}, phaseTitle()), timer),
        gmBox((u) => ROLES[game.players[u].role].name + (game.players[u].alive ? '' : ' (đã chết)')),
        willsToday(), h('p', { class: 'muted' }, `Đã xong ${pub.acted}/${pub.needed}.`), hostBtn, h('h3', {}, 'Người chơi'), people, roleSet, log);
    }
    if (!inGame || !mine) {
      return show(root, h('p', {}, 'Ván đang chạy, chờ ván sau nhé.'), h('h2', {}, phaseTitle()), willsToday(), people, log);
    }
    const a = mine.action, night = pub.phase === 'night' || pub.phase === 'witch';
    return show(root, h('div', { class: 'wolf-stage ' + (night ? 'is-night' : 'is-day') },
      h('div', { class: 'sky' }, h('span', { class: 'sky-art', 'aria-hidden': 'true' }, pic(night ? '🌙' : '☀️')), h('h2', {}, phaseTitle()), timer),
      coach(wolfHint(a), !!a),
      roleCard()),
      mine.notes.length > 0 && h('div', { class: 'box' }, h('h2', {}, 'Bạn biết'), h('ul', {}, mine.notes.map((n) => h('li', {}, noteText(n))))),
      !night && willsToday(),
      a && actionBox(a),
      willBox(),
      extraBtn(),
      pub.phase !== 'discuss' && h('p', { class: 'muted' }, `Đã xong ${pub.acted}/${pub.needed}.`),
      hostBtn,
      h('h3', {}, 'Người chơi'), people,
      roleSet,
      log);
  }

  unsubs.push(
    net.watch(`${base}/public`, (v) => { const old = pub; pub = parse(v); play(wolfCues(old, pub, ctx.uid)); micHint(old, pub); tell(old, pub, news); render(); }),
    net.watch(`${base}/meta/voice`, (v) => { voice = v; }),
    net.watch(`${base}/private/${ctx.uid}`, (v) => {
      const m = parse(v);
      if (m?.step !== mine?.step) { pairSel = []; witchAct = { heal: false, poison: null }; guess = null; }
      mine = m;
      render();
    }),
  );
  if (ctx.isHost) {
    net.get(`${base}/hostState`).then((v) => { game ??= parse(v); });
    unsubs.push(net.watch(`${base}/inbox`, onInbox),
      net.watch(`${base}/extra`, (v) => { extraVotes = v || {}; if (game && game.phase !== 'over') publish(); }));
  }
  render();
  return { rerender: render, unmount: () => { clearInterval(tick); bots.stop(); unsubs.forEach((f) => f()); } };
}
